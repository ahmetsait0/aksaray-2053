import * as THREE from 'three';

const GRAVITY = -18.5;
const NADE_RADIUS = 0.08;
const MAX_GRENADES = 6;
const MAX_BLASTS = 3;
const MAX_DEBRIS = 48;

/**
 * Tam havuzlu (Object Pool) ve sabit ışıklı el bombası fiziği + patlama efektleri.
 * İlk atışta/patlamada shader derleme takılmasına yol açmamak için tüm nesneler başlangıçta ayrılır.
 */
export function createGrenadeManager({
  scene,
  world,
  gameState,
  audio,
  zombieManager,
  onExplode,
  onPlayerDamage,
}) {
  const nadeGroup = new THREE.Group();
  nadeGroup.userData.ignoreRaycast = true;
  scene.add(nadeGroup);

  // Sabit tek patlama ışığı (dinamik PointLight ekle/çıkar yapılmaz -> sıfır shader derleme takılması)
  const explosionLight = new THREE.PointLight(0xff7a22, 0, 22);
  nadeGroup.add(explosionLight);
  let explosionLightTimer = 0;

  // Paylaşılan geometriler & malzemeler
  const bodyGeo = new THREE.CylinderGeometry(0.052, 0.048, 0.11, 10);
  const capGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.036, 8);
  const blinkGeo = new THREE.SphereGeometry(0.022, 6, 6);
  const blastGeo = new THREE.SphereGeometry(0.55, 14, 12);
  const coreGeo = new THREE.SphereGeometry(0.32, 10, 10);
  const debrisGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x3b482e,
    roughness: 0.55,
    metalness: 0.35,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f36,
    roughness: 0.4,
    metalness: 0.75,
  });
  const blinkMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xff2a1f).multiplyScalar(2.4),
    toneMapped: false,
  });

  // 1. El Bombası Havuzu
  const grenadePool = [];
  for (let i = 0; i < MAX_GRENADES; i += 1) {
    const meshGroup = new THREE.Group();
    meshGroup.add(new THREE.Mesh(bodyGeo, bodyMat));
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = 0.07;
    meshGroup.add(cap);

    const blink = new THREE.Mesh(blinkGeo, blinkMat);
    blink.position.y = 0.095;
    blink.visible = false;
    meshGroup.add(blink);

    meshGroup.visible = false;
    nadeGroup.add(meshGroup);

    grenadePool.push({
      active: false,
      meshGroup,
      blink,
      pos: meshGroup.position,
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      fuse: 0,
      radius: 6,
      damage: 185,
      selfDamageScale: 0.25,
      detonateOnImpact: false,
      sourceName: 'El Bombası',
    });
  }
  let grenadeCursor = 0;

  // 2. Patlama Küresi Havuzu
  const blastPool = [];
  for (let i = 0; i < MAX_BLASTS; i += 1) {
    const blastMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xff6d1f).multiplyScalar(1.9),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      toneMapped: false,
    });
    const blastMesh = new THREE.Mesh(blastGeo, blastMat);
    blastMesh.visible = false;
    nadeGroup.add(blastMesh);

    const coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xfff0b3).multiplyScalar(2.8),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      toneMapped: false,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.visible = false;
    nadeGroup.add(coreMesh);

    blastPool.push({
      active: false,
      blastMesh,
      blastMat,
      coreMesh,
      coreMat,
      age: 0,
      maxAge: 0.46,
    });
  }
  let blastCursor = 0;

  // 3. Kıvılcım ve Duman Havuzu
  const debrisPool = [];
  for (let i = 0; i < MAX_DEBRIS; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffaa33,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(debrisGeo, mat);
    mesh.visible = false;
    nadeGroup.add(mesh);

    debrisPool.push({
      active: false,
      mesh,
      mat,
      vel: new THREE.Vector3(),
      gravity: 14,
      baseScale: 1,
      baseOpacity: 1,
      age: 0,
      maxAge: 0.5,
    });
  }
  let debrisCursor = 0;

  function spawnDebris({ pos, vel, color, gravity, baseScale, baseOpacity, maxAge }) {
    const d = debrisPool[debrisCursor];
    debrisCursor = (debrisCursor + 1) % MAX_DEBRIS;
    d.active = true;
    d.age = 0;
    d.maxAge = maxAge;
    d.gravity = gravity;
    d.baseScale = baseScale;
    d.baseOpacity = baseOpacity;
    d.vel.copy(vel);
    d.mat.color.setHex(color);
    d.mat.opacity = baseOpacity;
    d.mesh.position.copy(pos);
    d.mesh.scale.setScalar(baseScale);
    d.mesh.visible = true;
  }

  function throwGrenade(origin, direction, weaponDef) {
    const g = grenadePool[grenadeCursor];
    grenadeCursor = (grenadeCursor + 1) % MAX_GRENADES;

    g.active = true;
    g.pos.copy(origin);
    g.meshGroup.rotation.set(0, 0, 0);
    g.meshGroup.visible = true;
    g.blink.visible = false;

    g.vel.copy(direction).normalize().multiplyScalar(weaponDef.throwSpeed);
    g.vel.y += weaponDef.upwardBoost;
    g.fuse = weaponDef.fuseTime;
    g.radius = weaponDef.radius;
    g.damage = weaponDef.damage;
    g.selfDamageScale = weaponDef.selfDamageScale;
    g.detonateOnImpact = false;
    g.sourceName = 'El Bombası';
    g.meshGroup.scale.setScalar(1);
    g.spin.set(
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 14
    );
  }

  function launch40mm(origin, direction, cfg) {
    const g = grenadePool[grenadeCursor];
    grenadeCursor = (grenadeCursor + 1) % MAX_GRENADES;

    g.active = true;
    g.pos.copy(origin);
    g.meshGroup.rotation.set(0, 0, 0);
    g.meshGroup.scale.setScalar(0.82);
    g.meshGroup.visible = true;
    g.blink.visible = true;

    g.vel.copy(direction).normalize().multiplyScalar(cfg.speed ?? 28);
    g.vel.y += cfg.upBoost ?? 2.8;
    g.fuse = 4.5;
    g.radius = cfg.radius ?? 4.5;
    g.damage = cfg.damage ?? 210;
    g.selfDamageScale = cfg.selfDamageScale ?? 0.35;
    g.detonateOnImpact = true;
    g.sourceName = cfg.sourceName || 'MGL-40';
    g.spin.set(16, 6, 12);
  }

  function applyExplosionDamage(origin, radius, maxDamage, selfDamageScale) {
    const p = gameState.player;
    const playerCenter = new THREE.Vector3(
      p.position.x,
      p.position.y + 0.9,
      p.position.z
    );
    const dist = origin.distanceTo(playerCenter);

    if (dist < radius) {
      const falloff = 1 - dist / radius;
      const selfDmg = Math.round(falloff * maxDamage * selfDamageScale);
      if (selfDmg > 0) {
        if (onPlayerDamage) {
          onPlayerDamage(selfDmg, 0, origin);
        } else {
          const armorAbsorb = Math.min(p.armor, selfDmg);
          p.armor = Math.max(0, p.armor - armorAbsorb);
          const remaining = selfDmg - armorAbsorb;
          p.health = Math.max(0, p.health - remaining);
        }
      }
    }

    const shake = dist < 14 ? Math.max(0.08, (1 - dist / 14) * 0.42) : 0;
    return { dist, shake };
  }

  function detonate(nade) {
    const origin = nade.pos.clone();
    nade.active = false;
    nade.meshGroup.visible = false;
    nade.blink.visible = false;

    const b = blastPool[blastCursor];
    blastCursor = (blastCursor + 1) % MAX_BLASTS;
    b.active = true;
    b.age = 0;
    b.maxAge = 0.46;
    b.blastMesh.position.copy(origin);
    b.blastMesh.scale.setScalar(1);
    b.blastMat.opacity = 0.92;
    b.blastMesh.visible = true;
    b.coreMesh.position.copy(origin);
    b.coreMesh.scale.setScalar(1);
    b.coreMat.opacity = 0.95;
    b.coreMesh.visible = true;

    explosionLight.position.copy(origin).add(new THREE.Vector3(0, 0.35, 0));
    explosionLight.intensity = 18;
    explosionLightTimer = 0.46;

    for (let i = 0; i < 14; i += 1) {
      spawnDebris({
        pos: origin,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          2.5 + Math.random() * 9,
          (Math.random() - 0.5) * 14
        ),
        color: i % 2 === 0 ? 0xffaa33 : 0xffe499,
        gravity: 14,
        baseScale: 0.85,
        baseOpacity: 1,
        maxAge: 0.45 + Math.random() * 0.25,
      });
    }

    for (let i = 0; i < 8; i += 1) {
      spawnDebris({
        pos: new THREE.Vector3(
          origin.x + (Math.random() - 0.5) * 0.9,
          origin.y + Math.random() * 0.5,
          origin.z + (Math.random() - 0.5) * 0.9
        ),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 2.4,
          1.8 + Math.random() * 2.2,
          (Math.random() - 0.5) * 2.4
        ),
        color: 0x3b3835,
        gravity: -0.9,
        baseScale: 2.8,
        baseOpacity: 0.62,
        maxAge: 0.85 + Math.random() * 0.35,
      });
    }

    const { dist, shake } = applyExplosionDamage(
      origin,
      nade.radius,
      nade.damage,
      nade.selfDamageScale
    );
    audio.playExplosion(dist);
    onExplode?.({
      position: origin,
      radius: nade.radius,
      maxDamage: nade.damage,
      shake,
      sourceName: nade.sourceName || 'El Bombası',
    });
  }

  function stepGrenadePhysics(nade, dt) {
    const subSteps = nade.detonateOnImpact ? 5 : 3;
    const subDt = dt / subSteps;

    for (let s = 0; s < subSteps; s += 1) {
      const prevY = nade.pos.y;
      nade.vel.y += GRAVITY * subDt;
      nade.pos.addScaledVector(nade.vel, subDt);

      // MGL-40 40mm mermisi zombiye doğrudan çarpınca havada anında patlasın
      if (nade.detonateOnImpact && zombieManager?.getActiveZombies) {
        const list = zombieManager.getActiveZombies();
        for (let zi = 0; zi < list.length; zi += 1) {
          const z = list[zi];
          if (!z || z.hp <= 0) continue;
          const topY = z.pos.y + 1.8 * (z.type?.scale ?? 1);
          if (nade.pos.y < z.pos.y - 0.1 || nade.pos.y > topY + 0.1) continue;
          const dx = nade.pos.x - z.pos.x;
          const dz = nade.pos.z - z.pos.z;
          const hitR = (z.type?.radius ?? 0.38) + 0.24;
          if (dx * dx + dz * dz <= hitR * hitR) {
            return true;
          }
        }
      }

      const floorY = world.groundHeightAt(nade.pos.x, nade.pos.z, prevY);
      if (nade.pos.y - NADE_RADIUS <= floorY) {
        nade.pos.y = floorY + NADE_RADIUS;
        if (nade.detonateOnImpact) return true;
        if (nade.vel.y < -1.5) audio.playGrenadeBounce(Math.abs(nade.vel.y));
        nade.vel.y = Math.abs(nade.vel.y) > 1.2 ? -nade.vel.y * 0.42 : 0;
        nade.vel.x *= 0.72;
        nade.vel.z *= 0.72;
      }

      for (const c of world.colliders) {
        if (
          nade.pos.x + NADE_RADIUS <= c.minX ||
          nade.pos.x - NADE_RADIUS >= c.maxX ||
          nade.pos.y + NADE_RADIUS <= c.minY ||
          nade.pos.y - NADE_RADIUS >= c.maxY ||
          nade.pos.z + NADE_RADIUS <= c.minZ ||
          nade.pos.z - NADE_RADIUS >= c.maxZ
        ) {
          continue;
        }

        if (nade.detonateOnImpact) return true;

        const dxMin = Math.abs(nade.pos.x + NADE_RADIUS - c.minX);
        const dxMax = Math.abs(c.maxX - (nade.pos.x - NADE_RADIUS));
        const dyMin = Math.abs(nade.pos.y + NADE_RADIUS - c.minY);
        const dyMax = Math.abs(c.maxY - (nade.pos.y - NADE_RADIUS));
        const dzMin = Math.abs(nade.pos.z + NADE_RADIUS - c.minZ);
        const dzMax = Math.abs(c.maxZ - (nade.pos.z - NADE_RADIUS));

        const minOverlap = Math.min(dxMin, dxMax, dyMin, dyMax, dzMin, dzMax);
        const speed = nade.vel.length();
        if (speed > 1.5) audio.playGrenadeBounce(speed);

        if (minOverlap === dxMin) {
          nade.pos.x = c.minX - NADE_RADIUS;
          nade.vel.x = -Math.abs(nade.vel.x) * 0.48;
        } else if (minOverlap === dxMax) {
          nade.pos.x = c.maxX + NADE_RADIUS;
          nade.vel.x = Math.abs(nade.vel.x) * 0.48;
        } else if (minOverlap === dyMin) {
          nade.pos.y = c.minY - NADE_RADIUS;
          nade.vel.y = -Math.abs(nade.vel.y) * 0.48;
        } else if (minOverlap === dyMax) {
          nade.pos.y = c.maxY + NADE_RADIUS;
          nade.vel.y = Math.abs(nade.vel.y) * 0.42;
          nade.vel.x *= 0.74;
          nade.vel.z *= 0.74;
        } else if (minOverlap === dzMin) {
          nade.pos.z = c.minZ - NADE_RADIUS;
          nade.vel.z = -Math.abs(nade.vel.z) * 0.48;
        } else {
          nade.pos.z = c.maxZ + NADE_RADIUS;
          nade.vel.z = Math.abs(nade.vel.z) * 0.48;
        }
      }

      const b = world.bounds;
      if (nade.pos.x < b.minX + NADE_RADIUS) {
        nade.pos.x = b.minX + NADE_RADIUS;
        if (nade.detonateOnImpact) return true;
        nade.vel.x = Math.abs(nade.vel.x) * 0.5;
      } else if (nade.pos.x > b.maxX - NADE_RADIUS) {
        nade.pos.x = b.maxX - NADE_RADIUS;
        if (nade.detonateOnImpact) return true;
        nade.vel.x = -Math.abs(nade.vel.x) * 0.5;
      }
      if (nade.pos.z < b.minZ + NADE_RADIUS) {
        nade.pos.z = b.minZ + NADE_RADIUS;
        if (nade.detonateOnImpact) return true;
        nade.vel.z = Math.abs(nade.vel.z) * 0.5;
      } else if (nade.pos.z > b.maxZ - NADE_RADIUS) {
        nade.pos.z = b.maxZ - NADE_RADIUS;
        if (nade.detonateOnImpact) return true;
        nade.vel.z = -Math.abs(nade.vel.z) * 0.5;
      }
    }

    if (nade.vel.length() > 0.35) {
      nade.meshGroup.rotation.x += nade.spin.x * dt;
      nade.meshGroup.rotation.y += nade.spin.y * dt;
      nade.meshGroup.rotation.z += nade.spin.z * dt;
    }
    return false;
  }

  function update(dt) {
    if (explosionLightTimer > 0) {
      explosionLightTimer = Math.max(0, explosionLightTimer - dt);
      const ratio = explosionLightTimer / 0.46;
      explosionLight.intensity = 18 * ratio * ratio;
    } else if (explosionLight.intensity !== 0) {
      explosionLight.intensity = 0;
    }

    for (let i = 0; i < MAX_GRENADES; i += 1) {
      const nade = grenadePool[i];
      if (!nade.active) continue;
      nade.fuse -= dt;
      const impacted = stepGrenadePhysics(nade, dt);

      if (impacted || nade.fuse <= 0) {
        detonate(nade);
        continue;
      }

      if (!nade.detonateOnImpact && nade.fuse <= 0.85) {
        nade.blink.visible = Math.floor(nade.fuse * 14) % 2 === 0;
      }
    }

    for (let i = 0; i < MAX_BLASTS; i += 1) {
      const b = blastPool[i];
      if (!b.active) continue;
      b.age += dt;
      if (b.age >= b.maxAge) {
        b.active = false;
        b.blastMesh.visible = false;
        b.coreMesh.visible = false;
      } else {
        const t = b.age / b.maxAge;
        b.blastMesh.scale.setScalar(1 + t * 5.8);
        b.blastMat.opacity = 0.92 * (1 - t);
        b.coreMesh.scale.setScalar(1 + t * 3.4);
        b.coreMat.opacity = 0.95 * (1 - t * 1.15);
      }
    }

    for (let i = 0; i < MAX_DEBRIS; i += 1) {
      const d = debrisPool[i];
      if (!d.active) continue;
      d.age += dt;
      if (d.age >= d.maxAge) {
        d.active = false;
        d.mesh.visible = false;
      } else {
        d.vel.y -= d.gravity * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        const ratio = 1 - d.age / d.maxAge;
        d.mat.opacity = d.baseOpacity * ratio;
        d.mesh.scale.setScalar(d.baseScale * (0.6 + (1 - ratio) * 1.4));
      }
    }
  }

  function clear() {
    for (const g of grenadePool) {
      g.active = false;
      g.meshGroup.visible = false;
      g.blink.visible = false;
    }
    for (const b of blastPool) {
      b.active = false;
      b.blastMesh.visible = false;
      b.coreMesh.visible = false;
    }
    for (const d of debrisPool) {
      d.active = false;
      d.mesh.visible = false;
    }
    explosionLight.intensity = 0;
    explosionLightTimer = 0;
  }

  function dispose() {
    clear();
    bodyGeo.dispose();
    capGeo.dispose();
    blinkGeo.dispose();
    blastGeo.dispose();
    coreGeo.dispose();
    debrisGeo.dispose();
    bodyMat.dispose();
    capMat.dispose();
    blinkMat.dispose();
    blastPool.forEach((b) => {
      b.blastMat.dispose();
      b.coreMat.dispose();
    });
    debrisPool.forEach((d) => d.mat.dispose());
    scene.remove(nadeGroup);
  }

  return {
    throwGrenade,
    launch40mm,
    update,
    clear,
    dispose,
  };
}
