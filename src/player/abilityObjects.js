import * as THREE from 'three';

/**
 * 60 FPS Object-Pooled 3D yetenek objeleri:
 * - Kaya: Genişleyen mavi-beyaz 3D Şok Dalgası halkası + anlık ışık patlaması
 * - Şahin: Parlak kırmızı ışıklı 3D Taktik İşaret Fişeği
 * - Polat: Üç ayaklı, dönen namlulu, kırmızı lazerli ve süre çubuklu 3D Nöbetçi Taret
 */
export function createAbilityObjects(scene) {
  const root = new THREE.Group();
  root.name = 'ability_objects';
  root.userData.ignoreRaycast = true;
  scene.add(root);

  // ---------------------------------------------------------------------------
  // 1. KAYA — 3D Şok Dalgası Halkası (Pooled)
  // ---------------------------------------------------------------------------
  const shockGroup = new THREE.Group();
  shockGroup.visible = false;

  const shockTorusGeo = new THREE.TorusGeometry(1, 0.065, 10, 40);
  shockTorusGeo.rotateX(Math.PI / 2);
  const shockTorusMat = new THREE.MeshBasicMaterial({
    color: 0x7ce6ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const shockTorus = new THREE.Mesh(shockTorusGeo, shockTorusMat);
  shockGroup.add(shockTorus);

  const shockDiscGeo = new THREE.RingGeometry(0.62, 1.0, 36);
  shockDiscGeo.rotateX(-Math.PI / 2);
  const shockDiscMat = new THREE.MeshBasicMaterial({
    color: 0xdff8ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const shockDisc = new THREE.Mesh(shockDiscGeo, shockDiscMat);
  shockGroup.add(shockDisc);

  const shockLight = new THREE.PointLight(0x74dcff, 0, 18, 1.5);
  shockLight.position.y = 0.8;
  shockGroup.add(shockLight);
  root.add(shockGroup);

  // ---------------------------------------------------------------------------
  // 2. ŞAHİN — 3D Taktik İşaret Fişeği (Pooled)
  // ---------------------------------------------------------------------------
  const flareGroup = new THREE.Group();
  flareGroup.visible = false;

  const flareBodyGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.28, 10);
  flareBodyGeo.rotateZ(Math.PI / 2);
  const flareBodyMat = new THREE.MeshStandardMaterial({
    color: 0xc2222c,
    roughness: 0.45,
    metalness: 0.25,
  });
  const flareBody = new THREE.Mesh(flareBodyGeo, flareBodyMat);
  flareGroup.add(flareBody);

  const flareBandGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.06, 10);
  flareBandGeo.rotateZ(Math.PI / 2);
  const flareBandMat = new THREE.MeshStandardMaterial({
    color: 0xf2f2ec,
    roughness: 0.5,
  });
  const flareBand = new THREE.Mesh(flareBandGeo, flareBandMat);
  flareGroup.add(flareBand);

  const flareTipGeo = new THREE.SphereGeometry(0.068, 10, 8);
  const flareTipMat = new THREE.MeshBasicMaterial({
    color: 0xff3d4a,
    toneMapped: false,
  });
  const flareTip = new THREE.Mesh(flareTipGeo, flareTipMat);
  flareTip.position.set(0.15, 0.01, 0);
  flareGroup.add(flareTip);

  const flareAuraGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const flareAuraMat = new THREE.MeshBasicMaterial({
    color: 0xff2838,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const flareAura = new THREE.Mesh(flareAuraGeo, flareAuraMat);
  flareAura.position.set(0.15, 0.01, 0);
  flareGroup.add(flareAura);

  const flareLight = new THREE.PointLight(0xff2c3a, 0, 22, 1.45);
  flareLight.position.set(0, 0.35, 0);
  flareGroup.add(flareLight);
  root.add(flareGroup);

  // ---------------------------------------------------------------------------
  // 3. POLAT — 3D Üç Ayaklı Otomatik Nöbetçi Taret (Pooled)
  // ---------------------------------------------------------------------------
  const turretGroup = new THREE.Group();
  turretGroup.visible = false;

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x2d343b,
    roughness: 0.44,
    metalness: 0.72,
  });
  const oliveMat = new THREE.MeshStandardMaterial({
    color: 0x454c37,
    roughness: 0.72,
    metalness: 0.22,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xd99b32,
    roughness: 0.45,
    metalness: 0.4,
  });

  // Üç ayak + merkez göbek
  const legGeo = new THREE.CylinderGeometry(0.028, 0.036, 0.88, 6);
  for (let i = 0; i < 3; i += 1) {
    const angle = (i * Math.PI * 2) / 3 + Math.PI / 6;
    const leg = new THREE.Mesh(legGeo, gunmetalMat);
    leg.position.set(Math.sin(angle) * 0.24, 0.38, Math.cos(angle) * 0.24);
    leg.rotation.order = 'YXZ';
    leg.rotation.y = angle;
    leg.rotation.x = -0.44;
    leg.castShadow = true;
    turretGroup.add(leg);
  }

  const hubGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.22, 10);
  const hub = new THREE.Mesh(hubGeo, oliveMat);
  hub.position.y = 0.72;
  hub.castShadow = true;
  turretGroup.add(hub);

  // Dönen kule (Yaw pivot)
  const turretHead = new THREE.Group();
  turretHead.position.y = 0.96;
  turretGroup.add(turretHead);

  const housingGeo = new THREE.BoxGeometry(0.32, 0.24, 0.46);
  const housing = new THREE.Mesh(housingGeo, oliveMat);
  housing.castShadow = true;
  turretHead.add(housing);

  const ammoBoxGeo = new THREE.BoxGeometry(0.16, 0.19, 0.22);
  const ammoBox = new THREE.Mesh(ammoBoxGeo, accentMat);
  ammoBox.position.set(0.22, -0.02, -0.04);
  turretHead.add(ammoBox);

  // Pitch pivot (namlu + optik + lazer + namlu alevi)
  const turretPitchPivot = new THREE.Group();
  turretPitchPivot.position.set(0, 0.02, 0.16);
  turretHead.add(turretPitchPivot);

  const barrelGeo = new THREE.CylinderGeometry(0.026, 0.03, 0.56, 8);
  barrelGeo.rotateX(Math.PI / 2);
  const barrelLeft = new THREE.Mesh(barrelGeo, gunmetalMat);
  barrelLeft.position.set(-0.045, 0, 0.28);
  const barrelRight = new THREE.Mesh(barrelGeo, gunmetalMat);
  barrelRight.position.set(0.045, 0, 0.28);
  turretPitchPivot.add(barrelLeft, barrelRight);

  const sensorGeo = new THREE.BoxGeometry(0.14, 0.1, 0.14);
  const sensor = new THREE.Mesh(sensorGeo, gunmetalMat);
  sensor.position.set(0, 0.15, 0.02);
  turretPitchPivot.add(sensor);

  const sensorLensGeo = new THREE.SphereGeometry(0.03, 8, 6);
  const sensorLensMat = new THREE.MeshBasicMaterial({
    color: 0xff2c24,
    toneMapped: false,
  });
  const sensorLens = new THREE.Mesh(sensorLensGeo, sensorLensMat);
  sensorLens.position.set(0, 0.15, 0.095);
  turretPitchPivot.add(sensorLens);

  // Kırmızı lazer hedefleyici ışını (0..+Z boyunca ölçeklenir)
  const laserGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 1, 5);
  laserGeo.rotateX(Math.PI / 2);
  laserGeo.translate(0, 0, 0.5);
  const laserMat = new THREE.MeshBasicMaterial({
    color: 0xff2822,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const laserBeam = new THREE.Mesh(laserGeo, laserMat);
  laserBeam.position.set(0, 0.15, 0.1);
  turretPitchPivot.add(laserBeam);

  // Namlu alevi
  const muzzleFlashGeo = new THREE.OctahedronGeometry(0.11, 0);
  const muzzleFlashMat = new THREE.MeshBasicMaterial({
    color: 0xffd26e,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const turretMuzzleFlash = new THREE.Mesh(muzzleFlashGeo, muzzleFlashMat);
  turretMuzzleFlash.position.set(0, 0, 0.62);
  turretMuzzleFlash.visible = false;
  turretPitchPivot.add(turretMuzzleFlash);

  const turretMuzzlePoint = new THREE.Object3D();
  turretMuzzlePoint.position.set(0, 0, 0.6);
  turretPitchPivot.add(turretMuzzlePoint);

  // Üstte kamera yönüne dönen küçük kalan süre göstergesi
  const timerBarGroup = new THREE.Group();
  timerBarGroup.position.set(0, 1.46, 0);
  turretGroup.add(timerBarGroup);

  const barBgGeo = new THREE.PlaneGeometry(0.7, 0.1);
  const barBgMat = new THREE.MeshBasicMaterial({
    color: 0x0d1217,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const barBg = new THREE.Mesh(barBgGeo, barBgMat);
  timerBarGroup.add(barBg);

  const barFillGeo = new THREE.PlaneGeometry(0.62, 0.056);
  barFillGeo.translate(0.31, 0, 0);
  const barFillMat = new THREE.MeshBasicMaterial({
    color: 0x45f284,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const barFill = new THREE.Mesh(barFillGeo, barFillMat);
  barFill.position.set(-0.31, 0, 0.004);
  timerBarGroup.add(barFill);

  root.add(turretGroup);

  function setTurretTimerRatio(ratio) {
    const r = Math.max(0.001, Math.min(1, ratio));
    barFill.scale.x = r;
    if (r > 0.5) {
      barFillMat.color.setHex(0x45f284);
    } else if (r > 0.25) {
      barFillMat.color.setHex(0xf5b841);
    } else {
      barFillMat.color.setHex(0xff3d36);
    }
  }

  function hideAll() {
    shockGroup.visible = false;
    shockLight.intensity = 0;
    flareGroup.visible = false;
    flareLight.intensity = 0;
    turretGroup.visible = false;
    turretMuzzleFlash.visible = false;
  }

  function dispose() {
    hideAll();
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });
    scene.remove(root);
  }

  return {
    shockGroup,
    shockTorusMat,
    shockDiscMat,
    shockLight,
    flareGroup,
    flareAura,
    flareLight,
    turretGroup,
    turretHead,
    turretPitchPivot,
    laserBeam,
    turretMuzzleFlash,
    turretMuzzlePoint,
    timerBarGroup,
    setTurretTimerRatio,
    hideAll,
    dispose,
  };
}
