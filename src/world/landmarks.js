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
 * Aksaray Kavşağı çevresindeki 4 ana bölgeyi ve ikonik yapıları detaylı inşa eder.
 */
export function buildLandmarks(scene, materials, colliders) {
  const assets = createLandmarkAssets(materials);

  buildCylindricalTower(scene, materials, colliders, assets);
  buildSelcukluArchAndPark(scene, materials, colliders, assets);
  buildNorthAndNortheast(scene, materials, colliders, assets);
  buildNorthwestBazaar(scene, materials, colliders, assets);
}
