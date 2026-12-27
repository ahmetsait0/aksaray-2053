import * as THREE from 'three';
import { CHARACTERS_BY_ID } from '../data/characters.js';
import { createAbilityObjects } from './abilityObjects.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * 5 Uzman Çavuş [Q] Aktif Taktik Yetenek ve Pasif Senkronizasyon Yöneticisi:
 * - Demir: Taarruz Dopingi (10 sn / 35 sn)
 * - Kaya: Şok Darbesi (7.5m halka / 28 sn)
 * - Kartal: Taktik Termal Tarama (12 sn / 35 sn)
 * - Şahin: Taktik İşaret Fişeği (12 sn / 30 sn)
 * - Polat: Otomatik Nöbetçi Taret (25 sn / 45 sn)
 */
export function createAbilityManager({
  scene,
  camera,
  world,
  gameState,
  zombieManager,
  weaponSystem,
  fpsController,
  effects,
  audio,
  radio,
  onRecordKill,
}) {
  const objects = createAbilityObjects(scene);

  // Şok dalgası animasyon durumu
  const shockState = {
    active: false,
    elapsed: 0,
    duration: 0.56,
  };

  // İşaret fişeği fizik ve çalışma durumu
  const flareState = {
    active: false,
    settled: false,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    timer: 0,
    maxTimer: 12,
    smokeTimer: 0,
    flickerTime: 0,
  };

  // Nöbetçi taret çalışma durumu (en fazla 1 aktif)
  const turretState = {
    active: false,
    pos: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    idlePhase: 0,
    timer: 0,
    maxTimer: 25,
    fireCooldown: 0,
    muzzleFlashTimer: 0,
    kills: 0,
  };

  const tmpForward = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpUp = new THREE.Vector3();
  const tmpMuzzleWorld = new THREE.Vector3();
  const tmpTargetPos = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();

  function getActiveCharDef() {
    return CHARACTERS_BY_ID[gameState.player.characterId] || CHARACTERS_BY_ID.demir;
  }

  function syncCharacterAbilityAndPassives() {
    const char = getActiveCharDef();
    const p = gameState.player;
    const pass = char.passive || {};
    const ab = char.ability;

    p.moveSpeedMultiplier = char.moveSpeedMultiplier ?? 1.0;
    p.sprintMultiplier = char.sprintMultiplier ?? 1.0;
    p.reloadTimeMult = pass.reloadTimeMult ?? 1.0;
    p.meleeDamageResist = pass.meleeDamageResist ?? 0;
    p.flashlightBoost = pass.flashlightBoost ?? 1.0;
    p.headshotBonusMult = pass.headshotBonusMult ?? 1.0;
    p.knifeDamageMult = pass.knifeDamageMult ?? 1.0;
    p.repairSpeedMult = pass.repairSpeedMult ?? 1.0;
    p.overdriveActive = false;

    const abState = p.ability;
    abState.id = ab.id;
    abState.name = ab.name;
    abState.colorHex = ab.colorHex;
    abState.state = 'ready';
    abState.activeTimer = 0;
    abState.activeDuration = ab.duration;
    abState.cooldownTimer = 0;
    abState.cooldownDuration = ab.cooldown;
    abState.readyRatio = 1;

    fpsController?.syncCharacterPassives?.();
  }

  function pointBlockedByColliders(x, y, z, radius = 0.34, height = 1.15) {
    const spanBottom = y + 0.14;
    const spanTop = y + height;
    for (let i = 0; i < world.colliders.length; i += 1) {
      const c = world.colliders[i];
      if (spanTop <= c.minY || spanBottom >= c.maxY) continue;
      if (
        x + radius > c.minX &&
        x - radius < c.maxX &&
        z + radius > c.minZ &&
        z - radius < c.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  function computeTurretPlacement() {
    const p = gameState.player;
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    let bestX = p.position.x;
    let bestZ = p.position.z;

    for (let dist = 0.4; dist <= 2.05; dist += 0.2) {
      const cx = clamp(p.position.x + fx * dist, world.bounds.minX + 0.8, world.bounds.maxX - 0.8);
      const cz = clamp(p.position.z + fz * dist, world.bounds.minZ + 0.8, world.bounds.maxZ - 0.8);
      if (pointBlockedByColliders(cx, p.position.y, cz, 0.36, 1.2)) {
        break;
      }
      bestX = cx;
      bestZ = cz;
    }

    const groundY = world.groundHeightAt(bestX, bestZ, p.position.y);
    return { x: bestX, y: groundY, z: bestZ, yaw: Math.atan2(fx, fz) };
  }

  function activateDemir(ab) {
    gameState.player.overdriveActive = true;
    gameState.ui.abilityOverlay = 'overdrive';
    weaponSystem?.onOverdriveStart?.();
    audio.playAbilityOverdrive?.();
    radio?.trigger?.(ab.radioKey);
  }

  function activateKaya(ab) {
    const pPos = gameState.player.position;
    shockState.active = true;
    shockState.elapsed = 0;
    objects.shockGroup.position.set(pPos.x, pPos.y + 0.2, pPos.z);
    objects.shockGroup.scale.setScalar(0.35);
    objects.shockGroup.visible = true;
    objects.shockTorusMat.opacity = 0.95;
    objects.shockDiscMat.opacity = 0.55;
    objects.shockLight.intensity = 38;

    gameState.ui.shockFlash = 0.75;
    fpsController?.addShake?.(0.22);
    audio.playAbilityShockwave?.();
    radio?.trigger?.(ab.radioKey);

    const res = zombieManager?.applyShockwave?.(pPos, 7.5, 35, 3.5, 3.5);
    if (res && res.killCount > 0) {
      onRecordKill?.({
        weaponName: 'Şok Darbesi',
        zombieName: `${res.killCount} Zombi`,
        isHeadshot: false,
        count: res.killCount,
        isGrenade: true,
      });
    }
    if (res && res.hitCount > 0) {
      audio.playHitmarker?.(false);
    }
  }

  function activateKartal(ab) {
    gameState.world.thermalScanActive = true;
    gameState.world.thermalScanTimer = ab.duration;
    gameState.ui.abilityOverlay = 'thermal';
    audio.playAbilityThermal?.();
    radio?.trigger?.(ab.radioKey);
  }

  function activateSahin(ab) {
    tmpForward.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    tmpRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    tmpUp.set(0, 1, 0).applyQuaternion(camera.quaternion);

    flareState.active = true;
    flareState.settled = false;
    flareState.timer = ab.duration;
    flareState.maxTimer = ab.duration;
    flareState.smokeTimer = 0;
    flareState.flickerTime = 0;

    flareState.pos
      .copy(camera.position)
      .addScaledVector(tmpForward, 0.55)
      .addScaledVector(tmpRight, 0.14)
      .addScaledVector(tmpUp, -0.08);
    flareState.vel.copy(tmpForward).multiplyScalar(13.5);
    flareState.vel.y += 2.6;

    objects.flareGroup.position.copy(flareState.pos);
    objects.flareGroup.rotation.set(0.2, gameState.player.yaw, 0.1);
    objects.flareGroup.visible = true;
    objects.flareLight.intensity = 28;

    gameState.world.activeFlare = {
      active: true,
      x: flareState.pos.x,
      y: flareState.pos.y,
      z: flareState.pos.z,
      radius: 12,
      timer: ab.duration,
      maxTimer: ab.duration,
    };

    audio.playAbilityFlare?.();
    radio?.trigger?.(ab.radioKey);
  }

  function activatePolat(ab) {
    const place = computeTurretPlacement();
    turretState.active = true;
    turretState.pos.set(place.x, place.y, place.z);
    turretState.yaw = place.yaw;
    turretState.pitch = 0;
    turretState.idlePhase = 0;
    turretState.timer = ab.duration;
    turretState.maxTimer = ab.duration;
    turretState.fireCooldown = 0.25;
    turretState.muzzleFlashTimer = 0;
    turretState.kills = 0;

    objects.turretGroup.position.copy(turretState.pos);
    objects.turretGroup.visible = true;
    objects.turretHead.rotation.y = turretState.yaw;
    objects.turretPitchPivot.rotation.x = 0;
    objects.laserBeam.scale.set(1, 1, 8);
    objects.setTurretTimerRatio(1);

    gameState.world.activeTurret = {
      active: true,
      x: place.x,
      y: place.y,
      z: place.z,
      yaw: place.yaw,
      timer: ab.duration,
      maxTimer: ab.duration,
      kills: 0,
    };

    audio.playTurretDeploy?.();
    radio?.trigger?.(ab.radioKey);
  }

  function triggerAbility() {
    if (gameState.phase !== 'playing' || !gameState.isLocked) return false;
    const abState = gameState.player.ability;
    if (abState.state !== 'ready') {
      audio.playEmptyClick?.();
      return false;
    }

    const char = getActiveCharDef();
    const ab = char.ability;

    if (ab.duration > 0) {
      abState.state = 'active';
      abState.activeTimer = ab.duration;
      abState.activeDuration = ab.duration;
      abState.cooldownTimer = 0;
      abState.readyRatio = 1;
    } else {
      abState.state = 'cooldown';
      abState.activeTimer = 0;
      abState.cooldownTimer = ab.cooldown;
      abState.cooldownDuration = ab.cooldown;
      abState.readyRatio = 0;
    }

    if (ab.id === 'overdrive') activateDemir(ab);
    else if (ab.id === 'shockwave') activateKaya(ab);
    else if (ab.id === 'thermal_scan') activateKartal(ab);
    else if (ab.id === 'tactical_flare') activateSahin(ab);
    else if (ab.id === 'sentry_turret') activatePolat(ab);

    return true;
  }

  function updateShockwave(dt) {
    if (!shockState.active) return;
    shockState.elapsed += dt;
    const t = Math.min(1, shockState.elapsed / shockState.duration);
    const radius = 0.4 + (7.5 - 0.4) * (1 - Math.pow(1 - t, 3));
    objects.shockGroup.scale.set(radius, 1, radius);
    objects.shockTorusMat.opacity = (1 - t) * 0.92;
    objects.shockDiscMat.opacity = (1 - t) * 0.45;
    objects.shockLight.intensity = (1 - t) * 36;

    if (t >= 1) {
      shockState.active = false;
      objects.shockGroup.visible = false;
      objects.shockLight.intensity = 0;
    }
  }

  function updateFlare(dt) {
    if (!flareState.active) return;
    flareState.timer -= dt;
    flareState.flickerTime += dt;

    if (!flareState.settled) {
      const prevPos = flareState.pos.clone();
      flareState.vel.y -= 18.5 * dt;
      flareState.pos.addScaledVector(flareState.vel, dt);

      const r = 0.08;
      for (let i = 0; i < world.colliders.length; i += 1) {
        const c = world.colliders[i];
        if (
          flareState.pos.x + r > c.minX &&
          flareState.pos.x - r < c.maxX &&
          flareState.pos.y + r > c.minY &&
          flareState.pos.y - r < c.maxY &&
          flareState.pos.z + r > c.minZ &&
          flareState.pos.z - r < c.maxZ
        ) {
          if (prevPos.x <= c.minX - r || prevPos.x >= c.maxX + r) {
            flareState.pos.x = prevPos.x;
            flareState.vel.x *= -0.45;
          } else if (prevPos.z <= c.minZ - r || prevPos.z >= c.maxZ + r) {
            flareState.pos.z = prevPos.z;
            flareState.vel.z *= -0.45;
          } else {
            flareState.pos.y = prevPos.y;
            flareState.vel.y *= -0.35;
          }
          break;
        }
      }

      flareState.pos.x = clamp(flareState.pos.x, world.bounds.minX + 0.4, world.bounds.maxX - 0.4);
      flareState.pos.z = clamp(flareState.pos.z, world.bounds.minZ + 0.4, world.bounds.maxZ - 0.4);

      const floorY = world.groundHeightAt(flareState.pos.x, flareState.pos.z, prevPos.y);
      if (flareState.pos.y <= floorY + 0.05) {
        flareState.pos.y = floorY + 0.05;
        if (Math.abs(flareState.vel.y) > 1.2) {
          flareState.vel.y = -flareState.vel.y * 0.34;
          flareState.vel.x *= 0.62;
          flareState.vel.z *= 0.62;
        } else {
          flareState.vel.set(0, 0, 0);
          flareState.settled = true;
        }
      }

      objects.flareGroup.position.copy(flareState.pos);
      if (!flareState.settled) {
        objects.flareGroup.rotation.y += dt * 7;
        objects.flareGroup.rotation.x += dt * 5;
      } else {
        objects.flareGroup.rotation.x = 0;
      }
    }

    const fade = clamp(flareState.timer / 1.5, 0, 1);
    const flicker = 0.85 + Math.sin(flareState.flickerTime * 29) * 0.12 + Math.cos(flareState.flickerTime * 47) * 0.08;
    objects.flareLight.intensity = 28 * fade * flicker;
    objects.flareAura.scale.setScalar(0.88 + flicker * 0.25);

    flareState.smokeTimer -= dt;
    if (flareState.smokeTimer <= 0) {
      flareState.smokeTimer = 0.09;
      effects.spawnFlareSmoke?.(flareState.pos);
    }

    if (gameState.world.activeFlare) {
      gameState.world.activeFlare.x = flareState.pos.x;
      gameState.world.activeFlare.y = flareState.pos.y;
      gameState.world.activeFlare.z = flareState.pos.z;
      gameState.world.activeFlare.timer = Math.max(0, flareState.timer);
    }

    if (flareState.timer <= 0) {
      flareState.active = false;
      objects.flareGroup.visible = false;
      objects.flareLight.intensity = 0;
      gameState.world.activeFlare = null;
    }
  }

  function updateTurret(dt) {
    if (!turretState.active) return;
    turretState.timer -= dt;
    turretState.fireCooldown = Math.max(0, turretState.fireCooldown - dt);

    if (turretState.muzzleFlashTimer > 0) {
      turretState.muzzleFlashTimer -= dt;
      if (turretState.muzzleFlashTimer <= 0) {
        objects.turretMuzzleFlash.visible = false;
      }
    }

    const ratio = clamp(turretState.timer / turretState.maxTimer, 0, 1);
    objects.setTurretTimerRatio(ratio);
    objects.timerBarGroup.lookAt(camera.position);

    if (gameState.world.activeTurret) {
      gameState.world.activeTurret.timer = Math.max(0, turretState.timer);
      gameState.world.activeTurret.yaw = turretState.yaw;
      gameState.world.activeTurret.kills = turretState.kills;
    }

    // 18m menzilde görüş hattında en yakın zombiyi seç
    const activeZombies = zombieManager?.getActiveZombies?.() || [];
    const originX = turretState.pos.x;
    const originY = turretState.pos.y + 0.98;
    const originZ = turretState.pos.z;

    let bestTarget = null;
    let bestDist = 18.0;
    for (let i = 0; i < activeZombies.length; i += 1) {
      const z = activeZombies[i];
      if (!z || z.hp <= 0) continue;
      const dy = z.pos.y + 1.0 - originY;
      if (Math.abs(dy) > 4.2) continue;
      const dx = z.pos.x - originX;
      const dz = z.pos.z - originZ;
      const dist = Math.hypot(dx, dz);
      if (dist > bestDist || dist < 0.35) continue;
      if (
        !zombieManager.hasDirectPathXZ?.(
          originX,
          originZ,
          z.pos.x,
          z.pos.z,
          Math.min(turretState.pos.y, z.pos.y),
          0.14,
          true
        )
      ) {
        continue;
      }
      bestDist = dist;
      bestTarget = z;
    }

    if (bestTarget) {
      tmpTargetPos.set(
        bestTarget.pos.x,
        bestTarget.pos.y + 1.08 * bestTarget.type.scale,
        bestTarget.pos.z
      );
      const dx = tmpTargetPos.x - originX;
      const dy = tmpTargetPos.y - originY;
      const dz = tmpTargetPos.z - originZ;
      const distXZ = Math.hypot(dx, dz) || 0.001;
      const targetYaw = Math.atan2(dx, dz);
      const targetPitch = clamp(-Math.atan2(dy, distXZ), -0.45, 0.45);

      let diff = targetYaw - turretState.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turretState.yaw += diff * Math.min(1, dt * 15);
      turretState.pitch += (targetPitch - turretState.pitch) * Math.min(1, dt * 15);

      objects.turretHead.rotation.y = turretState.yaw;
      objects.turretPitchPivot.rotation.x = turretState.pitch;
      objects.laserBeam.scale.set(1, 1, Math.min(18, Math.hypot(dx, dy, dz)));

      if (Math.abs(diff) < 0.28 && turretState.fireCooldown <= 0) {
        turretState.fireCooldown = 1 / 6; // Saniyede 6 mermi
        turretState.muzzleFlashTimer = 0.045;
        objects.turretMuzzleFlash.visible = true;
        objects.turretMuzzleFlash.rotation.z = Math.random() * Math.PI * 2;

        objects.turretGroup.updateMatrixWorld(true);
        objects.turretMuzzlePoint.getWorldPosition(tmpMuzzleWorld);
        tmpDir.copy(tmpTargetPos).sub(tmpMuzzleWorld).normalize();

        effects.spawnTracer?.(tmpMuzzleWorld, tmpTargetPos, 0xffaa38);
        audio.playTurretShot?.();

        const res = zombieManager.damageZombie(bestTarget.id, 18, {
          isHeadshot: false,
          hitPoint: tmpTargetPos.clone(),
          hitNormal: tmpDir.clone().negate(),
          knockbackDir: tmpDir.clone(),
          knockbackForce: 1.5,
        });
        if (res.killed) {
          turretState.kills += 1;
          onRecordKill?.({
            weaponName: 'Nöbetçi Taret',
            zombieName: res.zombieName,
            isHeadshot: false,
            count: 1,
            isGrenade: false,
          });
        }
      }
    } else {
      // Boşta çevre taraması
      turretState.idlePhase += dt * 1.4;
      objects.turretHead.rotation.y = turretState.yaw + Math.sin(turretState.idlePhase) * 0.55;
      objects.turretPitchPivot.rotation.x *= Math.exp(-8 * dt);
      objects.laserBeam.scale.set(1, 1, 7.5);
    }

    if (turretState.timer <= 0) {
      turretState.active = false;
      objects.turretGroup.visible = false;
      objects.turretMuzzleFlash.visible = false;
      gameState.world.activeTurret = null;
      effects.spawnTurretShutdownSmoke?.(
        new THREE.Vector3(turretState.pos.x, turretState.pos.y + 0.95, turretState.pos.z)
      );
      audio.playTurretShutdown?.();
    }
  }

  function update(rawDt) {
    const dt = Math.min(rawDt, 0.05);

    if (gameState.ui.shockFlash > 0) {
      gameState.ui.shockFlash = Math.max(0, gameState.ui.shockFlash - dt * 2.4);
    }

    const abState = gameState.player.ability;
    if (abState.state === 'active') {
      abState.activeTimer = Math.max(0, abState.activeTimer - dt);
      abState.readyRatio =
        abState.activeDuration > 0 ? abState.activeTimer / abState.activeDuration : 0;

      if (abState.id === 'thermal_scan') {
        gameState.world.thermalScanTimer = abState.activeTimer;
      }

      if (abState.activeTimer <= 0) {
        if (abState.id === 'overdrive') {
          gameState.player.overdriveActive = false;
          if (gameState.ui.abilityOverlay === 'overdrive') {
            gameState.ui.abilityOverlay = null;
          }
        } else if (abState.id === 'thermal_scan') {
          gameState.world.thermalScanActive = false;
          gameState.world.thermalScanTimer = 0;
          if (gameState.ui.abilityOverlay === 'thermal') {
            gameState.ui.abilityOverlay = null;
          }
        }
        abState.state = 'cooldown';
        abState.cooldownTimer = abState.cooldownDuration;
        abState.readyRatio = 0;
      }
    } else if (abState.state === 'cooldown') {
      abState.cooldownTimer = Math.max(0, abState.cooldownTimer - dt);
      abState.readyRatio =
        abState.cooldownDuration > 0
          ? 1 - abState.cooldownTimer / abState.cooldownDuration
          : 1;
      if (abState.cooldownTimer <= 0) {
        abState.state = 'ready';
        abState.readyRatio = 1;
      }
    }

    updateShockwave(dt);
    updateFlare(dt);
    updateTurret(dt);
  }

  function reset() {
    shockState.active = false;
    flareState.active = false;
    turretState.active = false;
    objects.hideAll();
    gameState.player.overdriveActive = false;
    gameState.world.thermalScanActive = false;
    gameState.world.thermalScanTimer = 0;
    gameState.world.activeFlare = null;
    gameState.world.activeTurret = null;
    if (gameState.turrets) gameState.turrets.length = 0;
    if (gameState.flares) gameState.flares.length = 0;
    gameState.ui.abilityOverlay = null;
    gameState.ui.shockFlash = 0;
    syncCharacterAbilityAndPassives();
  }

  function dispose() {
    reset();
    objects.dispose();
  }

  return {
    syncCharacterAbilityAndPassives,
    triggerAbility,
    update,
    reset,
    dispose,
  };
}
