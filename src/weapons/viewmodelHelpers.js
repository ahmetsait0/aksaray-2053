import * as THREE from 'three';

/**
 * Silah parçaları için ortak düşük-orta poligon malzeme paleti üretir.
 */
export function createWeaponMaterials() {
  return {
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x20242a,
      roughness: 0.45,
      metalness: 0.72,
    }),
    gunmetal: new THREE.MeshStandardMaterial({
      color: 0x353b44,
      roughness: 0.36,
      metalness: 0.8,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xbac2cc,
      roughness: 0.24,
      metalness: 0.85,
    }),
    polymer: new THREE.MeshStandardMaterial({
      color: 0x1a1c20,
      roughness: 0.82,
      metalness: 0.08,
    }),
    tanPolymer: new THREE.MeshStandardMaterial({
      color: 0x6b5c46,
      roughness: 0.78,
      metalness: 0.1,
    }),
    oliveMetal: new THREE.MeshStandardMaterial({
      color: 0x3d4632,
      roughness: 0.62,
      metalness: 0.38,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xc9a042,
      roughness: 0.3,
      metalness: 0.88,
    }),
    redDot: new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xff2222,
      emissiveIntensity: 3.0,
      roughness: 0.2,
    }),
    greenPhosphor: new THREE.MeshStandardMaterial({
      color: 0x39ff6a,
      emissive: 0x39ff6a,
      emissiveIntensity: 2.6,
      roughness: 0.2,
    }),
    opticGlass: new THREE.MeshStandardMaterial({
      color: 0x1e3c5c,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.48,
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
  handAnchor,
  shoulderPos,
  handPos,
  handEuler,
}) {
  const armGroup = new THREE.Group();

  // Önkol (omuzdan bileğe doğru yöneltilmiş parçalı kol + kamuflaj bantları)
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
  addBox(forearm, 0.066, 0.062, 0.036, accentMat, 0, 0, -len * 0.43);
  armGroup.add(forearm);

  // Taktik eldivenli el
  const hand = new THREE.Group();
  hand.position.copy(handPos);
  hand.rotation.set(handEuler[0], handEuler[1], handEuler[2]);

  addBox(hand, 0.048, 0.046, 0.075, gloveMat, 0, 0, 0);
  addBox(hand, 0.052, 0.014, 0.042, knuckleMat, 0, 0.022, -0.012);
  addBox(hand, 0.042, 0.034, 0.028, gloveMat, 0, -0.014, -0.038, 0.45, 0, 0);
  addBox(hand, 0.018, 0.022, 0.04, gloveMat, -0.024, 0.01, -0.018, 0, 0.35, 0);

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
 * Seçili karakterin kamuflaj/zırh ve eldiven renklerine göre stilize FPS kollarını oluşturur.
 */
export function createTacticalArms(characterDef, style, leftHandAnchor = null) {
  const armsRoot = new THREE.Group();

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: characterDef.sleeveColor,
    roughness: 0.82,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: characterDef.sleeveAccent,
    roughness: 0.78,
    metalness: 0.14,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: characterDef.gloveColor,
    roughness: 0.68,
    metalness: 0.15,
  });
  const knuckleMat = new THREE.MeshStandardMaterial({
    color: characterDef.knuckleColor,
    roughness: 0.48,
    metalness: 0.42,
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
      handAnchor: leftHandAnchor,
      shoulderPos: new THREE.Vector3(...cfg.lShoulder),
      handPos: new THREE.Vector3(...cfg.lHand),
      handEuler: cfg.lEuler,
    })
  );

  return armsRoot;
}
