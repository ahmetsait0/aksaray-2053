import * as THREE from 'three';

export const SHAFT_BOUNDS = {
  minX: -3.2,
  maxX: -1.4,
  minZ: -4.4,
  maxZ: -2.6,
};

function createHazardStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e0a81e';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#1b1f24';
  for (let i = -256; i < 512; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 24, 0);
    ctx.lineTo(i - 232, 256);
    ctx.lineTo(i - 256, 256);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createPlaqueTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#20262c';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#e0a81e';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KARAKOL SERVİS KAPISI', 256, 48);

  ctx.fillStyle = '#cfd6dc';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('BAKIM ŞAFTI — YETKİLİ PERSONEL', 256, 90);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addNicheBox(scene, colliders, minX, maxX, minY, maxY, minZ, maxZ, mat) {
  const w = maxX - minX;
  const h = maxY - minY;
  const d = maxZ - minZ;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  colliders.push({ minX, maxX, minY, maxY, minZ, maxZ });
  return mesh;
}

/**
 * Karakol zemin katından doğrudan altgeçit tüneline inen animasyonlu çelik bakım kapağı,
 * dikey merdiven şaftı ve tünel içi servis nişini oluşturur.
 */
export function buildSecretHatch(scene, materials, colliders, gameState) {
  const { minX, maxX, minZ, maxZ } = SHAFT_BOUNDS;
  const cx = (minX + maxX) / 2; // -2.3
  const cz = (minZ + maxZ) / 2; // -3.5
  const sizeX = maxX - minX; // 1.8
  const sizeZ = maxZ - minZ; // 1.8

  const hazardMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(),
    roughness: 0.65,
    metalness: 0.2,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x2f363d,
    roughness: 0.48,
    metalness: 0.65,
  });
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: createPlaqueTexture(),
    roughness: 0.45,
  });
  const statusLampMat = new THREE.MeshStandardMaterial({
    color: 0xff2b22,
    emissive: 0xff2218,
    emissiveIntensity: 2.6,
    roughness: 0.25,
  });

  // 1. Zemin Kat Sarı-Siyah Çelik Çerçeve Yakası (Y = 0.22)
  const collarH = 0.08;
  const frameT = 0.14;
  const collarY = 0.22 + collarH / 2;
  const makeCollar = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, collarH, d), hazardMat);
    m.position.set(x, collarY, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  makeCollar(sizeX + frameT * 2, frameT, cx, minZ - frameT / 2);
  makeCollar(sizeX + frameT * 2, frameT, cx, maxZ + frameT / 2);
  makeCollar(frameT, sizeZ, minX - frameT / 2, cz);
  makeCollar(frameT, sizeZ, maxX + frameT / 2, cz);

  // Kırmızı (kapalı) / Yeşil (açık) durum uyarı lambası
  const lampPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.22, 0.14),
    darkSteelMat
  );
  lampPost.position.set(maxX + frameT * 0.5, 0.22 + 0.11, minZ - frameT * 0.5);
  scene.add(lampPost);

  const statusLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 8),
    statusLampMat
  );
  statusLamp.position.set(maxX + frameT * 0.5, 0.22 + 0.25, minZ - frameT * 0.5);
  scene.add(statusLamp);

  // 2. Menteşeli Ağır Çelik Bakım Kapağı (pivot Kuzey kenarda Z = minZ)
  const hatchPivot = new THREE.Group();
  hatchPivot.position.set(cx, 0.25, minZ);

  const lidPlate = new THREE.Mesh(
    new THREE.BoxGeometry(sizeX - 0.04, 0.07, sizeZ - 0.04),
    darkSteelMat
  );
  lidPlate.position.set(0, 0, sizeZ / 2);
  lidPlate.castShadow = true;
  lidPlate.receiveShadow = true;
  hatchPivot.add(lidPlate);

  const lidTrim = new THREE.Mesh(
    new THREE.BoxGeometry(sizeX - 0.22, 0.085, 0.16),
    hazardMat
  );
  lidTrim.position.set(0, 0.01, sizeZ - 0.16);
  hatchPivot.add(lidTrim);

  const handleBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.06, 0.07),
    materials.lampMetal
  );
  handleBar.position.set(0, 0.065, sizeZ - 0.26);
  hatchPivot.add(handleBar);

  // Kapak takviye nervürü ve ağır köşe civataları
  const rib = new THREE.Mesh(
    new THREE.BoxGeometry(sizeX - 0.24, 0.025, 0.09),
    materials.lampMetal
  );
  rib.position.set(0, 0.042, sizeZ * 0.45);
  hatchPivot.add(rib);

  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.035, 6);
  for (const bx of [-(sizeX / 2 - 0.14), sizeX / 2 - 0.14]) {
    for (const bz of [0.14, sizeZ - 0.14]) {
      const bolt = new THREE.Mesh(boltGeo, materials.lampMetal);
      bolt.position.set(bx, 0.048, bz);
      hatchPivot.add(bolt);
    }
  }

  scene.add(hatchPivot);

  // 3. Döşeme Kalınlığı Şaft Astarı (Y = -0.65 .. +0.22)
  const linerMat = darkSteelMat;
  addNicheBox(scene, [], minX - 0.12, minX, -0.65, 0.22, minZ - 0.12, maxZ + 0.12, linerMat);
  addNicheBox(scene, [], maxX, maxX + 0.12, -0.65, 0.22, minZ - 0.12, maxZ + 0.12, linerMat);
  addNicheBox(scene, [], minX, maxX, -0.65, 0.22, minZ - 0.12, minZ, linerMat);
  addNicheBox(scene, [], minX, maxX, -0.65, 0.22, maxZ, maxZ + 0.12, linerMat);

  // 4. Dikey Sarı Çelik İniş Merdiveni (Kuzey iç şaft duvarında Z = -4.28)
  const ladderZ = minZ + 0.14;
  for (const rx of [cx - 0.28, cx + 0.28]) {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 5.55, 6),
      materials.guardrailYellow
    );
    rail.position.set(rx, -2.58, ladderZ);
    scene.add(rail);
  }

  const rungCount = 18;
  const rungGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.56, 6);
  rungGeo.rotateZ(Math.PI / 2);
  const rungs = new THREE.InstancedMesh(
    rungGeo,
    materials.guardrailYellow,
    rungCount
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rungCount; i++) {
    const ry = -5.25 + i * 0.315;
    dummy.position.set(cx, ry, ladderZ);
    dummy.updateMatrix();
    rungs.setMatrixAt(i, dummy.matrix);
  }
  rungs.instanceMatrix.needsUpdate = true;
  scene.add(rungs);

  // Şaft içi sıcak kehribar bakım ışığı (1 gölgesiz PointLight)
  const shaftLight = new THREE.PointLight(0xffb85c, 11, 11, 1.7);
  shaftLight.position.set(cx, -2.5, cz);
  scene.add(shaftLight);

  // 5. Altgeçit Tüneli Seviyesi Korumalı Servis Nişi (Y = -5.5 .. -0.65)
  addNicheBox(scene, colliders, minX - 0.35, minX, -5.5, -0.65, -8.0, maxZ + 0.25, materials.concrete);
  addNicheBox(scene, colliders, maxX, maxX + 0.35, -5.5, -0.65, -8.0, maxZ + 0.25, materials.concrete);
  addNicheBox(scene, colliders, minX - 0.35, maxX + 0.35, -5.5, -0.65, minZ - 0.35, minZ, materials.concrete);
  // Güney kapı üstü lento (kapı açıklığı Y = -5.5 .. -2.95)
  addNicheBox(scene, colliders, minX - 0.35, maxX + 0.35, -2.95, -0.65, maxZ - 0.05, maxZ + 0.25, darkSteelMat);

  // Tünel kapı alınlığı + uyarı ikaz lambası
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 0.06), plaqueMat);
  plaque.position.set(cx, -2.45, maxZ + 0.27);
  scene.add(plaque);

  const beacon = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.14, 0.14),
    materials.starGlow
  );
  beacon.position.set(cx, -2.02, maxZ + 0.28);
  scene.add(beacon);

  // Alt niş içindeki kontrol kutusu (aşağıdan kapak açma/kapama noktası)
  const ctrlBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.45, 0.16),
    hazardMat
  );
  ctrlBox.position.set(cx + 0.52, -4.1, minZ + 0.08);
  scene.add(ctrlBox);

  // Animasyon ve etkileşim durumu
  let openAmount = gameState.world.hatchOpen ? 1 : 0;
  let lampPulse = 0;
  let underAttackTimer = 0;
  let lidShakeTimer = 0;
  const basePivotY = 0.25;

  const camDir = new THREE.Vector3();
  const toTarget = new THREE.Vector3();
  const topTarget = new THREE.Vector3(cx, 0.25, cz);
  const bottomBoxTarget = new THREE.Vector3(cx + 0.52, -4.1, minZ + 0.08);
  const bottomOverheadTarget = new THREE.Vector3(cx, 0.0, cz);

  function getHatchState() {
    if (!gameState.barricades) return null;
    return gameState.barricades.hatch || null;
  }

  function syncHatchStage() {
    const hs = getHatchState();
    if (!hs) return;
    const pct = (hs.hp / hs.maxHp) * 100;
    if (hs.hp <= 0) hs.stage = 0;
    else if (pct >= 75) hs.stage = 4;
    else if (pct >= 50) hs.stage = 3;
    else if (pct >= 25) hs.stage = 2;
    else hs.stage = 1;
    hs.breached = hs.hp <= 0;
  }

  function getLookTarget(camera, playerPos) {
    camera.getWorldDirection(camDir);
    let looking = false;

    if (playerPos.y >= -0.6) {
      const dist = Math.hypot(playerPos.x - cx, playerPos.z - cz);
      if (dist <= 3.8) {
        toTarget.copy(topTarget).sub(camera.position).normalize();
        if (camDir.dot(toTarget) > 0.32) looking = true;
      }
    } else if (playerPos.y <= -3.2) {
      const dist = Math.hypot(playerPos.x - cx, playerPos.z - cz);
      if (dist <= 4.2) {
        toTarget.copy(bottomBoxTarget).sub(camera.position).normalize();
        const dotBox = camDir.dot(toTarget);
        toTarget.copy(bottomOverheadTarget).sub(camera.position).normalize();
        const dotTop = camDir.dot(toTarget);
        if (Math.max(dotBox, dotTop) > 0.25) looking = true;
      }
    }

    if (!looking) return null;
    const hs = getHatchState();
    const hp = hs ? hs.hp : 150;
    const maxHp = hs ? hs.maxHp : 150;
    const isOpen = Boolean(gameState.world.hatchOpen);
    return {
      id: 'hatch',
      label: 'Gizli Altgeçit Kapağı',
      kind: 'hatch',
      isOpen,
      hp,
      maxHp,
      pct: Math.round((hp / maxHp) * 100),
      canRepair: !isOpen && hp < maxHp,
    };
  }

  function getInteractPrompt(camera, playerPos) {
    const target = getLookTarget(camera, playerPos);
    if (!target) return null;

    if (target.isOpen) {
      return '[F] Bakım Kapağını Kapat';
    }
    if (target.canRepair) {
      return `[F] BASILI TUT — Kapağı Takviye Et (%${target.pct})  •  [KISA F] Aç`;
    }
    return '[F] Bakım Kapağını Aç';
  }

  function interact(camera, playerPos) {
    if (!getLookTarget(camera, playerPos)) return false;

    const insideShaft =
      playerPos.x >= minX &&
      playerPos.x <= maxX &&
      playerPos.z >= minZ &&
      playerPos.z <= maxZ &&
      playerPos.y > -4.2 &&
      playerPos.y < 0.05;

    if (gameState.world.hatchOpen && insideShaft) {
      return false; // Şaftın tam ortasındayken kapak üzerine kapanmasın
    }

    const closing = Boolean(gameState.world.hatchOpen);
    gameState.world.hatchOpen = !closing;

    const hs = getHatchState();
    if (hs) {
      hs.isOpen = Boolean(gameState.world.hatchOpen);
    }
    if (closing) {
      const hs = getHatchState();
      if (hs && hs.hp <= 0) {
        // Zorla kırılmış kapak tekrar kapatıldığında ilk mandal olarak 25 HP alır
        hs.hp = 25;
        hs.breached = false;
        syncHatchStage();
      }
    }
    return true;
  }

  function damageHatchLock(amount) {
    if (gameState.world.hatchOpen) {
      return { damaged: false, breachedNow: false };
    }
    const hs = getHatchState();
    if (!hs) return { damaged: false, breachedNow: false };

    const dmg = Math.max(1, Math.round(amount));
    hs.hp = Math.max(0, hs.hp - dmg);
    hs.underAttack = true;
    underAttackTimer = 3.5;
    lidShakeTimer = 0.25;
    syncHatchStage();

    let breachedNow = false;
    if (hs.hp <= 0) {
      gameState.world.hatchOpen = true;
      hs.isOpen = true;
      hs.breached = true;
      breachedNow = true;
    }

    return {
      damaged: true,
      breachedNow,
      hp: hs.hp,
      maxHp: hs.maxHp,
      point: new THREE.Vector3(cx, 0.22, cz),
      normal: new THREE.Vector3(0, 1, 0),
    };
  }

  function repairHatchLock(amount) {
    if (gameState.world.hatchOpen) return { healed: 0 };
    const hs = getHatchState();
    if (!hs || hs.hp >= hs.maxHp) return { healed: 0 };

    const prevHp = hs.hp;
    const prevStage = hs.stage;
    hs.hp = Math.min(hs.maxHp, hs.hp + amount);
    const healed = hs.hp - prevHp;
    hs.breached = false;
    underAttackTimer = Math.max(0, underAttackTimer - 0.5);
    hs.underAttack = underAttackTimer > 0;
    syncHatchStage();

    return {
      healed,
      hp: hs.hp,
      maxHp: hs.maxHp,
      stageChanged: hs.stage > prevStage,
      point: new THREE.Vector3(cx, 0.34, cz),
      normal: new THREE.Vector3(0, 1, 0),
    };
  }

  function update(dt) {
    const isOpen = Boolean(gameState.world.hatchOpen);
    const hs = getHatchState();
    const target = isOpen ? 1 : 0;
    openAmount += (target - openAmount) * (1 - Math.exp(-10 * dt));
    hatchPivot.rotation.x = -openAmount * Math.PI * 0.56;

    // Alttan vurulunca kapak zıplama / sarsıntı efekti
    if (lidShakeTimer > 0) {
      lidShakeTimer = Math.max(0, lidShakeTimer - dt);
      const amp = (lidShakeTimer / 0.25) * 0.065;
      hatchPivot.position.y = basePivotY + Math.abs(Math.sin(lidShakeTimer * 55)) * amp;
    } else {
      hatchPivot.position.y = basePivotY;
    }

    if (underAttackTimer > 0) {
      underAttackTimer = Math.max(0, underAttackTimer - dt);
      if (hs) hs.underAttack = underAttackTimer > 0;
    }

    // Durum lambası: açık=kırmızı yanıp sön, zorlanıyor=sarı/kırmızı alarm, hasarlı=kehribar, sağlam=yeşil
    if (isOpen) {
      lampPulse += dt * 7.5;
      const blinkOn = Math.sin(lampPulse) > 0;
      statusLampMat.color.setHex(0xff2b22);
      statusLampMat.emissive.setHex(0xff1e16);
      statusLampMat.emissiveIntensity = blinkOn ? 3.4 : 0.25;
    } else if (underAttackTimer > 0) {
      lampPulse += dt * 13.0;
      const isYellow = Math.sin(lampPulse) > 0;
      statusLampMat.color.setHex(isYellow ? 0xffcc22 : 0xff2b22);
      statusLampMat.emissive.setHex(isYellow ? 0xffaa10 : 0xff1810);
      statusLampMat.emissiveIntensity = 3.5;
    } else if (hs && hs.hp < hs.maxHp) {
      lampPulse += dt * 3.0;
      statusLampMat.color.setHex(0xf5a623);
      statusLampMat.emissive.setHex(0xd98a10);
      statusLampMat.emissiveIntensity = 1.9 + 0.5 * Math.sin(lampPulse);
    } else {
      lampPulse += dt * 1.5;
      statusLampMat.color.setHex(0x3cff7a);
      statusLampMat.emissive.setHex(0x22e060);
      statusLampMat.emissiveIntensity = 2.0 + 0.25 * Math.sin(lampPulse);
    }
  }

  function repairFull() {
    const hs = getHatchState();
    if (hs) {
      hs.hp = hs.maxHp;
      hs.stage = 4;
      hs.isOpen = false;
      hs.underAttack = false;
      hs.breached = false;
    }
    gameState.world.hatchOpen = false;
    underAttackTimer = 0;
    lidShakeTimer = 0;
  }

  function reset() {
    const hs = getHatchState();
    if (hs) {
      hs.hp = hs.maxHp;
      hs.stage = 4;
      hs.isOpen = false;
      hs.underAttack = false;
      hs.breached = false;
    }
    underAttackTimer = 0;
    lidShakeTimer = 0;
    hatchPivot.position.y = basePivotY;
  }

  function isInsideOpenShaft(x, z) {
    return (
      gameState.world.hatchOpen &&
      x >= minX &&
      x <= maxX &&
      z >= minZ &&
      z <= maxZ
    );
  }

  return {
    update,
    reset,
    getLookTarget,
    getInteractPrompt,
    interact,
    damageHatchLock,
    repairHatchLock,
    repairFull,
    isInsideOpenShaft,
    ladderVolume: {
      minX,
      maxX,
      minZ,
      maxZ,
      minY: -5.5,
      maxY: 0.22,
    },
  };
}
