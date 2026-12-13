import * as THREE from 'three';
import { applyPlanarWorldUVs, applyRingCurbUVs } from './textures.js';

export const CENTER_ISLAND_RADIUS = 9.0;
export const CENTER_ISLAND_HEIGHT = 0.22;

function createStarGeometry() {
  const shape = new THREE.Shape();
  const outerR = 0.42;
  const innerR = 0.17;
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
  const holeOuter = 0.27;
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

function addCurvedStarLamp(
  scene,
  materials,
  colliders,
  poleGeo,
  starGeo,
  x,
  yBase,
  z,
  yaw
) {
  const group = new THREE.Group();
  group.position.set(x, yBase, z);
  group.rotation.y = yaw;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.45, 10),
    materials.lampMetal
  );
  base.position.y = 0.225;
  base.castShadow = true;
  group.add(base);

  const pole = new THREE.Mesh(poleGeo, materials.lampMetal);
  pole.castShadow = true;
  group.add(pole);

  const star = new THREE.Mesh(starGeo, materials.starGlow);
  star.position.set(2.05, 7.6, -0.04);
  star.rotation.z = -0.25;
  group.add(star);

  const fixture = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.1, 0.22),
    materials.starGlow
  );
  fixture.position.set(1.85, 7.22, 0);
  group.add(fixture);

  scene.add(group);

  colliders.push({
    minX: x - 0.2,
    maxX: x + 0.2,
    minY: yBase,
    maxY: yBase + 4.0,
    minZ: z - 0.2,
    maxZ: z + 0.2,
  });
}

/**
 * Kavşak merkezindeki (0, 0, 0) kaldırım adasını (gizli şaft boşluklu) ve kavisli yıldızlı lambaları kurar.
 */
export function buildCenterIsland(scene, materials, colliders, shaftHole = null) {
  // Dış koyu bordür halkası (ortası boş halka)
  const curbShape = new THREE.Shape();
  curbShape.absarc(0, 0, CENTER_ISLAND_RADIUS + 0.2, 0, Math.PI * 2, false);
  const curbInner = new THREE.Path();
  curbInner.absarc(0, 0, CENTER_ISLAND_RADIUS - 0.35, 0, Math.PI * 2, true);
  curbShape.holes.push(curbInner);
  const curbGeo = new THREE.ExtrudeGeometry(curbShape, {
    depth: CENTER_ISLAND_HEIGHT,
    bevelEnabled: false,
    curveSegments: 36,
  });
  curbGeo.rotateX(-Math.PI / 2);
  applyRingCurbUVs(curbGeo, CENTER_ISLAND_RADIUS, 2.4);
  const curbRing = new THREE.Mesh(curbGeo, materials.curbPainted);
  curbRing.receiveShadow = true;
  scene.add(curbRing);

  // İç parke taşlı platform (bakım şaftı boşluğu oyulmuş)
  const platShape = new THREE.Shape();
  platShape.absarc(0, 0, CENTER_ISLAND_RADIUS - 0.32, 0, Math.PI * 2, false);
  if (shaftHole) {
    const hole = new THREE.Path();
    hole.moveTo(shaftHole.minX, -shaftHole.maxZ);
    hole.lineTo(shaftHole.minX, -shaftHole.minZ);
    hole.lineTo(shaftHole.maxX, -shaftHole.minZ);
    hole.lineTo(shaftHole.maxX, -shaftHole.maxZ);
    hole.closePath();
    platShape.holes.push(hole);
  }
  const platGeo = new THREE.ExtrudeGeometry(platShape, {
    depth: CENTER_ISLAND_HEIGHT,
    bevelEnabled: false,
    curveSegments: 36,
  });
  platGeo.rotateX(-Math.PI / 2);
  applyPlanarWorldUVs(platGeo, 3.2, 3.2);
  const platform = new THREE.Mesh(platGeo, materials.sidewalk);
  platform.receiveShadow = true;
  scene.add(platform);

  // Paylaşılan kavisli direk ve yıldız geometrileri
  const poleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.3, 0),
    new THREE.Vector3(0.15, 3.2, 0),
    new THREE.Vector3(0.85, 5.9, 0),
    new THREE.Vector3(1.95, 7.45, 0),
  ]);
  const poleGeo = new THREE.TubeGeometry(poleCurve, 14, 0.085, 8, false);
  const starGeo = createStarGeometry();

  // Ada çevresinde 4 adet kavisli yıldızlı sokak lambası
  const islandAngles = [
    Math.PI * 0.25,
    Math.PI * 0.75,
    Math.PI * 1.25,
    Math.PI * 1.75,
  ];
  for (const angle of islandAngles) {
    const r = CENTER_ISLAND_RADIUS - 0.85;
    const lx = Math.cos(angle) * r;
    const lz = Math.sin(angle) * r;
    // Dışa doğru zarif eğim
    const yaw = -angle;
    addCurvedStarLamp(
      scene,
      materials,
      colliders,
      poleGeo,
      starGeo,
      lx,
      CENTER_ISLAND_HEIGHT,
      lz,
      yaw
    );
  }

  // Kaldırım köşelerinde 2 adet destekleyici yıldızlı lamba
  addCurvedStarLamp(
    scene,
    materials,
    colliders,
    poleGeo,
    starGeo,
    -24,
    0,
    -19.5,
    -Math.PI / 4
  );
  addCurvedStarLamp(
    scene,
    materials,
    colliders,
    poleGeo,
    starGeo,
    24,
    0,
    19.5,
    (3 * Math.PI) / 4
  );
}
