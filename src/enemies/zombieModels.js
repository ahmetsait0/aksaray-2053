import * as THREE from 'three';
import { ZOMBIE_TYPES } from '../data/zombies.js';

function createSeededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createClothTexture(baseHex, ripHex, bloodStrength, seed) {
  const rand = createSeededRand(seed);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  // Kir, küf ve yıpranma lekeleri
  for (let i = 0; i < 38; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(18, 18, 16, 0.24)' : 'rgba(90, 86, 74, 0.16)';
    ctx.fillRect(rand() * 110, rand() * 110, 10 + rand() * 24, 8 + rand() * 20);
  }

  // Yırtıklar
  ctx.fillStyle = ripHex;
  for (let i = 0; i < 10; i += 1) {
    ctx.fillRect(rand() * 105, rand() * 112, 12 + rand() * 20, 4 + rand() * 6);
  }

  // Kan lekeleri
  ctx.fillStyle = `rgba(110, 12, 14, ${bloodStrength})`;
  for (let i = 0; i < 12; i += 1) {
    ctx.beginPath();
    ctx.arc(rand() * 120, rand() * 120, 4 + rand() * 11, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkinTexture() {
  const rand = createSeededRand(7319);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#7b876f';
  ctx.fillRect(0, 0, 128, 128);

  // Hastalıklı lekeler ve koyu damar çizgileri
  for (let i = 0; i < 28; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65, 75, 58, 0.35)' : 'rgba(140, 148, 122, 0.2)';
    ctx.fillRect(rand() * 112, rand() * 112, 10 + rand() * 18, 10 + rand() * 16);
  }
  ctx.strokeStyle = 'rgba(54, 34, 42, 0.45)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i += 1) {
    const sx = rand() * 120;
    const sy = rand() * 120;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rand() - 0.5) * 26, sy + (rand() - 0.5) * 26);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(112, 14, 16, 0.42)';
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.arc(rand() * 118, rand() * 118, 4 + rand() * 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCrackedHelmetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#d4a328';
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(34, 30, 22, 0.34)';
  ctx.fillRect(0, 88, 128, 40);
  ctx.fillRect(14, 18, 36, 22);

  // Çatlaklar
  ctx.strokeStyle = '#1b1915';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, 16);
  ctx.lineTo(48, 46);
  ctx.lineTo(40, 74);
  ctx.lineTo(64, 102);
  ctx.moveTo(48, 46);
  ctx.lineTo(74, 52);
  ctx.moveTo(92, 22);
  ctx.lineTo(80, 58);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSecurityVestTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2d343b';
  ctx.fillRect(0, 0, 128, 128);

  // Yırtık fosforlu güvenlik şeritleri
  ctx.fillStyle = '#d6df34';
  ctx.fillRect(0, 28, 128, 16);
  ctx.fillRect(0, 82, 128, 16);

  // Çizik ve kir
  ctx.fillStyle = 'rgba(20, 22, 24, 0.55)';
  ctx.fillRect(18, 24, 22, 24);
  ctx.fillRect(76, 78, 28, 22);
  ctx.fillStyle = 'rgba(98, 12, 14, 0.45)';
  ctx.fillRect(42, 46, 32, 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 60 FPS için tüm zombiler arasında paylaşılan doku, geometri ve malzeme havuzu.
 */
export function createZombieAssetPool() {
  const textures = [
    createSkinTexture(),
    createClothTexture('#4f5d6b', '#2c333b', 0.38, 101),
    createClothTexture('#585441', '#323024', 0.34, 202),
    createClothTexture('#5d3639', '#311a1d', 0.44, 303),
    createClothTexture('#1c1f25', '#0e1013', 0.62, 404),
    createClothTexture('#323a42', '#1d2228', 0.32, 505),
    createCrackedHelmetTexture(),
    createSecurityVestTexture(),
  ];

  const [
    skinTex,
    walkerShirtTex0,
    walkerShirtTex1,
    walkerShirtTex2,
    runnerClothTex,
    armoredShirtTex,
    helmetTex,
    vestTex,
  ] = textures;

  const geometries = {
    thigh: new THREE.BoxGeometry(0.14, 0.36, 0.14),
    calf: new THREE.BoxGeometry(0.12, 0.34, 0.12),
    shoe: new THREE.BoxGeometry(0.13, 0.1, 0.22),
    pelvis: new THREE.BoxGeometry(0.35, 0.12, 0.2),
    torso: new THREE.BoxGeometry(0.38, 0.48, 0.22),
    slimTorso: new THREE.BoxGeometry(0.31, 0.46, 0.18),
    tatterChest: new THREE.BoxGeometry(0.4, 0.18, 0.235),
    slimTatter: new THREE.BoxGeometry(0.33, 0.18, 0.195),
    bloodPatch: new THREE.BoxGeometry(0.16, 0.16, 0.02),
    vest: new THREE.BoxGeometry(0.43, 0.42, 0.27),
    vestStripe: new THREE.BoxGeometry(0.445, 0.06, 0.28),
    shoulderPad: new THREE.BoxGeometry(0.15, 0.13, 0.18),
    upperArm: new THREE.BoxGeometry(0.105, 0.28, 0.105),
    forearm: new THREE.BoxGeometry(0.09, 0.26, 0.09),
    slimUpperArm: new THREE.BoxGeometry(0.084, 0.28, 0.084),
    slimForearm: new THREE.BoxGeometry(0.072, 0.26, 0.072),
    hand: new THREE.BoxGeometry(0.085, 0.09, 0.1),
    neck: new THREE.BoxGeometry(0.11, 0.08, 0.11),
    head: new THREE.BoxGeometry(0.22, 0.24, 0.23),
    jaw: new THREE.BoxGeometry(0.16, 0.07, 0.15),
    eye: new THREE.BoxGeometry(0.038, 0.022, 0.02),
    helmetDome: new THREE.BoxGeometry(0.275, 0.135, 0.285),
    helmetBrim: new THREE.BoxGeometry(0.295, 0.032, 0.325),
  };

  const hitFlashMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xcc1810,
    emissiveIntensity: 0.9,
    roughness: 0.45,
  });

  // Kartal [Q] Taktik Termal Tarama: duvar, sis ve altgeçit arkasından kızıl-turuncu görünürlük
  const thermalMat = new THREE.MeshBasicMaterial({
    color: 0xff4e1c,
    transparent: true,
    opacity: 0.9,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const thermalHeadMat = new THREE.MeshBasicMaterial({
    color: 0xffd95a,
    transparent: true,
    opacity: 0.98,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });

  const sharedMats = {
    boot: new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.85 }),
    blood: new THREE.MeshStandardMaterial({ color: 0x5c0e11, roughness: 0.68 }),
    shoulderMetal: new THREE.MeshStandardMaterial({
      color: 0x454d56,
      roughness: 0.36,
      metalness: 0.78,
    }),
  };

  const walkerShirtVariants = [walkerShirtTex0, walkerShirtTex1, walkerShirtTex2].map(
    (map) =>
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map,
        bumpMap: map,
        bumpScale: 0.008,
        roughness: 0.88,
      })
  );

  const perTypeMats = {};
  for (const [typeId, def] of Object.entries(ZOMBIE_TYPES)) {
    const shirtMap =
      typeId === 'runner'
        ? runnerClothTex
        : typeId === 'armored'
          ? armoredShirtTex
          : walkerShirtTex0;

    perTypeMats[typeId] = {
      shirt: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: shirtMap,
        bumpMap: shirtMap,
        bumpScale: 0.008,
        roughness: 0.88,
      }),
      shirtVariants: typeId === 'walker' ? walkerShirtVariants : null,
      tatter: new THREE.MeshStandardMaterial({
        color: def.tatterColor,
        map: shirtMap,
        roughness: 0.92,
      }),
      pants: new THREE.MeshStandardMaterial({
        color: def.pantsColor,
        map: shirtMap,
        roughness: 0.88,
      }),
      skin: new THREE.MeshStandardMaterial({
        color: typeId === 'runner' ? 0xd2d8c8 : 0xffffff,
        map: skinTex,
        bumpMap: skinTex,
        bumpScale: 0.005,
        roughness: 0.82,
      }),
      eye: new THREE.MeshStandardMaterial({
        color: def.eyeColor,
        emissive: def.eyeColor,
        emissiveIntensity: typeId === 'runner' ? 3.8 : 2.6,
        roughness: 0.18,
        toneMapped: typeId !== 'runner',
      }),
      helmet: def.hasHelmet
        ? new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: helmetTex,
            bumpMap: helmetTex,
            bumpScale: 0.012,
            roughness: 0.48,
            metalness: 0.25,
          })
        : null,
      vest: def.hasVest
        ? new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: vestTex,
            bumpMap: vestTex,
            bumpScale: 0.008,
            roughness: 0.62,
            metalness: 0.25,
          })
        : null,
      stripe: def.hasVest
        ? new THREE.MeshStandardMaterial({
            color: def.stripeColor,
            emissive: 0x4b4208,
            emissiveIntensity: 0.45,
            roughness: 0.45,
          })
        : null,
    };
  }

  function dispose() {
    textures.forEach((t) => t.dispose());
    Object.values(geometries).forEach((g) => g.dispose());
    hitFlashMat.dispose();
    thermalMat.dispose();
    thermalHeadMat.dispose();
    walkerShirtVariants.forEach((m) => m.dispose());
    Object.values(sharedMats).forEach((m) => m.dispose());
    Object.values(perTypeMats).forEach((set) => {
      Object.values(set).forEach((m) => {
        if (m && !Array.isArray(m)) m.dispose();
      });
    });
  }

  return {
    geometries,
    hitFlashMat,
    thermalMat,
    thermalHeadMat,
    sharedMats,
    perTypeMats,
    variantCounter: 0,
    dispose,
  };
}

function addZombiePart(parent, geo, mat, x, y, z, zombieId, hitZone, flashList, shadowList) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.zombieId = zombieId;
  mesh.userData.hitZone = hitZone;
  mesh.userData.baseMaterial = mesh.material;
  parent.add(mesh);
  if (flashList) flashList.push(mesh);
  if (shadowList) shadowList.push(mesh);
  return mesh;
}

/**
 * Paylaşılan asset havuzunu kullanarak eklemli stilize 3D zombi modeli kurar.
 */
export function buildZombieModel(typeDef, zombieId, pool) {
  const g = pool.geometries;
  const m = pool.perTypeMats[typeDef.id];
  const s = pool.sharedMats;

  const isRunner = typeDef.id === 'runner';
  let shirtMat = m.shirt;
  if (m.shirtVariants && m.shirtVariants.length > 0) {
    const idx = (pool.variantCounter || 0) % m.shirtVariants.length;
    pool.variantCounter = (pool.variantCounter || 0) + 1;
    shirtMat = m.shirtVariants[idx] || m.shirt;
  }

  const root = new THREE.Group();
  root.scale.setScalar(typeDef.scale);
  const flashMeshes = [];
  const shadowMeshes = [];

  // Bacak grupları (kalça eklemi y = 0.78)
  function createLeg(xOffset) {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.78, 0);
    addZombiePart(legPivot, g.thigh, m.pants, 0, -0.18, 0, zombieId, 'body', flashMeshes, shadowMeshes);
    addZombiePart(legPivot, g.calf, m.pants, 0, -0.52, 0, zombieId, 'body', flashMeshes, shadowMeshes);
    addZombiePart(legPivot, g.shoe, s.boot, 0, -0.73, 0.04, zombieId, 'body', flashMeshes, shadowMeshes);
    root.add(legPivot);
    return legPivot;
  }

  const leftLegPivot = createLeg(-0.105);
  const rightLegPivot = createLeg(0.105);

  // Kalça ve öne eğik gövde grubu
  addZombiePart(root, g.pelvis, m.pants, 0, 0.84, 0, zombieId, 'body', flashMeshes, shadowMeshes);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.9, 0);
  torsoPivot.rotation.x = typeDef.hunch;
  root.add(torsoPivot);

  addZombiePart(
    torsoPivot,
    isRunner ? g.slimTorso : g.torso,
    shirtMat,
    0,
    0.24,
    0,
    zombieId,
    'body',
    flashMeshes,
    shadowMeshes
  );
  addZombiePart(
    torsoPivot,
    isRunner ? g.slimTatter : g.tatterChest,
    m.tatter,
    0,
    0.14,
    0,
    zombieId,
    'body',
    flashMeshes,
    null
  );
  addZombiePart(
    torsoPivot,
    g.bloodPatch,
    s.blood,
    0.05,
    0.28,
    isRunner ? 0.095 : 0.115,
    zombieId,
    'body',
    flashMeshes,
    null
  );

  if (typeDef.hasVest && m.vest && m.stripe) {
    addZombiePart(torsoPivot, g.vest, m.vest, 0, 0.25, 0, zombieId, 'body', flashMeshes, shadowMeshes);
    addZombiePart(torsoPivot, g.vestStripe, m.stripe, 0, 0.16, 0, zombieId, 'body', flashMeshes, null);
    addZombiePart(torsoPivot, g.vestStripe, m.stripe, 0, 0.34, 0, zombieId, 'body', flashMeshes, null);
    addZombiePart(torsoPivot, g.shoulderPad, s.shoulderMetal, -0.27, 0.45, 0, zombieId, 'body', flashMeshes, shadowMeshes);
    addZombiePart(torsoPivot, g.shoulderPad, s.shoulderMetal, 0.27, 0.45, 0, zombieId, 'body', flashMeshes, shadowMeshes);
  }

  // Öne uzanmış iki kol (omuz eklemi y = 0.44)
  function createArm(xOffset) {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 0.44, 0.02);
    armPivot.rotation.x = -1.28;
    addZombiePart(
      armPivot,
      isRunner ? g.slimUpperArm : g.upperArm,
      shirtMat,
      0,
      -0.14,
      0,
      zombieId,
      'body',
      flashMeshes,
      shadowMeshes
    );
    addZombiePart(
      armPivot,
      isRunner ? g.slimForearm : g.forearm,
      m.skin,
      0,
      -0.39,
      0,
      zombieId,
      'body',
      flashMeshes,
      shadowMeshes
    );
    addZombiePart(armPivot, g.hand, m.skin, 0, -0.54, 0.015, zombieId, 'body', flashMeshes, null);
    torsoPivot.add(armPivot);
    return armPivot;
  }

  const armOffset = isRunner ? 0.21 : 0.255;
  const leftArmPivot = createArm(-armOffset);
  const rightArmPivot = createArm(armOffset);

  // Kafa ve parlayan gözler (head hitZone)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.52, 0.02);
  torsoPivot.add(headPivot);

  addZombiePart(headPivot, g.neck, m.skin, 0, 0.03, 0, zombieId, 'head', flashMeshes, null);
  addZombiePart(headPivot, g.head, m.skin, 0, 0.17, 0, zombieId, 'head', flashMeshes, shadowMeshes);
  addZombiePart(headPivot, g.jaw, m.skin, 0, 0.06, 0.055, zombieId, 'head', flashMeshes, null);

  // Karanlıkta seçilen kızıl/soluk kıyamet gözleri (hitFlash'ta mat değişmez)
  addZombiePart(headPivot, g.eye, m.eye, -0.048, 0.19, 0.115, zombieId, 'head', null, null);
  addZombiePart(headPivot, g.eye, m.eye, 0.048, 0.19, 0.115, zombieId, 'head', null, null);

  if (typeDef.hasHelmet && m.helmet) {
    addZombiePart(headPivot, g.helmetDome, m.helmet, 0, 0.25, 0, zombieId, 'head', flashMeshes, shadowMeshes);
    addZombiePart(headPivot, g.helmetBrim, s.shoulderMetal, 0, 0.2, 0.01, zombieId, 'head', flashMeshes, null);
  }

  return {
    root,
    torsoPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    flashMeshes,
    shadowMeshes,
  };
}
