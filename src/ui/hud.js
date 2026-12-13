/**
 * Askeri tarzda geçici HUD: nişangâh, canlı FPS, X/Y/Z koordinatları,
 * duruş/fener göstergesi ve giriş/duraklatma ekranı.
 */
export function createHud({ gameState, onRequestLock }) {
  const hudEl = document.getElementById('hud');
  const fpsEl = document.getElementById('stat-fps');
  const stanceEl = document.getElementById('stat-stance');
  const coordsEl = document.getElementById('stat-coords');
  const flashlightEl = document.getElementById('stat-flashlight');
  const crosshairEl = document.getElementById('crosshair');
  const interactEl = document.getElementById('interact-prompt');
  const overlayEl = document.getElementById('pause-overlay');
  const startBtn = document.getElementById('start-btn');

  let frameCounter = 0;
  let elapsedAccum = 0;

  function requestStart(e) {
    e.stopPropagation();
    onRequestLock?.();
  }

  overlayEl.addEventListener('click', requestStart);
  startBtn.addEventListener('click', requestStart);

  function setLocked(locked) {
    hudEl.classList.toggle('is-locked', locked);
    overlayEl.classList.toggle('is-hidden', locked);
    if (locked && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  function update(dt) {
    frameCounter += 1;
    elapsedAccum += dt;

    if (elapsedAccum >= 0.2) {
      const fps = Math.round(frameCounter / elapsedAccum);
      gameState.perf.fps = fps;
      gameState.perf.frameMs = (elapsedAccum / frameCounter) * 1000;
      fpsEl.textContent = String(fps);
      frameCounter = 0;
      elapsedAccum = 0;
    }

    const p = gameState.player;
    coordsEl.textContent = `${p.position.x.toFixed(2)} / ${p.position.y.toFixed(2)} / ${p.position.z.toFixed(2)}`;

    let stanceText = 'AYAKTA';
    if (p.isOnLadder) {
      stanceText = 'MERDİVEN';
    } else if (!p.isGrounded) {
      stanceText = 'HAVA';
    } else if (p.isCrouching) {
      stanceText = 'ÇÖMELİK';
    } else if (p.isSprinting) {
      stanceText = 'KOŞU';
    }
    stanceEl.textContent = stanceText;

    const promptText =
      gameState.ui?.interactPrompt ||
      (p.isOnLadder ? 'MERDİVEN: [W / SPACE] Çık  •  [S / C] İn' : null);
    if (promptText && gameState.isLocked) {
      interactEl.textContent = promptText;
      interactEl.classList.remove('is-hidden');
    } else {
      interactEl.classList.add('is-hidden');
    }

    flashlightEl.textContent = p.flashlightOn ? 'AÇIK' : 'KAPALI';
    flashlightEl.classList.toggle('is-on', p.flashlightOn);
    flashlightEl.classList.toggle('is-off', !p.flashlightOn);

    crosshairEl.classList.toggle('is-airborne', !p.isGrounded);
    crosshairEl.classList.toggle('is-crouching', p.isGrounded && p.isCrouching);
    crosshairEl.classList.toggle(
      'is-sprinting',
      p.isGrounded && !p.isCrouching && p.isSprinting
    );
  }

  function dispose() {
    overlayEl.removeEventListener('click', requestStart);
    startBtn.removeEventListener('click', requestStart);
  }

  return {
    setLocked,
    update,
    dispose,
  };
}
