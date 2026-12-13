import './ui/hud.css';
import { createGameState } from './core/gameState.js';
import { createEngine } from './core/engine.js';
import { createAksarayMap } from './world/aksarayMap.js';
import { createFpsController } from './player/fpsController.js';
import { createHud } from './ui/hud.js';

const container = document.getElementById('app');
const gameState = createGameState();
const engine = createEngine(container);
const world = createAksarayMap(engine.scene, gameState);

let hud = null;

const fpsController = createFpsController({
  camera: engine.camera,
  domElement: engine.renderer.domElement,
  gameState,
  world,
  onLockChange: (locked) => {
    hud?.setLocked(locked);
  },
});

hud = createHud({
  gameState,
  onRequestLock: () => fpsController.lock(),
});

// Tıklanabilir sahne üzerinden de kilitlemeyi destekle
engine.renderer.domElement.addEventListener('click', () => {
  if (!gameState.isLocked) {
    fpsController.lock();
  }
});

let lastTime = performance.now();

function animate(now) {
  const dt = Math.max(0.001, (now - lastTime) / 1000);
  lastTime = now;

  fpsController.update(dt);
  world.update?.(dt);
  hud.update(dt);
  engine.render();

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
