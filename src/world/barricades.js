import * as THREE from 'three';

function createPlankWoodTexture(maxAnisotropy = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#7a5433';
  ctx.fillRect(0, 0, 256, 128);

  // Ahşap damar çizgileri
  for (let y = 0; y < 128; y += 6) {
    const shade = (y % 18 === 0) ? 'rgba(42, 26, 14, 0.32)' : 'rgba(138, 98, 58, 0.22)';
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, 256, 2 + (y % 3));
  }

  // Yıpranmış kir lekeleri ve kenar çerçevesi
  ctx.fillStyle = 'rgba(28, 20, 12, 0.25)';
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillRect(0, 116, 256, 12);
  ctx.fillRect(0, 0, 14, 128);
  ctx.fillRect(242, 0, 14, 128);

  // Köşe çivi / perçin noktaları
  ctx.fillStyle = '#24272a';
  for (const nx of [18, 238]) {
    for (const ny of [26, 102]) {
      ctx.beginPath();
      ctx.arc(nx, ny, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function computeBarricadeStage(hp, maxHp = 100) {
  if (hp <= 0) return 0;
  const pct = (hp / maxHp) * 100;
  if (pct >= 75) return 4;
  if (pct >= 50) return 3;
  if (pct >= 25) return 2;
  return 1;
}

const BARRICADE_DEFS = [
  {
    id: 'door_west',
    label: 'Batı Kapısı Barikatı',
    kind: 'door',
    axis: 'z',
    center: { x: -5.0, y: 0.22, z: 0.0 },
    span: 2.38,
    outNormal: { x: -1, y: 0, z: 0 },
    attackPos: { x: -5.72, y: 0.22, z: 0.0 },
    insideAttackPos: { x: -4.22, y: 0.22, z: 0.0 },
    attackSpread: 0.42,
    insidePos: { x: -3.7, y: 0.22, z: 0.0 },
    plankYs: [0.42, 0.74, 1.06, 1.38],
    plankHeight: 0.21,
    plankThick: 0.08,
    doorCollider: { minX: -5.24, maxX: -4.76, minY: 0.22, maxY: 2.5, minZ: -1.25, maxZ: 1.25 },
    hitY: 1.05,
  },
  {
    id: 'door_north',
    label: 'Kuzey Kapısı Barikatı',
    kind: 'door',
    axis: 'x',
    center: { x: 0.6, y: 0.22, z: -5.0 },
    span: 2.38,
    outNormal: { x: 0, y: 0, z: -1 },
    attackPos: { x: 0.6, y: 0.22, z: -5.72 },
    insideAttackPos: { x: 0.6, y: 0.22, z: -4.22 },
    attackSpread: 0.42,
    insidePos: { x: 0.6, y: 0.22, z: -3.7 },
    plankYs: [0.42, 0.74, 1.06, 1.38],
    plankHeight: 0.21,
    plankThick: 0.08,
    doorCollider: { minX: -0.65, maxX: 1.85, minY: 0.22, maxY: 2.5, minZ: -5.24, maxZ: -4.76 },
    hitY: 1.05,
  },
  {
    id: 'window_east',
    label: 'Doğu Mazgal Barikatı',
    kind: 'window',
    axis: 'z',
    center: { x: 5.0, y: 0.22, z: -2.6 },
    span: 2.74,
    outNormal: { x: 1, y: 0, z: 0 },
    attackPos: { x: 5.72, y: 0.22, z: -1.62 },
    insideAttackPos: { x: 4.22, y: 0.22, z: -3.45 },
    attackSpread: 0.22,
    insidePos: { x: 3.8, y: 0.22, z: -3.45 },
    vaultMid: { x: 5.0, y: 2.42, z: -2.6 },
    plankYs: [1.4, 1.58, 1.76, 1.94],
    plankHeight: 0.11,
    plankThick: 0.075,
    doorCollider: null,
    hitY: 1.65,
  },
  {
    id: 'window_south',
    label: 'Güney Mazgal Barikatı',
    kind: 'window',
    axis: 'x',
    center: { x: 2.9, y: 0.22, z: 5.0 },
    span: 3.74,
    outNormal: { x: 0, y: 0, z: 1 },
    attackPos: { x: 1.85, y: 0.22, z: 5.72 },
    insideAttackPos: { x: 1.85, y: 0.22, z: 4.22 },
    attackSpread: 0.28,
    insidePos: { x: 1.85, y: 0.22, z: 3.8 },
    vaultMid: { x: 1.85, y: 2.42, z: 5.0 },
    plankYs: [1.4, 1.58, 1.76, 1.94],
    plankHeight: 0.11,
    plankThick: 0.075,
    doorCollider: null,
    hitY: 1.65,
  },
];

/**
 * Karakol zemin kat 4 savunma noktası (2 ana kapı + 2 mazgal penceresi):
 * 4 görsel aşamalı ahşap/çelik barikatlar, akıllı zombi-only kapı engeli,
 * hasar sarsıntısı ve Co-op uyumlu merkezi `gameState.barricades` entegrasyonu.
 */
export function buildBarricades(scene, materials, gameState, { maxAnisotropy = 8 } = {}) {
  const root = new THREE.Group();
  root.name = 'karakol_barricades';
  root.userData.ignoreRaycast = true;
  scene.add(root);

  const woodTex = createPlankWoodTexture(maxAnisotropy);
  const woodBaseMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    bumpMap: woodTex,
    bumpScale: 0.03,
    roughness: 0.86,
    metalness: 0.05,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x353c43,
    roughness: 0.48,
    metalness: 0.72,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x242a30,
    roughness: 0.56,
    metalness: 0.65,
  });

  const entryMap = new Map();
  const list = [];
  const camDir = new THREE.Vector3();
  const toTarget = new THREE.Vector3();

  function applyVisualStage(entry) {
    const st = gameState.barricades[entry.id];
    const stage = computeBarricadeStage(st.hp, st.maxHp);
    st.stage = stage;
    st.breached = st.hp <= 0;

    entry.planks.forEach((plank, idx) => {
      const visible = idx < stage;
      plank.group.visible = visible;
      if (!visible) return;
      // Hasarlı aşamalarda üst kalaslarda hafif çatlak / eğim görünümü
      if (stage === 1 && idx === 0) {
        plank.group.rotation.z = -0.09;
      } else if (stage === 2 && idx === 1) {
        plank.group.rotation.z = 0.075;
      } else if (stage === 3 && idx === 2) {
        plank.group.rotation.z = -0.045;
      } else {
        plank.group.rotation.z = plank.baseTilt;
      }
    });

    // Durum şeridi (sağlam=yeşil, hasarlı=kehribar, kritik/saldırı/kırık=kırmızı)
    if (st.hp <= 0) {
      entry.statusMat.color.setHex(0xff2b22);
      entry.statusMat.emissive.setHex(0xd91a12);
      entry.statusMat.emissiveIntensity = 1.9;
    } else if (entry.hitFlashTimer > 0 || st.underAttack) {
      entry.statusMat.color.setHex(0xff6b2b);
      entry.statusMat.emissive.setHex(0xff4216);
      entry.statusMat.emissiveIntensity = 2.6;
    } else if (stage <= 2) {
      entry.statusMat.color.setHex(0xf5a623);
      entry.statusMat.emissive.setHex(0xc97b10);
      entry.statusMat.emissiveIntensity = 1.7;
    } else {
      entry.statusMat.color.setHex(0x3cff7a);
      entry.statusMat.emissive.setHex(0x22c856);
      entry.statusMat.emissiveIntensity = 1.2;
    }
  }

  for (const def of BARRICADE_DEFS) {
    const group = new THREE.Group();
    group.position.set(def.center.x, 0, def.center.z);
    if (def.axis === 'z') {
      group.rotation.y = Math.PI / 2;
    }

    // Sabit yan çelik ankraj rayları (barikat tamamen kırılsa da montaj yuvası görünür)
    const railH = def.kind === 'door' ? 1.52 : 1.04;
    const railY = def.kind === 'door' ? 0.96 : 1.84;
    const railGeo = new THREE.BoxGeometry(0.08, railH, 0.14);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(side * (def.span / 2 - 0.04), railY, 0);
      rail.castShadow = true;
      rail.receiveShadow = true;
      group.add(rail);
    }

    // Her barikatın kendine özel durum LED şeridi ve hafif darbe emisyonlu materyali
    const statusMat = new THREE.MeshStandardMaterial({
      color: 0x3cff7a,
      emissive: 0x22c856,
      emissiveIntensity: 1.2,
      roughness: 0.28,
    });
    const statusStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.045, 0.16),
      statusMat
    );
    statusStrip.position.set(0, railY + railH / 2 + 0.03, 0);
    group.add(statusStrip);

    const plankMat = woodBaseMat.clone();
    const planks = [];
    const plankGeo = new THREE.BoxGeometry(def.span - 0.1, def.plankHeight, def.plankThick);
    const strapGeo = new THREE.BoxGeometry(0.11, def.plankHeight + 0.02, def.plankThick + 0.024);

    def.plankYs.forEach((py, idx) => {
      const pg = new THREE.Group();
      const baseTilt = ((idx % 2 === 0 ? 1 : -1) * 0.012);
      pg.position.set(0, py, idx % 2 === 0 ? 0.015 : -0.015);
      pg.rotation.z = baseTilt;

      const board = new THREE.Mesh(plankGeo, plankMat);
      board.castShadow = true;
      board.receiveShadow = true;
      pg.add(board);

      // Sol, orta ve sağ çelik takviye şeritleri
      for (const sx of [-def.span * 0.36, 0, def.span * 0.36]) {
        const strap = new THREE.Mesh(strapGeo, steelMat);
        strap.position.x = sx;
        pg.add(strap);
      }

      group.add(pg);
      planks.push({ group: pg, baseY: py, baseTilt });
    });

    root.add(group);

    const hitPoint = new THREE.Vector3(
      def.center.x + def.outNormal.x * 0.08,
      def.hitY,
      def.center.z + def.outNormal.z * 0.08
    );
    const lookTarget = new THREE.Vector3(def.center.x, def.hitY, def.center.z);

    const entry = {
      ...def,
      group,
      planks,
      plankMat,
      statusMat,
      hitPoint,
      lookTarget,
      hitShakeTimer: 0,
      hitFlashTimer: 0,
      underAttackTimer: 0,
      repairFlashTimer: 0,
      baseCenterX: def.center.x,
      baseCenterZ: def.center.z,
    };

    entryMap.set(def.id, entry);
    list.push(entry);
    applyVisualStage(entry);
  }

  function getById(id) {
    return entryMap.get(id) || null;
  }

  function isBlockedForZombie(id) {
    const st = gameState.barricades[id];
    return Boolean(st && st.hp > 0);
  }

  const activeDoorColliders = [];
  function getZombieDoorColliders() {
    activeDoorColliders.length = 0;
    for (let i = 0; i < list.length; i += 1) {
      const e = list[i];
      if (e.kind === 'door' && e.doorCollider && gameState.barricades[e.id].hp > 0) {
        activeDoorColliders.push(e.doorCollider);
      }
    }
    return activeDoorColliders;
  }

  function damageBarricade(id, amount) {
    const entry = entryMap.get(id);
    if (!entry) return { damaged: false, broken: false };
    const st = gameState.barricades[id];
    if (st.hp <= 0) return { damaged: false, broken: false };

    const dmg = Math.max(1, Math.round(amount));
    st.hp = Math.max(0, st.hp - dmg);
    st.underAttack = true;
    entry.underAttackTimer = 3.0;
    entry.hitShakeTimer = 0.22;
    entry.hitFlashTimer = 0.16;

    const broken = st.hp <= 0;
    applyVisualStage(entry);

    return {
      damaged: true,
      broken,
      label: entry.label,
      hp: st.hp,
      hitPoint: entry.hitPoint.clone(),
      hitNormal: new THREE.Vector3(entry.outNormal.x, 0.2, entry.outNormal.z).normalize(),
    };
  }

  function repairBarricade(id, amount) {
    const entry = entryMap.get(id);
    if (!entry) return { healed: 0 };
    const st = gameState.barricades[id];
    if (st.hp >= st.maxHp) return { healed: 0 };

    const prevStage = st.stage;
    const prevHp = st.hp;
    st.hp = Math.min(st.maxHp, st.hp + amount);
    const healed = st.hp - prevHp;
    entry.repairFlashTimer = 0.14;

    applyVisualStage(entry);
    const stageChanged = st.stage > prevStage;

    return {
      healed,
      hp: st.hp,
      maxHp: st.maxHp,
      stageChanged,
      point: entry.lookTarget.clone(),
      normal: new THREE.Vector3(-entry.outNormal.x, 0.35, -entry.outNormal.z).normalize(),
    };
  }

  function findLookedTarget(camera, playerPos) {
    if (playerPos.y < -0.6 || playerPos.y > 2.2) return null;
    camera.getWorldDirection(camDir);

    let best = null;
    let bestScore = -1;

    for (let i = 0; i < list.length; i += 1) {
      const e = list[i];
      const st = gameState.barricades[e.id];
      if (!st || st.hp >= st.maxHp) continue;

      const dist = Math.hypot(playerPos.x - e.center.x, playerPos.z - e.center.z);
      if (dist > 3.65) continue;

      toTarget.copy(e.lookTarget).sub(camera.position).normalize();
      const dot = camDir.dot(toTarget);
      if (dot > 0.56 && dot > bestScore) {
        bestScore = dot;
        best = {
          id: e.id,
          label: e.label,
          kind: e.kind,
          hp: st.hp,
          maxHp: st.maxHp,
          stage: st.stage,
          pct: Math.round((st.hp / st.maxHp) * 100),
        };
      }
    }
    return best;
  }

  function update(dt) {
    for (let i = 0; i < list.length; i += 1) {
      const e = list[i];
      const st = gameState.barricades[e.id];

      if (e.hitShakeTimer > 0) {
        e.hitShakeTimer = Math.max(0, e.hitShakeTimer - dt);
        const amp = (e.hitShakeTimer / 0.22) * 0.045;
        const j = (Math.random() - 0.5) * 2 * amp;
        e.group.position.set(
          e.baseCenterX + e.outNormal.x * j,
          0,
          e.baseCenterZ + e.outNormal.z * j
        );
      } else {
        e.group.position.set(e.baseCenterX, 0, e.baseCenterZ);
      }

      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
        e.plankMat.emissive.setHex(0x6e1e0c);
        e.plankMat.emissiveIntensity = (e.hitFlashTimer / 0.16) * 1.1;
      } else if (e.repairFlashTimer > 0) {
        e.repairFlashTimer = Math.max(0, e.repairFlashTimer - dt);
        e.plankMat.emissive.setHex(0x287a38);
        e.plankMat.emissiveIntensity = (e.repairFlashTimer / 0.14) * 0.55;
      } else {
        e.plankMat.emissiveIntensity = 0;
      }

      if (e.underAttackTimer > 0) {
        e.underAttackTimer = Math.max(0, e.underAttackTimer - dt);
        st.underAttack = e.underAttackTimer > 0;
        if (!st.underAttack) {
          applyVisualStage(e);
        }
      }
    }
  }

  function repairAll() {
    for (let i = 0; i < list.length; i += 1) {
      const e = list[i];
      const st = gameState.barricades[e.id];
      st.hp = st.maxHp;
      st.stage = 4;
      st.underAttack = false;
      st.breached = false;
      e.underAttackTimer = 0;
      e.repairFlashTimer = 0.25;
      applyVisualStage(e);
    }
  }

  function reset() {
    for (let i = 0; i < list.length; i += 1) {
      const e = list[i];
      const st = gameState.barricades[e.id];
      st.hp = st.maxHp;
      st.stage = 4;
      st.underAttack = false;
      st.breached = false;
      e.hitShakeTimer = 0;
      e.hitFlashTimer = 0;
      e.repairFlashTimer = 0;
      e.underAttackTimer = 0;
      e.group.position.set(e.baseCenterX, 0, e.baseCenterZ);
      e.plankMat.emissiveIntensity = 0;
      applyVisualStage(e);
    }
  }

  return {
    list,
    getById,
    isBlockedForZombie,
    getZombieDoorColliders,
    damageBarricade,
    repairBarricade,
    repairAll,
    findLookedTarget,
    update,
    reset,
  };
}
