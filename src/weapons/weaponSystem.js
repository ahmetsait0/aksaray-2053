import * as THREE from 'three';
import { CHARACTERS } from '../data/characters.js';
import { WEAPONS } from '../data/weapons.js';
import { buildWeaponModel } from './weaponModels.js';
import { createSoundManager } from '../audio/soundManager.js';
import { createWeaponEffects } from './weaponEffects.js';
import { createGrenadeManager } from './grenadeManager.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getWorldNormal(hit) {
  const normal = hit.face
    ? hit.face.normal.clone()
    : new THREE.Vector3(0, 1, 0);
  if (hit.object.isInstancedMesh && hit.instanceId !== undefined) {
    const instMat = new THREE.Matrix4();
    hit.object.getMatrixAt(hit.instanceId, instMat);
    normal.applyMatrix3(new THREE.Matrix3().getNormalMatrix(instMat));
  }
  normal.applyMatrix3(new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld));
  return normal.normalize();
}

const SLOT_ORDER = ['primary', 'secondary', 'melee', 'grenade'];

/**
 * Veri odaklı 5 Uzman Çavuş & 7 Ateşli Silah + Komando Bıçağı + El Bombası FPS sistemi.
 */
export function createWeaponSystem({
  scene,
  world,
  camera,
  domElement,
  gameState,
  fpsController,
  engine,
  audio: sharedAudio,
  weaponAudio,
  effects: sharedEffects,
  zombieManager,
  onPlayerDamage,
  onRecordKill,
}) {
  const ownsAudio = !sharedAudio;
  const ownsEffects = !sharedEffects;
  const audio = sharedAudio || createSoundManager();
  const effects = sharedEffects || createWeaponEffects(scene);
  const grenadeManager = createGrenadeManager({
    scene,
    world,
    gameState,
    audio,
    zombieManager,
    onPlayerDamage,
    onExplode: ({ position, radius, maxDamage, shake, sourceName }) => {
      if (shake > 0) fpsController.addShake?.(shake);
      const res = zombieManager?.applyExplosionDamage?.(position, radius, maxDamage);
      if (res && res.hitCount > 0) {
        const tier = res.killCount > 0 ? 'kill' : 'normal';
        audio.playHitmarker(false);
        if (res.killCount > 0) audio.playKillConfirm?.(false);
        triggerHitFeedback({ tier, isHeadshot: false, isKill: res.killCount > 0 });
      }
      if (res && res.killCount > 0) {
        onRecordKill?.({
          weaponName: sourceName || 'El Bombası',
          zombieName: `${res.killCount} Zombi`,
          isHeadshot: false,
          count: res.killCount,
          isGrenade: true,
        });
      }
    },
  });

  const worldMuzzleLight = new THREE.PointLight(0xffa438, 0, 15);
  worldMuzzleLight.userData.ignoreRaycast = true;
  scene.add(worldMuzzleLight);

  // Silahların duvarlara girmesini tamamen engelleyen ön plan sahnesi
  const weaponScene = new THREE.Scene();
  if (engine.envMap) {
    weaponScene.environment = engine.envMap;
    weaponScene.environmentIntensity = 0.85;
  }
  const weaponCamera = new THREE.PerspectiveCamera(
    56,
    window.innerWidth / window.innerHeight,
    0.01,
    10
  );
  weaponScene.add(new THREE.HemisphereLight(0xc2cee0, 0x4b4238, 1.05));
  const vmSun = new THREE.DirectionalLight(0xffdfb8, 1.45);
  vmSun.position.set(-2.2, 2.8, 1.8);
  weaponScene.add(vmSun);

  const muzzleLight = new THREE.PointLight(0xffbe55, 0, 2.5);
  weaponScene.add(muzzleLight);

  const weaponPivot = new THREE.Group();
  weaponScene.add(weaponPivot);

  engine.setOverlayRenderer((renderer) => {
    if (gameState.phase !== 'playing') return;
    renderer.render(weaponScene, weaponCamera);
  });

  let charIndex = 0;
  let activeSlot = 'primary';
  let lastGunSlot = 'primary';
  let returnSlotAfterThrow = null;
  let equippedPrimaryId = 'mpt76';
  let primaryAmmoCache = {};
  let ammoState = {
    primary: { mag: 0, reserve: 0 },
    secondary: { mag: 0, reserve: 0 },
  };
  let grenadeCount = 3;
  let viewmodel = null;
  let drumAngle = 0;
  let drumTargetAngle = 0;
  let scopeRangeTimer = 0;
  let scopeRangeMeters = null;

  let fireHeld = false;
  let adsHeld = false;
  let fireCooldown = 0;
  let drawTimer = 0;
  let pumpTimer = 0;
  let reloadTimer = 0;
  let reloadStage = 0;
  let emptyWarningTimer = 0;
  let muzzleFlashTimer = 0;
  let slideKick = 0;

  let meleeTimer = 0;
  let meleeDuration = 0.34;
  let meleeIsHeavy = false;
  let meleeHitDone = false;

  let throwTimer = 0;
  let throwReleased = false;

  let adsBlend = 0;
  let swayX = 0;
  let swayY = 0;
  let bobPhase = 0;
  const springZ = { pos: 0, vel: 0 };
  const springPitch = { pos: 0, vel: 0 };
  const springRoll = { pos: 0, vel: 0 };
  let rapidShotCount = 0;
  let rapidShotTimer = 0;
  let hitSeq = 0;
  let spreadBloom = 0;

  function stepSpring(spring, dt, stiffness = 260, damping = 19) {
    const subSteps = dt > 0.025 ? 2 : 1;
    const h = dt / subSteps;
    for (let i = 0; i < subSteps; i += 1) {
      const accel = -stiffness * spring.pos - damping * spring.vel;
      spring.vel += accel * h;
      spring.pos += spring.vel * h;
    }
  }

  const raycaster = new THREE.Raycaster();
  raycaster.far = 260;
  const tmpRayDir = new THREE.Vector3();
  const tmpFarPoint = new THREE.Vector3();
  const rayTargets = [];

  function collectRayTargets() {
    rayTargets.length = 0;
    const children = scene.children;
    for (let i = 0; i < children.length; i += 1) {
      const obj = children[i];
      if (obj !== camera && !obj.userData.ignoreRaycast) {
        rayTargets.push(obj);
      }
    }
    return rayTargets;
  }

  function getCharacter() {
    return CHARACTERS[charIndex];
  }

  function getWeaponDef(slot = activeSlot) {
    if (slot === 'melee') return WEAPONS.knife;
    if (slot === 'grenade') return WEAPONS.grenade;
    if (slot === 'primary') {
      return WEAPONS[equippedPrimaryId] || WEAPONS[getCharacter().primary];
    }
    const char = getCharacter();
    return WEAPONS[char[slot]];
  }

  function getPrimaryUpgrades() {
    return (
      gameState.armory?.upgrades || {
        damage: 0,
        capacity: 0,
        handling: 0,
      }
    );
  }

  function getMaxGrenades() {
    return Math.min(
      5,
      WEAPONS.grenade.startCount + (gameState.armory?.extraGrenadeCapacity || 0)
    );
  }

  function getEffectiveMagSize(def, slot = activeSlot) {
    if (!def || def.isMelee || def.isGrenade) return 0;
    const capLv = slot === 'primary' ? getPrimaryUpgrades().capacity : 0;
    return Math.max(1, Math.round(def.magSize * (1 + capLv * 0.3)));
  }

  function getEffectiveReserveMax(def, slot = activeSlot) {
    if (!def || def.isMelee || def.isGrenade) return 0;
    const capLv = slot === 'primary' ? getPrimaryUpgrades().capacity : 0;
    return Math.max(1, Math.round(def.reserveMax * (1 + capLv * 0.3)));
  }

  function getEffectiveDamage(def, slot = activeSlot) {
    const dmgLv = slot === 'primary' ? getPrimaryUpgrades().damage : 0;
    return Math.round(def.damage * (1 + dmgLv * 0.2));
  }

  function getEffectiveHandlingRecoilMult(slot = activeSlot) {
    const handLv = slot === 'primary' ? getPrimaryUpgrades().handling : 0;
    return Math.max(0.45, 1 - handLv * 0.15);
  }

  function disposeObjectGroup(group) {
    group.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((mat) => mat.dispose());
        } else {
          child.material?.dispose();
        }
      }
    });
  }

  function rebuildViewmodel() {
    if (viewmodel) {
      weaponPivot.remove(viewmodel.root);
      disposeObjectGroup(viewmodel.root);
    }
    viewmodel = buildWeaponModel(getWeaponDef(), getCharacter());
    drumAngle = 0;
    drumTargetAngle = 0;
    weaponPivot.add(viewmodel.root);
  }

  function cancelReload() {
    reloadTimer = 0;
    reloadStage = 0;
    if (viewmodel?.magazine && viewmodel.magRestPos) {
      viewmodel.magazine.position.copy(viewmodel.magRestPos);
      viewmodel.magazine.rotation.set(0, 0, 0);
    }
  }

  function switchSlot(slot, playSound = true) {
    if (!SLOT_ORDER.includes(slot)) return;
    if (throwTimer > 0) return;
    if (slot === 'grenade' && grenadeCount <= 0) {
      emptyWarningTimer = 1.0;
      audio.playEmptyClick();
      return;
    }
    if (slot === activeSlot && viewmodel) return;

    cancelReload();
    meleeTimer = 0;
    if (activeSlot === 'primary' || activeSlot === 'secondary') {
      lastGunSlot = activeSlot;
    }
    activeSlot = slot;
    if (slot === 'primary' || slot === 'secondary') {
      lastGunSlot = slot;
    }

    const def = getWeaponDef();
    drawTimer = def.drawTime;
    fireCooldown = Math.max(fireCooldown, 0.08);
    pumpTimer = 0;
    slideKick = 0;
    spreadBloom = 0;
    emptyWarningTimer = 0;
    adsHeld = false;
    rebuildViewmodel();
    if (playSound) audio.playEquip();
  }

  function selectCharacter(index) {
    charIndex = clamp(index, 0, CHARACTERS.length - 1);
    const char = getCharacter();
    const pDef = WEAPONS[char.primary];
    const sDef = WEAPONS[char.secondary];

    cancelReload();
    grenadeManager.clear();
    activeSlot = 'primary';
    lastGunSlot = 'primary';
    returnSlotAfterThrow = null;
    equippedPrimaryId = char.primary;
    primaryAmmoCache = {};

    if (gameState.armory) {
      gameState.armory.ownedPrimaryIds = [char.primary];
      gameState.armory.equippedPrimaryId = char.primary;
      gameState.armory.upgrades.damage = 0;
      gameState.armory.upgrades.capacity = 0;
      gameState.armory.upgrades.handling = 0;
      gameState.armory.extraGrenadeCapacity = 0;
      gameState.armory.armorUpgradesBought = 0;
      gameState.armory.isOpen = false;
    }

    ammoState = {
      primary: { mag: pDef.magSize, reserve: pDef.reserveMax },
      secondary: { mag: sDef.magSize, reserve: sDef.reserveMax },
    };
    primaryAmmoCache[char.primary] = ammoState.primary;
    grenadeCount = WEAPONS.grenade.startCount;
    drawTimer = pDef.drawTime;
    pumpTimer = 0;
    fireCooldown = 0;
    meleeTimer = 0;
    throwTimer = 0;
    slideKick = 0;
    spreadBloom = 0;
    emptyWarningTimer = 0;

    const p = gameState.player;
    const pass = char.passive || {};
    p.characterId = char.id;
    p.characterName = char.name;
    p.characterRole = char.role;
    p.sprintMultiplier = char.sprintMultiplier ?? 1.0;
    p.moveSpeedMultiplier = char.moveSpeedMultiplier ?? 1.0;
    p.reloadTimeMult = pass.reloadTimeMult ?? 1.0;
    p.meleeDamageResist = pass.meleeDamageResist ?? 0;
    p.flashlightBoost = pass.flashlightBoost ?? 1.0;
    p.headshotBonusMult = pass.headshotBonusMult ?? 1.0;
    p.knifeDamageMult = pass.knifeDamageMult ?? 1.0;
    p.repairSpeedMult = pass.repairSpeedMult ?? 1.0;
    p.overdriveActive = false;
    p.maxArmor = char.baseArmor;
    p.armor = char.baseArmor;
    p.health = 100;
    p.weaponSpeedMult = 1.0;

    rebuildViewmodel();
  }

  function getEffectiveReloadTime(def, slot = activeSlot) {
    const passMult = gameState.player.reloadTimeMult ?? 1.0;
    const handLv = slot === 'primary' ? getPrimaryUpgrades().handling : 0;
    const handMult = Math.max(0.45, 1 - handLv * 0.15);
    return def.reloadTime * passMult * handMult;
  }

  function startReload() {
    const def = getWeaponDef();
    if (def.isMelee || def.isGrenade) return;
    const slotAmmo = ammoState[activeSlot];
    const effMag = getEffectiveMagSize(def, activeSlot);
    if (reloadTimer > 0 || drawTimer > 0) return;
    if (slotAmmo.mag >= effMag || slotAmmo.reserve <= 0) return;

    reloadTimer = getEffectiveReloadTime(def, activeSlot);
    reloadStage = 0;
    adsHeld = false;
    audio.playReloadStage('out');
  }

  function completeReload() {
    const def = getWeaponDef();
    const slotAmmo = ammoState[activeSlot];
    const effMag = getEffectiveMagSize(def, activeSlot);
    const needed = effMag - slotAmmo.mag;
    const transfer = Math.min(needed, slotAmmo.reserve);
    slotAmmo.mag += transfer;
    slotAmmo.reserve -= transfer;
    emptyWarningTimer = 0;
  }

  function computeCurrentSpread(def) {
    const p = gameState.player;
    if (def.isMelee || def.isGrenade) return def.hipSpread;
    const base = def.hipSpread + (def.adsSpread - def.hipSpread) * adsBlend;
    const speed = Math.hypot(p.velocity.x, p.velocity.z);
    let mult = 1.0;
    if (!p.isGrounded) {
      mult *= def.airSpreadMult;
    } else if (p.isCrouching) {
      mult *= def.crouchSpreadMult;
    } else if (speed > 0.7 && adsBlend < 0.7) {
      mult *= def.moveSpreadMult;
    }
    return base * mult + spreadBloom;
  }

  function startMeleeAttack(isHeavy) {
    const def = WEAPONS.knife;
    if (gameState.player.isOnLadder || drawTimer > 0 || meleeTimer > 0) return;
    if (fireCooldown > 0) return;

    meleeIsHeavy = isHeavy;
    meleeDuration = isHeavy ? def.stabDuration : def.slashDuration;
    meleeTimer = meleeDuration;
    meleeHitDone = false;
    fireCooldown = isHeavy ? def.stabCooldown : def.slashCooldown;
    audio.playKnifeSwing(isHeavy);
  }

  function triggerHitFeedback({ tier = 'normal', isHeadshot = false, isKill = false }) {
    hitSeq += 1;
    const duration = tier === 'kill' ? 0.28 : tier === 'headshot' ? 0.24 : 0.16;
    gameState.ui.hitmarker = {
      tier,
      isHeadshot: Boolean(isHeadshot),
      timer: duration,
      seq: hitSeq,
    };
    if (isHeadshot) {
      gameState.ui.headshotBanner = {
        text: 'KAFA VURUŞU!',
        timer: 0.95,
      };
    }
    if (isKill) {
      gameState.ui.killPulseTimer = 0.045;
    }
  }

  function resolveMeleeHit() {
    const def = WEAPONS.knife;
    const maxDist = meleeIsHeavy ? def.heavyRange : def.range;
    const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    effects.spawnSlashArc?.(camera.position, camForward, camRight, meleeIsHeavy);

    const maxHits = meleeIsHeavy ? 1 : 2;
    const sweepTargets = zombieManager?.findMeleeTargets
      ? zombieManager.findMeleeTargets(
          camera.position,
          camForward,
          maxDist,
          def.sweepRadius ?? 0.45,
          maxHits
        )
      : [];

    if (sweepTargets.length > 0 && zombieManager) {
      const knifeMult = gameState.player.knifeDamageMult ?? 1.0;
      const dmg = Math.round((meleeIsHeavy ? def.heavyDamage : def.damage) * knifeMult);
      const kbDist = meleeIsHeavy
        ? (def.heavyKnockbackDist ?? 1.7)
        : (def.knockbackDist ?? 1.1);
      const stagger = def.staggerDuration ?? 0.45;

      let anyHit = false;
      let anyHeadshot = false;
      let anyArmorHit = false;
      let anyKill = false;

      for (const target of sweepTargets) {
        const res = zombieManager.damageZombie(target.zombieId, dmg, {
          isHeadshot: target.isHeadshot,
          hitPoint: target.hitPoint,
          hitNormal: target.hitNormal,
          knockbackDir: camForward,
          knockbackDist: kbDist,
          staggerDuration: stagger,
          isMelee: true,
        });
        if (res.hit) {
          anyHit = true;
          if (res.isHeadshot) anyHeadshot = true;
          if (res.isArmorHit) anyArmorHit = true;
          if (res.killed) {
            anyKill = true;
            onRecordKill?.({
              weaponName: def.name,
              zombieName: res.zombieName,
              isHeadshot: res.isHeadshot,
              count: 1,
              isGrenade: false,
            });
          }
        }
      }

      if (anyHit) {
        const tier = anyKill
          ? 'kill'
          : anyHeadshot
            ? 'headshot'
            : anyArmorHit
              ? 'armor'
              : 'normal';
        audio.playKnifeHit();
        if (anyArmorHit) audio.playArmorHit?.();
        audio.playZombieHit();
        if (anyKill) audio.playKillConfirm?.(anyHeadshot);
        audio.playHitmarker(anyHeadshot);
        triggerHitFeedback({
          tier,
          isHeadshot: anyHeadshot,
          isKill: anyKill,
        });
        fpsController.addShake?.(meleeIsHeavy ? 0.085 : 0.048);
        springZ.vel += 0.65;
        return;
      }
    }

    // Zombi isabet etmediyse yakın duvar/yüzey kontrolü
    const targets = collectRayTargets();
    raycaster.far = maxDist;
    raycaster.set(camera.position, camForward);
    const hits = raycaster.intersectObjects(targets, true);
    raycaster.far = 260;

    if (hits.length > 0) {
      const hit = hits[0];
      if (!hit.object.userData?.zombieId) {
        const hitNormal = getWorldNormal(hit);
        effects.spawnImpact(hit.point, hitNormal);
        audio.playKnifeHit();
        fpsController.addShake?.(0.03);
        springZ.vel += 0.5;
      }
    }
  }

  function beginGrenadeThrow() {
    const def = WEAPONS.grenade;
    if (gameState.player.isOnLadder || throwTimer > 0) return;
    if (grenadeCount <= 0) {
      emptyWarningTimer = 1.1;
      audio.playEmptyClick();
      return;
    }
    throwTimer = def.throwDuration;
    throwReleased = false;
    audio.playGrenadePin();
  }

  function triggerQuickGrenade() {
    if (gameState.phase !== 'playing' || !gameState.isLocked) return;
    if (gameState.player.isOnLadder || throwTimer > 0) return;
    if (grenadeCount <= 0) {
      emptyWarningTimer = 1.1;
      audio.playEmptyClick();
      return;
    }
    if (activeSlot !== 'grenade') {
      returnSlotAfterThrow = activeSlot;
      switchSlot('grenade', false);
      drawTimer = 0.04;
    } else {
      returnSlotAfterThrow = null;
    }
    beginGrenadeThrow();
  }

  function releaseThrownGrenade() {
    if (grenadeCount <= 0) return;
    grenadeCount -= 1;
    const def = WEAPONS.grenade;
    const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const origin = camera.position
      .clone()
      .addScaledVector(camForward, 0.45)
      .addScaledVector(camRight, 0.14)
      .addScaledVector(camUp, -0.06);

    grenadeManager.throwGrenade(origin, camForward, def);
    audio.playKnifeSwing(false);
  }

  function fireOnce() {
    const def = getWeaponDef();
    if (def.isMelee) {
      startMeleeAttack(false);
      return;
    }
    if (def.isGrenade) {
      beginGrenadeThrow();
      return;
    }

    const slotAmmo = ammoState[activeSlot];
    const p = gameState.player;
    const overdrive = Boolean(p.overdriveActive);
    if (p.isOnLadder || drawTimer > 0 || reloadTimer > 0) return;

    if (!overdrive && slotAmmo.mag <= 0) {
      fireCooldown = 0.22;
      emptyWarningTimer = 1.1;
      audio.playEmptyClick();
      if (slotAmmo.reserve > 0) startReload();
      return;
    }

    if (!overdrive) {
      slotAmmo.mag -= 1;
    }
    const fireRateMult = overdrive ? 1.25 : 1.0;
    const recoilMult =
      (overdrive ? 0.6 : 1.0) * getEffectiveHandlingRecoilMult(activeSlot);
    fireCooldown = 60 / (def.rpm * fireRateMult);
    if (def.pumpDuration) pumpTimer = def.pumpDuration / fireRateMult;
    if (viewmodel?.drum) {
      drumTargetAngle += Math.PI / 3;
    }

    muzzleFlashTimer = 0.045;
    viewmodel.muzzleFlash.visible = true;
    viewmodel.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
    viewmodel.muzzleFlash.scale.setScalar(0.85 + Math.random() * 0.45);
    muzzleLight.intensity = 3.8;
    muzzleLight.position.copy(weaponPivot.position).add(viewmodel.muzzleLocalPos);

    const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

    // Tünel duvarlarını ve zemini anlık aydınlatan dünya namlu ışığı
    worldMuzzleLight.position
      .copy(camera.position)
      .addScaledVector(camForward, 0.85)
      .addScaledVector(camUp, -0.08);
    worldMuzzleLight.intensity = def.muzzleLight ?? 4.8;

    // Yaylı geri tepme, mikro sarsıntı ve FOV vuruşu
    const adsScale = (1 - adsBlend * 0.35) * recoilMult;
    springZ.vel += def.kickBack * 17 * adsScale;
    springPitch.vel += def.kickPitch * 19 * adsScale;
    springRoll.vel += (Math.random() - 0.5) * 2 * (def.kickRoll ?? 1.8) * adsScale;
    if (viewmodel.slide) slideKick = 0.045;

    const adsRecoilScale = (1 - adsBlend * 0.25) * recoilMult;
    fpsController.addRecoil?.(
      def.recoilPitch * adsRecoilScale,
      (Math.random() - 0.5) * 2 * def.recoilYaw * adsRecoilScale
    );
    if (def.fovPunch) {
      fpsController.addFovPunch?.(def.fovPunch * (1 - adsBlend * 0.45) * recoilMult);
    }
    if (def.microShake) {
      fpsController.addShake?.(def.microShake * recoilMult);
    }

    const spread = computeCurrentSpread(def);
    spreadBloom = Math.min(spreadBloom + def.hipSpread * 0.55 * recoilMult, 0.08);

    rapidShotCount += 1;
    rapidShotTimer = 0.28;

    const muzzleWorld =
      def.scopeOverlay && adsBlend > 0.7
        ? new THREE.Vector3(0, -0.08, -0.45)
        : weaponPivot.position.clone().add(viewmodel.muzzleLocalPos);
    muzzleWorld.applyMatrix4(camera.matrixWorld);

    const playedSample = def.isShopWeapon
      ? false
      : weaponAudio?.playShot({
          weaponId: def.id,
          position: { x: muzzleWorld.x, y: muzzleWorld.y, z: muzzleWorld.z },
          isPlayer: true,
          environment: p.position.y < -1.5 ? 'indoor' : 'outdoor',
        });
    if (!playedSample) {
      audio.playShot(def.soundProfile);
    }

    // MGL-40: 40mm yüksek patlayıcı mermi (yay çizerek gider, çarpınca ANINDA patlar)
    if (def.isLauncher) {
      const launchOrigin = camera.position
        .clone()
        .addScaledVector(camForward, 0.55)
        .addScaledVector(camRight, 0.1 * (1 - adsBlend))
        .addScaledVector(camUp, -0.06);
      effects.spawnMuzzleSmoke?.(muzzleWorld, camForward);
      grenadeManager.launch40mm(launchOrigin, camForward, {
        speed: def.projectileSpeed ?? 28,
        upBoost: def.projectileUpBoost ?? 2.8,
        radius: def.blastRadius ?? 4.5,
        damage: getEffectiveDamage(def, activeSlot),
        selfDamageScale: def.selfDamageScale ?? 0.35,
        sourceName: def.name,
      });
      if (slotAmmo.mag === 0) emptyWarningTimer = 1.4;
      return;
    }

    // Boş kovan fırlatma & namlu dumanı
    const ejectLocal =
      def.scopeOverlay && adsBlend > 0.7
        ? new THREE.Vector3(0.14, -0.08, -0.22)
        : weaponPivot.position.clone().add(new THREE.Vector3(0.045, 0.02, -0.05));
    const ejectWorld = ejectLocal.applyMatrix4(camera.matrixWorld);
    if (def.shellType !== 'none') {
      effects.spawnShell?.(
        ejectWorld,
        camRight,
        camUp,
        camForward,
        def.shellType === 'shotgun'
      );
    }
    if (
      rapidShotCount >= 2 ||
      def.shellType === 'shotgun' ||
      def.soundProfile === 'sniper' ||
      def.soundProfile === 'heavy_sniper' ||
      def.soundProfile === 'deagle'
    ) {
      effects.spawnMuzzleSmoke?.(muzzleWorld, camForward);
    }

    const targets = collectRayTargets();
    const effDamage = getEffectiveDamage(def, activeSlot);
    const maxPierce = Math.max(1, def.pierceCount ?? 1);

    let anySurfaceHit = false;
    let anyZombieHit = false;
    let anyHeadshot = false;
    let anyArmorHit = false;
    let anyKill = false;
    for (let i = 0; i < def.pellets; i += 1) {
      const rx = (Math.random() - 0.5) * 2 * spread;
      const ry = (Math.random() - 0.5) * 2 * spread;
      tmpRayDir
        .copy(camForward)
        .addScaledVector(camRight, rx)
        .addScaledVector(camUp, ry)
        .normalize();

      raycaster.set(camera.position, tmpRayDir);
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        const hitZombieIds = new Set();
        let piercedCount = 0;
        let tracerEnd = hits[0].point;

        for (let hi = 0; hi < hits.length; hi += 1) {
          const hit = hits[hi];
          const hitNormal = getWorldNormal(hit);
          const zId = hit.object.userData?.zombieId;
          if (zId && zombieManager) {
            if (hitZombieIds.has(zId)) continue;
            hitZombieIds.add(zId);
            tracerEnd = hit.point;
            const hitZone = hit.object.userData?.hitZone || 'body';
            const isHeadshot = hitZone === 'head' || hitZone === 'core';
            const res = zombieManager.damageZombie(zId, effDamage, {
              isHeadshot,
              hitZone,
              hitPoint: hit.point,
              hitNormal,
              knockbackDir: tmpRayDir,
              knockbackForce: def.knockback ?? 2.6,
              armorBonusMult: def.armorBonusMult ?? 1.0,
            });
            if (res.hit) {
              anyZombieHit = true;
              piercedCount += 1;
              if (res.isHeadshot) anyHeadshot = true;
              if (res.isArmorHit) anyArmorHit = true;
              if (res.killed) {
                anyKill = true;
                onRecordKill?.({
                  weaponName: def.name,
                  zombieName: res.zombieName,
                  isHeadshot: res.isHeadshot,
                  count: 1,
                  isGrenade: false,
                });
              }
            }
            if (piercedCount >= maxPierce) break;
          } else {
            tracerEnd = hit.point;
            effects.spawnImpact(hit.point, hitNormal);
            anySurfaceHit = true;
            break;
          }
        }
        effects.spawnTracer(muzzleWorld, tracerEnd, def.tracerColor);
      } else {
        tmpFarPoint.copy(camera.position).addScaledVector(tmpRayDir, 110);
        effects.spawnTracer(muzzleWorld, tmpFarPoint, def.tracerColor);
      }
    }

    if (anyZombieHit) {
      const tier = anyKill
        ? 'kill'
        : anyHeadshot
          ? 'headshot'
          : anyArmorHit
            ? 'armor'
            : 'normal';
      if (anyArmorHit) audio.playArmorHit?.();
      audio.playZombieHit();
      if (anyKill) audio.playKillConfirm?.(anyHeadshot);
      audio.playHitmarker(anyHeadshot);
      triggerHitFeedback({ tier, isHeadshot: anyHeadshot, isKill: anyKill });
    }
    if (anySurfaceHit) audio.playImpact();
    if (slotAmmo.mag === 0) emptyWarningTimer = 1.4;
  }

  function handleMouseDown(e) {
    if (gameState.phase !== 'playing' || !gameState.isLocked) return;
    if (e.button === 0) {
      fireHeld = true;
      if (fireCooldown <= 0) fireOnce();
    } else if (e.button === 2) {
      const def = getWeaponDef();
      if (def.isMelee) {
        startMeleeAttack(true);
      } else if (!def.isGrenade) {
        adsHeld = true;
      }
    }
  }

  function handleMouseUp(e) {
    if (e.button === 0) fireHeld = false;
    if (e.button === 2) adsHeld = false;
  }

  function handleMouseMove(e) {
    if (gameState.phase !== 'playing' || !gameState.isLocked) return;
    if (Math.abs(e.movementX) > 200 || Math.abs(e.movementY) > 200) return;
    const scale = 1 - adsBlend * 0.72;
    swayX = clamp(swayX - e.movementX * 0.00018 * scale, -0.028, 0.028);
    swayY = clamp(swayY + e.movementY * 0.00018 * scale, -0.028, 0.028);
  }

  function handleKeyDown(e) {
    if (gameState.phase !== 'playing' || !gameState.isLocked) return;

    if (e.code === 'Digit1' && !e.repeat) {
      switchSlot('primary');
    } else if (e.code === 'Digit2' && !e.repeat) {
      switchSlot('secondary');
    } else if (e.code === 'Digit3' && !e.repeat) {
      switchSlot('melee');
    } else if (e.code === 'Digit4' && !e.repeat) {
      switchSlot('grenade');
    } else if (e.code === 'KeyG' && !e.repeat) {
      triggerQuickGrenade();
    } else if (e.code === 'KeyR' && !e.repeat) {
      startReload();
    }
  }

  function handleWheel(e) {
    if (gameState.phase !== 'playing' || !gameState.isLocked) return;
    if (Math.abs(e.deltaY) < 4 || throwTimer > 0) return;
    const available = SLOT_ORDER.filter(
      (s) => s !== 'grenade' || grenadeCount > 0
    );
    const idx = available.indexOf(activeSlot);
    const step = e.deltaY > 0 ? 1 : -1;
    const nextIdx = (idx + step + available.length) % available.length;
    switchSlot(available[nextIdx]);
  }

  function handleContextMenu(e) {
    e.preventDefault();
  }

  function handleResize() {
    weaponCamera.aspect = window.innerWidth / window.innerHeight;
    weaponCamera.updateProjectionMatrix();
  }

  function clearInputs() {
    fireHeld = false;
    adsHeld = false;
  }

  function update(rawDt) {
    const dt = Math.min(rawDt, 0.05);
    if (ownsEffects) effects.update(dt);
    grenadeManager.update(dt);

    if (gameState.ui.hitmarker) {
      gameState.ui.hitmarker.timer -= dt;
      if (gameState.ui.hitmarker.timer <= 0) gameState.ui.hitmarker = null;
    }
    if (gameState.ui.headshotBanner) {
      gameState.ui.headshotBanner.timer -= dt;
      if (gameState.ui.headshotBanner.timer <= 0) gameState.ui.headshotBanner = null;
    }
    if (gameState.ui.killPulseTimer > 0) {
      gameState.ui.killPulseTimer = Math.max(0, gameState.ui.killPulseTimer - dt);
    }
    if (rapidShotTimer > 0) {
      rapidShotTimer -= dt;
      if (rapidShotTimer <= 0) rapidShotCount = 0;
    }

    if (gameState.phase !== 'playing') {
      clearInputs();
      return;
    }
    if (!gameState.isLocked) {
      clearInputs();
    }

    const def = getWeaponDef();
    const char = getCharacter();
    const p = gameState.player;
    const isGun = !def.isMelee && !def.isGrenade;
    const slotAmmo = isGun ? ammoState[activeSlot] : { mag: 0, reserve: 0 };

    fireCooldown = Math.max(0, fireCooldown - dt);
    drawTimer = Math.max(0, drawTimer - dt);
    pumpTimer = Math.max(0, pumpTimer - dt);
    emptyWarningTimer = Math.max(0, emptyWarningTimer - dt);
    spreadBloom = Math.max(0, spreadBloom - dt * 0.065);

    if (gameState.isLocked && fireHeld && def.fireMode === 'auto' && fireCooldown <= 0) {
      fireOnce();
    }

    // Şarjör yenileme
    let reloadProgress = 0;
    if (reloadTimer > 0) {
      const effReload = Math.max(0.1, getEffectiveReloadTime(def));
      reloadTimer = Math.max(0, reloadTimer - dt);
      reloadProgress = 1 - reloadTimer / effReload;
      if (reloadProgress > 0.55 && reloadStage === 0) {
        reloadStage = 1;
        audio.playReloadStage('in');
      } else if (reloadProgress > 0.82 && reloadStage === 1) {
        reloadStage = 2;
        audio.playReloadStage('rack');
      }
      if (reloadTimer === 0) completeReload();
    }

    // Komando bıçağı kesme/saplama zamanlaması
    let meleeProgress = 0;
    if (meleeTimer > 0) {
      meleeTimer = Math.max(0, meleeTimer - dt);
      meleeProgress = 1 - meleeTimer / meleeDuration;
      if (!meleeHitDone && meleeProgress >= 0.4) {
        meleeHitDone = true;
        resolveMeleeHit();
      }
    }

    // El bombası fırlatma zamanlaması
    let throwProgress = 0;
    if (throwTimer > 0) {
      throwTimer = Math.max(0, throwTimer - dt);
      throwProgress = 1 - throwTimer / WEAPONS.grenade.throwDuration;
      if (!throwReleased && throwProgress >= WEAPONS.grenade.releasePoint) {
        throwReleased = true;
        releaseThrownGrenade();
      }
      if (throwTimer === 0) {
        if (returnSlotAfterThrow) {
          const target = returnSlotAfterThrow;
          returnSlotAfterThrow = null;
          switchSlot(target, true);
        } else if (grenadeCount <= 0) {
          switchSlot(lastGunSlot, true);
        }
      }
    }

    if (muzzleFlashTimer > 0) {
      muzzleFlashTimer -= dt;
      if (muzzleFlashTimer <= 0) {
        viewmodel.muzzleFlash.visible = false;
        muzzleLight.intensity = 0;
        worldMuzzleLight.intensity = 0;
      }
    } else if (muzzleLight.intensity > 0 || worldMuzzleLight.intensity > 0) {
      muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 60);
      worldMuzzleLight.intensity = Math.max(0, worldMuzzleLight.intensity - dt * 80);
    }

    const canAim = isGun && gameState.isLocked && !p.isOnLadder && reloadTimer <= 0 && drawTimer <= 0;
    const isAiming = adsHeld && canAim;
    adsBlend += ((isAiming ? 1 : 0) - adsBlend) * (1 - Math.exp(-def.adsSpeed * dt));

    const speed = Math.hypot(p.velocity.x, p.velocity.z);
    bobPhase += dt * (speed > 0.35 && p.isGrounded && !p.isOnLadder ? (p.isSprinting ? 13 : 8.5) : 1.6);
    const moveFactor = clamp(speed / 6, 0, 1.3);
    const bobScale = (1 - adsBlend * 0.85) * (p.isGrounded ? 1 : 0.15);
    const bobX = Math.cos(bobPhase) * 0.008 * moveFactor * bobScale;
    const bobY = Math.abs(Math.sin(bobPhase)) * -0.011 * moveFactor * bobScale;

    swayX += (0 - swayX) * (1 - Math.exp(-10 * dt));
    swayY += (0 - swayY) * (1 - Math.exp(-10 * dt));
    stepSpring(springZ, dt, 260, 19);
    stepSpring(springPitch, dt, 250, 18);
    stepSpring(springRoll, dt, 220, 17);
    slideKick = Math.max(0, slideKick - dt * 0.38);

    let posX = def.hipPos[0] + (def.adsPos[0] - def.hipPos[0]) * adsBlend + swayX + bobX;
    let posY = def.hipPos[1] + (def.adsPos[1] - def.hipPos[1]) * adsBlend + swayY + bobY;
    let posZ = def.hipPos[2] + (def.adsPos[2] - def.hipPos[2]) * adsBlend + springZ.pos;
    let rotX = springPitch.pos;
    let rotY = 0;
    let rotZ = springRoll.pos;

    if (drawTimer > 0) {
      const d = drawTimer / def.drawTime;
      posY -= d * 0.18;
      rotX -= d * 0.45;
    }
    if (p.isOnLadder) {
      posY -= 0.24;
      rotX -= 0.65;
    }
    if (meleeTimer > 0) {
      const swing = Math.sin(meleeProgress * Math.PI);
      if (meleeIsHeavy) {
        posZ -= swing * 0.19;
        posX -= swing * 0.08;
        rotX -= swing * 0.55;
      } else {
        posX -= swing * 0.22;
        posZ -= swing * 0.1;
        rotY += swing * 0.65;
        rotZ += swing * 0.85;
      }
    }
    if (throwTimer > 0) {
      if (throwProgress < 0.38) {
        const pull = throwProgress / 0.38;
        posZ += pull * 0.12;
        posY += pull * 0.06;
        rotX += pull * 0.45;
      } else {
        const push = (throwProgress - 0.38) / 0.62;
        posZ -= Math.sin(push * Math.PI) * 0.22;
        rotX -= Math.sin(push * Math.PI) * 0.85;
      }
    }
    if (reloadTimer > 0) {
      const tilt = Math.sin(reloadProgress * Math.PI);
      posY -= tilt * 0.08;
      rotX -= tilt * 0.32;
      rotZ += tilt * 0.45;
      if (viewmodel.magazine && viewmodel.magRestPos) {
        const drop = Math.sin(clamp(reloadProgress * 1.4, 0, 1) * Math.PI);
        viewmodel.magazine.position.set(
          viewmodel.magRestPos.x,
          viewmodel.magRestPos.y - drop * 0.14,
          viewmodel.magRestPos.z
        );
      }
    } else if (p.isSprinting && !isAiming && meleeTimer <= 0 && throwTimer <= 0) {
      rotY += 0.22;
      rotX -= 0.08;
    }

    weaponPivot.position.set(posX, posY, posZ);
    weaponPivot.rotation.set(rotX, rotY, rotZ);

    if (viewmodel.slide) {
      viewmodel.slide.position.z = viewmodel.slideRestZ + slideKick;
    }
    if (viewmodel.drum) {
      drumAngle += (drumTargetAngle - drumAngle) * (1 - Math.exp(-16 * dt));
      viewmodel.drum.rotation.z = drumAngle;
    }
    if (viewmodel.pumpForend && def.pumpDuration) {
      const pNorm = pumpTimer / def.pumpDuration;
      const slideBack =
        pNorm > 0 && pNorm < 0.82 ? Math.sin((pNorm / 0.82) * Math.PI) * 0.065 : 0;
      viewmodel.pumpForend.position.z = viewmodel.pumpRestZ + slideBack;
    }

    const isScoped = Boolean(def.scopeOverlay && isAiming && adsBlend > 0.72);
    if (isScoped && def.scopeType === 'bora12') {
      scopeRangeTimer -= dt;
      if (scopeRangeTimer <= 0) {
        scopeRangeTimer = 0.09;
        tmpRayDir.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        raycaster.set(camera.position, tmpRayDir);
        const rHits = raycaster.intersectObjects(collectRayTargets(), true);
        scopeRangeMeters = rHits.length > 0 ? Math.round(rHits[0].distance) : null;
      }
    } else {
      scopeRangeMeters = null;
      scopeRangeTimer = 0;
    }
    viewmodel.root.visible = !isScoped && !(throwTimer > 0 && throwReleased);

    p.weaponSpeedMult = activeSlot === 'melee' ? WEAPONS.knife.moveSpeedMult : 1.0;
    p.adsFovTarget = isAiming ? def.adsFov : null;
    p.adsSensitivityMult = isAiming ? def.adsSensitivityMult : 1.0;

    const primaryDef = getWeaponDef('primary');
    const effMagSize = getEffectiveMagSize(def, activeSlot);
    const maxGrenades = getMaxGrenades();
    const w = p.weapon;
    w.activeSlot = activeSlot;
    w.activeId = def.id;
    w.name = def.name;
    w.subtitle = def.subtitle;
    w.primaryId = primaryDef.id;
    w.primaryName = primaryDef.name;
    w.secondaryId = char.secondary;
    w.secondaryName = WEAPONS[char.secondary].name;
    w.mag = slotAmmo.mag;
    w.magSize = effMagSize;
    w.reserve = slotAmmo.reserve;
    w.grenades = grenadeCount;
    w.maxGrenades = maxGrenades;
    w.isMelee = Boolean(def.isMelee);
    w.isGrenade = Boolean(def.isGrenade);
    w.isAiming = isAiming;
    w.isReloading = reloadTimer > 0;
    w.reloadProgress = reloadProgress;
    w.isScoped = isScoped;
    w.scopeType = isScoped ? def.scopeType || 'standard' : null;
    w.scopeRangeMeters = scopeRangeMeters;
    w.adsBlend = adsBlend;
    w.adsSpeed = def.adsSpeed || 12;
    w.spread = computeCurrentSpread(def);
    w.emptyWarning =
      (isGun && slotAmmo.mag === 0) ||
      (def.isGrenade && grenadeCount === 0) ||
      emptyWarningTimer > 0;
    w.lowAmmo = isGun && slotAmmo.mag > 0 && slotAmmo.mag <= Math.ceil(effMagSize * 0.25);
  }

  selectCharacter(0);

  domElement.addEventListener('mousedown', handleMouseDown);
  window.addEventListener('mouseup', handleMouseUp);
  document.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('keydown', handleKeyDown);
  domElement.addEventListener('wheel', handleWheel, { passive: true });
  domElement.addEventListener('contextmenu', handleContextMenu);
  window.addEventListener('resize', handleResize);
  window.addEventListener('blur', clearInputs);

  function dispose() {
    domElement.removeEventListener('mousedown', handleMouseDown);
    window.removeEventListener('mouseup', handleMouseUp);
    document.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('keydown', handleKeyDown);
    domElement.removeEventListener('wheel', handleWheel);
    domElement.removeEventListener('contextmenu', handleContextMenu);
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('blur', clearInputs);
    engine.setOverlayRenderer(null);
    scene.remove(worldMuzzleLight);
    if (viewmodel) disposeObjectGroup(viewmodel.root);
    grenadeManager.dispose();
    if (ownsEffects) effects.dispose();
    if (ownsAudio) audio.dispose();
  }

  function refillAmmoAndGrenades() {
    const pDef = getWeaponDef('primary');
    const sDef = getWeaponDef('secondary');
    const pMagMax = getEffectiveMagSize(pDef, 'primary');
    const pResMax = getEffectiveReserveMax(pDef, 'primary');
    ammoState.primary.reserve = pResMax;
    ammoState.primary.mag = pMagMax;
    ammoState.secondary.reserve = sDef.reserveMax;
    if (ammoState.secondary.mag === 0) ammoState.secondary.mag = sDef.magSize;
    grenadeCount = getMaxGrenades();
    emptyWarningTimer = 0;
  }

  function equipPrimaryWeapon(weaponId, { refill = false } = {}) {
    const def = WEAPONS[weaponId];
    if (!def || def.slot !== 'primary') return false;
    cancelReload();
    primaryAmmoCache[equippedPrimaryId] = ammoState.primary;
    equippedPrimaryId = weaponId;
    if (gameState.armory) {
      gameState.armory.equippedPrimaryId = weaponId;
    }

    const effMag = getEffectiveMagSize(def, 'primary');
    const effRes = getEffectiveReserveMax(def, 'primary');
    if (!primaryAmmoCache[weaponId] || refill) {
      primaryAmmoCache[weaponId] = { mag: effMag, reserve: effRes };
    } else {
      primaryAmmoCache[weaponId].mag = Math.min(effMag, primaryAmmoCache[weaponId].mag);
      primaryAmmoCache[weaponId].reserve = Math.min(effRes, primaryAmmoCache[weaponId].reserve);
    }
    ammoState.primary = primaryAmmoCache[weaponId];

    activeSlot = 'primary';
    lastGunSlot = 'primary';
    drawTimer = def.drawTime;
    pumpTimer = 0;
    slideKick = 0;
    emptyWarningTimer = 0;
    rebuildViewmodel();
    audio.playEquip();
    return true;
  }

  function onPrimaryCapacityUpgraded() {
    const pDef = getWeaponDef('primary');
    const newMag = getEffectiveMagSize(pDef, 'primary');
    const newRes = getEffectiveReserveMax(pDef, 'primary');
    // Yükseltme sonrası tüm sahip olunan ana silahların şarjör & yedeğini genişlemiş kapasiteye doldur
    ammoState.primary.mag = newMag;
    ammoState.primary.reserve = newRes;
    for (const [id, st] of Object.entries(primaryAmmoCache)) {
      const d = WEAPONS[id];
      if (!d) continue;
      st.mag = Math.max(st.mag, getEffectiveMagSize(d, 'primary'));
      st.reserve = Math.max(st.reserve, getEffectiveReserveMax(d, 'primary'));
    }
  }

  function addGrenades(amount = 2) {
    const maxG = getMaxGrenades();
    grenadeCount = Math.min(maxG, grenadeCount + amount);
    emptyWarningTimer = 0;
  }

  function onOverdriveStart() {
    cancelReload();
    emptyWarningTimer = 0;
  }

  function resetAllEffects() {
    grenadeManager.clear();
    effects.clear?.();
    muzzleFlashTimer = 0;
    muzzleLight.intensity = 0;
    worldMuzzleLight.intensity = 0;
    if (viewmodel?.muzzleFlash) viewmodel.muzzleFlash.visible = false;
    springZ.pos = 0;
    springZ.vel = 0;
    springPitch.pos = 0;
    springPitch.vel = 0;
    springRoll.pos = 0;
    springRoll.vel = 0;
    clearInputs();
  }

  function addOneMagToActiveWeapon() {
    const order =
      activeSlot === 'secondary' ? ['secondary', 'primary'] : ['primary', 'secondary'];

    for (const slot of order) {
      const def = getWeaponDef(slot);
      const state = ammoState[slot];
      if (!def || !state) continue;
      const effResMax = getEffectiveReserveMax(def, slot);
      const effMag = getEffectiveMagSize(def, slot);
      if (state.reserve < effResMax) {
        const before = state.reserve;
        state.reserve = Math.min(effResMax, state.reserve + effMag);
        return {
          added: true,
          weaponName: def.name,
          amount: state.reserve - before,
        };
      }
    }
    return { added: false, weaponName: '', amount: 0 };
  }

  function addOneGrenade() {
    const maxG = getMaxGrenades();
    if (grenadeCount >= maxG) return false;
    grenadeCount += 1;
    emptyWarningTimer = 0;
    return true;
  }

  return {
    update,
    selectCharacter,
    switchSlot,
    equipPrimaryWeapon,
    onPrimaryCapacityUpgraded,
    refillAmmoAndGrenades,
    onOverdriveStart,
    addOneMagToActiveWeapon,
    addOneGrenade,
    addGrenades,
    resetAllEffects,
    dispose,
  };
}
