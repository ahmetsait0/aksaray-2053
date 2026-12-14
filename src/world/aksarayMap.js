import * as THREE from 'three';
import { createWorldMaterials } from './materials.js';
import {
  buildIntersection,
  getUnderpassGroundHeight,
} from './intersection.js';
import {
  buildCenterIsland,
  CENTER_ISLAND_HEIGHT,
  CENTER_ISLAND_RADIUS,
} from './centerIsland.js';
import { buildBuildings } from './buildings.js';
import { buildStreetFurniture } from './streetFurniture.js';
import { buildKarakol } from './karakol.js';
import { buildOutpostDetails } from './outpost.js';
import { buildEnvironmentProps } from './props.js';
import { buildSecretHatch, SHAFT_BOUNDS } from './secretHatch.js';
import { buildSupplyStations } from './supplyStations.js';
import { buildBoundaries, MAP_BOUNDS } from './boundaries.js';
import { batchStaticGroup } from './staticBatcher.js';

/**
 * Aksaray Atatürk Bulvarı & Bediüzzaman Caddesi Kavşağı haritasını,
 * merkez adadaki Uzman Çavuş Karakolunu, sınır barikatlarını ve gizli altgeçit bölmesini birleştirir.
 */
export function createAksarayMap(scene, gameState, { maxAnisotropy = 8 } = {}) {
  const colliders = [];
  const materials = createWorldMaterials(maxAnisotropy);

  const intersection = buildIntersection(
    scene,
    materials,
    colliders,
    SHAFT_BOUNDS,
    maxAnisotropy
  );
  buildCenterIsland(scene, materials, colliders, SHAFT_BOUNDS);
  const buildingsGroup = new THREE.Group();
  buildingsGroup.name = 'buildings_static';
  scene.add(buildingsGroup);
  const buildings = buildBuildings(buildingsGroup, materials, colliders, maxAnisotropy);
  batchStaticGroup(buildingsGroup);

  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'street_furniture_static';
  scene.add(furnitureGroup);
  const streetFurniture = buildStreetFurniture(furnitureGroup, materials, colliders, {
    centerIslandRadius: CENTER_ISLAND_RADIUS,
    centerIslandHeight: CENTER_ISLAND_HEIGHT,
    getUnderpassGroundHeight,
  });
  batchStaticGroup(furnitureGroup);

  const karakolGroup = new THREE.Group();
  karakolGroup.name = 'karakol_static';
  scene.add(karakolGroup);
  const karakol = buildKarakol(karakolGroup, materials, colliders, maxAnisotropy);
  batchStaticGroup(karakolGroup);
  const outpost = buildOutpostDetails(scene, materials, maxAnisotropy);
  const props = buildEnvironmentProps(scene, materials, colliders, maxAnisotropy);
  const secretHatch = buildSecretHatch(scene, materials, colliders, gameState);
  const supplyStations = buildSupplyStations(scene, materials, colliders, gameState);
  buildBoundaries(scene, materials, colliders);

  function groundHeightAt(x, z, currentY = 0) {
    const karakolY = karakol.getGroundHeight(x, z, currentY);
    if (karakolY !== null) {
      return karakolY;
    }
    if (currentY >= -1.5 && secretHatch.isInsideOpenShaft(x, z)) {
      return -5.5;
    }
    if (currentY >= -1.5 && Math.hypot(x, z) <= CENTER_ISLAND_RADIUS) {
      return CENTER_ISLAND_HEIGHT;
    }
    return getUnderpassGroundHeight(x, z, currentY);
  }

  function update(dt) {
    intersection.update(dt);
    buildings.update(dt);
    streetFurniture.update(dt);
    outpost.update(dt);
    props.update(dt);
    secretHatch.update(dt);
    supplyStations.update(dt);
  }

  function getInteractPrompt(camera, playerPos) {
    return (
      supplyStations.getInteractPrompt(camera, playerPos) ||
      secretHatch.getInteractPrompt(camera, playerPos)
    );
  }

  function interact(camera, playerPos, handlers) {
    if (supplyStations.interact(camera, playerPos, handlers)) {
      return true;
    }
    return secretHatch.interact(camera, playerPos);
  }

  function resetWorld() {
    gameState.world.hatchOpen = false;
    supplyStations.resetForWave();
  }

  return {
    colliders,
    bounds: MAP_BOUNDS,
    groundHeightAt,
    update,
    getInteractPrompt,
    interact,
    resetSupplyStations: supplyStations.resetForWave,
    resetWorld,
    ladder: secretHatch.ladderVolume,
    isHatchOpen: () => gameState.world.hatchOpen,
  };
}
