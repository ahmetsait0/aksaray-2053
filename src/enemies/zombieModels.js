import * as THREE from 'three';
import { ZOMBIE_TYPES } from '../data/zombies.js';

/**
 * 60 FPS için tüm zombiler arasında paylaşılan geometri ve malzeme havuzu.
 */
export function createZombieAssetPool() {
  const geometries = {
    thigh: new THREE.BoxGeometry(0.14, 0.36, 0.14),
    calf: new THREE.BoxGeometry(0.12, 0.34, 0.12),
    shoe: new THREE.BoxGeometry(0.13, 0.1, 0.22),
    pelvis: new THREE.BoxGeometry(0.35, 0.12, 0.2),
    torso: new THREE.BoxGeometry(0.38, 0.48, 0.22),
    tatterChest: new THREE.BoxGeometry(0.4, 0.18, 0.235),
    bloodPatch: new THREE.BoxGeometry(0.16, 0.16, 0.02),
    vest: new THREE.BoxGeometry(0.43, 0.42, 0.27),
    vestStripe: new THREE.BoxGeometry(0.445, 0.06, 0.28),
    upperArm: new THREE.BoxGeometry(0.105, 0.28, 0.105),
    forearm: new THREE.BoxGeometry(0.09, 0.26, 0.09),
    hand: new THREE.BoxGeometry(0.085, 0.09, 0.1),
    neck: new THREE.BoxGeometry(0.11, 0.08, 0.11),
    head: new THREE.BoxGeometry(0.22, 0.24, 0.23),
    jaw: new THREE.BoxGeometry(0.16, 0.07, 0.15),
    eye: new THREE.BoxGeometry(0.038, 0.022, 0.02),
    helmetDome: new THREE.BoxGeometry(0.27, 0.13, 0.28),
    helmetBrim: new THREE.BoxGeometry(0.29, 0.03, 0.32),
  };

  const hitFlashMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xcc1810,
    emissiveIntensity: 0.9,
    roughness: 0.45,
  });

  const sharedMats = {
    boot: new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.85 }),
    blood: new THREE.MeshStandardMaterial({ color: 0x5c0e11, roughness: 0.72 }),
  };

  const perTypeMats = {};
  for (const [typeId, def] of Object.entries(ZOMBIE_TYPES)) {
    perTypeMats[typeId] = {
      shirt: new THREE.MeshStandardMaterial({ color: def.shirtColor, roughness: 0.88 }),
      tatter: new THREE.MeshStandardMaterial({ color: def.tatterColor, roughness: 0.92 }),
      pants: new THREE.MeshStandardMaterial({ color: def.pantsColor, roughness: 0.88 }),
      skin: new THREE.MeshStandardMaterial({ color: def.skinColor, roughness: 0.82 }),
      eye: new THREE.MeshStandardMaterial({
        color: def.eyeColor,
        emissive: def.eyeColor,
        emissiveIntensity: 2.8,
        roughness: 0.2,
      }),
      helmet: def.hasHelmet
        ? new THREE.MeshStandardMaterial({
            color: def.helmetColor,
            roughness: 0.48,
            metalness: 0.25,
          })
        : null,
      vest: def.hasVest
        ? new THREE.MeshStandardMaterial({
            color: def.vestColor,
            roughness: 0.62,
            metalness: 0.25,
          })
        : null,
      stripe: def.hasVest
        ? new THREE.MeshStandardMaterial({
            color: def.stripeColor,
            emissive: 0x3b2c06,
            emissiveIntensity: 0.35,
            roughness: 0.5,
          })
        : null,
    };
  }

  function dispose() {
    Object.values(geometries).forEach((g) => g.dispose());
    hitFlashMat.dispose();
    Object.values(sharedMats).forEach((m) => m.dispose());
    Object.values(perTypeMats).forEach((set) => {
      Object.values(set).forEach((m) => m?.dispose());
    });
  }

  return {
    geometries,
    hitFlashMat,
    sharedMats,
    perTypeMats,
    dispose,
  };
}

function addZombiePart(parent, geo, mat, x, y, z, zombieId, hitZone, flashList, shadowList) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.zombieId = zombieId;
  mesh.userData.hitZone = hitZone;
  mesh.userData.baseMaterial = mat;
  parent.add(mesh);
  if (flashList) flashList.push(mesh);
  if (shadowList) shadowList.push(mesh);
  return mesh;
}

/**
 * Paylaşılan asset havuzunu kullanarak eklemli stilize 3D zombi modeli kurar.
 */
export function buildZombieModel(typeDef, zombieId, pool) {
  const g = pool.geometries;
  const m = pool.perTypeMats[typeDef.id];
  const s = pool.sharedMats;

  const root = new THREE.Group();
  root.scale.setScalar(typeDef.scale);
  const flashMeshes = [];
  const shadowMeshes = [];

  // Bacak grupları (kalça eklemi y = 0.78)
  function createLeg(xOffset) {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.78, 0);
    addZombiePart(legPivot, g.thigh, m.pants, 0, -0.18, 0, zombieId, 'body', flashMeshes, shadowMeshes);
    addZombiePart(legPivot, g.calf, m.pants, 0, -0.52, 0, zombieId, 'body', flashMeshes, shadowMeshes);
    addZombiePart(legPivot, g.shoe, s.boot, 0, -0.73, 0.04, zombieId, 'body', flashMeshes, shadowMeshes);
    root.add(legPivot);
    return legPivot;
  }

  const leftLegPivot = createLeg(-0.105);
  const rightLegPivot = createLeg(0.105);

  // Kalça ve öne eğik gövde grubu
  addZombiePart(root, g.pelvis, m.pants, 0, 0.84, 0, zombieId, 'body', flashMeshes, shadowMeshes);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.9, 0);
  torsoPivot.rotation.x = typeDef.hunch;
  root.add(torsoPivot);

  addZombiePart(torsoPivot, g.torso, m.shirt, 0, 0.24, 0, zombieId, 'body', flashMeshes, shadowMeshes);
  addZombiePart(torsoPivot, g.tatterChest, m.tatter, 0, 0.14, 0, zombieId, 'body', flashMeshes, null);
  addZombiePart(torsoPivot, g.bloodPatch, s.blood, 0.05, 0.28, 0.115, zombieId, 'body', flashMeshes, null);

  if (typeDef.hasVest && m.vest && m.stripe) {
    addZombiePart(torsoPivot, g.vest, m.vest, 0, 0.25, 0, zombieId, 'body', flashMeshes, shadowMeshes);
    addZombiePart(torsoPivot, g.vestStripe, m.stripe, 0, 0.16, 0, zombieId, 'body', flashMeshes, null);
    addZombiePart(torsoPivot, g.vestStripe, m.stripe, 0, 0.34, 0, zombieId, 'body', flashMeshes, null);
  }

  // Öne uzanmış iki kol (omuz eklemi y = 0.44)
  function createArm(xOffset) {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 0.44, 0.02);
    armPivot.rotation.x = -1.28;
    addZombiePart(armPivot, g.upperArm, m.shirt, 0, -0.14, 0, zombieId, 'body', flashMeshes, shadowMeshes);
    addZombiePart(armPivot, g.forearm, m.skin, 0, -0.39, 0, zombieId, 'body', flashMeshes, shadowMeshes);
    addZombiePart(armPivot, g.hand, m.skin, 0, -0.54, 0.015, zombieId, 'body', flashMeshes, null);
    torsoPivot.add(armPivot);
    return armPivot;
  }

  const leftArmPivot = createArm(-0.255);
  const rightArmPivot = createArm(0.255);

  // Kafa ve parlayan gözler (head hitZone)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.52, 0.02);
  torsoPivot.add(headPivot);

  addZombiePart(headPivot, g.neck, m.skin, 0, 0.03, 0, zombieId, 'head', flashMeshes, null);
  addZombiePart(headPivot, g.head, m.skin, 0, 0.17, 0, zombieId, 'head', flashMeshes, shadowMeshes);
  addZombiePart(headPivot, g.jaw, m.skin, 0, 0.06, 0.055, zombieId, 'head', flashMeshes, null);

  // Karanlıkta seçilen kızıl/soluk kıyamet gözleri (hitFlash'ta mat değişmez)
  addZombiePart(headPivot, g.eye, m.eye, -0.048, 0.19, 0.115, zombieId, 'head', null, null);
  addZombiePart(headPivot, g.eye, m.eye, 0.048, 0.19, 0.115, zombieId, 'head', null, null);

  if (typeDef.hasHelmet && m.helmet) {
    addZombiePart(headPivot, g.helmetDome, m.helmet, 0, 0.25, 0, zombieId, 'head', flashMeshes, shadowMeshes);
    addZombiePart(headPivot, g.helmetBrim, m.helmet, 0, 0.2, 0.01, zombieId, 'head', flashMeshes, null);
  }

  return {
    root,
    torsoPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    flashMeshes,
    shadowMeshes,
  };
}
