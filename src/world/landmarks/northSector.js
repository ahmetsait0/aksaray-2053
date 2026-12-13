import * as THREE from 'three';
import { applyBoxWorldUVs } from '../textures.js';
import {
  addDetailedBuilding,
  addRooftopTelecomMast,
  pushCollider,
} from './buildingHelpers.js';

function buildModernDarkOfficeBuilding(scene, materials, colliders, assets) {
  const bx = 37;
  const bz = -33;
  const w = 19;
  const h = 21.5;
  const d = 14;

  const group = new THREE.Group();
  group.position.set(bx, 0, bz);

  const core = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    materials.darkBuilding
  );
  core.position.y = h / 2;
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-d / 2, 0);
  gableShape.lineTo(d / 2, 0);
  gableShape.lineTo(d / 2, h);
  gableShape.lineTo(0, h + 1.4);
  gableShape.lineTo(-d / 2, h);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: 0.35,
    bevelEnabled: false,
  });
  gableGeo.rotateY(Math.PI / 2);
  const whiteGable = new THREE.Mesh(gableGeo, materials.whiteWall);
  whiteGable.position.set(-w / 2 - 0.25, 0, 0);
  group.add(whiteGable);

  const groundH = 4.6;
  const shopBase = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.2, groundH, d + 0.2),
    materials.whiteWall
  );
  shopBase.position.y = groundH / 2;
  group.add(shopBase);

  const shopGlass = new THREE.Mesh(
    new THREE.BoxGeometry(w - 1.0, groundH - 1.1, 0.3),
    materials.darkGlass
  );
  shopGlass.position.set(0, groundH * 0.45, d / 2 + 0.12);
  group.add(shopGlass);

  const redRibbon = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.68, 0.95, 0.28),
    assets.officeRedSignMat
  );
  redRibbon.position.set(-2.2, groundH - 0.55, d / 2 + 0.28);
  group.add(redRibbon);

  const cols = 4;
  const floors = 5;
  const startY = groundH + 0.4;
  const stepY = (h - startY - 0.6) / floors;

  const colGeo = new THREE.BoxGeometry(0.68, h - groundH, 1.35);
  for (let c = 0; c <= cols; c++) {
    const cx = -w / 2 + 0.45 + (c * (w - 0.9)) / cols;
    const pillar = new THREE.Mesh(colGeo, assets.anthraciteMat);
    pillar.position.set(cx, groundH + (h - groundH) / 2, d / 2 + 0.55);
    pillar.castShadow = true;
    group.add(pillar);
  }

  const slabGeo = new THREE.BoxGeometry(w + 0.2, 0.34, 1.35);
  const railGeo = new THREE.BoxGeometry(w - 0.8, 1.05, 0.08);
  const backWinGeo = new THREE.BoxGeometry(w - 1.2, stepY * 0.72, 0.14);

  for (let f = 0; f < floors; f++) {
    const fy = startY + f * stepY;

    const slab = new THREE.Mesh(slabGeo, assets.anthraciteMat);
    slab.position.set(0, fy, d / 2 + 0.58);
    group.add(slab);

    const rail = new THREE.Mesh(railGeo, assets.balconyGlassMat);
    rail.position.set(0, fy + 0.68, d / 2 + 1.15);
    group.add(rail);

    const railTop = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.72, 0.07, 0.12),
      assets.metalRailMat
    );
    railTop.position.set(0, fy + 1.22, d / 2 + 1.15);
    group.add(railTop);

    const backWin = new THREE.Mesh(backWinGeo, materials.darkGlass);
    backWin.position.set(0, fy + stepY * 0.48, d / 2 + 0.04);
    group.add(backWin);
  }

  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.4, 0.65, d + 1.5),
    assets.anthraciteMat
  );
  roofCap.position.set(0, h + 0.25, 0.55);
  group.add(roofCap);

  for (const hx of [-4.2, 4.2]) {
    const hvac = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.05, 1.4),
      assets.acUnitMat
    );
    hvac.position.set(hx, h + 1.1, -1.2);
    group.add(hvac);
  }

  scene.add(group);
  pushCollider(colliders, bx, bz, w, h, d + 1.1);
}

export function buildNorthAndNortheast(scene, materials, colliders, assets) {
  // 1) Kırmızı Tuğla Yan Cepheli + Krem Ön Cepheli Köşe Bina (X ∈ [14, 26], Bediüzzaman Cd. dışı!)
  const brickMaterials = [
    assets.redBrickPbrMat,
    assets.brickFrontMat,
    materials.concrete,
    materials.concrete,
    assets.redBrickPbrMat,
    assets.brickFrontMat,
  ];
  const brickGeo = applyBoxWorldUVs(new THREE.BoxGeometry(12, 19, 14), 4.5, 4.5);
  const brickBldg = new THREE.Mesh(brickGeo, brickMaterials);
  brickBldg.position.set(20, 9.5, -39);
  brickBldg.castShadow = true;
  brickBldg.receiveShadow = true;
  scene.add(brickBldg);

  // Tuğla yan cephelerde ince koyu pencere nişleri
  const sideWinGeo = new THREE.BoxGeometry(0.12, 1.65, 1.25);
  for (let fy = 6.2; fy <= 15.8; fy += 3.2) {
    for (const wz of [-42.5, -39.0, -35.5]) {
      const win = new THREE.Mesh(sideWinGeo, materials.darkGlass);
      win.position.set(26.02, fy, wz);
      scene.add(win);
    }
  }

  const brickParapet = new THREE.Mesh(
    new THREE.BoxGeometry(12.3, 0.7, 14.3),
    materials.concrete
  );
  brickParapet.position.set(20, 19.35, -39);
  scene.add(brickParapet);
  addRooftopTelecomMast(scene, 20, 19.7, -39, materials, assets);

  const telSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 1.35, 6.2),
    assets.telefonSignMat
  );
  telSign.position.set(13.85, 3.6, -39);
  scene.add(telSign);
  pushCollider(colliders, 20, -39, 12, 19, 14);

  // 2) Önündeki Köşe "Meşhur Lokantası" & Büfe Bloğu (x=20, z=-29)
  const lokGroup = new THREE.Group();
  lokGroup.position.set(20, 0, -29);

  const lokBody = new THREE.Mesh(
    new THREE.BoxGeometry(12, 5.2, 6),
    materials.shopDark
  );
  lokBody.position.y = 2.6;
  lokBody.castShadow = true;
  lokBody.receiveShadow = true;
  lokGroup.add(lokBody);

  const lokGlass = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 2.7, 6.16),
    materials.darkGlass
  );
  lokGlass.position.y = 1.65;
  lokGroup.add(lokGlass);

  const lokRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1, 2.1, 4),
    assets.roofTileMat
  );
  lokRoof.rotation.y = Math.PI / 4;
  lokRoof.scale.set(9.1, 1, 5.2);
  lokRoof.position.y = 6.2;
  lokGroup.add(lokRoof);

  const lokSign = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 1.55, 0.3),
    assets.lokantaSignMat
  );
  lokSign.position.set(0, 4.65, 3.15);
  lokGroup.add(lokSign);

  const lokAwning = new THREE.Mesh(
    new THREE.BoxGeometry(12.4, 0.16, 2.5),
    assets.stripedAwningMat
  );
  lokAwning.position.set(0, 3.15, 4.15);
  lokAwning.rotation.x = 0.24;
  lokGroup.add(lokAwning);

  const valence = new THREE.Mesh(
    new THREE.BoxGeometry(12.4, 0.35, 0.08),
    materials.awningRed
  );
  valence.position.set(0, 2.72, 5.32);
  lokGroup.add(valence);

  scene.add(lokGroup);
  pushCollider(colliders, 20, -29, 12, 6.5, 6);

  // 3) Koyu Gri Cam Balkonlu Modern İş Merkezi (x=37, z=-33)
  buildModernDarkOfficeBuilding(scene, materials, colliders, assets);

  // 756. Sk. (Z ∈ [-59, -46]) ve 758. Sk. (X ∈ [46.5, 56.5]) koridorları AÇIK!
  // 4) 756. Sk. kuzeyindeki ticari blok (x=23, z=-74)
  addDetailedBuilding(
    scene,
    colliders,
    {
      w: 18,
      h: 16,
      d: 30,
      x: 23,
      z: -74,
      wallMat: materials.aptCream,
      facadeMat: assets.creamFacadeMat,
      floors: 3,
      hasShop: true,
      ledgeMat: materials.concrete,
      balconyFront: '-x',
      pitchedRoof: true,
      signMat: assets.esnafSignMats[2],
      addAcUnits: true,
    },
    materials,
    assets
  );

  // 5) Kuzeydoğu rampası üstündeki turuncu-sarı-krem apartman blokları
  addDetailedBuilding(
    scene,
    colliders,
    {
      w: 17,
      h: 22,
      d: 14,
      x: 65,
      z: -30,
      wallMat: materials.aptOrange,
      facadeMat: assets.orangeFacadeMat,
      floors: 5,
      hasShop: true,
      ledgeMat: materials.aptCream,
      balconyFront: '+z',
      pitchedRoof: true,
      signMat: assets.esnafSignMats[3],
      awningMat: materials.awningRed,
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
      h: 22,
      d: 14,
      x: 81.5,
      z: -30,
      wallMat: materials.aptYellow,
      facadeMat: assets.yellowFacadeMat,
      floors: 5,
      hasShop: true,
      ledgeMat: materials.whiteWall,
      balconyFront: '+z',
      pitchedRoof: true,
      signMat: assets.esnafSignMats[0],
      addAcUnits: true,
    },
    materials,
    assets
  );

  addDetailedBuilding(
    scene,
    colliders,
    {
      w: 17,
      h: 21,
      d: 14,
      x: 98,
      z: -30,
      wallMat: materials.aptCream,
      facadeMat: assets.creamFacadeMat,
      floors: 5,
      hasShop: true,
      ledgeMat: materials.concrete,
      balconyFront: '+z',
      pitchedRoof: true,
      signMat: assets.esnafSignMats[1],
      addAcUnits: true,
    },
    materials,
    assets
  );
}

function buildBazaarBlock(
  scene,
  colliders,
  w,
  h,
  d,
  x,
  z,
  frontDir,
  materials,
  assets,
  seedOffset = 0
) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const upperMats = [
    assets.bazaarUpperMat,
    assets.bazaarUpperMat,
    materials.concrete,
    materials.concrete,
    assets.bazaarUpperMat,
    assets.bazaarUpperMat,
  ];
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), upperMats);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const shopH = 3.8;
  const shopBase = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.14, shopH, d + 0.14),
    materials.shopDark
  );
  shopBase.position.y = shopH / 2;
  group.add(shopBase);

  const isX = frontDir === '+x' || frontDir === '-x';
  const dir = frontDir === '+x' || frontDir === '+z' ? 1 : -1;
  const span = isX ? d : w;
  const shopCount = Math.max(2, Math.round(span / 6.5));
  const unitSpan = span / shopCount;

  for (let i = 0; i < shopCount; i++) {
    const offset = -span / 2 + (i + 0.5) * unitSpan;
    const signMat =
      assets.esnafSignMats[(i + seedOffset) % assets.esnafSignMats.length];

    const vitrine = new THREE.Mesh(
      new THREE.BoxGeometry(
        isX ? 0.16 : unitSpan - 0.5,
        2.5,
        isX ? unitSpan - 0.5 : 0.16
      ),
      materials.darkGlass
    );
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(
        isX ? 0.24 : unitSpan - 0.35,
        0.95,
        isX ? unitSpan - 0.35 : 0.24
      ),
      signMat
    );
    const awningMat =
      (i + seedOffset) % 2 === 0 ? assets.stripedAwningMat : materials.awningRed;
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(
        isX ? 1.65 : unitSpan - 0.4,
        0.12,
        isX ? unitSpan - 0.4 : 1.65
      ),
      awningMat
    );

    const shutterCoverage = 0.36 + (((i * 3 + seedOffset) % 4) * 0.12); // %36 - %72 yarı kapalı paslı kepenk
    const shutterH = 2.5 * shutterCoverage;
    const shutter = new THREE.Mesh(
      new THREE.BoxGeometry(
        isX ? 0.08 : unitSpan - 0.56,
        shutterH,
        isX ? unitSpan - 0.56 : 0.08
      ),
      assets.shutterMat
    );
    const shutterLip = new THREE.Mesh(
      new THREE.BoxGeometry(
        isX ? 0.12 : unitSpan - 0.52,
        0.09,
        isX ? unitSpan - 0.52 : 0.12
      ),
      assets.anthraciteMat
    );

    if (isX) {
      vitrine.position.set(dir * (w / 2 + 0.1), 1.4, offset);
      shutter.position.set(dir * (w / 2 + 0.19), 2.65 - shutterH / 2, offset);
      shutterLip.position.set(dir * (w / 2 + 0.2), 2.65 - shutterH, offset);
      sign.position.set(dir * (w / 2 + 0.18), 3.35, offset);
      awning.position.set(dir * (w / 2 + 0.9), 2.75, offset);
      awning.rotation.z = -dir * 0.28;
    } else {
      vitrine.position.set(offset, 1.4, dir * (d / 2 + 0.1));
      shutter.position.set(offset, 2.65 - shutterH / 2, dir * (d / 2 + 0.19));
      shutterLip.position.set(offset, 2.65 - shutterH, dir * (d / 2 + 0.2));
      sign.position.set(offset, 3.35, dir * (d / 2 + 0.18));
      awning.position.set(offset, 2.75, dir * (d / 2 + 0.9));
      awning.rotation.x = dir * 0.28;
    }
    group.add(vitrine, shutter, shutterLip, sign, awning);
  }

  const parapet = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.3, 0.55, d + 0.3),
    materials.whiteWall
  );
  parapet.position.y = h + 0.275;
  group.add(parapet);

  scene.add(group);
  pushCollider(colliders, x, z, w, h, d);
}

export function buildNorthwestBazaar(scene, materials, colliders, assets) {
  const bazaarZs = [-38, -60, -82];
  bazaarZs.forEach((bz, idx) => {
    buildBazaarBlock(
      scene,
      colliders,
      14,
      8.4,
      20,
      -23,
      bz,
      '+x',
      materials,
      assets,
      idx * 2
    );
  });

  buildBazaarBlock(
    scene,
    colliders,
    40,
    8.4,
    13,
    -54,
    -30,
    '+z',
    materials,
    assets,
    1
  );

  // Bediüzzaman Caddesi üstüne gerili halatlar ve rüzgârda dalgalanan Türk bayrakları
  const wireZs = [-28, -42, -56, -70, -84];
  const flagsPerWire = 11;
  const flagGeo = new THREE.PlaneGeometry(1.05, 0.7);
  const freshAnchors = [];
  const weatheredAnchors = [];
  const dummy = new THREE.Object3D();

  for (const wz of wireZs) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-15.8, 8.6, wz),
      new THREE.Vector3(0, 7.25, wz),
      new THREE.Vector3(14.2, 8.6, wz)
    );
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 14, 0.028, 5, false),
      materials.lampMetal
    );
    scene.add(wire);

    for (let i = 0; i < flagsPerWire; i++) {
      const t = (i + 1) / (flagsPerWire + 1);
      const pt = curve.getPoint(t);
      const tangent = curve.getTangent(t);
      const anchor = {
        x: pt.x,
        y: pt.y - 0.38,
        z: pt.z,
        baseRotZ: Math.atan2(tangent.y, tangent.x) * 0.35,
        phase: i * 1.15 + wz * 0.18,
        speed: 2.2 + ((i * 7 + Math.abs(wz)) % 5) * 0.28,
      };
      if ((i + Math.abs(wz)) % 5 === 0) weatheredAnchors.push(anchor);
      else freshAnchors.push(anchor);
    }
  }

  const freshFlags = new THREE.InstancedMesh(flagGeo, assets.flagMat, freshAnchors.length);
  const weatheredFlags = new THREE.InstancedMesh(
    flagGeo,
    assets.weatheredFlagMat,
    weatheredAnchors.length
  );
  scene.add(freshFlags, weatheredFlags);

  function syncFlags(instMesh, anchors, time) {
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const swayX = Math.sin(time * a.speed + a.phase) * 0.18 + 0.08;
      const flutterY = Math.cos(time * (a.speed * 1.45) + a.phase * 1.3) * 0.11;
      dummy.position.set(a.x, a.y, a.z);
      dummy.rotation.set(swayX, flutterY, a.baseRotZ);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instMesh.setMatrixAt(i, dummy.matrix);
    }
    instMesh.instanceMatrix.needsUpdate = true;
  }

  syncFlags(freshFlags, freshAnchors, 0);
  syncFlags(weatheredFlags, weatheredAnchors, 0);

  let elapsed = 0;
  return {
    update(dt) {
      elapsed += dt;
      syncFlags(freshFlags, freshAnchors, elapsed);
      syncFlags(weatheredFlags, weatheredAnchors, elapsed);
    },
  };
}
