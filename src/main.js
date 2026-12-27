import * as THREE from 'three';
import './ui/hud.css';
import './ui/characterSelect.css';
import './ui/armoryShop.css';
import {
  createGameState,
  syncCoopState,
  serializeCoopSnapshot,
} from './core/gameState.js';
import { createEngine } from './core/engine.js';
import { loadSavedQuality } from './core/atmosphere.js';
import { createAksarayMap } from './world/aksarayMap.js';
import { createLootDrops } from './world/lootDrops.js';
import { createUnderpassSupplyDrop } from './world/supplyDrop.js';
import { createFpsController } from './player/fpsController.js';
import { createAbilityManager } from './player/abilities.js';
import { createSoundManager } from './audio/soundManager.js';
import { createAmbientManager } from './audio/ambientManager.js';
import { createRadioManager } from './audio/radioManager.js';
import { WeaponAudioManager } from './audio/WeaponAudioManager.ts';
import { registerAllWeaponProfiles } from './audio/weaponSoundProfiles.js';
import { createWeaponEffects } from './weapons/weaponEffects.js';
import { createNavigation } from './enemies/navigation.js';
import { createZombieManager } from './enemies/zombieManager.js';
import { createBossManager } from './enemies/boss.js';
import { createWaveManager } from './core/waveManager.js';
import { createWeaponSystem } from './weapons/weaponSystem.js';
import { createHud } from './ui/hud.js';
import { createCharacterSelect } from './ui/characterSelect.js';
import { createSoundPanel } from './ui/soundPanel.js';
import { createArmoryShop } from './ui/armoryShop.js';

const container = document.getElementById('app');
const gameState = createGameState();
gameState.settings.graphicsQuality = loadSavedQuality();
const engine = createEngine(container, gameState.settings.graphicsQuality);
const maxAnisotropy = engine.renderer.capabilities.getMaxAnisotropy();
const world = createAksarayMap(engine.scene, gameState, { maxAnisotropy });

const soundManager = createSoundManager();
const ambientManager = createAmbientManager();
const radioManager = createRadioManager({ gameState });
const weaponAudio = new WeaponAudioManager(32);
let weaponAudioReady = false;
let selectedCharIndex = 0;
let feedSeq = 1;
let lowAmmoNotifiedSlot = '';
let repairScoreAccum = 0;
let repairFxTimer = 0;
let bossSlowMoTimer = 0;
let armoryResumeTimer = null;

const listenerPos = new THREE.Vector3();
const listenerForward = new THREE.Vector3();
const listenerUp = new THREE.Vector3();

function syncAudioListener(camera) {
  camera.getWorldPosition(listenerPos);
  camera.getWorldDirection(listenerForward);
  listenerUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  weaponAudio.updateListener(
    { x: listenerPos.x, y: listenerPos.y, z: listenerPos.z },
    { x: listenerForward.x, y: listenerForward.y, z: listenerForward.z },
    { x: listenerUp.x, y: listenerUp.y, z: listenerUp.z }
  );
}

function pushKillFeed(text, accent = 'normal') {
  feedSeq += 1;
  const feed = gameState.ui.killFeed;
  feed.unshift({ id: feedSeq, text, accent, timer: 4.5 });
  if (feed.length > 5) {
    feed.length = 5;
  }
}

function addScore(points, { allowDouble = true } = {}) {
  const mult = allowDouble && (gameState.player.doubleBuffTimer ?? 0) > 0 ? 2 : 1;
  gameState.stats.score = (gameState.stats.score || 0) + Math.round(points * mult);
  return Math.round(points * mult);
}

const weaponEffects = createWeaponEffects(engine.scene, world);
const navigation = createNavigation(engine.scene);
const lootDrops = createLootDrops(engine.scene, world);

let fpsController = null;
let weaponSystem = null;
let abilityManager = null;
let bossManager = null;
let underpassSupplyDrop = null;
let hud = null;
let charSelect = null;
let soundPanel = null;
let armoryShop = null;

function enterGameOver() {
  if (gameState.phase === 'gameover') return;
  gameState.phase = 'gameover';
  gameState.isLocked = false;
  ambientManager.setActive(false);
  radioManager.stop();
  soundPanel?.close();
  armoryShop?.close({ resumePointer: false });
  if (document.pointerLockElement) {
    document.exitPointerLock?.();
  }
  hud?.showGameOver();
}

function handlePlayerDamage(amount, shake = 0.18, sourcePos = null, { isMelee = false } = {}) {
  if (gameState.phase !== 'playing') return;
  const p = gameState.player;
  const meleeScale = isMelee ? 1 - (p.meleeDamageResist || 0) : 1;
  const dmg = Math.max(0, Math.round(amount * meleeScale));
  if (dmg <= 0) return;

  const armorAbsorb = Math.min(p.armor, dmg);
  p.armor = Math.max(0, p.armor - armorAbsorb);
  const remaining = dmg - armorAbsorb;
  p.health = Math.max(0, p.health - remaining);

  gameState.ui.damageFlash = 0.82;
  if (sourcePos) {
    const dx = sourcePos.x - p.position.x;
    const dz = sourcePos.z - p.position.z;
    if (dx * dx + dz * dz > 0.04) {
      const bearingDeg = (((Math.atan2(dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
      const list = gameState.ui.damageIndicators;
      list.unshift({ bearingDeg, timer: 1.2, maxTimer: 1.2 });
      if (list.length > 5) list.length = 5;
    }
  }
  if (shake > 0) fpsController?.addShake(shake);
  soundManager.playPlayerDamage();

  if (p.health <= 0) {
    enterGameOver();
  }
}

function handleRecordKill({ weaponName, zombieName, isHeadshot, count = 1, isGrenade = false }) {
  if (isGrenade) {
    const base = count * 100;
    const multiBonus = count >= 2 ? (count - 1) * 75 : 0;
    const earned = addScore(base + multiBonus);
    if (count >= 2) {
      gameState.stats.grenadeMultiKills += 1;
      pushKillFeed(
        `${weaponName} x${count} ÇOKLU ÖLDÜRME (+${earned})`,
        'bonus'
      );
    } else {
      pushKillFeed(`${weaponName} ✕ ${zombieName} (+${earned})`, 'normal');
    }
    return;
  }

  const pts = isHeadshot ? 150 : 100;
  const earned = addScore(pts);
  const tag = isHeadshot ? 'KAFA' : '✕';
  pushKillFeed(
    `${weaponName} [${tag}] ${zombieName} (+${earned})`,
    isHeadshot ? 'headshot' : 'normal'
  );
}

const zombieManager = createZombieManager({
  scene: engine.scene,
  world,
  navigation,
  gameState,
  effects: weaponEffects,
  audio: soundManager,
  onPlayerDamage: handlePlayerDamage,
  onZombieDeathDrop: (pos) => lootDrops.trySpawnDrop(pos),
  onTunnelBreach: () => radioManager.trigger('tunnel_breach'),
  onArmoredSpawn: () => radioManager.trigger('armor_alert'),
  onBarricadeBreak: (label) => pushKillFeed(`UYARI: ${label} yıkıldı!`, 'headshot'),
  onHatchHit: () => radioManager.trigger('hatch_breach_attempt'),
  onHatchBreach: () => {
    radioManager.trigger('hatch_breached');
    pushKillFeed('UYARI: Altgeçit kapağı kırıldı!', 'headshot');
  },
});

let waveManager = null;

function handleInteract() {
  if (gameState.phase !== 'playing' || !gameState.isLocked) return;
  if (underpassSupplyDrop?.interact(engine.camera, gameState.player.position)) {
    return;
  }
  const wasHatchOpen = Boolean(gameState.world.hatchOpen);
  world.interact?.(engine.camera, gameState.player.position, {
    onRefillAmmo: () => {
      weaponSystem.refillAmmoAndGrenades();
      lowAmmoNotifiedSlot = '';
      soundManager.playSupplyPickup();
      pushKillFeed('İKMAL: Mühimmat & Bomba Dolduruldu', 'supply');
    },
    onRefillHealth: () => {
      const p = gameState.player;
      p.health = Math.min(100, p.health + 50);
      p.armor = Math.min(p.maxArmor || 50, p.armor + 25);
      soundManager.playSupplyPickup();
      pushKillFeed('İKMAL: +50 HP / +25 AP Yenilendi', 'supply');
    },
    onOpenArmory: () => {
      armoryShop?.open();
    },
  });
  if (!wasHatchOpen && gameState.world.hatchOpen) {
    radioManager.trigger('hatch_open');
  }
}

function handleRepairUpdate(dt, { fHeld, holdTime }) {
  if (gameState.phase !== 'playing' || !gameState.isLocked) {
    gameState.player.isRepairing = false;
    gameState.ui.repairState = null;
    return;
  }

  const candidate = world.getRepairCandidate?.(engine.camera, gameState.player.position);
  if (!candidate) {
    gameState.player.isRepairing = false;
    gameState.ui.repairState = null;
    return;
  }

  const isHoldingRepair = fHeld && (candidate.kind !== 'hatch' || holdTime >= 0.22);
  let curHp = candidate.hp;
  let curMax = candidate.maxHp;

  if (isHoldingRepair && curHp < curMax) {
    gameState.player.isRepairing = true;
    const repairRate = 35 * (gameState.player.repairSpeedMult ?? 1.0);
    const healAmt = repairRate * dt;
    const isMetal = candidate.kind === 'hatch';
    const res = isMetal
      ? world.secretHatch?.repairHatchLock?.(healAmt)
      : world.barricades?.repairBarricade?.(candidate.id, healAmt);

    if (res && res.healed > 0) {
      curHp = res.hp;
      curMax = res.maxHp;
      repairScoreAccum += res.healed;
      const reachedFull = curHp >= curMax && repairScoreAccum >= 8;
      if (repairScoreAccum >= 25 || reachedFull) {
        repairScoreAccum = reachedFull ? 0 : repairScoreAccum - 25;
        addScore(15);
        pushKillFeed(
          isMetal
            ? 'SAVUNMA: +15 Puan (Kapak Takviyesi)'
            : 'SAVUNMA: +15 Puan (Barikat Takviyesi)',
          'bonus'
        );
      }

      repairFxTimer -= dt;
      if (repairFxTimer <= 0) {
        repairFxTimer = 0.36;
        soundManager.playRepairHammer?.(isMetal);
        weaponEffects.spawnRepairSparks?.(res.point, res.normal, isMetal);
      }
    }
  } else {
    gameState.player.isRepairing = false;
    repairFxTimer = Math.max(0, repairFxTimer - dt);
  }

  gameState.ui.repairState = {
    label: candidate.label,
    hp: Math.round(curHp),
    maxHp: curMax,
    pct: Math.round((curHp / curMax) * 100),
    isHolding: isHoldingRepair && curHp < curMax,
    ratePerSec: Math.round(35 * (gameState.player.repairSpeedMult ?? 1.0)),
    kind: candidate.kind,
  };
}

fpsController = createFpsController({
  camera: engine.camera,
  domElement: engine.renderer.domElement,
  gameState,
  world,
  onLockChange: (locked) => {
    hud?.setLocked(locked);
  },
  onInteract: handleInteract,
  onRepairUpdate: handleRepairUpdate,
  onUseAbility: () => abilityManager?.triggerAbility(),
});

weaponSystem = createWeaponSystem({
  scene: engine.scene,
  world,
  camera: engine.camera,
  domElement: engine.renderer.domElement,
  gameState,
  fpsController,
  engine,
  audio: soundManager,
  weaponAudio,
  effects: weaponEffects,
  zombieManager,
  onPlayerDamage: handlePlayerDamage,
  onRecordKill: handleRecordKill,
});

abilityManager = createAbilityManager({
  scene: engine.scene,
  camera: engine.camera,
  world,
  gameState,
  zombieManager,
  weaponSystem,
  fpsController,
  effects: weaponEffects,
  audio: soundManager,
  radio: radioManager,
  onRecordKill: handleRecordKill,
});

bossManager = createBossManager({
  scene: engine.scene,
  world,
  navigation,
  gameState,
  effects: weaponEffects,
  audio: soundManager,
  radio: radioManager,
  fpsController,
  onPlayerDamage: handlePlayerDamage,
  onBarricadeBreak: (label) => pushKillFeed(`UYARI: Golyat ${label} kırdı!`, 'headshot'),
  onBossKilled: ({ bonusPoints, slowMoDuration }) => {
    bossSlowMoTimer = slowMoDuration || 1.15;
    addScore(bonusPoints || 2500, { allowDouble: false });
    radioManager.trigger('boss_killed');
    pushKillFeed(`BÖLGE LİDERİ YOK EDİLDİ! (+${bonusPoints || 2500} BONUS)`, 'bonus');
  },
});
zombieManager.setBossDelegate(bossManager);

underpassSupplyDrop = createUnderpassSupplyDrop({
  scene: engine.scene,
  gameState,
  effects: weaponEffects,
  audio: soundManager,
  radio: radioManager,
  onClaim: () => {
    addScore(600, { allowDouble: false });
    weaponSystem.refillAmmoAndGrenades();
    weaponSystem.addGrenades?.(2);
    const p = gameState.player;
    p.armor = Math.min(p.maxArmor || 50, p.armor + 35);
    p.doubleBuffTimer = 15.0;
    lowAmmoNotifiedSlot = '';
    pushKillFeed('ALTGEÇİT İKMALİ: +600 P • +35 Zırh • 15sn 2x HASAR/PUAN!', 'bonus');
  },
  onExpire: () => {
    pushKillFeed('ALTGEÇİT: Acil ikmal sandığı süresi doldu.', 'normal');
  },
});

waveManager = createWaveManager({
  gameState,
  zombieManager,
  bossManager,
  onWaveStart: (waveNum) => {
    const isBossWave = waveNum > 0 && waveNum % 5 === 0;
    if (!isBossWave) {
      soundManager.playWaveCue?.(false);
      radioManager.trigger('wave_start');
    }
    if (waveNum > 1) {
      pushKillFeed(
        isBossWave ? `DALGA ${waveNum} — BÖLGE LİDERİ: AKSARAY GOLYATI!` : `DALGA ${waveNum} BAŞLADI`,
        isBossWave ? 'headshot' : 'bonus'
      );
    }
    underpassSupplyDrop.spawnForWave(waveNum);
  },
  onWaveCleared: (waveNum) => {
    addScore(500, { allowDouble: false });
    world.resetSupplyStations?.();
    soundManager.playWaveCue?.(true);
    radioManager.trigger('wave_clear');
    pushKillFeed(`DALGA ${waveNum} TEMİZLENDİ (+500 PUAN)`, 'bonus');
  },
});

function setMasterVolume(vol) {
  const clamped = Math.max(0, Math.min(1, Number(vol) || 0));
  gameState.settings.volume = clamped;
  soundManager.setMasterVolume(clamped);
  ambientManager.setMasterVolume(clamped);
  radioManager.setMasterVolume(clamped);
  weaponAudio.setMasterVolume(clamped);
  soundPanel?.syncVolumeUI();
  hud?.syncSettingsUI();
}

function setSensitivity(val) {
  gameState.settings.sensitivity = Math.max(0.3, Math.min(2.2, Number(val) || 1));
}

function setGraphicsQuality(level) {
  gameState.settings.graphicsQuality = engine.setQuality(level);
  hud?.syncSettingsUI();
}

function setRadioVoiceEnabled(enabled) {
  radioManager.setVoiceEnabled(enabled);
  hud?.syncSettingsUI();
}

soundPanel = createSoundPanel({
  soundManager,
  weaponAudio,
  gameState,
  onVolumeChange: setMasterVolume,
});

armoryShop = createArmoryShop({
  gameState,
  weaponSystem,
  world,
  soundManager,
  onCloseAndResume: () => {
    fpsController.lock();
    if (armoryResumeTimer) clearTimeout(armoryResumeTimer);
    armoryResumeTimer = setTimeout(() => {
      armoryResumeTimer = null;
      if (
        gameState.phase === 'playing' &&
        !gameState.isLocked &&
        !armoryShop.isOpen() &&
        !soundPanel.isOpen()
      ) {
        hud?.setLocked(false);
      }
    }, 180);
  },
  onNotifyFeed: pushKillFeed,
});

function returnToCharacterSelect() {
  if (document.pointerLockElement) {
    document.exitPointerLock?.();
  }
  if (armoryResumeTimer) {
    clearTimeout(armoryResumeTimer);
    armoryResumeTimer = null;
  }
  soundPanel.close();
  armoryShop.close({ resumePointer: false });
  ambientManager.setActive(false);
  radioManager.reset();
  zombieManager.clear();
  bossManager.clear();
  underpassSupplyDrop.reset();
  lootDrops.clear();
  weaponSystem.resetAllEffects();
  weaponSystem.selectCharacter(selectedCharIndex);
  abilityManager.reset();
  world.resetWorld?.();
  engine.resetAtmosphere?.();
  gameState.player.doubleBuffTimer = 0;
  bossSlowMoTimer = 0;
  gameState.stats.kills = 0;
  gameState.stats.headshots = 0;
  gameState.stats.score = 0;
  gameState.stats.grenadeMultiKills = 0;
  gameState.ui.killFeed.length = 0;
  gameState.ui.damageFlash = 0;
  gameState.ui.shockFlash = 0;
  gameState.ui.abilityOverlay = null;
  gameState.ui.damageIndicators.length = 0;
  gameState.ui.hitmarker = null;
  gameState.ui.headshotBanner = null;
  gameState.ui.repairState = null;
  gameState.player.isRepairing = false;
  repairScoreAccum = 0;
  repairFxTimer = 0;
  gameState.phase = 'menu';
  gameState.isLocked = false;
  syncCoopState(gameState);
  hud?.hideGameOver();
  hud?.setMenuMode(true);
  charSelect?.setVisible(true);
}

function startMatch(charIndex) {
  selectedCharIndex = charIndex;
  soundManager.unlock();
  ambientManager.unlock();
  soundManager.setMasterVolume(gameState.settings.volume);
  ambientManager.setMasterVolume(gameState.settings.volume);
  radioManager.setMasterVolume(gameState.settings.volume);
  weaponAudio.setMasterVolume(gameState.settings.volume);

  if (!weaponAudioReady) {
    weaponAudioReady = true;
    weaponAudio
      .init()
      .then(() => {
        weaponAudio.setMasterVolume(gameState.settings.volume);
        return registerAllWeaponProfiles(weaponAudio);
      })
      .catch(() => {});
  }

  if (armoryResumeTimer) {
    clearTimeout(armoryResumeTimer);
    armoryResumeTimer = null;
  }
  soundPanel.close();
  armoryShop.close({ resumePointer: false });
  zombieManager.clear();
  bossManager.clear();
  underpassSupplyDrop.reset();
  lootDrops.clear();
  weaponSystem.resetAllEffects();
  weaponSystem.selectCharacter(charIndex);
  abilityManager.reset();
  fpsController.resetToSpawn();
  world.resetWorld?.();
  engine.resetAtmosphere?.();
  gameState.player.doubleBuffTimer = 0;
  bossSlowMoTimer = 0;

  gameState.stats.kills = 0;
  gameState.stats.headshots = 0;
  gameState.stats.score = 0;
  gameState.stats.grenadeMultiKills = 0;
  gameState.ui.killFeed.length = 0;
  gameState.ui.damageFlash = 0;
  gameState.ui.damageIndicators.length = 0;
  gameState.ui.hitmarker = null;
  gameState.ui.headshotBanner = null;
  gameState.ui.killPulseTimer = 0;
  gameState.ui.repairState = null;
  gameState.player.isRepairing = false;
  repairScoreAccum = 0;
  repairFxTimer = 0;
  lowAmmoNotifiedSlot = '';
  radioManager.reset();

  gameState.phase = 'playing';
  waveManager.startMatch();
  syncCoopState(gameState);

  charSelect.setVisible(false);
  hud.hideGameOver();
  hud.setMenuMode(false);
  fpsController.lock();
}

hud = createHud({
  gameState,
  onRequestLock: () => fpsController.lock(),
  onReturnToMenu: returnToCharacterSelect,
  onOpenSoundPanel: () => soundPanel.open(),
  onRestart: () => startMatch(selectedCharIndex),
  onJumpToBossWave: () => {
    if (gameState.phase !== 'playing') return;
    soundPanel.close();
    armoryShop.close({ resumePointer: false });
    lootDrops.clear();
    underpassSupplyDrop.reset();
    bossSlowMoTimer = 0;
    waveManager.jumpToWave(5);
    syncCoopState(gameState);
    fpsController.lock();
  },
  onVolumeChange: setMasterVolume,
  onSensitivityChange: setSensitivity,
  onGraphicsQualityChange: setGraphicsQuality,
  onRadioVoiceToggle: setRadioVoiceEnabled,
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'F3' && !e.repeat) {
    e.preventDefault();
    gameState.ui.showDevTelemetry = !gameState.ui.showDevTelemetry;
    return;
  }
  if (gameState.phase !== 'playing') return;
  if (armoryShop?.isOpen()) {
    if ((e.code === 'Escape' || e.code === 'KeyF') && !e.repeat && armoryShop.canCloseByKey()) {
      e.preventDefault();
      armoryShop.close({ resumePointer: true });
    }
    return;
  }
  if (e.code === 'KeyM' && !e.repeat) {
    e.preventDefault();
    soundPanel.toggle();
  } else if (e.code === 'KeyB' && !e.repeat && gameState.isLocked) {
    navigation.toggleDebug();
  } else if (e.code === 'Escape' && soundPanel.isOpen()) {
    soundPanel.close();
  }
});

charSelect = createCharacterSelect({
  onStartSolo: (charIndex) => startMatch(charIndex),
});

// Tüm sahne, gölge ve ışık shader'larını açılışta önceden derle (ilk ateş/fener/bomba takılmasını önler)
engine.precompile();
hud.setMenuMode(true);

engine.renderer.domElement.addEventListener('click', () => {
  if (
    gameState.phase === 'playing' &&
    !gameState.isLocked &&
    !soundPanel.isOpen() &&
    !armoryShop?.isOpen()
  ) {
    fpsController.lock();
  }
});

let lastTime = performance.now();
let menuOrbitAngle = 0.7;

function animate(now) {
  // Faz 5 Co-op ağ senkronizasyon katmanı & denetim için salt-okunur JSON snapshot erişimi
window.__getCoopSnapshot = () => serializeCoopSnapshot(gameState);

requestAnimationFrame(animate);
  const dt = Math.max(0.001, (now - lastTime) / 1000);
  lastTime = now;

  if (gameState.phase === 'menu') {
    menuOrbitAngle += dt * 0.11;
    engine.camera.fov = 62;
    engine.camera.updateProjectionMatrix();
    engine.camera.position.set(
      Math.cos(menuOrbitAngle) * 35,
      14.5,
      Math.sin(menuOrbitAngle) * 35
    );
    engine.camera.lookAt(0, 3.2, 0);
    engine.updateAtmosphere(dt, engine.camera.position.y, engine.camera.position);
    charSelect.update(dt);
    world.update?.(dt);
  } else if (gameState.phase === 'playing' && gameState.isLocked) {
    let simDt = dt;
    if (bossSlowMoTimer > 0) {
      bossSlowMoTimer = Math.max(0, bossSlowMoTimer - dt);
      simDt = dt * 0.36;
    }
    if (gameState.player.doubleBuffTimer > 0) {
      gameState.player.doubleBuffTimer = Math.max(0, gameState.player.doubleBuffTimer - dt);
    }
    if (gameState.ui.damageFlash > 0) {
      gameState.ui.damageFlash = Math.max(0, gameState.ui.damageFlash - dt * 2.2);
    }
    const dmgList = gameState.ui.damageIndicators;
    for (let i = dmgList.length - 1; i >= 0; i -= 1) {
      dmgList[i].timer -= dt;
      if (dmgList[i].timer <= 0) dmgList.splice(i, 1);
    }
    const feed = gameState.ui.killFeed;
    for (let i = feed.length - 1; i >= 0; i -= 1) {
      feed[i].timer -= dt;
      if (feed[i].timer <= 0) {
        feed.splice(i, 1);
      }
    }

    fpsController.update(simDt);
    const dropPrompt = underpassSupplyDrop.getInteractPrompt(engine.camera, gameState.player.position);
    if (dropPrompt) {
      gameState.ui.interactPrompt = dropPrompt;
    }
    waveManager.update(simDt);
    weaponEffects.update(simDt);
    weaponSystem.update(simDt);
    zombieManager.update(simDt);
    bossManager.update(simDt);
    underpassSupplyDrop.update(simDt);
    abilityManager.update(simDt);
    lootDrops.update(dt, gameState.player.position, {
      onPickupAmmo: () => {
        const res = weaponSystem.addOneMagToActiveWeapon();
        if (!res.added) return false;
        lowAmmoNotifiedSlot = '';
        soundManager.playSupplyPickup();
        pushKillFeed(`GANİMET: ${res.weaponName} (+${res.amount} Mermi)`, 'supply');
        return true;
      },
      onPickupGrenade: () => {
        if (!weaponSystem.addOneGrenade()) return false;
        soundManager.playSupplyPickup();
        pushKillFeed('GANİMET: +1 El Bombası', 'supply');
        return true;
      },
    });
    const activeW = gameState.player.weapon;
    if (!activeW.isMelee && !activeW.isGrenade) {
      const slotTag = `${activeW.activeSlot}:${activeW.activeId}`;
      const isLastMag =
        activeW.reserve === 0 &&
        activeW.mag <= Math.max(2, Math.ceil(activeW.magSize * 0.35));
      if (isLastMag && lowAmmoNotifiedSlot !== slotTag) {
        lowAmmoNotifiedSlot = slotTag;
        radioManager.trigger('low_ammo');
      } else if (activeW.reserve > 0 && lowAmmoNotifiedSlot === slotTag) {
        lowAmmoNotifiedSlot = '';
      }
    }

    navigation.updateDebug(gameState.world.hatchOpen);
    world.update?.(simDt);
    syncCoopState(gameState);
    engine.updateAtmosphere(
      dt,
      gameState.player.position.y,
      gameState.player.position,
      bossManager.isAtmosphereActive()
    );
    syncAudioListener(engine.camera);
    soundManager.updateEnvironment(gameState.player.position.y);
    ambientManager.setActive(true);
    ambientManager.update(dt, gameState.player.position);
    radioManager.update(dt);
    hud.update(dt);
  } else {
    // ESC Duraklatma veya Game Over ekranında simülasyonu tamamen dondur
    ambientManager.setActive(false);
    ambientManager.update(dt, gameState.player.position);
    hud.update(dt);
  }

  engine.render();
  const rStats = engine.getRenderStats();
  gameState.perf.drawCalls = rStats.calls;
  gameState.perf.triangles = rStats.triangles;
}

// Faz 5 Co-op ağ senkronizasyon katmanı & denetim için salt-okunur JSON snapshot erişimi
window.__getCoopSnapshot = () => serializeCoopSnapshot(gameState);

requestAnimationFrame(animate);
