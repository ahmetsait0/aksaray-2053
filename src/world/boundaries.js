import * as THREE from 'three';

export const MAP_BOUNDS = {
  minX: -97,
  maxX: 101,
  minZ: -91,
  maxZ: 91,
};

function createQuarantineSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#20252a';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#e0a81e';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = '#e0a81e';
  ctx.fillRect(18, 18, 476, 36);
  ctx.fillStyle = '#15181c';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('! KARANTİNA SINIRI — 2053 !', 256, 36);

  ctx.fillStyle = '#f2f4f7';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('GEÇİŞ YASAK', 256, 102);

  ctx.fillStyle = '#cfd6dc';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('AKSARAY ASKERİ GÜVENLİK HATTI', 256, 150);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addWreckedVehicle(
  scene,
  colliders,
  x,
  z,
  rotY,
  bodyMat,
  glassMat,
  wheelMat,
  { isTruck = false, tiltZ = 0.03 } = {}
) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.set(0, rotY, tiltZ);

  const len = isTruck ? 5.6 : 4.25;
  const wid = isTruck ? 2.2 : 1.85;
  const chassisH = isTruck ? 0.95 : 0.68;

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(len, chassisH, wid),
    bodyMat
  );
  chassis.position.y = 0.36 + chassisH / 2;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  if (isTruck) {
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.05, wid - 0.1),
      bodyMat
    );
    cab.position.set(len * 0.28, 0.36 + chassisH + 0.5, 0);
    cab.castShadow = true;
    const cargo = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.35, wid - 0.06),
      glassMat
    );
    cargo.position.set(-len * 0.2, 0.36 + chassisH + 0.62, 0);
    cargo.castShadow = true;
    group.add(cab, cargo);
  } else {
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(len * 0.52, 0.62, wid - 0.16),
      bodyMat
    );
    cabin.position.set(-0.15, 0.36 + chassisH + 0.3, 0);
    cabin.castShadow = true;
    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(len * 0.54, 0.44, wid - 0.1),
      glassMat
    );
    windshield.position.set(-0.15, 0.36 + chassisH + 0.26, 0);
    group.add(cabin, windshield);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10);
  wheelGeo.rotateX(Math.PI / 2);
  const wx = len * 0.33;
  const wz = wid * 0.48;
  for (const sx of [-wx, wx]) {
    for (const sz of [-wz, wz]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(sx, 0.36, sz);
      group.add(wheel);
    }
  }

  scene.add(group);

  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  const halfX = (len * cos + wid * sin) / 2;
  const halfZ = (len * sin + wid * cos) / 2;
  colliders.push({
    minX: x - halfX,
    maxX: x + halfX,
    minY: 0,
    maxY: isTruck ? 2.6 : 2.0,
    minZ: z - halfZ,
    maxZ: z + halfZ,
  });
}

function addQuarantineSign(scene, x, z, rotY, signMat, postMat) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  for (const sx of [-0.95, 0.95]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 2.35, 6),
      postMat
    );
    post.position.set(sx, 1.175, 0);
    group.add(post);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 0.1), signMat);
  board.position.set(0, 1.95, 0);
  board.castShadow = true;
  group.add(board);

  scene.add(group);
}

/**
 * 4 ana cadde ucunu ve ara sokak çıkışlarını Jersey beton barikatlar, uyarı tabelaları ve
 * terk edilmiş enkaz araçlarla doğal şekilde kapatır.
 */
export function buildBoundaries(scene, materials, colliders) {
  const signMat = new THREE.MeshStandardMaterial({
    map: createQuarantineSignTexture(),
    roughness: 0.5,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d21,
    roughness: 0.92,
  });
  const rustRedMat = new THREE.MeshStandardMaterial({
    color: 0x6f3b32,
    roughness: 0.8,
    metalness: 0.2,
  });
  const oliveTruckMat = new THREE.MeshStandardMaterial({
    color: 0x4b543f,
    roughness: 0.82,
    metalness: 0.15,
  });
  const fadedWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xa4a9ad,
    roughness: 0.78,
    metalness: 0.18,
  });
  const slateCarMat = new THREE.MeshStandardMaterial({
    color: 0x3b4856,
    roughness: 0.72,
    metalness: 0.25,
  });

  // Tekrarlayan beton Jersey barikat blokları (InstancedMesh)
  const barriers = [];
  const pushRow = (x0, z0, x1, z1, step = 3.2) => {
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const count = Math.max(1, Math.floor(dist / step));
    const rotY = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i <= count; i++) {
      const t = count === 0 ? 0.5 : i / count;
      barriers.push({
        x: x0 + (x1 - x0) * t,
        z: z0 + (z1 - z0) * t,
        rotY: rotY + ((i % 2 === 0 ? 1 : -1) * 0.04),
      });
    }
  };

  // 1. Güneybatı Atatürk Blv. sınırı (X = -98)
  pushRow(-98, -36, -98, 32);
  colliders.push({ minX: -100, maxX: -97.5, minY: 0, maxY: 2.8, minZ: -100, maxZ: 100 });
  addQuarantineSign(scene, -97.4, 0, Math.PI / 2, signMat, materials.lampMetal);
  addWreckedVehicle(scene, colliders, -95.2, -13.5, 0.22, fadedWhiteMat, materials.darkGlass, wheelMat);
  addWreckedVehicle(scene, colliders, -95.5, -2.6, -0.35, rustRedMat, materials.darkGlass, wheelMat, { tiltZ: -0.05 });
  addWreckedVehicle(scene, colliders, -95.0, 13.0, 0.4, slateCarMat, materials.darkGlass, wheelMat);

  // 2. Kuzeydoğu Atatürk Blv. sınırı (X = +102)
  pushRow(102, -21, 102, 42);
  colliders.push({ minX: 101.5, maxX: 104, minY: 0, maxY: 2.8, minZ: -100, maxZ: 100 });
  addQuarantineSign(scene, 101.4, 0, -Math.PI / 2, signMat, materials.lampMetal);
  addWreckedVehicle(scene, colliders, 99.4, -13.0, -0.28, slateCarMat, materials.darkGlass, wheelMat);
  addWreckedVehicle(scene, colliders, 99.6, 3.6, 0.32, oliveTruckMat, materials.darkGlass, wheelMat, { isTruck: true });
  addWreckedVehicle(scene, colliders, 99.2, 14.0, -0.18, fadedWhiteMat, materials.darkGlass, wheelMat);

  // 3. Kuzeybatı Bediüzzaman Cd. sınırı (Z = -92)
  pushRow(-30, -92, 32, -92);
  colliders.push({ minX: -105, maxX: 105, minY: 0, maxY: 2.8, minZ: -94, maxZ: -91.5 });
  addQuarantineSign(scene, 0, -91.4, 0, signMat, materials.lampMetal);
  addWreckedVehicle(scene, colliders, -5.2, -89.2, 1.35, rustRedMat, materials.darkGlass, wheelMat);
  addWreckedVehicle(scene, colliders, 4.8, -89.4, 1.82, oliveTruckMat, materials.darkGlass, wheelMat, { isTruck: true });

  // 4. Güneydoğu Bediüzzaman Cd. & Park sınırı (Z = +92)
  pushRow(-24, 92, 86, 92);
  colliders.push({ minX: -105, maxX: 105, minY: 0, maxY: 2.8, minZ: 91.5, maxZ: 94 });
  addQuarantineSign(scene, 0, 91.4, Math.PI, signMat, materials.lampMetal);
  addWreckedVehicle(scene, colliders, -5.0, 89.2, 1.72, fadedWhiteMat, materials.darkGlass, wheelMat);
  addWreckedVehicle(scene, colliders, 4.8, 89.4, 1.25, slateCarMat, materials.darkGlass, wheelMat);
  addWreckedVehicle(scene, colliders, 16.0, 89.0, 1.6, rustRedMat, materials.darkGlass, wheelMat);

  // 5. 756. Sk. ve 758. Sk. dış çıkış barikatları
  pushRow(44, -59, 44, -46);
  colliders.push({ minX: 43.2, maxX: 44.8, minY: 0, maxY: 2.8, minZ: -60, maxZ: -45 });
  addWreckedVehicle(scene, colliders, 41.6, -52.5, 0.25, slateCarMat, materials.darkGlass, wheelMat);

  pushRow(46.5, -48, 56.5, -48);
  colliders.push({ minX: 46.0, maxX: 57.0, minY: 0, maxY: 2.8, minZ: -49, maxZ: -47.2 });
  addWreckedVehicle(scene, colliders, 51.5, -45.6, 1.4, fadedWhiteMat, materials.darkGlass, wheelMat);

  // 6. Kavşak içi atmosferik terk edilmiş araçlar (yol kenarlarında, rampalardan uzak)
  addWreckedVehicle(scene, colliders, -34, -14.2, 0.14, rustRedMat, materials.darkGlass, wheelMat, { tiltZ: 0.04 });
  addWreckedVehicle(scene, colliders, 34, 15.0, -0.22, fadedWhiteMat, materials.darkGlass, wheelMat);

  // Tüm Jersey beton barikatları tek InstancedMesh ile çiz
  const barrierGeo = new THREE.BoxGeometry(0.75, 1.1, 2.95);
  const barrierMesh = new THREE.InstancedMesh(
    barrierGeo,
    materials.concrete,
    barriers.length
  );
  barrierMesh.castShadow = true;
  barrierMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  barriers.forEach((b, i) => {
    dummy.position.set(b.x, 0.55, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.updateMatrix();
    barrierMesh.setMatrixAt(i, dummy.matrix);
  });
  barrierMesh.instanceMatrix.needsUpdate = true;
  scene.add(barrierMesh);
}
