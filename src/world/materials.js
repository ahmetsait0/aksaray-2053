import * as THREE from 'three';

/**
 * Harita genelinde paylaşılan stilize düşük-orta poligon malzeme paleti.
 * Tekrar kullanımla GPU bellek ve draw-call maliyetini düşük tutar.
 */
export function createWorldMaterials() {
  return {
    asphalt: new THREE.MeshStandardMaterial({
      color: 0x35393f,
      roughness: 0.92,
      metalness: 0.04,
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
      color: 0x86898d,
      roughness: 0.88,
      metalness: 0.04,
    }),
    curb: new THREE.MeshStandardMaterial({
      color: 0x62666b,
      roughness: 0.86,
      metalness: 0.05,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0x9aa0a6,
      roughness: 0.84,
      metalness: 0.06,
    }),
    retainingWall: new THREE.MeshStandardMaterial({
      color: 0xaeb2b0,
      roughness: 0.86,
      metalness: 0.05,
    }),
    ribWhite: new THREE.MeshStandardMaterial({
      color: 0xdadfe3,
      roughness: 0.76,
      metalness: 0.05,
    }),
    ceilingDark: new THREE.MeshStandardMaterial({
      color: 0x22262b,
      roughness: 0.94,
      metalness: 0.05,
    }),
    guardrailYellow: new THREE.MeshStandardMaterial({
      color: 0xe3b224,
      roughness: 0.55,
      metalness: 0.35,
    }),
    guardrailWhite: new THREE.MeshStandardMaterial({
      color: 0xd8dde2,
      roughness: 0.45,
      metalness: 0.45,
    }),
    lampMetal: new THREE.MeshStandardMaterial({
      color: 0x8c969f,
      roughness: 0.38,
      metalness: 0.65,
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
