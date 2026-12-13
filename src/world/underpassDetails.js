import * as THREE from 'three';
import { applyBoxWorldUVs } from './textures.js';

function createCanvasTexture(w, h, drawFn, anisotropy = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(16, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Altgeçit istinat duvarlarındaki yıpranmış turkuaz sekizgen Aksaray Belediyesi Selçuklu arması dokusu.
 */
function createSeljukEmblemTexture(anisotropy) {
  return createCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#b4b5b0';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(40, 42, 40, 0.72)';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.strokeStyle = 'rgba(225, 225, 220, 0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, w - 40, h - 40);

      const cx = w * 0.5;
      const cy = h * 0.5;

      // 8 köşeli Selçuklu Yıldızı (iki döndürülmüş kare)
      for (const rot of [0, Math.PI / 4]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = '#25878e';
        ctx.strokeStyle = '#195a60';
        ctx.lineWidth = 10;
        const s = 264;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.strokeRect(-s / 2, -s / 2, s, s);
        ctx.restore();
      }

      // İç krem/taş rozet & ikonik stilize motif
      ctx.fillStyle = '#d3d2cb';
      ctx.beginPath();
      ctx.arc(cx, cy, 102, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#227c82';
      ctx.lineWidth = 7;
      ctx.stroke();

      // Stilize çift gövde / minare-kemer silueti
      ctx.fillStyle = '#25878e';
      ctx.fillRect(cx - 58, cy - 26, 18, 44);
      ctx.fillRect(cx + 40, cy - 26, 18, 44);
      ctx.beginPath();
      ctx.moveTo(cx - 32, cy + 16);
      ctx.lineTo(cx, cy - 58);
      ctx.lineTo(cx + 32, cy + 16);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#155055';
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AKSARAY', cx, cy + 36);
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('BELEDİYESİ', cx, cy + 62);

      // 2053 yıpranması: dikey yağmur kiri ve sürtünme çizikleri
      const grime = ctx.createLinearGradient(0, 0, 0, h);
      grime.addColorStop(0, 'rgba(35, 34, 30, 0.14)');
      grime.addColorStop(0.65, 'rgba(35, 34, 30, 0.08)');
      grime.addColorStop(1, 'rgba(24, 23, 20, 0.42)');
      ctx.fillStyle = grime;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(180, 180, 174, 0.22)';
      for (let i = 0; i < 48; i++) {
        const sx = ((i * 73) % (w - 40)) + 20;
        const sy = ((i * 137) % (h - 40)) + 20;
        ctx.fillRect(sx, sy, 3 + (i % 7), 10 + (i % 18));
      }
    },
    anisotropy
  );
}

/**
 * Altgeçit duvarlarına turkuaz sekizgen Aksaray Belediyesi Selçuklu arması panelleri yerleştirir.
 */
export function buildWallEmblems(scene, config, getGroundHeight, anisotropy) {
  const { halfWidthZ } = config;
  const tex = createSeljukEmblemTexture(anisotropy);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.78,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

  const emblemXs = [-66, -48, -32, -16, 0, 16, 32, 48, 66];
  const geo = new THREE.PlaneGeometry(1.55, 1.55);

  for (const x of emblemXs) {
    const floorY = getGroundHeight(x, 0, -5);
    for (const side of [-1, 1]) {
      const panel = new THREE.Mesh(geo, mat);
      panel.position.set(x, floorY + 1.45, side * (halfWidthZ - 0.03));
      panel.rotation.y = side === -1 ? 0 : Math.PI;
      panel.receiveShadow = true;
      scene.add(panel);
    }
  }
}

/**
 * İki tünel giriş köprü alınlığına yıpranmış/kirli 2053 askeri karantina afişleri yerleştirir.
 */
export function buildPortalBanners(scene, config, anisotropy) {
  const { tunnelHalfX } = config;

  const makeBannerTexture = ({ topTag, mainText, subText, accentColor, bgTop, bgBot }) =>
    createCanvasTexture(
      1024,
      192,
      (ctx, w, h) => {
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, bgTop);
        bg.addColorStop(1, bgBot);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Sarı-siyah tehlike şeridi kenarları
        for (const bx of [0, w - 58]) {
          ctx.fillStyle = '#d39e22';
          ctx.fillRect(bx, 0, 58, h);
          ctx.fillStyle = '#17191c';
          for (let y = -60; y < h + 60; y += 36) {
            ctx.beginPath();
            ctx.moveTo(bx, y);
            ctx.lineTo(bx + 58, y + 30);
            ctx.lineTo(bx + 58, y + 48);
            ctx.lineTo(bx, y + 18);
            ctx.closePath();
            ctx.fill();
          }
        }

        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 4;
        ctx.strokeRect(64, 8, w - 128, h - 16);

        ctx.fillStyle = accentColor;
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(topTag, w * 0.5, 34);

        ctx.fillStyle = '#eef1ec';
        ctx.font = 'bold 40px sans-serif';
        ctx.fillText(mainText, w * 0.5, 92);

        ctx.fillStyle = 'rgba(20, 22, 24, 0.85)';
        ctx.fillRect(140, 128, w - 280, 42);
        ctx.fillStyle = '#f5c74c';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(subText, w * 0.5, 149);

        // Perçinler ve 2053 is/yağmur yıpranması
        for (let rx = 86; rx <= w - 86; rx += 120) {
          ctx.fillStyle = 'rgba(18, 20, 22, 0.65)';
          ctx.beginPath();
          ctx.arc(rx, 18, 4, 0, Math.PI * 2);
          ctx.arc(rx, h - 18, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        const streak = ctx.createLinearGradient(0, 0, 0, h);
        streak.addColorStop(0, 'rgba(18, 18, 16, 0.36)');
        streak.addColorStop(0.5, 'rgba(18, 18, 16, 0.08)');
        streak.addColorStop(1, 'rgba(14, 14, 12, 0.48)');
        ctx.fillStyle = streak;
        ctx.fillRect(0, 0, w, h);

        for (let i = 0; i < 65; i++) {
          const dx = (i * 157) % w;
          const dy = (i * 43) % h;
          ctx.fillStyle = 'rgba(24, 24, 22, 0.24)';
          ctx.fillRect(dx, dy, 4 + (i % 12), 20 + (i % 45));
        }
      },
      anisotropy
    );

  const swTex = makeBannerTexture({
    topTag: 'TSK • 68. SAVUNMA HATTI',
    mainText: '68 AKSARAY — KARANTİNA BÖLGESİ',
    subText: '2053 — SİVİL GİRİŞİ YASAKTIR',
    accentColor: '#e0a928',
    bgTop: '#2a332a',
    bgBot: '#181e19',
  });

  const neTex = makeBannerTexture({
    topTag: 'ACİL DURUM PROTOKOLÜ • 2053',
    mainText: 'DİKKAT: ALTGEÇİT TEHLİKELİ BÖLGE',
    subText: 'SADECE ASKERİ PERSONEL',
    accentColor: '#e24938',
    bgTop: '#332222',
    bgBot: '#1b1516',
  });

  const bannerGeo = new THREE.PlaneGeometry(15.8, 1.36);

  const swBanner = new THREE.Mesh(
    bannerGeo,
    new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.72, metalness: 0.12 })
  );
  swBanner.position.set(-tunnelHalfX - 0.24, -0.15, 0);
  swBanner.rotation.y = -Math.PI / 2;
  scene.add(swBanner);

  const neBanner = new THREE.Mesh(
    bannerGeo,
    new THREE.MeshStandardMaterial({ map: neTex, roughness: 0.72, metalness: 0.12 })
  );
  neBanner.position.set(tunnelHalfX + 0.24, -0.15, 0);
  neBanner.rotation.y = Math.PI / 2;
  scene.add(neBanner);
}

/**
 * Üst kavşakta Bediüzzaman Cd. üzerine solmuş sarı "AKSARAY BELEDİYESİ" yol yazısı,
 * yön okları, şerit çizgileri ve kırmızı-beyaz kaldırım bordürlerini yerleştirir.
 */
export function buildUpperRoadMarkings(scene, materials, anisotropy) {
  // 1. Solmuş / aşınmış sarı "AKSARAY BELEDİYESİ" asfalt yol yazısı (kavsak_merkez_2.jpg referansı)
  const textTex = createCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(226, 178, 42, 0.88)';
      ctx.font = 'bold 92px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AKSARAY', w * 0.5, 96);

      ctx.font = 'bold 52px sans-serif';
      ctx.fillText('BELEDİYESİ', w * 0.5, 176);

      // Asfalt aşınması ve lastik silinmesi
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 420; i++) {
        const x = (i * 97) % w;
        const y = (i * 53) % h;
        ctx.fillStyle = `rgba(0, 0, 0, ${0.18 + (i % 5) * 0.08})`;
        ctx.fillRect(x, y, 3 + (i % 9), 2 + (i % 5));
      }
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.fillRect(108, 0, 44, h);
      ctx.fillRect(356, 0, 44, h);
      ctx.globalCompositeOperation = 'source-over';
    },
    anisotropy
  );

  const decalMat = new THREE.MeshStandardMaterial({
    map: textTex,
    transparent: true,
    roughness: 0.88,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });

  const textGeo = new THREE.PlaneGeometry(8.6, 4.3);
  for (const cfg of [
    { x: 0, z: -31, rotY: 0 },
    { x: 0, z: 31, rotY: Math.PI },
  ]) {
    const decal = new THREE.Mesh(textGeo, decalMat);
    decal.position.set(cfg.x, 0.032, cfg.z);
    decal.rotation.x = -Math.PI / 2;
    decal.rotation.z = cfg.rotY;
    decal.receiveShadow = true;
    decal.userData.ignoreRaycast = true;
    scene.add(decal);
  }

  // 2. Yön okları (düz ve sağa/sola dönüş)
  const makeArrowTex = (kind) =>
    createCanvasTexture(
      128,
      256,
      (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(222, 226, 228, 0.78)';
        ctx.fillRect(54, 72, 20, 148);
        ctx.beginPath();
        ctx.moveTo(64, 18);
        ctx.lineTo(106, 86);
        ctx.lineTo(22, 86);
        ctx.closePath();
        ctx.fill();

        if (kind === 'turnRight') {
          ctx.fillRect(64, 124, 34, 18);
          ctx.beginPath();
          ctx.moveTo(118, 133);
          ctx.lineTo(92, 108);
          ctx.lineTo(92, 158);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 80; i++) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
          ctx.fillRect((i * 37) % w, (i * 71) % h, 4, 4);
        }
        ctx.globalCompositeOperation = 'source-over';
      },
      anisotropy
    );

  const straightArrowMat = new THREE.MeshStandardMaterial({
    map: makeArrowTex('straight'),
    transparent: true,
    roughness: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  const turnArrowMat = new THREE.MeshStandardMaterial({
    map: makeArrowTex('turnRight'),
    transparent: true,
    roughness: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });

  const arrowGeo = new THREE.PlaneGeometry(1.8, 3.6);
  const arrowPlacements = [
    { x: -4.8, z: -27, rotZ: Math.PI, mat: straightArrowMat },
    { x: 4.8, z: -27, rotZ: 0, mat: turnArrowMat },
    { x: -4.8, z: -43, rotZ: Math.PI, mat: straightArrowMat },
    { x: 4.8, z: -43, rotZ: 0, mat: straightArrowMat },
    { x: 4.8, z: 27, rotZ: 0, mat: straightArrowMat },
    { x: -4.8, z: 27, rotZ: Math.PI, mat: turnArrowMat },
    { x: -35, z: -13.5, rotZ: -Math.PI / 2, mat: straightArrowMat },
    { x: 35, z: 13.5, rotZ: Math.PI / 2, mat: straightArrowMat },
  ];
  for (const a of arrowPlacements) {
    const m = new THREE.Mesh(arrowGeo, a.mat);
    m.position.set(a.x, 0.032, a.z);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = a.rotZ;
    m.userData.ignoreRaycast = true;
    scene.add(m);
  }

  // 3. Üst kavşak şerit çizgileri (InstancedMesh)
  const dashes = [];
  for (let z = -90; z <= -28; z += 5.5) dashes.push({ x: 0, z, rotY: Math.PI / 2 });
  for (let z = 28; z <= 90; z += 5.5) dashes.push({ x: 0, z, rotY: Math.PI / 2 });
  for (let x = -94; x <= -30; x += 5.5) {
    dashes.push({ x, z: -13.5, rotY: 0 });
    dashes.push({ x, z: 13.5, rotY: 0 });
  }
  for (let x = 30; x <= 96; x += 5.5) {
    dashes.push({ x, z: -13.5, rotY: 0 });
    dashes.push({ x, z: 13.5, rotY: 0 });
  }
  const dashGeo = new THREE.BoxGeometry(2.5, 0.014, 0.16);
  const dashMesh = new THREE.InstancedMesh(dashGeo, materials.roadMarkWhite, dashes.length);
  const dummy = new THREE.Object3D();
  dashes.forEach((d, i) => {
    dummy.position.set(d.x, 0.03, d.z);
    dummy.rotation.set(0, d.rotY, 0);
    dummy.updateMatrix();
    dashMesh.setMatrixAt(i, dummy.matrix);
  });
  dashMesh.instanceMatrix.needsUpdate = true;
  dashMesh.userData.ignoreRaycast = true;
  scene.add(dashMesh);

  // 4. Üst cadde kenarları için yıpranmış kırmızı-beyaz bordür şeritleri (görsel)
  const curbStrips = [
    { w: 0.34, d: 68, x: -11.17, z: -58 },
    { w: 0.34, d: 68, x: 11.17, z: -58 },
    { w: 0.34, d: 68, x: -11.17, z: 58 },
    { w: 0.34, d: 68, x: 11.17, z: 58 },
    { w: 74, d: 0.34, x: -63, z: -19.17 },
    { w: 74, d: 0.34, x: 63, z: -19.17 },
    { w: 74, d: 0.34, x: -63, z: 19.17 },
    { w: 74, d: 0.34, x: 63, z: 19.17 },
  ];
  for (const s of curbStrips) {
    const geo = applyBoxWorldUVs(new THREE.BoxGeometry(s.w, 0.14, s.d), 2.4, 2.4, {
      clampSideV: true,
    });
    const mesh = new THREE.Mesh(geo, materials.curbPainted);
    mesh.position.set(s.x, 0.07, s.z);
    mesh.receiveShadow = true;
    mesh.userData.ignoreRaycast = true;
    scene.add(mesh);
  }
}

/**
 * Altgeçit orta refüj gergi halatları ile yan duvar dibi sarı direk + halat bariyerlerini (InstancedMesh) kurar.
 */
export function buildUnderpassCableBarriers(scene, materials, config, getGroundHeight) {
  const { tunnelHalfX, rampOuterX, halfWidthZ } = config;
  const dummy = new THREE.Object3D();

  // 1. Duvar dibi kısa sarı çelik direkler (altgeçit boyunca iki kenarda)
  const wallPostXs = [];
  for (let x = -78; x <= 78; x += 3.6) wallPostXs.push(x);
  const wallPostGeo = new THREE.BoxGeometry(0.11, 0.68, 0.11);
  const wallPosts = new THREE.InstancedMesh(
    wallPostGeo,
    materials.guardrailYellow,
    wallPostXs.length * 2
  );
  let idx = 0;
  for (const x of wallPostXs) {
    const floorY = getGroundHeight(x, 0, -5);
    for (const side of [-1, 1]) {
      dummy.position.set(x, floorY + 0.34, side * (halfWidthZ - 0.18));
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      wallPosts.setMatrixAt(idx++, dummy.matrix);
    }
  }
  wallPosts.instanceMatrix.needsUpdate = true;
  scene.add(wallPosts);

  // 2. Orta refüj (4 sıra) ve duvar dibi (3 sıra) gergi çelik halatları (InstancedMesh)
  const rampSpan = rampOuterX - tunnelHalfX;
  const rampLen = Math.hypot(rampSpan, Math.abs(config.depthY));
  const rampAngle = Math.atan2(Math.abs(config.depthY), rampSpan);
  const tunnelLen = tunnelHalfX * 2;
  const midY = config.depthY * 0.5;

  const cableSegments = [];
  for (const hOffset of [0.36, 0.49, 0.62, 0.75]) {
    cableSegments.push({ x: 0, y: config.depthY + 0.2 + hOffset * 0.75, z: 0, len: tunnelLen, rotZ: 0 });
    cableSegments.push({ x: -54, y: midY + 0.2 + hOffset * 0.75, z: 0, len: rampLen, rotZ: -rampAngle });
    cableSegments.push({ x: 54, y: midY + 0.2 + hOffset * 0.75, z: 0, len: rampLen, rotZ: rampAngle });
  }
  for (const side of [-1, 1]) {
    const zCable = side * (halfWidthZ - 0.18);
    for (const hOffset of [0.24, 0.4, 0.56]) {
      cableSegments.push({ x: 0, y: config.depthY + hOffset, z: zCable, len: tunnelLen, rotZ: 0 });
      cableSegments.push({ x: -54, y: midY + hOffset, z: zCable, len: rampLen, rotZ: -rampAngle });
      cableSegments.push({ x: 54, y: midY + hOffset, z: zCable, len: rampLen, rotZ: rampAngle });
    }
  }

  const unitCableGeo = new THREE.CylinderGeometry(0.016, 0.016, 1, 5);
  unitCableGeo.rotateZ(Math.PI / 2);
  const cables = new THREE.InstancedMesh(unitCableGeo, materials.cableSteel, cableSegments.length);
  cableSegments.forEach((seg, i) => {
    dummy.position.set(seg.x, seg.y, seg.z);
    dummy.rotation.set(0, 0, seg.rotZ);
    dummy.scale.set(seg.len, 1, 1);
    dummy.updateMatrix();
    cables.setMatrixAt(i, dummy.matrix);
  });
  cables.instanceMatrix.needsUpdate = true;
  scene.add(cables);
}

/**
 * Tünel ortasında hafifçe nabız gibi yanan 2 adet kırmızı acil durum ışığı kurar.
 */
export function buildTunnelEmergencyLights(scene, materials, config) {
  const { deckBottomY, halfWidthZ } = config;
  const beacons = [];
  const cageGeo = new THREE.BoxGeometry(0.36, 0.16, 0.24);
  const lensGeo = new THREE.SphereGeometry(0.095, 10, 8);

  const placements = [
    { x: -8.5, z: -(halfWidthZ - 0.28), phase: 0 },
    { x: 8.5, z: halfWidthZ - 0.28, phase: Math.PI * 0.85 },
  ];

  for (const p of placements) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xff2820,
      emissive: 0xff160e,
      emissiveIntensity: 2.4,
      roughness: 0.22,
    });

    const cage = new THREE.Mesh(cageGeo, materials.shopDark);
    cage.position.set(p.x, deckBottomY - 0.88, p.z);
    scene.add(cage);

    const lens = new THREE.Mesh(lensGeo, mat);
    lens.position.set(p.x, deckBottomY - 0.94, p.z + (p.z < 0 ? 0.08 : -0.08));
    scene.add(lens);

    const pointLight = new THREE.PointLight(0xff2218, 4.2, 13, 1.8);
    pointLight.position.set(p.x, deckBottomY - 1.15, p.z * 0.72);
    scene.add(pointLight);

    beacons.push({ mat, pointLight, phase: p.phase });
  }

  let elapsed = 0;
  function update(dt) {
    elapsed += dt;
    for (const b of beacons) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.9 + b.phase);
      const shaped = pulse * pulse;
      b.mat.emissiveIntensity = 1.05 + shaped * 2.85;
      b.pointLight.intensity = 1.4 + shaped * 4.2;
    }
  }

  return { update };
}
