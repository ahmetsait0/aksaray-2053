import { createLandmarkAssets } from './landmarks/textures.js';
import {
  buildCylindricalTower,
  buildSelcukluArchAndPark,
} from './landmarks/southSector.js';
import {
  buildNorthAndNortheast,
  buildNorthwestBazaar,
} from './landmarks/northSector.js';

/**
 * Aksaray Kavşağı çevresindeki 4 ana bölgeyi, 2053 ikonik yapılarını ve animasyonlu detayları kurar.
 */
export function buildBuildings(scene, materials, colliders, maxAnisotropy = 8) {
  const assets = createLandmarkAssets(materials, maxAnisotropy);

  const tower = buildCylindricalTower(scene, materials, colliders, assets);
  buildSelcukluArchAndPark(scene, materials, colliders, assets);
  buildNorthAndNortheast(scene, materials, colliders, assets);
  const bazaar = buildNorthwestBazaar(scene, materials, colliders, assets);

  return {
    update(dt) {
      tower?.update?.(dt);
      bazaar?.update?.(dt);
    },
  };
}
