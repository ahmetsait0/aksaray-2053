import * as THREE from 'three';

function setSRGB(tex) {
  if ('colorSpace' in tex && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

/** Efor Kulesi mavi-turkuaz karelajlı cam giydirme cephe dokusu */
function createTowerGlassTexture() {
  const { canvas, ctx } = createCanvas(512, 512);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#3f96ad');
  grad.addColorStop(0.5, '#2a7891');
  grad.addColorStop(1, '#1d566d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const cols = 8;
  const rows = 4;
  const cw = 512 / cols;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;

      const shade = ((r * 7 + c * 13) % 5) * 6;
      ctx.fillStyle = `rgb(${38 + shade}, ${122 + shade}, ${148 + shade})`;
      ctx.fillRect(x + 3, y + 6, cw - 6, rh - 18);

      ctx.fillStyle = 'rgba(210, 240, 255, 0.16)';
      ctx.fillRect(x + 5, y + 8, cw - 10, (rh - 22) * 0.45);

      if ((r * 5 + c * 3) % 7 === 0) {
        ctx.fillStyle = 'rgba(18, 36, 48, 0.55)';
        ctx.fillRect(x + 5, y + rh * 0.42, cw - 10, rh * 0.36);
      } else if ((r + c * 2) % 6 === 0) {
        ctx.fillStyle = 'rgba(235, 242, 245, 0.25)';
        ctx.fillRect(x + 6, y + 10, cw - 12, rh * 0.35);
      }

      ctx.fillStyle = '#5c727c';
      ctx.fillRect(x, y + rh * 0.48, cw, 3);
      ctx.fillStyle = '#4c606a';
      ctx.fillRect(x, y, 4, rh);
    }
    ctx.fillStyle = '#8b969c';
    ctx.fillRect(0, (r + 1) * rh - 14, 512, 14);
    ctx.fillStyle = '#5d686e';
    ctx.fillRect(0, (r + 1) * rh - 16, 512, 2);
  }

  const tex = setSRGB(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/** Efor AVM bitişik bloğun ikonik renkli piksel/mozaik cephe dokusu */
function createEforMosaicTexture() {
  const { canvas, ctx } = createCanvas(512, 512);
  ctx.fillStyle = '#d4d6d8';
  ctx.fillRect(0, 0, 512, 512);

  const palette = [
    '#d93829', '#e8a825', '#2a72b5', '#e36426',
    '#f0f0f0', '#c73a6b', '#4d9c52', '#7a8288',
    '#f2c94c', '#2c4c7e', '#e5e7eb',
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
      const color = palette[Math.floor(rand() * palette.length)];
      ctx.fillStyle = color;
      ctx.fillRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
    }
  }

  ctx.fillStyle = 'rgba(28, 34, 42, 0.86)';
  ctx.fillRect(72, 160, 368, 175);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = palette[(r * 4 + c * 3) % palette.length];
      ctx.fillRect(86 + c * 88, 174 + r * 54, 76, 42);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(96 + c * 88, 190 + r * 54, 56, 8);
    }
  }

  ctx.fillStyle = '#5f676e';
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 490, 512, 22);

  return setSRGB(new THREE.CanvasTexture(canvas));
}

/** Selçuklu kesme taş ve geometrik kabartma bordür dokusu */
function createSelcukluStoneTexture() {
  const { canvas, ctx } = createCanvas(512, 512);
  ctx.fillStyle = '#d2c2a3';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 12;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 42;
    for (let x = -42; x < 512; x += 84) {
      const tone = ((r * 11 + x) % 18) - 9;
      ctx.fillStyle = `rgb(${210 + tone}, ${194 + tone}, ${163 + tone})`;
      ctx.fillRect(x + offset + 2, r * rh + 2, 80, rh - 4);
    }
    ctx.fillStyle = 'rgba(95, 78, 54, 0.35)';
    ctx.fillRect(0, r * rh, 512, 2);
  }

  ctx.strokeStyle = 'rgba(130, 108, 76, 0.32)';
  ctx.lineWidth = 2;
  for (let y = 32; y < 512; y += 64) {
    for (let x = 32; x < 512; x += 64) {
      ctx.strokeRect(x - 16, y - 16, 32, 32);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-16, -16, 32, 32);
      ctx.restore();
    }
  }

  const tex = setSRGB(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/** Ay-Yıldızlı Türk Bayrağı dokusu */
export function createTurkishFlagTexture() {
  const { canvas, ctx } = createCanvas(256, 170);
  ctx.fillStyle = '#e30a17';
  ctx.fillRect(0, 0, 256, 170);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(94, 85, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e30a17';
  ctx.beginPath();
  ctx.arc(105, 85, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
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

  return setSRGB(new THREE.CanvasTexture(canvas));
}

/** Okunaklı dükkan / çatı / reklam tabelası dokusu */
function createSignTexture(text, bg, fg = '#ffffff', subtext = '', border = null) {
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
  ctx.font = subtext ? 'bold 54px sans-serif' : 'bold 74px sans-serif';
  ctx.fillText(text, 256, subtext ? 62 : 84);

  if (subtext) {
    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = fg;
    ctx.globalAlpha = 0.9;
    ctx.fillText(subtext, 256, 118);
    ctx.globalAlpha = 1;
  }

  return setSRGB(new THREE.CanvasTexture(canvas));
}

/** Kırmızı-beyaz çizgili tente dokusu */
function createStripedAwningTexture(colorA = '#c92323', colorB = '#f2efe9') {
  const { canvas, ctx } = createCanvas(256, 128);
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * sw, 0, sw, 128);
  }
  const tex = setSRGB(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/** Apartman ve iş hanları için pencereli/söveli prosedürel cephe dokusu */
function createApartmentFacadeTexture(wallHex, trimHex, cols = 4, rows = 5) {
  const { canvas, ctx } = createCanvas(512, 512);
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(0,0,0,0.03)';
  for (let y = 0; y < 512; y += 8) {
    ctx.fillRect(0, y, 512, 2);
  }

  const cw = 512 / cols;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, r * rh, 512, 7);

    for (let c = 0; c < cols; c++) {
      const wx = c * cw + cw * 0.18;
      const wy = r * rh + rh * 0.22;
      const ww = cw * 0.64;
      const wh = rh * 0.56;

      ctx.fillStyle = trimHex;
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

      ctx.fillStyle = '#1f2d38';
      ctx.fillRect(wx, wy, ww, wh);

      ctx.fillStyle =
        (r + c * 3) % 3 === 0
          ? 'rgba(220, 232, 240, 0.28)'
          : 'rgba(130, 175, 200, 0.16)';
      ctx.fillRect(wx + 3, wy + 3, ww * 0.45, wh - 6);

      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
      ctx.fillRect(wx, wy + wh * 0.34, ww, 3);
      ctx.strokeStyle = '#d6d9de';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, ww, wh);
    }
  }

  const tex = setSRGB(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Selçuklu meydanı geometrik taş parke dokusu */
function createPlazaTileTexture() {
  const { canvas, ctx } = createCanvas(256, 256);
  ctx.fillStyle = '#c8c5bc';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#99958b';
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
  ctx.fillStyle = '#b49f82';
  for (let y = 16; y < 256; y += 64) {
    for (let x = 16; x < 256; x += 64) {
      ctx.fillRect(x, y, 32, 32);
    }
  }

  const tex = setSRGB(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/** Ortak yerel materyal paketi oluşturur (mevcut `materials` objesini bozmaz) */
export function createLandmarkAssets(materials) {
  const towerGlassTex = createTowerGlassTexture();
  const mosaicTex = createEforMosaicTexture();
  const selcukluTex = createSelcukluStoneTexture();
  const flagTex = createTurkishFlagTexture();
  const stripeAwningTex = createStripedAwningTexture();
  const plazaTex = createPlazaTileTexture();

  return {
    eforGlassMat: new THREE.MeshStandardMaterial({
      map: towerGlassTex,
      roughness: 0.16,
      metalness: 0.52,
      envMapIntensity: 1.55,
    }),
    eforMullionMat: new THREE.MeshStandardMaterial({
      color: 0x9aa3a8,
      roughness: 0.45,
      metalness: 0.55,
    }),
    eforDarkCoreMat: new THREE.MeshStandardMaterial({
      color: 0x4b5359,
      roughness: 0.7,
      metalness: 0.2,
    }),
    eforMosaicMat: new THREE.MeshStandardMaterial({
      map: mosaicTex,
      roughness: 0.42,
      metalness: 0.18,
    }),
    eforSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('EFOR', '#1d3c6a', '#ffffff', 'ALIŞVERİŞ MERKEZİ', '#dce6f2'),
      roughness: 0.3,
      metalness: 0.2,
    }),
    eforRoofSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('EFOR', '#d62828', '#ffffff', '', '#ffffff'),
      emissive: new THREE.Color(0x551010),
      emissiveIntensity: 0.35,
      roughness: 0.3,
    }),
    simitSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('SİMİT SARAYI', '#c81d25', '#fff4d6', 'CAFE & FIRIN'),
      roughness: 0.35,
    }),
    fashionPosterMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('MODA', '#2b3648', '#f5f5f5', 'YENİ SEZON', '#d9a441'),
      roughness: 0.4,
    }),
    lokantaSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('MEŞHUR LOKANTASI', '#b81d24', '#fff5dc', 'KEBAP • ÇORBA • PİDE', '#e6b85c'),
      roughness: 0.35,
    }),
    telefonSignMat: new THREE.MeshStandardMaterial({
      map: createSignTexture('TELEFON', '#1652a8', '#ffffff', 'İLETİŞİM & AKSESUAR'),
      roughness: 0.35,
    }),
    esnafSignMats: [
      new THREE.MeshStandardMaterial({ map: createSignTexture('KURUYEMİŞ', '#1e5631', '#f7e7b4') }),
      new THREE.MeshStandardMaterial({ map: createSignTexture('ECZANE', '#c62828', '#ffffff', 'E', '#ffffff') }),
      new THREE.MeshStandardMaterial({ map: createSignTexture('GİYİM & TEKSTİL', '#1d3557', '#f1faee') }),
      new THREE.MeshStandardMaterial({ map: createSignTexture('BÜFE & MARKET', '#d97706', '#111827') }),
      new THREE.MeshStandardMaterial({ map: createSignTexture('KUYUMCU', '#2b2d42', '#ffd166', '', '#ffd166') }),
      new THREE.MeshStandardMaterial({ map: createSignTexture('PASTANESİ', '#7f1d1d', '#fde68a') }),
    ],
    stripedAwningMat: new THREE.MeshStandardMaterial({
      map: stripeAwningTex,
      roughness: 0.75,
    }),
    selcukluStoneMat: new THREE.MeshStandardMaterial({
      map: selcukluTex,
      roughness: 0.85,
      metalness: 0.05,
    }),
    selcukluTrimMat: new THREE.MeshStandardMaterial({
      color: 0xbfa983,
      roughness: 0.8,
    }),
    plazaTileMat: new THREE.MeshStandardMaterial({
      map: plazaTex,
      roughness: 0.85,
    }),
    roofTileMat: new THREE.MeshStandardMaterial({
      color: 0xa44a35,
      roughness: 0.82,
    }),
    balconyGlassMat: new THREE.MeshStandardMaterial({
      color: 0x203848,
      roughness: 0.15,
      metalness: 0.5,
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
      roughness: 0.35,
      metalness: 0.75,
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
      color: 0xf1efe9,
      roughness: 0.75,
    }),
    mosqueDomeMat: new THREE.MeshStandardMaterial({
      color: 0xbfc6cc,
      roughness: 0.42,
      metalness: 0.35,
    }),
    acUnitMat: new THREE.MeshStandardMaterial({
      color: 0xe2e4e6,
      roughness: 0.65,
    }),
    flagMat: new THREE.MeshStandardMaterial({
      map: flagTex,
      side: THREE.DoubleSide,
      roughness: 0.65,
    }),
    pineFoliageMat: new THREE.MeshStandardMaterial({
      color: 0x2d5a34,
      roughness: 0.88,
    }),
    leafFoliageMat: new THREE.MeshStandardMaterial({
      color: 0x4f7d3a,
      roughness: 0.85,
    }),
    orangeFacadeMat: new THREE.MeshStandardMaterial({
      map: createApartmentFacadeTexture('#d27d46', '#ede4d5', 4, 6),
      roughness: 0.78,
    }),
    yellowFacadeMat: new THREE.MeshStandardMaterial({
      map: createApartmentFacadeTexture('#d8b85c', '#f2efe9', 4, 5),
      roughness: 0.78,
    }),
    creamFacadeMat: new THREE.MeshStandardMaterial({
      map: createApartmentFacadeTexture('#dfd6c3', '#bcb5a6', 4, 5),
      roughness: 0.78,
    }),
    bazaarUpperMat: new THREE.MeshStandardMaterial({
      map: createApartmentFacadeTexture('#ecebe6', '#c5c7ca', 5, 1),
      roughness: 0.75,
    }),
    brickFrontMat: new THREE.MeshStandardMaterial({
      map: createApartmentFacadeTexture('#cfc5b4', '#9e9586', 2, 4),
      roughness: 0.82,
    }),
    fallbackMaterials: materials,
  };
}
