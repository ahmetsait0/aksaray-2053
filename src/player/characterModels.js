import * as THREE from 'three';
import { buildWorldWeaponProp } from '../weapons/weaponModels.js';
import {
  getCharacterCamoTexture,
  getTurkishFlagPatchTexture,
} from './characterTextures.js';

function addPart(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildHeadgear(headGroup, charDef, mats) {
  const { headgear } = charDef;

  if (headgear === 'visorHelmet') {
    // Kaya: Siyah şehir zırhlı kask + mavi balistik vizör
    addPart(headGroup, 0.27, 0.14, 0.29, mats.armorDark, 0, 0.08, -0.01);
    addPart(headGroup, 0.25, 0.09, 0.27, mats.armorDark, 0, 0.14, -0.01);
    const visorMat = new THREE.MeshStandardMaterial({
      color: charDef.visorColor || 0x3b7cb8,
      emissive: 0x102840,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.4,
      transparent: true,
      opacity: 0.82,
    });
    addPart(headGroup, 0.24, 0.085, 0.04, visorMat, 0, 0.025, 0.13);
    addPart(headGroup, 0.26, 0.07, 0.09, mats.armorDark, 0, -0.06, 0.09);
  } else if (headgear === 'beret') {
    // Kartal: Eğik komando beresi + keskin nişancı mesafe ölçer monokül
    addPart(headGroup, 0.25, 0.08, 0.26, mats.beret, -0.02, 0.11, 0, 0, 0, 0.16);
    addPart(headGroup, 0.23, 0.03, 0.24, mats.armorDark, 0, 0.075, 0);
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x62d9ff,
      emissive: 0x1a7fa6,
      emissiveIntensity: 1.2,
      roughness: 0.1,
    });
    addPart(headGroup, 0.07, 0.04, 0.06, mats.armorDark, 0.07, 0.02, 0.12);
    addPart(headGroup, 0.035, 0.025, 0.02, lensMat, 0.07, 0.02, 0.15);
  } else if (headgear === 'capHeadset') {
    // Şahin: Keşif şapkası + renkli taktik gözlük + mikrofonlu kulaklık
    addPart(headGroup, 0.23, 0.08, 0.24, mats.sleeve, 0, 0.1, 0);
    addPart(headGroup, 0.21, 0.02, 0.11, mats.sleeveAccent, 0, 0.065, 0.13, 0.12, 0, 0);
    addPart(headGroup, 0.19, 0.042, 0.04, mats.visor, 0, 0.024, 0.116);
    addPart(headGroup, 0.04, 0.09, 0.08, mats.armorDark, -0.125, 0.01, 0);
    addPart(headGroup, 0.04, 0.09, 0.08, mats.armorDark, 0.125, 0.01, 0);
    addPart(headGroup, 0.02, 0.02, 0.09, mats.armorDark, -0.1, -0.05, 0.06, 0.2, 0.3, 0);
  } else if (headgear === 'heavyHelmet') {
    // Polat: Ağır zırhlı miğfer + çene koruma + üst zırh plakası
    addPart(headGroup, 0.29, 0.16, 0.31, mats.vest, 0, 0.085, -0.01);
    addPart(headGroup, 0.24, 0.06, 0.22, mats.armorDark, 0, 0.16, -0.01);
    addPart(headGroup, 0.28, 0.085, 0.11, mats.armorDark, 0, -0.055, 0.09);
    addPart(headGroup, 0.22, 0.05, 0.03, mats.knuckle, 0, 0.02, 0.145);
  } else {
    // Demir: Klasik taktik kask + alın üstü gece görüş gözlüğü
    addPart(headGroup, 0.26, 0.14, 0.28, mats.vest, 0, 0.085, -0.01);
    addPart(headGroup, 0.24, 0.045, 0.26, mats.sleeveAccent, 0, 0.055, -0.01);
    addPart(headGroup, 0.19, 0.055, 0.05, mats.armorDark, 0, 0.085, 0.135);
    addPart(headGroup, 0.065, 0.038, 0.04, mats.armorDark, -0.05, 0.085, 0.155);
    addPart(headGroup, 0.065, 0.038, 0.04, mats.armorDark, 0.05, 0.085, 0.155);
    addPart(headGroup, 0.042, 0.024, 0.015, mats.nvgGlow, -0.05, 0.085, 0.175);
    addPart(headGroup, 0.042, 0.024, 0.015, mats.nvgGlow, 0.05, 0.085, 0.175);
  }
}

/**
 * 5 Uzman Çavuş için tam boy stilize 3D karakter modeli üretir (~1.78m boy, ayak tabanı y=0).
 * Hem Karakter Seçim Ekranında hem de Faz 5 Co-op modunda takım arkadaşları için kullanılır.
 */
export function createCharacterModel(charDef) {
  const root = new THREE.Group();
  const bulk = charDef.armorBulk ?? 1.0;
  const camoTex = getCharacterCamoTexture(charDef.id);
  const flagPatchTex = getTurkishFlagPatchTexture();

  const mats = {
    sleeve: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: camoTex,
      bumpMap: camoTex,
      bumpScale: 0.006,
      roughness: 0.82,
    }),
    sleeveAccent: new THREE.MeshStandardMaterial({
      color: charDef.sleeveAccent,
      bumpMap: camoTex,
      bumpScale: 0.004,
      roughness: 0.78,
    }),
    vest: new THREE.MeshStandardMaterial({
      color: charDef.vestColor,
      roughness: 0.62,
      metalness: 0.24,
    }),
    pants: new THREE.MeshStandardMaterial({
      color: 0xf4f4f4,
      map: camoTex,
      bumpMap: camoTex,
      bumpScale: 0.006,
      roughness: 0.84,
    }),
    boot: new THREE.MeshStandardMaterial({ color: charDef.bootColor, roughness: 0.7 }),
    bootSole: new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.9 }),
    glove: new THREE.MeshStandardMaterial({ color: charDef.gloveColor, roughness: 0.66 }),
    knuckle: new THREE.MeshStandardMaterial({ color: charDef.knuckleColor, roughness: 0.4, metalness: 0.52 }),
    armorDark: new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.48, metalness: 0.45 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xc99c7c, roughness: 0.74 }),
    beret: new THREE.MeshStandardMaterial({ color: charDef.beretColor || 0x374732, roughness: 0.85 }),
    visor: new THREE.MeshStandardMaterial({
      color: 0x3b7cb8,
      emissive: 0x102840,
      emissiveIntensity: 0.7,
      roughness: 0.14,
      metalness: 0.45,
      transparent: true,
      opacity: 0.84,
    }),
    nvgGlow: new THREE.MeshStandardMaterial({
      color: 0x45f2c4,
      emissive: 0x1cb892,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
    flagPatch: new THREE.MeshStandardMaterial({
      map: flagPatchTex,
      roughness: 0.6,
    }),
  };

  // Bacaklar, dizlikler ve tabanlı postallar (y = 0 .. 0.86)
  for (const side of [-1, 1]) {
    const legX = side * 0.115;
    addPart(root, 0.138, 0.032, 0.25, mats.bootSole, legX, 0.016, 0.03);
    addPart(root, 0.13, 0.13, 0.24, mats.boot, legX, 0.095, 0.03);
    addPart(root, 0.14, 0.32, 0.15, mats.pants, legX, 0.32, 0);
    addPart(root, 0.158, 0.115, 0.175, mats.armorDark, legX, 0.49, 0.018);
    addPart(root, 0.13, 0.055, 0.025, mats.knuckle, legX, 0.49, 0.102);
    addPart(root, 0.16, 0.34, 0.17, mats.pants, legX, 0.7, 0);
  }

  // Kemer, toka ve el bombası keseleri
  addPart(root, 0.38, 0.07, 0.24, mats.armorDark, 0, 0.88, 0);
  addPart(root, 0.08, 0.055, 0.02, mats.knuckle, 0, 0.88, 0.125);
  addPart(root, 0.08, 0.1, 0.08, mats.sleeveAccent, -0.19, 0.86, 0.05);
  addPart(root, 0.08, 0.1, 0.08, mats.sleeveAccent, 0.19, 0.86, 0.05);

  // Üst gövde & çelik yelek (armorBulk kalınlık ölçeği ile)
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.92, 0);
  root.add(upperBody);

  addPart(upperBody, 0.38, 0.54, 0.22, mats.sleeve, 0, 0.27, 0);
  addPart(upperBody, 0.40 * bulk, 0.44, 0.26 * bulk, mats.vest, 0, 0.28, 0);
  // Göğüs kapaklı şarjör cepleri, telsiz anteni & sırt plakası
  for (let i = -1; i <= 1; i += 1) {
    addPart(upperBody, 0.085, 0.14, 0.05, mats.sleeveAccent, i * 0.1, 0.2, 0.145 * bulk);
    addPart(upperBody, 0.09, 0.032, 0.056, mats.armorDark, i * 0.1, 0.255, 0.147 * bulk);
  }
  addPart(upperBody, 0.055, 0.11, 0.04, mats.armorDark, -0.14, 0.4, 0.145 * bulk);
  addPart(upperBody, 0.01, 0.16, 0.01, mats.knuckle, -0.155, 0.52, 0.145 * bulk);
  addPart(upperBody, 0.28, 0.34, 0.09, mats.sleeveAccent, 0, 0.3, -0.16 * bulk);

  // Omuz zırhı ve sol omuzda dokulu Türk Bayrağı peçi
  for (const side of [-1, 1]) {
    addPart(upperBody, 0.13 * bulk, 0.14, 0.16 * bulk, mats.vest, side * 0.24 * bulk, 0.48, 0);
  }
  addPart(upperBody, 0.016, 0.072, 0.108, mats.flagPatch, -0.312 * bulk, 0.46, 0);

  // Baş ve karaktere özel kask/bere/vizör
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.01);
  upperBody.add(headGroup);

  addPart(headGroup, 0.13, 0.09, 0.13, mats.armorDark, 0, -0.1, 0);
  addPart(headGroup, 0.21, 0.22, 0.22, mats.skin, 0, 0.01, 0);
  addPart(headGroup, 0.215, 0.09, 0.225, mats.armorDark, 0, -0.045, 0);
  // Gözler
  addPart(headGroup, 0.035, 0.018, 0.02, mats.armorDark, -0.048, 0.02, 0.108);
  addPart(headGroup, 0.035, 0.018, 0.02, mats.armorDark, 0.048, 0.02, 0.108);
  buildHeadgear(headGroup, charDef, mats);

  // Silahı kavrayan sağ ve sol kollar + gerçek 3D ana silah prop'u
  const weaponRig = new THREE.Group();
  weaponRig.position.set(0.06, 0.3, 0.28);
  weaponRig.rotation.set(0.06, -0.32, 0);
  upperBody.add(weaponRig);

  const weaponProp = buildWorldWeaponProp(charDef.primary);
  weaponProp.scale.setScalar(1.18);
  weaponProp.rotation.set(0, -0.1, 0);
  weaponRig.add(weaponProp);

  // Sağ kol (dipçik/kabza tutuşu)
  addPart(upperBody, 0.11, 0.25, 0.11, mats.sleeve, 0.25 * bulk, 0.36, 0.05, -0.55, 0, -0.15);
  addPart(upperBody, 0.095, 0.24, 0.095, mats.sleeveAccent, 0.19, 0.25, 0.2, -1.2, 0.3, 0);
  addPart(upperBody, 0.08, 0.08, 0.09, mats.glove, 0.11, 0.27, 0.31);

  // Sol kol (el kundağı tutuşu)
  addPart(upperBody, 0.11, 0.26, 0.11, mats.sleeve, -0.25 * bulk, 0.35, 0.08, -0.75, -0.25, 0.15);
  addPart(upperBody, 0.095, 0.25, 0.095, mats.sleeveAccent, -0.12, 0.26, 0.32, -1.35, -0.48, 0);
  addPart(upperBody, 0.08, 0.08, 0.09, mats.glove, -0.02, 0.31, 0.44);

  let idlePhase = Math.random() * Math.PI * 2;
  function update(dt) {
    idlePhase += dt * 2.1;
    upperBody.position.y = 0.92 + Math.sin(idlePhase) * 0.009;
    weaponRig.position.y = 0.3 + Math.sin(idlePhase) * 0.006;
  }

  return {
    root,
    update,
  };
}

export function disposeCharacterModel(root) {
  root.traverse((child) => {
    if (child.isMesh) {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material?.dispose();
      }
    }
  });
}
