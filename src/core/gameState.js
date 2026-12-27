/**
 * Merkezi oyun durumu (Co-op uyumlu tek kaynak).
 * Faz 5'te çok oyunculu senkronizasyon doğrudan bu yapı üzerinden genişletilecektir.
 */
export function createGameState() {
  return {
    mode: 'solo',
    phase: 'menu',
    isLocked: false,
    remainingZombies: 10,
    bossActive: false,
    bossHp: 0,
    bossMaxHp: 2200,
    settings: {
      sensitivity: 1.0,
      volume: 0.38,
      graphicsQuality: 'medium',
      radioVoiceEnabled: true,
    },
    wave: {
      number: 1,
      state: 'active',
      totalToSpawn: 10,
      spawned: 0,
      remaining: 10,
      intermissionTimer: 0,
      bannerText: '',
      bannerSub: '',
      bannerTimer: 0,
    },
    player: {
      id: 'local',
      position: { x: -11.5, y: 0, z: 7.5 }, // Kavşak meydanı — karakola ve kuleye bakış
      velocity: { x: 0, y: 0, z: 0 },
      yaw: -1.0,
      pitch: 0,
      eyeHeight: 1.7,
      isGrounded: true,
      isSprinting: false,
      isCrouching: false,
      isOnLadder: false,
      isRepairing: false,
      flashlightOn: false,
      health: 100,
      armor: 50,
      maxArmor: 50,
      characterId: 'demir',
      characterName: 'Uzm. Çvş. Demir',
      characterRole: 'Taarruz',
      sprintMultiplier: 1.0,
      moveSpeedMultiplier: 1.0,
      reloadTimeMult: 0.8,
      meleeDamageResist: 0,
      flashlightBoost: 1.0,
      headshotBonusMult: 1.0,
      knifeDamageMult: 1.0,
      repairSpeedMult: 1.0,
      overdriveActive: false,
      doubleBuffTimer: 0,
      weaponSpeedMult: 1.0,
      adsFovTarget: null,
      adsSensitivityMult: 1.0,
      ability: {
        id: 'overdrive',
        name: 'Taarruz Dopingi',
        colorHex: '#f5b841',
        state: 'ready', // 'ready' | 'active' | 'cooldown'
        activeTimer: 0,
        activeDuration: 10,
        cooldownTimer: 0,
        cooldownDuration: 35,
        readyRatio: 1,
      },
      weapon: {
        activeSlot: 'primary',
        activeId: 'mpt76',
        name: 'MPT-76',
        subtitle: '2053 Piyade Tüfeği',
        primaryId: 'mpt76',
        primaryName: 'MPT-76',
        secondaryId: 'sar9',
        secondaryName: 'SAR-9',
        mag: 25,
        magSize: 25,
        reserve: 150,
        grenades: 3,
        maxGrenades: 3,
        isMelee: false,
        isGrenade: false,
        isAiming: false,
        isReloading: false,
        reloadProgress: 0,
        isScoped: false,
        scopeType: null,
        scopeRangeMeters: null,
        adsBlend: 0,
        adsSpeed: 13,
        spread: 0.016,
        emptyWarning: false,
        lowAmmo: false,
      },
    },
    world: {
      hatchOpen: false,
      activeZombies: 0,
      supplyAmmoCooldown: 0,
      supplyMedUsedWave: 0,
      thermalScanActive: false,
      thermalScanTimer: 0,
      activeFlare: null,
      activeTurret: null,
      boss: {
        active: false,
        name: 'AKSARAY GOLYATI',
        hp: 0,
        maxHp: 2200,
        slamTelegraph: false,
      },
      supplyDrop: {
        active: false,
        x: 0,
        y: -5.5,
        z: 3.8,
        timer: 0,
        maxTimer: 45,
      },
    },
    barricades: {
      door_west: {
        id: 'door_west',
        label: 'Batı Kapısı Barikatı',
        kind: 'door',
        hp: 100,
        maxHp: 100,
        stage: 4,
        underAttack: false,
        breached: false,
      },
      door_north: {
        id: 'door_north',
        label: 'Kuzey Kapısı Barikatı',
        kind: 'door',
        hp: 100,
        maxHp: 100,
        stage: 4,
        underAttack: false,
        breached: false,
      },
      window_east: {
        id: 'window_east',
        label: 'Doğu Mazgal Barikatı',
        kind: 'window',
        hp: 100,
        maxHp: 100,
        stage: 4,
        underAttack: false,
        breached: false,
      },
      window_south: {
        id: 'window_south',
        label: 'Güney Mazgal Barikatı',
        kind: 'window',
        hp: 100,
        maxHp: 100,
        stage: 4,
        underAttack: false,
        breached: false,
      },
      hatch: {
        id: 'hatch',
        label: 'Gizli Altgeçit Kapağı',
        kind: 'hatch',
        hp: 150,
        maxHp: 150,
        stage: 4,
        isOpen: false,
        underAttack: false,
        breached: false,
      },
    },
    activeSupplyDrop: {
      active: false,
      x: 0,
      y: -5.5,
      z: 3.8,
      timer: 0,
      maxTimer: 45,
    },
    players: {
      local: {
        id: 'local',
        characterId: 'demir',
        characterName: 'Uzm. Çvş. Demir',
        position: { x: -11.5, y: 0, z: 7.5 },
        yaw: -1.0,
        pitch: 0,
        health: 100,
        armor: 50,
        maxArmor: 50,
        score: 0,
        activeWeaponId: 'mpt76',
        activeSlot: 'primary',
        isRepairing: false,
        flashlightOn: false,
        ability: {
          id: 'overdrive',
          state: 'ready',
          activeTimer: 0,
          cooldownTimer: 0,
          readyRatio: 1,
        },
      },
    },
    turrets: [],
    flares: [],
    stats: {
      kills: 0,
      headshots: 0,
      score: 0,
      grenadeMultiKills: 0,
    },
    armory: {
      isOpen: false,
      ownedPrimaryIds: ['mpt76'],
      equippedPrimaryId: 'mpt76',
      upgrades: {
        damage: 0,
        capacity: 0,
        handling: 0,
      },
      extraGrenadeCapacity: 0,
      armorUpgradesBought: 0,
    },
    ui: {
      interactPrompt: null,
      repairState: null,
      characterToast: null,
      supplyToast: null,
      hitmarker: null,
      headshotBanner: null,
      killPulseTimer: 0,
      damageFlash: 0,
      shockFlash: 0,
      abilityOverlay: null,
      damageIndicators: [],
      radioBanner: null,
      showDevTelemetry: false,
      killFeed: [],
    },
    perf: {
      fps: 0,
      frameMs: 0,
      drawCalls: 0,
      triangles: 0,
    },
  };
}

/**
 * Faz 5 Co-op ağ senkronizasyonu için tüm düz/serileştirilebilir alanları
 * sıfır bellek ayırmayla (GC dostu) güncel tutar.
 */
export function syncCoopState(gs) {
  const p = gs.player;
  const b = gs.world.boss;
  const sd = gs.world.supplyDrop;

  gs.remainingZombies = gs.wave.remaining ?? 0;
  gs.bossActive = Boolean(b?.active);
  gs.bossHp = b ? Math.max(0, Math.round(b.hp)) : 0;
  gs.bossMaxHp = b ? b.maxHp : 2200;

  if (gs.barricades?.hatch) {
    gs.barricades.hatch.isOpen = Boolean(gs.world.hatchOpen);
  }

  const asd = gs.activeSupplyDrop;
  if (asd && sd) {
    asd.active = Boolean(sd.active);
    asd.x = Number(sd.x.toFixed(2));
    asd.y = Number(sd.y.toFixed(2));
    asd.z = Number(sd.z.toFixed(2));
    asd.timer = Number(Math.max(0, sd.timer).toFixed(2));
    asd.maxTimer = sd.maxTimer;
  }

  const lp = gs.players[p.id] || gs.players.local;
  if (lp) {
    lp.id = p.id;
    lp.characterId = p.characterId;
    lp.characterName = p.characterName;
    lp.position.x = Number(p.position.x.toFixed(2));
    lp.position.y = Number(p.position.y.toFixed(2));
    lp.position.z = Number(p.position.z.toFixed(2));
    lp.yaw = Number(p.yaw.toFixed(3));
    lp.pitch = Number(p.pitch.toFixed(3));
    lp.health = Math.max(0, Math.round(p.health));
    lp.armor = Math.max(0, Math.round(p.armor));
    lp.maxArmor = p.maxArmor || 50;
    lp.score = gs.stats.score || 0;
    lp.activeWeaponId = p.weapon.activeId;
    lp.activeSlot = p.weapon.activeSlot;
    lp.isRepairing = Boolean(p.isRepairing);
    lp.flashlightOn = Boolean(p.flashlightOn);
    lp.ability.id = p.ability.id;
    lp.ability.state = p.ability.state;
    lp.ability.activeTimer = Number(p.ability.activeTimer.toFixed(2));
    lp.ability.cooldownTimer = Number(p.ability.cooldownTimer.toFixed(2));
    lp.ability.readyRatio = Number(p.ability.readyRatio.toFixed(3));
  }

  // Aktif taretler ve işaret fişekleri listesi (Faz 5 çok oyunculu çoğul liste formatı)
  const t = gs.world.activeTurret;
  if (t && t.active) {
    if (gs.turrets.length === 0) {
      gs.turrets.push({
        id: 'turret_local',
        ownerId: p.id,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        timer: 0,
        maxTimer: 25,
        kills: 0,
      });
    }
    const item = gs.turrets[0];
    item.ownerId = p.id;
    item.x = Number(t.x.toFixed(2));
    item.y = Number(t.y.toFixed(2));
    item.z = Number(t.z.toFixed(2));
    item.yaw = Number((t.yaw ?? 0).toFixed(3));
    item.timer = Number(Math.max(0, t.timer).toFixed(2));
    item.maxTimer = t.maxTimer;
    item.kills = t.kills || 0;
  } else if (gs.turrets.length > 0) {
    gs.turrets.length = 0;
  }

  const f = gs.world.activeFlare;
  if (f && f.active) {
    if (gs.flares.length === 0) {
      gs.flares.push({
        id: 'flare_local',
        ownerId: p.id,
        x: 0,
        y: 0,
        z: 0,
        radius: 12,
        timer: 0,
        maxTimer: 12,
      });
    }
    const item = gs.flares[0];
    item.ownerId = p.id;
    item.x = Number(f.x.toFixed(2));
    item.y = Number(f.y.toFixed(2));
    item.z = Number(f.z.toFixed(2));
    item.radius = f.radius || 12;
    item.timer = Number(Math.max(0, f.timer).toFixed(2));
    item.maxTimer = f.maxTimer;
  } else if (gs.flares.length > 0) {
    gs.flares.length = 0;
  }
}

/**
 * Faz 5 sunucu-istemci aktarımı için tamamen saf JSON-serileştirilebilir durum paketi üretir.
 */
export function serializeCoopSnapshot(gs) {
  syncCoopState(gs);
  return {
    mode: gs.mode,
    phase: gs.phase,
    wave: {
      number: gs.wave.number,
      state: gs.wave.state,
      totalToSpawn: gs.wave.totalToSpawn,
      spawned: gs.wave.spawned,
      remaining: gs.wave.remaining,
    },
    remainingZombies: gs.remainingZombies,
    bossActive: gs.bossActive,
    bossHp: gs.bossHp,
    bossMaxHp: gs.bossMaxHp,
    barricades: gs.barricades,
    activeSupplyDrop: gs.activeSupplyDrop,
    players: gs.players,
    turrets: gs.turrets,
    flares: gs.flares,
  };
}
