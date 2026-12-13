import * as THREE from 'three';
import { KARAKOL_CONFIG } from './karakol.js';
import { createTurkishFlagTexture } from './landmarks/textures.js';

function createStencilDecalTexture(title, subtitle, maxAnisotropy = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3b4337';
  ctx.fillRect(0, 0, 512, 160);

  // Yıpranmış boya lekeleri
  ctx.fillStyle = 'rgba(20, 24, 19, 0.35)';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 144, 512, 16);
  ctx.fillStyle = 'rgba(180, 165, 120, 0.14)';
  ctx.fillRect(18, 22, 110, 44);
  ctx.fillRect(360, 88, 124, 48);

  // Sarı-siyah kenar çerçevesi
  ctx.strokeStyle = '#d4aa3a';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = '#ead896';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 62);

  ctx.fillStyle = '#c9b46c';
  ctx.font = 'bold 21px monospace';
  ctx.fillText(subtitle, 256, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createTacticalMapTexture(maxAnisotropy = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0d2219';
  ctx.fillRect(0, 0, 256, 256);

  // Taktik ızgara
  ctx.strokeStyle = 'rgba(64, 210, 130, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 32; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  // Atatürk Bulvarı + Bediüzzaman Caddesi hatları
  ctx.fillStyle = 'rgba(78, 230, 148, 0.28)';
  ctx.fillRect(0, 108, 256, 40);
  ctx.fillRect(108, 0, 40, 256);

  // Merkez Karakol halkası
  ctx.strokeStyle = '#48ff9b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 34, 0, Math.PI * 2);
  ctx.stroke();

  // Tehdit yönü okları / noktaları
  ctx.fillStyle = '#ff4b3e';
  for (const [tx, ty] of [
    [24, 128],
    [232, 128],
    [128, 24],
    [128, 232],
    [52, 52],
  ]) {
    ctx.beginPath();
    ctx.arc(tx, ty, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#9dffcb';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('AKSARAY KAVSAK 2053', 128, 22);
  ctx.fillText('SON KARAKOL', 128, 240);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function buildBarbedWire(scene, roofY, wireMat) {
  const ringGeo = new THREE.TorusGeometry(0.22, 0.017, 5, 12);
  const transforms = [];

  // HESCO bloklarının üstünde dikenli tel spiralleri
  const hescoRuns = [
    [-6.3, -4.1, -6.3, -2.8],
    [-4.5, -6.3, -3.2, -6.3],
    [3.4, -6.3, 4.7, -6.3],
    [6.3, -4.1, 6.3, -2.8],
    [6.3, 2.8, 6.3, 4.1],
    [3.2, 6.3, 4.5, 6.3],
    [-6.3, 2.8, -6.3, 4.1],
    [-4.5, 6.3, -3.2, 6.3],
  ];

  for (const [x0, z0, x1, z1] of hescoRuns) {
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      transforms.push({
        x: x0 + (x1 - x0) * t,
        y: 1.62,
        z: z0 + (z1 - z0) * t,
        ry: Math.abs(x1 - x0) > Math.abs(z1 - z0) ? Math.PI / 2 : 0,
        rx: (i % 2 === 0 ? 1 : -1) * 0.25,
      });
    }
  }

  // Çatı siperlerinin dış üst köşelerinde hafif tel koruma
  for (const sx of [-1, 1]) {
    for (let k = -3.4; k <= 3.4; k += 0.68) {
      transforms.push({ x: k, y: roofY + 1.02, z: sx * 5.05, ry: Math.PI / 2, rx: 0.2 });
      transforms.push({ x: sx * 5.05, y: roofY + 1.02, z: k, ry: 0, rx: -0.2 });
    }
  }

  const mesh = new THREE.InstancedMesh(ringGeo, wireMat, transforms.length);
  const dummy = new THREE.Object3D();
  transforms.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(p.rx, p.ry, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(idx, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
}

function buildWallGunRack(scene, matDark, matWood, x, y, z, rotY) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.72, 0.06), matDark);
  group.add(board);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.1), matDark);
  rail.position.set(0, -0.18, 0.05);
  group.add(rail);

  for (const gx of [-0.36, 0, 0.36]) {
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.05), matDark);
    barrel.position.set(gx, 0.06, 0.06);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.07), matWood);
    stock.position.set(gx, -0.15, 0.06);
    group.add(barrel, stock);
  }

  scene.add(group);
}

/**
 * Merkez Uzman Çavuş Karakoluna askeri mevzi detayları, çatı projektörleri,
 * vertex animasyonlu büyük Türk bayrağı, taktik harita ve silah askılıkları ekler.
 */
export function buildOutpostDetails(scene, materials, maxAnisotropy = 8) {
  const { floorY, roofY } = KARAKOL_CONFIG;

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x2b3136,
    roughness: 0.55,
    metalness: 0.65,
  });
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x62696f,
    roughness: 0.6,
    metalness: 0.75,
  });
  const woodStockMat = new THREE.MeshStandardMaterial({
    color: 0x5c422c,
    roughness: 0.85,
  });

  // 1. Dış Cephe Askeri Şablon Yazıları (Kapı üstü lento & sağlam duvar panelleri)
  const mainSignMat = new THREE.MeshStandardMaterial({
    map: createStencilDecalTexture('68 AKSARAY — SON KARAKOL', '1. MUKAVEMET BOLGESI', maxAnisotropy),
    roughness: 0.78,
    metalness: 0.08,
  });
  const subSignMat = new THREE.MeshStandardMaterial({
    map: createStencilDecalTexture('UZM. CVS. SAVUNMA HATTI', 'DISIPLIN • CESARET • VATAN', maxAnisotropy),
    roughness: 0.78,
    metalness: 0.08,
  });

  const signGeo = new THREE.BoxGeometry(2.35, 0.64, 0.06);
  const plaqueDefs = [
    { pos: [-5.43, 3.12, 0], ry: -Math.PI / 2, mat: mainSignMat },
    { pos: [0.6, 3.12, -5.43], ry: Math.PI, mat: subSignMat },
    { pos: [0, 3.12, 5.43], ry: 0, mat: mainSignMat },
    { pos: [5.43, 3.12, 0], ry: Math.PI / 2, mat: subSignMat },
  ];
  for (const p of plaqueDefs) {
    const plaque = new THREE.Mesh(signGeo, p.mat);
    plaque.position.set(...p.pos);
    plaque.rotation.y = p.ry;
    plaque.castShadow = true;
    scene.add(plaque);
  }

  // 2. Dikenli Tel (HESCO üstleri + Çatı köşeleri)
  buildBarbedWire(scene, roofY, wireMat);

  // 3. Çatı Köşe Projektörleri (4 adet) + Kontrollü Aydınlatma (2 PointLight)
  const beamLensMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: 0xffdf99,
    emissiveIntensity: 3.1,
    roughness: 0.2,
  });
  const beamConeMat = new THREE.MeshBasicMaterial({
    color: 0xffefc2,
    transparent: true,
    opacity: 0.065,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const coneGeo = new THREE.ConeGeometry(2.7, 9.5, 14, 1, true);
  coneGeo.translate(0, -4.75, 0);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mount = new THREE.Group();
      mount.position.set(sx * 4.95, roofY + 1.24, sz * 4.95);
      mount.rotation.y = Math.atan2(sx, sz);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.36, 8), gunmetalMat);
      post.position.y = 0.14;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.3), gunmetalMat);
      head.position.set(0, 0.34, 0.04);
      head.rotation.x = 0.42;

      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), beamLensMat);
      lens.position.set(0, 0, 0.155);
      head.add(lens);

      const cone = new THREE.Mesh(coneGeo, beamConeMat);
      cone.position.set(0, 0, 0.16);
      cone.rotation.x = -Math.PI / 2;
      head.add(cone);

      mount.add(post, head);
      scene.add(mount);
    }
  }

  // 4 köşeyi dengeli aydınlatan 2 adet gölgesiz projektör PointLight (bütçe dostu)
  const nwFloodLight = new THREE.PointLight(0xffdfb0, 22, 30, 1.55);
  nwFloodLight.position.set(-7.5, roofY + 2.1, -7.5);
  const seFloodLight = new THREE.PointLight(0xffdfb0, 22, 30, 1.55);
  seFloodLight.position.set(7.5, roofY + 2.1, 7.5);
  scene.add(nwFloodLight, seFloodLight);

  // 4. Çatı Telsiz Direği + Yanıp Sönen Kırmızı Uyarı Feneri
  const antennaGroup = new THREE.Group();
  antennaGroup.position.set(4.78, roofY, 4.78);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.075, 5.4, 8), gunmetalMat);
  mast.position.y = 2.7;
  mast.castShadow = true;
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.05), wireMat);
  cross1.position.y = 4.2;
  const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.9), wireMat);
  cross2.position.y = 4.7;
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2218,
    emissive: 0xff1e16,
    emissiveIntensity: 3.0,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), beaconMat);
  beacon.position.y = 5.44;
  antennaGroup.add(mast, cross1, cross2, beacon);
  scene.add(antennaGroup);

  // 5. Vertex Animasyonlu Büyük Türk Bayrağı (Direk: -4.35, roofY + 3.1, -4.35)
  const flagGeo = new THREE.PlaneGeometry(3.2, 2.08, 18, 10);
  flagGeo.translate(1.6, 0, 0); // Sol kenar direğe sabitlenir
  const flagMat = new THREE.MeshStandardMaterial({
    map: createTurkishFlagTexture(),
    side: THREE.DoubleSide,
    roughness: 0.62,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(-4.33, roofY + 5.1, -4.35);
  flagMesh.castShadow = true;
  scene.add(flagMesh);

  const flagPosAttr = flagGeo.attributes.position;
  const basePositions = new Float32Array(flagPosAttr.array);

  // 6. Karakol Zemin Kat İç Mekanı: Taktik Harita, Askeri Telsiz & Silah Askılıkları
  const mapBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.05, 0.72),
    gunmetalMat
  );
  mapBoard.position.set(-3.12, floorY + 0.9, 3.1);
  mapBoard.rotation.y = -0.14;
  scene.add(mapBoard);

  const mapScreenMat = new THREE.MeshStandardMaterial({
    map: createTacticalMapTexture(maxAnisotropy),
    emissive: 0x1e7a4a,
    emissiveMap: createTacticalMapTexture(maxAnisotropy),
    emissiveIntensity: 0.9,
    roughness: 0.35,
  });
  const mapScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.66), mapScreenMat);
  mapScreen.rotation.x = -Math.PI / 2;
  mapScreen.position.y = 0.028;
  mapBoard.add(mapScreen);

  // Askeri Telsiz Ünitesi (Komuta masası batı ucu, İlk Yardım Çantasının solunda)
  const radioGroup = new THREE.Group();
  radioGroup.position.set(-4.28, floorY + 0.88, 3.04);
  radioGroup.rotation.y = 0.36;
  const radioBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.24), gunmetalMat);
  radioBody.position.y = 0.11;
  const radioWhip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.56, 6), wireMat);
  radioWhip.position.set(-0.11, 0.48, -0.06);
  const radioLedMat = new THREE.MeshStandardMaterial({
    color: 0x3cff7a,
    emissive: 0x26e064,
    emissiveIntensity: 2.6,
  });
  const radioLed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), radioLedMat);
  radioLed.position.set(0.1, 0.16, -0.125);
  radioGroup.add(radioBody, radioWhip, radioLed);
  scene.add(radioGroup);

  // İç duvar silah askılıkları
  buildWallGunRack(scene, gunmetalMat, woodStockMat, 1.35, floorY + 1.65, 4.95, Math.PI);
  buildWallGunRack(scene, gunmetalMat, woodStockMat, -4.95, floorY + 1.65, -3.1, Math.PI / 2);

  let animTime = 0;

  function update(dt) {
    animTime += dt;

    // Rüzgârda Türk Bayrağı dalgalanması
    for (let i = 0; i < flagPosAttr.count; i++) {
      const ix = i * 3;
      const bx = basePositions[ix];
      const by = basePositions[ix + 1];
      const ratio = Math.min(1, Math.max(0, bx / 3.2));
      const wave =
        Math.sin(bx * 2.4 - animTime * 5.2) * 0.18 +
        Math.cos(by * 3.1 - animTime * 3.7) * 0.05;
      flagPosAttr.array[ix + 2] = wave * ratio;
      flagPosAttr.array[ix + 1] = by - ratio * 0.08 + Math.sin(animTime * 2.4 + bx) * 0.025 * ratio;
    }
    flagPosAttr.needsUpdate = true;
    flagGeo.computeVertexNormals();

    // Telsiz kulesi kırmızı tepe feneri
    const beaconOn = Math.sin(animTime * 3.2) > 0.15;
    beaconMat.emissiveIntensity = beaconOn ? 3.4 : 0.25;

    // Masa telsizi yeşil veri LED'i
    const ledFlicker = Math.sin(animTime * 9.5) > 0 ? 2.8 : 0.9;
    radioLedMat.emissiveIntensity = ledFlicker;
  }

  return { update };
}
