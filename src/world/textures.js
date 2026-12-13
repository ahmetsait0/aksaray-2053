import * as THREE from 'three';

const pbrCache = new Map();
const externalOverrides = new Map();
const textureLoader = new THREE.TextureLoader();

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(
  canvas,
  {
    isColor = false,
    anisotropy = 8,
    wrapS = THREE.RepeatWrapping,
    wrapT = THREE.RepeatWrapping,
  } = {}
) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.anisotropy = Math.max(1, Math.min(16, anisotropy));
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekrarlanabilir (seamless) çizim için 3x3 sarmal ofsetlerle kenar dikişini yok eder.
 */
function drawWrapped(ctx, size, drawFn) {
  for (let ox = -1; ox <= 1; ox++) {
    for (let oy = -1; oy <= 1; oy++) {
      ctx.save();
      ctx.translate(ox * size, oy * size);
      drawFn();
      ctx.restore();
    }
  }
}

/**
 * 1. 2053 Aksaray Asfalt PBR Seti (çatlaklar, lastik izleri, hafif nem/kir lekeleri).
 */
function generateAsphaltPbr(anisotropy) {
  const S = 512;
  const rand = mulberry32(205301);
  const alb = makeCanvas(S, S);
  const bmp = makeCanvas(S, S);
  const rgh = makeCanvas(S, S);

  alb.ctx.fillStyle = '#31353a';
  alb.ctx.fillRect(0, 0, S, S);
  bmp.ctx.fillStyle = '#808080';
  bmp.ctx.fillRect(0, 0, S, S);
  rgh.ctx.fillStyle = '#e0e0e0';
  rgh.ctx.fillRect(0, 0, S, S);

  // Mineral agrega pütürleri (albedo + bump + roughness)
  for (let i = 0; i < 15000; i++) {
    const x = Math.floor(rand() * S);
    const y = Math.floor(rand() * S);
    const sz = rand() > 0.82 ? 2 : 1;
    const tone = rand();
    if (tone > 0.62) {
      const v = 64 + Math.floor(rand() * 34);
      alb.ctx.fillStyle = `rgb(${v + 2}, ${v + 1}, ${v - 2})`;
      const bv = 145 + Math.floor(rand() * 55);
      bmp.ctx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
    } else if (tone < 0.34) {
      const v = 24 + Math.floor(rand() * 22);
      alb.ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 4})`;
      const bv = 75 + Math.floor(rand() * 35);
      bmp.ctx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
    } else {
      const v = 46 + Math.floor(rand() * 18);
      alb.ctx.fillStyle = `rgb(${v + 4}, ${v + 2}, ${v - 2})`;
      bmp.ctx.fillStyle = '#868686';
    }
    alb.ctx.fillRect(x, y, sz, sz);
    bmp.ctx.fillRect(x, y, sz, sz);
  }

  // Uzunlamasına lastik aşınma izleri (daha koyu ve biraz daha pürüzsüz roughness)
  for (const laneX of [S * 0.24, S * 0.74]) {
    const gradA = alb.ctx.createLinearGradient(laneX - 52, 0, laneX + 52, 0);
    gradA.addColorStop(0, 'rgba(18, 20, 23, 0)');
    gradA.addColorStop(0.5, 'rgba(18, 20, 23, 0.24)');
    gradA.addColorStop(1, 'rgba(18, 20, 23, 0)');
    alb.ctx.fillStyle = gradA;
    alb.ctx.fillRect(laneX - 52, 0, 104, S);

    const gradR = rgh.ctx.createLinearGradient(laneX - 46, 0, laneX + 46, 0);
    gradR.addColorStop(0, 'rgba(175, 175, 175, 0)');
    gradR.addColorStop(0.5, 'rgba(165, 165, 165, 0.45)');
    gradR.addColorStop(1, 'rgba(175, 175, 175, 0)');
    rgh.ctx.fillStyle = gradR;
    rgh.ctx.fillRect(laneX - 46, 0, 92, S);
  }

  // Hafif nemli yağ/kir lekeleri (2053 yıpranması, roughness düşer -> hafif gün batımı yansıması)
  for (let i = 0; i < 14; i++) {
    const cx = rand() * S;
    const cy = rand() * S;
    const rad = 26 + rand() * 54;
    const isDust = i % 2 === 0;
    drawWrapped(alb.ctx, S, () => {
      const g = alb.ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      if (isDust) {
        g.addColorStop(0, 'rgba(92, 82, 68, 0.24)');
        g.addColorStop(1, 'rgba(92, 82, 68, 0)');
      } else {
        g.addColorStop(0, 'rgba(16, 18, 22, 0.28)');
        g.addColorStop(1, 'rgba(16, 18, 22, 0)');
      }
      alb.ctx.fillStyle = g;
      alb.ctx.beginPath();
      alb.ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      alb.ctx.fill();
    });
    if (!isDust) {
      drawWrapped(rgh.ctx, S, () => {
        const gr = rgh.ctx.createRadialGradient(cx, cy, 3, cx, cy, rad * 0.85);
        gr.addColorStop(0, 'rgba(110, 110, 110, 0.65)');
        gr.addColorStop(1, 'rgba(110, 110, 110, 0)');
        rgh.ctx.fillStyle = gr;
        rgh.ctx.beginPath();
        rgh.ctx.arc(cx, cy, rad * 0.85, 0, Math.PI * 2);
        rgh.ctx.fill();
      });
    }
  }

  // Dallanan 2053 asfalt çatlakları
  for (let c = 0; c < 9; c++) {
    let x = rand() * S;
    let y = rand() * S;
    let ang = rand() * Math.PI * 2;
    const steps = 12 + Math.floor(rand() * 14);
    const pts = [{ x, y }];
    for (let s = 0; s < steps; s++) {
      ang += (rand() - 0.5) * 0.85;
      x += Math.cos(ang) * (8 + rand() * 12);
      y += Math.sin(ang) * (8 + rand() * 12);
      pts.push({ x, y });
    }
    const drawCrack = (ctx, color, width) => {
      drawWrapped(ctx, S, () => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.stroke();
      });
    };
    drawCrack(alb.ctx, 'rgba(16, 17, 19, 0.78)', 2.1);
    drawCrack(bmp.ctx, 'rgba(22, 22, 22, 0.92)', 2.8);
    drawCrack(rgh.ctx, 'rgba(245, 245, 245, 0.75)', 2.5);
  }

  return {
    map: toTexture(alb.canvas, { isColor: true, anisotropy }),
    bumpMap: toTexture(bmp.canvas, { isColor: false, anisotropy }),
    roughnessMap: toTexture(rgh.canvas, { isColor: false, anisotropy }),
  };
}

/**
 * 2. Kilit Parke Taşı PBR Seti (merkez ada ve kaldırımlar için klasik Aksaray kilit taşı).
 */
function generateCobblePbr(anisotropy) {
  const S = 512;
  const rand = mulberry32(205302);
  const alb = makeCanvas(S, S);
  const bmp = makeCanvas(S, S);
  const rgh = makeCanvas(S, S);

  alb.ctx.fillStyle = '#4c4943';
  alb.ctx.fillRect(0, 0, S, S);
  bmp.ctx.fillStyle = '#282828';
  bmp.ctx.fillRect(0, 0, S, S);
  rgh.ctx.fillStyle = '#f2f2f2';
  rgh.ctx.fillRect(0, 0, S, S);

  const cols = 8;
  const rows = 16;
  const cellW = S / cols;
  const cellH = S / rows;

  function traceInterlockStone(ctx, x, y, w, h, pad) {
    const indent = w * 0.12;
    const x0 = x + pad;
    const x1 = x + w - pad;
    const y0 = y + pad;
    const y1 = y + h - pad;
    const ym = (y0 + y1) * 0.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y0);
    ctx.lineTo(x1 - indent, ym);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x0, y1);
    ctx.lineTo(x0 - indent, ym);
    ctx.closePath();
  }

  for (let r = -1; r <= rows; r++) {
    const offset = r % 2 === 0 ? 0 : cellW * 0.5;
    for (let c = -1; c <= cols + 1; c++) {
      const sx = c * cellW + offset;
      const sy = r * cellH;
      const shade = 114 + Math.floor((rand() - 0.5) * 28);
      const warm = Math.floor((rand() - 0.45) * 14);
      const isAccent = (r + c * 3) % 11 === 0;

      const cr = isAccent ? shade + 14 : shade + warm;
      const cg = isAccent ? shade - 4 : shade + Math.floor(warm * 0.6);
      const cb = isAccent ? shade - 8 : shade - Math.floor(warm * 0.5);

      traceInterlockStone(alb.ctx, sx, sy, cellW, cellH, 2.2);
      alb.ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
      alb.ctx.fill();
      alb.ctx.strokeStyle = 'rgba(215, 212, 205, 0.22)';
      alb.ctx.lineWidth = 1;
      alb.ctx.stroke();

      const bh = 175 + Math.floor((rand() - 0.5) * 34);
      traceInterlockStone(bmp.ctx, sx, sy, cellW, cellH, 2.6);
      bmp.ctx.fillStyle = `rgb(${bh}, ${bh}, ${bh})`;
      bmp.ctx.fill();

      const rv = 195 + Math.floor((rand() - 0.5) * 36);
      traceInterlockStone(rgh.ctx, sx, sy, cellW, cellH, 2.2);
      rgh.ctx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rgh.ctx.fill();
    }
  }

  for (let i = 0; i < 6500; i++) {
    const x = Math.floor(rand() * S);
    const y = Math.floor(rand() * S);
    const dark = rand() > 0.5;
    alb.ctx.fillStyle = dark ? 'rgba(30, 28, 24, 0.14)' : 'rgba(220, 215, 205, 0.12)';
    alb.ctx.fillRect(x, y, 2, 2);
  }
  for (let i = 0; i < 8; i++) {
    const cx = rand() * S;
    const cy = rand() * S;
    const rad = 32 + rand() * 44;
    drawWrapped(alb.ctx, S, () => {
      const g = alb.ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      g.addColorStop(0, 'rgba(62, 54, 42, 0.22)');
      g.addColorStop(1, 'rgba(62, 54, 42, 0)');
      alb.ctx.fillStyle = g;
      alb.ctx.beginPath();
      alb.ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      alb.ctx.fill();
    });
  }

  return {
    map: toTexture(alb.canvas, { isColor: true, anisotropy }),
    bumpMap: toTexture(bmp.canvas, { isColor: false, anisotropy }),
    roughnessMap: toTexture(rgh.canvas, { isColor: false, anisotropy }),
  };
}

/**
 * 3. Altgeçit Dikey Oluklu Beton Panel PBR Seti (altı su/kir/is lekeli, fotoğraflara uyumlu).
 */
function generateRetainingWallPbr(anisotropy) {
  const S = 512;
  const rand = mulberry32(205303);
  const alb = makeCanvas(S, S);
  const bmp = makeCanvas(S, S);
  const rgh = makeCanvas(S, S);

  alb.ctx.fillStyle = '#a5a7a3';
  alb.ctx.fillRect(0, 0, S, S);
  bmp.ctx.fillStyle = '#909090';
  bmp.ctx.fillRect(0, 0, S, S);
  rgh.ctx.fillStyle = '#dcdcdc';
  rgh.ctx.fillRect(0, 0, S, S);

  const panels = 4;
  const panelW = S / panels;
  for (let p = 0; p < panels; p++) {
    const x0 = p * panelW;
    const panelShade = 158 + Math.floor((rand() - 0.5) * 14);
    alb.ctx.fillStyle = `rgb(${panelShade + 2}, ${panelShade + 1}, ${panelShade - 3})`;
    alb.ctx.fillRect(x0, 0, panelW, S);

    // Panel içi ince dikey kabartma olukları
    const flutes = 16;
    const fw = panelW / flutes;
    for (let f = 0; f < flutes; f++) {
      const fx = x0 + f * fw;
      const wobble = (rand() - 0.5) * 10;
      const gAlb = alb.ctx.createLinearGradient(fx, 0, fx + fw, 0);
      gAlb.addColorStop(0, `rgba(55, 57, 54, ${0.14 + rand() * 0.08})`);
      gAlb.addColorStop(0.38, `rgba(218, 220, 214, ${0.12 + rand() * 0.08})`);
      gAlb.addColorStop(0.75, 'rgba(130, 132, 128, 0.08)');
      gAlb.addColorStop(1, 'rgba(42, 44, 42, 0.22)');
      alb.ctx.fillStyle = gAlb;
      alb.ctx.fillRect(fx, 0, fw, S);

      const bVal = Math.max(95, Math.min(215, Math.round(158 + wobble * 2.5)));
      const gBmp = bmp.ctx.createLinearGradient(fx, 0, fx + fw, 0);
      gBmp.addColorStop(0, '#444444');
      gBmp.addColorStop(0.32, `rgb(${bVal}, ${bVal}, ${bVal})`);
      gBmp.addColorStop(0.72, `rgb(${bVal - 22}, ${bVal - 22}, ${bVal - 22})`);
      gBmp.addColorStop(1, '#3c3c3c');
      bmp.ctx.fillStyle = gBmp;
      bmp.ctx.fillRect(fx, 0, fw, S);
    }

    // Kaba dikey beton sıyrıkları
    for (let k = 0; k < 55; k++) {
      const rx = x0 + 4 + rand() * (panelW - 8);
      const ry = rand() * S;
      const rh = 18 + rand() * 64;
      alb.ctx.fillStyle = rand() > 0.5 ? 'rgba(48, 48, 44, 0.14)' : 'rgba(225, 224, 218, 0.1)';
      alb.ctx.fillRect(rx, ry, 1.5 + rand() * 2, rh);
      bmp.ctx.fillStyle = rand() > 0.5 ? 'rgba(65, 65, 65, 0.28)' : 'rgba(205, 205, 205, 0.22)';
      bmp.ctx.fillRect(rx, ry, 2, rh);
    }

    // Derin dikey panel birleşim derzi
    alb.ctx.fillStyle = 'rgba(28, 30, 28, 0.82)';
    alb.ctx.fillRect(x0, 0, 4, S);
    alb.ctx.fillStyle = 'rgba(225, 225, 220, 0.22)';
    alb.ctx.fillRect(x0 + 4, 0, 2, S);
    bmp.ctx.fillStyle = '#141414';
    bmp.ctx.fillRect(x0, 0, 5, S);
    rgh.ctx.fillStyle = '#f5f5f5';
    rgh.ctx.fillRect(x0, 0, 5, S);
  }

  // Üst yatay beton korniş şeridi (pürüzsüz üst kuşak)
  alb.ctx.fillStyle = '#b4b7b3';
  alb.ctx.fillRect(0, 0, S, 54);
  alb.ctx.fillStyle = '#8b908d';
  alb.ctx.fillRect(0, 50, S, 8);
  bmp.ctx.fillStyle = '#b8b8b8';
  bmp.ctx.fillRect(0, 0, S, 50);
  bmp.ctx.fillStyle = '#383838';
  bmp.ctx.fillRect(0, 50, S, 8);

  // Yukarıdan sızan yağmur / is akıntı şeritleri
  for (let s = 0; s < 26; s++) {
    const sx = rand() * S;
    const sw = 4 + rand() * 14;
    const sh = 90 + rand() * 260;
    const g = alb.ctx.createLinearGradient(0, 54, 0, 54 + sh);
    g.addColorStop(0, `rgba(38, 36, 32, ${0.22 + rand() * 0.22})`);
    g.addColorStop(1, 'rgba(38, 36, 32, 0)');
    alb.ctx.fillStyle = g;
    alb.ctx.fillRect(sx, 54, sw, sh);
  }

  // Alt kısımda su, çamur ve egzoz isi birikimi (2053 yıpranması)
  const grimeGrad = alb.ctx.createLinearGradient(0, S * 0.64, 0, S);
  grimeGrad.addColorStop(0, 'rgba(34, 31, 26, 0)');
  grimeGrad.addColorStop(0.55, 'rgba(38, 34, 28, 0.34)');
  grimeGrad.addColorStop(1, 'rgba(24, 23, 20, 0.72)');
  alb.ctx.fillStyle = grimeGrad;
  alb.ctx.fillRect(0, S * 0.64, S, S * 0.36);

  const dampGrad = rgh.ctx.createLinearGradient(0, S * 0.7, 0, S);
  dampGrad.addColorStop(0, 'rgba(130, 130, 130, 0)');
  dampGrad.addColorStop(1, 'rgba(115, 115, 115, 0.55)');
  rgh.ctx.fillStyle = dampGrad;
  rgh.ctx.fillRect(0, S * 0.7, S, S * 0.3);

  return {
    map: toTexture(alb.canvas, {
      isColor: true,
      anisotropy,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
    }),
    bumpMap: toTexture(bmp.canvas, {
      isColor: false,
      anisotropy,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
    }),
    roughnessMap: toTexture(rgh.canvas, {
      isColor: false,
      anisotropy,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
    }),
  };
}

/**
 * 4. Yıpranmış Kırmızı-Beyaz Kaldırım Bordürü PBR Seti.
 */
function generateCurbPbr(anisotropy) {
  const W = 512;
  const H = 128;
  const rand = mulberry32(205304);
  const alb = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);
  const rgh = makeCanvas(W, H);

  alb.ctx.fillStyle = '#7c7e80';
  alb.ctx.fillRect(0, 0, W, H);
  bmp.ctx.fillStyle = '#9c9c9c';
  bmp.ctx.fillRect(0, 0, W, H);
  rgh.ctx.fillStyle = '#cfcfcf';
  rgh.ctx.fillRect(0, 0, W, H);

  const blocks = 4;
  const bw = W / blocks;
  for (let i = 0; i < blocks; i++) {
    const bx = i * bw;
    const isRed = i % 2 === 0;
    alb.ctx.fillStyle = isRed ? '#9e2e29' : '#d2cfc7';
    alb.ctx.fillRect(bx + 2, 0, bw - 4, H);

    // Boya aşınması & alttan çıkan gri beton
    for (let k = 0; k < 110; k++) {
      const cx = bx + 3 + rand() * (bw - 6);
      const cy = rand() * H;
      const rw = 2 + rand() * 8;
      const rh = 2 + rand() * 6;
      alb.ctx.fillStyle = rand() > 0.38 ? 'rgba(116, 118, 120, 0.42)' : 'rgba(42, 40, 38, 0.34)';
      alb.ctx.fillRect(cx, cy, rw, rh);
      bmp.ctx.fillStyle = 'rgba(70, 70, 70, 0.4)';
      bmp.ctx.fillRect(cx, cy, rw, rh);
      rgh.ctx.fillStyle = 'rgba(235, 235, 235, 0.5)';
      rgh.ctx.fillRect(cx, cy, rw, rh);
    }

    alb.ctx.fillStyle = '#2c2e30';
    alb.ctx.fillRect(bx, 0, 3, H);
    bmp.ctx.fillStyle = '#1b1b1b';
    bmp.ctx.fillRect(bx, 0, 4, H);
  }

  const dirt = alb.ctx.createLinearGradient(0, H * 0.52, 0, H);
  dirt.addColorStop(0, 'rgba(34, 32, 28, 0)');
  dirt.addColorStop(1, 'rgba(30, 28, 24, 0.62)');
  alb.ctx.fillStyle = dirt;
  alb.ctx.fillRect(0, H * 0.52, W, H * 0.48);

  return {
    map: toTexture(alb.canvas, {
      isColor: true,
      anisotropy,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
    }),
    bumpMap: toTexture(bmp.canvas, {
      isColor: false,
      anisotropy,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
    }),
    roughnessMap: toTexture(rgh.canvas, {
      isColor: false,
      anisotropy,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
    }),
  };
}

/**
 * 5. Tünel Nervürlü Tavan Betonu PBR Seti (hafif is/yaşlanma ve kalıp izli).
 */
function generateRibConcretePbr(anisotropy) {
  const S = 256;
  const rand = mulberry32(205305);
  const alb = makeCanvas(S, S);
  const bmp = makeCanvas(S, S);
  const rgh = makeCanvas(S, S);

  alb.ctx.fillStyle = '#cdd1d4';
  alb.ctx.fillRect(0, 0, S, S);
  bmp.ctx.fillStyle = '#929292';
  bmp.ctx.fillRect(0, 0, S, S);
  rgh.ctx.fillStyle = '#dadada';
  rgh.ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 4200; i++) {
    const x = Math.floor(rand() * S);
    const y = Math.floor(rand() * S);
    const dark = rand() > 0.52;
    alb.ctx.fillStyle = dark ? 'rgba(65, 68, 70, 0.13)' : 'rgba(240, 242, 244, 0.12)';
    alb.ctx.fillRect(x, y, 2, 2);
    bmp.ctx.fillStyle = dark ? 'rgba(72, 72, 72, 0.25)' : 'rgba(185, 185, 185, 0.22)';
    bmp.ctx.fillRect(x, y, 2, 2);
  }

  alb.ctx.fillStyle = 'rgba(55, 58, 60, 0.2)';
  alb.ctx.fillRect(0, 0, S, 10);
  alb.ctx.fillRect(0, S - 10, S, 10);
  alb.ctx.fillRect(0, S * 0.5, S, 2);

  for (let i = 0; i < 10; i++) {
    const cx = rand() * S;
    const cy = rand() * S;
    const rad = 18 + rand() * 34;
    drawWrapped(alb.ctx, S, () => {
      const g = alb.ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      g.addColorStop(0, 'rgba(42, 44, 46, 0.2)');
      g.addColorStop(1, 'rgba(42, 44, 46, 0)');
      alb.ctx.fillStyle = g;
      alb.ctx.beginPath();
      alb.ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      alb.ctx.fill();
    });
  }

  return {
    map: toTexture(alb.canvas, { isColor: true, anisotropy }),
    bumpMap: toTexture(bmp.canvas, { isColor: false, anisotropy }),
    roughnessMap: toTexture(rgh.canvas, { isColor: false, anisotropy }),
  };
}

const GENERATORS = {
  asphalt: generateAsphaltPbr,
  cobble: generateCobblePbr,
  retainingWall: generateRetainingWallPbr,
  curb: generateCurbPbr,
  ribConcrete: generateRibConcretePbr,
};

/**
 * İsteğe bağlı harici `public/textures/` PBR dosyalarını kaydeder.
 * Örnek: registerExternalPbrOverride('asphalt', { map: '/textures/asphalt_albedo.jpg', bumpMap: '/textures/asphalt_bump.jpg' })
 */
export function registerExternalPbrOverride(key, urls) {
  if (!key || !urls) return;
  externalOverrides.set(key, urls);
}

function applyExternalOverrideIfRegistered(key, pbrSet, anisotropy) {
  const override = externalOverrides.get(key);
  if (!override) return;
  const maxA = Math.max(1, Math.min(16, anisotropy));

  const loadSlot = (url, slot, isColor) => {
    if (!url) return;
    textureLoader.load(
      url,
      (tex) => {
        tex.wrapS = pbrSet[slot]?.wrapS ?? THREE.RepeatWrapping;
        tex.wrapT = pbrSet[slot]?.wrapT ?? THREE.RepeatWrapping;
        tex.anisotropy = maxA;
        if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        if (pbrSet[slot]) {
          pbrSet[slot].image = tex.image;
          pbrSet[slot].needsUpdate = true;
        }
      },
      undefined,
      () => {
        // Harici dosya bulunamazsa prosedürel Canvas PBR doku aktif kalır
      }
    );
  };

  loadSlot(override.map, 'map', true);
  loadSlot(override.bumpMap, 'bumpMap', false);
  loadSlot(override.roughnessMap, 'roughnessMap', false);
}

/**
 * Merkezi PBR Doku Üreticisi ve Önbellek (cache) yöneticisi.
 */
export function getPbrTextureSet(key, anisotropy = 8) {
  if (pbrCache.has(key)) {
    return pbrCache.get(key);
  }
  const gen = GENERATORS[key];
  if (!gen) {
    throw new Error(`Bilinmeyen PBR doku anahtarı: ${key}`);
  }
  const set = gen(anisotropy);
  pbrCache.set(key, set);
  applyExternalOverrideIfRegistered(key, set, anisotropy);
  return set;
}

/**
 * Kutu geometrilerine gerçek dünya metre ölçeğinde UV atar (tek paylaşılan materyalde sıfır esneme).
 */
export function applyBoxWorldUVs(
  geometry,
  tileU = 6,
  tileV = 6,
  { clampSideV = false } = {}
) {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  if (!pos || !norm || !uv) return geometry;

  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const spanY = Math.max(0.001, bb.max.y - bb.min.y);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      u = (x - bb.min.x) / tileU;
      v = (z - bb.min.z) / tileV;
    } else if (nz >= nx) {
      u = (x - bb.min.x) / tileU;
      v = clampSideV ? (y - bb.min.y) / spanY : (y - bb.min.y) / tileV;
    } else {
      u = (z - bb.min.z) / tileU;
      v = clampSideV ? (y - bb.min.y) / spanY : (y - bb.min.y) / tileV;
    }
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geometry;
}

/**
 * ExtrudeGeometry gibi yatay yüzeylere gerçek metre ölçekli XZ kaplama koordinatı atar.
 */
export function applyPlanarWorldUVs(geometry, tileX = 3.2, tileZ = 3.2) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!pos || !uv) return geometry;

  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / tileX, pos.getZ(i) / tileZ);
  }
  uv.needsUpdate = true;
  return geometry;
}

/**
 * Dairesel kaldırım bordürü (merkez ada halkası) için çevresel kırmızı-beyaz bordür UV'si üretir.
 */
export function applyRingCurbUVs(geometry, radius, tileLen = 2.4) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!pos || !uv) return geometry;

  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const spanY = Math.max(0.001, bb.max.y - bb.min.y);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const arc = (angle + Math.PI) * radius;
    const v = THREE.MathUtils.clamp((y - bb.min.y) / spanY, 0, 1);
    uv.setXY(i, arc / tileLen, v);
  }
  uv.needsUpdate = true;
  return geometry;
}
