import * as THREE from 'three';
import { getPbrTextureSet } from './textures.js';

/**
 * Harita genelinde paylaşılan PBR dokulu stilize malzeme paleti.
 * Tekrar kullanımla GPU bellek ve draw-call maliyetini düşük tutar.
 */
export function createWorldMaterials(maxAnisotropy = 8) {
  const asphaltPbr = getPbrTextureSet('asphalt', maxAnisotropy);
  const cobblePbr = getPbrTextureSet('cobble', maxAnisotropy);
  const retainingPbr = getPbrTextureSet('retainingWall', maxAnisotropy);
  const curbPbr = getPbrTextureSet('curb', maxAnisotropy);
  const ribPbr = getPbrTextureSet('ribConcrete', maxAnisotropy);

  return {
    asphalt: new THREE.MeshStandardMaterial({
      color: 0xd8dce0,
      map: asphaltPbr.map,
      bumpMap: asphaltPbr.bumpMap,
      bumpScale: 0.035,
      roughnessMap: asphaltPbr.roughnessMap,
      roughness: 0.92,
      metalness: 0.06,
    }),
    roadMarkWhite: new THREE.MeshStandardMaterial({
      color: 0xd9dde0,
      roughness: 0.78,
      metalness: 0.02,
    }),
    roadMarkYellow: new THREE.MeshStandardMaterial({
      color: 0xdca52c,
      roughness: 0.75,
      metalness: 0.05,
    }),
    sidewalk: new THREE.MeshStandardMaterial({
      color: 0xe6e4de,
      map: cobblePbr.map,
      bumpMap: cobblePbr.bumpMap,
      bumpScale: 0.032,
      roughnessMap: cobblePbr.roughnessMap,
      roughness: 0.9,
      metalness: 0.04,
    }),
    curb: new THREE.MeshStandardMaterial({
      color: 0x62666b,
      roughness: 0.86,
      metalness: 0.05,
    }),
    curbPainted: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: curbPbr.map,
      bumpMap: curbPbr.bumpMap,
      bumpScale: 0.028,
      roughnessMap: curbPbr.roughnessMap,
      roughness: 0.86,
      metalness: 0.05,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0x9aa0a6,
      roughness: 0.84,
      metalness: 0.06,
    }),
    retainingWall: new THREE.MeshStandardMaterial({
      color: 0xf0f1ee,
      map: retainingPbr.map,
      bumpMap: retainingPbr.bumpMap,
      bumpScale: 0.065,
      roughnessMap: retainingPbr.roughnessMap,
      roughness: 0.88,
      metalness: 0.04,
    }),
    ribWhite: new THREE.MeshStandardMaterial({
      color: 0xe8ecef,
      map: ribPbr.map,
      bumpMap: ribPbr.bumpMap,
      bumpScale: 0.025,
      roughnessMap: ribPbr.roughnessMap,
      roughness: 0.82,
      metalness: 0.04,
    }),
    ceilingDark: new THREE.MeshStandardMaterial({
      color: 0x22262b,
      roughness: 0.94,
      metalness: 0.05,
    }),
    guardrailYellow: new THREE.MeshStandardMaterial({
      color: 0xe5b222,
      roughness: 0.34,
      metalness: 0.58,
      envMapIntensity: 1.2,
    }),
    guardrailWhite: new THREE.MeshStandardMaterial({
      color: 0xdde2e7,
      roughness: 0.28,
      metalness: 0.68,
      envMapIntensity: 1.25,
    }),
    cableSteel: new THREE.MeshStandardMaterial({
      color: 0x8e98a1,
      roughness: 0.26,
      metalness: 0.85,
      envMapIntensity: 1.35,
    }),
    lampMetal: new THREE.MeshStandardMaterial({
      color: 0x8c969f,
      roughness: 0.34,
      metalness: 0.72,
      envMapIntensity: 1.25,
    }),
    starGlow: new THREE.MeshStandardMaterial({
      color: 0xffe4a8,
      emissive: 0xe69f2e,
      emissiveIntensity: 1.35,
      roughness: 0.28,
    }),
    ledGlow: new THREE.MeshStandardMaterial({
      color: 0xeaf6ff,
      emissive: 0xcbe8ff,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
    ledOff: new THREE.MeshStandardMaterial({
      color: 0x3a424a,
      roughness: 0.7,
    }),
    glassTower: new THREE.MeshStandardMaterial({
      color: 0x3b8ea5,
      roughness: 0.18,
      metalness: 0.52,
      envMapIntensity: 1.45,
    }),
    towerTrim: new THREE.MeshStandardMaterial({
      color: 0xc9ced1,
      roughness: 0.65,
      metalness: 0.15,
    }),
    signRed: new THREE.MeshStandardMaterial({
      color: 0xa62e2b,
      roughness: 0.55,
      metalness: 0.2,
    }),
    selcukluStone: new THREE.MeshStandardMaterial({
      color: 0xd2b377,
      roughness: 0.85,
      metalness: 0.04,
    }),
    parkGrass: new THREE.MeshStandardMaterial({
      color: 0x4b6340,
      roughness: 0.95,
      metalness: 0.0,
    }),
    treeTrunk: new THREE.MeshStandardMaterial({
      color: 0x523e2d,
      roughness: 0.92,
    }),
    treeFoliage: new THREE.MeshStandardMaterial({
      color: 0x395433,
      roughness: 0.88,
    }),
    darkBuilding: new THREE.MeshStandardMaterial({
      color: 0x343a40,
      roughness: 0.78,
      metalness: 0.15,
    }),
    darkGlass: new THREE.MeshStandardMaterial({
      color: 0x1f2d38,
      roughness: 0.25,
      metalness: 0.45,
    }),
    whiteWall: new THREE.MeshStandardMaterial({
      color: 0xd7dad8,
      roughness: 0.82,
      metalness: 0.04,
    }),
    redBrick: new THREE.MeshStandardMaterial({
      color: 0xa8553b,
      roughness: 0.88,
      metalness: 0.04,
    }),
    aptOrange: new THREE.MeshStandardMaterial({
      color: 0xd1683b,
      roughness: 0.82,
      metalness: 0.05,
    }),
    aptYellow: new THREE.MeshStandardMaterial({
      color: 0xd9b355,
      roughness: 0.82,
      metalness: 0.05,
    }),
    aptCream: new THREE.MeshStandardMaterial({
      color: 0xd5cfbe,
      roughness: 0.84,
      metalness: 0.04,
    }),
    shopDark: new THREE.MeshStandardMaterial({
      color: 0x22262b,
      roughness: 0.65,
      metalness: 0.2,
    }),
    awningRed: new THREE.MeshStandardMaterial({
      color: 0x9c2c27,
      roughness: 0.72,
      metalness: 0.08,
    }),
    flagRed: new THREE.MeshStandardMaterial({
      color: 0xb52424,
      roughness: 0.75,
      side: THREE.DoubleSide,
    }),
    emblemTurquoise: new THREE.MeshStandardMaterial({
      color: 0x2e8e94,
      roughness: 0.65,
      metalness: 0.1,
    }),
    quarantineBanner: new THREE.MeshStandardMaterial({
      color: 0x323b34,
      roughness: 0.78,
      metalness: 0.1,
    }),
  };
}
