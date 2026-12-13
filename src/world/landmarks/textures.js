import * as THREE from 'three';

function setSRGB(tex) {
  if ('colorSpace' in tex && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function finalizeTex(tex, { isColor = false, anisotropy = 8, repeat = null } = {}) {
  if (isColor) setSRGB(tex);
  tex.anisotropy = Math.max(1, Math.min(16, anisotropy));
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

/** Efor Kulesi 2053 mavi-turkuaz karelajlı cam giydirme cephe PBR seti (%20 kırık/karanlık cam + is) */
function createTowerGlassPbr(anisotropy) {
  const alb = createCanvas(512, 512);
  const rgh = createCanvas(512, 512);

  const grad = alb.ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#449cb3');
  grad.addColorStop(0.5, '#2d7b93');
  grad.addColorStop(1, '#1d5368');
  alb.ctx.fillStyle = grad;
  alb.ctx.fillRect(0, 0, 512, 512);

  rgh.ctx.fillStyle = '#282828';
  rgh.ctx.fillRect(0, 0, 512, 512);

  const cols = 8;
  const rows = 4;
  const cw = 512 / cols;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      const hash = (r * 17 + c * 31 + r * c * 7) % 20;
      const isBroken = hash === 2 || hash === 7 || hash === 13 || hash === 18; // ~%20 kırık/karanlık

      if (isBroken) {
        alb.ctx.fillStyle = '#0e171f';
        alb.ctx.fillRect(x + 3, y + 6, cw - 6, rh - 18);
        // Kırık cam çatlak çizgileri ve kırık parça parıltısı
        alb.ctx.strokeStyle = 'rgba(170, 210, 228, 0.52)';
        alb.ctx.lineWidth = 1.5;
        alb.ctx.beginPath();
        alb.ctx.moveTo(x + 6, y + 10);
        alb.ctx.lineTo(x + cw * 0.55, y + rh * 0.48);
        alb.ctx.lineTo(x + cw - 7, y + rh * 0.72);
        alb.ctx.moveTo(x + cw * 0.55, y + rh * 0.48);
        alb.ctx.lineTo(x + cw * 0.25, y + rh - 22);
        alb.ctx.stroke();

        rgh.ctx.fillStyle = '#e0e0e0'; // Kırık boşluk mat
        rgh.ctx.fillRect(x + 3, y + 6, cw - 6, rh - 18);
      } else {
        const shade = ((r * 7 + c * 13) % 5) * 6;
        alb.ctx.fillStyle = `rgb(${38 + shade}, ${124 + shade}, ${152 + shade})`;
        alb.ctx.fillRect(x + 3, y + 6, cw - 6, rh - 18);

        alb.ctx.fillStyle = 'rgba(215, 244, 255, 0.19)';
        alb.ctx.fillRect(x + 5, y + 8, cw - 10, (rh - 22) * 0.45);

        if ((r + c * 2) % 6 === 0) {
          alb.ctx.fillStyle = 'rgba(235, 242, 245, 0.22)';
          alb.ctx.fillRect(x + 6, y + 10, cw - 12, rh * 0.35);
        }
        rgh.ctx.fillStyle = '#242424'; // Parlak cam yansıma
        rgh.ctx.fillRect(x + 3, y + 6, cw - 6, rh - 18);
      }

      // 2053 is / kir izleri (belirli katlarda akıntı)
      if ((r === 1 && c % 2 === 0) || (r === 2 && c % 3 === 1)) {
        const soot = alb.ctx.createLinearGradient(0, y + 6, 0, y + rh - 14);
        soot.addColorStop(0, 'rgba(20, 18, 16, 0.55)');
        soot.addColorStop(1, 'rgba(20, 18, 16, 0.08)');
        alb.ctx.fillStyle = soot;
        alb.ctx.fillRect(x + 4, y + 6, cw - 8, rh - 18);
        rgh.ctx.fillStyle = '#9a9a9a';
        rgh.ctx.fillRect(x + 4, y + 6, cw - 8, rh - 18);
      }

      alb.ctx.fillStyle = '#5c707a';
      alb.ctx.fillRect(x, y + rh * 0.48, cw, 3);
      alb.ctx.fillStyle = '#4c5f68';
      alb.ctx.fillRect(x, y, 4, rh);
      rgh.ctx.fillStyle = '#9e9e9e';
      rgh.ctx.fillRect(x, y, 4, rh);
    }

    // Gri-bej yatay kat beton kuşakları
    alb.ctx.fillStyle = '#a49f94';
    alb.ctx.fillRect(0, (r + 1) * rh - 15, 512, 15);
    alb.ctx.fillStyle = '#666a6d';
    alb.ctx.fillRect(0, (r + 1) * rh - 17, 512, 2);

    rgh.ctx.fillStyle = '#dcdcdc';
    rgh.ctx.fillRect(0, (r + 1) * rh - 16, 512, 16);
  }

  return {
    map: finalizeTex(new THREE.CanvasTexture(alb.canvas), {
      isColor: true,
      anisotropy,
      repeat: [3, 3],
    }),
    roughnessMap: finalizeTex(new THREE.CanvasTexture(rgh.canvas), {
      isColor: false,
      anisotropy,
      repeat: [3, 3],
    }),
  };
}

/** Efor AVM bitişik bloğun ikonik renkli piksel/mozaik cephe dokusu */
function createEforMosaicTexture(anisotropy) {
  const { canvas, ctx } = createCanvas(512, 512);
  ctx.fillStyle = '#c8cacd';
  ctx.fillRect(0, 0, 512, 512);

  const palette = [
    '#d93829', '#e8a825', '#2a72b5', '#e36426',
    '#e4e6e8', '#c73a6b', '#4d9c52', '#7a8288',
    '#f2c94c', '#2c4c7e', '#dadce0',
  ];

  const cols = 16;
  const rows = 20;
  const cw = 512 / cols;
  const rh = 512 / rows;

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
    }
  }

  ctx.fillStyle = 'rgba(26, 32, 40, 0.88)';
  ctx.fillRect(72, 160, 368, 175);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = palette[(r * 4 + c * 3) % palette.length];
      ctx.fillRect(86 + c * 88, 174 + r * 54, 76, 42);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(96 + c * 88, 190 + r * 54, 56, 8);
    }
  }

  // 2053 hafif toz/is yıpranması
  const grime = ctx.createLinearGradient(0, 0, 0, 512);
  grime.addColorStop(0, 'rgba(30, 28, 24, 0.14)');
  grime.addColorStop(1, 'rgba(25, 22, 18, 0.28)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#5f676e';
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 490, 512, 22);

  return finalizeTex(new THREE.CanvasTexture(canvas), { isColor: true, anisotropy });
}

/** Selçuklu Taç Kapısı kesme taş ve kabartmalı geometrik Selçuklu motifli PBR seti */
function createSelcukluStonePbr(anisotropy) {
  const alb = createCanvas(512, 512);
  const bmp = createCanvas(512, 512);
  const rgh = createCanvas(512, 512);

  alb.ctx.fillStyle = '#cbb997';
  alb.ctx.fillRect(0, 0, 512, 512);
  bmp.ctx.fillStyle = '#909090';
  bmp.ctx.fillRect(0, 0, 512, 512);
  rgh.ctx.fillStyle = '#dcdcdc';
  rgh.ctx.fillRect(0, 0, 512, 512);

  const rows = 12;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 42;
    for (let x = -42; x < 512; x += 84) {
      const tone = ((r * 11 + x) % 20) - 10;
      alb.ctx.fillStyle = `rgb(${205 + tone}, ${186 + tone}, ${152 + tone})`;
      alb.ctx.fillRect(x + offset + 2, r * rh + 2, 80, rh - 4);
      const bv = 165 + tone * 2;
      bmp.ctx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
      bmp.ctx.fillRect(x + offset + 2, r * rh + 2, 80, rh - 4);
    }
    alb.ctx.fillStyle = 'rgba(82, 66, 44, 0.42)';
    alb.ctx.fillRect(0, r * rh, 512, 2);
    bmp.ctx.fillStyle = '#2d2d2d';
    bmp.ctx.fillRect(0, r * rh, 512, 3);
  }

  // İnce geometrik 8 köşeli Selçuklu kabartma deseni
  alb.ctx.strokeStyle = 'rgba(116, 92, 58, 0.34)';
  alb.ctx.lineWidth = 2;
  bmp.ctx.strokeStyle = '#555555';
  bmp.ctx.lineWidth = 2.5;
  for (let y = 32; y < 512; y += 64) {
    for (let x = 32; x < 512; x += 64) {
      alb.ctx.strokeRect(x - 16, y - 16, 32, 32);
      bmp.ctx.strokeRect(x - 16, y - 16, 32, 32);
      for (const targetCtx of [alb.ctx, bmp.ctx]) {
        targetCtx.save();
        targetCtx.translate(x, y);
        targetCtx.rotate(Math.PI / 4);
        targetCtx.strokeRect(-16, -16, 32, 32);
        targetCtx.restore();
      }
    }
  }

  // Hafif 2053 toz ve alt kenar yıpranması
  const dust = alb.ctx.createLinearGradient(0, 0, 0, 512);
  dust.addColorStop(0, 'rgba(40, 34, 24, 0.12)');
  dust.addColorStop(0.75, 'rgba(40, 34, 24, 0.06)');
  dust.addColorStop(1, 'rgba(36, 30, 22, 0.3)');
  alb.ctx.fillStyle = dust;
  alb.ctx.fillRect(0, 0, 512, 512);

  return {
    map: finalizeTex(new THREE.CanvasTexture(alb.canvas), {
      isColor: true,
      anisotropy,
      repeat: [2, 2],
    }),
    bumpMap: finalizeTex(new THREE.CanvasTexture(bmp.canvas), {
      isColor: false,
      anisotropy,
      repeat: [2, 2],
    }),
    roughnessMap: finalizeTex(new THREE.CanvasTexture(rgh.canvas), {
      isColor: false,
      anisotropy,
      repeat: [2, 2],
    }),
  };
}

/** Kuzeydoğu köşe bina için kabartmalı kırmızı tuğla PBR dokusu */
function createRedBrickPbr(anisotropy) {
  const S = 512;
  const alb = createCanvas(S, S);
  const bmp = createCanvas(S, S);
  const rgh = createCanvas(S, S);

  alb.ctx.fillStyle = '#7e766c';
  alb.ctx.fillRect(0, 0, S, S);
  bmp.ctx.fillStyle = '#323232';
  bmp.ctx.fillRect(0, 0, S, S);
  rgh.ctx.fillStyle = '#eaeaea';
  rgh.ctx.fillRect(0, 0, S, S);

  const rows = 24;
  const cols = 10;
  const bw = S / cols;
  const bh = S / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset;
      const y = r * bh;
      const v = ((r * 19 + c * 37) % 34) - 17;
      alb.ctx.fillStyle = `rgb(${156 + v}, ${74 + Math.floor(v * 0.6)}, ${52 + Math.floor(v * 0.45)})`;
      alb.ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);

      const bv = 165 + v * 2;
      bmp.ctx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
      bmp.ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);

      const rv = 212 + Math.floor(v * 0.8);
      rgh.ctx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rgh.ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  }

  const soot = alb.ctx.createLinearGradient(0, 0, 0, S);
  soot.addColorStop(0, 'rgba(26, 22, 20, 0.25)');
  soot.addColorStop(0.5, 'rgba(26, 22, 20, 0.06)');
  soot.addColorStop(1, 'rgba(20, 18, 16, 0.34)');
  alb.ctx.fillStyle = soot;
  alb.ctx.fillRect(0, 0, S, S);

  return {
    map: finalizeTex(new THREE.CanvasTexture(alb.canvas), {
      isColor: true,
      anisotropy,
      repeat: [1, 1],
    }),
    bumpMap: finalizeTex(new THREE.CanvasTexture(bmp.canvas), {
      isColor: false,
      anisotropy,
      repeat: [1, 1],
    }),
    roughnessMap: finalizeTex(new THREE.CanvasTexture(rgh.canvas), {
      isColor: false,
      anisotropy,
      repeat: [1, 1],
    }),
  };
}

/** Çarşı dükkanları için yarı kapalı paslı oluklu metal kepenk PBR dokusu */
function createShutterPbr(anisotropy) {
  const S = 256;
  const alb = createCanvas(S, S);
  const bmp = createCanvas(S, S);

  alb.ctx.fillStyle = '#58626b';
  alb.ctx.fillRect(0, 0, S, S);
  bmp.ctx.fillStyle = '#808080';
  bmp.ctx.fillRect(0, 0, S, S);

  const slats = 18;
  const sh = S / slats;
  for (let i = 0; i < slats; i++) {
    const y = i * sh;
    const g = alb.ctx.createLinearGradient(0, y, 0, y + sh);
    g.addColorStop(0, '#444d56');
    g.addColorStop(0.45, '#727e88');
    g.addColorStop(1, '#2d343a');
    alb.ctx.fillStyle = g;
    alb.ctx.fillRect(0, y, S, sh);

    const bg = bmp.ctx.createLinearGradient(0, y, 0, y + sh);
    bg.addColorStop(0, '#3a3a3a');
    bg.addColorStop(0.45, '#dcdcdc');
    bg.addColorStop(1, '#262626');
    bmp.ctx.fillStyle = bg;
    bmp.ctx.fillRect(0, y, S, sh);
  }

  // Pas lekeleri & alt kir şeridi
  for (let i = 0; i < 18; i++) {
    const rx = (i * 53) % (S - 30);
    const ry = ((i * 89) % (S - 40)) + 16;
    const rg = alb.ctx.createRadialGradient(rx, ry, 2, rx, ry, 22 + (i % 14));
    rg.addColorStop(0, 'rgba(130, 62, 28, 0.58)');
    rg.addColorStop(1, 'rgba(130, 62, 28, 0)');
    alb.ctx.fillStyle = rg;
    alb.ctx.fillRect(0, 0, S, S);
  }
  alb.ctx.fillStyle = '#25282c';
  alb.ctx.fillRect(0, S - 12, S, 12);

  return {
    map: finalizeTex(new THREE.CanvasTexture(alb.canvas), { isColor: true, anisotropy }),
    bumpMap: finalizeTex(new THREE.CanvasTexture(bmp.canvas), { isColor: false, anisotropy }),
  };
}

/** Ay-Yıldızlı Türk Bayrağı dokusu (isteğe bağlı 2053 yıpranmış/yırtık kenarlı) */
export function createTurkishFlagTexture(weathered = false) {
  const { canvas, ctx } = createCanvas(256, 170);
  ctx.fillStyle = weathered ? '#b61922' : '#e30a17';
  ctx.fillRect(0, 0, 256, 170);

  ctx.fillStyle = weathered ? '#dedbd2' : '#ffffff';
  ctx.beginPath();
  ctx.arc(94, 85, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = weathered ? '#b61922' : '#e30a17';
  ctx.beginPath();
  ctx.arc(105, 85, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = weathered ? '#dedbd2' : '#ffffff';
  ctx.beginPath();
  const cx = 148;
  const cy = 85;
  const outerR = 19;
  const innerR = 7.5;
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  if (weathered) {
    const dust = ctx.createLinearGradient(0, 0, 256, 170);
    dust.addColorStop(0, 'rgba(32, 26, 22, 0.14)');
    dust.addColorStop(1, 'rgba(28, 24, 20, 0.36)');
    ctx.fillStyle = dust;
    ctx.fillRect(0, 0, 256, 170);

    // Sağ uçta hafif yırtık/eksik çentikler
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.moveTo(256, 12);
    ctx.lineTo(234, 24);
    ctx.lineTo(256, 36);
    ctx.moveTo(256, 108);
    ctx.lineTo(228, 122);
    ctx.lineTo(246, 134);
    ctx.lineTo(256, 146);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  return setSRGB(new THREE.CanvasTexture(canvas));
}

/** Okunaklı ve hafif yıpranmış 2053 dükkan / çatı / reklam tabelası dokusu */
function createSignTexture(
  text,
  bg,
  fg = '#ffffff',
  subtext = '',
  border = null,
  anisotropy = 8
) {
  const { canvas, ctx } = createCanvas(512, 160);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);

  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 144);
  }

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = subtext ? 'bold 52px sans-serif' : 'bold 70px sans-serif';
  ctx.fillText(text, 256, subtext ? 60 : 82);

  if (subtext) {
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = fg;
    ctx.globalAlpha = 0.9;
    ctx.fillText(subtext, 256, 118);
    ctx.globalAlpha = 1;
  }

  // 2053 yıpranma: yağmur akıntısı ve kenar pası
  const dirt = ctx.createLinearGradient(0, 0, 0, 160);
  dirt.addColorStop(0, 'rgba(20, 18, 16, 0.22)');
  dirt.addColorStop(0.5, 'rgba(20, 18, 16, 0.04)');
  dirt.addColorStop(1, 'rgba(18, 16, 14, 0.34)');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, 0, 512, 160);

  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = 'rgba(28, 24, 20, 0.25)';
    ctx.fillRect((i * 83) % 500, (i * 29) % 40, 5 + (i % 6), 30 + (i % 50));
  }

  return finalizeTex(new THREE.CanvasTexture(canvas), { isColor: true, anisotropy });
}

/** Kırmızı-beyaz çizgili yıpranmış tente dokusu */
function createStripedAwningTexture(
  colorA = '#b62424',
  colorB = '#dcd8cf',
  anisotropy = 8
) {
  const { canvas, ctx } = createCanvas(256, 128);
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * sw, 0, sw, 128);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, 128);
  shade.addColorStop(0, 'rgba(20, 18, 16, 0.12)');
  shade.addColorStop(1, 'rgba(20, 18, 16, 0.35)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 128);

  return finalizeTex(new THREE.CanvasTexture(canvas), {
    isColor: true,
    anisotropy,
    repeat: [3, 1],
  });
}

/** Apartman ve çarşı binaları için pencereli/söveli 2053 prosedürel cephe PBR seti */
function createApartmentFacadePbr(wallHex, trimHex, cols = 4, rows = 5, anisotropy = 8) {
  const alb = createCanvas(512, 512);
  const bmp = createCanvas(512, 512);

  alb.ctx.fillStyle = wallHex;
  alb.ctx.fillRect(0, 0, 512, 512);
  bmp.ctx.fillStyle = '#a0a0a0';
  bmp.ctx.fillRect(0, 0, 512, 512);

  alb.ctx.fillStyle = 'rgba(0,0,0,0.045)';
  for (let y = 0; y < 512; y += 8) {
    alb.ctx.fillRect(0, y, 512, 2);
  }

  const cw = 512 / cols;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    alb.ctx.fillStyle = trimHex;
    alb.ctx.fillRect(0, r * rh, 512, 7);
    bmp.ctx.fillStyle = '#cfcfcf';
    bmp.ctx.fillRect(0, r * rh, 512, 7);

    for (let c = 0; c < cols; c++) {
      const wx = c * cw + cw * 0.18;
      const wy = r * rh + rh * 0.22;
      const ww = cw * 0.64;
      const wh = rh * 0.56;
      const isBrokenWin = (r * 7 + c * 11) % 6 === 0;

      alb.ctx.fillStyle = trimHex;
      alb.ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      bmp.ctx.fillStyle = '#dadada';
      bmp.ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

      alb.ctx.fillStyle = isBrokenWin ? '#11161c' : '#1f2d38';
      alb.ctx.fillRect(wx, wy, ww, wh);
      bmp.ctx.fillStyle = '#3c3c3c';
      bmp.ctx.fillRect(wx, wy, ww, wh);

      if (!isBrokenWin) {
        alb.ctx.fillStyle =
          (r + c * 3) % 3 === 0
            ? 'rgba(215, 228, 236, 0.25)'
            : 'rgba(130, 175, 200, 0.15)';
        alb.ctx.fillRect(wx + 3, wy + 3, ww * 0.45, wh - 6);
      } else {
        alb.ctx.strokeStyle = 'rgba(170, 195, 210, 0.38)';
        alb.ctx.lineWidth = 1.5;
        alb.ctx.beginPath();
        alb.ctx.moveTo(wx + 4, wy + 4);
        alb.ctx.lineTo(wx + ww * 0.6, wy + wh * 0.55);
        alb.ctx.stroke();
      }

      alb.ctx.fillStyle = '#cfd4da';
      alb.ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
      alb.ctx.fillRect(wx, wy + wh * 0.34, ww, 3);
      alb.ctx.strokeStyle = '#c4c8ce';
      alb.ctx.lineWidth = 3;
      alb.ctx.strokeRect(wx, wy, ww, wh);

      // Pencere altı yağmur akıntısı
      const drip = alb.ctx.createLinearGradient(0, wy + wh + 4, 0, wy + wh + 22);
      drip.addColorStop(0, 'rgba(38, 34, 28, 0.28)');
      drip.addColorStop(1, 'rgba(38, 34, 28, 0)');
      alb.ctx.fillStyle = drip;
      alb.ctx.fillRect(wx, wy + wh + 4, ww, 18);
    }
  }

  return {
    map: finalizeTex(new THREE.CanvasTexture(alb.canvas), {
      isColor: true,
      anisotropy,
      repeat: [1, 1],
    }),
    bumpMap: finalizeTex(new THREE.CanvasTexture(bmp.canvas), {
      isColor: false,
      anisotropy,
      repeat: [1, 1],
    }),
  };
}

/** Selçuklu meydanı geometrik taş parke dokusu */
function createPlazaTileTexture(anisotropy) {
  const { canvas, ctx } = createCanvas(256, 256);
  ctx.fillStyle = '#b9b6ad';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#8b877d';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.fillStyle = '#a49074';
  for (let y = 16; y < 256; y += 64) {
    for (let x = 16; x < 256; x += 64) {
      ctx.fillRect(x, y, 32, 32);
    }
  }

  return finalizeTex(new THREE.CanvasTexture(canvas), {
    isColor: true,
    anisotropy,
    repeat: [4, 4],
  });
}

/** Dış ünite klima fan panjuru dokusu */
function createAcUnitTexture(anisotropy) {
  const { canvas, ctx } = createCanvas(128, 128);
  ctx.fillStyle = '#d3d5d1';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#7e8386';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 120, 120);

  ctx.fillStyle = '#252a30';
  ctx.beginPath();
  ctx.arc(46, 64, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7b828a';
  ctx.lineWidth = 2;
  for (const r of [14, 24, 32]) {
    ctx.beginPath();
    ctx.arc(46, 64, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#8b9094';
  for (let y = 24; y < 104; y += 10) {
    ctx.fillRect(90, y, 24, 4);
  }

  return finalizeTex(new THREE.CanvasTexture(canvas), { isColor: true, anisotropy });
}

/** Ortak yerel mimari PBR materyal paketi oluşturur */
export function createLandmarkAssets(materials, maxAnisotropy = 8) {
  const anisotropy = Math.max(1, Math.min(16, maxAnisotropy));
  const towerGlassPbr = createTowerGlassPbr(anisotropy);
  const mosaicTex = createEforMosaicTexture(anisotropy);
  const selcukluPbr = createSelcukluStonePbr(anisotropy);
  const brickPbr = createRedBrickPbr(anisotropy);
  const shutterPbr = createShutterPbr(anisotropy);
  const flagTex = createTurkishFlagTexture(false);
  const weatheredFlagTex = createTurkishFlagTexture(true);
  const stripeAwningTex = createStripedAwningTexture('#b62424', '#dcd8cf', anisotropy);
  const plazaTex = createPlazaTileTexture(anisotropy);
  const acTex = createAcUnitTexture(anisotropy);

  const makeAptMat = (wallHex, trimHex, cols, rows) => {
    const pbr = createApartmentFacadePbr(wallHex, trimHex, cols, rows, anisotropy);
    return new THREE.MeshStandardMaterial({
      map: pbr.map,
      bumpMap: pbr.bumpMap,
      bumpScale: 0.028,
      roughness: 0.8,
      metalness: 0.04,
    });
  };

  return {
    eforGlassMat: new THREE.MeshStandardMaterial({
      map: towerGlassPbr.map,
      roughnessMap: towerGlassPbr.roughnessMap,
      roughness: 0.15,
      metalness: 0.65,
      envMapIntensity: 1.65,
    }),
    eforMullionMat: new THREE.MeshStandardMaterial({
      color: 0x9aa0a2,
      roughness: 0.55,
      metalness: 0.42,
    }),
    eforDarkCoreMat: new THREE.MeshStandardMaterial({
      color: 0x3b4349,
      roughness: 0.65,
      metalness: 0.25,
    }),
    eforMosaicMat: new THREE.MeshStandardMaterial({
      map: mosaicTex,
      roughness: 0.45,
      metalness: 0.18,
    }),
    eforSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('EFOR', '#1d3c6a', '#ffffff', 'ALIŞVERİŞ MERKEZİ', '#dce6f2', anisotropy),
      roughness: 0.35,
      metalness: 0.2,
    }),
    eforRoofSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('EFOR', '#c42424', '#ffffff', '', '#ffffff', anisotropy),
      emissive: new THREE.Color(0x551010),
      emissiveIntensity: 0.35,
      roughness: 0.35,
    }),
    simitSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('SİMİT SARAYI', '#b41b22', '#fff4d6', 'CAFE & FIRIN', null, anisotropy),
      roughness: 0.42,
    }),
    fashionPosterMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('MODA', '#2b3648', '#f5f5f5', 'YENİ SEZON', '#d9a441', anisotropy),
      roughness: 0.45,
    }),
    lokantaSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('MEŞHUR LOKANTASI', '#a61c22', '#fff5dc', 'KEBAP • ÇORBA • PİDE', '#e6b85c', anisotropy),
      roughness: 0.42,
    }),
    telefonSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('TELEFON', '#1652a8', '#ffffff', 'İLETİŞİM & AKSESUAR', null, anisotropy),
      roughness: 0.4,
    }),
    officeRedSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('AKSARAY İŞ MERKEZİ', '#9f1f1c', '#ffffff', 'TİCARET & OFİS BLOKU', '#e5b869', anisotropy),
      roughness: 0.4,
    }),
    esnafSignMats: [
      new THREE.MeshStandardMaterial({
        map: createSignTexture('ECZANE', '#b82222', '#ffffff', 'E • SAĞLIK', '#ffffff', anisotropy),
        roughness: 0.48,
      }),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('FIRIN', '#8f4719', '#fde68a', 'EKMEK • PİDE', '#f59e0b', anisotropy),
        roughness: 0.52,
      }),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('MARKET', '#d97706', '#111827', 'GIDA & ŞARKÜTERİ', null, anisotropy),
        roughness: 0.5,
      }),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('KIRAATHANE', '#1e4d34', '#f7e7b4', 'ÇAY OCAĞI', '#d4a34f', anisotropy),
        roughness: 0.52,
      }),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('OTO YEDEK PARÇA', '#1d3557', '#f1faee', 'SERVİS & BAKIM', '#93c5fd', anisotropy),
        roughness: 0.5,
      }),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('KURUYEMİŞ', '#2b2d42', '#ffd166', 'ÇEREZ & ŞEKERLEME', '#ffd166', anisotropy),
        roughness: 0.5,
      }),
    ],
    shutterMat: new THREE.MeshStandardMaterial({
      map: shutterPbr.map,
      bumpMap: shutterPbr.bumpMap,
      bumpScale: 0.04,
      roughness: 0.62,
      metalness: 0.55,
    }),
    redBrickPbrMat: new THREE.MeshStandardMaterial({
      map: brickPbr.map,
      bumpMap: brickPbr.bumpMap,
      bumpScale: 0.045,
      roughnessMap: brickPbr.roughnessMap,
      roughness: 0.88,
      metalness: 0.04,
    }),
    stripedAwningMat: new THREE.MeshStandardMaterial({
      map: stripeAwningTex,
      roughness: 0.78,
    }),
    selcukluStoneMat: new THREE.MeshStandardMaterial({
      map: selcukluPbr.map,
      bumpMap: selcukluPbr.bumpMap,
      bumpScale: 0.045,
      roughnessMap: selcukluPbr.roughnessMap,
      roughness: 0.86,
      metalness: 0.05,
    }),
    selcukluTrimMat: new THREE.MeshStandardMaterial({
      color: 0xbba47d,
      roughness: 0.82,
    }),
    plazaTileMat: new THREE.MeshStandardMaterial({
      map: plazaTex,
      roughness: 0.86,
    }),
    roofTileMat: new THREE.MeshStandardMaterial({
      color: 0x9b4632,
      roughness: 0.84,
    }),
    balconyGlassMat: new THREE.MeshStandardMaterial({
      color: 0x203848,
      roughness: 0.14,
      metalness: 0.6,
      envMapIntensity: 1.45,
      transparent: true,
      opacity: 0.78,
    }),
    anthraciteMat: new THREE.MeshStandardMaterial({
      color: 0x2c3238,
      roughness: 0.5,
      metalness: 0.35,
    }),
    metalRailMat: new THREE.MeshStandardMaterial({
      color: 0xbac2c8,
      roughness: 0.3,
      metalness: 0.8,
      envMapIntensity: 1.35,
    }),
    waterMat: new THREE.MeshStandardMaterial({
      color: 0x3b9ec4,
      roughness: 0.1,
      metalness: 0.25,
      transparent: true,
      opacity: 0.86,
    }),
    benchWoodMat: new THREE.MeshStandardMaterial({
      color: 0x7c4d2b,
      roughness: 0.8,
    }),
    mosqueWallMat: new THREE.MeshStandardMaterial({
      color: 0xe6e4de,
      roughness: 0.76,
    }),
    mosqueDomeMat: new THREE.MeshStandardMaterial({
      color: 0xb8c0c6,
      roughness: 0.4,
      metalness: 0.42,
    }),
    acUnitMat: new THREE.MeshStandardMaterial({
      map: acTex,
      roughness: 0.65,
      metalness: 0.22,
    }),
    flagMat: new THREE.MeshStandardMaterial({
      map: flagTex,
      side: THREE.DoubleSide,
      roughness: 0.68,
    }),
    weatheredFlagMat: new THREE.MeshStandardMaterial({
      map: weatheredFlagTex,
      side: THREE.DoubleSide,
      alphaTest: 0.45,
      roughness: 0.78,
    }),
    pineFoliageMat: new THREE.MeshStandardMaterial({
      color: 0x2d5a34,
      roughness: 0.88,
    }),
    leafFoliageMat: new THREE.MeshStandardMaterial({
      color: 0x4f7d3a,
      roughness: 0.85,
    }),
    deadTreeMat: new THREE.MeshStandardMaterial({
      color: 0x382d25,
      roughness: 0.94,
    }),
    orangeFacadeMat: makeAptMat('#d27d46', '#ede4d5', 4, 6),
    yellowFacadeMat: makeAptMat('#d8b85c', '#f2efe9', 4, 5),
    creamFacadeMat: makeAptMat('#dfd6c3', '#bcb5a6', 4, 5),
    bazaarUpperMat: makeAptMat('#ecebe6', '#c5c7ca', 5, 1),
    brickFrontMat: makeAptMat('#cfc5b4', '#9e9586', 2, 4),
    fallbackMaterials: materials,
  };
}
