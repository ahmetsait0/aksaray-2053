import * as THREE from 'three';
import { getCharacterCamoTexture, getWeaponTextureSet } from '../player/characterTextures.js';

/**
 * Silah parçaları için çok materyalli PBR paleti üretir.
 */
export function createWeaponMaterials() {
  const tex = getWeaponTextureSet();

  return {
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x22262d,
      roughness: 0.36,
      metalness: 0.78,
      bumpMap: tex.steelBump,
      bumpScale: 0.003,
    }),
    gunmetal: new THREE.MeshStandardMaterial({
      color: 0x3b424c,
      roughness: 0.32,
      metalness: 0.82,
      bumpMap: tex.steelBump,
      bumpScale: 0.0035,
    }),
    titaniumDark: new THREE.MeshStandardMaterial({
      color: 0x292f36,
      roughness: 0.28,
      metalness: 0.86,
      bumpMap: tex.steelBump,
      bumpScale: 0.0025,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xc8d0da,
      roughness: 0.18,
      metalness: 0.92,
      bumpMap: tex.steelBump,
      bumpScale: 0.002,
    }),
    boreDark: new THREE.MeshStandardMaterial({
      color: 0x070809,
      roughness: 0.95,
      metalness: 0.1,
    }),
    polymer: new THREE.MeshStandardMaterial({
      color: 0x191b1f,
      roughness: 0.84,
      metalness: 0.06,
      bumpMap: tex.polymerBump,
      bumpScale: 0.004,
    }),
    tanPolymer: new THREE.MeshStandardMaterial({
      color: 0x6c5d47,
      roughness: 0.8,
      metalness: 0.08,
      bumpMap: tex.polymerBump,
      bumpScale: 0.0035,
    }),
    oliveMetal: new THREE.MeshStandardMaterial({
      color: 0x3d4732,
      roughness: 0.56,
      metalness: 0.42,
      bumpMap: tex.steelBump,
      bumpScale: 0.0025,
    }),
    ammoBox: new THREE.MeshStandardMaterial({
      map: tex.ammoBoxMap,
      roughness: 0.58,
      metalness: 0.35,
    }),
    shellRed: new THREE.MeshStandardMaterial({
      color: 0xb92222,
      roughness: 0.42,
      metalness: 0.12,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd4aa48,
      roughness: 0.24,
      metalness: 0.9,
    }),
    pinYellow: new THREE.MeshStandardMaterial({
      color: 0xf0be2e,
      roughness: 0.26,
      metalness: 0.82,
    }),
    redDot: new THREE.MeshStandardMaterial({
      color: 0xff2929,
      emissive: 0xff2222,
      emissiveIntensity: 3.4,
      roughness: 0.18,
      toneMapped: false,
    }),
    greenPhosphor: new THREE.MeshStandardMaterial({
      color: 0x3eff72,
      emissive: 0x34ff66,
      emissiveIntensity: 2.9,
      roughness: 0.18,
      toneMapped: false,
    }),
    opticGlass: new THREE.MeshStandardMaterial({
      color: 0x265c8f,
      emissive: 0x0b223d,
      emissiveIntensity: 0.55,
      roughness: 0.1,
      metalness: 0.55,
      transparent: true,
      opacity: 0.56,
    }),
  };
}

export function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

export function addCyl(
  parent,
  rTop,
  rBot,
  len,
  segs,
  mat,
  x,
  y,
  z,
  rx = Math.PI / 2,
  ry = 0,
  rz = 0
) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBot, len, segs),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

/**
 * Çok katmanlı yıldız formlu namlu ucu alevi (dış turuncu hale + parlak çekirdek).
 */
export function createMuzzleFlash(colorHex = 0xffbe55) {
  const group = new THREE.Group();
  const finMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex).multiplyScalar(1.95),
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xff8b24).multiplyScalar(1.55),
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xfff9db).multiplyScalar(2.6),
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
    toneMapped: false,
  });

  const finGeo = new THREE.PlaneGeometry(0.15, 0.042);
  for (let i = 0; i < 4; i += 1) {
    const fin = new THREE.Mesh(finGeo, finMat);
    fin.rotation.z = (i * Math.PI) / 4;
    group.add(fin);
  }
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), haloMat);
  group.add(halo);

  const frontFin = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 6), finMat);
  frontFin.rotation.x = -Math.PI / 2;
  frontFin.position.z = -0.058;
  group.add(frontFin);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), coreMat);
  group.add(core);

  group.visible = false;
  return group;
}

function buildArmSegment({
  sleeveMat,
  accentMat,
  gloveMat,
  knuckleMat,
  skinMat,
  watchDialMat,
  charId,
  isLeftArm,
  handAnchor,
  shoulderPos,
  handPos,
  handEuler,
}) {
  const armGroup = new THREE.Group();

  // Önkol (omuzdan bileğe doğru yöneltilmiş kamuflaj dokulu parçalı kol)
  const dir = new THREE.Vector3().subVectors(handPos, shoulderPos);
  const len = dir.length();
  const mid = new THREE.Vector3()
    .addVectors(shoulderPos, handPos)
    .multiplyScalar(0.5);

  const forearm = new THREE.Group();
  forearm.position.copy(mid);
  forearm.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 0, -1),
    dir.clone().normalize()
  );

  addBox(forearm, 0.072, 0.068, len * 0.86, sleeveMat, 0, 0, 0.02);
  addBox(forearm, 0.076, 0.026, len * 0.42, accentMat, 0, 0.012, 0.04);
  addBox(forearm, 0.068, 0.064, 0.038, accentMat, 0, 0, -len * 0.42);

  // Kaya ve Polat için önkol üstü zırh plakası
  if (charId === 'kaya' || charId === 'polat') {
    addBox(forearm, 0.062, 0.016, len * 0.48, knuckleMat, 0, 0.038, -0.02);
  }

  // Sol bilekte karaktere özel taktik saat / paraşüt ipi bileklik
  if (isLeftArm) {
    if (charId === 'demir' || charId === 'sahin') {
      addBox(forearm, 0.072, 0.068, 0.024, gloveMat, 0, 0, -len * 0.35);
      addBox(forearm, 0.032, 0.012, 0.028, knuckleMat, 0, 0.036, -len * 0.35);
      addBox(forearm, 0.02, 0.004, 0.018, watchDialMat, 0, 0.042, -len * 0.35);
    } else if (charId === 'kartal') {
      addBox(forearm, 0.073, 0.068, 0.028, accentMat, 0, 0, -len * 0.35);
      addBox(forearm, 0.022, 0.01, 0.022, knuckleMat, 0, 0.036, -len * 0.35);
    }
  }

  armGroup.add(forearm);

  // Taktik eldivenli el (Kartal & Şahin parmaksız eldiven, Kaya & Polat zırhlı eklem)
  const hand = new THREE.Group();
  hand.position.copy(handPos);
  hand.rotation.set(handEuler[0], handEuler[1], handEuler[2]);

  const isFingerless = charId === 'kartal' || charId === 'sahin';
  const fingerMat = isFingerless ? skinMat : gloveMat;

  addBox(hand, 0.048, 0.046, 0.075, gloveMat, 0, 0, 0);
  addBox(
    hand,
    charId === 'polat' || charId === 'kaya' ? 0.056 : 0.052,
    charId === 'polat' || charId === 'kaya' ? 0.018 : 0.014,
    0.044,
    knuckleMat,
    0,
    0.023,
    -0.012
  );
  addBox(hand, 0.042, 0.034, 0.028, fingerMat, 0, -0.014, -0.038, 0.45, 0, 0);
  addBox(hand, 0.018, 0.022, 0.04, fingerMat, -0.024, 0.01, -0.018, 0, 0.35, 0);

  if (handAnchor) {
    // Pompalı el kundağı gibi hareketli parçaya göre yerel konuma dönüştür
    hand.position.copy(handAnchor.worldToLocal(handPos.clone()));
    handAnchor.add(hand);
  } else {
    armGroup.add(hand);
  }

  return armGroup;
}

/**
 * Seçili karakterin kamuflaj dokusu, bilek aksesuarı ve eldiven tipine göre FPS kollarını oluşturur.
 */
export function createTacticalArms(characterDef, style, leftHandAnchor = null) {
  const armsRoot = new THREE.Group();
  const charId = characterDef?.id || 'demir';
  const camoTex = getCharacterCamoTexture(charId);

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: camoTex,
    bumpMap: camoTex,
    bumpScale: 0.006,
    roughness: 0.84,
    metalness: 0.06,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: characterDef.sleeveAccent,
    bumpMap: camoTex,
    bumpScale: 0.004,
    roughness: 0.78,
    metalness: 0.14,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: characterDef.gloveColor,
    roughness: 0.66,
    metalness: 0.16,
  });
  const knuckleMat = new THREE.MeshStandardMaterial({
    color: characterDef.knuckleColor,
    roughness: 0.38,
    metalness: 0.58,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc79a79,
    roughness: 0.74,
  });
  const watchDialMat = new THREE.MeshStandardMaterial({
    color: 0x35e8b2,
    emissive: 0x1eb888,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  const presets = {
    rifle: {
      rShoulder: [0.22, -0.26, 0.28],
      rHand: [0.008, -0.045, 0.075],
      rEuler: [0.18, 0.04, 0],
      lShoulder: [-0.24, -0.25, 0.24],
      lHand: [-0.015, -0.002, -0.205],
      lEuler: [0.12, -0.22, 0.45],
    },
    shotgun: {
      rShoulder: [0.22, -0.26, 0.28],
      rHand: [0.008, -0.042, 0.08],
      rEuler: [0.2, 0.04, 0],
      lShoulder: [-0.23, -0.24, 0.22],
      lHand: [-0.012, -0.015, -0.22],
      lEuler: [0.1, -0.18, 0.5],
    },
    lmg: {
      rShoulder: [0.24, -0.28, 0.3],
      rHand: [0.01, -0.048, 0.085],
      rEuler: [0.16, 0.04, 0],
      lShoulder: [-0.26, -0.26, 0.25],
      lHand: [-0.025, -0.018, -0.22],
      lEuler: [0.14, -0.26, 0.48],
    },
    pistol: {
      rShoulder: [0.18, -0.25, 0.24],
      rHand: [0.005, -0.036, 0.018],
      rEuler: [0.24, 0.03, 0],
      lShoulder: [-0.19, -0.25, 0.24],
      lHand: [-0.024, -0.038, 0.01],
      lEuler: [0.24, -0.24, -0.22],
    },
    knife: {
      rShoulder: [0.20, -0.24, 0.25],
      rHand: [0.006, -0.024, 0.024],
      rEuler: [0.35, -0.18, -0.14],
      lShoulder: [-0.26, -0.28, 0.28],
      lHand: [-0.15, -0.11, -0.05],
      lEuler: [0.22, 0.16, 0.28],
    },
    grenade: {
      rShoulder: [0.19, -0.24, 0.25],
      rHand: [0.014, -0.012, -0.008],
      rEuler: [0.18, -0.12, 0.14],
      lShoulder: [-0.22, -0.24, 0.24],
      lHand: [-0.068, -0.015, -0.04],
      lEuler: [0.26, -0.35, -0.18],
    },
  };

  const cfg = presets[style] || presets.rifle;

  armsRoot.add(
    buildArmSegment({
      sleeveMat,
      accentMat,
      gloveMat,
      knuckleMat,
      skinMat,
      watchDialMat,
      charId,
      isLeftArm: false,
      handAnchor: null,
      shoulderPos: new THREE.Vector3(...cfg.rShoulder),
      handPos: new THREE.Vector3(...cfg.rHand),
      handEuler: cfg.rEuler,
    })
  );

  armsRoot.add(
    buildArmSegment({
      sleeveMat,
      accentMat,
      gloveMat,
      knuckleMat,
      skinMat,
      watchDialMat,
      charId,
      isLeftArm: true,
      handAnchor: leftHandAnchor,
      shoulderPos: new THREE.Vector3(...cfg.lShoulder),
      handPos: new THREE.Vector3(...cfg.lHand),
      handEuler: cfg.lEuler,
    })
  );

  return armsRoot;
}
