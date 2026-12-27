import * as THREE from 'three';
import { createBossModel, BOSS_ZOMBIE_ID } from './bossModel.js';

const BOSS_SPAWN_NODES = ['sp_selcuklu', 'sp_se_tower', 'sp_nw_bazaar'];

const OUTER_SIEGE_TARGETS = [
  { id: 'door_west', x: -6.45, z: 0.0 },
  { id: 'door_north', x: 0.6, z: -6.45 },
  { id: 'window_east', x: 6.45, z: -1.62 },
  { id: 'window_south', x: 1.85, z: 6.45 },
];

const OUTER_RING_NODES = [
  'ring_w',
  'ring_nw',
  'ring_n',
  'ring_ne',
  'ring_e',
  'ring_se',
  'ring_s',
  'ring_sw',
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Bölge Lideri Boss ("Aksaray Golyatı") yapay zekâ ve savaş yöneticisi:
 * - Her 5. dalgada gelir (2200 HP, sonraki her 5. dalgada +%40).
 * - Dış kavşak yollarını kullanır; dar kapılarda sıkışmaz, barikatlara 50 hasar vurur.
 * - 2 saldırı: Ağır yumruk (35 hasar + savurma) ve 10 sn'de bir 1.2 sn uyarılı kırmızı yer şok dalgası.
 */
export function createBossManager({
  scene,
  world,
  navigation,
  gameState,
  effects,
  audio,
  radio,
  fpsController,
  onPlayerDamage,
  onBarricadeBreak,
  onBossKilled,
}) {
  const model = createBossModel(scene);
  const pos = model.root.position;
  const radius = 0.85;
  const baseSpeed = 2.4;

  let active = false;
  let dying = false;
  let deathAge = 0;
  let hp = 0;
  let maxHp = 2200;
  let yaw = 0;
  let walkPhase = 0;
  let lastFootHalfCycle = 0;
  let hitFlashTimer = 0;
  let stunTimer = 0;
  let stunSparkTimer = 0;
  let isThermalMarked = false;

  let meleeCooldown = 0.8;
  let meleeWindupTimer = 0;
  let meleeWindupActive = false;
  let meleeTargetType = 'player';
  let meleeBarricadeId = null;
  let meleeAnimTimer = 0;

  let slamCooldown = 7.5;
  let slamWindupTimer = 0;
  let slamWindupActive = false;
  let slamWaveActive = false;
  let slamWaveElapsed = 0;

  let path = [];
  let pathIndex = 0;
  let repathTimer = 0;
  let stuckTimer = 0;
  const stuckAnchor = new THREE.Vector3();
  const knockbackVel = new THREE.Vector3();
  const tmpSparkPos = new THREE.Vector3();
  const tmpPushDir = new THREE.Vector3();
  let patrolIdx = 0;
  let corePulseTime = 0;

  function syncHudState() {
    const b = gameState.world.boss;
    if (!b) return;
    b.active = active;
    b.name = 'AKSARAY GOLYATI';
    b.hp = Math.max(0, Math.round(hp));
    b.maxHp = maxHp;
    b.slamTelegraph = active && slamWindupActive;
  }

  function isOutsideKarakol(x, z) {
    return Math.abs(x) > 5.55 || Math.abs(z) > 5.55;
  }

  function pickSiegeTarget(pPos) {
    // Önce sağlam barikatlardan oyuncuya en yakın olanı, yoksa oyuncuya en yakın dış kapıyı seç
    let bestIntact = null;
    let bestIntactDist = Infinity;
    let bestAny = OUTER_SIEGE_TARGETS[0];
    let bestAnyDist = Infinity;

    for (const s of OUTER_SIEGE_TARGETS) {
      const d = Math.hypot(s.x - pPos.x, s.z - pPos.z);
      if (d < bestAnyDist) {
        bestAnyDist = d;
        bestAny = s;
      }
      if (world.barricades?.isBlockedForZombie?.(s.id) && d < bestIntactDist) {
        bestIntactDist = d;
        bestIntact = s;
      }
    }
    return bestIntact || bestAny;
  }

  function computeOuterPath(goalPos) {
    const raw = navigation.findPath(pos, goalPos, false);
    // Boss asla dar karakol içine veya altgeçide girmez
    const filtered = raw.filter((id) => {
      const n = navigation.getNode(id);
      if (!n) return false;
      if (n.layer === 'underpass' || n.layer === 'roof') return false;
      if (n.layer === 'karakol' && !id.endsWith('_out')) return false;
      return true;
    });
    path = filtered;
    pathIndex = 0;
    if (path.length > 1) {
      const n0 = navigation.getNode(path[0]);
      if (n0 && Math.hypot(n0.x - pos.x, n0.z - pos.z) < 2.2) {
        pathIndex = 1;
      }
    }
    repathTimer = 1.1;
  }

  function resolveHorizontalCollision(dx, dz) {
    const spanBottom = pos.y + 0.2;
    const spanTop = pos.y + 2.8;
    const doorCols = world.barricades?.getZombieDoorColliders?.() || [];

    const pushAxis = (axis, delta, list) => {
      for (let i = 0; i < list.length; i += 1) {
        const c = list[i];
        if (spanTop <= c.minY || spanBottom >= c.maxY) continue;
        if (
          pos.x + radius > c.minX &&
          pos.x - radius < c.maxX &&
          pos.z + radius > c.minZ &&
          pos.z - radius < c.maxZ
        ) {
          if (axis === 'x') {
            pos.x = delta >= 0 ? c.minX - radius : c.maxX + radius;
          } else {
            pos.z = delta >= 0 ? c.minZ - radius : c.maxZ + radius;
          }
        }
      }
    };

    pos.x += dx;
    pushAxis('x', dx, world.colliders);
    pushAxis('x', dx, doorCols);

    pos.z += dz;
    pushAxis('z', dz, world.colliders);
    pushAxis('z', dz, doorCols);

    // Boss kapı açıklığından içeri girmesin (karakol dış çeperini koru)
    if (Math.abs(pos.x) < 5.2 + radius && Math.abs(pos.z) < 5.2 + radius) {
      const penX = 5.2 + radius - Math.abs(pos.x);
      const penZ = 5.2 + radius - Math.abs(pos.z);
      if (penX < penZ) {
        pos.x = Math.sign(pos.x || -1) * (5.2 + radius);
      } else {
        pos.z = Math.sign(pos.z || -1) * (5.2 + radius);
      }
    }

    const b = world.bounds;
    pos.x = clamp(pos.x, b.minX + radius, b.maxX - radius);
    pos.z = clamp(pos.z, b.minZ + radius, b.maxZ - radius);
  }

  function spawnForWave(waveNum) {
    const bossTier = Math.max(1, Math.round(waveNum / 5));
    maxHp = Math.round(2200 * Math.pow(1.4, bossTier - 1));
    hp = maxHp;
    active = true;
    dying = false;
    deathAge = 0;

    const spId = BOSS_SPAWN_NODES[(bossTier - 1) % BOSS_SPAWN_NODES.length];
    const spNode = navigation.getNode(spId) || { x: -33, y: 0, z: 43 };
    const gy = world.groundHeightAt(spNode.x, spNode.z, 0);
    pos.set(spNode.x, gy, spNode.z);
    yaw = Math.atan2(-pos.x, -pos.z);

    model.root.rotation.set(0, yaw, 0);
    model.leftLegPivot.rotation.set(0, 0, 0);
    model.rightLegPivot.rotation.set(0, 0, 0);
    model.leftArmPivot.rotation.set(-0.95, 0, 0);
    model.rightArmPivot.rotation.set(-1.05, 0, 0);
    model.torsoPivot.rotation.set(0.14, 0, 0);
    model.headPivot.rotation.set(0, 0, 0);
    model.root.visible = true;
    model.bossGlowLight.intensity = 18;
    model.setMaterialMode({ hitFlash: false, thermal: Boolean(gameState.world.thermalScanActive) });
    isThermalMarked = Boolean(gameState.world.thermalScanActive);

    walkPhase = 0;
    lastFootHalfCycle = 0;
    hitFlashTimer = 0;
    stunTimer = 0;
    meleeCooldown = 1.0;
    meleeWindupActive = false;
    meleeAnimTimer = 0;
    slamCooldown = 8.0;
    slamWindupActive = false;
    slamWaveActive = false;
    model.warnRing.visible = false;
    model.slamRing.visible = false;
    model.slamLight.intensity = 0;
    knockbackVel.set(0, 0, 0);
    stuckAnchor.copy(pos);
    stuckTimer = 0;
    path = [];
    pathIndex = 0;
    repathTimer = 0;

    syncHudState();
    audio.playBossSiren?.();
    audio.playBossRoar?.();
    radio?.trigger?.('boss_spawn');
  }

  function damageBoss(
    rawDamage,
    {
      isHeadshot = false,
      hitZone = 'body',
      hitPoint = null,
      hitNormal = null,
      knockbackDir = null,
      knockbackForce = 1.0,
      armorBonusMult = 1.0,
    } = {}
  ) {
    if (!active) {
      return { hit: false, isHeadshot: false, isArmorHit: false, killed: false, damage: 0 };
    }

    const isCrit = Boolean(isHeadshot || hitZone === 'head' || hitZone === 'core');
    const isArmorHit = !isCrit;
    const hsPassive = isCrit ? (gameState.player.headshotBonusMult ?? 1.0) : 1.0;
    const thermalMult = gameState.world.thermalScanActive ? 1.3 : 1.0;
    const doubleBuffMult = (gameState.player.doubleBuffTimer ?? 0) > 0 ? 2.0 : 1.0;
    const zoneMult = isCrit ? 2.5 : 0.72 * armorBonusMult;

    const finalDamage = Math.max(
      1,
      Math.round(rawDamage * zoneMult * hsPassive * thermalMult * doubleBuffMult)
    );
    hp = Math.max(0, hp - finalDamage);

    if (hitPoint && hitNormal) {
      if (isArmorHit) {
        effects.spawnArmorSpark?.(hitPoint, hitNormal);
      } else {
        effects.spawnBloodImpact?.(hitPoint, hitNormal, knockbackDir, true);
        effects.spawnArmorSpark?.(hitPoint, hitNormal);
      }
    }

    hitFlashTimer = 0.08;
    model.setMaterialMode({ hitFlash: true, thermal: Boolean(gameState.world.thermalScanActive) });

    if (knockbackDir && knockbackForce > 0) {
      const flat = new THREE.Vector3(knockbackDir.x, 0, knockbackDir.z);
      if (flat.lengthSq() > 0.0001) flat.normalize();
      // Boss dev kütleli: normal zombilere göre çok daha az itilir
      knockbackVel.x += flat.x * Math.min(2.2, knockbackForce * 0.22);
      knockbackVel.z += flat.z * Math.min(2.2, knockbackForce * 0.22);
    }

    let killed = false;
    if (hp <= 0) {
      killed = true;
      active = false;
      dying = true;
      deathAge = 0;
      slamWindupActive = false;
      meleeWindupActive = false;
      model.warnRing.visible = false;
      model.setMaterialMode({ hitFlash: false, thermal: false });
      audio.playBossRoar?.();
      audio.playZombieDeath?.('armored');
      gameState.stats.kills += 1;
      if (isCrit) gameState.stats.headshots = (gameState.stats.headshots || 0) + 1;
      onBossKilled?.({ bonusPoints: 2500, slowMoDuration: 1.15 });
    }

    syncHudState();
    return {
      hit: true,
      isHeadshot: isCrit,
      isArmorHit,
      killed,
      damage: finalDamage,
      zombieName: 'Aksaray Golyatı',
    };
  }

  function applyShockwaveToBoss(origin, radiusMax, damage) {
    if (!active) return { hit: false, killed: false };
    const dx = pos.x - origin.x;
    const dz = pos.z - origin.z;
    if (Math.abs(pos.y - origin.y) > 3.6) return { hit: false, killed: false };
    if (Math.hypot(dx, dz) > radiusMax + 0.6) return { hit: false, killed: false };

    const dir = new THREE.Vector3(dx, 0, dz).normalize();
    stunTimer = Math.max(stunTimer, 1.35);
    slamWindupActive = false;
    meleeWindupActive = false;
    model.warnRing.visible = false;
    const hitPt = new THREE.Vector3(pos.x, pos.y + 1.9, pos.z);
    effects.spawnStunSpark?.(hitPt);
    return damageBoss(damage, {
      hitPoint: hitPt,
      hitNormal: dir,
      knockbackDir: dir,
      knockbackForce: 5.5,
    });
  }

  function executeGroundSlam(pPos) {
    slamWaveActive = true;
    slamWaveElapsed = 0;
    model.slamRing.position.set(pos.x, pos.y + 0.16, pos.z);
    model.slamRing.scale.setScalar(0.5);
    model.slamRingMat.opacity = 0.96;
    model.slamRing.visible = true;
    model.slamLight.position.set(pos.x, pos.y + 1.0, pos.z);
    model.slamLight.intensity = 42;

    audio.playBossSlam?.();
    const distXZ = Math.hypot(pPos.x - pos.x, pPos.z - pos.z);
    if (distXZ < 24) {
      fpsController?.addShake?.(Math.max(0.14, (1 - distXZ / 24) * 0.42));
    }

    // 7m içindeki yerde duran oyuncuya hasar (zıplayarak veya >7m uzaklaşarak kaçınılır!)
    const playerJumpedClear = !gameState.player.isGrounded && pPos.y > pos.y + 0.42;
    const sameLevel = Math.abs(pPos.y - pos.y) < 3.8;
    if (distXZ <= 7.0 && sameLevel && !playerJumpedClear) {
      onPlayerDamage?.(32, 0.34, pos, { isMelee: true });
      tmpPushDir.set(pPos.x - pos.x, 0, pPos.z - pos.z);
      if (tmpPushDir.lengthSq() < 0.001) tmpPushDir.set(1, 0, 0);
      tmpPushDir.normalize();
      fpsController?.applyImpulse?.(tmpPushDir.x * 11.5, 4.2, tmpPushDir.z * 11.5);
    }
  }

  function update(rawDt) {
    const dt = Math.min(rawDt, 0.05);
    corePulseTime += dt;

    // Patlayan kırmızı şok halkası animasyonu
    if (slamWaveActive) {
      slamWaveElapsed += dt;
      const t = Math.min(1, slamWaveElapsed / 0.62);
      const r = 0.5 + 6.7 * (1 - Math.pow(1 - t, 3));
      model.slamRing.scale.set(r, 1, r);
      model.slamRingMat.opacity = (1 - t) * 0.95;
      model.slamLight.intensity = (1 - t) * 40;
      if (t >= 1) {
        slamWaveActive = false;
        model.slamRing.visible = false;
        model.slamLight.intensity = 0;
      }
    }

    if (dying) {
      deathAge += dt;
      const fallT = Math.min(1, deathAge / 1.15);
      const ease = 1 - Math.pow(1 - fallT, 2);
      model.root.rotation.x = -(Math.PI / 2) * ease;
      model.bossGlowLight.intensity = Math.max(0, 18 * (1 - fallT));
      if (deathAge > 3.2) {
        pos.y -= dt * 0.65;
      }
      if (deathAge >= 4.4) {
        dying = false;
        model.root.visible = false;
      }
      return;
    }

    if (!active || gameState.phase !== 'playing') return;

    const pPos = gameState.player.position;
    const thermalActive = Boolean(gameState.world.thermalScanActive);
    model.coreMat.emissiveIntensity = 2.8 + Math.sin(corePulseTime * 6.5) * 0.9;
    model.bossGlowLight.intensity = 15 + Math.sin(corePulseTime * 5.2) * 4;

    if (hitFlashTimer > 0) {
      hitFlashTimer -= dt;
      if (hitFlashTimer <= 0) {
        model.setMaterialMode({ hitFlash: false, thermal: thermalActive });
      }
    } else if (isThermalMarked !== thermalActive) {
      isThermalMarked = thermalActive;
      model.setMaterialMode({ hitFlash: false, thermal: thermalActive });
    }

    if (stunTimer > 0) {
      stunTimer = Math.max(0, stunTimer - dt);
      stunSparkTimer -= dt;
      if (stunSparkTimer <= 0) {
        stunSparkTimer = 0.25;
        tmpSparkPos.set(pos.x, pos.y + 2.8, pos.z);
        effects.spawnStunSpark?.(tmpSparkPos);
      }
    }

    meleeCooldown = Math.max(0, meleeCooldown - dt);
    meleeAnimTimer = Math.max(0, meleeAnimTimer - dt);
    slamCooldown = Math.max(0, slamCooldown - dt);

    const distPlayerXZ = Math.hypot(pPos.x - pos.x, pPos.z - pos.z);
    const distPlayerY = Math.abs(pPos.y - pos.y);
    const playerInUnderpass = pPos.y < -1.2;
    const playerOnPlaza = !playerInUnderpass && isOutsideKarakol(pPos.x, pPos.z);

    // 1. Yere Vurma Şok Dalgası (1.2 sn uyarılı)
    if (slamWindupActive) {
      slamWindupTimer -= dt;
      const prog = 1 - Math.max(0, slamWindupTimer) / 1.2;
      model.warnRing.visible = true;
      model.warnRing.position.set(pos.x, pos.y + 0.12, pos.z);
      model.warnRing.scale.setScalar(1.8 + prog * 5.2);
      model.warnRingMat.opacity = 0.35 + Math.sin(corePulseTime * 28) * 0.22 + prog * 0.3;

      model.leftArmPivot.rotation.x = -2.85;
      model.rightArmPivot.rotation.x = -2.85;
      model.torsoPivot.rotation.x = -0.18;

      if (slamWindupTimer <= 0) {
        slamWindupActive = false;
        model.warnRing.visible = false;
        slamCooldown = 10.0;
        meleeAnimTimer = 0.55;
        executeGroundSlam(pPos);
      }
      syncHudState();
      return;
    }

    // 2. Şok Dalgası başlatma koşulu (her 10 sn'de bir, oyuncu 9m içindeyse)
    if (
      stunTimer <= 0 &&
      !meleeWindupActive &&
      slamCooldown <= 0 &&
      distPlayerXZ <= 9.0 &&
      distPlayerY < 4.5
    ) {
      slamWindupActive = true;
      slamWindupTimer = 1.2;
      audio.playBossRoar?.();
      syncHudState();
      return;
    }

    // 3. Yakın saldırı (Oyuncu veya Karakol Barikatı)
    if (meleeWindupActive) {
      meleeWindupTimer -= dt;
      if (meleeWindupTimer <= 0) {
        meleeWindupActive = false;
        meleeCooldown = 1.65;
        if (meleeTargetType === 'barricade' && meleeBarricadeId && world.barricades) {
          const res = world.barricades.damageBarricade(meleeBarricadeId, 50);
          if (res.damaged) {
            audio.playBarricadeHit?.();
            effects.spawnWoodSplinters?.(res.hitPoint, res.hitNormal);
            if (res.broken) {
              audio.playBarricadeBreak?.();
              onBarricadeBreak?.(res.label, meleeBarricadeId);
            }
          }
        } else if (distPlayerXZ <= 3.1 && distPlayerY < 2.5) {
          audio.playZombieAttack?.();
          onPlayerDamage?.(35, 0.32, pos, { isMelee: true });
          tmpPushDir.set(pPos.x - pos.x, 0, pPos.z - pos.z);
          if (tmpPushDir.lengthSq() < 0.001) tmpPushDir.set(1, 0, 0);
          tmpPushDir.normalize();
          fpsController?.applyImpulse?.(tmpPushDir.x * 13.5, 4.4, tmpPushDir.z * 13.5);
        }
      }
    }

    // 4. Hareket Hedefi (Dış kavşak yolları / barikat kuşatması)
    let moveVx = 0;
    let moveVz = 0;
    let lookX = pPos.x - pos.x;
    let lookZ = pPos.z - pos.z;
    let attackingBarricade = false;

    if (stunTimer <= 0 && !meleeWindupActive) {
      if (playerOnPlaza && distPlayerXZ <= 2.85 && distPlayerY < 2.2) {
        meleeWindupActive = true;
        meleeWindupTimer = 0.45;
        meleeAnimTimer = 0.65;
        meleeTargetType = 'player';
        meleeBarricadeId = null;
      } else {
        let goalPos = pPos;
        let siege = null;
        if (playerInUnderpass) {
          const ringNode = navigation.getNode(OUTER_RING_NODES[patrolIdx % OUTER_RING_NODES.length]);
          if (ringNode) {
            goalPos = ringNode;
            if (Math.hypot(ringNode.x - pos.x, ringNode.z - pos.z) < 2.4) {
              patrolIdx += 1;
            }
          }
        } else if (!playerOnPlaza) {
          siege = pickSiegeTarget(pPos);
          goalPos = { x: siege.x, y: 0.22, z: siege.z };
        }

        repathTimer -= dt;
        if (path.length === 0 || repathTimer <= 0) {
          computeOuterPath(goalPos);
        }

        while (pathIndex < path.length - 1) {
          const n = navigation.getNode(path[pathIndex]);
          if (!n || Math.hypot(n.x - pos.x, n.z - pos.z) > 2.1) break;
          pathIndex += 1;
        }

        if (siege) {
          const dSiege = Math.hypot(siege.x - pos.x, siege.z - pos.z);
          if (dSiege <= 1.35) {
            const bEntry = world.barricades?.getById?.(siege.id);
            if (bEntry) {
              lookX = bEntry.center.x - pos.x;
              lookZ = bEntry.center.z - pos.z;
            }
            if (world.barricades?.isBlockedForZombie?.(siege.id)) {
              attackingBarricade = true;
              if (meleeCooldown <= 0) {
                meleeWindupActive = true;
                meleeWindupTimer = 0.45;
                meleeAnimTimer = 0.65;
                meleeTargetType = 'barricade';
                meleeBarricadeId = siege.id;
              }
            }
          } else {
            const targetPt =
              pathIndex < path.length && dSiege > 6.5
                ? navigation.getNode(path[pathIndex]) || goalPos
                : goalPos;
            const dx = targetPt.x - pos.x;
            const dz = targetPt.z - pos.z;
            const d = Math.hypot(dx, dz) || 1;
            moveVx = (dx / d) * baseSpeed;
            moveVz = (dz / d) * baseSpeed;
            lookX = dx;
            lookZ = dz;
          }
        } else {
          const targetPt =
            pathIndex < path.length && distPlayerXZ > 7.5
              ? navigation.getNode(path[pathIndex]) || goalPos
              : goalPos;
          const dx = targetPt.x - pos.x;
          const dz = targetPt.z - pos.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.35) {
            moveVx = (dx / d) * baseSpeed;
            moveVz = (dz / d) * baseSpeed;
            lookX = dx;
            lookZ = dz;
          }
        }
      }
    }

    // Yönelme
    if (Math.hypot(lookX, lookZ) > 0.05) {
      const targetYaw = Math.atan2(lookX, lookZ);
      let diff = targetYaw - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw += diff * Math.min(1, dt * 6.5);
      model.root.rotation.y = yaw;
    }

    knockbackVel.multiplyScalar(Math.exp(-8 * dt));
    resolveHorizontalCollision((moveVx + knockbackVel.x) * dt, (moveVz + knockbackVel.z) * dt);
    const groundY = world.groundHeightAt(pos.x, pos.z, Math.max(0, pos.y));
    pos.y += (Math.max(-0.2, groundY) - pos.y) * Math.min(1, dt * 14);

    // Sıkışma kurtarıcısı (Boss asla takılmasın)
    if (!attackingBarricade && !meleeWindupActive && stunTimer <= 0 && Math.hypot(moveVx, moveVz) > 0.5) {
      if (pos.distanceTo(stuckAnchor) > 0.55) {
        stuckTimer = 0;
        stuckAnchor.copy(pos);
      } else {
        stuckTimer += dt;
        if (stuckTimer >= 3.5) {
          let bestRing = null;
          let bestD = Infinity;
          for (const rid of OUTER_RING_NODES) {
            const rn = navigation.getNode(rid);
            if (!rn) continue;
            const d = Math.hypot(rn.x - pos.x, rn.z - pos.z);
            if (d < bestD) {
              bestD = d;
              bestRing = rn;
            }
          }
          if (bestRing) {
            pos.set(bestRing.x, bestRing.y, bestRing.z);
            stuckAnchor.copy(pos);
            stuckTimer = 0;
            path = [];
          }
        }
      }
    } else {
      stuckTimer = 0;
      stuckAnchor.copy(pos);
    }

    // Ağır adım animasyonu + tok adım sesi + yakın ekran titreşimi
    const speedMag = Math.hypot(moveVx, moveVz);
    if (speedMag > 0.25) {
      walkPhase += dt * 4.4;
      const halfCycle = Math.floor(walkPhase / Math.PI);
      if (halfCycle !== lastFootHalfCycle) {
        lastFootHalfCycle = halfCycle;
        if (distPlayerXZ < 34) {
          audio.playBossFootstep?.(distPlayerXZ);
        }
        if (distPlayerXZ < 22) {
          fpsController?.addShake?.((1 - distPlayerXZ / 22) * 0.075);
        }
      }
    }

    const stride = speedMag > 0.25 ? Math.sin(walkPhase) : 0;
    model.leftLegPivot.rotation.x = stride * 0.42;
    model.rightLegPivot.rotation.x = -stride * 0.42;

    let swing = 0;
    if (meleeWindupActive) {
      swing = -1.25;
    } else if (meleeAnimTimer > 0) {
      swing = Math.sin((1 - meleeAnimTimer / 0.65) * Math.PI) * 1.35;
    }
    model.leftArmPivot.rotation.x = -0.95 + stride * 0.28 - swing * 0.5;
    model.rightArmPivot.rotation.x = -1.05 - stride * 0.28 - swing;
    model.torsoPivot.rotation.x = 0.14 + (meleeAnimTimer > 0 ? 0.16 : 0);
    model.torsoPivot.rotation.z = stride * 0.07;

    syncHudState();
  }

  function clear() {
    active = false;
    dying = false;
    hp = 0;
    slamWindupActive = false;
    slamWaveActive = false;
    meleeWindupActive = false;
    model.root.visible = false;
    model.bossGlowLight.intensity = 0;
    model.warnRing.visible = false;
    model.slamRing.visible = false;
    model.slamLight.intensity = 0;
    syncHudState();
  }

  function getTargetDescriptor() {
    if (!active) return null;
    return {
      id: BOSS_ZOMBIE_ID,
      pos,
      hp,
      type: {
        id: 'boss',
        name: 'Aksaray Golyatı',
        scale: 1.8,
        radius,
        isBoss: true,
      },
    };
  }

  return {
    BOSS_ZOMBIE_ID,
    spawnForWave,
    damageBoss,
    applyShockwaveToBoss,
    getTargetDescriptor,
    isAlive: () => active,
    isAtmosphereActive: () => active || (dying && deathAge < 1.5),
    update,
    clear,
    dispose: () => model.dispose(),
  };
}
