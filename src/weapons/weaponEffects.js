import * as THREE from 'three';

const MAX_TRACERS = 24;
const MAX_PARTICLES = 130;
const MAX_SHELLS = 25;
const MAX_DECALS = 36;

/**
 * 60 FPS korumalı tam havuzlu (Object Pool) vuruş efektleri:
 * Mermi izi, beton/asfalt kıvılcımı, zırh kıvılcımı, yönlü kan sıçraması, namlu dumanı ve 3D kovan fırlatma.
 */
export function createWeaponEffects(scene, world = null) {
  const fxGroup = new THREE.Group();
  fxGroup.userData.ignoreRaycast = true;
  scene.add(fxGroup);

  const upAxis = new THREE.Vector3(0, 1, 0);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const tmpSmokePos = new THREE.Vector3();
  const tmpSmokeVel = new THREE.Vector3();

  // 1. Sabit Mermi İzi (Tracer) Havuzu
  const tracerUnitGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 1, 5);
  const tracers = [];
  for (let i = 0; i < MAX_TRACERS; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffd27d,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(tracerUnitGeo, mat);
    mesh.visible = false;
    fxGroup.add(mesh);
    tracers.push({ mesh, mat, active: false, age: 0, maxAge: 0.065 });
  }
  let tracerCursor = 0;

  // 2. Sabit Parçacık Havuzu (kıvılcım, toz, kan, zırh kıvılcımı, duman)
  const particleGeo = new THREE.BoxGeometry(0.036, 0.036, 0.036);
  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.visible = false;
    fxGroup.add(mesh);
    particles.push({
      mesh,
      mat,
      active: false,
      vel: new THREE.Vector3(),
      gravity: 9.8,
      baseScale: 1,
      growRate: 0,
      baseOpacity: 1,
      age: 0,
      maxAge: 0.3,
    });
  }
  let particleCursor = 0;

  // 3. Sabit 3D Kovan Havuzu (en fazla 25 pirinç & kırmızı pompalı fişek kovanı)
  const brassGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.024, 6);
  const shotgunGeo = new THREE.CylinderGeometry(0.0095, 0.0095, 0.044, 8);
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd6ad46,
    roughness: 0.28,
    metalness: 0.88,
  });
  const shotgunMat = new THREE.MeshStandardMaterial({
    color: 0xb8221c,
    roughness: 0.55,
    metalness: 0.15,
  });

  const shells = [];
  for (let i = 0; i < MAX_SHELLS; i += 1) {
    const mesh = new THREE.Mesh(brassGeo, brassMat);
    mesh.visible = false;
    fxGroup.add(mesh);
    shells.push({
      mesh,
      active: false,
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      age: 0,
      maxAge: 2.3,
      resting: false,
    });
  }
  let shellCursor = 0;

  // 4. Duvar/Asfalt Mermi Deliği Havuzu
  const decalGeo = new THREE.PlaneGeometry(0.095, 0.095);
  const decalMat = new THREE.MeshBasicMaterial({
    color: 0x141414,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });
  const decals = [];
  let decalCursor = 0;

  function allocParticle() {
    const p = particles[particleCursor];
    particleCursor = (particleCursor + 1) % MAX_PARTICLES;
    return p;
  }

  function spawnParticle({
    pos,
    vel,
    color,
    gravity = 9.8,
    baseScale = 1,
    growRate = 0,
    baseOpacity = 0.95,
    maxAge = 0.28,
  }) {
    const p = allocParticle();
    p.active = true;
    p.age = 0;
    p.maxAge = maxAge;
    p.gravity = gravity;
    p.baseScale = baseScale;
    p.growRate = growRate;
    p.baseOpacity = baseOpacity;
    p.vel.copy(vel);
    p.mat.color.setHex(color);
    p.mat.opacity = baseOpacity;
    p.mesh.position.copy(pos);
    p.mesh.scale.setScalar(baseScale);
    p.mesh.visible = true;
  }

  function spawnTracer(startPos, endPos, colorHex = 0xffd27d) {
    const delta = new THREE.Vector3().subVectors(endPos, startPos);
    const length = delta.length();
    if (length < 0.25) return;

    const t = tracers[tracerCursor];
    tracerCursor = (tracerCursor + 1) % MAX_TRACERS;
    t.active = true;
    t.age = 0;
    t.maxAge = 0.068;
    t.mat.color.setHex(colorHex);
    t.mat.opacity = 0.9;
    t.mesh.position.copy(startPos).lerp(endPos, 0.5);
    t.mesh.scale.set(1, length, 1);
    t.mesh.quaternion.setFromUnitVectors(upAxis, delta.normalize());
    t.mesh.visible = true;
  }

  function spawnSlashArc(origin, forward, right, isHeavy = false) {
    const startPos = origin
      .clone()
      .addScaledVector(forward, 1.05)
      .addScaledVector(right, isHeavy ? 0.05 : -0.45);
    const endPos = origin
      .clone()
      .addScaledVector(forward, isHeavy ? 2.15 : 1.35)
      .addScaledVector(right, isHeavy ? -0.05 : 0.45);
    startPos.y += isHeavy ? -0.18 : 0.14;
    endPos.y += isHeavy ? 0.06 : -0.18;

    const delta = new THREE.Vector3().subVectors(endPos, startPos);
    const length = delta.length();
    if (length < 0.15) return;

    const t = tracers[tracerCursor];
    tracerCursor = (tracerCursor + 1) % MAX_TRACERS;
    t.active = true;
    t.age = 0;
    t.maxAge = isHeavy ? 0.11 : 0.085;
    t.mat.color.setHex(isHeavy ? 0xffdfa0 : 0xdbe9f4);
    t.mat.opacity = 0.72;
    t.mesh.position.copy(startPos).lerp(endPos, 0.5);
    t.mesh.scale.set(1.8, length, 1.8);
    t.mesh.quaternion.setFromUnitVectors(upAxis, delta.normalize());
    t.mesh.visible = true;
  }

  function spawnImpact(point, normal) {
    const safeNormal = normal.clone().normalize();
    const pos = point.clone().addScaledVector(safeNormal, 0.03);

    for (let i = 0; i < 6; i += 1) {
      const vel = safeNormal
        .clone()
        .multiplyScalar(2.6 + Math.random() * 2.8)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 3.6,
            Math.random() * 2.4,
            (Math.random() - 0.5) * 3.6
          )
        );
      spawnParticle({
        pos,
        vel,
        color: i % 2 === 0 ? 0xffc857 : 0xfff0b3,
        gravity: 10.5,
        baseScale: 0.72,
        maxAge: 0.22 + Math.random() * 0.12,
      });
    }

    for (let i = 0; i < 2; i += 1) {
      const vel = safeNormal
        .clone()
        .multiplyScalar(0.6 + Math.random() * 0.6)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.9,
            0.35 + Math.random() * 0.5,
            (Math.random() - 0.5) * 0.9
          )
        );
      spawnParticle({
        pos,
        vel,
        color: 0x8e867c,
        gravity: -0.4,
        baseScale: 2.2,
        growRate: 2.2,
        baseOpacity: 0.44,
        maxAge: 0.38,
      });
    }

    let decal = decals[decalCursor];
    if (!decal) {
      decal = new THREE.Mesh(decalGeo, decalMat);
      fxGroup.add(decal);
      decals.push(decal);
    }
    decalCursor = (decalCursor + 1) % MAX_DECALS;
    decal.position.copy(point).addScaledVector(safeNormal, 0.009);
    decal.quaternion.setFromUnitVectors(zAxis, safeNormal);
    decal.rotateZ(Math.random() * Math.PI * 2);
  }

  function spawnBloodImpact(point, normal, rayDir = null, isHeadshot = false) {
    const safeNormal = normal.clone().normalize();
    const sprayDir = rayDir
      ? safeNormal.clone().multiplyScalar(0.65).addScaledVector(rayDir, 0.65).normalize()
      : safeNormal;
    const pos = point.clone().addScaledVector(safeNormal, 0.03);
    const count = isHeadshot ? 14 : 8;

    for (let i = 0; i < count; i += 1) {
      const spread = isHeadshot ? 4.2 : 2.8;
      const vel = sprayDir
        .clone()
        .multiplyScalar(1.6 + Math.random() * 2.8)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * spread,
            0.5 + Math.random() * 2.2,
            (Math.random() - 0.5) * spread
          )
        );
      spawnParticle({
        pos,
        vel,
        color: i % 3 === 0 ? 0xb8161d : 0x700a0e,
        gravity: 11.8,
        baseScale: isHeadshot ? 1.25 : 1.0,
        maxAge: 0.28 + Math.random() * 0.14,
      });
    }
  }

  function spawnArmorSpark(point, normal) {
    const safeNormal = normal.clone().normalize();
    const pos = point.clone().addScaledVector(safeNormal, 0.03);

    for (let i = 0; i < 9; i += 1) {
      const vel = safeNormal
        .clone()
        .multiplyScalar(3.2 + Math.random() * 3.6)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 4.5,
            0.6 + Math.random() * 2.8,
            (Math.random() - 0.5) * 4.5
          )
        );
      spawnParticle({
        pos,
        vel,
        color: i % 2 === 0 ? 0xffa834 : 0xfff1a8,
        gravity: 12.0,
        baseScale: 0.78,
        maxAge: 0.22 + Math.random() * 0.1,
      });
    }
  }

  function spawnWoodSplinters(point, normal) {
    const safeNormal = normal.clone().normalize();
    const pos = point.clone().addScaledVector(safeNormal, 0.06);

    for (let i = 0; i < 10; i += 1) {
      const vel = safeNormal
        .clone()
        .multiplyScalar(1.8 + Math.random() * 2.6)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 3.8,
            1.1 + Math.random() * 2.4,
            (Math.random() - 0.5) * 3.8
          )
        );
      const colors = [0x8c5a32, 0xb5834a, 0x5c3a1f, 0xc49a64];
      spawnParticle({
        pos,
        vel,
        color: colors[i % colors.length],
        gravity: 11.2,
        baseScale: 1.05 + Math.random() * 0.55,
        maxAge: 0.34 + Math.random() * 0.18,
      });
    }
    for (let i = 0; i < 3; i += 1) {
      const vel = safeNormal
        .clone()
        .multiplyScalar(0.55 + Math.random() * 0.45)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 1.1,
            0.4 + Math.random() * 0.55,
            (Math.random() - 0.5) * 1.1
          )
        );
      spawnParticle({
        pos,
        vel,
        color: 0xa69882,
        gravity: -0.35,
        baseScale: 2.3,
        growRate: 2.0,
        baseOpacity: 0.38,
        maxAge: 0.4,
      });
    }
  }

  function spawnRepairSparks(point, normal, isMetal = false) {
    const safeNormal = normal.clone().normalize();
    const pos = point.clone().addScaledVector(safeNormal, 0.05);

    const sparkCount = isMetal ? 9 : 6;
    for (let i = 0; i < sparkCount; i += 1) {
      const vel = safeNormal
        .clone()
        .multiplyScalar(2.0 + Math.random() * 2.6)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 3.2,
            1.2 + Math.random() * 2.1,
            (Math.random() - 0.5) * 3.2
          )
        );
      spawnParticle({
        pos,
        vel,
        color: isMetal
          ? i % 2 === 0
            ? 0xffb83d
            : 0xfff5c0
          : i % 2 === 0
            ? 0xffd06e
            : 0xb88b55,
        gravity: isMetal ? 11.8 : 9.6,
        baseScale: isMetal ? 0.85 : 0.92,
        maxAge: 0.24 + Math.random() * 0.14,
      });
    }
    spawnParticle({
      pos,
      vel: safeNormal.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.5, 0)),
      color: isMetal ? 0xc2c8ce : 0xb39f84,
      gravity: -0.45,
      baseScale: 2.0,
      growRate: 2.2,
      baseOpacity: 0.32,
      maxAge: 0.36,
    });
  }

  function spawnStunSpark(point) {
    for (let i = 0; i < 4; i += 1) {
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 2.4,
        0.9 + Math.random() * 1.4,
        (Math.random() - 0.5) * 2.4
      );
      spawnParticle({
        pos: point,
        vel,
        color: i % 2 === 0 ? 0x6ce0ff : 0xffffff,
        gravity: 4.5,
        baseScale: 0.72,
        maxAge: 0.16 + Math.random() * 0.1,
      });
    }
  }

  function spawnFlareSmoke(point) {
    spawnParticle({
      pos: point,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.8,
        1.15 + Math.random() * 0.7,
        (Math.random() - 0.5) * 0.8
      ),
      color: Math.random() > 0.35 ? 0xff2c3d : 0xff7a66,
      gravity: -0.75,
      baseScale: 2.6,
      growRate: 3.4,
      baseOpacity: 0.42,
      maxAge: 0.65,
    });
    for (let i = 0; i < 2; i += 1) {
      spawnParticle({
        pos: point,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 2.2,
          1.4 + Math.random() * 1.8,
          (Math.random() - 0.5) * 2.2
        ),
        color: i === 0 ? 0xffd2b8 : 0xff3b4d,
        gravity: 6.2,
        baseScale: 0.78,
        maxAge: 0.24 + Math.random() * 0.12,
      });
    }
  }

  function spawnTurretShutdownSmoke(point) {
    for (let i = 0; i < 10; i += 1) {
      spawnParticle({
        pos: point,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 1.8,
          0.9 + Math.random() * 1.5,
          (Math.random() - 0.5) * 1.8
        ),
        color: i % 3 === 0 ? 0xff9e44 : 0x7c8288,
        gravity: -0.5,
        baseScale: 2.5,
        growRate: 2.8,
        baseOpacity: 0.45,
        maxAge: 0.55 + Math.random() * 0.25,
      });
    }
  }

  function spawnSupplyDropSmoke(point) {
    tmpSmokePos.set(
      point.x + (Math.random() - 0.5) * 0.25,
      point.y + 0.5,
      point.z + (Math.random() - 0.5) * 0.25
    );
    tmpSmokeVel.set(
      (Math.random() - 0.5) * 0.35,
      1.55 + Math.random() * 0.8,
      (Math.random() - 0.5) * 0.35
    );
    spawnParticle({
      pos: tmpSmokePos,
      vel: tmpSmokeVel,
      color: Math.random() > 0.45 ? 0x4cff8a : 0xf5ca52,
      gravity: -0.6,
      baseScale: 2.3,
      growRate: 2.6,
      baseOpacity: 0.38,
      maxAge: 0.78,
    });
  }

  function spawnMuzzleSmoke(origin, forward) {
    for (let i = 0; i < 2; i += 1) {
      const vel = forward
        .clone()
        .multiplyScalar(1.1 + Math.random() * 0.7)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.35,
            0.55 + Math.random() * 0.45,
            (Math.random() - 0.5) * 0.35
          )
        );
      spawnParticle({
        pos: origin,
        vel,
        color: 0xa8a5a0,
        gravity: -0.55,
        baseScale: 1.8,
        growRate: 3.4,
        baseOpacity: 0.24,
        maxAge: 0.42,
      });
    }
  }

  function spawnShell(origin, camRight, camUp, camForward, isShotgun = false) {
    const s = shells[shellCursor];
    shellCursor = (shellCursor + 1) % MAX_SHELLS;

    s.active = true;
    s.age = 0;
    s.maxAge = 2.3;
    s.resting = false;
    s.mesh.geometry = isShotgun ? shotgunGeo : brassGeo;
    s.mesh.material = isShotgun ? shotgunMat : brassMat;
    s.mesh.position.copy(origin);
    s.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    s.mesh.visible = true;

    s.vel
      .copy(camRight)
      .multiplyScalar(2.1 + Math.random() * 0.9)
      .addScaledVector(camUp, 1.5 + Math.random() * 0.7)
      .addScaledVector(camForward, (Math.random() - 0.5) * 0.6);

    s.spin.set(
      (Math.random() - 0.5) * 24,
      (Math.random() - 0.5) * 24,
      (Math.random() - 0.5) * 24
    );
  }

  function update(dt) {
    for (let i = 0; i < MAX_TRACERS; i += 1) {
      const t = tracers[i];
      if (!t.active) continue;
      t.age += dt;
      if (t.age >= t.maxAge) {
        t.active = false;
        t.mesh.visible = false;
      } else {
        t.mat.opacity = 0.9 * (1 - t.age / t.maxAge);
      }
    }

    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      const p = particles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.mesh.visible = false;
      } else {
        p.vel.y -= p.gravity * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        const ratio = 1 - p.age / p.maxAge;
        p.mat.opacity = p.baseOpacity * ratio;
        p.mesh.scale.setScalar(
          p.growRate > 0
            ? p.baseScale + p.age * p.growRate
            : p.baseScale * (0.45 + ratio * 0.65)
        );
      }
    }

    for (let i = 0; i < MAX_SHELLS; i += 1) {
      const s = shells[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      if (s.resting) continue;

      const prevY = s.mesh.position.y;
      s.vel.y -= 14.5 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += s.spin.x * dt;
      s.mesh.rotation.y += s.spin.y * dt;
      s.mesh.rotation.z += s.spin.z * dt;

      const floorY = world
        ? world.groundHeightAt(s.mesh.position.x, s.mesh.position.z, prevY)
        : 0;
      if (s.mesh.position.y <= floorY + 0.015) {
        s.mesh.position.y = floorY + 0.015;
        if (Math.abs(s.vel.y) > 0.7) {
          s.vel.y = -s.vel.y * 0.36;
          s.vel.x *= 0.62;
          s.vel.z *= 0.62;
          s.spin.multiplyScalar(0.5);
        } else {
          s.vel.set(0, 0, 0);
          s.resting = true;
          s.mesh.rotation.x = Math.PI / 2;
        }
      }
    }
  }

  function clear() {
    for (let i = 0; i < MAX_TRACERS; i += 1) {
      tracers[i].active = false;
      tracers[i].mesh.visible = false;
    }
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      particles[i].active = false;
      particles[i].mesh.visible = false;
    }
    for (let i = 0; i < MAX_SHELLS; i += 1) {
      shells[i].active = false;
      shells[i].mesh.visible = false;
    }
    for (let i = 0; i < decals.length; i += 1) {
      decals[i].visible = false;
    }
  }

  function dispose() {
    tracerUnitGeo.dispose();
    tracers.forEach((t) => t.mat.dispose());
    particleGeo.dispose();
    particles.forEach((p) => p.mat.dispose());
    brassGeo.dispose();
    shotgunGeo.dispose();
    brassMat.dispose();
    shotgunMat.dispose();
    decalGeo.dispose();
    decalMat.dispose();
    scene.remove(fxGroup);
  }

  return {
    spawnTracer,
    spawnSlashArc,
    spawnImpact,
    spawnBloodImpact,
    spawnArmorSpark,
    spawnWoodSplinters,
    spawnRepairSparks,
    spawnStunSpark,
    spawnFlareSmoke,
    spawnTurretShutdownSmoke,
    spawnSupplyDropSmoke,
    spawnMuzzleSmoke,
    spawnShell,
    clear,
    update,
    dispose,
  };
}
