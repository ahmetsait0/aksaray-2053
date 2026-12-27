import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import {
  createAtmosphere,
  loadSavedQuality,
  normalizeQuality,
  QUALITY_PRESETS,
  saveQuality,
} from './atmosphere.js';

/**
 * Silah ön plan sahnesini HDR render buffer üzerine derinlik temizleyerek çizer.
 * Böylece namlu alevi de seçici Bloom ve ACESFilmic tonlamadan doğal şekilde yararlanır.
 */
class OverlayPass extends Pass {
  constructor(getOverlayFn) {
    super();
    this.getOverlayFn = getOverlayFn;
    this.needsSwap = false;
  }

  render(renderer, _writeBuffer, readBuffer) {
    const fn = this.getOverlayFn();
    if (!fn) return;
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    renderer.clearDepth();
    fn(renderer);
  }
}

/**
 * Three.js sinematik renderer, kamera, 2053 atmosferi, seçici Bloom ve Grafik Kalitesi yöneticisi.
 */
export function createEngine(container, initialQuality = loadSavedQuality()) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    480
  );
  camera.rotation.order = 'YXZ';
  // Kamera sahneye eklenmeli ki çocuk nesneleri (taktik fener) sahnede ışık üretsin
  scene.add(camera);

  const atmosphere = createAtmosphere(scene, renderer);

  let overlayRenderer = null;
  let composer = null;
  let bloomPass = null;
  let useComposer = true;
  let currentQuality = normalizeQuality(initialQuality);
  let activeSamples = -1;
  let lastShadowsEnabled = true;

  function buildComposer(samples) {
    if (composer) {
      composer.dispose();
      composer = null;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    const pr = renderer.getPixelRatio();
    const supportsMsaa = renderer.capabilities.isWebGL2;
    const rtSamples = supportsMsaa ? samples : 0;

    const renderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(width * pr)),
      Math.max(1, Math.floor(height * pr)),
      {
        type: THREE.HalfFloatType,
        samples: rtSamples,
      }
    );

    composer = new EffectComposer(renderer, renderTarget);
    composer.setPixelRatio(pr);
    composer.setSize(width, height);

    const renderPass = new RenderPass(scene, camera);
    const overlayPass = new OverlayPass(() => overlayRenderer);
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.38, // strength
      0.45, // radius
      0.85  // threshold — yalnızca parlak ışık kaynakları parlasın
    );
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(overlayPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    activeSamples = rtSamples;
  }

  function refreshSceneMaterialsForShadows() {
    const updated = new Set();
    scene.traverse((obj) => {
      if (!obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && !updated.has(m)) {
          updated.add(m);
          m.needsUpdate = true;
        }
      }
    });
  }

  function setQuality(level, { persist = true } = {}) {
    const safe = normalizeQuality(level);
    currentQuality = persist ? saveQuality(safe) : safe;
    const preset = QUALITY_PRESETS[currentQuality];

    const pr = Math.min(window.devicePixelRatio || 1, preset.maxPixelRatio);
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);

    const shadowsChanged = lastShadowsEnabled !== preset.shadowsEnabled;
    lastShadowsEnabled = preset.shadowsEnabled;
    renderer.shadowMap.enabled = preset.shadowsEnabled;

    atmosphere.setQuality(currentQuality);

    if (shadowsChanged) {
      renderer.shadowMap.needsUpdate = true;
      refreshSceneMaterialsForShadows();
    }

    useComposer = preset.bloomEnabled;
    if (useComposer) {
      const targetSamples = renderer.capabilities.isWebGL2
        ? preset.composerSamples
        : 0;
      if (!composer || activeSamples !== targetSamples) {
        buildComposer(preset.composerSamples);
      } else {
        composer.setPixelRatio(pr);
        composer.setSize(window.innerWidth, window.innerHeight);
      }
    }

    return currentQuality;
  }

  function getQuality() {
    return currentQuality;
  }

  function handleResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    if (composer) {
      composer.setSize(width, height);
    }
  }

  window.addEventListener('resize', handleResize);

  function setOverlayRenderer(fn) {
    overlayRenderer = fn;
  }

  function updateAtmosphere(dt, referenceY, focusPos, bossActive = false) {
    atmosphere.update(dt, referenceY, focusPos, bossActive);
  }

  function resetAtmosphere() {
    atmosphere.reset();
  }

  function precompile() {
    renderer.compile(scene, camera);
  }

  function render() {
    renderer.info.reset();
    if (useComposer && composer) {
      composer.render();
      return;
    }

    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(scene, camera);
    if (overlayRenderer) {
      renderer.clearDepth();
      overlayRenderer(renderer);
    }
  }

  function getRenderStats() {
    return {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    };
  }

  function dispose() {
    window.removeEventListener('resize', handleResize);
    if (composer) {
      composer.dispose();
      composer = null;
    }
    atmosphere.dispose();
    renderer.dispose();
  }

  // Başlangıç kalitesini hemen uygula (kayıtlı ayar yoksa varsayılan: Orta)
  setQuality(currentQuality, { persist: false });

  return {
    scene,
    camera,
    renderer,
    envMap: atmosphere.envMap,
    setOverlayRenderer,
    setQuality,
    getQuality,
    updateAtmosphere,
    resetAtmosphere,
    precompile,
    render,
    getRenderStats,
    dispose,
  };
}
