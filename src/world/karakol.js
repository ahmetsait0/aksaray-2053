import * as THREE from 'three';
import { createTurkishFlagTexture } from './landmarks/textures.js';

export const KARAKOL_CONFIG = {
  halfSize: 5.2,
  wallThickness: 0.4,
  floorY: 0.22,
  roofBottomY: 3.52,
  roofY: 3.82,
  stairBounds: { minX: 2.65, maxX: 4.85, minZ: -2.75, maxZ: 3.6 },
  stairTopZ: -2.15,
};

function addBox(scene, colliders, minX, maxX, minY, maxY, minZ, maxZ, mat, addCollider = true) {
  const w = maxX - minX;
  const h = maxY - minY;
  const d = maxZ - minZ;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (addCollider) {
    colliders.push({ minX, maxX, minY, maxY, minZ, maxZ });
  }
  return mesh;
}

function addWindowSpan(scene, colliders, wallMat, trimMat, axis, fixedPos, t0, t1, y0, yTop) {
  const sillTop = y0 + 1.1;
  const lintelBottom = y0 + 2.23;
  const halfT = KARAKOL_CONFIG.wallThickness / 2;

  const makeBox = (a0, a1, b0, b1, m, col = true) => {
    if (axis === 'z') {
      addBox(scene, colliders, fixedPos - halfT, fixedPos + halfT, b0, b1, a0, a1, m, col);
    } else {
      addBox(scene, colliders, a0, a1, b0, b1, fixedPos - halfT, fixedPos + halfT, m, col);
    }
  };

  makeBox(t0, t1, y0, sillTop, wallMat, true);
  makeBox(t0, t1, lintelBottom, yTop, wallMat, true);
  // İnce metal mazgal çerçevesi
  makeBox(t0, t0 + 0.08, sillTop, lintelBottom, trimMat, false);
  makeBox(t1 - 0.08, t1, sillTop, lintelBottom, trimMat, false);
  makeBox(t0, t1, sillTop, sillTop + 0.06, trimMat, false);
}

function buildMonument(scene, materials, colliders, x, yBase, z) {
  const group = new THREE.Group();
  group.position.set(x, yBase, z);

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.05, 0.72, 8),
    materials.concrete
  );
  pedestal.position.y = 0.36;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  // 3 kollu kavisli Aksaray anıt kolları (120 derece arayla)
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.45, 0.65, Math.sin(ang) * 0.45),
      new THREE.Vector3(Math.cos(ang) * 1.15, 2.7, Math.sin(ang) * 1.15),
      new THREE.Vector3(Math.cos(ang) * 0.78, 4.6, Math.sin(ang) * 0.78),
      new THREE.Vector3(Math.cos(ang) * 0.14, 5.85, Math.sin(ang) * 0.14),
    ]);
    const arm = new THREE.Mesh(
      new THREE.TubeGeometry(armCurve, 14, 0.11, 8, false),
      materials.lampMetal
    );
    arm.castShadow = true;
    group.add(arm);
  }

  // Üst merkezde ay-yıldızlı alem
  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.075, 8, 20, Math.PI * 1.45),
    materials.starGlow
  );
  crescent.position.set(0, 6.25, 0);
  crescent.rotation.z = Math.PI * 0.65;
  group.add(crescent);

  const starCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    materials.starGlow
  );
  starCore.position.set(0.24, 6.32, 0);
  group.add(starCore);

  scene.add(group);
  colliders.push({
    minX: x - 0.95,
    maxX: x + 0.95,
    minY: yBase,
    maxY: yBase + 3.2,
    minZ: z - 0.95,
    maxZ: z + 0.95,
  });
}

function buildRoofSandbags(scene, colliders, roofY, sandbagMat, postMat) {
  const half = KARAKOL_CONFIG.halfSize;
  const bagGeo = new THREE.BoxGeometry(0.76, 0.3, 0.44);
  const placements = [];

  for (let row = 0; row < 3; row++) {
    const y = roofY + 0.15 + row * 0.29;
    const offset = row % 2 === 0 ? 0 : 0.36;
    for (let t = -4.2 + offset; t <= 4.2; t += 0.8) {
      placements.push({ x: t, y, z: -(half - 0.25), rotY: 0 });
      placements.push({ x: t, y, z: half - 0.25, rotY: 0 });
      placements.push({ x: -(half - 0.25), y, z: t, rotY: Math.PI / 2 });
      placements.push({ x: half - 0.25, y, z: t, rotY: Math.PI / 2 });
    }
  }

  const bags = new THREE.InstancedMesh(bagGeo, sandbagMat, placements.length);
  bags.castShadow = true;
  bags.receiveShadow = true;
  const dummy = new THREE.Object3D();
  placements.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.updateMatrix();
    bags.setMatrixAt(i, dummy.matrix);
  });
  bags.instanceMatrix.needsUpdate = true;
  scene.add(bags);

  // Köşe beton babalar ve çatı korkuluk çarpışmaları (düşmeyi önler)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(
        scene,
        colliders,
        sx * 4.95 - 0.3,
        sx * 4.95 + 0.3,
        roofY,
        roofY + 1.15,
        sz * 4.95 - 0.3,
        sz * 4.95 + 0.3,
        postMat,
        false
      );
    }
  }
  colliders.push({ minX: -half, maxX: half, minY: roofY, maxY: roofY + 1.9, minZ: -half, maxZ: -half + 0.55 });
  colliders.push({ minX: -half, maxX: half, minY: roofY, maxY: roofY + 1.9, minZ: half - 0.55, maxZ: half });
  colliders.push({ minX: -half, maxX: -half + 0.55, minY: roofY, maxY: roofY + 1.9, minZ: -half, maxZ: half });
  colliders.push({ minX: half - 0.55, maxX: half, minY: roofY, maxY: roofY + 1.9, minZ: -half, maxZ: half });
}

function buildHescoBarriers(scene, colliders, yBase, hescoMat, trimMat) {
  const coords = [
    [-6.3, -2.8], [-6.3, -4.1], [-3.2, -6.3], [-4.5, -6.3],
    [3.4, -6.3], [4.7, -6.3], [6.3, -2.8], [6.3, -4.1],
    [6.3, 2.8], [6.3, 4.1], [3.2, 6.3], [4.5, 6.3],
    [-6.3, 2.8], [-6.3, 4.1], [-3.2, 6.3], [-4.5, 6.3],
  ];

  const blockGeo = new THREE.BoxGeometry(1.18, 1.24, 1.18);
  const capGeo = new THREE.BoxGeometry(1.22, 0.1, 1.22);
  const blocks = new THREE.InstancedMesh(blockGeo, hescoMat, coords.length);
  const caps = new THREE.InstancedMesh(capGeo, trimMat, coords.length);
  blocks.castShadow = true;
  blocks.receiveShadow = true;

  const dummy = new THREE.Object3D();
  coords.forEach(([hx, hz], i) => {
    dummy.position.set(hx, yBase + 0.62, hz);
    dummy.updateMatrix();
    blocks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(hx, yBase + 1.22, hz);
    dummy.updateMatrix();
    caps.setMatrixAt(i, dummy.matrix);

    colliders.push({
      minX: hx - 0.6,
      maxX: hx + 0.6,
      minY: yBase,
      maxY: yBase + 1.32,
      minZ: hz - 0.6,
      maxZ: hz + 0.6,
    });
  });
  blocks.instanceMatrix.needsUpdate = true;
  caps.instanceMatrix.needsUpdate = true;
  scene.add(blocks, caps);
}

/**
 * Merkez adadaki 2 katlı Uzman Çavuş Karakolunu, 3 kollu anıtı ve çatı mevziisini kurar.
 */
export function buildKarakol(scene, materials, colliders) {
  const { floorY, roofBottomY, roofY, stairBounds } = KARAKOL_CONFIG;
  const wallMat = materials.concrete;
  const trimMat = materials.darkBuilding;

  const hescoMat = new THREE.MeshStandardMaterial({
    color: 0x9c8b68,
    roughness: 0.9,
    metalness: 0.05,
  });
  const sandbagMat = new THREE.MeshStandardMaterial({
    color: 0x7a7052,
    roughness: 0.92,
    metalness: 0.02,
  });
  const crateMat = new THREE.MeshStandardMaterial({
    color: 0x45533a,
    roughness: 0.8,
    metalness: 0.15,
  });
  const flagMat = new THREE.MeshStandardMaterial({
    map: createTurkishFlagTexture(),
    side: THREE.DoubleSide,
    roughness: 0.65,
  });

  // 1. Zemin Kat Duvarları (2 geniş kapı: Batı X=-5 ve Kuzey Z=-5; 4 yön ateş mazgalları)
  // Batı duvarı (X = -5.0)
  addBox(scene, colliders, -5.2, -4.8, floorY, roofBottomY, -5.2, -4.2, wallMat);
  addWindowSpan(scene, colliders, wallMat, trimMat, 'z', -5.0, -4.2, -1.9, floorY, roofBottomY);
  addBox(scene, colliders, -5.2, -4.8, floorY, roofBottomY, -1.9, -1.2, wallMat);
  addBox(scene, colliders, -5.2, -4.8, floorY + 2.7, roofBottomY, -1.2, 1.2, wallMat); // Kapı #1 üstü
  addBox(scene, colliders, -5.2, -4.8, floorY, roofBottomY, 1.2, 1.9, wallMat);
  addWindowSpan(scene, colliders, wallMat, trimMat, 'z', -5.0, 1.9, 4.2, floorY, roofBottomY);
  addBox(scene, colliders, -5.2, -4.8, floorY, roofBottomY, 4.2, 5.2, wallMat);

  // Kuzey duvarı (Z = -5.0)
  addWindowSpan(scene, colliders, wallMat, trimMat, 'x', -5.0, -4.8, -1.3, floorY, roofBottomY);
  addBox(scene, colliders, -1.3, -0.6, floorY, roofBottomY, -5.2, -4.8, wallMat);
  addBox(scene, colliders, -0.6, 1.8, floorY + 2.7, roofBottomY, -5.2, -4.8, wallMat); // Kapı #2 üstü
  addBox(scene, colliders, 1.8, 2.4, floorY, roofBottomY, -5.2, -4.8, wallMat);
  addWindowSpan(scene, colliders, wallMat, trimMat, 'x', -5.0, 2.4, 4.8, floorY, roofBottomY);

  // Doğu duvarı (X = +5.0)
  addBox(scene, colliders, 4.8, 5.2, floorY, roofBottomY, -5.2, -4.0, wallMat);
  addWindowSpan(scene, colliders, wallMat, trimMat, 'z', 5.0, -4.0, -1.2, floorY, roofBottomY);
  addBox(scene, colliders, 4.8, 5.2, floorY, roofBottomY, -1.2, 1.2, wallMat);
  addWindowSpan(scene, colliders, wallMat, trimMat, 'z', 5.0, 1.2, 4.0, floorY, roofBottomY);
  addBox(scene, colliders, 4.8, 5.2, floorY, roofBottomY, 4.0, 5.2, wallMat);

  // Güney duvarı (Z = +5.0)
  addWindowSpan(scene, colliders, wallMat, trimMat, 'x', 5.0, -4.8, -1.0, floorY, roofBottomY);
  addBox(scene, colliders, -1.0, 1.0, floorY, roofBottomY, 4.8, 5.2, wallMat);
  addWindowSpan(scene, colliders, wallMat, trimMat, 'x', 5.0, 1.0, 4.8, floorY, roofBottomY);

  // 2. Çatı Döşemesi (merdiven boşluğu açık bırakılarak bölündü)
  const addRoofSlab = (x0, x1, z0, z1) => {
    addBox(scene, colliders, x0, x1, roofBottomY, roofY, z0, z1, wallMat, false);
    colliders.push({
      minX: x0,
      maxX: x1,
      minY: roofBottomY,
      maxY: roofY - 0.06,
      minZ: z0,
      maxZ: z1,
    });
  };
  addRoofSlab(-5.2, stairBounds.minX, -5.2, 5.2);
  addRoofSlab(stairBounds.minX, 5.2, -5.2, stairBounds.minZ);
  addRoofSlab(stairBounds.minX, 5.2, stairBounds.maxZ, 5.2);
  addRoofSlab(stairBounds.maxX, 5.2, stairBounds.minZ, stairBounds.maxZ);

  // 3. İç Çatı Merdiveni (Z = +3.6 -> -2.15, üst sahanlık -2.75'e kadar düz)
  const { stairTopZ } = KARAKOL_CONFIG;
  const steps = 16;
  const spanZ = stairBounds.maxZ - stairTopZ;
  const totalRise = roofY - floorY;
  const stepD = spanZ / steps;
  const stepH = totalRise / steps;
  const stepGeo = new THREE.BoxGeometry(2.0, stepH, stepD + 0.04);
  const stairMesh = new THREE.InstancedMesh(stepGeo, materials.curb, steps);
  stairMesh.castShadow = true;
  stairMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < steps; i++) {
    const sy = floorY + (i + 0.5) * stepH;
    const sz = stairBounds.maxZ - (i + 0.5) * stepD;
    dummy.position.set(3.75, sy, sz);
    dummy.updateMatrix();
    stairMesh.setMatrixAt(i, dummy.matrix);
  }
  stairMesh.instanceMatrix.needsUpdate = true;
  scene.add(stairMesh);

  // Üst merdiven sahanlığı (çatı döşemesiyle takılmadan birleşim)
  addBox(scene, colliders, 2.75, 4.75, roofBottomY, roofY, stairBounds.minZ, stairTopZ, wallMat, false);

  // Merdiven yan korkuluğu (alt giriş Z > 1.8 serbest; çatı boşluğu kenarı kapalı)
  addBox(scene, colliders, 2.58, 2.7, floorY + 1.5, roofY + 1.9, stairBounds.minZ, 1.8, materials.lampMetal, true);
  addBox(scene, colliders, 2.58, 2.7, roofY, roofY + 1.9, stairBounds.minZ, stairBounds.maxZ, materials.lampMetal, true);
  addBox(scene, colliders, stairBounds.minX, stairBounds.maxX, roofY, roofY + 1.9, stairBounds.maxZ, stairBounds.maxZ + 0.12, materials.lampMetal, true);

  // 4. Çatı 360° Kum Torbası Siperi + Türk Bayrağı Direği
  buildRoofSandbags(scene, colliders, roofY, sandbagMat, materials.curb);

  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.08, 6.2, 8),
    materials.lampMetal
  );
  flagPole.position.set(-4.35, roofY + 3.1, -4.35);
  flagPole.castShadow = true;
  scene.add(flagPole);

  const flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.85), flagMat);
  flagMesh.position.set(-2.95, roofY + 5.2, -4.35);
  scene.add(flagMesh);

  // 5. Dış HESCO Bariyerleri, Komuta Masası/Cephane ve 3 Kollu Anıt
  buildHescoBarriers(scene, colliders, floorY, hescoMat, trimMat);
  buildMonument(scene, materials, colliders, 0, floorY, 7.0);

  // Güneybatı iç köşede komuta masası ve mühimmat kasaları
  addBox(scene, colliders, -4.55, -2.85, floorY, floorY + 0.88, 2.6, 3.6, trimMat, true);
  addBox(scene, colliders, -2.55, -1.65, floorY, floorY + 0.65, 3.7, 4.5, crateMat, true);
  addBox(scene, colliders, -4.45, -3.55, floorY, floorY + 0.65, 3.75, 4.55, crateMat, true);

  // Karakol içi sıcak komuta aydınlatması (1 gölgesiz PointLight)
  const interiorLight = new THREE.PointLight(0xffdfb0, 14, 14, 1.7);
  interiorLight.position.set(0, 3.1, 0);
  scene.add(interiorLight);

  function getGroundHeight(x, z, currentY = 0) {
    // İç merdiven eğimi (hem inerken hem çıkarken kesintisiz)
    if (
      currentY >= -0.35 &&
      x >= stairBounds.minX &&
      x <= stairBounds.maxX &&
      z >= stairBounds.minZ - 0.1 &&
      z <= stairBounds.maxZ + 0.1
    ) {
      const t = Math.max(0, Math.min(1, (stairBounds.maxZ - z) / (stairBounds.maxZ - stairTopZ)));
      return floorY + t * (roofY - floorY);
    }

    // Çatı mevziisi (merdiven boşluğu hariç)
    if (
      currentY >= 2.6 &&
      x >= -5.2 &&
      x <= 5.2 &&
      z >= -5.2 &&
      z <= 5.2
    ) {
      const inStairwell =
        x >= stairBounds.minX &&
        x <= stairBounds.maxX &&
        z >= stairBounds.minZ &&
        z <= stairBounds.maxZ;
      if (!inStairwell) {
        return roofY;
      }
    }
    return null;
  }

  return {
    getGroundHeight,
  };
}
