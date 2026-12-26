import {
  ABILITY_ICONS,
  COMPASS_LANDMARKS,
  ROLE_RANK_ICONS,
  WEAPON_SILHOUETTES,
} from './hudIcons.js';

/**
 * 2053 Askeri Vizör HUD: taktik pusula, hasar yönü göstergesi, telsiz altyazı bandı,
 * segmentli can/zırh, 4 slotlu silah/siluet paneli, KNT-76 dürbün ve F3 telemetri.
 */
export function createHud({
  gameState,
  onRequestLock,
  onReturnToMenu,
  onOpenSoundPanel,
  onRestart,
  onJumpToBossWave,
  onVolumeChange,
  onSensitivityChange,
  onGraphicsQualityChange,
  onRadioVoiceToggle,
}) {
  const hudEl = document.getElementById('hud');
  const chipFpsEl = document.getElementById('chip-fps');
  const devPanelEl = document.getElementById('hud-dev');
  const fpsEl = document.getElementById('stat-fps');
  const msEl = document.getElementById('stat-ms');
  const zombiesEl = document.getElementById('stat-zombies');
  const drawCallsEl = document.getElementById('stat-drawcalls');
  const trianglesEl = document.getElementById('stat-triangles');
  const stanceEl = document.getElementById('stat-stance');
  const coordsEl = document.getElementById('stat-coords');
  const flashlightEl = document.getElementById('stat-flashlight');
  const killsEl = document.getElementById('stat-kills');
  const headshotsEl = document.getElementById('stat-headshots');
  const vitalsKillsEl = document.getElementById('vitals-kills');
  const vitalsHeadshotsEl = document.getElementById('vitals-headshots');

  const compassStripEl = document.getElementById('compass-strip');
  const compassLandmarksEl = document.getElementById('compass-landmarks');
  const compassDegEl = document.getElementById('compass-deg');
  const damageIndicatorsEl = document.getElementById('damage-indicators');

  const radioBannerEl = document.getElementById('radio-banner');
  const radioSenderEl = document.getElementById('radio-sender');
  const radioTextEl = document.getElementById('radio-text');

  const waveNumberEl = document.getElementById('wave-number');
  const waveRemainingEl = document.getElementById('wave-remaining');
  const waveScoreEl = document.getElementById('wave-score');
  const waveBannerEl = document.getElementById('wave-banner');
  const waveBannerTitleEl = document.getElementById('wave-banner-title');
  const waveBannerSubEl = document.getElementById('wave-banner-sub');
  const bossBarEl = document.getElementById('boss-bar');
  const bossBarNameEl = document.getElementById('boss-bar-name');
  const bossBarHpEl = document.getElementById('boss-bar-hp');
  const bossBarFillEl = document.getElementById('boss-bar-fill');
  const bossSlamWarnEl = document.getElementById('boss-slam-warn');
  const doubleBuffPillEl = document.getElementById('double-buff-pill');
  const doubleBuffTimeEl = document.getElementById('double-buff-time');
  const killFeedEl = document.getElementById('kill-feed');
  const damageVignetteEl = document.getElementById('damage-vignette');
  const abilityVignetteEl = document.getElementById('ability-vignette');

  const abilityPanelEl = document.getElementById('hud-ability');
  const abilityIconEl = document.getElementById('ability-icon');
  const abilityNameEl = document.getElementById('ability-name');
  const abilityStatusEl = document.getElementById('ability-status');
  const abilityBarFillEl = document.getElementById('ability-bar-fill');

  const vitalsRankIconEl = document.getElementById('vitals-rank-icon');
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
  const weaponSilhouetteEl = document.getElementById('weapon-silhouette');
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
  const scopeTelemetryEl = document.getElementById('scope-telemetry');
  const scopeRangeValEl = document.getElementById('scope-range-val');
  const interactEl = document.getElementById('interact-prompt');
  const repairWidgetEl = document.getElementById('repair-widget');
  const repairRingFillEl = document.getElementById('repair-ring-fill');
  const repairPctEl = document.getElementById('repair-pct');
  const repairLabelEl = document.getElementById('repair-label');
  const repairBarFillEl = document.getElementById('repair-bar-fill');
  const repairSubEl = document.getElementById('repair-sub');
  const overlayEl = document.getElementById('pause-overlay');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const testBossBtn = document.getElementById('test-boss-btn');
  const openSoundBtn = document.getElementById('open-sound-btn');
  const returnMenuBtn = document.getElementById('return-menu-btn');
  const sensSlider = document.getElementById('pause-sens-slider');
  const sensLabel = document.getElementById('pause-sens-label');
  const pauseVolSlider = document.getElementById('pause-volume-slider');
  const pauseVolLabel = document.getElementById('pause-volume-label');
  const radioToggleBtn = document.getElementById('pause-radio-toggle');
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
  let lastWeaponIconId = '';
  let lastCharIconId = '';
  let lastAbilityIconId = '';

  // Pusula derece şeridi ve 4 Aksaray işaret düğümünü 1 kez oluştur (60 FPS DOM dostu)
  const COMPASS_TICKS = [];
  const CARDINALS = {
    0: { label: 'K', isNorth: true },
    45: { label: 'KD' },
    90: { label: 'D' },
    135: { label: 'GD' },
    180: { label: 'G' },
    225: { label: 'GB' },
    270: { label: 'B' },
    315: { label: 'KB' },
  };
  if (compassStripEl) {
    for (let deg = 0; deg < 360; deg += 15) {
      const span = document.createElement('span');
      const card = CARDINALS[deg];
      span.className = `compass-tick${card ? ' is-cardinal' : ''}${card?.isNorth ? ' is-north' : ''}`;
      span.textContent = card ? card.label : `${deg}`;
      compassStripEl.appendChild(span);
      COMPASS_TICKS.push({ deg, el: span });
    }
  }
  const LANDMARK_NODES = [];
  let supplyDropCompassEl = null;
  if (compassLandmarksEl) {
    for (const lm of COMPASS_LANDMARKS) {
      const el = document.createElement('span');
      el.className = 'compass-landmark';
      el.style.color = lm.color;
      el.style.borderBottom = `2px solid ${lm.color}`;
      el.textContent = lm.label;
      compassLandmarksEl.appendChild(el);
      LANDMARK_NODES.push({ ...lm, el });
    }
    supplyDropCompassEl = document.createElement('span');
    supplyDropCompassEl.className = 'compass-landmark compass-supply-drop';
    supplyDropCompassEl.style.opacity = '0';
    supplyDropCompassEl.textContent = '★ İKMAL';
    compassLandmarksEl.appendChild(supplyDropCompassEl);
  }

  // Yönlü hasar göstergesi havuzu (max 5 eşzamanlı yay)
  const DAMAGE_ARCS = [];
  if (damageIndicatorsEl) {
    for (let i = 0; i < 5; i += 1) {
      const arc = document.createElement('div');
      arc.className = 'damage-arc';
      arc.style.opacity = '0';
      damageIndicatorsEl.appendChild(arc);
      DAMAGE_ARCS.push(arc);
    }
  }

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

  function handleJumpToBossWave(e) {
    e.stopPropagation();
    onJumpToBossWave?.();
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

  function handleRadioToggle(e) {
    e.stopPropagation();
    const next = !Boolean(gameState.settings?.radioVoiceEnabled);
    onRadioVoiceToggle?.(next);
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
    if (radioToggleBtn) {
      const on = Boolean(gameState.settings?.radioVoiceEnabled ?? true);
      radioToggleBtn.textContent = on ? 'AÇIK' : 'KAPALI';
      radioToggleBtn.classList.toggle('is-active', on);
      radioToggleBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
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
  testBossBtn?.addEventListener('click', handleJumpToBossWave);
  openSoundBtn?.addEventListener('click', handleOpenSound);
  returnMenuBtn.addEventListener('click', handleReturnMenu);
  sensSlider?.addEventListener('input', handleSensInput);
  pauseVolSlider?.addEventListener('input', handlePauseVolInput);
  radioToggleBtn?.addEventListener('click', handleRadioToggle);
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
      const armoryOpen = Boolean(gameState.armory?.isOpen);
      const showPause = gameState.phase === 'playing' && !locked && !armoryOpen;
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
      const frameMs = (elapsedAccum / frameCounter) * 1000;
      gameState.perf.fps = fps;
      gameState.perf.frameMs = frameMs;
      if (chipFpsEl) chipFpsEl.textContent = String(fps);
      if (fpsEl) fpsEl.textContent = String(fps);
      if (msEl) msEl.textContent = `(${frameMs.toFixed(1)}ms)`;
      frameCounter = 0;
      elapsedAccum = 0;
    }

    const p = gameState.player;
    const wave = gameState.wave;

    // F3 Geliştirici Performans Paneli
    const showDev = Boolean(gameState.ui.showDevTelemetry);
    devPanelEl?.classList.toggle('is-hidden', !showDev);
    if (showDev) {
      if (zombiesEl) zombiesEl.textContent = String(gameState.world.activeZombies ?? 0);
      if (drawCallsEl) drawCallsEl.textContent = String(gameState.perf.drawCalls ?? 0);
      if (trianglesEl) {
        const tris = gameState.perf.triangles ?? 0;
        trianglesEl.textContent = tris >= 1000 ? `${(tris / 1000).toFixed(1)}k` : String(tris);
      }
      if (coordsEl) {
        coordsEl.textContent = `${p.position.x.toFixed(2)} / ${p.position.y.toFixed(2)} / ${p.position.z.toFixed(2)}`;
      }
    }

    // Üst Taktik Pusula Çubuğu (0° = Kuzey -Z, 90° = Doğu +X, 180° = Güney +Z, 270° = Batı -X)
    const headingDeg = (((-p.yaw * 180) / Math.PI) % 360 + 360) % 360;
    if (compassDegEl) {
      compassDegEl.textContent = `${String(Math.round(headingDeg) % 360).padStart(3, '0')}°`;
    }
    for (let i = 0; i < COMPASS_TICKS.length; i += 1) {
      const t = COMPASS_TICKS[i];
      const delta = ((t.deg - headingDeg + 540) % 360) - 180;
      if (Math.abs(delta) > 78) {
        t.el.style.opacity = '0';
      } else {
        t.el.style.opacity = '1';
        t.el.style.left = `${50 + (delta / 75) * 50}%`;
      }
    }
    for (let i = 0; i < LANDMARK_NODES.length; i += 1) {
      const lm = LANDMARK_NODES[i];
      const dx = lm.x - p.position.x;
      const dz = lm.z - p.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4) {
        lm.el.style.opacity = '0';
        continue;
      }
      const bearing = (((Math.atan2(dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
      const delta = ((bearing - headingDeg + 540) % 360) - 180;
      if (Math.abs(delta) > 74) {
        lm.el.style.opacity = '0';
      } else {
        lm.el.style.opacity = '0.95';
        lm.el.style.left = `${50 + (delta / 75) * 50}%`;
      }
    }

    // Altgeçit Riskli İkmal Sandığı canlı pusula "İKMAL" işareti
    const sDrop = gameState.world?.supplyDrop;
    if (supplyDropCompassEl) {
      if (sDrop?.active && gameState.phase === 'playing') {
        const dx = sDrop.x - p.position.x;
        const dz = sDrop.z - p.position.z;
        const bearing = (((Math.atan2(dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
        const delta = ((bearing - headingDeg + 540) % 360) - 180;
        const clampedDelta = Math.max(-72, Math.min(72, delta));
        supplyDropCompassEl.style.opacity = '1';
        supplyDropCompassEl.style.left = `${50 + (clampedDelta / 75) * 50}%`;
        supplyDropCompassEl.textContent = `★ İKMAL ${Math.ceil(sDrop.timer)}s`;
      } else {
        supplyDropCompassEl.style.opacity = '0';
      }
    }

    // Hasar Yön Göstergesi (ekran ortasında saldırı yönüne dönen kırmızı yaylar)
    const indicators = gameState.ui.damageIndicators || [];
    for (let i = 0; i < DAMAGE_ARCS.length; i += 1) {
      const arcEl = DAMAGE_ARCS[i];
      const item = indicators[i];
      if (!item || !gameState.isLocked) {
        arcEl.style.opacity = '0';
      } else {
        const relDeg = ((item.bearingDeg - headingDeg + 540) % 360) - 180;
        const alpha = Math.max(0, Math.min(1, item.timer / Math.max(0.1, item.maxTimer)));
        arcEl.style.opacity = alpha.toFixed(3);
        arcEl.style.transform = `rotate(${relDeg.toFixed(1)}deg)`;
      }
    }

    // Askeri Telsiz Altyazı Bandı
    const rb = gameState.ui.radioBanner;
    const showRadio = Boolean(rb && rb.timer > 0 && gameState.phase === 'playing');
    if (radioBannerEl) {
      radioBannerEl.classList.toggle('is-hidden', !showRadio);
      radioBannerEl.classList.toggle('tone-danger', rb?.tone === 'danger');
      radioBannerEl.classList.toggle('tone-alert', rb?.tone === 'alert');
      radioBannerEl.classList.toggle('tone-warn', rb?.tone === 'warn');
      if (showRadio) {
        if (radioSenderEl) radioSenderEl.textContent = `[${rb.sender}]`;
        if (radioTextEl) radioTextEl.textContent = `"${rb.text}"`;
      }
    }

    if (vitalsRankIconEl && lastCharIconId !== p.characterId) {
      lastCharIconId = p.characterId;
      vitalsRankIconEl.innerHTML = ROLE_RANK_ICONS[p.characterId] || ROLE_RANK_ICONS.demir;
    }
    vitalsCharNameEl.textContent = p.characterName.toUpperCase();
    vitalsCharRoleEl.textContent = p.characterRole.toUpperCase();
    healthEl.textContent = String(Math.max(0, Math.round(p.health)));
    armorEl.textContent = String(Math.max(0, Math.round(p.armor)));
    barHealthEl.style.width = `${Math.max(0, Math.min(100, p.health))}%`;
    const maxAp = Math.max(1, p.maxArmor || 50);
    barArmorEl.style.width = `${Math.max(0, Math.min(100, (p.armor / maxAp) * 100))}%`;

    const killsStr = String(gameState.stats.kills ?? 0);
    const hsStr = String(gameState.stats.headshots ?? 0);
    if (killsEl) killsEl.textContent = killsStr;
    if (headshotsEl) headshotsEl.textContent = hsStr;
    if (vitalsKillsEl) vitalsKillsEl.textContent = killsStr;
    if (vitalsHeadshotsEl) vitalsHeadshotsEl.textContent = hsStr;

    waveNumberEl.textContent = String(wave.number ?? 1);
    waveRemainingEl.textContent = String(wave.remaining ?? 0);
    waveScoreEl.textContent = String(gameState.stats.score ?? 0);

    // Bölge Lideri Boss Can Barı
    const boss = gameState.world?.boss;
    const showBossBar = Boolean(boss?.active && gameState.phase === 'playing');
    hudEl.classList.toggle('is-boss-active', showBossBar);
    if (bossBarEl) {
      bossBarEl.classList.toggle('is-hidden', !showBossBar);
      if (showBossBar) {
        if (bossBarNameEl) bossBarNameEl.textContent = boss.name || 'AKSARAY GOLYATI';
        if (bossBarHpEl) bossBarHpEl.textContent = `${boss.hp} / ${boss.maxHp}`;
        const pct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
        if (bossBarFillEl) bossBarFillEl.style.width = `${pct.toFixed(2)}%`;
        if (bossSlamWarnEl) {
          bossSlamWarnEl.classList.toggle('is-hidden', !boss.slamTelegraph);
        }
      }
    }

    // 15 sn Çifte Hasar / 2x Puan Desteği Göstergesi
    const doubleBuff = p.doubleBuffTimer ?? 0;
    if (doubleBuffPillEl) {
      const showDouble = doubleBuff > 0 && gameState.phase === 'playing';
      doubleBuffPillEl.classList.toggle('is-hidden', !showDouble);
      if (showDouble && doubleBuffTimeEl) {
        doubleBuffTimeEl.textContent = `${doubleBuff.toFixed(1)}s`;
      }
    }

    const showBanner = Boolean(wave.bannerTimer > 0 && wave.bannerText && gameState.phase === 'playing');
    waveBannerEl.classList.toggle('is-hidden', !showBanner);
    if (showBanner) {
      waveBannerTitleEl.textContent = wave.bannerText;
      waveBannerSubEl.textContent = wave.bannerSub || '';
    }

    const lowHpBias = p.health < 30 ? (30 - p.health) / 65 : 0;
    const flashOpacity = Math.min(0.95, Math.max(lowHpBias, gameState.ui.damageFlash || 0));
    damageVignetteEl.style.opacity = flashOpacity.toFixed(3);

    // [Q] Yetenek ekran kenarı efekti (Demir adrenalin, Kartal termal, Kaya şok parlaması)
    if (abilityVignetteEl) {
      const shock = gameState.ui.shockFlash || 0;
      const ov = gameState.ui.abilityOverlay;
      abilityVignetteEl.classList.toggle('is-overdrive', ov === 'overdrive' && shock <= 0.02);
      abilityVignetteEl.classList.toggle('is-thermal', ov === 'thermal' && shock <= 0.02);
      abilityVignetteEl.classList.toggle('is-shock', shock > 0.02);
      if (shock > 0.02) {
        abilityVignetteEl.style.opacity = Math.min(1, shock).toFixed(3);
      } else if (ov === 'overdrive' || ov === 'thermal') {
        abilityVignetteEl.style.opacity = '1';
      } else {
        abilityVignetteEl.style.opacity = '0';
      }
    }

    // [Q] Sınıf Yeteneği HUD Paneli
    const ab = p.ability;
    if (abilityPanelEl && ab) {
      if (abilityIconEl && lastAbilityIconId !== ab.id) {
        lastAbilityIconId = ab.id;
        abilityIconEl.innerHTML = ABILITY_ICONS[ab.id] || ABILITY_ICONS.overdrive;
      }
      abilityPanelEl.style.setProperty('--ability-color', ab.colorHex || '#f5b841');
      abilityPanelEl.classList.toggle('is-ready', ab.state === 'ready');
      abilityPanelEl.classList.toggle('is-active', ab.state === 'active');
      abilityPanelEl.classList.toggle('is-cooldown', ab.state === 'cooldown');
      if (abilityNameEl) {
        abilityNameEl.textContent = (ab.name || '').toLocaleUpperCase('tr-TR');
      }
      const fillPct = Math.max(0, Math.min(100, Math.round((ab.readyRatio ?? 1) * 100)));
      if (abilityBarFillEl) abilityBarFillEl.style.width = `${fillPct}%`;
      if (abilityStatusEl) {
        if (ab.state === 'ready') {
          abilityStatusEl.textContent = 'HAZIR [Q]';
        } else if (ab.state === 'active') {
          abilityStatusEl.textContent = `AKTİF ${ab.activeTimer.toFixed(1)}s`;
        } else {
          abilityStatusEl.textContent = `${Math.ceil(ab.cooldownTimer)}s • %${fillPct}`;
        }
      }
    }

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

    const rep = gameState.ui?.repairState;
    if (repairWidgetEl) {
      if (rep && gameState.isLocked) {
        const clampedPct = Math.max(0, Math.min(100, rep.pct));
        const circumference = 113.1;
        repairWidgetEl.classList.remove('is-hidden');
        repairWidgetEl.classList.toggle('is-active', Boolean(rep.isHolding));
        if (repairRingFillEl) {
          repairRingFillEl.style.strokeDashoffset = (
            circumference * (1 - clampedPct / 100)
          ).toFixed(2);
        }
        if (repairPctEl) repairPctEl.textContent = `${clampedPct}%`;
        if (repairLabelEl) repairLabelEl.textContent = rep.label;
        if (repairBarFillEl) repairBarFillEl.style.width = `${clampedPct}%`;
        if (repairSubEl) {
          const rate = rep.ratePerSec || 35;
          repairSubEl.textContent = rep.isHolding
            ? rep.kind === 'hatch'
              ? `Takviye ediliyor... (+${rate} HP/sn)`
              : `Tamir ediliyor... (+${rate} HP/sn)`
            : `${rep.hp} / ${rep.maxHp} Dayanıklılık`;
        }
      } else {
        repairWidgetEl.classList.add('is-hidden');
        repairWidgetEl.classList.remove('is-active');
      }
    }

    if (flashlightEl) {
      flashlightEl.textContent = p.flashlightOn ? 'FENER [T]: AÇIK' : 'FENER [T]: KAPALI';
      flashlightEl.classList.toggle('is-on', p.flashlightOn);
      flashlightEl.classList.toggle('is-off', !p.flashlightOn);
    }

    // Silah ve 4'lü teçhizat paneli
    const w = p.weapon;
    charNameEl.textContent = p.characterName.toUpperCase();
    charRoleEl.textContent = p.characterRole.toUpperCase();
    weaponNameEl.textContent = w.name;
    weaponSubEl.textContent = w.subtitle;
    if (weaponSilhouetteEl && lastWeaponIconId !== w.activeId) {
      lastWeaponIconId = w.activeId;
      weaponSilhouetteEl.innerHTML =
        WEAPON_SILHOUETTES[w.activeId] || WEAPON_SILHOUETTES.mpt76;
    }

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
      const isQuarterLow = w.magSize > 0 && w.mag / w.magSize <= 0.25;
      ammoMagEl.classList.toggle('is-empty', w.mag === 0);
      ammoMagEl.classList.toggle('is-low', Boolean(w.lowAmmo || isQuarterLow));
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

    // Dinamik nişangâh ve KNT-76 / BORA-12 dürbün katmanı
    const scopedActive = Boolean(w.isScoped && gameState.isLocked);
    const isBoraScope = scopedActive && w.scopeType === 'bora12';
    scopeEl.classList.toggle('is-active', scopedActive);
    scopeEl.classList.toggle('is-bora12', isBoraScope);
    if (scopeTelemetryEl) {
      scopeTelemetryEl.classList.toggle('is-hidden', !isBoraScope);
    }
    if (isBoraScope && scopeRangeValEl) {
      scopeRangeValEl.textContent =
        w.scopeRangeMeters !== null && w.scopeRangeMeters !== undefined
          ? `MESAFE: ${w.scopeRangeMeters} m`
          : 'MESAFE: >250 m';
    }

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
    testBossBtn?.removeEventListener('click', handleJumpToBossWave);
    openSoundBtn?.removeEventListener('click', handleOpenSound);
    returnMenuBtn.removeEventListener('click', handleReturnMenu);
    sensSlider?.removeEventListener('input', handleSensInput);
    pauseVolSlider?.removeEventListener('input', handlePauseVolInput);
    radioToggleBtn?.removeEventListener('click', handleRadioToggle);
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
