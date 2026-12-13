/**
 * Askeri tarzda HUD: nişangâh, canlı FPS, can/zırh, 4 slotlu silah/bıçak/bomba paneli,
 * KNT-76 dürbün katmanı ve duraklatma ekranı.
 */
export function createHud({
  gameState,
  onRequestLock,
  onReturnToMenu,
  onOpenSoundPanel,
  onRestart,
  onVolumeChange,
  onSensitivityChange,
  onGraphicsQualityChange,
}) {
  const hudEl = document.getElementById('hud');
  const fpsEl = document.getElementById('stat-fps');
  const stanceEl = document.getElementById('stat-stance');
  const coordsEl = document.getElementById('stat-coords');
  const flashlightEl = document.getElementById('stat-flashlight');
  const killsEl = document.getElementById('stat-kills');
  const headshotsEl = document.getElementById('stat-headshots');

  const waveNumberEl = document.getElementById('wave-number');
  const waveRemainingEl = document.getElementById('wave-remaining');
  const waveScoreEl = document.getElementById('wave-score');
  const waveBannerEl = document.getElementById('wave-banner');
  const waveBannerTitleEl = document.getElementById('wave-banner-title');
  const waveBannerSubEl = document.getElementById('wave-banner-sub');
  const killFeedEl = document.getElementById('kill-feed');
  const damageVignetteEl = document.getElementById('damage-vignette');

  const vitalsCharNameEl = document.getElementById('vitals-char-name');
  const vitalsCharRoleEl = document.getElementById('vitals-char-role');
  const healthEl = document.getElementById('stat-health');
  const armorEl = document.getElementById('stat-armor');
  const barHealthEl = document.getElementById('bar-health');
  const barArmorEl = document.getElementById('bar-armor');

  const hitmarkerEl = document.getElementById('hitmarker');
  const headshotEl = document.getElementById('headshot-banner');
  const killPulseEl = document.getElementById('kill-pulse');

  const charNameEl = document.getElementById('weapon-char-name');
  const charRoleEl = document.getElementById('weapon-char-role');
  const weaponNameEl = document.getElementById('weapon-name');
  const weaponSubEl = document.getElementById('weapon-subtitle');
  const ammoMagEl = document.getElementById('ammo-mag');
  const ammoSepEl = document.getElementById('ammo-sep');
  const ammoReserveEl = document.getElementById('ammo-reserve');
  const ammoAlertEl = document.getElementById('ammo-alert');
  const reloadFillEl = document.getElementById('reload-bar-fill');
  const slotPrimaryEl = document.getElementById('slot-primary');
  const slotPrimaryNameEl = document.getElementById('slot-primary-name');
  const slotSecondaryEl = document.getElementById('slot-secondary');
  const slotSecondaryNameEl = document.getElementById('slot-secondary-name');
  const slotMeleeEl = document.getElementById('slot-melee');
  const slotGrenadeEl = document.getElementById('slot-grenade');
  const slotGrenadeNameEl = document.getElementById('slot-grenade-name');

  const crosshairEl = document.getElementById('crosshair');
  const scopeEl = document.getElementById('sniper-scope');
  const interactEl = document.getElementById('interact-prompt');
  const overlayEl = document.getElementById('pause-overlay');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const openSoundBtn = document.getElementById('open-sound-btn');
  const returnMenuBtn = document.getElementById('return-menu-btn');
  const sensSlider = document.getElementById('pause-sens-slider');
  const sensLabel = document.getElementById('pause-sens-label');
  const pauseVolSlider = document.getElementById('pause-volume-slider');
  const pauseVolLabel = document.getElementById('pause-volume-label');
  const qualityGroupEl = document.getElementById('pause-quality-group');
  const qualityLabelEl = document.getElementById('pause-quality-label');
  const qualityHintEl = document.getElementById('pause-quality-hint');
  const qualityButtons = qualityGroupEl
    ? Array.from(qualityGroupEl.querySelectorAll('.quality-btn'))
    : [];

  const QUALITY_UI_META = {
    low: {
      label: 'DÜŞÜK',
      hint: 'Bloom kapalı • Gölge kapalı • Maksimum FPS',
    },
    medium: {
      label: 'ORTA',
      hint: 'Bloom açık • 1024px gölge • Dengeli kül efekti',
    },
    high: {
      label: 'YÜKSEK',
      hint: 'Bloom açık • 2048px yumuşak gölge • Tam kül efekti',
    },
  };

  const gameOverEl = document.getElementById('gameover-overlay');
  const goCharEl = document.getElementById('go-character');
  const goWaveEl = document.getElementById('go-wave');
  const goKillsEl = document.getElementById('go-kills');
  const goHeadshotsEl = document.getElementById('go-headshots');
  const goScoreEl = document.getElementById('go-score');
  const goRestartBtn = document.getElementById('gameover-restart-btn');
  const goMenuBtn = document.getElementById('gameover-menu-btn');

  let frameCounter = 0;
  let elapsedAccum = 0;
  let menuMode = true;
  let lastHitSeq = 0;
  let popTimer = 0;
  let lastFeedSignature = '';

  function requestStart(e) {
    e.stopPropagation();
    onRequestLock?.();
  }

  function handleBackdropClick(e) {
    if (e.target === overlayEl) {
      requestStart(e);
    }
  }

  function handleReturnMenu(e) {
    e.stopPropagation();
    onReturnToMenu?.();
  }

  function handleOpenSound(e) {
    e.stopPropagation();
    onOpenSoundPanel?.();
  }

  function handleRestart(e) {
    e.stopPropagation();
    onRestart?.();
  }

  function handleSensInput() {
    const val = Math.max(0.3, Math.min(2.2, Number(sensSlider.value) / 100));
    sensLabel.textContent = `${val.toFixed(2)}x`;
    onSensitivityChange?.(val);
  }

  function handlePauseVolInput() {
    const pct = Number(pauseVolSlider.value);
    pauseVolLabel.textContent = `${pct}%`;
    onVolumeChange?.(Math.max(0, Math.min(1, pct / 100)));
  }

  function handleQualityClick(e) {
    const btn = e.target instanceof Element ? e.target.closest('.quality-btn') : null;
    if (!btn) return;
    e.stopPropagation();
    const level = btn.getAttribute('data-quality');
    if (level) {
      onGraphicsQualityChange?.(level);
    }
  }

  function syncSettingsUI() {
    if (sensSlider) {
      const sVal = gameState.settings?.sensitivity ?? 1.0;
      sensSlider.value = String(Math.round(sVal * 100));
      sensLabel.textContent = `${sVal.toFixed(2)}x`;
    }
    if (pauseVolSlider) {
      const pct = Math.round((gameState.settings?.volume ?? 0.38) * 100);
      pauseVolSlider.value = String(pct);
      pauseVolLabel.textContent = `${pct}%`;
    }
    const q = gameState.settings?.graphicsQuality || 'medium';
    const meta = QUALITY_UI_META[q] || QUALITY_UI_META.medium;
    if (qualityLabelEl) qualityLabelEl.textContent = meta.label;
    if (qualityHintEl) qualityHintEl.textContent = meta.hint;
    for (const btn of qualityButtons) {
      const active = btn.getAttribute('data-quality') === q;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  overlayEl.addEventListener('click', handleBackdropClick);
  startBtn.addEventListener('click', requestStart);
  restartBtn?.addEventListener('click', handleRestart);
  openSoundBtn?.addEventListener('click', handleOpenSound);
  returnMenuBtn.addEventListener('click', handleReturnMenu);
  sensSlider?.addEventListener('input', handleSensInput);
  pauseVolSlider?.addEventListener('input', handlePauseVolInput);
  qualityGroupEl?.addEventListener('click', handleQualityClick);
  goRestartBtn?.addEventListener('click', handleRestart);
  goMenuBtn?.addEventListener('click', handleReturnMenu);

  function setMenuMode(isMenu) {
    menuMode = isMenu;
    hudEl.classList.toggle('is-menu', isMenu);
    if (isMenu) {
      overlayEl.classList.add('is-hidden');
      gameOverEl?.classList.add('is-hidden');
      scopeEl.classList.remove('is-active');
    } else {
      syncSettingsUI();
      const showPause = gameState.phase === 'playing' && !gameState.isLocked;
      overlayEl.classList.toggle('is-hidden', !showPause);
      gameOverEl?.classList.toggle('is-hidden', gameState.phase !== 'gameover');
    }
  }

  function setLocked(locked) {
    hudEl.classList.toggle('is-locked', locked);
    if (!menuMode) {
      const showPause = gameState.phase === 'playing' && !locked;
      if (showPause) syncSettingsUI();
      overlayEl.classList.toggle('is-hidden', !showPause);
      gameOverEl?.classList.toggle('is-hidden', gameState.phase !== 'gameover');
    }
    if (locked && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  function showGameOver() {
    overlayEl.classList.add('is-hidden');
    scopeEl.classList.remove('is-active');
    if (!gameOverEl) return;
    goCharEl.textContent = gameState.player.characterName;
    goWaveEl.textContent = String(gameState.wave?.number ?? 1);
    goKillsEl.textContent = String(gameState.stats?.kills ?? 0);
    goHeadshotsEl.textContent = String(gameState.stats?.headshots ?? 0);
    goScoreEl.textContent = String(gameState.stats?.score ?? 0);
    gameOverEl.classList.remove('is-hidden');
  }

  function hideGameOver() {
    gameOverEl?.classList.add('is-hidden');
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
    const wave = gameState.wave;
    coordsEl.textContent = `${p.position.x.toFixed(2)} / ${p.position.y.toFixed(2)} / ${p.position.z.toFixed(2)}`;
    vitalsCharNameEl.textContent = p.characterName.toUpperCase();
    vitalsCharRoleEl.textContent = p.characterRole.toUpperCase();
    healthEl.textContent = String(Math.max(0, Math.round(p.health)));
    armorEl.textContent = String(Math.max(0, Math.round(p.armor)));
    barHealthEl.style.width = `${Math.max(0, Math.min(100, p.health))}%`;
    const maxAp = Math.max(1, p.maxArmor || 50);
    barArmorEl.style.width = `${Math.max(0, Math.min(100, (p.armor / maxAp) * 100))}%`;

    killsEl.textContent = String(gameState.stats.kills ?? 0);
    headshotsEl.textContent = String(gameState.stats.headshots ?? 0);

    waveNumberEl.textContent = String(wave.number ?? 1);
    waveRemainingEl.textContent = String(wave.remaining ?? 0);
    waveScoreEl.textContent = String(gameState.stats.score ?? 0);

    const showBanner = Boolean(wave.bannerTimer > 0 && wave.bannerText && gameState.phase === 'playing');
    waveBannerEl.classList.toggle('is-hidden', !showBanner);
    if (showBanner) {
      waveBannerTitleEl.textContent = wave.bannerText;
      waveBannerSubEl.textContent = wave.bannerSub || '';
    }

    const lowHpBias = p.health < 30 ? (30 - p.health) / 65 : 0;
    const flashOpacity = Math.min(0.95, Math.max(lowHpBias, gameState.ui.damageFlash || 0));
    damageVignetteEl.style.opacity = flashOpacity.toFixed(3);

    const feed = gameState.ui.killFeed || [];
    const sig = feed.map((f) => `${f.id}:${f.text}`).join('|');
    if (sig !== lastFeedSignature) {
      lastFeedSignature = sig;
      killFeedEl.innerHTML = '';
      for (const item of feed) {
        const li = document.createElement('li');
        li.className = `kill-feed-item${item.accent ? ` accent-${item.accent}` : ''}`;
        li.textContent = item.text;
        killFeedEl.appendChild(li);
      }
    }

    const hm = gameState.ui.hitmarker;
    if (hm && hm.seq !== lastHitSeq) {
      lastHitSeq = hm.seq;
      popTimer = 0.06;
    }
    popTimer = Math.max(0, popTimer - dt);

    const hmVisible = Boolean(hm && gameState.isLocked);
    hitmarkerEl.classList.toggle('is-visible', hmVisible);
    hitmarkerEl.classList.toggle('is-pop', hmVisible && popTimer > 0);
    hitmarkerEl.classList.toggle('tier-normal', hm?.tier === 'normal');
    hitmarkerEl.classList.toggle('tier-armor', hm?.tier === 'armor');
    hitmarkerEl.classList.toggle('tier-headshot', hm?.tier === 'headshot');
    hitmarkerEl.classList.toggle('tier-kill', hm?.tier === 'kill');

    const hs = gameState.ui.headshotBanner;
    headshotEl.classList.toggle('is-visible', Boolean(hs && gameState.isLocked));
    killPulseEl.classList.toggle(
      'is-visible',
      Boolean(gameState.ui.killPulseTimer > 0 && gameState.isLocked)
    );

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

    // Silah ve 4'lü teçhizat paneli
    const w = p.weapon;
    charNameEl.textContent = p.characterName.toUpperCase();
    charRoleEl.textContent = p.characterRole.toUpperCase();
    weaponNameEl.textContent = w.name;
    weaponSubEl.textContent = w.subtitle;

    if (w.isMelee) {
      ammoMagEl.textContent = 'YAKIN';
      ammoSepEl.textContent = '•';
      ammoReserveEl.textContent = '+%12 HIZ';
      ammoMagEl.classList.remove('is-empty', 'is-low');
    } else if (w.isGrenade) {
      ammoMagEl.textContent = String(w.grenades);
      ammoSepEl.textContent = '/';
      ammoReserveEl.textContent = String(w.maxGrenades);
      ammoMagEl.classList.toggle('is-empty', w.grenades === 0);
      ammoMagEl.classList.toggle('is-low', w.grenades === 1);
    } else {
      ammoMagEl.textContent = String(w.mag);
      ammoSepEl.textContent = '/';
      ammoReserveEl.textContent = String(w.reserve);
      ammoMagEl.classList.toggle('is-empty', w.mag === 0);
      ammoMagEl.classList.toggle('is-low', w.lowAmmo);
    }

    if (w.isReloading) {
      ammoAlertEl.textContent = 'ŞARJÖR YENİLENİYOR...';
      ammoAlertEl.classList.remove('is-hidden');
      ammoAlertEl.classList.add('is-reloading');
      reloadFillEl.style.width = `${Math.round(w.reloadProgress * 100)}%`;
    } else if (w.emptyWarning) {
      ammoAlertEl.textContent = w.isGrenade
        ? 'BOMBA TÜKENDİ'
        : w.reserve > 0
          ? 'ŞARJÖR BOŞ [R]'
          : 'MERMİ TÜKENDİ';
      ammoAlertEl.classList.remove('is-hidden', 'is-reloading');
      reloadFillEl.style.width = '0%';
    } else {
      ammoAlertEl.classList.add('is-hidden');
      ammoAlertEl.classList.remove('is-reloading');
      reloadFillEl.style.width = '0%';
    }

    slotPrimaryNameEl.textContent = w.primaryName;
    slotSecondaryNameEl.textContent = w.secondaryName;
    slotGrenadeNameEl.textContent = `Bomba (x${w.grenades})`;

    slotPrimaryEl.classList.toggle('is-active', w.activeSlot === 'primary');
    slotSecondaryEl.classList.toggle('is-active', w.activeSlot === 'secondary');
    slotMeleeEl.classList.toggle('is-active', w.activeSlot === 'melee');
    slotGrenadeEl.classList.toggle('is-active', w.activeSlot === 'grenade');

    // Dinamik nişangâh ve KNT-76 dürbün katmanı
    scopeEl.classList.toggle('is-active', Boolean(w.isScoped && gameState.isLocked));

    const hideCrosshair = w.adsBlend > 0.35 || w.isScoped;
    crosshairEl.classList.toggle('is-hidden-ads', hideCrosshair);
    crosshairEl.classList.toggle('is-airborne', !p.isGrounded);
    crosshairEl.classList.toggle('is-crouching', p.isGrounded && p.isCrouching);
    crosshairEl.classList.toggle(
      'is-sprinting',
      p.isGrounded && !p.isCrouching && p.isSprinting
    );

    const spreadGap = Math.min(26, Math.max(3, Math.round(w.spread * 360)));
    crosshairEl.style.setProperty('--gap', `${spreadGap}px`);
  }

  function dispose() {
    overlayEl.removeEventListener('click', handleBackdropClick);
    startBtn.removeEventListener('click', requestStart);
    restartBtn?.removeEventListener('click', handleRestart);
    openSoundBtn?.removeEventListener('click', handleOpenSound);
    returnMenuBtn.removeEventListener('click', handleReturnMenu);
    sensSlider?.removeEventListener('input', handleSensInput);
    pauseVolSlider?.removeEventListener('input', handlePauseVolInput);
    qualityGroupEl?.removeEventListener('click', handleQualityClick);
    goRestartBtn?.removeEventListener('click', handleRestart);
    goMenuBtn?.removeEventListener('click', handleReturnMenu);
  }

  return {
    setMenuMode,
    setLocked,
    showGameOver,
    hideGameOver,
    syncSettingsUI,
    update,
    dispose,
  };
}
