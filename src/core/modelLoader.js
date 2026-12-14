import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const gltfCache = new Map();
const missingPaths = new Set();

/**
 * İleride `public/models/` klasörüne bırakılan harici `.glb` modelleri yükler.
 * Dosya yoksa (veya Vite SPA fallback HTML dönerse) sessizce prosedürel modele düşer.
 */
export async function loadOptionalGLB(path, fallbackBuilder, options = {}) {
  const buildFallback = () => (typeof fallbackBuilder === 'function' ? fallbackBuilder() : null);

  if (!path || missingPaths.has(path)) {
    return buildFallback();
  }

  try {
    let gltf = gltfCache.get(path);
    if (!gltf) {
      const head = await fetch(path, { method: 'HEAD' });
      const contentType = (head.headers.get('content-type') || '').toLowerCase();
      if (!head.ok || contentType.includes('text/html')) {
        missingPaths.add(path);
        return buildFallback();
      }
      gltf = await loader.loadAsync(path);
      gltfCache.set(path, gltf);
    }

    const model = gltf.scene.clone(true);
    const { scale = 1, castShadow = true, receiveShadow = true } = options;
    if (scale !== 1) {
      model.scale.setScalar(scale);
    }
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = castShadow;
        child.receiveShadow = receiveShadow;
      }
    });
    return model;
  } catch {
    missingPaths.add(path);
    return buildFallback();
  }
}

export function clearOptionalModelCache() {
  gltfCache.clear();
  missingPaths.clear();
}
