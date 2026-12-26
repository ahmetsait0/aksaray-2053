import * as THREE from 'three';

export const BOSS_ZOMBIE_ID = 'boss_golyat';

/**
 * Bölge Lideri "Aksaray Golyatı" 1.8x dev 3D modeli + havuzlu kırmızı şok halkaları.
 * Kafa ('head') ve parlayan omuz/sırt mutasyon çekirdekleri ('core') 2.5x kritik zayıf noktadır.
 */
export function createBossModel(scene) {
  const root = new THREE.Group();
  root.scale.setScalar(1.8);
  root.rotation.order = 'YXZ';
  root.visible = false;
  scene.add(root);

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x262c33,
    roughness: 0.44,
    metalness: 0.72,
  });
  const damagedArmorMat = new THREE.MeshStandardMaterial({
    color: 0x3b4238,
    roughness: 0.62,
    metalness: 0.45,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x5d4c49,
    roughness: 0.84,
    metalness: 0.08,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x181b20,
    roughness: 0.36,
    metalness: 0.82,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xd99b2a,
    roughness: 0.48,
    metalness: 0.25,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xff4518,
    emissive: 0xff2f0a,
    emissiveIntensity: 3.4,
    roughness: 0.2,
    toneMapped: false,
  });
  const visorMat = new THREE.MeshBasicMaterial({
    color: 0xff3b14,
    toneMapped: false,
  });

  // Vuruş flaşı ve Kartal Termal Tarama paylaşılan materyalleri
  const hitFlashMat = new THREE.MeshStandardMaterial({
    color: 0xff5a36,
    emissive: 0xee2410,
    emissiveIntensity: 1.1,
    roughness: 0.4,
  });
  const thermalBodyMat = new THREE.MeshBasicMaterial({
    color: 0xff4e1c,
    transparent: true,
    opacity: 0.92,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const thermalCritMat = new THREE.MeshBasicMaterial({
    color: 0xffe45c,
    transparent: true,
    opacity: 0.98,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });

  const flashMeshes = [];
  const coreMeshes = [];

  function addPart(parent, geo, mat, x, y, z, hitZone = 'body', rx = 0, ry = 0, rz = 0) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.zombieId = BOSS_ZOMBIE_ID;
    mesh.userData.hitZone = hitZone;
    mesh.userData.baseMaterial = mat;
    parent.add(mesh);
    flashMeshes.push(mesh);
    if (hitZone === 'core') coreMeshes.push(mesh);
    return mesh;
  }

  // Güçlü zırhlı bacaklar
  function buildLeg(xOffset) {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.78, 0);
    addPart(leg, new THREE.BoxGeometry(0.22, 0.4, 0.22), damagedArmorMat, 0, -0.2, 0);
    addPart(leg, new THREE.BoxGeometry(0.2, 0.36, 0.2), armorMat, 0, -0.54, 0);
    addPart(leg, new THREE.BoxGeometry(0.23, 0.14, 0.32), darkMetalMat, 0, -0.72, 0.05);
    root.add(leg);
    return leg;
  }

  const leftLegPivot = buildLeg(-0.17);
  const rightLegPivot = buildLeg(0.17);

  // Kalça ve dev geniş omuzlu gövde
  addPart(root, new THREE.BoxGeometry(0.54, 0.16, 0.3), darkMetalMat, 0, 0.84, 0);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.92, 0);
  torsoPivot.rotation.x = 0.14;
  root.add(torsoPivot);

  addPart(torsoPivot, new THREE.BoxGeometry(0.62, 0.62, 0.38), damagedArmorMat, 0, 0.3, 0);
  addPart(torsoPivot, new THREE.BoxGeometry(0.66, 0.44, 0.42), armorMat, 0, 0.34, 0.01);
  addPart(torsoPivot, new THREE.BoxGeometry(0.68, 0.07, 0.43), stripeMat, 0, 0.2, 0.01);
  // Geniş omuz zırhları (pauldron)
  addPart(torsoPivot, new THREE.BoxGeometry(0.28, 0.24, 0.34), armorMat, -0.42, 0.56, 0, 'body', 0, 0, 0.22);
  addPart(torsoPivot, new THREE.BoxGeometry(0.28, 0.24, 0.34), armorMat, 0.42, 0.56, 0, 'body', 0, 0, -0.22);

  // PARLAYAN KIZIL-TURUNCU MUTASYON ÇEKİRDEKLERİ (Bloom ile sisin içinden parlar — 2.5x Kritik!)
  addPart(torsoPivot, new THREE.DodecahedronGeometry(0.16, 0), coreMat, 0.43, 0.72, -0.02, 'core');
  addPart(torsoPivot, new THREE.DodecahedronGeometry(0.125, 0), coreMat, -0.39, 0.7, -0.05, 'core');
  addPart(torsoPivot, new THREE.DodecahedronGeometry(0.15, 0), coreMat, 0, 0.56, -0.24, 'core');
  addPart(torsoPivot, new THREE.OctahedronGeometry(0.11, 0), coreMat, 0, 0.32, -0.24, 'core');

  // Kollar (sağ kol ağır balyoz/mutasyonlu dev yumruk)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.44, 0.5, 0.02);
  leftArmPivot.rotation.x = -0.95;
  addPart(leftArmPivot, new THREE.BoxGeometry(0.19, 0.36, 0.19), damagedArmorMat, 0, -0.18, 0);
  addPart(leftArmPivot, new THREE.BoxGeometry(0.2, 0.34, 0.2), armorMat, 0, -0.48, 0);
  addPart(leftArmPivot, new THREE.BoxGeometry(0.22, 0.18, 0.22), darkMetalMat, 0, -0.7, 0.02);
  torsoPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.44, 0.5, 0.02);
  rightArmPivot.rotation.x = -1.05;
  addPart(rightArmPivot, new THREE.BoxGeometry(0.22, 0.38, 0.22), skinMat, 0, -0.18, 0);
  addPart(rightArmPivot, new THREE.BoxGeometry(0.25, 0.38, 0.25), darkMetalMat, 0, -0.5, 0.02);
  addPart(rightArmPivot, new THREE.BoxGeometry(0.32, 0.26, 0.32), armorMat, 0, -0.76, 0.04);
  addPart(rightArmPivot, new THREE.OctahedronGeometry(0.09, 0), coreMat, 0.14, -0.56, 0.08, 'core');
  torsoPivot.add(rightArmPivot);

  // Kafa ve çatlak ağır komutan kaskı ('head' — 2.5x Kritik!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.64, 0.04);
  torsoPivot.add(headPivot);

  addPart(headPivot, new THREE.BoxGeometry(0.28, 0.28, 0.28), skinMat, 0, 0.14, 0, 'head');
  addPart(headPivot, new THREE.BoxGeometry(0.34, 0.19, 0.34), armorMat, 0, 0.24, 0, 'head');
  addPart(headPivot, new THREE.BoxGeometry(0.36, 0.05, 0.37), darkMetalMat, 0, 0.16, 0.01, 'head');
  addPart(headPivot, new THREE.BoxGeometry(0.22, 0.05, 0.04), visorMat, 0, 0.16, 0.155, 'head');

  // Boss çekirdek ortam parıltısı (tek gölgesiz ışık — sis içinden heybetle parlasın)
  const bossGlowLight = new THREE.PointLight(0xff3a14, 0, 14, 1.6);
  bossGlowLight.position.set(0, 1.45, 0);
  root.add(bossGlowLight);

  // Havuzlu Yere Vurma Uyarı Halkası & Patlayan Kırmızı Şok Dalgası
  const fxGroup = new THREE.Group();
  fxGroup.userData.ignoreRaycast = true;
  scene.add(fxGroup);

  const warnRingGeo = new THREE.RingGeometry(0.85, 1.0, 40);
  warnRingGeo.rotateX(-Math.PI / 2);
  const warnRingMat = new THREE.MeshBasicMaterial({
    color: 0xff2c1a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const warnRing = new THREE.Mesh(warnRingGeo, warnRingMat);
  warnRing.visible = false;
  fxGroup.add(warnRing);

  const slamRingGeo = new THREE.TorusGeometry(1, 0.09, 10, 44);
  slamRingGeo.rotateX(Math.PI / 2);
  const slamRingMat = new THREE.MeshBasicMaterial({
    color: 0xff3b1c,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const slamRing = new THREE.Mesh(slamRingGeo, slamRingMat);
  slamRing.visible = false;
  fxGroup.add(slamRing);

  const slamLight = new THREE.PointLight(0xff3818, 0, 20, 1.5);
  fxGroup.add(slamLight);

  function setMaterialMode({ hitFlash = false, thermal = false }) {
    for (let i = 0; i < flashMeshes.length; i += 1) {
      const mesh = flashMeshes[i];
      if (hitFlash) {
        mesh.material = hitFlashMat;
        mesh.renderOrder = thermal ? 15 : 0;
      } else if (thermal) {
        mesh.material =
          mesh.userData.hitZone === 'head' || mesh.userData.hitZone === 'core'
            ? thermalCritMat
            : thermalBodyMat;
        mesh.renderOrder = 15;
      } else {
        mesh.material = mesh.userData.baseMaterial;
        mesh.renderOrder = 0;
      }
    }
  }

  function dispose() {
    root.traverse((obj) => {
      if (obj.isMesh) obj.geometry?.dispose();
    });
    fxGroup.traverse((obj) => {
      if (obj.isMesh) obj.geometry?.dispose();
    });
    armorMat.dispose();
    damagedArmorMat.dispose();
    skinMat.dispose();
    darkMetalMat.dispose();
    stripeMat.dispose();
    coreMat.dispose();
    visorMat.dispose();
    hitFlashMat.dispose();
    thermalBodyMat.dispose();
    thermalCritMat.dispose();
    warnRingMat.dispose();
    slamRingMat.dispose();
    scene.remove(root, fxGroup);
  }

  return {
    root,
    torsoPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    coreMat,
    bossGlowLight,
    warnRing,
    warnRingMat,
    slamRing,
    slamRingMat,
    slamLight,
    setMaterialMode,
    dispose,
  };
}
