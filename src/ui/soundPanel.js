/**
 * [M] tuşu ve Duraklatma menüsünden açılan Ses Durumu & Tek Tıkla Test paneli.
 */
export function createSoundPanel({ soundManager, weaponAudio, gameState, onVolumeChange }) {
  const panelEl = document.getElementById('sound-panel');
  const summaryEl = document.getElementById('sound-summary');
  const listEl = document.getElementById('sound-status-list');
  const closeBtn = document.getElementById('sound-panel-close');
  const volumeSlider = document.getElementById('sound-volume-slider');
  const volumeLabel = document.getElementById('sound-volume-label');

  let openState = false;

  function render() {
    const items = soundManager.getSoundStatus();
    const realCount = items.filter((i) => i.loaded).length;
    summaryEl.textContent = `${realCount} / ${items.length} GERÇEK DOSYA YÜKLÜ`;
    summaryEl.classList.toggle('is-all-real', realCount === items.length);

    listEl.innerHTML = '';
    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'sound-row';

      const info = document.createElement('div');
      info.className = 'sound-info';

      const title = document.createElement('div');
      title.className = 'sound-name';
      title.textContent = item.label;

      const meta = document.createElement('div');
      meta.className = 'sound-meta';
      const badge = document.createElement('span');
      badge.className = `sound-badge ${item.loaded ? 'is-real' : 'is-synth'}`;
      badge.textContent = item.loaded
        ? `GERÇEK DOSYA (${item.ext})${item.trimmedMs > 0 ? ` • -${item.trimmedMs}ms` : ''}`
        : 'YEDEK SENTEZ';

      const fileKey = document.createElement('span');
      fileKey.className = 'sound-key';
      fileKey.textContent = item.key;

      meta.append(badge, fileKey);
      info.append(title, meta);

      if (item.isWeapon && item.candidates?.length > 0) {
        const candBar = document.createElement('div');
        candBar.className = 'sound-candidates';
        for (const cand of item.candidates) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `sound-cand-btn${item.activeCandidate === cand.index ? ' is-active' : ''}${!cand.loaded ? ' is-missing' : ''}`;
          btn.textContent = `Aday ${cand.index}`;
          btn.title = `${cand.name} (${cand.duration}s)`;
          btn.disabled = !cand.loaded;
          btn.addEventListener('click', () => {
            soundManager.selectWeaponCandidate(item.key, cand.index);
            render();
          });
          candBar.appendChild(btn);
        }
        info.appendChild(candBar);
      }

      const testBtn = document.createElement('button');
      testBtn.type = 'button';
      testBtn.className = 'sound-test-btn';
      testBtn.textContent = 'Dinle';
      testBtn.addEventListener('click', () => {
        soundManager.testSound(item.key);
      });

      row.append(info, testBtn);
      listEl.appendChild(row);
    }
  }

  function open() {
    if (gameState.phase !== 'playing') return;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    openState = true;
    syncVolumeUI();
    render();
    panelEl.classList.remove('is-hidden');
  }

  function close() {
    openState = false;
    panelEl.classList.add('is-hidden');
  }

  function toggle() {
    if (openState) {
      close();
    } else {
      open();
    }
  }

  function handleBackdropClick(e) {
    if (e.target === panelEl) {
      close();
    }
  }

  function handleVolumeInput() {
    const pct = Number(volumeSlider.value);
    const vol = Math.max(0, Math.min(1, pct / 100));
    volumeLabel.textContent = `${pct}%`;
    if (onVolumeChange) {
      onVolumeChange(vol);
    } else {
      soundManager.setMasterVolume(vol);
      weaponAudio?.setMasterVolume?.(vol);
    }
  }

  function syncVolumeUI() {
    if (!volumeSlider) return;
    const pct = Math.round((gameState.settings?.volume ?? soundManager.getMasterVolume?.() ?? 0.38) * 100);
    volumeSlider.value = String(pct);
    volumeLabel.textContent = `${pct}%`;
  }

  if (volumeSlider) {
    const initPct = Math.round((soundManager.getMasterVolume?.() ?? 0.38) * 100);
    volumeSlider.value = String(initPct);
    volumeLabel.textContent = `${initPct}%`;
    volumeSlider.addEventListener('input', handleVolumeInput);
  }

  closeBtn.addEventListener('click', close);
  panelEl.addEventListener('click', handleBackdropClick);

  function dispose() {
    volumeSlider?.removeEventListener('input', handleVolumeInput);
    closeBtn.removeEventListener('click', close);
    panelEl.removeEventListener('click', handleBackdropClick);
  }

  return {
    open,
    close,
    toggle,
    syncVolumeUI,
    isOpen: () => openState,
    dispose,
  };
}
