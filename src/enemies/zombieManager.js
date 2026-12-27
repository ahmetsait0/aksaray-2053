import * as THREE from 'three';
import { ZOMBIE_TYPES } from '../data/zombies.js';
import { SPAWN_POINTS } from './navigation.js';
import { createZombieAssetPool, buildZombieModel } from './zombieModels.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function pickWeightedType(typeWeights) {
  const r = Math.random();
  let acc = 0;
  for (const [typeId, w] of Object.entries(typeWeights)) {
    acc += w;
    if (r <= acc) return typeId;
  }
  return 'walker';
}

function pickWeightedSpawn() {
  const total = SPAWN_POINTS.reduce((sum, s) => sum + s.weight, 0);
  let r = Math.random() * total;
  for (const sp of SPAWN_POINTS) {
    r -= sp.weight;
    if (r <= 0) return sp;
  }
  return SPAWN_POINTS[0];
}

/**
 * Aksaray rota düğüm ağını kullanan zombi yapay zekâsı:
 * 5 gerçek doğma noktası, A* yol bulma, açık bakım şaftı sızması, ayrışma ve 3sn sıkışma kurtarıcısı.
 */
export function createZombieManager({
  scene,
  world,
  navigation,
  gameState,
  effects,
  audio,
  onPlayerDamage,
  onZombieDeathDrop,
  onTunnelBreach,
  onArmoredSpawn,
  onBarricadeHit,
  onBarricadeBreak,
  onHatchHit,
  onHatchBreach,
}) {
  const pool = createZombieAssetPool();
  const recycledModels = { walker: [], runner: [], armored: [] };

  const zombieGroup = new THREE.Group();
  scene.add(zombieGroup);

  const corpseGroup = new THREE.Group();
  corpseGroup.userData.ignoreRaycast = true;
  scene.add(corpseGroup);

  const zombies = new Map();
  const dyingZombies = [];
  const activeList = [];
  const combinedTargets = [];
  const tmpStunSparkPos = new THREE.Vector3();
  let bossDelegate = null;
  let nextId = 1;
  let frameTick = 0;

  function setBossDelegate(delegate) {
    bossDelegate = delegate;
  }

  function setModelShadow(model, enabled) {
    const meshes = model.shadowMeshes || [];
    for (let i = 0; i < meshes.length; i += 1) {
      meshes[i].castShadow = enabled;
    }
  }

  function acquireZombieModel(typeDef, zombieId) {
    const bucket = recycledModels[typeDef.id];
    if (bucket && bucket.length > 0) {
      const model = bucket.pop();
      model.root.rotation.set(0, 0, 0);
      model.leftLegPivot.rotation.set(0, 0, 0);
      model.rightLegPivot.rotation.set(0, 0, 0);
      model.leftArmPivot.rotation.set(0, 0, 0);
      model.rightArmPivot.rotation.set(0, 0, 0);
      model.torsoPivot.rotation.set(typeDef.hunch || 0, 0, 0);
      model.headPivot.rotation.set(0, 0, 0);
      for (const mesh of model.flashMeshes) {
        mesh.material = mesh.userData.baseMaterial;
        mesh.renderOrder = 0;
      }
      model.root.traverse((child) => {
        if (child.isMesh && child.userData.hitZone) {
          child.userData.zombieId = zombieId;
        }
      });
      return model;
    }
    return buildZombieModel(typeDef, zombieId, pool);
  }

  function recycleZombieModel(typeId, model) {
    const bucket = recycledModels[typeId];
    if (bucket && bucket.length < 54) {
      for (const mesh of model.flashMeshes) {
        mesh.material = mesh.userData.baseMaterial;
        mesh.renderOrder = 0;
      }
      setModelShadow(model, false);
      bucket.push(model);
    }
  }

  // 48 zombilik sürü için başlangıç model havuzunu önceden ısıt (çatışma ortasında yeni mesh oluşturma yok)
  (function prewarmPool() {
    const counts = { walker: 22, runner: 16, armored: 10 };
    for (const [typeId, count] of Object.entries(counts)) {
      const def = ZOMBIE_TYPES[typeId];
      for (let i = 0; i < count; i += 1) {
        const m = buildZombieModel(def, 'pool', pool);
        setModelShadow(m, false);
        recycledModels[typeId].push(m);
      }
    }
  })();

  function spawnZombie(typeId, x, z, hintY = 0) {
    const typeDef = ZOMBIE_TYPES[typeId] || ZOMBIE_TYPES.walker;
    const idNum = nextId;
    const id = `z_${idNum}`;
    nextId += 1;

    const y = world.groundHeightAt(x, z, hintY);
    const model = acquireZombieModel(typeDef, id);
    model.root.rotation.order = 'YXZ';
    model.root.position.set(x, y, z);

    const pPos = gameState.player.position;
    const nearPlayer = Math.hypot(pPos.x - x, pPos.z - z) < 25;
    setModelShadow(model, nearPlayer);
    zombieGroup.add(model.root);
    if (typeDef.id === 'armored') {
      onArmoredSpawn?.();
    }

    const zombie = {
      id,
      aiSlot: idNum % 3,
      shadowEnabled: nearPlayer,
      type: typeDef,
      hp: typeDef.maxHp,
      maxHp: typeDef.maxHp,
      pos: model.root.position,
      yaw: Math.random() * Math.PI * 2,
      walkPhase: Math.random() * Math.PI * 2,
      knockbackVel: new THREE.Vector3(),
      hitFlashTimer: 0,
      flinchTimer: 0,
      flinchPitch: 0,
      flinchRoll: 0,
      headSnapTimer: 0,
      slowTimer: 0,
      stunTimer: 0,
      stunSparkTimer: 0,
      isThermalMarked: false,
      flareLured: false,
      attackTimer: 0.4,
      attackAnimTimer: 0,
      attackWindupTimer: 0,
      attackWindupActive: false,
      attackTargetType: 'player', // 'player' | 'barricade' | 'hatch'
      attackBarricadeId: null,
      vault: null, // { start, mid, end, elapsed, duration }
      path: [],
      pathIndex: 0,
      repathTimer: Math.random() * 0.25,
      lastHatchState: Boolean(gameState.world.hatchOpen),
      stuckAnchor: new THREE.Vector3(x, y, z),
      stuckTimer: 0,
      model,
    };

    zombies.set(id, zombie);
    return zombie;
  }

  function spawnAtSpawnPoint(sp, forcedTypeId = null) {
    const node = navigation.getNode(sp.nodeId);
    if (!node) return null;
    const jx = node.x + (Math.random() - 0.5) * 1.4;
    const jz = node.z + (Math.random() - 0.5) * 1.4;
    const typeId = forcedTypeId || pickWeightedType(sp.typeWeights);
    return spawnZombie(typeId, jx, jz, node.y);
  }

  function pickSpawnForType(typeId) {
    if (typeId === 'runner') {
      const total = SPAWN_POINTS.reduce(
        (sum, s) => sum + (s.id.startsWith('underpass') ? s.weight * 2.1 : s.weight),
        0
      );
      let r = Math.random() * total;
      for (const sp of SPAWN_POINTS) {
        r -= sp.id.startsWith('underpass') ? sp.weight * 2.1 : sp.weight;
        if (r <= 0) return sp;
      }
    }
    return pickWeightedSpawn();
  }

  function spawnFromWave(typeId = 'walker') {
    const sp = pickSpawnForType(typeId);
    const z = spawnAtSpawnPoint(sp, typeId);
    gameState.world.activeZombies = zombies.size;
    return z;
  }

  function spawnBurstFromWave(typeIds) {
    if (!Array.isArray(typeIds) || typeIds.length === 0) return;
    // Gruptaki zombileri farklı doğma noktalarına yayarak aynı anda akın ettir
    const usedIndices = new Set();
    for (let i = 0; i < typeIds.length; i += 1) {
      const typeId = typeIds[i];
      let sp = pickSpawnForType(typeId);
      let tries = 0;
      while (usedIndices.has(sp.id) && tries < 4) {
        sp = pickSpawnForType(typeId);
        tries += 1;
      }
      usedIndices.add(sp.id);
      spawnAtSpawnPoint(sp, typeId);
    }
    gameState.world.activeZombies = zombies.size;
  }

  function spawnWaveSquad(count = 5) {
    for (let i = 0; i < count; i += 1) {
      const sp = pickWeightedSpawn();
      spawnAtSpawnPoint(sp);
    }
    gameState.world.activeZombies = zombies.size;
  }

  function resetAndSpawnInitial() {
    clear();
    // 5 bölgenin tamamından dengeli başlangıç grubu (10 zombi)
    for (const sp of SPAWN_POINTS) {
      spawnAtSpawnPoint(sp);
    }
    spawnWaveSquad(3);
    gameState.world.activeZombies = zombies.size;
  }

  function syncZombieVisualMat(z, thermalActive) {
    const isHit = z.hitFlashTimer > 0;
    z.isThermalMarked = Boolean(thermalActive);
    for (let i = 0; i < z.model.flashMeshes.length; i += 1) {
      const mesh = z.model.flashMeshes[i];
      if (isHit) {
        mesh.material = pool.hitFlashMat;
        mesh.renderOrder = thermalActive ? 15 : 0;
      } else if (thermalActive) {
        mesh.material =
          mesh.userData.hitZone === 'head'
            ? pool.thermalHeadMat
            : pool.thermalMat;
        mesh.renderOrder = 15;
      } else {
        mesh.material = mesh.userData.baseMaterial;
        mesh.renderOrder = 0;
      }
    }
  }

  function setFlashState(z, active) {
    if (!active) z.hitFlashTimer = 0;
    syncZombieVisualMat(z, Boolean(gameState.world.thermalScanActive));
  }

  function getLocalHitProjection(yaw, dir) {
    if (!dir) return { localFwd: -1, localRight: 0 };
    const len = Math.hypot(dir.x, dir.z) || 1;
    const dx = dir.x / len;
    const dz = dir.z / len;
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    return {
      localFwd: dx * fwdX + dz * fwdZ,
      localRight: dx * rightX + dz * rightZ,
    };
  }

  function damageZombie(
    zombieId,
    rawDamage,
    {
      isHeadshot = false,
      hitZone = 'body',
      hitPoint = null,
      hitNormal = null,
      knockbackDir = null,
      knockbackForce = 2.6,
      knockbackDist = 0,
      staggerDuration = 0,
      isMelee = false,
      isExplosion = false,
      armorBonusMult = 1.0,
    } = {}
  ) {
    if (bossDelegate && zombieId === bossDelegate.BOSS_ZOMBIE_ID) {
      return bossDelegate.damageBoss(rawDamage, {
        isHeadshot,
        hitZone,
        hitPoint,
        hitNormal,
        knockbackDir,
        knockbackForce,
        armorBonusMult,
      });
    }

    const z = zombies.get(zombieId);
    if (!z) {
      return { hit: false, isHeadshot: false, isArmorHit: false, killed: false, damage: 0 };
    }

    const isArmorHit = Boolean(
      (z.type.hasVest && !isHeadshot) || (z.type.hasHelmet && isHeadshot)
    );
    const hsBonus = isHeadshot ? (gameState.player.headshotBonusMult ?? 1.0) : 1.0;
    const thermalBonus = gameState.world.thermalScanActive ? 1.3 : 1.0;
    const doubleBuffMult = (gameState.player.doubleBuffTimer ?? 0) > 0 ? 2.0 : 1.0;
    const armoredTargetMult =
      z.type.id === 'armored' || z.type.isBoss ? armorBonusMult : 1.0;
    const finalDamage = isHeadshot
      ? Math.round(rawDamage * z.type.headshotMult * hsBonus * thermalBonus * armoredTargetMult * doubleBuffMult)
      : Math.round(rawDamage * thermalBonus * armoredTargetMult * doubleBuffMult);
    z.hp = Math.max(0, z.hp - finalDamage);

    if (hitPoint && hitNormal) {
      if (isArmorHit) {
        effects.spawnArmorSpark?.(hitPoint, hitNormal);
      }
      if (!isArmorHit || isHeadshot) {
        effects.spawnBloodImpact(hitPoint, hitNormal, knockbackDir, isHeadshot);
      }
    }

    z.hitFlashTimer = 0.095;
    setFlashState(z, true);
    z.flinchTimer = isHeadshot || isMelee ? 0.28 : 0.18;
    z.slowTimer = Math.max(z.slowTimer, staggerDuration > 0 ? staggerDuration : 0.15);
    if (isHeadshot) z.headSnapTimer = 0.26;

    // Bıçak veya ağır sarsma darbesi başlamış zombi saldırısını anında iptal eder
    if (isMelee || staggerDuration >= 0.35) {
      z.attackWindupActive = false;
      z.attackWindupTimer = 0;
      z.attackAnimTimer = 0;
      z.attackTargetType = 'player';
      z.attackBarricadeId = null;
      z.attackTimer = Math.max(z.attackTimer, 0.45);
    }

    const { localFwd, localRight } = getLocalHitProjection(z.yaw, knockbackDir);
    z.flinchPitch = localFwd * (isHeadshot || isMelee ? 0.48 : 0.34);
    z.flinchRoll = -localRight * 0.28;

    if (knockbackDir && z.pos.y > -5.1 && z.pos.y < -0.2) {
      // Şaft tırmanışında duvar içine itme olmasın
    } else if (knockbackDir) {
      const flatDir = new THREE.Vector3(knockbackDir.x, 0, knockbackDir.z);
      if (flatDir.lengthSq() > 0.0001) flatDir.normalize();
      if (knockbackDist > 0) {
        const armoredScale = z.type.id === 'armored' ? 0.5 : 1.0;
        const impulseSpeed = knockbackDist * 10.2 * armoredScale;
        z.knockbackVel.x = flatDir.x * impulseSpeed;
        z.knockbackVel.z = flatDir.z * impulseSpeed;
      } else {
        const kbScale = z.type.id === 'armored' ? 0.55 : 1.0;
        z.knockbackVel.x += flatDir.x * knockbackForce * kbScale;
        z.knockbackVel.z += flatDir.z * knockbackForce * kbScale;
      }
    }

    let killed = false;
    if (z.hp <= 0) {
      killed = true;
      z.vault = null;
      z.stunTimer = 0;
      z.attackTargetType = 'player';
      z.attackBarricadeId = null;
      zombies.delete(zombieId);
      for (const mesh of z.model.flashMeshes) {
        mesh.material = mesh.userData.baseMaterial;
        mesh.renderOrder = 0;
      }

      zombieGroup.remove(z.model.root);
      corpseGroup.add(z.model.root);

      const fallDir = knockbackDir
        ? new THREE.Vector3(knockbackDir.x, 0, knockbackDir.z).normalize()
        : new THREE.Vector3(-Math.sin(z.yaw), 0, -Math.cos(z.yaw));

      const proj = getLocalHitProjection(z.yaw, fallDir);
      const projLen = Math.hypot(proj.localFwd, proj.localRight) || 1;
      const targetRotX = (proj.localFwd / projLen) * (Math.PI / 2);
      const targetRotZ = -(proj.localRight / projLen) * (Math.PI / 2);

      const deathPush = isExplosion
        ? Math.max(5.0, knockbackForce * 0.9)
        : Math.max(1.8, knockbackForce * 0.72);
      const deathVel = fallDir.clone().multiplyScalar(deathPush);
      deathVel.y = isExplosion ? 4.8 : Math.min(2.8, knockbackForce * 0.26);

      dyingZombies.push({
        typeId: z.type.id,
        model: z.model,
        pos: z.pos,
        targetRotX,
        targetRotZ,
        deathVel,
        age: 0,
        maxAge: 3.5,
      });

      setModelShadow(z.model, false);
      onZombieDeathDrop?.(z.pos);
      audio.playZombieDeath(z.type.id);
      gameState.stats.kills += 1;
      if (isHeadshot) gameState.stats.headshots = (gameState.stats.headshots || 0) + 1;
    }

    gameState.world.activeZombies = zombies.size;
    return {
      hit: true,
      isHeadshot,
      isArmorHit,
      killed,
      damage: finalDamage,
      zombieName: z.type.name,
    };
  }

  function applyExplosionDamage(origin, radius, maxDamage) {
    let hitCount = 0;
    let killCount = 0;
    const snapshot = [...zombies.values()];

    for (const z of snapshot) {
      const center = new THREE.Vector3(z.pos.x, z.pos.y + 0.9, z.pos.z);
      const dist = origin.distanceTo(center);
      if (dist > radius) continue;

      const falloff = 1 - (dist / radius) * 0.72;
      const dmg = Math.round(maxDamage * falloff);
      const dir = center.clone().sub(origin);
      dir.y = 0;
      if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
      dir.normalize();

      const res = damageZombie(z.id, dmg, {
        isHeadshot: false,
        hitPoint: center,
        hitNormal: dir,
        knockbackDir: dir,
        knockbackForce: 10.5 * falloff,
        isExplosion: true,
      });
      if (res.hit) hitCount += 1;
      if (res.killed) killCount += 1;
    }

    const bossTarget = bossDelegate?.getTargetDescriptor?.();
    if (bossTarget) {
      const bCenter = new THREE.Vector3(bossTarget.pos.x, bossTarget.pos.y + 1.6, bossTarget.pos.z);
      const bDist = origin.distanceTo(bCenter);
      if (bDist <= radius + 0.85) {
        const falloff = 1 - Math.min(1, bDist / (radius + 0.85)) * 0.65;
        const dmg = Math.round(maxDamage * falloff * 1.25);
        const dir = bCenter.clone().sub(origin);
        dir.y = 0;
        if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
        dir.normalize();
        const bRes = bossDelegate.damageBoss(dmg, {
          hitZone: 'core',
          hitPoint: bCenter,
          hitNormal: dir,
          knockbackDir: dir,
          knockbackForce: 6.5 * falloff,
        });
        if (bRes.hit) hitCount += 1;
        if (bRes.killed) killCount += 1;
      }
    }

    return { hitCount, killCount };
  }

  function applyShockwave(
    origin,
    radius = 7.5,
    damage = 35,
    pushDist = 3.5,
    stunSec = 3.5
  ) {
    let hitCount = 0;
    let killCount = 0;
    const snapshot = [...zombies.values()];

    for (const z of snapshot) {
      const dx = z.pos.x - origin.x;
      const dz = z.pos.z - origin.z;
      const dy = Math.abs(z.pos.y - origin.y);
      if (dy > 3.2) continue;
      const distXZ = Math.hypot(dx, dz);
      if (distXZ > radius) continue;

      const dir = new THREE.Vector3(dx, 0, dz);
      if (dir.lengthSq() < 0.0001) dir.set(1, 0, 0);
      dir.normalize();

      z.stunTimer = Math.max(z.stunTimer, stunSec);
      z.stunSparkTimer = 0.05;
      z.attackWindupActive = false;
      z.attackWindupTimer = 0;
      z.attackAnimTimer = 0;

      const hitPt = new THREE.Vector3(
        z.pos.x,
        z.pos.y + 1.15 * z.type.scale,
        z.pos.z
      );
      effects.spawnStunSpark?.(hitPt);

      const res = damageZombie(z.id, damage, {
        isHeadshot: false,
        hitPoint: hitPt,
        hitNormal: dir,
        knockbackDir: dir,
        knockbackDist: pushDist * 0.92,
        staggerDuration: 0.55,
      });
      if (res.hit) hitCount += 1;
      if (res.killed) killCount += 1;
    }

    const bossRes = bossDelegate?.applyShockwaveToBoss?.(origin, radius, damage);
    if (bossRes?.hit) hitCount += 1;
    if (bossRes?.killed) killCount += 1;

    return { hitCount, killCount };
  }

  function resolveColliderAxis(z, c, dx, dz, axis, r, spanBottom, spanTop) {
    if (spanTop <= c.minY || spanBottom >= c.maxY) return;
    if (
      z.pos.x + r > c.minX &&
      z.pos.x - r < c.maxX &&
      z.pos.z + r > c.minZ &&
      z.pos.z - r < c.maxZ
    ) {
      if (axis === 'x') {
        if (dx > 0.0001) {
          z.pos.x = c.minX - r;
        } else if (dx < -0.0001) {
          z.pos.x = c.maxX + r;
        } else {
          const toLeft = Math.abs(z.pos.x - (c.minX - r));
          const toRight = Math.abs(z.pos.x - (c.maxX + r));
          z.pos.x = toLeft < toRight ? c.minX - r : c.maxX + r;
        }
      } else {
        if (dz > 0.0001) {
          z.pos.z = c.minZ - r;
        } else if (dz < -0.0001) {
          z.pos.z = c.maxZ + r;
        } else {
          const toBack = Math.abs(z.pos.z - (c.minZ - r));
          const toFront = Math.abs(z.pos.z - (c.maxZ + r));
          z.pos.z = toBack < toFront ? c.minZ - r : c.maxZ + r;
        }
      }
    }
  }

  function resolveHorizontalCollision(z, dx, dz) {
    const r = z.type.radius;
    const spanBottom = z.pos.y + 0.16;
    const spanTop = z.pos.y + 1.68;
    const doorColliders = world.barricades?.getZombieDoorColliders?.() || [];

    z.pos.x += dx;
    for (const c of world.colliders) {
      resolveColliderAxis(z, c, dx, dz, 'x', r, spanBottom, spanTop);
    }
    for (const c of doorColliders) {
      resolveColliderAxis(z, c, dx, dz, 'x', r, spanBottom, spanTop);
    }

    z.pos.z += dz;
    for (const c of world.colliders) {
      resolveColliderAxis(z, c, dx, dz, 'z', r, spanBottom, spanTop);
    }
    for (const c of doorColliders) {
      resolveColliderAxis(z, c, dx, dz, 'z', r, spanBottom, spanTop);
    }

    const b = world.bounds;
    z.pos.x = clamp(z.pos.x, b.minX + r, b.maxX - r);
    z.pos.z = clamp(z.pos.z, b.minZ + r, b.maxZ - r);
  }

  function hasDirectPathXZ(
    ax,
    az,
    bx,
    bz,
    y,
    radius = 0.35,
    ignoreDoorBarricades = false
  ) {
    const spanBottom = y + 0.25;
    const spanTop = y + 1.65;
    const minX = Math.min(ax, bx) - radius;
    const maxX = Math.max(ax, bx) + radius;
    const minZ = Math.min(az, bz) - radius;
    const maxZ = Math.max(az, bz) + radius;
    const doorColliders = ignoreDoorBarricades
      ? []
      : world.barricades?.getZombieDoorColliders?.() || [];

    const checkList = (collList) => {
      for (const c of collList) {
        if (spanTop <= c.minY || spanBottom >= c.maxY) continue;
        if (maxX <= c.minX || minX >= c.maxX || maxZ <= c.minZ || minZ >= c.maxZ) continue;
        for (const t of [0.15, 0.32, 0.5, 0.68, 0.85]) {
          const sx = ax + (bx - ax) * t;
          const sz = az + (bz - az) * t;
          if (
            sx + radius > c.minX &&
            sx - radius < c.maxX &&
            sz + radius > c.minZ &&
            sz - radius < c.maxZ
          ) {
            return false;
          }
        }
      }
      return true;
    };
    return checkList(world.colliders) && checkList(doorColliders);
  }

  function applyPlayerMeleeDamage(amount, sourcePos = null) {
    if (onPlayerDamage) {
      onPlayerDamage(amount, 0.18, sourcePos, { isMelee: true });
      return;
    }
    const p = gameState.player;
    const armorAbsorb = Math.min(p.armor, amount);
    p.armor = Math.max(0, p.armor - armorAbsorb);
    const remaining = amount - armorAbsorb;
    p.health = Math.max(0, p.health - remaining);
  }

  const TIGHT_CORNER_NODES = new Set([
    'k_door_w_out',
    'k_door_w_in',
    'k_door_n_out',
    'k_door_n_in',
    'k_win_e_out',
    'k_win_e_in',
    'k_win_s_out',
    'k_win_s_in',
    't_service',
    'shaft_bot',
    'shaft_top',
    'k_stair_entry',
    'k_stair_bot',
  ]);

  const EDGE_BARRICADE_MAP = {
    'k_door_w_out>k_door_w_in': { id: 'door_west', dir: 'in' },
    'k_door_w_in>k_door_w_out': { id: 'door_west', dir: 'out' },
    'k_door_n_out>k_door_n_in': { id: 'door_north', dir: 'in' },
    'k_door_n_in>k_door_n_out': { id: 'door_north', dir: 'out' },
    'k_win_e_out>k_win_e_in': { id: 'window_east', dir: 'in' },
    'k_win_e_in>k_win_e_out': { id: 'window_east', dir: 'out' },
    'k_win_s_out>k_win_s_in': { id: 'window_south', dir: 'in' },
    'k_win_s_in>k_win_s_out': { id: 'window_south', dir: 'out' },
  };

  function updatePathForZombie(z, pPos, hatchOpen) {
    const waveNum = gameState.wave?.number ?? 1;
    const allowHatchBreach = !hatchOpen && waveNum >= 2 && z.pos.y < -1.2 && pPos.y >= -0.5;
    const path = navigation.findPath(z.pos, pPos, hatchOpen, {
      allowHatchBreach,
      barricades: gameState.barricades,
    });
    z.path = path;
    z.pathIndex = 0;

    if (path.length > 1) {
      const n0 = navigation.getNode(path[0]);
      const n1 = navigation.getNode(path[1]);
      if (n0 && n1) {
        const dist0XZ = Math.hypot(n0.x - z.pos.x, n0.z - z.pos.z);
        const dy0 = Math.abs(n0.y - z.pos.y);
        const ex = n1.x - n0.x;
        const ez = n1.z - n0.z;
        const edgeLenSq = ex * ex + ez * ez;

        if (edgeLenSq < 0.25) {
          // Dikey bakım şaftı: zombi şaft ağzındaysa veya zaten iniş/çıkış yönündeyse hedefi n1 yap
          const minY = Math.min(n0.y, n1.y);
          const maxY = Math.max(n0.y, n1.y);
          const betweenVertically = z.pos.y >= minY - 0.3 && z.pos.y <= maxY + 0.3;
          if (dy0 < 0.9 || betweenVertically || Math.abs(n1.y - z.pos.y) < dy0) {
            z.pathIndex = 1;
          }
        } else {
          // Zombi n0 -> n1 çizgisi üzerinde ilerlemeye başladıysa (rampalar dahil) asla geri n0'a dönmesin
          const t = ((z.pos.x - n0.x) * ex + (z.pos.z - n0.z) * ez) / edgeLenSq;
          const projX = n0.x + t * ex;
          const projZ = n0.z + t * ez;
          const perpDist = Math.hypot(z.pos.x - projX, z.pos.z - projZ);
          const movingForwardOnEdge = t > 0.01 && perpDist < 4.5 && Math.abs(n1.y - z.pos.y) < 4.5;

          const isTightCorner = TIGHT_CORNER_NODES.has(path[0]);
          const skipRadius = isTightCorner ? 0.62 : 1.08;
          if ((dist0XZ < skipRadius && dy0 < 1.2) || (!isTightCorner && movingForwardOnEdge)) {
            z.pathIndex = 1;
          }
        }
      }
    }

    z.repathTimer = 1.2 + Math.random() * 0.45;
    z.lastHatchState = hatchOpen;
  }

  function update(rawDt) {
    const dt = Math.min(rawDt, 0.05);

    if (gameState.phase === 'playing') {
      frameTick += 1;
      const frameSlot = frameTick % 3;
      const pPos = gameState.player.position;
      const hatchOpen = Boolean(gameState.world.hatchOpen);
      const thermalActive = Boolean(gameState.world.thermalScanActive);
      const activeFlare = gameState.world.activeFlare?.active
        ? gameState.world.activeFlare
        : null;
      activeList.length = 0;
      for (const z of zombies.values()) activeList.push(z);
      const list = activeList;

      for (let i = 0; i < list.length; i += 1) {
        const z = list[i];

        if (z.hitFlashTimer > 0) {
          z.hitFlashTimer -= dt;
          if (z.hitFlashTimer <= 0) {
            syncZombieVisualMat(z, thermalActive);
          }
        } else if (z.isThermalMarked !== thermalActive) {
          syncZombieVisualMat(z, thermalActive);
        }
        z.flinchTimer = Math.max(0, z.flinchTimer - dt);
        z.headSnapTimer = Math.max(0, z.headSnapTimer - dt);
        z.slowTimer = Math.max(0, z.slowTimer - dt);
        if (z.stunTimer > 0) {
          z.stunTimer = Math.max(0, z.stunTimer - dt);
          z.attackWindupActive = false;
          z.attackWindupTimer = 0;
          z.stunSparkTimer -= dt;
          if (z.stunSparkTimer <= 0) {
            z.stunSparkTimer = 0.26;
            tmpStunSparkPos.set(
              z.pos.x + (Math.random() - 0.5) * 0.22,
              z.pos.y + 1.68 * z.type.scale,
              z.pos.z + (Math.random() - 0.5) * 0.22
            );
            effects.spawnStunSpark?.(tmpStunSparkPos);
          }
        }
        z.attackTimer = Math.max(0, z.attackTimer - dt);
        z.attackAnimTimer = Math.max(0, z.attackAnimTimer - dt);

        // Şahin [Q] İşaret Fişeği: 12m içindeki zombileri üstüne çeker ve %40 yavaşlatır
        const flareDistXZ = activeFlare
          ? Math.hypot(activeFlare.x - z.pos.x, activeFlare.z - z.pos.z)
          : Infinity;
        const luredByFlare = Boolean(
          activeFlare &&
            flareDistXZ <= (activeFlare.radius || 12) &&
            Math.abs(activeFlare.y - z.pos.y) < 3.2
        );
        const flareStateChanged = luredByFlare !== z.flareLured;
        z.flareLured = luredByFlare;

        const toPlayerX = pPos.x - z.pos.x;
        const toPlayerZ = pPos.z - z.pos.z;
        const distPlayerXZ = Math.hypot(toPlayerX, toPlayerZ);
        const distPlayerY = Math.abs(pPos.y - z.pos.y);

        // 25m altı gölgeler aktif, üstü kapalı (60 FPS sürü optimizasyonu)
        if (z.shadowEnabled && distPlayerXZ > 26.5) {
          z.shadowEnabled = false;
          setModelShadow(z.model, false);
        } else if (!z.shadowEnabled && distPlayerXZ < 25.0) {
          z.shadowEnabled = true;
          setModelShadow(z.model, true);
        }

        // 35m üstündeki uzak zombilerin yol bulma yenilemesi 3 karede 1 çalışsın
        z.repathTimer -= dt;
        const isFar = distPlayerXZ > 35.0;
        const canRepathThisFrame = !isFar || z.aiSlot === frameSlot;
        const navTarget = luredByFlare ? activeFlare : pPos;
        if (
          z.path.length === 0 ||
          z.lastHatchState !== hatchOpen ||
          flareStateChanged ||
          (z.repathTimer <= 0 && canRepathThisFrame)
        ) {
          updatePathForZombie(z, navTarget, hatchOpen);
        }

        const isStunned = z.stunTimer > 0;
        const attackStartDist = z.type.attackRange ?? 1.85;
        const attackHitDist = z.type.attackHitRange ?? 2.05;
        const canReachPlayerDirectly =
          !isStunned &&
          !luredByFlare &&
          distPlayerXZ <= attackHitDist &&
          distPlayerY < 1.9 &&
          hasDirectPathXZ(
            z.pos.x,
            z.pos.z,
            pPos.x,
            pPos.z,
            Math.min(z.pos.y, pPos.y),
            0.14
          );
        const inAttackRange =
          !isStunned &&
          !luredByFlare &&
          distPlayerXZ <= attackStartDist &&
          distPlayerY < 1.85 &&
          canReachPlayerDirectly;

        // Mevcut hedef düğüm & gizli şaft tırmanışı kontrolü
        let targetNodeId = z.path[z.pathIndex];
        let targetNode = targetNodeId ? navigation.getNode(targetNodeId) : null;

        while (
          targetNode &&
          z.pathIndex < z.path.length - 1 &&
          Math.hypot(targetNode.x - z.pos.x, targetNode.z - z.pos.z) <
            (TIGHT_CORNER_NODES.has(targetNodeId) ? 0.65 : 1.35) &&
          Math.abs(targetNode.y - z.pos.y) < 1.15
        ) {
          z.pathIndex += 1;
          targetNodeId = z.path[z.pathIndex];
          targetNode = targetNodeId ? navigation.getNode(targetNodeId) : null;
        }

        const prevNodeId = z.pathIndex > 0 ? z.path[z.pathIndex - 1] : null;
        const isShaftClimb =
          (prevNodeId === 'shaft_bot' && targetNodeId === 'shaft_top') ||
          (prevNodeId === 'shaft_top' && targetNodeId === 'shaft_bot') ||
          (z.pos.x >= -3.3 &&
            z.pos.x <= -1.3 &&
            z.pos.z >= -4.5 &&
            z.pos.z <= -2.5 &&
            (targetNodeId === 'shaft_top' || targetNodeId === 'shaft_bot') &&
            Math.abs((targetNode?.y ?? z.pos.y) - z.pos.y) > 1.0);

        const baseSlowScale = z.slowTimer > 0.15 ? 0.0 : z.slowTimer > 0 ? 0.35 : 1.0;
        const speedScale = isStunned ? 0.0 : baseSlowScale * (luredByFlare ? 0.6 : 1.0);
        let moveVx = 0;
        let moveVz = 0;
        let climbActive = false;
        let attackingStructure = false;
        let hatchBangingActive = false;
        let structureLookTarget = null;
        const waveNum = gameState.wave?.number ?? 1;
        const edgeBarricadeInfo =
          prevNodeId && targetNodeId
            ? EDGE_BARRICADE_MAP[`${prevNodeId}>${targetNodeId}`] || null
            : null;
        const edgeBarricadeId = edgeBarricadeInfo?.id || null;
        const edgeBarricadeDir = edgeBarricadeInfo?.dir || 'in';
        const edgeBarricade = edgeBarricadeId
          ? world.barricades?.getById?.(edgeBarricadeId) || null
          : null;
        const edgeBarricadeBlocked =
          Boolean(edgeBarricadeId) &&
          Boolean(world.barricades?.isBlockedForZombie?.(edgeBarricadeId));

        // Kırık pencereden içeri atlama (Vault) animasyonu
        if (z.vault) {
          z.vault.elapsed += dt;
          const vt = Math.min(1, z.vault.elapsed / z.vault.duration);
          const oneMinus = 1 - vt;
          z.pos.x =
            oneMinus * oneMinus * z.vault.start.x +
            2 * oneMinus * vt * z.vault.mid.x +
            vt * vt * z.vault.end.x;
          z.pos.y =
            oneMinus * oneMinus * z.vault.start.y +
            2 * oneMinus * vt * z.vault.mid.y +
            vt * vt * z.vault.end.y;
          z.pos.z =
            oneMinus * oneMinus * z.vault.start.z +
            2 * oneMinus * vt * z.vault.mid.z +
            vt * vt * z.vault.end.z;
          climbActive = true;
          structureLookTarget = z.vault.end;
          if (vt >= 1) {
            z.pos.copy(z.vault.end);
            z.vault = null;
            z.pathIndex = Math.min(z.pathIndex + 1, z.path.length - 1);
            updatePathForZombie(z, pPos, hatchOpen);
          }
        } else if (isShaftClimb && targetNode) {
          const canForceClosedHatch = !hatchOpen && waveNum >= 2 && targetNodeId === 'shaft_top';
          if (!hatchOpen && !canForceClosedHatch) {
            // 1. dalgada kapak kapalıysa şaftı bırak ve rampalara yönel
            if (z.pos.y < -0.5) z.pos.y = -5.5;
            updatePathForZombie(z, pPos, false);
          } else {
            if (hatchOpen && targetNodeId === 'shaft_top') {
              onTunnelBreach?.();
            }
            climbActive = true;
            const cx = -2.3;
            const cz = -3.5;
            const dx = cx - z.pos.x;
            const dz = cz - z.pos.z;
            const distShaftXZ = Math.hypot(dx, dz);
            const targetClimbY = canForceClosedHatch ? -1.75 : targetNode.y;
            if (distShaftXZ > 0.15) {
              z.pos.x += (dx / distShaftXZ) * Math.min(distShaftXZ, z.type.speed * dt);
              z.pos.z += (dz / distShaftXZ) * Math.min(distShaftXZ, z.type.speed * dt);
            } else {
              const dy = targetClimbY - z.pos.y;
              const climbStep = 2.6 * speedScale * dt;
              if (Math.abs(dy) <= climbStep) {
                z.pos.y = targetClimbY;
              } else {
                z.pos.y += Math.sign(dy) * climbStep;
              }
            }

            // Kapalı kapağa alttan ulaşınca kapağı zorla yumrukla
            if (canForceClosedHatch && z.pos.y >= -1.85 && !isStunned) {
              hatchBangingActive = true;
              attackingStructure = true;
              if (!z.attackWindupActive && z.attackTimer <= 0 && z.slowTimer <= 0) {
                z.attackWindupActive = true;
                z.attackWindupTimer = z.type.attackWindup ?? 0.35;
                z.attackAnimTimer = 0.55;
                z.attackTargetType = 'hatch';
                z.attackBarricadeId = 'hatch';
              }
            }
          }
        } else if (edgeBarricade && edgeBarricadeBlocked && !inAttackRange) {
          // Sağlam kapı/pencere barikatına yürü (dıştan veya içten), dur ve saldırı animasyonuyla kır
          const baseAttackPos =
            edgeBarricadeDir === 'out' && edgeBarricade.insideAttackPos
              ? edgeBarricade.insideAttackPos
              : edgeBarricade.attackPos;
          const spreadAmp =
            edgeBarricadeDir === 'out'
              ? Math.min(0.24, edgeBarricade.attackSpread ?? 0.24)
              : (edgeBarricade.attackSpread ?? 0.36);
          const sideSpread = (z.aiSlot - 1) * spreadAmp;
          const ax =
            baseAttackPos.x +
            (edgeBarricade.axis === 'x' ? sideSpread : 0);
          const az =
            baseAttackPos.z +
            (edgeBarricade.axis === 'z' ? sideSpread : 0);
          const dx = ax - z.pos.x;
          const dz = az - z.pos.z;
          const distToBarricade = Math.hypot(dx, dz);
          structureLookTarget = edgeBarricade.center;

          if (distToBarricade > 0.42 && !z.attackWindupActive && speedScale > 0) {
            moveVx = (dx / distToBarricade) * z.type.speed * speedScale;
            moveVz = (dz / distToBarricade) * z.type.speed * speedScale;
          } else {
            attackingStructure = true;
            if (!isStunned && !z.attackWindupActive && z.attackTimer <= 0 && z.slowTimer <= 0) {
              z.attackWindupActive = true;
              z.attackWindupTimer = z.type.attackWindup ?? 0.35;
              z.attackAnimTimer = 0.55;
              z.attackTargetType = 'barricade';
              z.attackBarricadeId = edgeBarricade.id;
            }
          }
        } else if (
          edgeBarricade &&
          !edgeBarricadeBlocked &&
          edgeBarricade.kind === 'window' &&
          !inAttackRange
        ) {
          // Kırılmış pencereden yumuşakça içeri veya dışarı atla
          const vaultStartRef =
            edgeBarricadeDir === 'out'
              ? edgeBarricade.insideAttackPos || edgeBarricade.insidePos
              : edgeBarricade.attackPos;
          const vaultEndRef =
            edgeBarricadeDir === 'out'
              ? edgeBarricade.attackPos
              : edgeBarricade.insidePos;
          const vaultMidRef = edgeBarricade.vaultMid || {
            x: edgeBarricade.center.x,
            y: 2.42,
            z: edgeBarricade.center.z,
          };
          const dx = vaultStartRef.x - z.pos.x;
          const dz = vaultStartRef.z - z.pos.z;
          const distToWindow = Math.hypot(dx, dz);
          if (distToWindow > 0.72 && speedScale > 0) {
            moveVx = (dx / distToWindow) * z.type.speed * speedScale;
            moveVz = (dz / distToWindow) * z.type.speed * speedScale;
          } else {
            z.vault = {
              start: z.pos.clone(),
              mid: new THREE.Vector3(vaultMidRef.x, vaultMidRef.y, vaultMidRef.z),
              end: new THREE.Vector3(vaultEndRef.x, vaultEndRef.y, vaultEndRef.z),
              elapsed: 0,
              duration: 0.55,
            };
            climbActive = true;
          }
        } else if (luredByFlare && activeFlare && !isStunned && speedScale > 0) {
          structureLookTarget = activeFlare;
          if (flareDistXZ > 1.25) {
            const directFlare = hasDirectPathXZ(
              z.pos.x,
              z.pos.z,
              activeFlare.x,
              activeFlare.z,
              z.pos.y,
              z.type.radius * 0.85
            );
            const gx = directFlare ? activeFlare.x : (targetNode?.x ?? activeFlare.x);
            const gz = directFlare ? activeFlare.z : (targetNode?.z ?? activeFlare.z);
            const dx = gx - z.pos.x;
            const dz = gz - z.pos.z;
            const d = Math.hypot(dx, dz);
            if (d > 0.08) {
              moveVx = (dx / d) * z.type.speed * speedScale;
              moveVz = (dz / d) * z.type.speed * speedScale;
            }
          }
        } else if (!inAttackRange && !z.attackWindupActive && speedScale > 0) {
          const directChase =
            distPlayerY < 1.4 &&
            ((z.pathIndex >= z.path.length - 1 && distPlayerXZ < 9.5) || distPlayerXZ < 4.5) &&
            hasDirectPathXZ(z.pos.x, z.pos.z, pPos.x, pPos.z, z.pos.y, z.type.radius * 0.85);

          const gx = directChase ? pPos.x : (targetNode?.x ?? pPos.x);
          const gz = directChase ? pPos.z : (targetNode?.z ?? pPos.z);
          const dx = gx - z.pos.x;
          const dz = gz - z.pos.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.08) {
            moveVx = (dx / d) * z.type.speed * speedScale;
            moveVz = (dz / d) * z.type.speed * speedScale;
          }
        }

        // Bakış yönü: barikata/saldırıya/oyuncuya ya da hareket yönüne dön
        const lookX = structureLookTarget
          ? structureLookTarget.x - z.pos.x
          : inAttackRange
            ? toPlayerX
            : moveVx !== 0
              ? moveVx
              : toPlayerX;
        const lookZ = structureLookTarget
          ? structureLookTarget.z - z.pos.z
          : inAttackRange
            ? toPlayerZ
            : moveVz !== 0
              ? moveVz
              : toPlayerZ;
        if (Math.hypot(lookX, lookZ) > 0.05) {
          const targetYaw = Math.atan2(lookX, lookZ);
          let diff = targetYaw - z.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          z.yaw += diff * Math.min(1, dt * 8.5);
          z.model.root.rotation.y = z.yaw;
        }

        if (!climbActive) {
          // Zombi-zombi ayrıştırma kuvveti
          let sepX = 0;
          let sepZ = 0;
          for (let j = 0; j < list.length; j += 1) {
            if (i === j) continue;
            const other = list[j];
            const sx = z.pos.x - other.pos.x;
            if (sx > 1.3 || sx < -1.3) continue;
            const sz = z.pos.z - other.pos.z;
            if (sz > 1.3 || sz < -1.3) continue;
            if (Math.abs(other.pos.y - z.pos.y) > 1.4) continue;
            const d = Math.hypot(sx, sz);
            const minSep = z.type.radius + other.type.radius + 0.18;
            if (d > 0.001 && d < minSep) {
              const push = (minSep - d) * 2.6;
              sepX += (sx / d) * push;
              sepZ += (sz / d) * push;
            }
          }

          z.knockbackVel.multiplyScalar(Math.exp(-8.5 * dt));

          const totalDx = (moveVx + sepX + z.knockbackVel.x) * dt;
          const totalDz = (moveVz + sepZ + z.knockbackVel.z) * dt;
          resolveHorizontalCollision(z, totalDx, totalDz);

          const targetY = world.groundHeightAt(z.pos.x, z.pos.z, z.pos.y);
          z.pos.y += (targetY - z.pos.y) * Math.min(1, dt * 16);
        }

        // Yakın saldırı: Oyuncu, Barikat veya Gizli Altgeçit Kapağı
        if (z.attackWindupActive) {
          z.attackWindupTimer -= dt;
          if (z.attackWindupTimer <= 0) {
            const targetType = z.attackTargetType;
            const bId = z.attackBarricadeId;
            z.attackWindupActive = false;
            z.attackWindupTimer = 0;
            z.attackTargetType = 'player';
            z.attackBarricadeId = null;
            z.attackTimer = z.type.attackCooldown;

            if (targetType === 'barricade' && bId && world.barricades) {
              const res = world.barricades.damageBarricade(
                bId,
                Math.round(z.type.damage * 0.85)
              );
              if (res.damaged) {
                audio.playBarricadeHit?.();
                effects.spawnWoodSplinters?.(res.hitPoint, res.hitNormal);
                onBarricadeHit?.(bId, res.hp);
                if (res.broken) {
                  audio.playBarricadeBreak?.();
                  onBarricadeBreak?.(res.label, bId);
                }
              }
            } else if (targetType === 'hatch' && world.secretHatch) {
              const res = world.secretHatch.damageHatchLock(
                Math.round(z.type.damage * 0.85)
              );
              if (res.damaged) {
                audio.playHatchBang?.();
                effects.spawnRepairSparks?.(res.point, res.normal, true);
                onHatchHit?.(res.hp);
                if (res.breachedNow) {
                  audio.playBarricadeBreak?.();
                  onHatchBreach?.();
                }
              }
            } else if (
              distPlayerXZ <= attackHitDist &&
              distPlayerY < 1.9 &&
              canReachPlayerDirectly
            ) {
              audio.playZombieAttack();
              applyPlayerMeleeDamage(z.type.damage, z.pos);
            }
          }
        } else if (inAttackRange && z.attackTimer <= 0 && z.slowTimer <= 0 && !climbActive) {
          z.attackWindupActive = true;
          z.attackWindupTimer = z.type.attackWindup ?? 0.35;
          z.attackAnimTimer = 0.55;
          z.attackTargetType = 'player';
          z.attackBarricadeId = null;
        }

        // 3 saniyeden fazla takılan zombiyi en yakın geçerli rota düğümüne kurtar
        if (
          !inAttackRange &&
          !attackingStructure &&
          !isStunned &&
          !luredByFlare &&
          !z.attackWindupActive &&
          !z.vault &&
          z.slowTimer <= 0
        ) {
          if (z.pos.distanceTo(z.stuckAnchor) > 0.45) {
            z.stuckTimer = 0;
            z.stuckAnchor.copy(z.pos);
          } else {
            z.stuckTimer += dt;
            if (z.stuckTimer >= 3.0) {
              const targetRescue =
                targetNode && Math.hypot(targetNode.x - z.pos.x, targetNode.z - z.pos.z) < 8.5
                  ? targetNode
                  : null;
              const rescueId = navigation.findNearestNode(z.pos, { hatchOpen });
              const rescueNode = targetRescue || (rescueId ? navigation.getNode(rescueId) : null);
              if (rescueNode) {
                z.pos.set(rescueNode.x, rescueNode.y, rescueNode.z);
                z.knockbackVel.set(0, 0, 0);
                z.stuckAnchor.copy(z.pos);
                z.stuckTimer = 0;
                updatePathForZombie(z, pPos, hatchOpen);
              }
            }
          }
        } else {
          z.stuckTimer = 0;
          z.stuckAnchor.copy(z.pos);
        }

        // Prosedürel yürüme/koşma/tırmanma ve darbe animasyonları
        const speedMag = climbActive ? 2.6 : Math.hypot(moveVx, moveVz);
        if (speedMag > 0.2) {
          z.walkPhase += dt * (climbActive ? 7.5 : z.type.speed * 3.1);
        }
        const stride = speedMag > 0.2 ? Math.sin(z.walkPhase) : 0;
        const legAmp = z.type.id === 'runner' ? 0.72 : 0.48;
        z.model.leftLegPivot.rotation.x = stride * legAmp;
        z.model.rightLegPivot.rotation.x = -stride * legAmp;

        let attackSwing = 0;
        if (z.attackWindupActive) {
          // Ön hazırlıkta kolları yukarı kaldırıp ger
          const windT = 1 - Math.max(0, z.attackWindupTimer) / (z.type.attackWindup ?? 0.35);
          attackSwing = -0.95 * Math.sin(windT * Math.PI * 0.5);
        } else if (z.attackAnimTimer > 0) {
          attackSwing = Math.sin((1 - z.attackAnimTimer / 0.55) * Math.PI) * 1.05;
        }
        const baseArmX = hatchBangingActive ? -2.45 : climbActive ? -1.85 : -1.28;
        z.model.leftArmPivot.rotation.x =
          baseArmX + stride * (climbActive ? 0.5 : 0.22) - attackSwing;
        z.model.rightArmPivot.rotation.x =
          baseArmX - stride * (climbActive ? 0.5 : 0.22) - attackSwing;

        const flinchDecay =
          z.flinchTimer > 0 ? Math.sin((z.flinchTimer / 0.2) * Math.PI * 0.5) : 0;
        const stunJitter = isStunned ? Math.sin(frameTick * 0.9 + z.aiSlot) * 0.14 : 0;
        z.model.torsoPivot.rotation.x = z.type.hunch + z.flinchPitch * flinchDecay + Math.abs(stunJitter) * 0.5;
        z.model.torsoPivot.rotation.z = stride * 0.06 + z.flinchRoll * flinchDecay + stunJitter;

        const headSnap = z.headSnapTimer > 0 ? -0.78 * (z.headSnapTimer / 0.26) : 0;
        z.model.headPivot.rotation.x = headSnap + (isStunned ? -0.25 : 0);
        z.model.headPivot.rotation.z = -stride * 0.08 - stunJitter * 1.4;
      }
    }

    // Mermi/patlama yönünün tersine savrularak devrilen ölü zombiler
    for (let i = dyingZombies.length - 1; i >= 0; i -= 1) {
      const d = dyingZombies[i];
      d.age += dt;
      if (d.age >= d.maxAge) {
        corpseGroup.remove(d.model.root);
        recycleZombieModel(d.typeId, d.model);
        dyingZombies.splice(i, 1);
        continue;
      }

      if (d.age < 0.7) {
        d.deathVel.y -= 16 * dt;
        d.deathVel.x *= Math.exp(-3.5 * dt);
        d.deathVel.z *= Math.exp(-3.5 * dt);
        d.pos.addScaledVector(d.deathVel, dt);
        const fy = world.groundHeightAt(d.pos.x, d.pos.z, d.pos.y);
        if (d.pos.y <= fy) {
          d.pos.y = fy;
          d.deathVel.y = 0;
        }
      }

      const fallT = Math.min(1, d.age / 0.38);
      const ease = 1 - Math.pow(1 - fallT, 2);
      d.model.root.rotation.x = d.targetRotX * ease;
      d.model.root.rotation.z = d.targetRotZ * ease;

      if (d.age > 2.8) {
        d.pos.y -= dt * 0.35;
      }
    }

    gameState.world.activeZombies = zombies.size;
  }

  function clear() {
    for (const z of zombies.values()) {
      zombieGroup.remove(z.model.root);
      recycleZombieModel(z.type.id, z.model);
    }
    zombies.clear();
    for (const d of dyingZombies) {
      corpseGroup.remove(d.model.root);
      recycleZombieModel(d.typeId, d.model);
    }
    dyingZombies.length = 0;
    gameState.world.activeZombies = 0;
  }

  function dispose() {
    clear();
    recycledModels.walker.length = 0;
    recycledModels.runner.length = 0;
    recycledModels.armored.length = 0;
    pool.dispose();
    scene.remove(zombieGroup, corpseGroup);
  }

  function findMeleeTargets(origin, forward, maxRange, sweepRadius = 0.45, maxHits = 1) {
    const candidates = [];
    for (const z of zombies.values()) {
      const chestX = z.pos.x;
      const chestY = z.pos.y + 1.08 * z.type.scale;
      const chestZ = z.pos.z;

      const toX = chestX - origin.x;
      const toY = chestY - origin.y;
      const toZ = chestZ - origin.z;
      const proj = toX * forward.x + toY * forward.y + toZ * forward.z;
      if (proj < 0.05 || proj > maxRange + z.type.radius * 0.55) continue;

      const closestX = origin.x + forward.x * proj;
      const closestY = origin.y + forward.y * proj;
      const closestZ = origin.z + forward.z * proj;

      const perpChest = Math.hypot(chestX - closestX, chestY - closestY, chestZ - closestZ);
      const headY = z.pos.y + 1.54 * z.type.scale;
      const perpHead = Math.hypot(chestX - closestX, headY - closestY, chestZ - closestZ);
      const bestPerp = Math.min(perpChest, perpHead);
      const effectiveRadius = sweepRadius + z.type.radius * 0.65;

      if (bestPerp > effectiveRadius) continue;

      // Duvar arkasındaki zombiye vurmayı engelle
      if (!hasDirectPathXZ(origin.x, origin.z, z.pos.x, z.pos.z, Math.min(origin.y - 1.1, z.pos.y), 0.14)) {
        continue;
      }

      const isHeadshot = perpHead < perpChest && headY - closestY < 0.22;
      const hitY = isHeadshot ? headY : chestY;
      candidates.push({
        zombieId: z.id,
        dist: proj,
        isHeadshot,
        hitPoint: new THREE.Vector3(closestX, hitY, closestZ),
        hitNormal: new THREE.Vector3(-forward.x, 0.2, -forward.z).normalize(),
      });
    }

    const bossTarget = bossDelegate?.getTargetDescriptor?.();
    if (bossTarget) {
      const chestX = bossTarget.pos.x;
      const chestY = bossTarget.pos.y + 1.5;
      const chestZ = bossTarget.pos.z;
      const toX = chestX - origin.x;
      const toY = chestY - origin.y;
      const toZ = chestZ - origin.z;
      const proj = toX * forward.x + toY * forward.y + toZ * forward.z;
      if (proj >= 0.05 && proj <= maxRange + bossTarget.type.radius * 0.75) {
        const closestX = origin.x + forward.x * proj;
        const closestY = origin.y + forward.y * proj;
        const closestZ = origin.z + forward.z * proj;
        const perp = Math.hypot(chestX - closestX, chestY - closestY, chestZ - closestZ);
        if (perp <= sweepRadius + bossTarget.type.radius * 0.85) {
          candidates.push({
            zombieId: bossTarget.id,
            dist: proj,
            isHeadshot: false,
            hitPoint: new THREE.Vector3(closestX, closestY, closestZ),
            hitNormal: new THREE.Vector3(-forward.x, 0.2, -forward.z).normalize(),
          });
        }
      }
    }

    candidates.sort((a, b) => a.dist - b.dist);
    return candidates.slice(0, maxHits);
  }

  function getActiveZombiesWithBoss() {
    combinedTargets.length = 0;
    for (let i = 0; i < activeList.length; i += 1) {
      combinedTargets.push(activeList[i]);
    }
    const bossTarget = bossDelegate?.getTargetDescriptor?.();
    if (bossTarget) {
      combinedTargets.push(bossTarget);
    }
    return combinedTargets;
  }

  return {
    setBossDelegate,
    spawnZombie,
    spawnFromWave,
    spawnBurstFromWave,
    getActiveCount: () => zombies.size,
    getActiveZombies: getActiveZombiesWithBoss,
    hasDirectPathXZ,
    findMeleeTargets,
    resetAndSpawnInitial,
    damageZombie,
    applyExplosionDamage,
    applyShockwave,
    clear,
    update,
    dispose,
  };
}
