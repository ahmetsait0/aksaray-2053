import * as THREE from 'three';
import { applyBoxWorldUVs } from './textures.js';
import {
  buildPortalBanners,
  buildTunnelEmergencyLights,
  buildUnderpassCableBarriers,
  buildUpperRoadMarkings,
  buildWallEmblems,
} from './underpassDetails.js';

export const UNDERPASS_CONFIG = {
  tunnelHalfX: 26,
  rampOuterX: 82,
  halfWidthZ: 8,
  depthY: -5.5,
  deckBottomY: -0.65,
};

/**
 * Verilen (x, z) konumunda ve mevcut ayak yüksekliğinde (currentY)
 * üst kavşak mı yoksa altgeçit/rampa zemini mi geçerli olduğunu döndürür.
 */
export function getUnderpassGroundHeight(x, z, currentY = 0) {
  const { tunnelHalfX, rampOuterX, halfWidthZ, depthY } = UNDERPASS_CONFIG;
  if (Math.abs(z) < halfWidthZ) {
    const absX = Math.abs(x);
    if (absX < tunnelHalfX) {
      return currentY >= -1.5 ? 0 : depthY;
    }
    if (absX < rampOuterX) {
      const t = (rampOuterX - absX) / (rampOuterX - tunnelHalfX);
      return depthY * t;
    }
  }
  return 0;
}

function addCrosswalk(scene, materials, x, z, alongZ, stripeCount = 7) {
  const stripeGeo = alongZ
    ? new THREE.BoxGeometry(2.8, 0.02, 0.55)
    : new THREE.BoxGeometry(0.55, 0.02, 2.8);

  const whiteIndices = [];
  const yellowIndices = [];
  for (let i = 0; i < stripeCount; i++) {
    if (i % 2 === 0) whiteIndices.push(i);
    else yellowIndices.push(i);
  }

  const dummy = new THREE.Object3D();
  const halfSpan = ((stripeCount - 1) * 1.25) / 2;

  const buildGroup = (indices, mat) => {
    if (indices.length === 0) return;
    const mesh = new THREE.InstancedMesh(stripeGeo, mat, indices.length);
    indices.forEach((origIdx, k) => {
      const offset = -halfSpan + origIdx * 1.25;
      dummy.position.set(
        alongZ ? x : x + offset,
        0.028,
        alongZ ? z + offset : z
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.receiveShadow = true;
    mesh.userData.ignoreRaycast = true;
    scene.add(mesh);
  };

  buildGroup(whiteIndices, materials.roadMarkWhite);
  buildGroup(yellowIndices, materials.roadMarkYellow);
}

function addTulipMedianLamp(scene, materials, x, yBase) {
  const group = new THREE.Group();
  group.position.set(x, yBase, 0);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8),
    materials.lampMetal
  );
  mast.position.y = 2.2;
  mast.castShadow = true;
  group.add(mast);

  // Çift kollu lale/yay formu
  for (const dir of [-1, 1]) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 3.6, 0),
      new THREE.Vector3(0, 4.7, dir * 0.9),
      new THREE.Vector3(0, 5.15, dir * 1.85)
    );
    const arm = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 8, 0.045, 6, false),
      materials.lampMetal
    );
    group.add(arm);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.09, 0.5),
      materials.starGlow
    );
    head.position.set(0, 5.15, dir * 1.9);
    group.add(head);
  }
  scene.add(group);
}

function addBoxWithHole(
  scene,
  colliders,
  rect,
  hole,
  mat,
  {
    minY,
    maxY,
    castShadow = false,
    receiveShadow = true,
    addCollider = false,
    uvTile = null,
  }
) {
  const pieces = [];
  if (!hole) {
    pieces.push(rect);
  } else {
    const hx0 = Math.max(rect.minX, hole.minX);
    const hx1 = Math.min(rect.maxX, hole.maxX);
    const hz0 = Math.max(rect.minZ, hole.minZ);
    const hz1 = Math.min(rect.maxZ, hole.maxZ);
    if (hx0 >= hx1 || hz0 >= hz1) {
      pieces.push(rect);
    } else {
      if (rect.minX < hx0) {
        pieces.push({ minX: rect.minX, maxX: hx0, minZ: rect.minZ, maxZ: rect.maxZ });
      }
      if (hx1 < rect.maxX) {
        pieces.push({ minX: hx1, maxX: rect.maxX, minZ: rect.minZ, maxZ: rect.maxZ });
      }
      if (rect.minZ < hz0) {
        pieces.push({ minX: hx0, maxX: hx1, minZ: rect.minZ, maxZ: hz0 });
      }
      if (hz1 < rect.maxZ) {
        pieces.push({ minX: hx0, maxX: hx1, minZ: hz1, maxZ: rect.maxZ });
      }
    }
  }

  const h = maxY - minY;
  const cy = (minY + maxY) / 2;
  for (const p of pieces) {
    const w = p.maxX - p.minX;
    const d = p.maxZ - p.minZ;
    if (w <= 0.001 || d <= 0.001) continue;
    const geo = new THREE.BoxGeometry(w, h, d);
    if (uvTile) {
      applyBoxWorldUVs(geo, uvTile[0], uvTile[1]);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((p.minX + p.maxX) / 2, cy, (p.minZ + p.maxZ) / 2);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    scene.add(mesh);

    if (addCollider) {
      colliders.push({
        minX: p.minX,
        maxX: p.maxX,
        minY,
        maxY: maxY - 0.02,
        minZ: p.minZ,
        maxZ: p.maxZ,
      });
    }
  }
}

/**
 * Atatürk Bulvarı + Bediüzzaman Caddesi üst kavşağını ve 2+2 şeritli altgeçidi kurar.
 */
export function buildIntersection(
  scene,
  materials,
  colliders,
  shaftHole = null,
  maxAnisotropy = 8
) {
  const { tunnelHalfX, rampOuterX, halfWidthZ, depthY, deckBottomY } =
    UNDERPASS_CONFIG;
  const rampSpan = rampOuterX - tunnelHalfX; // 56m
  const rampLen = Math.hypot(rampSpan, Math.abs(depthY));
  const rampAngle = Math.atan2(Math.abs(depthY), rampSpan);

  // 1. Üst Kat Zemin Plakaları (5 örtüşmeyen parça — açık rampalar gökyüzüne açık)
  const groundSlabs = [
    { w: 260, h: 0.2, d: 112, x: 0, y: -0.1, z: -64 }, // Kuzeybatı/Kuzeydoğu kanadı
    { w: 260, h: 0.2, d: 112, x: 0, y: -0.1, z: 64 }, // Güneybatı/Güneydoğu kanadı
    { w: 48, h: 0.2, d: 16, x: -106, y: -0.1, z: 0 }, // Uzak GB düz yaklaşım
    { w: 48, h: 0.2, d: 16, x: 106, y: -0.1, z: 0 }, // Uzak KD düz yaklaşım
  ];
  for (const s of groundSlabs) {
    const mesh = new THREE.Mesh(
      applyBoxWorldUVs(new THREE.BoxGeometry(s.w, s.h, s.d), 3.2, 3.2),
      materials.sidewalk
    );
    mesh.position.set(s.x, s.y, s.z);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // Merkez Kavşak Köprü Döşemesi (Y = -0.65 .. 0.0, şaft boşluğu hariç)
  addBoxWithHole(
    scene,
    colliders,
    { minX: -tunnelHalfX, maxX: tunnelHalfX, minZ: -halfWidthZ, maxZ: halfWidthZ },
    shaftHole,
    materials.asphalt,
    { minY: deckBottomY, maxY: 0.0, receiveShadow: true, addCollider: true, uvTile: [6, 6] }
  );

  // 2. Üst Asfalt Şeritleri ve Yaya Geçitleri (şaft boşluğu kapatılmaz)
  addBoxWithHole(
    scene,
    colliders,
    { minX: -11, maxX: 11, minZ: -120, maxZ: 120 },
    shaftHole,
    materials.asphalt,
    { minY: 0, maxY: 0.025, uvTile: [6, 6] }
  );
  addBoxWithHole(
    scene,
    colliders,
    { minX: -26, maxX: 26, minZ: -22, maxZ: 22 },
    shaftHole,
    materials.asphalt,
    { minY: 0, maxY: 0.025, uvTile: [6, 6] }
  );

  const roads = [
    { w: 260, d: 11, x: 0, z: -13.5 }, // Atatürk Blv. Kuzey yan yolu
    { w: 260, d: 11, x: 0, z: 13.5 }, // Atatürk Blv. Güney yan yolu
    { w: 48, d: 16, x: -106, z: 0 },
    { w: 48, d: 16, x: 106, z: 0 },
  ];
  for (const r of roads) {
    const roadMesh = new THREE.Mesh(
      applyBoxWorldUVs(new THREE.BoxGeometry(r.w, 0.025, r.d), 6, 6),
      materials.asphalt
    );
    roadMesh.position.set(r.x, 0.012, r.z);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);
  }

  addCrosswalk(scene, materials, 0, -24, false, 11);
  addCrosswalk(scene, materials, 0, 24, false, 11);
  addCrosswalk(scene, materials, -26, -13.5, true, 6);
  addCrosswalk(scene, materials, -26, 13.5, true, 6);
  addCrosswalk(scene, materials, 26, -13.5, true, 6);
  addCrosswalk(scene, materials, 26, 13.5, true, 6);
  buildUpperRoadMarkings(scene, materials, maxAnisotropy);

  // 3. Altgeçit Tünel Tabanı ve Rampalar (Y = -5.5m)
  const tunnelFloor = new THREE.Mesh(
    applyBoxWorldUVs(new THREE.BoxGeometry(tunnelHalfX * 2, 0.2, halfWidthZ * 2), 6, 6),
    materials.asphalt
  );
  tunnelFloor.position.set(0, depthY - 0.1, 0);
  tunnelFloor.receiveShadow = true;
  scene.add(tunnelFloor);

  const rampGeo = applyBoxWorldUVs(
    new THREE.BoxGeometry(rampLen, 0.2, halfWidthZ * 2),
    6,
    6
  );
  const swRamp = new THREE.Mesh(rampGeo, materials.asphalt);
  swRamp.position.set(-54, depthY / 2 - 0.1, 0);
  swRamp.rotation.z = -rampAngle;
  swRamp.receiveShadow = true;
  scene.add(swRamp);

  const neRamp = new THREE.Mesh(rampGeo, materials.asphalt);
  neRamp.position.set(54, depthY / 2 - 0.1, 0);
  neRamp.rotation.z = rampAngle;
  neRamp.receiveShadow = true;
  scene.add(neRamp);

  // Altgeçit içi kesikli beyaz şerit çizgileri (2+2 şerit)
  const dashPositions = [];
  for (let x = -78; x <= 78; x += 6) {
    dashPositions.push({ x, z: -4.1 });
    dashPositions.push({ x, z: 4.1 });
  }
  const dashGeo = new THREE.BoxGeometry(2.6, 0.02, 0.18);
  const dashMesh = new THREE.InstancedMesh(
    dashGeo,
    materials.roadMarkWhite,
    dashPositions.length
  );
  const dummy = new THREE.Object3D();
  dashPositions.forEach((d, i) => {
    const absX = Math.abs(d.x);
    let y = depthY + 0.015;
    let rotZ = 0;
    if (absX > tunnelHalfX) {
      y = getUnderpassGroundHeight(d.x, d.z, -5) + 0.015;
      rotZ = d.x < 0 ? -rampAngle : rampAngle;
    }
    dummy.position.set(d.x, y, d.z);
    dummy.rotation.set(0, 0, rotZ);
    dummy.updateMatrix();
    dashMesh.setMatrixAt(i, dummy.matrix);
  });
  dashMesh.instanceMatrix.needsUpdate = true;
  scene.add(dashMesh);

  // 4. İstinat Duvarları, Dikey Oluklu Beton Paneller, Aksaray Armaları ve Üst Korkuluklar
  const wallLength = rampOuterX * 2;
  const wallGeo = applyBoxWorldUVs(
    new THREE.BoxGeometry(wallLength, 6.0, 0.5),
    8.0,
    6.0,
    { clampSideV: true }
  );
  for (const side of [-1, 1]) {
    const zWall = side * (halfWidthZ + 0.25);
    const wall = new THREE.Mesh(wallGeo, materials.retainingWall);
    wall.position.set(0, -3.0, zWall);
    wall.receiveShadow = true;
    wall.castShadow = true;
    scene.add(wall);

    // Üst beton harpuşta şeridi
    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(wallLength, 0.14, 0.62),
      materials.concrete
    );
    coping.position.set(0, 0.07, zWall);
    scene.add(coping);
  }

  // Çarpışma hacimleri: tünel içinde maxY = -0.5 (üst kavşak açık!), açık rampalarda maxY = 1.15
  for (const side of [-1, 1]) {
    const zMin = side === -1 ? -halfWidthZ - 0.5 : halfWidthZ;
    const zMax = side === -1 ? -halfWidthZ : halfWidthZ + 0.5;
    colliders.push({
      minX: -tunnelHalfX,
      maxX: tunnelHalfX,
      minY: -6.0,
      maxY: -0.5,
      minZ: zMin,
      maxZ: zMax,
    });
    colliders.push({
      minX: -rampOuterX,
      maxX: -tunnelHalfX,
      minY: -6.0,
      maxY: 2.1,
      minZ: zMin,
      maxZ: zMax,
    });
    colliders.push({
      minX: tunnelHalfX,
      maxX: rampOuterX,
      minY: -6.0,
      maxY: 2.1,
      minZ: zMin,
      maxZ: zMax,
    });
  }

  // Turkuaz sekizgen Aksaray Belediyesi Selçuklu armaları (duvar içi paneller)
  buildWallEmblems(scene, UNDERPASS_CONFIG, getUnderpassGroundHeight, maxAnisotropy);

  // Üst rampa kenar korkulukları (sarı direk + taban plakası + beyaz yatay borular)
  const guardPostXs = [];
  for (let x = -81; x <= -27; x += 2.7) guardPostXs.push(x);
  for (let x = 27; x <= 81; x += 2.7) guardPostXs.push(x);
  const postGeo = new THREE.BoxGeometry(0.11, 1.05, 0.11);
  const guardPosts = new THREE.InstancedMesh(
    postGeo,
    materials.guardrailYellow,
    guardPostXs.length * 2
  );
  const plateGeo = new THREE.BoxGeometry(0.22, 0.04, 0.22);
  const guardPlates = new THREE.InstancedMesh(
    plateGeo,
    materials.lampMetal,
    guardPostXs.length * 2
  );
  let idx = 0;
  for (const x of guardPostXs) {
    for (const side of [-1, 1]) {
      dummy.position.set(x, 0.56, side * (halfWidthZ + 0.18));
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      guardPosts.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 0.08, side * (halfWidthZ + 0.18));
      dummy.updateMatrix();
      guardPlates.setMatrixAt(idx, dummy.matrix);
      idx += 1;
    }
  }
  guardPosts.instanceMatrix.needsUpdate = true;
  guardPlates.instanceMatrix.needsUpdate = true;
  scene.add(guardPosts, guardPlates);

  const railGeo = new THREE.CylinderGeometry(0.035, 0.035, rampSpan, 6);
  for (const cx of [-54, 54]) {
    for (const side of [-1, 1]) {
      for (const ry of [0.55, 0.96]) {
        const rail = new THREE.Mesh(railGeo, materials.guardrailWhite);
        rail.rotation.z = Math.PI / 2;
        rail.position.set(cx, ry, side * (halfWidthZ + 0.18));
        scene.add(rail);
      }
    }
  }

  // 5. Altgeçit Orta Refüjü (kırmızı-beyaz bordür), Gergi Halatları ve Lale Formlu Direkler
  const medianTunnel = new THREE.Mesh(
    applyBoxWorldUVs(new THREE.BoxGeometry(tunnelHalfX * 2, 0.28, 1.1), 2.4, 0.28, {
      clampSideV: true,
    }),
    materials.curbPainted
  );
  medianTunnel.position.set(0, depthY + 0.14, 0);
  medianTunnel.receiveShadow = true;
  scene.add(medianTunnel);

  const medianRampGeo = applyBoxWorldUVs(
    new THREE.BoxGeometry(rampLen, 0.28, 1.1),
    2.4,
    0.28,
    { clampSideV: true }
  );
  const swMedian = new THREE.Mesh(medianRampGeo, materials.curbPainted);
  swMedian.position.set(-54, depthY / 2 + 0.14, 0);
  swMedian.rotation.z = -rampAngle;
  swMedian.receiveShadow = true;
  scene.add(swMedian);

  const neMedian = new THREE.Mesh(medianRampGeo, materials.curbPainted);
  neMedian.position.set(54, depthY / 2 + 0.14, 0);
  neMedian.rotation.z = rampAngle;
  neMedian.receiveShadow = true;
  scene.add(neMedian);

  // Orta refüj sarı dikmeleri (tünel + rampalar)
  const medianPostXs = [];
  for (let x = -78; x <= 78; x += 3.2) medianPostXs.push(x);
  const mPostGeo = new THREE.BoxGeometry(0.12, 0.72, 0.12);
  const mPosts = new THREE.InstancedMesh(
    mPostGeo,
    materials.guardrailYellow,
    medianPostXs.length
  );
  medianPostXs.forEach((x, i) => {
    const y = getUnderpassGroundHeight(x, 0, -5);
    dummy.position.set(x, y + 0.56, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    mPosts.setMatrixAt(i, dummy.matrix);
  });
  mPosts.instanceMatrix.needsUpdate = true;
  scene.add(mPosts);

  buildUnderpassCableBarriers(scene, materials, UNDERPASS_CONFIG, getUnderpassGroundHeight);

  // Refüj alçak çarpışma hacmi (tünel ve rampalar boyunca, üzerinden Space ile atlanabilir)
  colliders.push({
    minX: -tunnelHalfX,
    maxX: tunnelHalfX,
    minY: depthY - 0.1,
    maxY: depthY + 0.55,
    minZ: -0.45,
    maxZ: 0.45,
  });
  const segCount = 8;
  const segLen = rampSpan / segCount;
  for (let s = 0; s < segCount; s++) {
    const x0 = tunnelHalfX + s * segLen;
    const x1 = x0 + segLen;
    const midY = getUnderpassGroundHeight((x0 + x1) / 2, 0, -5);
    colliders.push({
      minX: x0,
      maxX: x1,
      minY: midY - 0.3,
      maxY: midY + 0.55,
      minZ: -0.45,
      maxZ: 0.45,
    });
    colliders.push({
      minX: -x1,
      maxX: -x0,
      minY: midY - 0.3,
      maxY: midY + 0.55,
      minZ: -0.45,
      maxZ: 0.45,
    });
  }

  // Açık rampa refüjlerinde lale formlu aydınlatma direkleri
  for (const lx of [-70, -52, -34, 34, 52, 70]) {
    addTulipMedianLamp(
      scene,
      materials,
      lx,
      getUnderpassGroundHeight(lx, 0, -5) + 0.2
    );
  }

  // 6. Tünel Nervürlü Beton Tavan Kirişleri, LED'ler ve 2053 Alınlıkları
  addBoxWithHole(
    scene,
    colliders,
    { minX: -tunnelHalfX, maxX: tunnelHalfX, minZ: -halfWidthZ, maxZ: halfWidthZ },
    shaftHole,
    materials.ceilingDark,
    { minY: deckBottomY - 0.02, maxY: deckBottomY, receiveShadow: false }
  );

  const ribCount = 15;
  for (let i = 0; i < ribCount; i++) {
    const rx = -23.8 + i * 3.4;
    const ribOverlapsShaft =
      shaftHole &&
      rx + 0.85 > shaftHole.minX - 0.15 &&
      rx - 0.85 < shaftHole.maxX + 0.15;

    if (ribOverlapsShaft) {
      const northLen = shaftHole.minZ - (-halfWidthZ + 0.1);
      if (northLen > 0.2) {
        const nRib = new THREE.Mesh(
          applyBoxWorldUVs(new THREE.BoxGeometry(1.7, 0.34, northLen), 4.0, 4.0),
          materials.ribWhite
        );
        nRib.position.set(rx, deckBottomY - 0.17, (-halfWidthZ + 0.1 + shaftHole.minZ) / 2);
        scene.add(nRib);
      }
      const southLen = halfWidthZ - 0.1 - shaftHole.maxZ;
      if (southLen > 0.2) {
        const sRib = new THREE.Mesh(
          applyBoxWorldUVs(new THREE.BoxGeometry(1.7, 0.34, southLen), 4.0, 4.0),
          materials.ribWhite
        );
        sRib.position.set(rx, deckBottomY - 0.17, (shaftHole.maxZ + halfWidthZ - 0.1) / 2);
        scene.add(sRib);
      }
    } else {
      const rib = new THREE.Mesh(
        applyBoxWorldUVs(new THREE.BoxGeometry(1.7, 0.34, halfWidthZ * 2 - 0.2), 4.0, 4.0),
        materials.ribWhite
      );
      rib.position.set(rx, deckBottomY - 0.17, 0);
      scene.add(rib);
    }
  }

  // Tünel yan duvar üstü LED projektörleri (gövdeler + arızalı titreyenler)
  const ledXs = [];
  for (let x = -22.5; x <= 22.5; x += 4.5) ledXs.push(x);
  const housingGeo = new THREE.BoxGeometry(1.06, 0.2, 0.24);
  const ledHousings = new THREE.InstancedMesh(
    housingGeo,
    materials.shopDark,
    ledXs.length * 2
  );
  let hIdx = 0;
  for (const lx of ledXs) {
    for (const side of [-1, 1]) {
      dummy.position.set(lx, deckBottomY - 0.48, side * (halfWidthZ - 0.21));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ledHousings.setMatrixAt(hIdx++, dummy.matrix);
    }
  }
  ledHousings.instanceMatrix.needsUpdate = true;
  scene.add(ledHousings);

  const ledGeo = new THREE.BoxGeometry(0.9, 0.16, 0.18);
  const ledsOn = new THREE.InstancedMesh(
    ledGeo,
    materials.ledGlow,
    ledXs.length * 2 - 7
  );
  const ledsOff = new THREE.InstancedMesh(ledGeo, materials.ledOff, 3);
  const flickerFixtures = [];
  let onIdx = 0;
  let offIdx = 0;
  ledXs.forEach((x, xi) => {
    for (const side of [-1, 1]) {
      const lx = x;
      const ly = deckBottomY - 0.5;
      const lz = side * (halfWidthZ - 0.25);
      const broken =
        (xi === 3 && side === 1) ||
        (xi === 6 && side === -1) ||
        (xi === 8 && side === 1);
      const flickers =
        (xi === 2 && side === 1) ||
        (xi === 4 && side === -1) ||
        (xi === 7 && side === 1) ||
        (xi === 9 && side === -1);

      if (flickers) {
        const fMat = materials.ledGlow.clone();
        const fMesh = new THREE.Mesh(ledGeo, fMat);
        fMesh.position.set(lx, ly, lz);
        scene.add(fMesh);
        flickerFixtures.push({
          mat: fMat,
          speed: 8.5 + flickerFixtures.length * 2.7,
          phase: flickerFixtures.length * 1.9,
        });
      } else {
        dummy.position.set(lx, ly, lz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        if (broken) {
          ledsOff.setMatrixAt(offIdx++, dummy.matrix);
        } else {
          ledsOn.setMatrixAt(onIdx++, dummy.matrix);
        }
      }
    }
  });
  ledsOn.instanceMatrix.needsUpdate = true;
  ledsOff.instanceMatrix.needsUpdate = true;
  scene.add(ledsOn, ledsOff);

  const emergencyLights = buildTunnelEmergencyLights(scene, materials, UNDERPASS_CONFIG);
  buildPortalBanners(scene, UNDERPASS_CONFIG, maxAnisotropy);

  // Tünel içi kontrollü ışıklandırma (gölgesiz PointLight — yüksek FPS)
  const tunnelLights = [];
  for (const px of [-16, 0, 16]) {
    const tLight = new THREE.PointLight(0xdbeeff, 21, 28, 1.6);
    tLight.position.set(px, -1.6, 0);
    scene.add(tLight);
    tunnelLights.push(tLight);
  }

  // Tünel giriş alınlıkları (2053 karantina pankart çerçevesi + üst köprü kenar korkuluğu)
  for (const px of [-tunnelHalfX, tunnelHalfX]) {
    const portal = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.4, halfWidthZ * 2 + 0.5),
      materials.quarantineBanner
    );
    portal.position.set(px, -0.15, 0);
    scene.add(portal);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.14, halfWidthZ * 2 + 0.54),
      materials.roadMarkYellow
    );
    trim.position.set(px, 0.55, 0);
    scene.add(trim);

    const topRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.1, halfWidthZ * 2 + 0.4),
      materials.guardrailWhite
    );
    topRail.position.set(px, 0.96, 0);
    scene.add(topRail);

    // Üst köprü kenarından (-5.5m rampaya) düşmeyi engelleyen korkuluk çarpışması
    colliders.push({
      minX: px - 0.3,
      maxX: px + 0.3,
      minY: 0,
      maxY: 2.1,
      minZ: -halfWidthZ,
      maxZ: halfWidthZ,
    });
  }

  let elapsed = 0;
  function update(dt) {
    elapsed += dt;
    for (let i = 0; i < flickerFixtures.length; i++) {
      const f = flickerFixtures[i];
      const sputter =
        Math.sin(elapsed * f.speed + f.phase) * 0.5 +
        Math.sin(elapsed * f.speed * 3.1 + f.phase * 1.7) * 0.5;
      const arcGate = Math.sin(elapsed * 2.3 + f.phase * 2.9);
      const dropout = arcGate > 0.62 ? 0.08 : arcGate < -0.82 ? 1.55 : 1.0;
      f.mat.emissiveIntensity = Math.max(0.08, (1.45 + sputter * 1.15) * dropout);
    }
    tunnelLights[0].intensity =
      17.5 +
      Math.sin(elapsed * 9.5) * 2.8 +
      Math.sin(elapsed * 21.0) * 1.6;
    tunnelLights[2].intensity =
      18.0 +
      Math.sin(elapsed * 11.2 + 1.7) * 2.6 +
      Math.sin(elapsed * 19.3) * 1.4;
    emergencyLights.update(dt);
  }

  return { update };
}
