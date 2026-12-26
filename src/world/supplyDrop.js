import * as THREE from 'three';

const UNDERPASS_DROP_SPOTS = [
  { x: -10.5, y: -5.5, z: 3.6 },
  { x: 10.5, y: -5.5, z: 3.6 },
  { x: 9.0, y: -5.5, z: -3.6 },
];

const DROP_LIFETIME_SEC = 45;

function createGoldDropLabelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2d2614';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#f5ca52';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = '#ffe58c';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ACIL IKMAL', 128, 34);
  ctx.fillStyle = '#6effa0';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('+600 P • 2X GUC', 128, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Atatürk Bulvarı Altgeçidi Riskli İkmal Sandığı etkinliği (Dalga 2, 4, 6...):
 * 45 saniyelik geri sayım, yeşil/altın sinyal dumanı, üst pusula "İKMAL" işareti ve 2x Hasar/Puan ödülü.
 */
export function createUnderpassSupplyDrop({
  scene,
  gameState,
  effects,
  audio,
  radio,
  onClaim,
  onExpire,
}) {
  const root = new THREE.Group();
  root.name = 'underpass_supply_drop';
  root.userData.ignoreRaycast = true;
  root.visible = false;
  scene.add(root);

  const goldCrateMat = new THREE.MeshStandardMaterial({
    color: 0xb68b2e,
    roughness: 0.38,
    metalness: 0.62,
  });
  const oliveTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2c3626,
    roughness: 0.65,
    metalness: 0.35,
  });
  const labelMat = new THREE.MeshStandardMaterial({
    map: createGoldDropLabelTexture(),
    roughness: 0.45,
  });
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x5eff96,
    toneMapped: false,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xf5ca52,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  const crateBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.66, 0.78), goldCrateMat);
  crateBase.position.y = 0.33;
  crateBase.castShadow = true;
  crateBase.receiveShadow = true;
  root.add(crateBase);

  const crateLid = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 0.84), oliveTrimMat);
  crateLid.position.y = 0.7;
  root.add(crateLid);

  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.32), labelMat);
  frontPlate.position.set(0, 0.34, 0.395);
  const backPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.32), labelMat);
  backPlate.position.set(0, 0.34, -0.395);
  backPlate.rotation.y = Math.PI;
  root.add(frontPlate, backPlate);

  const beaconMast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.45, 8), oliveTrimMat);
  beaconMast.position.set(0.42, 0.94, 0);
  const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), beaconMat);
  beaconOrb.position.set(0.42, 1.2, 0);
  root.add(beaconMast, beaconOrb);

  const haloRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.08, 28), haloMat);
  haloRing.rotation.x = -Math.PI / 2;
  haloRing.position.y = 0.05;
  root.add(haloRing);

  const dropLight = new THREE.PointLight(0x70ff98, 0, 18, 1.5);
  dropLight.position.set(0, 1.4, 0);
  root.add(dropLight);

  let active = false;
  let timer = 0;
  let smokeTimer = 0;
  let pulseTime = 0;
  let spotCursor = 0;
  const pos = root.position;
  const camDir = new THREE.Vector3();
  const toTarget = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();

  function syncState() {
    const sd = gameState.world.supplyDrop;
    if (!sd) return;
    sd.active = active;
    sd.x = pos.x;
    sd.y = pos.y;
    sd.z = pos.z;
    sd.timer = Math.max(0, timer);
    sd.maxTimer = DROP_LIFETIME_SEC;
  }

  function spawnForWave(waveNum) {
    if (waveNum < 2 || waveNum % 2 !== 0) return false;
    const spot = UNDERPASS_DROP_SPOTS[spotCursor % UNDERPASS_DROP_SPOTS.length];
    spotCursor += 1;

    pos.set(spot.x, spot.y, spot.z);
    active = true;
    timer = DROP_LIFETIME_SEC;
    smokeTimer = 0;
    pulseTime = 0;
    root.visible = true;
    dropLight.intensity = 24;
    syncState();

    audio.playSupplyDropCue?.();
    radio?.trigger?.('supply_drop_spawn');
    return true;
  }

  function isLookedAt(camera, playerPos) {
    if (!active) return false;
    if (Math.abs(playerPos.y - pos.y) > 2.4) return false;
    const dist = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
    if (dist > 3.2) return false;

    camera.getWorldDirection(camDir);
    lookTarget.set(pos.x, pos.y + 0.55, pos.z);
    toTarget.copy(lookTarget).sub(camera.position).normalize();
    return camDir.dot(toTarget) > 0.52;
  }

  function getInteractPrompt(camera, playerPos) {
    if (!isLookedAt(camera, playerPos)) return null;
    const sec = Math.ceil(timer);
    return `[F] Altgeçit Altın İkmal Sandığını Al (${sec} sn • +600 P & 2x Güç)`;
  }

  function interact(camera, playerPos) {
    if (!isLookedAt(camera, playerPos)) return false;
    active = false;
    timer = 0;
    root.visible = false;
    dropLight.intensity = 0;
    syncState();

    audio.playSupplyDropCue?.();
    radio?.trigger?.('supply_drop_claimed');
    onClaim?.();
    return true;
  }

  function update(rawDt) {
    if (!active || gameState.phase !== 'playing') return;
    const dt = Math.min(rawDt, 0.05);
    timer -= dt;
    pulseTime += dt;

    const blink = 0.55 + 0.45 * Math.sin(pulseTime * 7.5);
    beaconOrb.scale.setScalar(0.9 + blink * 0.28);
    beaconMat.color.setHex(Math.sin(pulseTime * 5.2) > 0 ? 0x5eff96 : 0xffd85a);
    dropLight.intensity = 18 + blink * 12;
    haloRing.rotation.z += dt * 1.4;
    haloMat.opacity = 0.3 + blink * 0.25;

    smokeTimer -= dt;
    if (smokeTimer <= 0) {
      smokeTimer = 0.14;
      effects.spawnSupplyDropSmoke?.(pos);
    }

    syncState();

    if (timer <= 0) {
      active = false;
      root.visible = false;
      dropLight.intensity = 0;
      syncState();
      radio?.trigger?.('supply_drop_expired');
      onExpire?.();
    }
  }

  function reset() {
    active = false;
    timer = 0;
    root.visible = false;
    dropLight.intensity = 0;
    syncState();
  }

  function dispose() {
    reset();
    root.traverse((obj) => {
      if (obj.isMesh) obj.geometry?.dispose();
    });
    goldCrateMat.dispose();
    oliveTrimMat.dispose();
    labelMat.map?.dispose();
    labelMat.dispose();
    beaconMat.dispose();
    haloMat.dispose();
    scene.remove(root);
  }

  return {
    spawnForWave,
    getInteractPrompt,
    interact,
    isActive: () => active,
    update,
    reset,
    dispose,
  };
}
