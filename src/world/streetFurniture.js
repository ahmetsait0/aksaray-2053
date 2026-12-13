import * as THREE from 'three';

function createStarCrownGeometry() {
  const shape = new THREE.Shape();
  const outerR = 0.44;
  const innerR = 0.18;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const hole = new THREE.Path();
  const holeOuter = 0.28;
  const holeInner = 0.11;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? holeOuter : holeInner;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  shape.holes.push(hole);

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: false,
  });
}

function createFivePointStarGeometry(outerR = 0.18, innerR = 0.075, depth = 0.06) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
}

/**
 * 1. Kavşak çevresindeki Aksaray imzalı yıldız uçlu kavisli gümüş aydınlatma direkleri.
 * Bazı dış direkler 2053 hasarı olarak hafif eğilmiş ve lambaları hafifçe titreşir.
 */
function buildStarStreetLamps(
  scene,
  materials,
  colliders,
  { centerIslandRadius, centerIslandHeight }
) {
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xb7c0c8,
    roughness: 0.28,
    metalness: 0.82,
    envMapIntensity: 1.4,
  });

  const poleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.35, 0),
    new THREE.Vector3(0.18, 3.2, 0),
    new THREE.Vector3(0.92, 6.0, 0),
    new THREE.Vector3(2.05, 7.55, 0),
  ]);
  const braceCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.16, 2.8, 0),
    new THREE.Vector3(0.95, 4.9, 0),
    new THREE.Vector3(1.42, 6.65, 0)
  );

  const shared = {
    basePedestal: new THREE.CylinderGeometry(0.19, 0.27, 0.5, 10),
    flange: new THREE.CylinderGeometry(0.28, 0.3, 0.1, 10),
    pole: new THREE.TubeGeometry(poleCurve, 16, 0.088, 8, false),
    brace: new THREE.TubeGeometry(braceCurve, 10, 0.036, 6, false),
    starCrown: createStarCrownGeometry(),
    housing: new THREE.BoxGeometry(0.56, 0.11, 0.28),
    lens: new THREE.BoxGeometry(0.46, 0.06, 0.22),
  };

  const placements = [];
  const islandAngles = [
    Math.PI * 0.25,
    Math.PI * 0.75,
    Math.PI * 1.25,
    Math.PI * 1.75,
  ];
  for (const angle of islandAngles) {
    const r = centerIslandRadius - 0.85;
    placements.push({
      x: Math.cos(angle) * r,
      yBase: centerIslandHeight,
      z: Math.sin(angle) * r,
      yaw: -angle,
      tiltZ: 0,
      flickers: false,
    });
  }

  // Kavşak köşelerindeki destekleyici yıldızlı gümüş sokak lambaları
  placements.push(
    { x: -24, yBase: 0, z: -19.5, yaw: -Math.PI / 4, tiltZ: 0, flickers: true },
    { x: 24, yBase: 0, z: 19.5, yaw: (3 * Math.PI) / 4, tiltZ: 0.13, flickers: true },
    { x: -24, yBase: 0, z: 19.5, yaw: Math.PI / 4, tiltZ: -0.11, flickers: false },
    { x: 24, yBase: 0, z: -19.5, yaw: (-3 * Math.PI) / 4, tiltZ: 0, flickers: true }
  );

  const flickeringLamps = [];

  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    const group = new THREE.Group();
    group.position.set(p.x, p.yBase, p.z);
    group.rotation.y = p.yaw;

    const flange = new THREE.Mesh(shared.flange, silverMat);
    flange.position.y = 0.05;
    const base = new THREE.Mesh(shared.basePedestal, silverMat);
    base.position.y = 0.3;
    base.castShadow = true;
    group.add(flange, base);

    const upper = new THREE.Group();
    if (p.tiltZ) upper.rotation.z = p.tiltZ;

    const pole = new THREE.Mesh(shared.pole, silverMat);
    pole.castShadow = true;
    const brace = new THREE.Mesh(shared.brace, silverMat);
    const star = new THREE.Mesh(shared.starCrown, silverMat);
    star.position.set(2.15, 7.68, -0.04);
    star.rotation.z = -0.25;

    const housing = new THREE.Mesh(shared.housing, silverMat);
    housing.position.set(1.9, 7.3, 0);

    const lensMat = p.flickers ? materials.starGlow.clone() : materials.starGlow;
    const lens = new THREE.Mesh(shared.lens, lensMat);
    lens.position.set(1.9, 7.25, 0);

    upper.add(pole, brace, star, housing, lens);
    group.add(upper);
    scene.add(group);

    if (p.flickers) {
      flickeringLamps.push({
        mat: lensMat,
        phase: i * 1.9,
        speed: 7.5 + i * 1.4,
      });
    }

    colliders.push({
      minX: p.x - 0.2,
      maxX: p.x + 0.2,
      minY: p.yBase,
      maxY: p.yBase + 4.0,
      minZ: p.z - 0.2,
      maxZ: p.z + 0.2,
    });
  }

  return flickeringLamps;
}

/**
 * 2. Atatürk Bulvarı altgeçit rampa orta refüjündeki lale/yay formlu çift kollu direkler.
 */
function buildTulipMedianLamps(scene, materials, getUnderpassGroundHeight) {
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xa4aeb8,
    roughness: 0.3,
    metalness: 0.78,
    envMapIntensity: 1.3,
  });

  const shared = {
    flange: new THREE.CylinderGeometry(0.2, 0.24, 0.16, 10),
    mast: new THREE.CylinderGeometry(0.085, 0.13, 4.1, 8),
    armL: null,
    armR: null,
    braceL: null,
    braceR: null,
    headHousing: new THREE.BoxGeometry(0.32, 0.1, 0.54),
    headLens: new THREE.BoxGeometry(0.26, 0.05, 0.44),
  };

  for (const dir of [-1, 1]) {
    const outerCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 3.2, 0),
      new THREE.Vector3(0, 4.75, dir * 0.85),
      new THREE.Vector3(0, 5.25, dir * 1.92)
    );
    const innerCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 2.5, 0),
      new THREE.Vector3(0, 3.85, dir * 0.72),
      new THREE.Vector3(0, 4.78, dir * 1.38)
    );
    if (dir === -1) {
      shared.armL = new THREE.TubeGeometry(outerCurve, 10, 0.048, 6, false);
      shared.braceL = new THREE.TubeGeometry(innerCurve, 8, 0.026, 6, false);
    } else {
      shared.armR = new THREE.TubeGeometry(outerCurve, 10, 0.048, 6, false);
      shared.braceR = new THREE.TubeGeometry(innerCurve, 8, 0.026, 6, false);
    }
  }

  for (const lx of [-70, -52, -34, 34, 52, 70]) {
    const yBase = getUnderpassGroundHeight(lx, 0, -5) + 0.2;
    const group = new THREE.Group();
    group.position.set(lx, yBase, 0);

    const flange = new THREE.Mesh(shared.flange, silverMat);
    flange.position.y = 0.08;
    const mast = new THREE.Mesh(shared.mast, silverMat);
    mast.position.y = 2.05;
    mast.castShadow = true;

    group.add(
      flange,
      mast,
      new THREE.Mesh(shared.armL, silverMat),
      new THREE.Mesh(shared.armR, silverMat),
      new THREE.Mesh(shared.braceL, silverMat),
      new THREE.Mesh(shared.braceR, silverMat)
    );

    for (const dir of [-1, 1]) {
      const housing = new THREE.Mesh(shared.headHousing, silverMat);
      housing.position.set(0, 5.25, dir * 1.95);
      housing.rotation.x = dir * 0.14;
      const lens = new THREE.Mesh(shared.headLens, materials.starGlow);
      lens.position.set(0, 5.2, dir * 1.95);
      lens.rotation.x = dir * 0.14;
      group.add(housing, lens);
    }

    scene.add(group);
  }
}

/**
 * 3. Merkez adadaki 3 kollu kavisli ay-yıldızlı gümüş Aksaray anıtı.
 */
function buildCenterMonument(scene, materials, colliders, x, yBase, z) {
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xc2cbd2,
    roughness: 0.24,
    metalness: 0.86,
    envMapIntensity: 1.5,
  });

  const group = new THREE.Group();
  group.position.set(x, yBase, z);

  // İki kademeli sekizgen kaide
  const plinthBot = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.18, 0.36, 8),
    materials.concrete
  );
  plinthBot.position.y = 0.18;
  plinthBot.castShadow = true;
  plinthBot.receiveShadow = true;

  const plinthTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.96, 0.42, 8),
    silverMat
  );
  plinthTop.position.y = 0.56;
  plinthTop.castShadow = true;
  group.add(plinthBot, plinthTop);

  // 3 kollu kavisli kanat/yay formu + ikincil iç kaburga ve gümüş madalyonlar
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);

    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cos * 0.44, 0.72, sin * 0.44),
      new THREE.Vector3(cos * 1.48, 2.75, sin * 1.48),
      new THREE.Vector3(cos * 1.08, 4.75, sin * 1.08),
      new THREE.Vector3(cos * 0.16, 6.05, sin * 0.16),
    ]);
    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cos * 0.26, 0.75, sin * 0.26),
      new THREE.Vector3(cos * 0.72, 2.65, sin * 0.72),
      new THREE.Vector3(cos * 0.54, 4.4, sin * 0.54),
      new THREE.Vector3(cos * 0.12, 5.75, sin * 0.12),
    ]);

    const outerRib = new THREE.Mesh(
      new THREE.TubeGeometry(outerCurve, 16, 0.105, 8, false),
      silverMat
    );
    outerRib.castShadow = true;

    const innerRib = new THREE.Mesh(
      new THREE.TubeGeometry(innerCurve, 14, 0.06, 8, false),
      silverMat
    );

    // Kanat içi dairesel madalyon (kavsak_merkez_1.jpg detayı)
    const medallion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16),
      silverMat
    );
    medallion.position.set(cos * 0.94, 3.45, sin * 0.94);
    medallion.rotation.set(Math.PI / 2, 0, -ang + Math.PI / 2);

    group.add(outerRib, innerRib, medallion);
  }

  // Merkez dikme halkası ve tepe ay-yıldız alemi
  const crownRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.045, 8, 24),
    silverMat
  );
  crownRing.position.set(0, 6.32, 0);

  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.072, 8, 22, Math.PI * 1.45),
    materials.starGlow
  );
  crescent.position.set(0, 6.32, 0);
  crescent.rotation.z = Math.PI * 0.65;

  const star = new THREE.Mesh(
    createFivePointStarGeometry(0.18, 0.075, 0.06),
    materials.starGlow
  );
  star.position.set(0.23, 6.35, -0.03);

  group.add(crownRing, crescent, star);
  scene.add(group);

  // Orijinal çarpışma hacmi birebir korunur
  colliders.push({
    minX: x - 0.95,
    maxX: x + 0.95,
    minY: yBase,
    maxY: yBase + 3.2,
    minZ: z - 0.95,
    maxZ: z + 0.95,
  });
}

/**
 * Aksaray'ın imza sokak mobilyalarını (yıldız lambalar, lale refüj direkleri ve 3 kollu anıt) kurar.
 */
export function buildStreetFurniture(
  scene,
  materials,
  colliders,
  { centerIslandRadius, centerIslandHeight, getUnderpassGroundHeight }
) {
  const flickeringLamps = buildStarStreetLamps(scene, materials, colliders, {
    centerIslandRadius,
    centerIslandHeight,
  });
  buildTulipMedianLamps(scene, materials, getUnderpassGroundHeight);
  buildCenterMonument(scene, materials, colliders, 0, centerIslandHeight, 7.0);

  let elapsed = 0;
  return {
    update(dt) {
      elapsed += dt;
      for (const lamp of flickeringLamps) {
        const wave =
          Math.sin(elapsed * lamp.speed + lamp.phase) * 0.5 +
          Math.sin(elapsed * lamp.speed * 2.4 + lamp.phase * 1.3) * 0.5;
        const drop = Math.sin(elapsed * 2.1 + lamp.phase) > 0.68 ? 0.14 : 1.0;
        lamp.mat.emissiveIntensity = Math.max(0.14, (1.1 + wave * 0.7) * drop);
      }
    },
  };
}
