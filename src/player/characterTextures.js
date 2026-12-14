import * as THREE from 'three';

const camoTextureCache = new Map();
let flagPatchTexture = null;
let weaponTextureSet = null;

function createSeededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const CAMO_PALETTES = {
  demir: {
    base: '#3e4e38',
    colors: ['#2b3826', '#566848', '#333b2c', '#4b4534'],
    mode: 'digital',
  },
  kaya: {
    base: '#1f2329',
    colors: ['#15181d', '#2b3038', '#191d23', '#363d47'],
    mode: 'ripstop',
  },
  kartal: {
    base: '#7a6e54',
    colors: ['#958669', '#5d533f', '#6b5c42', '#a89a7a'],
    mode: 'steppe',
  },
  sahin: {
    base: '#555a50',
    colors: ['#3f433b', '#6d7368', '#484d45', '#82877b'],
    mode: 'digital',
  },
  polat: {
    base: '#474a35',
    colors: ['#343825', '#5a5e44', '#2b2e1f', '#65684d'],
    mode: 'heavy',
  },
};

/**
 * 5 Uzman Çavuş için önbellekli prosedürel kamuflaj & kumaş dokusu üretir.
 */
export function getCharacterCamoTexture(charId = 'demir') {
  if (camoTextureCache.has(charId)) {
    return camoTextureCache.get(charId);
  }

  const pal = CAMO_PALETTES[charId] || CAMO_PALETTES.demir;
  const rand = createSeededRand(
    charId.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17)
  );

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, 128, 128);

  if (pal.mode === 'digital') {
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        if (rand() > 0.34) {
          ctx.fillStyle = pal.colors[Math.floor(rand() * pal.colors.length)];
          ctx.fillRect(x, y, rand() > 0.5 ? 16 : 8, 8);
        }
      }
    }
  } else if (pal.mode === 'ripstop') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 128; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(128, i);
      ctx.stroke();
    }
    for (let i = 0; i < 36; i += 1) {
      ctx.fillStyle = pal.colors[Math.floor(rand() * pal.colors.length)];
      ctx.fillRect(rand() * 116, rand() * 116, 12 + rand() * 14, 10 + rand() * 12);
    }
  } else if (pal.mode === 'steppe') {
    for (let i = 0; i < 55; i += 1) {
      ctx.fillStyle = pal.colors[Math.floor(rand() * pal.colors.length)];
      ctx.fillRect(rand() * 112, rand() * 118, 14 + rand() * 24, 6 + rand() * 12);
    }
  } else {
    // Ağır haki dikişli kumaş
    ctx.strokeStyle = 'rgba(20, 22, 16, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 16; y < 128; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    for (let i = 0; i < 40; i += 1) {
      ctx.fillStyle = pal.colors[Math.floor(rand() * pal.colors.length)];
      ctx.fillRect(rand() * 112, rand() * 112, 14 + rand() * 16, 10 + rand() * 14);
    }
  }

  // İnce kumaş lifi / aşınma izleri
  ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
  for (let i = 0; i < 90; i += 1) {
    ctx.fillRect(rand() * 126, rand() * 126, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  camoTextureCache.set(charId, tex);
  return tex;
}

/**
 * Askeri omuz arması (Türk Bayrağı peçi) dokusu üretir.
 */
export function getTurkishFlagPatchTexture() {
  if (flagPatchTexture) return flagPatchTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 84;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 128, 84);

  // Siyah taktik cırt-cırt kenar çerçevesi
  ctx.strokeStyle = '#181a1c';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 122, 78);

  // Ay-Yıldız
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(46, 42, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(51, 42, 14.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  const cx = 76;
  const cy = 42;
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 8.5 : 3.4;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  flagPatchTexture = new THREE.CanvasTexture(canvas);
  flagPatchTexture.colorSpace = THREE.SRGBColorSpace;
  return flagPatchTexture;
}

/**
 * Silahlar için fırçalanmış çelik, pütürlü polimer ve PMT-76 mühimmat kutusu dokularını üretir.
 */
export function getWeaponTextureSet() {
  if (weaponTextureSet) return weaponTextureSet;

  // 1. Fırçalanmış silah çeliği bump haritası
  const steelCanvas = document.createElement('canvas');
  steelCanvas.width = 128;
  steelCanvas.height = 128;
  const sCtx = steelCanvas.getContext('2d');
  sCtx.fillStyle = '#808080';
  sCtx.fillRect(0, 0, 128, 128);
  const randS = createSeededRand(4021);
  for (let y = 0; y < 128; y += 2) {
    const shade = 112 + Math.floor(randS() * 34);
    sCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    sCtx.fillRect(0, y, 128, 1);
  }
  const steelBump = new THREE.CanvasTexture(steelCanvas);
  steelBump.wrapS = THREE.RepeatWrapping;
  steelBump.wrapT = THREE.RepeatWrapping;

  // 2. Pütürlü polimer kabza bump haritası
  const polyCanvas = document.createElement('canvas');
  polyCanvas.width = 128;
  polyCanvas.height = 128;
  const pCtx = polyCanvas.getContext('2d');
  pCtx.fillStyle = '#787878';
  pCtx.fillRect(0, 0, 128, 128);
  const randP = createSeededRand(9917);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const v = 90 + Math.floor(randP() * 75);
      pCtx.fillStyle = `rgb(${v},${v},${v})`;
      pCtx.fillRect(x, y, 3, 3);
    }
  }
  const polymerBump = new THREE.CanvasTexture(polyCanvas);
  polymerBump.wrapS = THREE.RepeatWrapping;
  polymerBump.wrapT = THREE.RepeatWrapping;

  // 3. PMT-76 mühimmat kutusu şablon dokusu
  const boxCanvas = document.createElement('canvas');
  boxCanvas.width = 256;
  boxCanvas.height = 128;
  const bCtx = boxCanvas.getContext('2d');
  bCtx.fillStyle = '#3b462e';
  bCtx.fillRect(0, 0, 256, 128);
  bCtx.strokeStyle = '#252c1d';
  bCtx.lineWidth = 6;
  bCtx.strokeRect(4, 4, 248, 120);
  bCtx.fillStyle = '#e5b93c';
  bCtx.font = 'bold 26px monospace';
  bCtx.textAlign = 'center';
  bCtx.textBaseline = 'middle';
  bCtx.fillText('7.62 NATO', 128, 48);
  bCtx.font = 'bold 20px monospace';
  bCtx.fillText('75 RDS • AP', 128, 86);
  const ammoBoxMap = new THREE.CanvasTexture(boxCanvas);
  ammoBoxMap.colorSpace = THREE.SRGBColorSpace;

  weaponTextureSet = {
    steelBump,
    polymerBump,
    ammoBoxMap,
  };
  return weaponTextureSet;
}
