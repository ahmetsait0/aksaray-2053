import * as THREE from 'three';

/**
 * 2053 hafif puslu gün batımı / kapalı gökyüzü kubbesi oluşturur.
 */
function createSkyDome() {
  const skyGeo = new THREE.SphereGeometry(220, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2b3644) },
      midColor: { value: new THREE.Color(0x5d6169) },
      horizonColor: { value: new THREE.Color(0x9e7b5e) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t1 = smoothstep(-0.08, 0.22, h);
        float t2 = smoothstep(0.18, 0.78, h);
        vec3 col = mix(horizonColor, midColor, t1);
        col = mix(col, topColor, t2);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

/**
 * Three.js renderer, kamera ve 2053 puslu gün batımı atmosferini kurar.
 */
export function createEngine(container) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.autoClear = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x6e6660);
  scene.background = fogColor;
  scene.fog = new THREE.Fog(0x6e6660, 58, 205);
  const skyDome = createSkyDome();
  skyDome.userData.ignoreRaycast = true;
  scene.add(skyDome);

  const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    320
  );
  camera.rotation.order = 'YXZ';
  // Kamera sahneye eklenmeli ki çocuk nesneleri (taktik fener) sahnede ışık üretsin
  scene.add(camera);

  const hemiLight = new THREE.HemisphereLight(0xb2bfd0, 0x4f4338, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffcfa0, 1.35);
  sunLight.position.set(-65, 58, 45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 230;
  const frustum = 105;
  sunLight.shadow.camera.left = -frustum;
  sunLight.shadow.camera.right = frustum;
  sunLight.shadow.camera.top = frustum;
  sunLight.shadow.camera.bottom = -frustum;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  window.addEventListener('resize', handleResize);

  let overlayRenderer = null;

  function setOverlayRenderer(fn) {
    overlayRenderer = fn;
  }

  function precompile() {
    renderer.compile(scene, camera);
  }

  function render() {
    renderer.clear();
    renderer.render(scene, camera);
    if (overlayRenderer) {
      renderer.clearDepth();
      overlayRenderer(renderer);
    }
  }

  function dispose() {
    window.removeEventListener('resize', handleResize);
    renderer.dispose();
  }

  return {
    scene,
    camera,
    renderer,
    setOverlayRenderer,
    precompile,
    render,
    dispose,
  };
}
