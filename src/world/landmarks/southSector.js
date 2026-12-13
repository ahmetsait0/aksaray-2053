import * as THREE from 'three';
import { addDetailedBuilding, pushCollider } from './buildingHelpers.js';

function buildSingleGlassTower(
  scene,
  cx,
  cz,
  r,
  h,
  floors,
  materials,
  assets,
  isMain,
  animatedBeacons
) {
  const facets = 18;
  const dummy = new THREE.Object3D();

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, facets),
    assets.eforGlassMat
  );
  core.position.set(cx, h / 2, cz);
  core.castShadow = true;
  core.receiveShadow = true;
  scene.add(core);

  const baseH = isMain ? 6.8 : 4.2;
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(r + 0.18, r + 0.18, baseH, facets),
    materials.shopDark
  );
  baseRing.position.set(cx, baseH / 2, cz);
  scene.add(baseRing);

  const baseGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(r + 0.24, r + 0.24, baseH - 1.2, facets),
    materials.glassTower
  );
  baseGlass.position.set(cx, baseH / 2, cz);
  scene.add(baseGlass);

  const colGeo = new THREE.BoxGeometry(0.42, h + 0.5, 0.55);
  const cols = new THREE.InstancedMesh(colGeo, assets.eforMullionMat, facets);
  cols.castShadow = true;
  for (let i = 0; i < facets; i++) {
    const ang = (i / facets) * Math.PI * 2;
    dummy.position.set(
      cx + Math.cos(ang) * (r + 0.08),
      h / 2 + 0.15,
      cz + Math.sin(ang) * (r + 0.08)
    );
    dummy.rotation.set(0, -ang + Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cols.setMatrixAt(i, dummy.matrix);
  }
  cols.instanceMatrix.needsUpdate = true;
  scene.add(cols);

  const slabGeo = new THREE.CylinderGeometry(r + 0.3, r + 0.3, 0.52, facets);
  const slabs = new THREE.InstancedMesh(
    slabGeo,
    assets.eforMullionMat,
    floors + 1
  );
  const startY = baseH;
  const stepY = (h - baseH) / floors;
  for (let i = 0; i <= floors; i++) {
    dummy.position.set(cx, startY + i * stepY, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    slabs.setMatrixAt(i, dummy.matrix);
  }
  slabs.instanceMatrix.needsUpdate = true;
  scene.add(slabs);

  const roofRim = new THREE.Mesh(
    new THREE.CylinderGeometry(r + 0.38, r + 0.32, 0.9, facets),
    assets.eforMullionMat
  );
  roofRim.position.set(cx, h + 0.45, cz);
  scene.add(roofRim);

  const railRing = new THREE.Mesh(
    new THREE.TorusGeometry(r + 0.15, 0.08, 6, facets),
    assets.metalRailMat
  );
  railRing.rotation.x = Math.PI / 2;
  railRing.position.set(cx, h + 1.45, cz);
  scene.add(railRing);

  const mech = new THREE.Mesh(
    new THREE.BoxGeometry(r * 0.45, 3.2, r * 0.38),
    materials.towerTrim
  );
  mech.position.set(cx, h + 1.6, cz);
  scene.add(mech);

  if (isMain) {
    const stairShaft = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, h, 2.2),
      assets.eforDarkCoreMat
    );
    stairShaft.position.set(cx - r * 0.45, h / 2, cz + r * 0.82);
    stairShaft.rotation.y = 0.55;
    scene.add(stairShaft);

    const billboard = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 3.4, 0.25),
      assets.eforSignMat
    );
    billboard.position.set(cx - r * 0.58, 5.2, cz - r * 0.84);
    billboard.rotation.y = -0.62;
    scene.add(billboard);

    const roofSign = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 2.1, 0.45),
      assets.eforRoofSignMat
    );
    roofSign.position.set(cx - 2.6, h + 2.0, cz - r + 2.1);
    roofSign.rotation.y = -0.62;
    scene.add(roofSign);

    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.12, 4.5, 6),
      assets.metalRailMat
    );
    spire.position.set(cx + 0.4, h + 5.2, cz - 0.3);
    scene.add(spire);

    // Çatı havalandırma (HVAC) üniteleri
    for (const [hx, hz, hw, hh, hd] of [
      [-3.4, -2.1, 2.2, 1.35, 1.6],
      [3.1, 2.4, 2.0, 1.25, 1.5],
      [-2.2, 3.3, 1.6, 1.0, 1.4],
    ]) {
      const hvac = new THREE.Mesh(
        new THREE.BoxGeometry(hw, hh, hd),
        assets.acUnitMat
      );
      hvac.position.set(cx + hx, h + 0.9 + hh / 2, cz + hz);
      scene.add(hvac);
    }

    // İkinci kademeli iletişim anten direği
    const telecomMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.09, 6.2, 6),
      assets.metalRailMat
    );
    telecomMast.position.set(cx - 2.6, h + 4.0, cz + 1.2);
    scene.add(telecomMast);

    // Kule tepesi yavaşça yanıp sönen kırmızı uçak uyarı ışığı (seçici Bloom ile parlar)
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xff2a22,
      emissive: 0xff1e16,
      emissiveIntensity: 3.4,
      roughness: 0.2,
    });
    const aviationBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 10, 8),
      beaconMat
    );
    aviationBeacon.position.set(cx + 0.4, h + 7.55, cz - 0.3);
    scene.add(aviationBeacon);
    animatedBeacons?.push({ mat: beaconMat, phase: 0 });
  }
}

export function buildCylindricalTower(scene, materials, colliders, assets) {
  const animatedBeacons = [];
  const cx = 40;
  const cz = 34;
  const r = 10.5;
  const h = 35;
  buildSingleGlassTower(scene, cx, cz, r, h, 10, materials, assets, true, animatedBeacons);
  pushCollider(colliders, cx, cz, 20, h, 20);

  const mx = 62;
  const mz = 33;
  const mw = 24;
  const mh = 18;
  const md = 14;

  const mallMaterials = [
    materials.towerTrim,
    assets.eforDarkCoreMat,
    materials.concrete,
    materials.concrete,
    assets.eforMosaicMat,
    assets.eforMosaicMat,
  ];
  const mallBody = new THREE.Mesh(
    new THREE.BoxGeometry(mw, mh, md),
    mallMaterials
  );
  mallBody.position.set(mx, mh / 2, mz);
  mallBody.castShadow = true;
  mallBody.receiveShadow = true;
  scene.add(mallBody);

  const cornerGlassBlock = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, mh + 0.4, md + 0.35),
    assets.eforDarkCoreMat
  );
  cornerGlassBlock.position.set(mx - mw / 2 + 3.4, mh / 2 + 0.2, mz);
  scene.add(cornerGlassBlock);

  const fashionPoster = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 6.2, 0.2),
    assets.fashionPosterMat
  );
  fashionPoster.position.set(mx - mw / 2 + 3.4, 9.6, mz - md / 2 - 0.25);
  scene.add(fashionPoster);

  const cafeBase = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 4.1, 2.2),
    materials.shopDark
  );
  cafeBase.position.set(mx - mw / 2 + 3.4, 2.05, mz - md / 2 - 0.8);
  scene.add(cafeBase);
  pushCollider(
    colliders,
    mx - mw / 2 + 3.4,
    mz - md / 2 - 0.8,
    7.2,
    4.1,
    2.2
  );

  const simitSign = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 1.15, 0.3),
    assets.simitSignMat
  );
  simitSign.position.set(mx - mw / 2 + 3.4, 3.85, mz - md / 2 - 1.95);
  scene.add(simitSign);

  const cafeAwning = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 0.16, 2.1),
    materials.awningRed
  );
  cafeAwning.position.set(mx - mw / 2 + 3.4, 2.95, mz - md / 2 - 2.75);
  cafeAwning.rotation.x = -0.25;
  scene.add(cafeAwning);

  for (const ux of [-1.8, 1.8]) {
    const uPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6),
      assets.metalRailMat
    );
    uPole.position.set(mx - mw / 2 + 3.4 + ux, 1.2, mz - md / 2 - 3.6);
    const uTop = new THREE.Mesh(
      new THREE.ConeGeometry(1.35, 0.55, 8),
      materials.awningRed
    );
    uTop.position.set(mx - mw / 2 + 3.4 + ux, 2.45, mz - md / 2 - 3.6);
    scene.add(uPole, uTop);
  }

  const mallParapet = new THREE.Mesh(
    new THREE.BoxGeometry(mw + 0.3, 0.8, md + 0.3),
    assets.eforMullionMat
  );
  mallParapet.position.set(mx, mh + 0.4, mz);
  scene.add(mallParapet);

  // AVM çatı havalandırma üniteleri ve korkuluk çubuğu
  for (const hx of [-5.5, 4.5]) {
    const hvac = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.3, 2.0),
      assets.acUnitMat
    );
    hvac.position.set(mx + hx, mh + 0.85, mz + 1.5);
    scene.add(hvac);
  }
  const mallRail = new THREE.Mesh(
    new THREE.BoxGeometry(mw + 0.2, 0.08, md + 0.2),
    assets.metalRailMat
  );
  mallRail.position.set(mx, mh + 1.05, mz);
  scene.add(mallRail);

  pushCollider(colliders, mx, mz, mw, mh, md);

  const cx2 = 81;
  const cz2 = 31;
  const r2 = 7.4;
  const h2 = 28;
  buildSingleGlassTower(scene, cx2, cz2, r2, h2, 8, materials, assets, false, animatedBeacons);
  pushCollider(colliders, cx2, cz2, 14.5, h2, 14.5);

  let elapsed = 0;
  return {
    update(dt) {
      elapsed += dt;
      for (const b of animatedBeacons) {
        const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.4 + b.phase);
        const pulse = Math.pow(wave, 2.2);
        b.mat.emissiveIntensity = 0.3 + pulse * 3.8;
      }
    },
  };
}

function buildParkMosque(scene, colliders, mx, mz, assets) {
  const mosque = new THREE.Group();
  mosque.position.set(mx, 0, mz);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(13.5, 7.2, 13.5),
    assets.mosqueWallMat
  );
  base.position.y = 3.6;
  base.castShadow = true;
  base.receiveShadow = true;
  mosque.add(base);

  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(5.1, 5.4, 2.2, 12),
    assets.mosqueWallMat
  );
  drum.position.y = 8.3;
  mosque.add(drum);

  const mainDome = new THREE.Mesh(
    new THREE.SphereGeometry(5.15, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    assets.mosqueDomeMat
  );
  mainDome.position.y = 9.3;
  mainDome.castShadow = true;
  mosque.add(mainDome);

  const finial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.14, 1.8, 6),
    assets.metalRailMat
  );
  finial.position.y = 15.2;
  mosque.add(finial);

  const miniDomeGeo = new THREE.SphereGeometry(
    1.5,
    10,
    8,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2
  );
  for (const sx of [-4.6, 4.6]) {
    for (const sz of [-4.6, 4.6]) {
      const md = new THREE.Mesh(miniDomeGeo, assets.mosqueDomeMat);
      md.position.set(sx, 7.2, sz);
      mosque.add(md);
    }
  }

  const minX = 7.4;
  const minZ = -5.5;
  const minBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 5.5, 2.0),
    assets.mosqueWallMat
  );
  minBase.position.set(minX, 2.75, minZ);
  const minShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.85, 18.0, 12),
    assets.mosqueWallMat
  );
  minShaft.position.set(minX, 14.5, minZ);
  minShaft.castShadow = true;

  const balcony = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 0.95, 0.9, 12),
    assets.selcukluTrimMat
  );
  balcony.position.set(minX, 19.2, minZ);

  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(0.7, 4.8, 12),
    assets.mosqueDomeMat
  );
  spire.position.set(minX, 25.9, minZ);

  mosque.add(minBase, minShaft, balcony, spire);
  scene.add(mosque);
  pushCollider(colliders, mx, mz, 14.5, 15, 14.5);
  pushCollider(colliders, mx + minX, mz + minZ, 2.2, 24, 2.2);
}

export function buildSelcukluArchAndPark(scene, materials, colliders, assets) {
  const ax = -24;
  const az = 32;
  const yaw = -0.68;

  const archGroup = new THREE.Group();
  archGroup.position.set(ax, 0, az);
  archGroup.rotation.y = yaw;

  const shape = new THREE.Shape();
  shape.moveTo(-5.8, 0);
  shape.lineTo(5.8, 0);
  shape.lineTo(5.8, 13.8);
  shape.lineTo(-5.8, 13.8);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-2.95, 0);
  hole.lineTo(2.95, 0);
  hole.lineTo(2.95, 6.8);
  hole.quadraticCurveTo(2.55, 9.6, 0, 10.9);
  hole.quadraticCurveTo(-2.55, 9.6, -2.95, 6.8);
  hole.closePath();
  shape.holes.push(hole);

  const archGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 2.3,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  archGeo.translate(0, 0, -1.15);

  const archMesh = new THREE.Mesh(archGeo, assets.selcukluStoneMat);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  archGroup.add(archMesh);

  for (const sideZ of [-1.26, 1.26]) {
    for (const sx of [-5.25, 5.25]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 13.4, 0.24),
        assets.selcukluTrimMat
      );
      pilaster.position.set(sx, 6.7, sideZ);
      archGroup.add(pilaster);
    }
    const frieze = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 1.25, 0.24),
      assets.selcukluTrimMat
    );
    frieze.position.set(0, 12.6, sideZ);
    archGroup.add(frieze);

    for (const rx of [-3.6, 3.6]) {
      const rosette = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.72, 0.22, 8),
        assets.selcukluTrimMat
      );
      rosette.rotation.x = Math.PI / 2;
      rosette.position.set(rx, 10.35, sideZ);
      archGroup.add(rosette);
    }
  }

  for (const sx of [-4.38, 4.38]) {
    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(3.25, 1.15, 2.85),
      assets.selcukluTrimMat
    );
    basePlinth.position.set(sx, 0.575, 0);
    archGroup.add(basePlinth);
  }

  const crown1 = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.55, 2.9),
    assets.selcukluTrimMat
  );
  crown1.position.y = 14.05;
  const crown2 = new THREE.Mesh(
    new THREE.BoxGeometry(12.7, 0.42, 3.2),
    assets.selcukluStoneMat
  );
  crown2.position.y = 14.5;
  archGroup.add(crown1, crown2);

  // Sivri kemer iç pervaz silmesi ve tepe kilit taşı kabartması
  const archFrameShape = new THREE.Shape();
  archFrameShape.moveTo(-3.45, 0);
  archFrameShape.lineTo(-3.45, 7.0);
  archFrameShape.quadraticCurveTo(-2.95, 10.15, 0, 11.55);
  archFrameShape.quadraticCurveTo(2.95, 10.15, 3.45, 7.0);
  archFrameShape.lineTo(3.45, 0);
  archFrameShape.lineTo(2.95, 0);
  archFrameShape.lineTo(2.95, 6.8);
  archFrameShape.quadraticCurveTo(2.55, 9.6, 0, 10.9);
  archFrameShape.quadraticCurveTo(-2.55, 9.6, -2.95, 6.8);
  archFrameShape.lineTo(-2.95, 0);
  archFrameShape.closePath();

  const archFrameGeo = new THREE.ExtrudeGeometry(archFrameShape, {
    depth: 2.48,
    bevelEnabled: false,
  });
  archFrameGeo.translate(0, 0, -1.24);
  archGroup.add(new THREE.Mesh(archFrameGeo, assets.selcukluTrimMat));

  const keystone = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.85, 2.58),
    assets.selcukluTrimMat
  );
  keystone.position.set(0, 11.2, 0);
  archGroup.add(keystone);

  const bollardGeo = new THREE.BoxGeometry(0.65, 2.3, 0.65);
  for (const side of [-1, 1]) {
    for (let k = 1; k <= 4; k++) {
      const col = new THREE.Mesh(bollardGeo, assets.selcukluStoneMat);
      col.position.set(side * (6.2 + k * 2.1), 1.15, k * 0.45);
      col.castShadow = true;
      archGroup.add(col);
    }
  }

  scene.add(archGroup);

  for (const side of [-1, 1]) {
    const localX = side * 4.38;
    const wx = ax + Math.cos(yaw) * localX;
    const wz = az - Math.sin(yaw) * localX;
    pushCollider(colliders, wx, wz, 2.9, 14.5, 2.9);
  }

  const parkLawn = new THREE.Mesh(
    new THREE.BoxGeometry(64, 0.06, 66),
    materials.parkGrass
  );
  parkLawn.position.set(-48, 0.03, 64);
  parkLawn.receiveShadow = true;
  scene.add(parkLawn);

  const archPlaza = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.09, 20),
    assets.plazaTileMat
  );
  archPlaza.position.set(-30, 0.045, 40);
  archPlaza.rotation.y = yaw;
  archPlaza.receiveShadow = true;
  scene.add(archPlaza);

  const parkWalkway = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.08, 42),
    assets.plazaTileMat
  );
  parkWalkway.position.set(-43, 0.04, 57);
  parkWalkway.rotation.y = yaw;
  parkWalkway.receiveShadow = true;
  scene.add(parkWalkway);

  const fx = -39;
  const fz = 52;
  const fountainRim = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.1, 0.7, 12),
    assets.selcukluTrimMat
  );
  fountainRim.position.set(fx, 0.35, fz);
  const fountainWater = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.4, 0.55, 12),
    assets.waterMat
  );
  fountainWater.position.set(fx, 0.36, fz);
  const fountainCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.85, 1.5, 8),
    assets.selcukluStoneMat
  );
  fountainCore.position.set(fx, 0.85, fz);
  scene.add(fountainRim, fountainWater, fountainCore);
  pushCollider(colliders, fx, fz, 7.6, 1.5, 7.6);

  const benchCoords = [
    [-28, 45, 0.85],
    [-35, 44, -0.68],
    [-45, 52, 0.9],
    [-33, 56, -0.68],
    [-49, 64, 0.9],
    [-38, 66, -0.68],
  ];
  for (const [bx, bz, brot] of benchCoords) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = brot;
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.12, 0.55),
      assets.benchWoodMat
    );
    seat.position.y = 0.48;
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.42, 0.1),
      assets.benchWoodMat
    );
    back.position.set(0, 0.78, -0.24);
    for (const lx of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.48, 0.48),
        assets.anthraciteMat
      );
      leg.position.set(lx, 0.24, 0);
      bench.add(leg);
    }
    bench.add(seat, back);
    scene.add(bench);
  }

  // Park ağaçları (Cami ve apartmanlarla çakışmayacak şekilde hizalandı)
  const pineCoords = [
    [-22, 48], [-48, 36], [-60, 38], [-68, 48],
    [-24, 62], [-54, 56], [-68, 62], [-46, 72], [-64, 70],
  ];
  const leafCoords = [
    [-38, 46], [-38, 60], [-19, 70], [-19, 84], [-40, 86], [-60, 68],
  ];

  const dummy = new THREE.Object3D();
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.6, 7);
  const allTrees = [...pineCoords, ...leafCoords];
  const trunks = new THREE.InstancedMesh(
    trunkGeo,
    materials.treeTrunk,
    allTrees.length
  );
  trunks.castShadow = true;

  allTrees.forEach(([tx, tz], i) => {
    const sc = 0.88 + ((i * 37) % 30) / 100;
    dummy.position.set(tx, 1.3 * sc, tz);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    pushCollider(colliders, tx, tz, 0.7, 3.2, 0.7);
  });
  trunks.instanceMatrix.needsUpdate = true;
  scene.add(trunks);

  const pineLowGeo = new THREE.ConeGeometry(2.3, 3.8, 8);
  const pineTopGeo = new THREE.ConeGeometry(1.6, 3.2, 8);
  const pineLows = new THREE.InstancedMesh(
    pineLowGeo,
    assets.pineFoliageMat,
    pineCoords.length
  );
  const pineTops = new THREE.InstancedMesh(
    pineTopGeo,
    assets.pineFoliageMat,
    pineCoords.length
  );
  pineLows.castShadow = true;
  pineTops.castShadow = true;

  pineCoords.forEach(([tx, tz], i) => {
    const sc = 0.88 + ((i * 37) % 30) / 100;
    dummy.position.set(tx, 3.7 * sc, tz);
    dummy.rotation.set(0, i * 0.6, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pineLows.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 5.7 * sc, tz);
    dummy.updateMatrix();
    pineTops.setMatrixAt(i, dummy.matrix);
  });
  pineLows.instanceMatrix.needsUpdate = true;
  pineTops.instanceMatrix.needsUpdate = true;
  scene.add(pineLows, pineTops);

  const leafGeo = new THREE.DodecahedronGeometry(2.35, 1);
  const leafCrowns = new THREE.InstancedMesh(
    leafGeo,
    assets.leafFoliageMat,
    leafCoords.length
  );
  leafCrowns.castShadow = true;
  leafCoords.forEach(([tx, tz], i) => {
    const sc = 0.92 + ((i * 23) % 26) / 100;
    dummy.position.set(tx, 4.4 * sc, tz);
    dummy.rotation.set(i * 0.4, i * 1.1, 0);
    dummy.scale.set(sc * 1.1, sc * 0.88, sc);
    dummy.updateMatrix();
    leafCrowns.setMatrixAt(i, dummy.matrix);
  });
  leafCrowns.instanceMatrix.needsUpdate = true;
  scene.add(leafCrowns);

  // 2053 kıyamet parkı: kurumuş/yanmış yapraksız 4 ağaç (InstancedMesh)
  const deadCoords = [
    [-52, 46], [-26, 56], [-64, 56], [-48, 66],
  ];
  const deadTrunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.3, 3.4, 6),
    assets.deadTreeMat,
    deadCoords.length
  );
  const deadLimbs = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.06, 0.12, 1.9, 5),
    assets.deadTreeMat,
    deadCoords.length * 2
  );
  deadTrunks.castShadow = true;
  deadCoords.forEach(([tx, tz], i) => {
    dummy.position.set(tx, 1.7, tz);
    dummy.rotation.set(0.04 * (i % 2 ? 1 : -1), i * 1.1, 0.05);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    deadTrunks.setMatrixAt(i, dummy.matrix);
    pushCollider(colliders, tx, tz, 0.7, 3.2, 0.7);

    for (let b = 0; b < 2; b++) {
      const ang = i * 1.1 + b * Math.PI * 0.85;
      dummy.position.set(tx + Math.cos(ang) * 0.45, 3.15, tz + Math.sin(ang) * 0.45);
      dummy.rotation.set(0.65 * Math.sin(ang), ang, -0.65 * Math.cos(ang));
      dummy.updateMatrix();
      deadLimbs.setMatrixAt(i * 2 + b, dummy.matrix);
    }
  });
  deadTrunks.instanceMatrix.needsUpdate = true;
  deadLimbs.instanceMatrix.needsUpdate = true;
  scene.add(deadTrunks, deadLimbs);

  buildParkMosque(scene, colliders, -31, 79, assets);

  addDetailedBuilding(
    scene,
    colliders,
    {
      w: 18,
      h: 29,
      d: 16,
      x: -54,
      z: 86,
      wallMat: materials.aptOrange,
      facadeMat: assets.orangeFacadeMat,
      floors: 8,
      ledgeMat: materials.aptCream,
      balconyFront: '-z',
      cornerStrips: true,
      addAcUnits: true,
    },
    materials,
    assets
  );

  addDetailedBuilding(
    scene,
    colliders,
    {
      w: 16,
      h: 26,
      d: 15,
      x: -73,
      z: 84,
      wallMat: materials.aptCream,
      facadeMat: assets.creamFacadeMat,
      floors: 7,
      ledgeMat: materials.whiteWall,
      balconyFront: '-z',
      cornerStrips: true,
      addAcUnits: true,
    },
    materials,
    assets
  );
}
