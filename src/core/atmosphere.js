import * as THREE from 'three';

export const GRAPHICS_STORAGE_KEY = 'aksaray2053.graphicsQuality';
export const DEFAULT_QUALITY = 'medium';

export const QUALITY_PRESETS = {
  low: {
    id: 'low',
    label: 'Düşük',
    bloomEnabled: false,
    shadowsEnabled: false,
    shadowMapSize: 512,
    maxPixelRatio: 1.0,
    ashCount: 0,
    composerSamples: 0,
  },
  medium: {
    id: 'medium',
    label: 'Orta',
    bloomEnabled: true,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    maxPixelRatio: 1.5,
    ashCount: 220,
    composerSamples: 2,
  },
  high: {
    id: 'high',
    label: 'Yüksek',
    bloomEnabled: true,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    maxPixelRatio: 2.0,
    ashCount: 420,
    composerSamples: 4,
  },
};

export function normalizeQuality(level) {
  return Object.prototype.hasOwnProperty.call(QUALITY_PRESETS, level)
    ? level
    : DEFAULT_QUALITY;
}

export function loadSavedQuality() {
  try {
    const stored = window.localStorage?.getItem(GRAPHICS_STORAGE_KEY);
    return normalizeQuality(stored);
  } catch {
    return DEFAULT_QUALITY;
  }
}

export function saveQuality(level) {
  const safe = normalizeQuality(level);
  try {
    window.localStorage?.setItem(GRAPHICS_STORAGE_KEY, safe);
  } catch {
    // Depolama kısıtlı tarayıcı modlarında sessizce geç
  }
  return safe;
}

const SUN_DIRECTION = new THREE.Vector3(-0.56, 0.36, 0.74).normalize();

/**
 * 2053 Aksaray kapalı fırtına grisi + tozlu kehribar ufuk + yavaş kayan duman/bulut gökyüzü kubbesi.
 */
function createSkyDome() {
  const skyGeo = new THREE.SphereGeometry(380, 40, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uUnderpassMix: { value: 0 },
      uBossMix: { value: 0 },
      uTopColor: { value: new THREE.Color(0x161f2c) },
      uMidColor: { value: new THREE.Color(0x3a4350) },
      uHorizonColor: { value: new THREE.Color(0xa6714d) },
      uSunColor: { value: new THREE.Color(0xd98648) },
      uCloudDark: { value: new THREE.Color(0x232a33) },
      uCloudLit: { value: new THREE.Color(0x9a6f52) },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uUnderpassMix;
      uniform float uBossMix;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uCloudDark;
      uniform vec3 uCloudLit;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float val = 0.0;
        float amp = 0.52;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          val += amp * noise(p);
          p = rot * p * 2.04 + vec2(1.7, 9.2);
          amp *= 0.5;
        }
        return val;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;

        // Katmanlı 2053 gökyüzü gradyanı
        float tHorizon = smoothstep(-0.06, 0.24, h);
        float tZenith = smoothstep(0.18, 0.78, h);
        vec3 col = mix(uHorizonColor, uMidColor, tHorizon);
        col = mix(col, uTopColor, tZenith);

        // Güneş yönünde hafif puslu gün batımı kızıllığı (Bloom eşiğini patlatmadan)
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float horizonBand = exp(-abs(h - 0.06) * 7.5);
        col += uSunColor * pow(sunDot, 5.0) * 0.26 * (0.35 + 0.65 * horizonBand);
        col += uSunColor * pow(sunDot, 42.0) * 0.22;

        // Yavaşça kayan ince duman / fırtına bulutu katmanı
        float cloudMask = smoothstep(0.02, 0.28, h);
        if (cloudMask > 0.001) {
          vec2 uv = dir.xz / (h + 0.22);
          vec2 drift1 = uv * 0.85 + vec2(uTime * 0.014, -uTime * 0.006);
          vec2 drift2 = uv * 1.65 + vec2(-uTime * 0.009, uTime * 0.011);
          float c1 = fbm(drift1);
          float c2 = fbm(drift2 + vec2(c1 * 0.75, -c1 * 0.4));
          float wisps = smoothstep(0.42, 0.82, c1 * 0.68 + c2 * 0.32);

          vec3 cloudCol = mix(uCloudDark, uCloudLit, pow(sunDot, 2.2) * 0.68 + 0.14);
          col = mix(col, cloudCol, wisps * cloudMask * 0.52);
        }

        // Ufuk altı toz zemini ile yumuşak kapanış
        float below = smoothstep(0.01, -0.14, h);
        col = mix(col, uHorizonColor * 0.42, below);

        // Altgeçit içindeyken ufuk ışığını soğuk/koyu tona çek
        col = mix(col, vec3(0.04, 0.055, 0.075), uUnderpassMix * 0.65);

        // Boss Dalgası (Aksaray Golyatı): koyu kızıl-gri kıyamet gökyüzü
        vec3 bossSky = mix(vec3(0.32, 0.095, 0.09), vec3(0.11, 0.04, 0.048), clamp(h * 1.4 + 0.15, 0.0, 1.0));
        col = mix(col, bossSky, uBossMix * 0.78);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.userData.ignoreRaycast = true;
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Güney / Güneydoğu (+Z) ufkunda sisin arkasından heybetle seçilen çift zirveli HASAN DAĞI silueti.
 */
function createHasanDagi() {
  const uSegs = 96;
  const vSegs = 12;
  const radius = 295;
  const minAngle = -0.74; // Güneybatı / Güney eteği
  const maxAngle = 0.64;  // Doğu-Güneydoğu eteği

  // Büyük Hasan Dağı (~3268m, ana volkanik koni) + Küçük Hasan Dağı (~3069m, ikiz zirve)
  function ridgeHeight(angle) {
    const bigDelta = angle + 0.06;
    const bigCone = 84 * Math.exp(-(bigDelta * bigDelta) / (2 * 0.145 * 0.145));
    // Zirvedeki hafif volkanik krater çanağı
    const bigCrater = -3.8 * Math.exp(-(bigDelta * bigDelta) / (2 * 0.022 * 0.022));

    const smallDelta = angle - 0.19;
    const smallCone = 65 * Math.exp(-(smallDelta * smallDelta) / (2 * 0.115 * 0.115));

    // İki zirveyi bağlayan omuz ve uzak Melendiz sırtları
    const saddleDelta = angle - 0.065;
    const saddle = 22 * Math.exp(-(saddleDelta * saddleDelta) / (2 * 0.09 * 0.09));

    const westShoulder = angle + 0.32;
    const westRidge = 28 * Math.exp(-(westShoulder * westShoulder) / (2 * 0.17 * 0.17));

    const eastShoulder = angle - 0.4;
    const eastRidge = 22 * Math.exp(-(eastShoulder * eastShoulder) / (2 * 0.15 * 0.15));

    const crags =
      Math.sin(angle * 31.0) * 1.9 +
      Math.sin(angle * 67.0 + 1.3) * 0.95 +
      Math.cos(angle * 19.0 - 0.7) * 2.2;

    const edgeFade =
      THREE.MathUtils.smoothstep(angle, minAngle, minAngle + 0.18) *
      (1 - THREE.MathUtils.smoothstep(angle, maxAngle - 0.18, maxAngle));

    const raw = bigCone + bigCrater + smallCone + saddle + westRidge + eastRidge + crags;
    return Math.max(-8, raw * edgeFade - 4);
  }

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const angle = minAngle + (maxAngle - minAngle) * u;
      const maxY = ridgeHeight(angle);
      const y = THREE.MathUtils.lerp(-14, maxY, v);

      // Hafif 3D volkanik sırt kabartması (güneşten yan ışık alsın)
      const relief = Math.sin(angle * 23.0 + v * 4.5) * 4.5 * Math.sin(v * Math.PI);
      const r = radius - (1 - v) * 22 + relief;

      const x = Math.sin(angle) * r;
      const z = Math.cos(angle) * r;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const rowStride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * rowStride + iu;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      // Kameraya (0,0,0) bakan iç yüz sargısı
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: false,
    depthWrite: true,
    uniforms: {
      uSunDir: { value: SUN_DIRECTION.clone() },
      uHazeColor: { value: new THREE.Color(0x7c6352) },
      uUnderpassHaze: { value: new THREE.Color(0x131a22) },
      uUnderpassMix: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uHazeColor;
      uniform vec3 uUnderpassHaze;
      uniform float uUnderpassMix;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      void main() {
        vec3 n = normalize(vWorldNormal);
        vec3 sunDir = normalize(uSunDir);
        vec3 viewDir = normalize(vWorldPos);
        float ndl = max(dot(n, sunDir), 0.0);
        float slopeSide = max(dot(n, normalize(vec3(-0.78, 0.52, -0.35))), 0.0);
        float backGlow = pow(max(dot(viewDir, sunDir), 0.0), 3.5);

        // Karanlık volkanik bazalt gövde + günbatımı sırt yansıması ve arkadan kızıl hale
        vec3 shadowRock = vec3(0.055, 0.068, 0.095);
        vec3 litRock = vec3(0.24, 0.165, 0.13);
        vec3 rock = mix(shadowRock, litRock, clamp(ndl * 0.75 + slopeSide * 0.42, 0.0, 1.0));
        rock += vec3(0.28, 0.14, 0.07) * backGlow * smoothstep(22.0, 82.0, vWorldPos.y) * 0.55;

        // Zirveye yakın ince kül / donuk kar damarları
        float snowLine = smoothstep(52.0, 74.0, vWorldPos.y);
        float ridgeDetail = 0.5 + 0.5 * sin(vUv.x * 85.0 + vUv.y * 18.0);
        float snowMask = snowLine * smoothstep(0.28, 0.78, ridgeDetail) * 0.42;
        rock = mix(rock, vec3(0.36, 0.34, 0.35), snowMask);

        // Atmosferik mesafe sisi (tabanda ufuk sisiyle kusursuz kaynaşır, zirve heybetle seçilir)
        vec3 haze = mix(uHazeColor, uUnderpassHaze, uUnderpassMix);
        float baseMist = 1.0 - smoothstep(-6.0, 34.0, vWorldPos.y);
        float aerialHaze = clamp(0.36 + baseMist * 0.56, 0.0, 0.94);

        vec3 col = mix(rock, haze, aerialHaze);
        col = mix(col, uUnderpassHaze, uUnderpassMix * 0.75);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.ignoreRaycast = true;
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Metal silahlar ve Silindirik Cam Kule için prosedürel 2053 gökyüzü PMREM yansıma haritası üretir.
 */
function createProceduralEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(
    new THREE.SphereGeometry(40, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uSunDir: { value: SUN_DIRECTION.clone() },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 ground = vec3(0.06, 0.055, 0.05);
          vec3 horizon = vec3(0.55, 0.34, 0.21);
          vec3 mid = vec3(0.18, 0.22, 0.28);
          vec3 top = vec3(0.08, 0.11, 0.16);

          vec3 col = mix(ground, horizon, smoothstep(-0.22, 0.04, h));
          col = mix(col, mid, smoothstep(0.04, 0.35, h));
          col = mix(col, top, smoothstep(0.32, 0.85, h));

          float sun = max(dot(d, normalize(uSunDir)), 0.0);
          col += vec3(1.15, 0.72, 0.42) * pow(sun, 18.0);
          col += vec3(0.28, 0.38, 0.52) * max(dot(d, normalize(vec3(0.6, 0.4, -0.7))), 0.0) * 0.5;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  envScene.add(envSky);

  const envRT = pmrem.fromScene(envScene, 0.04);
  envSky.geometry.dispose();
  envSky.material.dispose();
  pmrem.dispose();
  return envRT;
}

/**
 * Yumuşak dairesel kül/toz tanesi dokusu (harici görsel olmadan prosedürel).
 */
function createAshTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, 'rgba(235, 224, 210, 0.95)');
  grad.addColorStop(0.5, 'rgba(195, 182, 168, 0.45)');
  grad.addColorStop(1, 'rgba(160, 150, 140, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Üst kavşakta rüzgârda yavaşça süzülen düşük maliyetli kül ve toz parçacıkları (tek Points nesnesi).
 */
function createAshParticles(maxCount) {
  const spanXZ = 76;
  const minY = 0.35;
  const maxY = 20.5;

  const positions = new Float32Array(maxCount * 3);
  const seeds = new Float32Array(maxCount * 3);

  for (let i = 0; i < maxCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spanXZ;
    positions[i * 3 + 1] = minY + Math.random() * (maxY - minY);
    positions[i * 3 + 2] = (Math.random() - 0.5) * spanXZ;

    seeds[i * 3] = Math.random() * Math.PI * 2;
    seeds[i * 3 + 1] = 0.6 + Math.random() * 0.9;
    seeds[i * 3 + 2] = 0.45 + Math.random() * 0.85;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const tex = createAshTexture();
  const mat = new THREE.PointsMaterial({
    map: tex,
    color: 0xd6c3ae,
    size: 0.24,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.userData.ignoreRaycast = true;
  points.frustumCulled = false;

  return {
    points,
    geo,
    mat,
    tex,
    positions,
    seeds,
    spanXZ,
    minY,
    maxY,
    maxCount,
  };
}

/**
 * Aksaray 2053 sinematik atmosfer, gökyüzü, Hasan Dağı, PMREM yansıma, dinamik sis/tünel ışığı ve kül sistemi.
 */
export function createAtmosphere(scene, renderer) {
  const surfaceFogColor = new THREE.Color(0x66584d);
  const tunnelFogColor = new THREE.Color(0x131a22);
  const fog = new THREE.FogExp2(surfaceFogColor.getHex(), 0.0082);
  scene.fog = fog;
  scene.background = surfaceFogColor.clone();

  const skyDome = createSkyDome();
  scene.add(skyDome);

  const hasanDagi = createHasanDagi();
  scene.add(hasanDagi);

  const envRT = createProceduralEnvMap(renderer);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.72;

  // Işıklandırma (60 FPS bütçesine uygun: 1 gölgeli güneş + 1 yarımküre + 1 gölgesiz soğuk kenar dolgu)
  const surfaceHemiSky = new THREE.Color(0x8fa6c2);
  const surfaceHemiGround = new THREE.Color(0x4b3a2d);
  const tunnelHemiSky = new THREE.Color(0x3a4d63);
  const tunnelHemiGround = new THREE.Color(0x14181e);

  const hemiLight = new THREE.HemisphereLight(
    surfaceHemiSky.getHex(),
    surfaceHemiGround.getHex(),
    0.58
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffbe82, 1.55);
  sunLight.position.copy(SUN_DIRECTION).multiplyScalar(92);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 12;
  sunLight.shadow.camera.far = 200;
  // Gölge haritası kavşak ve karakol çevresine odaklı (keskin, pikselleşmesiz yumuşak gölgeler)
  const frustum = 68;
  sunLight.shadow.camera.left = -frustum;
  sunLight.shadow.camera.right = frustum;
  sunLight.shadow.camera.top = frustum;
  sunLight.shadow.camera.bottom = -frustum;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.028;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x6c88a8, 0.24);
  rimLight.position.set(55, 28, -45);
  rimLight.castShadow = false;
  scene.add(rimLight);

  const ash = createAshParticles(QUALITY_PRESETS.high.ashCount);
  scene.add(ash.points);

  let elapsed = 0;
  let underpassMix = 0;
  let bossMix = 0;
  let activeAshCount = QUALITY_PRESETS[DEFAULT_QUALITY].ashCount;
  let currentShadowSize = 1024;
  const bossFogColor = new THREE.Color(0x3b2223);
  const bossHemiSky = new THREE.Color(0x885250);
  const bossHemiGround = new THREE.Color(0x2e1c1a);

  function setQuality(level) {
    const preset = QUALITY_PRESETS[normalizeQuality(level)];

    sunLight.castShadow = preset.shadowsEnabled;
    if (preset.shadowsEnabled && currentShadowSize !== preset.shadowMapSize) {
      currentShadowSize = preset.shadowMapSize;
      sunLight.shadow.mapSize.set(currentShadowSize, currentShadowSize);
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
    }

    activeAshCount = preset.ashCount;
    ash.geo.setDrawRange(0, activeAshCount);
    ash.points.visible = activeAshCount > 0;
  }

  function update(dt, referenceY = 0, focusPos = null, bossActive = false) {
    const safeDt = Math.min(dt, 0.1);
    elapsed += safeDt;

    // Üst kavşak <-> Atatürk Bulvarı Altgeçidi (Y < -1.5) yumuşak atmosfer geçişi
    const targetMix = THREE.MathUtils.clamp((-1.2 - referenceY) / 2.6, 0, 1);
    underpassMix += (targetMix - underpassMix) * (1 - Math.exp(-3.8 * safeDt));

    // Boss dalgası koyu kızıl-gri kıyamet sisi geçişi (ölünce yavaşça dağılır)
    const targetBoss = bossActive ? 1 : 0;
    const bossBlendSpeed = bossActive ? 1.4 : 0.65;
    bossMix += (targetBoss - bossMix) * (1 - Math.exp(-bossBlendSpeed * safeDt));

    // Gökyüzü ve Hasan Dağı shader animasyonları
    skyDome.material.uniforms.uTime.value = elapsed;
    skyDome.material.uniforms.uUnderpassMix.value = underpassMix;
    skyDome.material.uniforms.uBossMix.value = bossMix;
    hasanDagi.material.uniforms.uUnderpassMix.value = underpassMix;

    // Derinlik sisi (FogExp2) ve arka plan rengi geçişi
    fog.color.copy(surfaceFogColor).lerp(bossFogColor, bossMix * 0.85).lerp(tunnelFogColor, underpassMix);
    const surfaceDensity = THREE.MathUtils.lerp(0.0082, 0.0235, bossMix);
    fog.density = THREE.MathUtils.lerp(surfaceDensity, 0.032, underpassMix);
    scene.background.copy(fog.color);

    // Ortam ve güneş ışığı geçişi (altgeçitte karanlık/soğuk, Boss'ta kızıl puslu)
    hemiLight.color.copy(surfaceHemiSky).lerp(bossHemiSky, bossMix * 0.72).lerp(tunnelHemiSky, underpassMix);
    hemiLight.groundColor.copy(surfaceHemiGround).lerp(bossHemiGround, bossMix * 0.72).lerp(tunnelHemiGround, underpassMix);
    hemiLight.intensity = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.58, 0.44, bossMix), 0.16, underpassMix);
    sunLight.intensity = THREE.MathUtils.lerp(THREE.MathUtils.lerp(1.55, 0.95, bossMix), 0.22, underpassMix);
    rimLight.intensity = THREE.MathUtils.lerp(0.24, 0.08, underpassMix);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.72, 0.26, underpassMix);

    // Havada uçuşan kül/toz parçacıkları (altgeçitte görünürlüğü sönümlenir)
    const ashFade = Math.max(0, 1 - underpassMix * 1.45);
    ash.mat.opacity = 0.42 * ashFade;
    ash.points.visible = activeAshCount > 0 && ashFade > 0.02;

    if (ash.points.visible) {
      const cx = focusPos ? focusPos.x : 0;
      const cz = focusPos ? focusPos.z : 0;
      const halfSpan = ash.spanXZ * 0.5;
      const posArr = ash.positions;
      const seedArr = ash.seeds;

      for (let i = 0; i < activeAshCount; i++) {
        const idx = i * 3;
        const phase = seedArr[idx];
        const speed = seedArr[idx + 1];
        const drift = seedArr[idx + 2];

        let x = posArr[idx] + (1.15 * drift + Math.sin(elapsed * 0.65 + phase) * 0.35) * safeDt;
        let y = posArr[idx + 1] - 0.28 * speed * safeDt + Math.cos(elapsed * 0.8 + phase) * 0.08 * safeDt;
        let z = posArr[idx + 2] + (0.65 * drift + Math.cos(elapsed * 0.55 + phase) * 0.3) * safeDt;

        if (x - cx > halfSpan) x -= ash.spanXZ;
        else if (x - cx < -halfSpan) x += ash.spanXZ;

        if (z - cz > halfSpan) z -= ash.spanXZ;
        else if (z - cz < -halfSpan) z += ash.spanXZ;

        if (y < ash.minY) y = ash.maxY;
        else if (y > ash.maxY) y = ash.minY;

        posArr[idx] = x;
        posArr[idx + 1] = y;
        posArr[idx + 2] = z;
      }
      ash.geo.attributes.position.needsUpdate = true;
    }
  }

  function reset() {
    underpassMix = 0;
    bossMix = 0;
    skyDome.material.uniforms.uUnderpassMix.value = 0;
    skyDome.material.uniforms.uBossMix.value = 0;
    hasanDagi.material.uniforms.uUnderpassMix.value = 0;
    fog.color.copy(surfaceFogColor);
    fog.density = 0.0082;
    scene.background.copy(surfaceFogColor);
    hemiLight.color.copy(surfaceHemiSky);
    hemiLight.groundColor.copy(surfaceHemiGround);
    hemiLight.intensity = 0.58;
    sunLight.intensity = 1.55;
    rimLight.intensity = 0.24;
    scene.environmentIntensity = 0.72;
  }

  function dispose() {
    skyDome.geometry.dispose();
    skyDome.material.dispose();
    hasanDagi.geometry.dispose();
    hasanDagi.material.dispose();
    ash.geo.dispose();
    ash.mat.dispose();
    ash.tex.dispose();
    envRT.dispose();
  }

  setQuality(DEFAULT_QUALITY);

  return {
    envMap: envRT.texture,
    sunLight,
    hemiLight,
    rimLight,
    setQuality,
    update,
    reset,
    dispose,
  };
}
