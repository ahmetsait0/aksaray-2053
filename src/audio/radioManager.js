/**
 * Türkçe Askeri Telsiz Anons & Altyazı Motoru:
 * - Gerçekçi telsiz açılış/kapanış klik + kısa parazit ("Tssht...") efekti üretir.
 * - Önce `public/audio/voice/<eventKey>.mp3` kaydı var mı bakar; yoksa tarayıcı
 *   Türkçe seslendirmesi (`speechSynthesis`, `tr-TR`) ve ekran üstü Askeri Telsiz
 *   Altyazı Bandı (`gameState.ui.radioBanner`) ile çalışır.
 */

const STORAGE_RADIO_KEY = 'aksaray2053_radio_voice_v1';

export function loadSavedRadioVoice() {
  try {
    const raw = window.localStorage.getItem(STORAGE_RADIO_KEY);
    if (raw === '0' || raw === 'false') return false;
  } catch {}
  return true;
}

export function saveRadioVoice(enabled) {
  try {
    window.localStorage.setItem(STORAGE_RADIO_KEY, enabled ? '1' : '0');
  } catch {}
}

export function createRadioManager({ gameState }) {
  let ctx = null;
  let masterVolume = gameState.settings?.volume ?? 0.38;
  let voiceEnabled = loadSavedRadioVoice();
  gameState.settings.radioVoiceEnabled = voiceEnabled;

  const voiceFileStatus = new Map();
  const cooldowns = new Map();
  let activeAudioEl = null;
  let closingTimeout = null;
  let cachedTrVoice = null;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    return ctx;
  }

  function pickTurkishVoice() {
    if (cachedTrVoice) return cachedTrVoice;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices?.() || [];
    cachedTrVoice =
      voices.find((v) => v.lang?.toLowerCase() === 'tr-tr') ||
      voices.find((v) => v.lang?.toLowerCase().startsWith('tr')) ||
      null;
    return cachedTrVoice;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = () => {
      cachedTrVoice = null;
      pickTurkishVoice();
    };
  }

  /**
   * Askeri telsiz açılış / kapanış klik + hafif parazit ("Tssht...") sesi.
   */
  function playSquelch(isClose = false) {
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    const now = c.currentTime;
    const vol = Math.max(0.04, masterVolume * 0.34);

    // Kısa bandpass parazit darbesi
    const dur = isClose ? 0.085 : 0.11;
    const sampleLen = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, sampleLen, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleLen; i += 1) {
      const env = Math.sin((i / sampleLen) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = c.createBufferSource();
    noise.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isClose ? 1950 : 2350;
    bp.Q.value = 2.6;

    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(c.destination);
    noise.start(now);

    // Askeri roger bip tonu
    const osc = c.createOscillator();
    const oscGain = c.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(isClose ? 1180 : 1480, now);
    osc.frequency.setValueAtTime(isClose ? 880 : 1760, now + 0.028);

    const toneFilter = c.createBiquadFilter();
    toneFilter.type = 'bandpass';
    toneFilter.frequency.value = 1500;
    toneFilter.Q.value = 3;

    oscGain.gain.setValueAtTime(vol * 0.28, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    osc.connect(toneFilter);
    toneFilter.connect(oscGain);
    oscGain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.072);
  }

  function buildMessage(eventKey, overrides = {}) {
    const charName = gameState.player?.characterName || 'Uzm. Çvş. Demir';
    const presets = {
      wave_start: {
        sender: 'KARARGÂH',
        text: 'Dikkat! Yeni enfekte sürüsü kavşağa ilerliyor. Mevzi alın!',
        tone: 'alert',
        duration: 4.8,
        cooldown: 6,
      },
      wave_clear: {
        sender: charName,
        text: 'Bölge temiz! Cephane tazeleyin, barikatları kontrol edin.',
        tone: 'clear',
        duration: 4.6,
        cooldown: 6,
      },
      tunnel_breach: {
        sender: 'TELSİZ - UYARI',
        text: 'Bakım kapağı açık! Altgeçitten karakola sızma var!',
        tone: 'danger',
        duration: 4.6,
        cooldown: 18,
      },
      hatch_open: {
        sender: 'TELSİZ',
        text: 'Gizli altgeçit bakım kapağı açıldı. Şaftı kollayın!',
        tone: 'warn',
        duration: 3.8,
        cooldown: 12,
      },
      hatch_breach_attempt: {
        sender: 'UYARI',
        text: 'Altgeçit kapağı alttan zorlanıyor! Kapağı takviye edin!',
        tone: 'danger',
        duration: 4.8,
        cooldown: 11,
      },
      hatch_breached: {
        sender: 'UYARI',
        text: 'Altgeçit kapağı kırıldı! Enfekteler karakola sızıyor!',
        tone: 'danger',
        duration: 4.8,
        cooldown: 10,
      },
      armor_alert: {
        sender: 'GÖZCÜ',
        text: 'Zırhlı enfekteler tespit edildi! Ağır kalibre veya el bombası kullanın!',
        tone: 'danger',
        duration: 5.0,
        cooldown: 24,
      },
      low_ammo: {
        sender: charName,
        text: 'Son şarjör! İkmal sandığına dönüyorum.',
        tone: 'warn',
        duration: 3.6,
        cooldown: 20,
      },
      ability_demir: {
        sender: 'UZM. ÇVŞ. DEMİR',
        text: 'Taarruz modu aktif, ateş serbest!',
        tone: 'alert',
        duration: 3.8,
        cooldown: 4,
      },
      ability_kaya: {
        sender: 'UZM. ÇVŞ. KAYA',
        text: 'Şok darbesi patladı, hat açıldı!',
        tone: 'alert',
        duration: 3.6,
        cooldown: 4,
      },
      ability_kartal: {
        sender: 'UZM. ÇVŞ. KARTAL',
        text: 'Termal tarama devrede! Tüm hedefler işaretlendi.',
        tone: 'alert',
        duration: 3.8,
        cooldown: 4,
      },
      ability_sahin: {
        sender: 'UZM. ÇVŞ. ŞAHİN',
        text: 'İşaret fişeği atıldı! Sürüyü üzerine çekiyorum.',
        tone: 'warn',
        duration: 3.8,
        cooldown: 4,
      },
      ability_polat: {
        sender: 'UZM. ÇVŞ. POLAT',
        text: 'Otomatik nöbetçi taret kuruldu, bölge emniyette!',
        tone: 'clear',
        duration: 3.8,
        cooldown: 4,
      },
      boss_spawn: {
        sender: 'KARARGÂH - KRİTİK',
        text: 'DİKKAT! Dev mutasyonlu Bölge Lideri kavşağa girdi! Ağır silah ve el bombalarıyla kafasına nişan alın!',
        tone: 'danger',
        duration: 6.4,
        cooldown: 6,
        priority: 2,
      },
      boss_killed: {
        sender: 'KARARGÂH',
        text: 'Mükemmel iş tim! Aksaray Golyatı etkisiz hâle getirildi, sis dağılıyor! (+2500 Bonus Puan)',
        tone: 'clear',
        duration: 5.5,
        cooldown: 6,
        priority: 2,
      },
      supply_drop_spawn: {
        sender: 'KARARGÂH',
        text: 'Altgeçitte acil ikmal sandığı tespit edildi! 45 saniye içinde ulaşın!',
        tone: 'alert',
        duration: 5.2,
        cooldown: 6,
      },
      supply_drop_claimed: {
        sender: charName,
        text: 'Altgeçit ikmal sandığı ele geçirildi! 15 saniye çifte hasar ve çifte puan aktif!',
        tone: 'clear',
        duration: 4.5,
        cooldown: 4,
      },
      supply_drop_expired: {
        sender: 'KARARGÂH',
        text: 'Altgeçit ikmal penceresi kapandı.',
        tone: 'warn',
        duration: 3.8,
        cooldown: 4,
      },
    };

    const base = presets[eventKey] || {
      sender: 'TELSİZ',
      text: overrides.text || '',
      tone: 'normal',
      duration: 4.0,
      cooldown: 6,
    };

    return {
      sender: overrides.sender || base.sender,
      text: overrides.text || base.text,
      tone: overrides.tone || base.tone,
      duration: overrides.duration || base.duration,
      cooldown: overrides.cooldown ?? base.cooldown,
      priority: overrides.priority ?? base.priority ?? 1,
    };
  }

  async function hasVoiceMp3(eventKey) {
    if (voiceFileStatus.has(eventKey)) return voiceFileStatus.get(eventKey);
    const url = `/audio/voice/${eventKey}.mp3`;
    try {
      const head = await fetch(url, { method: 'HEAD' });
      const ct = (head.headers.get('content-type') || '').toLowerCase();
      const exists = Boolean(head.ok && !ct.includes('text/html'));
      voiceFileStatus.set(eventKey, exists);
      return exists;
    } catch {
      voiceFileStatus.set(eventKey, false);
      return false;
    }
  }

  function speakFallback(text) {
    if (!voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const trVoice = pickTurkishVoice();
      if (trVoice) utter.voice = trVoice;
      utter.lang = 'tr-TR';
      utter.rate = 1.08;
      utter.pitch = 0.94;
      utter.volume = Math.max(0.15, Math.min(1, masterVolume * 1.15));
      utter.onend = () => playSquelch(true);
      window.speechSynthesis.speak(utter);
    } catch {}
  }

  function trigger(eventKey, overrides = {}) {
    if (gameState.phase !== 'playing') return;
    const msg = buildMessage(eventKey, overrides);
    const activeBanner = gameState.ui.radioBanner;
    if (
      activeBanner &&
      activeBanner.timer > 0 &&
      (activeBanner.priority ?? 1) > msg.priority
    ) {
      return;
    }
    const nowSec = performance.now() / 1000;
    const nextAllowed = cooldowns.get(eventKey) || 0;
    if (nowSec < nextAllowed) return;
    cooldowns.set(eventKey, nowSec + msg.cooldown);

    gameState.ui.radioBanner = {
      sender: msg.sender,
      text: msg.text,
      tone: msg.tone,
      priority: msg.priority,
      timer: msg.duration,
      maxTimer: msg.duration,
    };

    if (closingTimeout) {
      clearTimeout(closingTimeout);
      closingTimeout = null;
    }

    playSquelch(false);

    if (!voiceEnabled) {
      closingTimeout = setTimeout(() => playSquelch(true), 220);
      return;
    }

    hasVoiceMp3(eventKey).then((exists) => {
      if (gameState.phase !== 'playing' || !voiceEnabled) return;
      if (exists) {
        if (activeAudioEl) {
          activeAudioEl.pause();
          activeAudioEl = null;
        }
        const el = new Audio(`/audio/voice/${eventKey}.mp3`);
        el.volume = Math.max(0.15, Math.min(1, masterVolume * 1.15));
        el.onended = () => playSquelch(true);
        activeAudioEl = el;
        el.play().catch(() => speakFallback(msg.text));
      } else {
        speakFallback(msg.text);
      }
    });
  }

  function update(dt) {
    const b = gameState.ui.radioBanner;
    if (!b) return;
    b.timer -= dt;
    if (b.timer <= 0) {
      gameState.ui.radioBanner = null;
    }
  }

  function setVoiceEnabled(enabled) {
    voiceEnabled = Boolean(enabled);
    gameState.settings.radioVoiceEnabled = voiceEnabled;
    saveRadioVoice(voiceEnabled);
    if (!voiceEnabled) {
      stopAudioOnly();
    }
    return voiceEnabled;
  }

  function setMasterVolume(vol) {
    masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (activeAudioEl) {
      activeAudioEl.volume = Math.max(0.15, Math.min(1, masterVolume * 1.15));
    }
  }

  function stopAudioOnly() {
    if (activeAudioEl) {
      activeAudioEl.pause();
      activeAudioEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    if (closingTimeout) {
      clearTimeout(closingTimeout);
      closingTimeout = null;
    }
  }

  function reset() {
    stopAudioOnly();
    cooldowns.clear();
    gameState.ui.radioBanner = null;
  }

  return {
    trigger,
    update,
    setVoiceEnabled,
    setMasterVolume,
    reset,
    stop: stopAudioOnly,
  };
}
