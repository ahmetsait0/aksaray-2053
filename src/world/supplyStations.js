import * as THREE from 'three';

/**
 * Karakol zemin kat ikmal istasyonları:
 * 1) Mühimmat & Bomba Sandığı (15 sn soğuma süreli, ana/tabanca yedek + 3 el bombası)
 * 2) İlk Yardım Çantası (dalga başına 1 kez +50 HP / +25 AP)
 */
const AMMO_COOLDOWN_SEC = 15;

function createMilitaryLabelTexture(bg, border, textColor, line1, line2) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = textColor;
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 128, 34);
  ctx.font = 'bold 16px monospace';
  ctx.fillText(line2, 128, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSupplyStations(scene, materials, colliders, gameState) {
  const floorY = 0.22;
  const group = new THREE.Group();
  scene.add(group);

  const crateMat = new THREE.MeshStandardMaterial({
    color: 0x3b482e,
    roughness: 0.65,
    metalness: 0.25,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xd9a12e,
    roughness: 0.45,
    metalness: 0.2,
  });
  const nadeDetailMat = new THREE.MeshStandardMaterial({
    color: 0x263122,
    roughness: 0.5,
    metalness: 0.45,
  });
  const medCaseMat = new THREE.MeshStandardMaterial({
    color: 0xe6ece8,
    roughness: 0.45,
    metalness: 0.1,
  });
  const redCrossMat = new THREE.MeshStandardMaterial({
    color: 0xd62828,
    roughness: 0.4,
  });

  const ammoReadyMat = new THREE.MeshStandardMaterial({
    color: 0x3cff7a,
    emissive: 0x28e066,
    emissiveIntensity: 2.2,
  });
  const medReadyMat = new THREE.MeshStandardMaterial({
    color: 0x3cff7a,
    emissive: 0x28e066,
    emissiveIntensity: 2.2,
  });

  // 1. Mühimmat & Bomba Sandığı (Güney iç duvar önü, merdivenden uzak)
  const ammoPos = new THREE.Vector3(-0.35, floorY, 4.15);
  const ammoCrate = new THREE.Group();
  ammoCrate.position.copy(ammoPos);

  const ammoBase = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.56, 0.64), crateMat);
  ammoBase.position.y = 0.28;
  ammoBase.castShadow = true;
  ammoBase.receiveShadow = true;
  ammoCrate.add(ammoBase);

  const ammoLid = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.1, 0.7),
    materials.lampMetal
  );
  ammoLid.position.y = 0.6;
  ammoLid.castShadow = true;
  ammoCrate.add(ammoLid);

  const ammoBand = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.66), stripeMat);
  ammoBand.position.y = 0.43;
  ammoCrate.add(ammoBand);

  const ammoStencilMat = new THREE.MeshStandardMaterial({
    map: createMilitaryLabelTexture('#334028', '#d9a12e', '#f2cf66', '7.62 / 9MM', 'MUHIMMAT • BOMBA'),
    roughness: 0.6,
  });
  const ammoLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.28), ammoStencilMat);
  ammoLabel.position.set(0, 0.25, -0.325);
  ammoLabel.rotation.y = Math.PI;
  ammoCrate.add(ammoLabel);

  for (const lx of [-0.38, 0.38]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.04), materials.lampMetal);
    latch.position.set(lx, 0.56, -0.34);
    ammoCrate.add(latch);
  }

  for (const nx of [-0.3, -0.15, 0]) {
    const miniNade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.034, 0.09, 8),
      nadeDetailMat
    );
    miniNade.position.set(nx, 0.695, 0.06);
    ammoCrate.add(miniNade);
  }

  const ammoLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.04), ammoReadyMat);
  ammoLed.position.set(0.36, 0.66, -0.34);
  ammoCrate.add(ammoLed);

  group.add(ammoCrate);
  colliders.push({
    minX: -0.95,
    maxX: 0.25,
    minY: floorY,
    maxY: floorY + 0.7,
    minZ: 3.8,
    maxZ: 4.5,
  });

  // 2. İlk Yardım Çantası (Güneybatı komuta masasının üstü: y = 1.10)
  const medPos = new THREE.Vector3(-3.7, floorY + 0.88, 3.1);
  const medKit = new THREE.Group();
  medKit.position.copy(medPos);
  medKit.rotation.y = 0.22;

  const medBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.44), medCaseMat);
  medBody.position.y = 0.11;
  medBody.castShadow = true;
  medBody.receiveShadow = true;
  medKit.add(medBody);

  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.065), redCrossMat);
  crossH.position.set(0, 0.225, 0);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.22), redCrossMat);
  crossV.position.set(0, 0.225, 0);
  medKit.add(crossH, crossV);

  const medHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.05, 0.04),
    materials.lampMetal
  );
  medHandle.position.set(0, 0.15, -0.23);
  medKit.add(medHandle);

  const medStencilMat = new THREE.MeshStandardMaterial({
    map: createMilitaryLabelTexture('#dfe7e2', '#c62828', '#b71c1c', 'ASKERI SIHHİYE', 'ILK YARDIM +50HP'),
    roughness: 0.45,
  });
  const medLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.15), medStencilMat);
  medLabel.position.set(0, 0.11, -0.225);
  medLabel.rotation.y = Math.PI;
  medKit.add(medLabel);

  const medLed = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.03), medReadyMat);
  medLed.position.set(0.22, 0.23, -0.18);
  medKit.add(medLed);

  group.add(medKit);

  const ammoTarget = new THREE.Vector3(ammoPos.x, ammoPos.y + 0.55, ammoPos.z);
  const medTarget = new THREE.Vector3(medPos.x, medPos.y + 0.18, medPos.z);
  const camDir = new THREE.Vector3();
  const toTarget = new THREE.Vector3();

  let pulseTime = 0;

  function isAmmoAvailable() {
    return (gameState.world.supplyAmmoCooldown ?? 0) <= 0;
  }

  function isMedAvailable() {
    return (gameState.world.supplyMedUsedWave ?? 0) < (gameState.wave?.number ?? 1);
  }

  function syncLeds(dt = 0) {
    pulseTime += dt;
    const pulse = 1.6 + Math.sin(pulseTime * 4.5) * 0.6;
    const ammoOk = isAmmoAvailable();
    ammoReadyMat.color.setHex(ammoOk ? 0x3cff7a : 0xe59228);
    ammoReadyMat.emissive.setHex(ammoOk ? 0x28e066 : 0x804a10);
    ammoReadyMat.emissiveIntensity = ammoOk ? pulse : 0.45;

    const medOk = isMedAvailable();
    medReadyMat.color.setHex(medOk ? 0x3cff7a : 0xe59228);
    medReadyMat.emissive.setHex(medOk ? 0x28e066 : 0x804a10);
    medReadyMat.emissiveIntensity = medOk ? pulse : 0.45;
  }

  function findLookedStation(camera, playerPos) {
    if (playerPos.y < -1.0 || playerPos.y > 2.2) return null;
    camera.getWorldDirection(camDir);

    const candidates = [
      { id: 'ammo', target: ammoTarget },
      { id: 'med', target: medTarget },
    ];

    let best = null;
    let bestScore = -1;

    for (const c of candidates) {
      const dist = Math.hypot(playerPos.x - c.target.x, playerPos.z - c.target.z);
      if (dist > 2.95) continue;
      toTarget.copy(c.target).sub(camera.position).normalize();
      const dot = camDir.dot(toTarget);
      if (dot > 0.62 && dot > bestScore) {
        bestScore = dot;
        best = c.id;
      }
    }
    return best;
  }

  function getInteractPrompt(camera, playerPos) {
    const station = findLookedStation(camera, playerPos);
    if (!station) return null;

    if (station === 'ammo') {
      if (isAmmoAvailable()) {
        return '[F] Mühimmat ve Bomba Yenile';
      }
      const sec = Math.ceil(gameState.world.supplyAmmoCooldown ?? 0);
      return `Mühimmat Sandığı Hazırlanıyor (${sec} sn)`;
    }
    return isMedAvailable()
      ? '[F] Can/Zırh Yenile (+50 HP / +25 AP)'
      : 'İlk Yardım Çantası Kullanıldı (Sonraki Dalgada Yenilenir)';
  }

  function interact(camera, playerPos, handlers = {}) {
    const station = findLookedStation(camera, playerPos);
    if (!station) return false;

    const waveNum = gameState.wave?.number ?? 1;
    if (station === 'ammo') {
      if (!isAmmoAvailable()) return false;
      gameState.world.supplyAmmoCooldown = AMMO_COOLDOWN_SEC;
      handlers.onRefillAmmo?.();
      syncLeds(0);
      return true;
    }

    if (station === 'med') {
      if (!isMedAvailable()) return false;
      gameState.world.supplyMedUsedWave = waveNum;
      handlers.onRefillHealth?.();
      syncLeds(0);
      return true;
    }

    return false;
  }

  function resetForWave() {
    gameState.world.supplyAmmoCooldown = 0;
    gameState.world.supplyMedUsedWave = 0;
    syncLeds(0);
  }

  function update(dt) {
    if ((gameState.world.supplyAmmoCooldown ?? 0) > 0) {
      gameState.world.supplyAmmoCooldown = Math.max(
        0,
        gameState.world.supplyAmmoCooldown - dt
      );
    }
    syncLeds(dt);
  }

  return {
    getInteractPrompt,
    interact,
    resetForWave,
    update,
  };
}
