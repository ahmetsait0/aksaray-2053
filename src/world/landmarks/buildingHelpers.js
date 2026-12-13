import * as THREE from 'three';

export function pushCollider(colliders, x, z, w, h, d) {
  colliders.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minY: 0,
    maxY: h,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  });
}

/**
 * Balkonlu, parapetli, çatılı ve zemin kat dükkanlı detaylı bina üretici.
 */
export function addDetailedBuilding(scene, colliders, cfg, materials, assets) {
  const {
    w,
    h,
    d,
    x,
    z,
    wallMat,
    facadeMat = null,
    floors = 4,
    hasShop = false,
    shopMat = materials.shopDark,
    ledgeMat = materials.concrete,
    balconyFront = null,
    pitchedRoof = false,
    signMat = null,
    awningMat = null,
    cornerStrips = false,
    addAcUnits = false,
  } = cfg;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  let bodyMat = wallMat;
  if (facadeMat) {
    bodyMat = [
      facadeMat,
      facadeMat,
      materials.concrete,
      materials.concrete,
      facadeMat,
      facadeMat,
    ];
  }
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  if (cornerStrips) {
    const stripGeo = new THREE.BoxGeometry(1.1, h + 0.1, 1.1);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const strip = new THREE.Mesh(stripGeo, materials.whiteWall);
        strip.position.set(sx * (w / 2 - 0.45), h / 2, sz * (d / 2 - 0.45));
        group.add(strip);
      }
    }
  }

  const shopH = hasShop ? Math.min(4.0, h * 0.36) : 0;
  if (hasShop) {
    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.16, shopH, d + 0.16),
      shopMat
    );
    shop.position.y = shopH / 2;
    group.add(shop);

    const vitrine = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.22, shopH * 0.62, d + 0.22),
      materials.darkGlass
    );
    vitrine.position.y = shopH * 0.38;
    group.add(vitrine);

    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.36, 0.32, d + 0.36),
      ledgeMat
    );
    cornice.position.y = shopH + 0.12;
    group.add(cornice);

    if (signMat && balconyFront) {
      const isZ = balconyFront === '+z' || balconyFront === '-z';
      const dir = balconyFront === '+z' || balconyFront === '+x' ? 1 : -1;
      const span = (isZ ? w : d) * 0.84;
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(isZ ? span : 0.22, 0.95, isZ ? 0.22 : span),
        signMat
      );
      if (isZ) sign.position.set(0, shopH - 0.48, dir * (d / 2 + 0.2));
      else sign.position.set(dir * (w / 2 + 0.2), shopH - 0.48, 0);
      group.add(sign);

      if (awningMat) {
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(isZ ? span : 1.8, 0.14, isZ ? 1.8 : span),
          awningMat
        );
        if (isZ) {
          awning.position.set(0, shopH - 1.15, dir * (d / 2 + 0.95));
          awning.rotation.x = dir * 0.28;
        } else {
          awning.position.set(dir * (w / 2 + 0.95), shopH - 1.15, 0);
          awning.rotation.z = -dir * 0.28;
        }
        group.add(awning);
      }
    }
  }

  if (floors > 0) {
    const startY = hasShop ? shopH + 0.6 : 2.2;
    const step = (h - startY - 0.8) / floors;
    const acPlacements = [];

    for (let i = 0; i < floors; i++) {
      const floorY = startY + i * step;

      if (ledgeMat) {
        const ledge = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.28, 0.18, d + 0.28),
          ledgeMat
        );
        ledge.position.y = floorY;
        group.add(ledge);
      }

      if (balconyFront) {
        const isZ = balconyFront === '+z' || balconyFront === '-z';
        const dir = balconyFront === '+z' || balconyFront === '+x' ? 1 : -1;
        const faceSpan = isZ ? w : d;
        const count = Math.max(2, Math.floor(faceSpan / 6.5));
        const bWidth = (faceSpan - 2.4) / count - 1.0;

        for (let b = 0; b < count; b++) {
          const offset =
            -faceSpan / 2 + 1.2 + (b + 0.5) * ((faceSpan - 2.4) / count);

          const slab = new THREE.Mesh(
            new THREE.BoxGeometry(
              isZ ? bWidth : 1.15,
              0.2,
              isZ ? 1.15 : bWidth
            ),
            ledgeMat || materials.concrete
          );
          const rail = new THREE.Mesh(
            new THREE.BoxGeometry(
              isZ ? bWidth : 0.08,
              0.92,
              isZ ? 0.08 : bWidth
            ),
            assets.balconyGlassMat
          );
          const topBar = new THREE.Mesh(
            new THREE.BoxGeometry(
              isZ ? bWidth + 0.06 : 0.12,
              0.07,
              isZ ? 0.12 : bWidth + 0.06
            ),
            assets.metalRailMat
          );

          if (isZ) {
            slab.position.set(offset, floorY + 0.05, dir * (d / 2 + 0.55));
            rail.position.set(offset, floorY + 0.6, dir * (d / 2 + 1.06));
            topBar.position.set(offset, floorY + 1.08, dir * (d / 2 + 1.06));
          } else {
            slab.position.set(dir * (w / 2 + 0.55), floorY + 0.05, offset);
            rail.position.set(dir * (w / 2 + 1.06), floorY + 0.6, offset);
            topBar.position.set(dir * (w / 2 + 1.06), floorY + 1.08, offset);
          }
          group.add(slab, rail, topBar);

          if (addAcUnits && (i + b) % 2 === 0) {
            const acOffset = offset + (b % 2 === 0 ? 1 : -1) * (bWidth * 0.34);
            if (isZ) {
              acPlacements.push({
                x: acOffset,
                y: floorY + 1.45,
                z: dir * (d / 2 + 0.2),
                rotY: dir > 0 ? 0 : Math.PI,
              });
            } else {
              acPlacements.push({
                x: dir * (w / 2 + 0.2),
                y: floorY + 1.45,
                z: acOffset,
                rotY: dir > 0 ? Math.PI / 2 : -Math.PI / 2,
              });
            }
          }
        }
      }
    }

    if (acPlacements.length > 0) {
      const acGeo = new THREE.BoxGeometry(0.75, 0.55, 0.36);
      const acInst = new THREE.InstancedMesh(acGeo, assets.acUnitMat, acPlacements.length);
      const dummy = new THREE.Object3D();
      acPlacements.forEach((p, idx) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.updateMatrix();
        acInst.setMatrixAt(idx, dummy.matrix);
      });
      acInst.instanceMatrix.needsUpdate = true;
      group.add(acInst);
    }
  }

  const parapetH = 0.65;
  const pFront = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.25, parapetH, 0.35),
    ledgeMat || materials.concrete
  );
  pFront.position.set(0, h + parapetH / 2, d / 2);
  const pBack = pFront.clone();
  pBack.position.z = -d / 2;
  const pLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, parapetH, d + 0.25),
    ledgeMat || materials.concrete
  );
  pLeft.position.set(-w / 2, h + parapetH / 2, 0);
  const pRight = pLeft.clone();
  pRight.position.x = w / 2;
  group.add(pFront, pBack, pLeft, pRight);

  if (pitchedRoof) {
    const roofH = Math.min(2.6, Math.min(w, d) * 0.18);
    const roofGeo = new THREE.ConeGeometry(1, roofH, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, assets.roofTileMat);
    roof.scale.set(w * 0.72, 1, d * 0.72);
    roof.position.y = h + roofH / 2 + 0.15;
    roof.castShadow = true;
    group.add(roof);

    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 1.35, 0.65),
      materials.concrete
    );
    chimney.position.set(w * 0.18, h + roofH * 0.55 + 0.5, -d * 0.14);
    group.add(chimney);

    const tvMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.04, 2.2, 5),
      assets.metalRailMat
    );
    tvMast.position.set(-w * 0.22, h + roofH * 0.45 + 1.1, d * 0.12);
    group.add(tvMast);
  } else {
    const penthouse = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(4.2, w * 0.32), 2.1, Math.min(3.8, d * 0.32)),
      materials.concrete
    );
    penthouse.position.set(0, h + 1.05, 0);
    group.add(penthouse);

    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 1.4, 8),
      assets.metalRailMat
    );
    tank.position.set(w * 0.22, h + 0.75, -d * 0.2);
    group.add(tank);
  }

  scene.add(group);
  pushCollider(colliders, x, z, w, h, d);
  return group;
}

/** Kırmızı tuğlalı binanın çatısındaki baz istasyonu direği + Türk bayrağı */
export function addRooftopTelecomMast(scene, x, baseY, z, materials, assets) {
  const mast = new THREE.Group();
  mast.position.set(x, baseY, z);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.26, 7.2, 6),
    assets.metalRailMat
  );
  pole.position.y = 3.6;
  mast.add(pole);

  const antGeo = new THREE.BoxGeometry(0.28, 1.75, 0.18);
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const panel = new THREE.Mesh(antGeo, assets.acUnitMat);
    panel.position.set(Math.cos(ang) * 0.55, 5.8, Math.sin(ang) * 0.55);
    panel.rotation.y = -ang;
    mast.add(panel);
  }

  const dish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.18, 0.22, 12),
    assets.acUnitMat
  );
  dish.rotation.x = Math.PI / 2;
  dish.position.set(0.35, 3.8, 0.35);
  mast.add(dish);

  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 6.2, 6),
    assets.metalRailMat
  );
  flagPole.position.set(-2.4, 3.1, 1.5);
  mast.add(flagPole);

  const bigFlag = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.1),
    assets.flagMat
  );
  bigFlag.position.set(-0.85, 5.1, 1.5);
  bigFlag.rotation.y = 0.25;
  mast.add(bigFlag);

  scene.add(mast);
}
