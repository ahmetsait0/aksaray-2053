/**
 * Dinamik 2053 Ortam Sesleri (Ambient Soundscape):
 * - Üst Kavşak (Y >= -1.5): Bozkır rüzgârı, uzaktan boğuk zombi ulumaları ve ateş varili çıtırtısı.
 * - Atatürk Bulvarı Altgeçidi (Y < -1.5): Kapalı beton tünel uğultusu, elektrik vızıltısı ve yankılı su damlası.
 * - `public/audio/ambient_wind.mp3` ve `public/audio/ambient_tunnel.mp3` varsa gerçek kayıtları kullanır;
 *   yoksa temiz filtreli prosedürel ortam sentezine düşer.
 */

const FIRE_BARREL_POSITIONS = [
  { x: -7.8, y: 0.22, z: 6.0 },
  { x: -8.2, y: 0, z: -21.5 },
  { x: 15.2, y: 0, z: 19.8 },
  { x: -14.5, y: -5.5, z: 6.9 },
];

function createNoiseBuffer(ctx, seconds = 3) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = Math.max(-1, Math.min(1, last * 2.8));
  }
  return buffer;
}

export function createAmbientManager() {
  let ctx = null;
  let masterGain = null;
  let surfaceGain = null;
  let tunnelGain = null;
  let fireGain = null;
  let windFilter = null;
  let started = false;
  let active = false;
  let masterVolume = 0.38;
  let tunnelBlend = 0;
  let howlTimer = 9 + Math.random() * 7;
  let dripTimer = 2.8 + Math.random() * 2.5;
  let lfoPhase = 0;

  let windFileSource = null;
  let tunnelFileSource = null;
  let windSynthNode = null;
  let tunnelSynthNode = null;
  let preloadStarted = false;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    surfaceGain = ctx.createGain();
    surfaceGain.gain.value = 0.34;
    surfaceGain.connect(masterGain);

    tunnelGain = ctx.createGain();
    tunnelGain.gain.value = 0;
    tunnelGain.connect(masterGain);

    fireGain = ctx.createGain();
    fireGain.gain.value = 0;
    fireGain.connect(masterGain);

    startProceduralLayers();
    tryLoadRealAmbientLoops();
    started = true;
    return ctx;
  }

  function startProceduralLayers() {
    if (!ctx) return;
    const noiseBuf = createNoiseBuffer(ctx, 4);

    // 1. Üst Kavşak: Bozkır rüzgârı (bandpass filtreli yumuşak uğultu)
    windSynthNode = ctx.createBufferSource();
    windSynthNode.buffer = noiseBuf;
    windSynthNode.loop = true;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.6;

    const windSynthGain = ctx.createGain();
    windSynthGain.gain.value = 0.24;
    windSynthNode.connect(windFilter);
    windFilter.connect(windSynthGain);
    windSynthGain.connect(surfaceGain);
    windSynthNode.start();

    // 2. Altgeçit: Kapalı beton tünel derin uğultusu + hafif 100Hz floresan vızıltısı
    tunnelSynthNode = ctx.createBufferSource();
    tunnelSynthNode.buffer = noiseBuf;
    tunnelSynthNode.loop = true;

    const tunnelFilter = ctx.createBiquadFilter();
    tunnelFilter.type = 'lowpass';
    tunnelFilter.frequency.value = 185;
    tunnelFilter.Q.value = 2.4;

    const tunnelNoiseGain = ctx.createGain();
    tunnelNoiseGain.gain.value = 0.42;
    tunnelSynthNode.connect(tunnelFilter);
    tunnelFilter.connect(tunnelNoiseGain);
    tunnelNoiseGain.connect(tunnelGain);
    tunnelSynthNode.start();

    const humOsc = ctx.createOscillator();
    humOsc.type = 'sawtooth';
    humOsc.frequency.value = 100;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'bandpass';
    humFilter.frequency.value = 200;
    humFilter.Q.value = 6;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.022;
    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(tunnelGain);
    humOsc.start();

    // 3. Yakınlık bazlı ateş varili çıtırtısı
    const fireSrc = ctx.createBufferSource();
    fireSrc.buffer = noiseBuf;
    fireSrc.loop = true;
    const fireHp = ctx.createBiquadFilter();
    fireHp.type = 'bandpass';
    fireHp.frequency.value = 1650;
    fireHp.Q.value = 0.9;
    fireSrc.connect(fireHp);
    fireHp.connect(fireGain);
    fireSrc.start();
  }

  async function tryLoadSingleLoop(url) {
    try {
      const head = await fetch(url, { method: 'HEAD' });
      const ct = (head.headers.get('content-type') || '').toLowerCase();
      if (!head.ok || ct.includes('text/html')) return null;
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      return await ctx.decodeAudioData(arr);
    } catch {
      return null;
    }
  }

  function tryLoadRealAmbientLoops() {
    if (preloadStarted || !ctx) return;
    preloadStarted = true;

    tryLoadSingleLoop('/audio/ambient_wind.mp3').then((buf) => {
      if (!buf || !ctx) return;
      if (windSynthNode) {
        try {
          windSynthNode.stop();
        } catch {}
        windSynthNode = null;
      }
      windFileSource = ctx.createBufferSource();
      windFileSource.buffer = buf;
      windFileSource.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0.34;
      windFileSource.connect(g);
      g.connect(surfaceGain);
      windFileSource.start();
    });

    tryLoadSingleLoop('/audio/ambient_tunnel.mp3').then((buf) => {
      if (!buf || !ctx) return;
      if (tunnelSynthNode) {
        try {
          tunnelSynthNode.stop();
        } catch {}
        tunnelSynthNode = null;
      }
      tunnelFileSource = ctx.createBufferSource();
      tunnelFileSource.buffer = buf;
      tunnelFileSource.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0.42;
      tunnelFileSource.connect(g);
      g.connect(tunnelGain);
      tunnelFileSource.start();
    });
  }

  function triggerDistantZombieHowl() {
    if (!ctx || !active) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const baseFreq = 115 + Math.random() * 48;
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, now + 0.65);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 2.1);
    osc2.frequency.setValueAtTime(baseFreq * 0.51, now);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 0.39, now + 2.1);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(190, now + 2.1);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(surfaceGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 2.25);
    osc2.stop(now + 2.25);
  }

  function triggerTunnelWaterDrip() {
    if (!ctx || !active) return;
    const now = ctx.currentTime;
    const f0 = 980 + Math.random() * 520;

    // İlk damla + yankılı tekrar
    for (let echo = 0; echo < 2; echo += 1) {
      const start = now + echo * 0.24;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0 * (echo === 0 ? 1 : 0.96), start);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.52, start + 0.055);

      const amp = echo === 0 ? 0.085 : 0.032;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(amp, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);

      osc.connect(gain);
      gain.connect(tunnelGain);
      osc.start(start);
      osc.stop(start + 0.16);
    }
  }

  function unlock() {
    const c = ensureContext();
    if (c && c.state === 'suspended') {
      c.resume().catch(() => {});
    }
  }

  function setMasterVolume(vol) {
    masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
  }

  function setActive(isActive) {
    active = Boolean(isActive);
  }

  function update(dt, playerPos) {
    if (!started || !ctx || !masterGain) return;
    if (ctx.state === 'suspended') return;

    const clampedDt = Math.min(dt, 0.1);
    const now = ctx.currentTime;

    const targetMaster = active ? masterVolume * 0.62 : 0;
    masterGain.gain.setTargetAtTime(targetMaster, now, 0.22);

    if (!active || !playerPos) return;

    const inTunnel = playerPos.y < -1.5 ? 1 : 0;
    tunnelBlend += (inTunnel - tunnelBlend) * (1 - Math.exp(-clampedDt * 2.1));

    surfaceGain.gain.setTargetAtTime((1 - tunnelBlend) * 0.42, now, 0.12);
    tunnelGain.gain.setTargetAtTime(tunnelBlend * 0.5, now, 0.12);

    // Rüzgârın doğal esinti dalgalanması
    lfoPhase += clampedDt * 0.42;
    if (windFilter) {
      windFilter.frequency.setTargetAtTime(280 + Math.sin(lfoPhase) * 115, now, 0.2);
    }

    // Ateş varili yakınlık çıtırtısı
    let minFireDistSq = Infinity;
    for (let i = 0; i < FIRE_BARREL_POSITIONS.length; i += 1) {
      const b = FIRE_BARREL_POSITIONS[i];
      const dx = playerPos.x - b.x;
      const dy = playerPos.y - b.y;
      const dz = playerPos.z - b.z;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < minFireDistSq) minFireDistSq = dSq;
    }
    const fireProx = Math.max(0, 1 - Math.sqrt(minFireDistSq) / 9.5);
    fireGain.gain.setTargetAtTime(fireProx * fireProx * 0.26, now, 0.12);

    // Üst kavşakta uzaktan boğuk zombi ulumaları
    if (tunnelBlend < 0.45) {
      howlTimer -= clampedDt;
      if (howlTimer <= 0) {
        triggerDistantZombieHowl();
        howlTimer = 12 + Math.random() * 14;
      }
    }

    // Altgeçitte yankılı su damlası
    if (tunnelBlend > 0.55) {
      dripTimer -= clampedDt;
      if (dripTimer <= 0) {
        triggerTunnelWaterDrip();
        dripTimer = 3.2 + Math.random() * 4.2;
      }
    }
  }

  function dispose() {
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return {
    unlock,
    setMasterVolume,
    setActive,
    update,
    dispose,
  };
}
