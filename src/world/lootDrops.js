import * as THREE from 'three';

const MAX_DROPS = 18;
const DROP_LIFETIME = 28;
const PICKUP_RADIUS = 1.65;

/**
 * 60 FPS uyumlu tam havuzlu (Object Pool) zombi ganimet düşürme sistemi:
 * - %12 ihtimalle Cephane Paketi (+1 şarjör yedek mermi)
 * - %5 ihtimalle +1 El Bombası
 * Ekstra dinamik ışık eklemez; hafif emissive materyallerle karanlıkta parlar.
 */
export function createLootDrops(scene, world) {
  const dropGroup = new THREE.Group();
  dropGroup.userData.ignoreRaycast = true;
  scene.add(dropGroup);

  const ammoBoxGeo = new THREE.BoxGeometry(0.32, 0.2, 0.22);
  const ammoBeltGeo = new THREE.BoxGeometry(0.33, 0.055, 0.23);
  const nadeBodyGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.19, 8);
  const nadeCapGeo = new THREE.CylinderGeometry(0.04, 0.045, 0.06, 6);
  const ringGeo = new THREE.RingGeometry(0.24, 0.34, 14);
  ringGeo.rotateX(-Math.PI / 2);

  const ammoBoxMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d2b,
    roughness: 0.45,
    metalness: 0.3,
    emissive: 0x2a4a12,
    emissiveIntensity: 0.65,
  });
  const ammoBeltMat = new THREE.MeshStandardMaterial({
    color: 0xf4b942,
    emissive: 0xd9921c,
    emissiveIntensity: 1.4,
    roughness: 0.35,
  });
  const nadeBodyMat = new THREE.MeshStandardMaterial({
    color: 0x2f5a32,
    emissive: 0x1b7a2c,
    emissiveIntensity: 1.1,
    roughness: 0.4,
  });
  const nadeCapMat = new THREE.MeshStandardMaterial({
    color: 0xdfe6dc,
    emissive: 0x7ec87e,
    emissiveIntensity: 0.9,
    roughness: 0.35,
  });
  const ammoRingMat = new THREE.MeshBasicMaterial({
    color: 0xffc84d,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const nadeRingMat = new THREE.MeshBasicMaterial({
    color: 0x58f27a,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const pool = [];
  for (let i = 0; i < MAX_DROPS; i += 1) {
    const root = new THREE.Group();
    root.visible = false;

    const ammoVisual = new THREE.Group();
    const box = new THREE.Mesh(ammoBoxGeo, ammoBoxMat);
    box.position.y = 0.16;
    const belt = new THREE.Mesh(ammoBeltGeo, ammoBeltMat);
    belt.position.y = 0.19;
    const aRing = new THREE.Mesh(ringGeo, ammoRingMat);
    aRing.position.y = 0.025;
    ammoVisual.add(box, belt, aRing);

    const nadeVisual = new THREE.Group();
    const nBody = new THREE.Mesh(nadeBodyGeo, nadeBodyMat);
    nBody.position.y = 0.17;
    const nCap = new THREE.Mesh(nadeCapGeo, nadeCapMat);
    nCap.position.y = 0.29;
    const nRing = new THREE.Mesh(ringGeo, nadeRingMat);
    nRing.position.y = 0.025;
    nadeVisual.add(nBody, nCap, nRing);

    root.add(ammoVisual, nadeVisual);
    dropGroup.add(root);

    pool.push({
      active: false,
      kind: 'ammo',
      root,
      ammoVisual,
      nadeVisual,
      baseY: 0,
      age: 0,
    });
  }
  let cursor = 0;

  function spawnDrop(kind, x, y, z) {
    const item = pool[cursor];
    cursor = (cursor + 1) % MAX_DROPS;

    const floorY = world ? world.groundHeightAt(x, z, y) : y;
    item.active = true;
    item.kind = kind;
    item.age = 0;
    item.baseY = floorY;
    item.root.position.set(x, floorY, z);
    item.root.rotation.y = Math.random() * Math.PI * 2;
    item.ammoVisual.visible = kind === 'ammo';
    item.nadeVisual.visible = kind === 'grenade';
    item.root.visible = true;
    return item;
  }

  function trySpawnDrop(pos) {
    const r = Math.random();
    if (r < 0.12) {
      return spawnDrop('ammo', pos.x, pos.y, pos.z);
    }
    if (r < 0.17) {
      return spawnDrop('grenade', pos.x, pos.y, pos.z);
    }
    return null;
  }

  function update(rawDt, playerPos, handlers = {}) {
    const dt = Math.min(rawDt, 0.05);
    for (let i = 0; i < MAX_DROPS; i += 1) {
      const item = pool[i];
      if (!item.active) continue;

      item.age += dt;
      if (item.age >= DROP_LIFETIME) {
        item.active = false;
        item.root.visible = false;
        continue;
      }

      const spinVisual = item.kind === 'ammo' ? item.ammoVisual : item.nadeVisual;
      spinVisual.rotation.y += dt * 1.9;
      spinVisual.position.y = Math.sin(item.age * 3.8) * 0.045;

      // Süre bitimine 4 sn kala yanıp sönme uyarısı
      if (item.age > DROP_LIFETIME - 4.0) {
        item.root.visible = Math.floor(item.age * 8) % 2 === 0;
      }

      if (playerPos) {
        const dx = playerPos.x - item.root.position.x;
        const dz = playerPos.z - item.root.position.z;
        const dy = Math.abs(playerPos.y - item.baseY);
        if (dx * dx + dz * dz <= PICKUP_RADIUS * PICKUP_RADIUS && dy < 1.7) {
          const picked =
            item.kind === 'ammo'
              ? Boolean(handlers.onPickupAmmo?.())
              : Boolean(handlers.onPickupGrenade?.());
          if (picked) {
            item.active = false;
            item.root.visible = false;
          }
        }
      }
    }
  }

  function clear() {
    for (let i = 0; i < MAX_DROPS; i += 1) {
      pool[i].active = false;
      pool[i].root.visible = false;
    }
  }

  function dispose() {
    clear();
    ammoBoxGeo.dispose();
    ammoBeltGeo.dispose();
    nadeBodyGeo.dispose();
    nadeCapGeo.dispose();
    ringGeo.dispose();
    ammoBoxMat.dispose();
    ammoBeltMat.dispose();
    nadeBodyMat.dispose();
    nadeCapMat.dispose();
    ammoRingMat.dispose();
    nadeRingMat.dispose();
    scene.remove(dropGroup);
  }

  return {
    trySpawnDrop,
    update,
    clear,
    dispose,
  };
}
