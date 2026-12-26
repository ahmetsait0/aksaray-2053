import { playSynthesizedGunshot } from './gunSynth.js';
import {
  playReloadStageSynth,
  playGrenadePinSynth,
  playGrenadeBounceSynth,
  playExplosionSynth,
  playKnifeSwingSynth,
  playKnifeHitSynth,
  playHitmarkerSynth,
  playZombieHitSynth,
  playArmorHitSynth,
  playKillConfirmSynth,
  playZombieDeathSynth,
  playZombieAttackSynth,
  playEmptyClickSynth,
  playEquipSynth,
  playImpactSynth,
  playBarricadeHitSynth,
  playBarricadeBreakSynth,
  playHatchBangSynth,
  playRepairHammerSynth,
  playAbilityOverdriveSynth,
  playAbilityShockwaveSynth,
  playAbilityThermalSynth,
  playAbilityFlareSynth,
  playTurretDeploySynth,
  playTurretShotSynth,
  playTurretShutdownSynth,
  playArmoryPurchaseSynth,
  playBossSirenSynth,
  playBossFootstepSynth,
  playBossRoarSynth,
  playBossSlamSynth,
  playSupplyDropCueSynth,
} from './combatSynth.js';

export const SOUND_CATALOG = [
  { key: 'mpt76', label: 'MPT-76 Piyade Tüfeği', category: 'Silahlar' },
  { key: 'shotgun', label: 'UTAS-53 Pompalı', category: 'Silahlar' },
  { key: 'shotgun_pump', label: 'Pompalı Mekanizma', category: 'Silahlar' },
  { key: 'sniper', label: 'KNT-76 Keskin Nişancı', category: 'Silahlar' },
  { key: 'smg', label: 'SAR-109T SMG', category: 'Silahlar' },
  { key: 'lmg', label: 'PMT-76 Ağır Makineli', category: 'Silahlar' },
  { key: 'pistol', label: 'SAR-9 Tabanca', category: 'Silahlar' },
  { key: 'deagle', label: 'Desert Eagle .50', category: 'Silahlar' },
  { key: 'reload', label: 'Şarjör Değiştirme', category: 'Mekanik' },
  { key: 'empty_click', label: 'Boş Tetik Tıkı', category: 'Mekanik' },
  { key: 'shell_drop', label: 'Boş Kovan Düşüşü', category: 'Mekanik' },
  { key: 'knife_swing', label: 'Komando Bıçağı Savurma', category: 'Ekipman' },
  { key: 'knife_hit', label: 'Bıçak Darbe Vuruşu', category: 'Ekipman' },
  { key: 'grenade_pin', label: 'El Bombası Pimi', category: 'Ekipman' },
  { key: 'grenade_bounce', label: 'Bomba Sekme Sesi', category: 'Ekipman' },
  { key: 'explosion', label: 'El Bombası Patlaması', category: 'Ekipman' },
  { key: 'hit_body', label: 'Gövde Vuruşu', category: 'Vuruş & Zombi' },
  { key: 'hit_headshot', label: 'Kafa Vuruşu (Headshot)', category: 'Vuruş & Zombi' },
  { key: 'hit_armor', label: 'Zırh Sekmesi', category: 'Vuruş & Zombi' },
  { key: 'zombie_groan', label: 'Zombi Hırıltısı', category: 'Vuruş & Zombi' },
  { key: 'zombie_death', label: 'Zombi Ölüm Sesi', category: 'Vuruş & Zombi' },
];

const WEAPON_MAX_DURATION = {
  mpt76: 0.42,
  smg: 0.3,
  lmg: 0.45,
  pistol: 0.35,
  shotgun: 0.78,
  sniper: 0.9,
  deagle: 0.68,
};

const STORAGE_CANDIDATES_KEY = 'aksaray2053_weapon_audio_v1';

const PROFILE_TO_KEY = {
  rifle: 'mpt76',
  shotgun: 'shotgun',
  sniper: 'sniper',
  smg: 'smg',
  lmg: 'lmg',
  pistol: 'pistol',
  deagle: 'deagle',
};

function createWarmSaturationCurve(drive = 1.45) {
  const n = 1024;
  const curve = new Float32Array(n);
  const norm = Math.tanh(drive);
  for (let i = 0; i < n; i += 1) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * drive) / norm;
  }
  return curve;
}

function createNoiseBuffers(ctx) {
  const sr = ctx.sampleRate;
  const longLen = Math.floor(sr * 1.5);

  const whiteNoise = ctx.createBuffer(1, longLen, sr);
  const wData = whiteNoise.getChannelData(0);
  for (let i = 0; i < longLen; i += 1) wData[i] = Math.random() * 2 - 1;

  const pinkNoise = ctx.createBuffer(1, longLen, sr);
  const pData = pinkNoise.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < longLen; i += 1) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    pData[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.1848) * 0.22));
  }

  const crackLen = Math.floor(sr * 0.2);
  const crackNoise = ctx.createBuffer(1, crackLen, sr);
  const cData = crackNoise.getChannelData(0);
  for (let i = 0; i < crackLen; i += 1) {
    cData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.025));
  }

  return { whiteNoise, pinkNoise, crackNoise };
}

function createImpulseResponse(ctx, { duration, decayRate, reflections, lowpassWarmth }) {
  const sr = ctx.sampleRate;
  const length = Math.floor(sr * duration);
  const buffer = ctx.createBuffer(2, length, sr);

  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i += 1) {
      const t = i / sr;
      const noise = (Math.random() * 2 - 1) * Math.exp(-t * decayRate);
      lp = lp * lowpassWarmth + noise * (1 - lowpassWarmth);
      data[i] = lp * 0.45;
    }
    for (const [delaySec, amp] of reflections) {
      const idx = Math.floor((delaySec + ch * 0.0028) * sr);
      if (idx < length) {
        data[idx] += amp;
        if (idx + 1 < length) data[idx + 1] -= amp * 0.45;
      }
    }
  }
  return buffer;
}

/**
 * Baştaki sessizliği (genlik >= 0.015) otomatik kırpar ve ses seviyesini normalize eder.
 */
function trimAndNormalize(audioCtx, rawBuffer, threshold = 0.015) {
  const channels = rawBuffer.numberOfChannels;
  const len = rawBuffer.length;
  const sr = rawBuffer.sampleRate;

  let firstActive = len;
  for (let ch = 0; ch < channels; ch += 1) {
    const data = rawBuffer.getChannelData(ch);
    for (let i = 0; i < len; i += 1) {
      if (Math.abs(data[i]) >= threshold) {
        if (i < firstActive) firstActive = i;
        break;
      }
    }
  }

  if (firstActive >= len) firstActive = 0;
  const startSample = Math.max(0, firstActive - Math.floor(sr * 0.001));
  const outLen = Math.max(1, len - startSample);

  let peak = 0;
  for (let ch = 0; ch < channels; ch += 1) {
    const data = rawBuffer.getChannelData(ch);
    for (let i = startSample; i < len; i += 1) {
      const a = Math.abs(data[i]);
      if (a > peak) peak = a;
    }
  }

  const normGain = peak > 0.001 ? Math.min(3.0, 0.78 / peak) : 1.0;
  const outBuffer = audioCtx.createBuffer(channels, outLen, sr);
  const fadeSamples = startSample > 0 ? Math.min(outLen, Math.floor(sr * 0.0015)) : 0;

  for (let ch = 0; ch < channels; ch += 1) {
    const src = rawBuffer.getChannelData(ch);
    const dst = outBuffer.getChannelData(ch);
    for (let i = 0; i < outLen; i += 1) {
      let sample = src[startSample + i] * normGain;
      if (i < fadeSamples) {
        sample *= i / fadeSamples;
      }
      dst[i] = Math.max(-1, Math.min(1, sample));
    }
  }

  return {
    buffer: outBuffer,
    trimmedMs: Math.round((startSample / sr) * 1000),
  };
}

/**
 * Gerçek kayıtlı sesler (.wav / .ogg / .mp3) için FPS Ses Motoru:
 * Otomatik ön yükleme, başlangıç sessizliği kırpma, çoklu kanal (polyphony),
 * kompresör ve altgeçit tünel yankısı. Eksik dosya varsa geçici senteze düşer.
 */
export function createSoundManager() {
  let ctx = null;
  let bus = null;
  let masterGain = null;
  let openWetGain = null;
  let tunnelWetGain = null;
  let masterVolume = 0.38;
  let inTunnelState = false;
  let preloadStarted = false;
  const loadedSamples = new Map();
  const candidateBuffers = new Map(); // key -> Map(index -> { buffer, ext, trimmedMs })
  let candidateManifest = {};
  const selectedCandidates = new Map();

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_CANDIDATES_KEY) || '{}');
    for (const [k, v] of Object.entries(saved)) {
      const idx = Number(v);
      if (idx >= 1 && idx <= 3) selectedCandidates.set(k, idx);
    }
  } catch {
    // localStorage erişilemiyorsa varsayılan 1. aday kullanılır
  }

  function buildSignalChain() {
    const dryBus = ctx.createGain();
    dryBus.gain.value = 1.0;

    const wetSend = ctx.createGain();
    wetSend.gain.value = 1.0;

    const openConvolver = ctx.createConvolver();
    openConvolver.buffer = createImpulseResponse(ctx, {
      duration: 0.75,
      decayRate: 6.5,
      lowpassWarmth: 0.35,
      reflections: [
        [0.024, 0.3],
        [0.055, 0.2],
        [0.095, 0.14],
      ],
    });
    openWetGain = ctx.createGain();
    openWetGain.gain.value = 0.16;

    const tunnelConvolver = ctx.createConvolver();
    tunnelConvolver.buffer = createImpulseResponse(ctx, {
      duration: 2.1,
      decayRate: 2.3,
      lowpassWarmth: 0.62,
      reflections: [
        [0.014, 0.48],
        [0.028, 0.4],
        [0.046, 0.32],
        [0.072, 0.25],
        [0.115, 0.18],
      ],
    });
    tunnelWetGain = ctx.createGain();
    tunnelWetGain.gain.value = 0.0;

    const warmShaper = ctx.createWaveShaper();
    warmShaper.curve = createWarmSaturationCurve(1.45);
    warmShaper.oversample = '2x';

    const masterCompressor = ctx.createDynamicsCompressor();
    masterCompressor.threshold.value = -12;
    masterCompressor.knee.value = 12;
    masterCompressor.ratio.value = 5.0;
    masterCompressor.attack.value = 0.002;
    masterCompressor.release.value = 0.14;

    masterGain = ctx.createGain();
    masterGain.gain.value = masterVolume;

    dryBus.connect(warmShaper);
    wetSend.connect(openConvolver);
    wetSend.connect(tunnelConvolver);
    openConvolver.connect(openWetGain);
    tunnelConvolver.connect(tunnelWetGain);
    openWetGain.connect(warmShaper);
    tunnelWetGain.connect(warmShaper);

    warmShaper.connect(masterCompressor);
    masterCompressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    const { whiteNoise, pinkNoise, crackNoise } = createNoiseBuffers(ctx);

    function noiseBurst(startTime, opts) {
      const {
        buffer = whiteNoise,
        duration = 0.1,
        filterType = 'bandpass',
        freqStart = 1200,
        freqEnd = 400,
        q = 1.0,
        attack = 0.003,
        gainPeak = 0.25,
        wetAmount = 0.3,
      } = opts;
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(Math.max(25, freqStart), startTime);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(25, freqEnd),
        startTime + Math.max(0.008, duration)
      );

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, gainPeak), startTime + attack);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        startTime + Math.max(attack + 0.005, duration)
      );

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dryBus);
      if (wetAmount > 0.01) {
        const wet = ctx.createGain();
        wet.gain.value = wetAmount;
        gain.connect(wet);
        wet.connect(wetSend);
      }
      src.start(startTime);
      src.stop(startTime + duration + 0.03);
    }

    function tone(startTime, opts) {
      const {
        type = 'triangle',
        freqStart = 180,
        freqEnd = 45,
        duration = 0.1,
        attack = 0.002,
        gainPeak = 0.25,
        wetAmount = 0.12,
      } = opts;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqEnd),
        startTime + Math.max(0.006, duration)
      );

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, gainPeak), startTime + attack);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        startTime + Math.max(attack + 0.005, duration)
      );

      osc.connect(gain);
      gain.connect(dryBus);
      if (wetAmount > 0.01) {
        const wet = ctx.createGain();
        wet.gain.value = wetAmount;
        gain.connect(wet);
        wet.connect(wetSend);
      }
      osc.start(startTime);
      osc.stop(startTime + duration + 0.03);
    }

    function getActiveSample(key) {
      if (key in WEAPON_MAX_DURATION) {
        const chosenIdx = selectedCandidates.get(key) || 1;
        const cMap = candidateBuffers.get(key);
        const cand = cMap?.get(chosenIdx);
        if (cand) return cand;
      }
      return loadedSamples.get(key) || null;
    }

    function playSample(
      key,
      {
        gain = 0.9,
        delaySec = 0,
        rateMin = 0.94,
        rateMax = 1.06,
        gainJitter = 0.08,
        wetAmount = 0.38,
        maxDuration = null,
      } = {}
    ) {
      const entry = getActiveSample(key);
      if (!entry) return false;

      const startAt = ctx.currentTime + Math.max(0, delaySec);
      const src = ctx.createBufferSource();
      src.buffer = entry.buffer;
      const rate = rateMin + Math.random() * (rateMax - rateMin);
      src.playbackRate.setValueAtTime(rate, startAt);

      const g = ctx.createGain();
      const jitter = 1 + (Math.random() * 2 - 1) * gainJitter;
      const targetGain = Math.max(0.01, gain * jitter);
      g.gain.setValueAtTime(targetGain, startAt);

      const capDur = maxDuration ?? WEAPON_MAX_DURATION[key] ?? null;
      const naturalDur = entry.buffer.duration / Math.max(0.25, rate);
      let stopAt = null;
      if (capDur && naturalDur > 0.08) {
        const actualDur = Math.min(naturalDur, capDur);
        const fadeDur = Math.min(0.11, Math.max(0.045, actualDur * 0.3));
        const fadeStart = Math.max(startAt + 0.015, startAt + actualDur - fadeDur);
        g.gain.setValueAtTime(targetGain, fadeStart);
        g.gain.exponentialRampToValueAtTime(0.0001, startAt + actualDur);
        stopAt = startAt + actualDur + 0.015;
      }

      src.connect(g);
      g.connect(dryBus);

      let wetGainNode = null;
      if (wetAmount > 0.01) {
        wetGainNode = ctx.createGain();
        wetGainNode.gain.setValueAtTime(wetAmount, startAt);
        g.connect(wetGainNode);
        wetGainNode.connect(wetSend);
      }

      src.onended = () => {
        src.disconnect();
        g.disconnect();
        wetGainNode?.disconnect();
      };
      src.start(startAt);
      if (stopAt !== null) {
        src.stop(stopAt);
      }
      return true;
    }

    bus = {
      ctx,
      whiteNoise,
      pinkNoise,
      crackNoise,
      noiseBurst,
      tone,
      playSample,
    };
  }

  async function preloadAll() {
    if (preloadStarted || !ctx) return;
    preloadStarted = true;

    await Promise.all(
      SOUND_CATALOG.map(async ({ key }) => {
        for (const ext of ['.wav', '.ogg', '.mp3']) {
          try {
            const res = await fetch(`/audio/${key}${ext}`);
            const ct = res.headers.get('content-type') || '';
            if (!res.ok || ct.includes('text/html')) continue;
            const arr = await res.arrayBuffer();
            const rawBuffer = await ctx.decodeAudioData(arr);
            const { buffer, trimmedMs } = trimAndNormalize(ctx, rawBuffer, 0.02);
            loadedSamples.set(key, { buffer, ext, trimmedMs });
            break;
          } catch {
            // Dosya yoksa veya decode edilemezse diğer uzantı / sentez yedeği kullanılır
          }
        }
      })
    );

    try {
      const mRes = await fetch('/audio/candidates/manifest.json');
      const mCt = mRes.headers.get('content-type') || '';
      if (mRes.ok && !mCt.includes('text/html')) {
        candidateManifest = await mRes.json();
      }
    } catch {
      candidateManifest = {};
    }

    await Promise.all(
      Object.keys(WEAPON_MAX_DURATION).map(async (key) => {
        const cMap = new Map();
        candidateBuffers.set(key, cMap);
        await Promise.all(
          [1, 2, 3].map(async (idx) => {
            try {
              const res = await fetch(`/audio/candidates/${key}_${idx}.mp3`);
              const ct = res.headers.get('content-type') || '';
              if (!res.ok || ct.includes('text/html')) return;
              const arr = await res.arrayBuffer();
              const rawBuffer = await ctx.decodeAudioData(arr);
              const { buffer, trimmedMs } = trimAndNormalize(ctx, rawBuffer, 0.02);
              cMap.set(idx, { buffer, ext: '.mp3', trimmedMs });
            } catch {
              // Aday dosyası henüz indirilmemiş olabilir
            }
          })
        );
      })
    );
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx({ latencyHint: 'interactive' });
        buildSignalChain();
        preloadAll();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return bus;
  }

  // Açılışta tüm gerçek ses dosyalarını önceden indir ve decode et
  ensureContext();

  function unlock() {
    ensureContext();
  }

  function updateEnvironment(playerY = 0) {
    if (!ctx || !openWetGain || !tunnelWetGain) return;
    const nowInTunnel = playerY < -1.5;
    if (nowInTunnel === inTunnelState) return;
    inTunnelState = nowInTunnel;

    const t = ctx.currentTime;
    openWetGain.gain.setTargetAtTime(nowInTunnel ? 0.04 : 0.16, t, 0.12);
    tunnelWetGain.gain.setTargetAtTime(nowInTunnel ? 0.58 : 0.0, t, 0.12);
  }

  function playShot(profile) {
    const b = ensureContext();
    if (!b) return;

    const key = PROFILE_TO_KEY[profile] || 'mpt76';
    const wet = profile === 'sniper' || profile === 'deagle' ? 0.65 : 0.42;

    if (b.playSample(key, { gain: 0.92, wetAmount: wet })) {
      if (profile === 'shotgun') {
        if (!b.playSample('shotgun_pump', { gain: 0.72, delaySec: 0.22, wetAmount: 0.28 })) {
          playSynthesizedGunshot(b, 'shotgun_pump_only');
        }
      }
      b.playSample('shell_drop', {
        gain: 0.26,
        delaySec: 0.35,
        rateMin: 0.9,
        rateMax: 1.12,
        wetAmount: 0.35,
      });
      return;
    }

    playSynthesizedGunshot(b, profile);
  }

  function playReloadStage(stage) {
    const b = ensureContext();
    if (!b) return;
    if (loadedSamples.has('reload')) {
      if (stage === 'out') {
        b.playSample('reload', { gain: 0.8, wetAmount: 0.22 });
      }
      return;
    }
    playReloadStageSynth(b, stage);
  }

  function playExplosion(distance = 5) {
    const b = ensureContext();
    if (!b) return;
    const atten = Math.max(0.24, 1 - distance / 58);
    if (b.playSample('explosion', { gain: 1.05 * atten, wetAmount: 0.78 })) return;
    playExplosionSynth(b, distance);
  }

  function playHitmarker(isHeadshot = false) {
    const b = ensureContext();
    if (!b) return;
    if (isHeadshot) {
      if (b.playSample('hit_headshot', { gain: 0.88, wetAmount: 0.08 })) return;
      playHitmarkerSynth(b, true);
      return;
    }
    if (!loadedSamples.has('hit_body')) {
      playHitmarkerSynth(b, false);
    }
  }

  function getSoundStatus() {
    return SOUND_CATALOG.map((item) => {
      const isWeapon = item.key in WEAPON_MAX_DURATION;
      const activeCandidate = isWeapon ? selectedCandidates.get(item.key) || 1 : null;
      const cMap = isWeapon ? candidateBuffers.get(item.key) : null;
      const activeSample = isWeapon ? cMap?.get(activeCandidate) || loadedSamples.get(item.key) : loadedSamples.get(item.key);
      const manifestList = isWeapon && Array.isArray(candidateManifest[item.key]) ? candidateManifest[item.key] : [];

      const candidates = isWeapon
        ? [1, 2, 3].map((idx) => {
            const meta = manifestList.find((m) => m.index === idx);
            const buf = cMap?.get(idx);
            return {
              index: idx,
              loaded: Boolean(buf),
              name: meta?.name || `${item.key}_${idx}.mp3`,
              duration: meta?.duration || (buf ? Number(buf.buffer.duration.toFixed(2)) : 0),
              trimmedMs: buf ? buf.trimmedMs : 0,
            };
          })
        : [];

      return {
        key: item.key,
        label: item.label,
        category: item.category,
        loaded: Boolean(activeSample),
        ext: activeSample ? activeSample.ext : null,
        trimmedMs: activeSample ? activeSample.trimmedMs : 0,
        isWeapon,
        activeCandidate,
        candidates,
      };
    });
  }

  function selectWeaponCandidate(key, candidateIndex) {
    if (!(key in WEAPON_MAX_DURATION)) return false;
    const idx = Math.max(1, Math.min(3, Number(candidateIndex) || 1));
    selectedCandidates.set(key, idx);
    try {
      const obj = Object.fromEntries(selectedCandidates.entries());
      localStorage.setItem(STORAGE_CANDIDATES_KEY, JSON.stringify(obj));
    } catch {
      // ignore storage errors
    }
    testSound(key);
    return true;
  }

  function testSound(key) {
    const b = ensureContext();
    if (!b) return;
    if (b.playSample(key, { gain: 0.9, wetAmount: 0.3 })) return;

    const synthActions = {
      mpt76: () => playSynthesizedGunshot(b, 'rifle'),
      shotgun: () => playSynthesizedGunshot(b, 'shotgun'),
      shotgun_pump: () => playSynthesizedGunshot(b, 'shotgun_pump_only'),
      sniper: () => playSynthesizedGunshot(b, 'sniper'),
      smg: () => playSynthesizedGunshot(b, 'smg'),
      lmg: () => playSynthesizedGunshot(b, 'lmg'),
      pistol: () => playSynthesizedGunshot(b, 'pistol'),
      deagle: () => playSynthesizedGunshot(b, 'deagle'),
      reload: () => playReloadStageSynth(b, 'rack'),
      empty_click: () => playEmptyClickSynth(b),
      shell_drop: () => playImpactSynth(b),
      knife_swing: () => playKnifeSwingSynth(b, false),
      knife_hit: () => playKnifeHitSynth(b),
      grenade_pin: () => playGrenadePinSynth(b),
      grenade_bounce: () => playGrenadeBounceSynth(b, 6),
      explosion: () => playExplosionSynth(b, 6),
      hit_body: () => playZombieHitSynth(b),
      hit_headshot: () => playHitmarkerSynth(b, true),
      hit_armor: () => playArmorHitSynth(b),
      zombie_groan: () => playZombieAttackSynth(b),
      zombie_death: () => playZombieDeathSynth(b, 'walker'),
    };
    synthActions[key]?.();
  }

  function setMasterVolume(vol) {
    masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(masterVolume, ctx.currentTime, 0.02);
    }
  }

  function getMasterVolume() {
    return masterVolume;
  }

  function dispose() {
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
      bus = null;
      masterGain = null;
      openWetGain = null;
      tunnelWetGain = null;
    }
  }

  return {
    unlock,
    updateEnvironment,
    setMasterVolume,
    getMasterVolume,
    playShot,
    playReloadStage,
    playEmptyClick: () => {
      const b = ensureContext();
      if (!b) return;
      if (!b.playSample('empty_click', { gain: 0.65, wetAmount: 0.08 })) {
        playEmptyClickSynth(b);
      }
    },
    playEquip: () => {
      const b = ensureContext();
      if (b) playEquipSynth(b);
    },
    playImpact: () => {
      const b = ensureContext();
      if (b) playImpactSynth(b);
    },
    playKnifeSwing: (isHeavy = false) => {
      const b = ensureContext();
      if (!b) return;
      const played = b.playSample('knife_swing', {
        gain: 0.78,
        rateMin: isHeavy ? 0.8 : 0.95,
        rateMax: isHeavy ? 0.9 : 1.08,
        wetAmount: 0.15,
      });
      if (!played) playKnifeSwingSynth(b, isHeavy);
    },
    playKnifeHit: () => {
      const b = ensureContext();
      if (!b) return;
      if (!b.playSample('knife_hit', { gain: 0.88, wetAmount: 0.16 })) {
        playKnifeHitSynth(b);
      }
    },
    playGrenadePin: () => {
      const b = ensureContext();
      if (!b) return;
      if (!b.playSample('grenade_pin', { gain: 0.72, wetAmount: 0.15 })) {
        playGrenadePinSynth(b);
      }
    },
    playGrenadeBounce: (speed) => {
      const b = ensureContext();
      if (!b) return;
      const vol = Math.min(0.85, Math.max(0.18, speed * 0.075));
      if (!b.playSample('grenade_bounce', { gain: vol, wetAmount: 0.36 })) {
        playGrenadeBounceSynth(b, speed);
      }
    },
    playExplosion,
    playHitmarker,
    playZombieHit: () => {
      const b = ensureContext();
      if (!b) return;
      if (!b.playSample('hit_body', { gain: 0.82, wetAmount: 0.12 })) {
        playZombieHitSynth(b);
      }
    },
    playZombieDeath: (typeId) => {
      const b = ensureContext();
      if (!b) return;
      if (!b.playSample('zombie_death', { gain: 0.84, wetAmount: 0.36 })) {
        playZombieDeathSynth(b, typeId);
      }
    },
    playZombieAttack: () => {
      const b = ensureContext();
      if (!b) return;
      if (!b.playSample('zombie_groan', { gain: 0.78, wetAmount: 0.3 })) {
        playZombieAttackSynth(b);
      }
    },
    playArmorHit: () => {
      const b = ensureContext();
      if (!b) return;
      if (!b.playSample('hit_armor', { gain: 0.82, wetAmount: 0.25 })) {
        playArmorHitSynth(b);
      }
    },
    playKillConfirm: (isHeadshot) => {
      const b = ensureContext();
      if (b) playKillConfirmSynth(b, isHeadshot);
    },
    playPlayerDamage: () => {
      const b = ensureContext();
      if (!b) return;
      const now = b.ctx.currentTime;
      b.tone(now, {
        type: 'sine',
        freqStart: 135,
        freqEnd: 42,
        duration: 0.16,
        gainPeak: 0.42,
        wetAmount: 0.08,
      });
      b.noiseBurst(now, {
        buffer: b.pinkNoise,
        duration: 0.13,
        filterType: 'lowpass',
        freqStart: 950,
        freqEnd: 240,
        gainPeak: 0.28,
        wetAmount: 0.1,
      });
    },
    playSupplyPickup: () => {
      const b = ensureContext();
      if (!b) return;
      const now = b.ctx.currentTime;
      b.tone(now, {
        type: 'triangle',
        freqStart: 420,
        freqEnd: 620,
        duration: 0.09,
        gainPeak: 0.18,
        wetAmount: 0.12,
      });
      b.tone(now + 0.075, {
        type: 'triangle',
        freqStart: 620,
        freqEnd: 880,
        duration: 0.12,
        gainPeak: 0.2,
        wetAmount: 0.14,
      });
    },
    playWaveCue: (isClear = false) => {
      const b = ensureContext();
      if (!b) return;
      const now = b.ctx.currentTime;
      if (isClear) {
        b.tone(now, {
          type: 'triangle',
          freqStart: 523.25,
          freqEnd: 523.25,
          duration: 0.14,
          gainPeak: 0.16,
          wetAmount: 0.2,
        });
        b.tone(now + 0.13, {
          type: 'triangle',
          freqStart: 659.25,
          freqEnd: 783.99,
          duration: 0.24,
          gainPeak: 0.18,
          wetAmount: 0.24,
        });
      } else {
        b.tone(now, {
          type: 'sawtooth',
          freqStart: 196,
          freqEnd: 261.6,
          duration: 0.22,
          gainPeak: 0.13,
          wetAmount: 0.24,
        });
      }
    },
    playBarricadeHit: () => {
      const b = ensureContext();
      if (b) playBarricadeHitSynth(b);
    },
    playBarricadeBreak: () => {
      const b = ensureContext();
      if (b) playBarricadeBreakSynth(b);
    },
    playHatchBang: () => {
      const b = ensureContext();
      if (b) playHatchBangSynth(b);
    },
    playRepairHammer: (isMetal = false) => {
      const b = ensureContext();
      if (b) playRepairHammerSynth(b, isMetal);
    },
    playAbilityOverdrive: () => {
      const b = ensureContext();
      if (b) playAbilityOverdriveSynth(b);
    },
    playAbilityShockwave: () => {
      const b = ensureContext();
      if (b) playAbilityShockwaveSynth(b);
    },
    playAbilityThermal: () => {
      const b = ensureContext();
      if (b) playAbilityThermalSynth(b);
    },
    playAbilityFlare: () => {
      const b = ensureContext();
      if (b) playAbilityFlareSynth(b);
    },
    playTurretDeploy: () => {
      const b = ensureContext();
      if (b) playTurretDeploySynth(b);
    },
    playTurretShot: () => {
      const b = ensureContext();
      if (b) playTurretShotSynth(b);
    },
    playTurretShutdown: () => {
      const b = ensureContext();
      if (b) playTurretShutdownSynth(b);
    },
    playArmoryPurchase: () => {
      const b = ensureContext();
      if (b) playArmoryPurchaseSynth(b);
    },
    playBossSiren: () => {
      const b = ensureContext();
      if (b) playBossSirenSynth(b);
    },
    playBossFootstep: (dist) => {
      const b = ensureContext();
      if (b) playBossFootstepSynth(b, dist);
    },
    playBossRoar: () => {
      const b = ensureContext();
      if (b) playBossRoarSynth(b);
    },
    playBossSlam: () => {
      const b = ensureContext();
      if (b) playBossSlamSynth(b);
    },
    playSupplyDropCue: () => {
      const b = ensureContext();
      if (b) playSupplyDropCueSynth(b);
    },
    getSoundStatus,
    selectWeaponCandidate,
    testSound,
    dispose,
  };
}
