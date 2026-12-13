import * as THREE from 'three';
import { applyPlanarWorldUVs, applyRingCurbUVs } from './textures.js';

export const CENTER_ISLAND_RADIUS = 9.0;
export const CENTER_ISLAND_HEIGHT = 0.22;

/**
 * Kavşak merkezindeki (0, 0, 0) kaldırım adasını (gizli şaft boşluklu, parke taşlı ve kırmızı-beyaz bordürlü) kurar.
 */
export function buildCenterIsland(scene, materials, _colliders, shaftHole = null) {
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
}
