import * as THREE from 'three';

function createSignTexture(bgColor, line1, line2, maxAnisotropy = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 224);

  // Yıpranma ve pas lekeleri
  ctx.fillStyle = 'rgba(28, 22, 16, 0.28)';
  ctx.fillRect(0, 184, 512, 40);
  ctx.fillRect(14, 14, 72, 34);
  ctx.fillRect(410, 120, 84, 56);

  ctx.strokeStyle = '#eceff1';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 200);

  ctx.fillStyle = '#f4f6f8';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 256, 86);

  if (line2) {
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#dce3e8';
    ctx.fillText(line2, 256, 148);
  }

  // Kurşun delikleri
  for (const [bx, by, r] of [
    [96, 56, 7],
    [118, 68, 5],
    [392, 144, 8],
    [418, 48, 6],
  ]) {
    ctx.fillStyle = '#181a1c';
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9aa1a8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, r + 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createAmbulanceStripeTexture(maxAnisotropy = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#dcdad2';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#c92a2a';
  ctx.fillRect(0, 62, 256, 22);
  ctx.fillStyle = '#b71c1c';
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ACIL 112', 128, 40);

  // Kir / pas lekeleri
  ctx.fillStyle = 'rgba(42, 34, 24, 0.28)';
  ctx.fillRect(0, 96, 256, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createJerseyBarrierTexture(maxAnisotropy = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#8b8e8f';
  ctx.fillRect(0, 0, 256, 128);

  // Kırmızı-beyaz üst uyarı şeridi
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#b9322c' : '#d8dad7';
    ctx.fillRect(i * 64, 0, 64, 34);
  }
  ctx.fillStyle = 'rgba(20, 20, 18, 0.35)';
  ctx.fillRect(0, 92, 256, 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function buildVehicle(scene, colliders, shared, opts) {
  const {
    x,
    y,
    z,
    ry = 0,
    rz = 0,
    type = 'sedan',
    bodyMat,
    ajarDoor = false,
    dimHeadlights = false,
  } = opts;

  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.set(0, ry, rz);

  const isVan = type === 'van' || type === 'ambulance';
  const isSuv = type === 'suv';
  const width = isVan ? 2.1 : isSuv ? 2.05 : 1.88;
  const length = isVan ? 4.85 : isSuv ? 4.45 : 4.35;
  const lowerH = isVan ? 1.05 : isSuv ? 0.88 : 0.72;

  // Alt şasi & gövde
  const lowerBody = new THREE.Mesh(
    new THREE.BoxGeometry(width, lowerH, length),
    bodyMat
  );
  lowerBody.position.y = 0.34 + lowerH / 2;
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  group.add(lowerBody);

  // Kabin / Üst gövde
  const cabinLen = isVan ? length - 1.05 : isSuv ? 2.45 : 2.15;
  const cabinH = isVan ? 0.88 : isSuv ? 0.72 : 0.62;
  const cabinZ = isVan ? -0.35 : -0.18;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.14, cabinH, cabinLen),
    bodyMat
  );
  cabin.position.set(0, 0.34 + lowerH + cabinH / 2 - 0.04, cabinZ);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  group.add(cabin);

  // Ön & arka camlar
  const glassFront = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.24, cabinH - 0.12, 0.06),
    shared.glassMat
  );
  glassFront.position.set(0, cabin.position.y, cabinZ + cabinLen / 2 + 0.01);
  glassFront.rotation.x = isVan ? -0.15 : -0.28;
  group.add(glassFront);

  const glassSide = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.06, cabinH - 0.16, cabinLen - 0.24),
    shared.glassMat
  );
  glassSide.position.copy(cabin.position);
  group.add(glassSide);

  // Ön & arka tamponlar
  const bumperGeo = new THREE.BoxGeometry(width + 0.06, 0.2, 0.18);
  const frontBumper = new THREE.Mesh(bumperGeo, shared.bumperMat);
  frontBumper.position.set(0, 0.42, length / 2 + 0.05);
  const rearBumper = new THREE.Mesh(bumperGeo, shared.bumperMat);
  rearBumper.position.set(0, 0.42, -length / 2 - 0.05);
  group.add(frontBumper, rearBumper);

  // 4 Tekerlek + Jant
  const wheelZ = length * 0.32;
  const wheelX = width * 0.48;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tire = new THREE.Mesh(shared.wheelGeo, shared.tireMat);
      tire.position.set(sx * wheelX, 0.36, sz * wheelZ);
      tire.castShadow = true;
      group.add(tire);
    }
  }

  // Farlar
  const hlMat = dimHeadlights ? shared.dimHeadlightMat : shared.deadLampMat;
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(shared.headlightGeo, hlMat);
    hl.position.set(sx * (width * 0.34), 0.72, length / 2 + 0.02);
    group.add(hl);
  }

  // Aralıklı kapı detayı
  if (ajarDoor) {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.68, 1.02),
      bodyMat
    );
    door.position.set(-width / 2 - 0.22, 0.78, 0.25);
    door.rotation.y = -0.45;
    door.castShadow = true;
    group.add(door);
  }

  // Askeri 4x4 tavan çıtası & yedek lastik
  if (isSuv) {
    const spare = new THREE.Mesh(shared.wheelGeo, shared.tireMat);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, 0.92, -length / 2 - 0.12);
    group.add(spare);
  }

  // Ambulans tepe lambaları
  let sirenRefs = null;
  if (type === 'ambulance') {
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x2684ff,
      emissive: 0x1e6cff,
      emissiveIntensity: 0.4,
      roughness: 0.25,
    });
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xff2b22,
      emissive: 0xff2218,
      emissiveIntensity: 0.4,
      roughness: 0.25,
    });
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.26), shared.bumperMat);
    barBase.position.set(0, 2.27, 0.75);
    const bluePod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.22), blueMat);
    bluePod.position.set(-0.32, 2.34, 0.75);
    const redPod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.22), redMat);
    redPod.position.set(0.32, 2.34, 0.75);
    const sirenLight = new THREE.PointLight(0x4a9eff, 4.5, 13, 1.7);
    sirenLight.position.set(0, 2.65, 0.75);
    group.add(barBase, bluePod, redPod, sirenLight);
    sirenRefs = { blueMat, redMat, sirenLight };
  }

  if (dimHeadlights) {
    const beamLight = new THREE.PointLight(0xffe1a6, 6.5, 16, 1.7);
    beamLight.position.set(0, 0.85, length / 2 + 1.3);
    group.add(beamLight);
  }

  scene.add(group);

  // Döndürülmüş araç için sıkı dünya AABB çarpışma kutusu
  const hw = width / 2;
  const hd = length / 2;
  const c = Math.abs(Math.cos(ry));
  const s = Math.abs(Math.sin(ry));
  const boxHalfX = c * hw + s * hd;
  const boxHalfZ = s * hw + c * hd;
  colliders.push({
    minX: x - boxHalfX,
    maxX: x + boxHalfX,
    minY: y,
    maxY: y + 0.34 + lowerH + cabinH,
    minZ: z - boxHalfZ,
    maxZ: z + boxHalfZ,
  });

  return { group, sirenRefs };
}

function buildFireBarrels(scene, colliders, barrelPositions) {
  const barrelMat = new THREE.MeshStandardMaterial({
    color: 0x4b3428,
    roughness: 0.9,
    metalness: 0.45,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff6218,
    emissive: 0xff4508,
    emissiveIntensity: 3.0,
    roughness: 0.4,
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xff9a2e,
    transparent: true,
    opacity: 0.85,
  });

  const barrelGeo = new THREE.CylinderGeometry(0.36, 0.38, 0.92, 12);
  const emberGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 10);
  const flameGeo = new THREE.ConeGeometry(0.24, 0.56, 7);

  const barrels = [];
  const smokePositions = new Float32Array(barrelPositions.length * 8 * 3);
  const smokeSeeds = [];

  barrelPositions.forEach(([bx, by, bz], bIdx) => {
    const drum = new THREE.Mesh(barrelGeo, barrelMat);
    drum.position.set(bx, by + 0.46, bz);
    drum.castShadow = true;
    drum.receiveShadow = true;

    const ember = new THREE.Mesh(emberGeo, emberMat);
    ember.position.set(bx, by + 0.88, bz);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(bx, by + 1.14, bz);

    const light = new THREE.PointLight(0xff7728, 8.5, 11.5, 1.8);
    light.position.set(bx, by + 1.38, bz);

    scene.add(drum, ember, flame, light);

    colliders.push({
      minX: bx - 0.42,
      maxX: bx + 0.42,
      minY: by,
      maxY: by + 0.98,
      minZ: bz - 0.42,
      maxZ: bz + 0.42,
    });

    barrels.push({ flame, light, baseY: by + 1.14, phase: bIdx * 1.7 });

    for (let k = 0; k < 8; k++) {
      const idx = bIdx * 8 + k;
      smokeSeeds.push({ bx, by: by + 1.15, bz, phase: k / 8 + bIdx * 0.23 });
      smokePositions[idx * 3] = bx;
      smokePositions[idx * 3 + 1] = by + 1.2;
      smokePositions[idx * 3 + 2] = bz;
    }
  });

  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
  const smokeMat = new THREE.PointsMaterial({
    color: 0x3b3835,
    size: 0.42,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const smokePoints = new THREE.Points(smokeGeo, smokeMat);
  scene.add(smokePoints);

  return { barrels, smokeGeo, smokeSeeds };
}

function buildBarricadesAndCones(scene, colliders, maxAnisotropy) {
  const barrierMat = new THREE.MeshStandardMaterial({
    map: createJerseyBarrierTexture(maxAnisotropy),
    roughness: 0.88,
    metalness: 0.04,
  });
  const barrierGeo = new THREE.BoxGeometry(2.15, 0.88, 0.56);

  // Yol kenarlarında ve giriş ağızlarının yanında stratejik beton bariyerler
  const barrierDefs = [
    { x: -20.5, y: 0, z: -15.8, ry: 0.14 },
    { x: 20.5, y: 0, z: -17.5, ry: -0.15 },
    { x: 20.5, y: 0, z: 16.8, ry: 0.18 },
    { x: -32.0, y: 0, z: 17.8, ry: -0.12 },
    { x: 10.5, y: 0, z: -26.5, ry: 1.45 },
    { x: -10.5, y: 0, z: -26.5, ry: -1.42 },
    { x: 11.2, y: 0, z: 31.0, ry: 1.52 },
    { x: -9.8, y: 0, z: 31.0, ry: -1.48 },
  ];

  const barriers = new THREE.InstancedMesh(barrierGeo, barrierMat, barrierDefs.length);
  barriers.castShadow = true;
  barriers.receiveShadow = true;
  const dummy = new THREE.Object3D();

  barrierDefs.forEach((b, i) => {
    dummy.position.set(b.x, b.y + 0.44, b.z);
    dummy.rotation.set(0, b.ry, 0);
    dummy.updateMatrix();
    barriers.setMatrixAt(i, dummy.matrix);

    const c = Math.abs(Math.cos(b.ry));
    const s = Math.abs(Math.sin(b.ry));
    const hx = c * 1.07 + s * 0.28;
    const hz = s * 1.07 + c * 0.28;
    colliders.push({
      minX: b.x - hx,
      maxX: b.x + hx,
      minY: b.y,
      maxY: b.y + 0.9,
      minZ: b.z - hz,
      maxZ: b.z + hz,
    });
  });
  barriers.instanceMatrix.needsUpdate = true;
  scene.add(barriers);

  // Devrilmiş / eğik turuncu trafik dubaları (InstancedMesh)
  const coneGeo = new THREE.ConeGeometry(0.2, 0.64, 8);
  const coneMat = new THREE.MeshStandardMaterial({
    color: 0xd9581e,
    roughness: 0.68,
  });
  const coneDefs = [
    { x: -14.8, y: 0, z: -11.8, rx: 1.38, rz: 0.4 },
    { x: 14.8, y: 0, z: -11.9, rx: 0, rz: 0.12 },
    { x: 14.9, y: 0, z: 12.2, rx: -1.42, rz: 0.5 },
    { x: -14.6, y: 0, z: 12.1, rx: 0, rz: -0.08 },
    { x: 26.8, y: 0, z: 11.4, rx: 1.44, rz: -0.6 },
    { x: -26.8, y: 0, z: -11.4, rx: 0, rz: 0.05 },
    { x: 10.2, y: -5.5, z: 6.1, rx: 1.4, rz: 0.8 },
    { x: -11.5, y: -5.5, z: -6.1, rx: 1.36, rz: -0.5 },
  ];

  const cones = new THREE.InstancedMesh(coneGeo, coneMat, coneDefs.length);
  cones.castShadow = true;
  coneDefs.forEach((c, i) => {
    const fallen = Math.abs(c.rx) > 0.5;
    dummy.position.set(c.x, c.y + (fallen ? 0.18 : 0.32), c.z);
    dummy.rotation.set(c.rx, i * 0.9, c.rz);
    dummy.updateMatrix();
    cones.setMatrixAt(i, dummy.matrix);
  });
  cones.instanceMatrix.needsUpdate = true;
  scene.add(cones);
}

function buildRoadSigns(scene, colliders, poleMat, maxAnisotropy) {
  const signDefs = [
    {
      x: -26.5,
      z: 16.8,
      ry: Math.PI / 2,
      tiltZ: 0.08,
      bg: '#1c5c3a',
      l1: 'KONYA / ADANA →',
      l2: 'D-300 KARAYOLU',
    },
    {
      x: 26.5,
      z: -17.2,
      ry: -Math.PI / 2,
      tiltZ: -0.09,
      bg: '#1c5c3a',
      l1: 'NEVSEHIR / IHLARA VADISI ↑',
      l2: 'KAPADOKYA HATTI',
    },
    {
      x: -11.5,
      z: -31.5,
      ry: 0,
      tiltZ: 0.07,
      bg: '#1b4b7a',
      l1: '← ANKARA / SEREFLIKOCHISAR',
      l2: 'E-90 BAGLANTI YOLU',
    },
    {
      x: 11.5,
      z: 34.0,
      ry: Math.PI,
      tiltZ: -0.06,
      bg: '#6d2521',
      l1: 'AKSARAY MERKEZ — KARANTINA',
      l2: 'ASKERI KONTROL BOLGESI',
    },
  ];

  const poleGeo = new THREE.CylinderGeometry(0.055, 0.065, 3.6, 8);
  const boardGeo = new THREE.BoxGeometry(2.7, 1.15, 0.06);

  for (const s of signDefs) {
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);
    g.rotation.set(0, s.ry, s.tiltZ);

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 1.8;
    pole.castShadow = true;

    const signMat = new THREE.MeshStandardMaterial({
      map: createSignTexture(s.bg, s.l1, s.l2, maxAnisotropy),
      roughness: 0.6,
      metalness: 0.25,
    });
    const board = new THREE.Mesh(boardGeo, signMat);
    board.position.set(0, 3.1, 0.05);
    board.castShadow = true;

    g.add(pole, board);
    scene.add(g);

    colliders.push({
      minX: s.x - 0.16,
      maxX: s.x + 0.16,
      minY: 0,
      maxY: 3.6,
      minZ: s.z - 0.16,
      maxZ: s.z + 0.16,
    });
  }
}

/**
 * Aksaray kavşağı ve altgeçit kenarlarına terk edilmiş araçları, yanan varilleri,
 * Jersey bariyerlerini ve kurşun delikli karayolu tabelalarını ekler.
 */
export function buildEnvironmentProps(scene, materials, colliders, maxAnisotropy = 8) {
  const shared = {
    wheelGeo: new THREE.CylinderGeometry(0.35, 0.35, 0.24, 12),
    headlightGeo: new THREE.BoxGeometry(0.28, 0.14, 0.06),
    tireMat: new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.92 }),
    bumperMat: materials.lampMetal,
    glassMat: new THREE.MeshStandardMaterial({
      color: 0x1e2830,
      roughness: 0.25,
      metalness: 0.5,
      transparent: true,
      opacity: 0.82,
    }),
    deadLampMat: new THREE.MeshStandardMaterial({ color: 0x5c605e, roughness: 0.5 }),
    dimHeadlightMat: new THREE.MeshStandardMaterial({
      color: 0xfff0c8,
      emissive: 0xffd27a,
      emissiveIntensity: 2.2,
      roughness: 0.25,
    }),
  };
  shared.wheelGeo.rotateZ(Math.PI / 2);

  const sedanRustMat = new THREE.MeshStandardMaterial({ color: 0x6b4b3e, roughness: 0.84, metalness: 0.28 });
  const sedanDustBlueMat = new THREE.MeshStandardMaterial({ color: 0x455868, roughness: 0.78, metalness: 0.32 });
  const sedanSilverMat = new THREE.MeshStandardMaterial({ color: 0x7a7e82, roughness: 0.65, metalness: 0.45 });
  const vanWhiteMat = new THREE.MeshStandardMaterial({ color: 0xc8c7bf, roughness: 0.76, metalness: 0.18 });
  const militarySuvMat = new THREE.MeshStandardMaterial({ color: 0x414b37, roughness: 0.8, metalness: 0.22 });
  const ambulanceMat = new THREE.MeshStandardMaterial({
    map: createAmbulanceStripeTexture(maxAnisotropy),
    roughness: 0.68,
    metalness: 0.2,
  });

  // 1. 7 Adet Terk Edilmiş Araç (Zombi waypoint şeritlerinden uzak kenar ceplerde)
  const vehicles = [
    // Paslı sedan (Bediüzzaman Cd. doğu kenarı, hafif yatık + aralık kapı)
    buildVehicle(scene, colliders, shared, {
      x: -7.2, y: 0, z: -29.0, ry: 0.34, rz: 0.05,
      type: 'sedan', bodyMat: sedanRustMat, ajarDoor: true,
    }),
    // Tozlu mavi sedan (Güney cadde kenarı)
    buildVehicle(scene, colliders, shared, {
      x: 10.8, y: 0, z: 26.5, ry: -2.65,
      type: 'sedan', bodyMat: sedanDustBlueMat,
    }),
    // Beyaz ticari panelvan (Kuzeydoğu üst yan yol kenarı)
    buildVehicle(scene, colliders, shared, {
      x: 31.5, y: 0, z: -18.8, ry: -1.35,
      type: 'van', bodyMat: vanWhiteMat,
    }),
    // Askeri yeşil zırhlı arazi aracı (Kuzeybatı kaldırım kenarı)
    buildVehicle(scene, colliders, shared, {
      x: -29.5, y: 0, z: -18.5, ry: 0.72,
      type: 'suv', bodyMat: militarySuvMat,
    }),
    // Terk edilmiş Acil 112 Ambulansı (Güneydoğu kavşak yanı, yanıp sönen kırık tepe lambası)
    buildVehicle(scene, colliders, shared, {
      x: 20.5, y: 0, z: 21.0, ry: -0.62,
      type: 'ambulance', bodyMat: ambulanceMat,
    }),
    // Gri sivil sedan #3 (Batı rampa yan yolu güney kenarı)
    buildVehicle(scene, colliders, shared, {
      x: -41.0, y: 0, z: 19.2, ry: 1.72,
      type: 'sedan', bodyMat: sedanSilverMat,
    }),
    // Altgeçit tünel güney şeridi kenarında terk edilmiş araç (sis içi far silueti)
    buildVehicle(scene, colliders, shared, {
      x: 13.5, y: -5.5, z: 6.45, ry: -1.52,
      type: 'sedan', bodyMat: sedanDustBlueMat, dimHeadlights: true,
    }),
  ];

  const ambulanceSiren = vehicles.find((v) => v.sirenRefs)?.sirenRefs || null;

  // 2. 4 Adet Yanan Paslı Ateş Varili
  const fireState = buildFireBarrels(scene, colliders, [
    [-7.8, 0.22, 6.0],
    [-8.2, 0, -21.5],
    [15.2, 0, 19.8],
    [-14.5, -5.5, 6.9],
  ]);

  // 3. Jersey Bariyerler & Trafik Dubaları
  buildBarricadesAndCones(scene, colliders, maxAnisotropy);

  // 4. Kurşun Delikli Aksaray Yön Tabelaları
  buildRoadSigns(scene, colliders, materials.lampMetal, maxAnisotropy);

  let animTime = 0;

  function update(dt) {
    animTime += dt;

    // 112 Ambulans kırık mavi-kırmızı tepe lambası
    if (ambulanceSiren) {
      const cycle = (animTime * 2.2) % 2;
      const blueOn = cycle < 0.75;
      const redOn = cycle >= 1.0 && cycle < 1.65;
      ambulanceSiren.blueMat.emissiveIntensity = blueOn ? 3.8 : 0.2;
      ambulanceSiren.redMat.emissiveIntensity = redOn ? 3.5 : 0.2;
      ambulanceSiren.sirenLight.color.setHex(blueOn ? 0x3a8fff : redOn ? 0xff3b2f : 0x223355);
      ambulanceSiren.sirenLight.intensity = blueOn || redOn ? 5.2 : 0.5;
    }

    // Yanan varil alevleri + turuncu ışık titremesi
    for (const b of fireState.barrels) {
      const f = 0.85 + 0.25 * Math.sin(animTime * 11 + b.phase) + 0.1 * Math.cos(animTime * 19 + b.phase);
      b.flame.scale.set(0.9 + (f - 0.85) * 0.4, f, 0.9 + (f - 0.85) * 0.4);
      b.flame.position.y = b.baseY + (f - 1) * 0.14;
      b.light.intensity = 7.2 + Math.sin(animTime * 14 + b.phase) * 2.4;
    }

    // Yükselen hafif duman parçacıkları
    const posAttr = fireState.smokeGeo.attributes.position;
    for (let i = 0; i < fireState.smokeSeeds.length; i++) {
      const s = fireState.smokeSeeds[i];
      const life = (animTime * 0.42 + s.phase) % 1;
      posAttr.array[i * 3] = s.bx + Math.sin(animTime * 1.8 + i) * (0.14 + life * 0.35);
      posAttr.array[i * 3 + 1] = s.by + life * 2.6;
      posAttr.array[i * 3 + 2] = s.bz + Math.cos(animTime * 1.4 + i) * (0.12 + life * 0.3);
    }
    posAttr.needsUpdate = true;
  }

  return { update };
}
