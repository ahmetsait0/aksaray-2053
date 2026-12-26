/**
 * 4 Katmanlı Gerçekçi Silah Sentezleyicisi:
 * 1) Namlu çatlaması (Crack 0..12ms)
 * 2) Sub-Bass göğüs darbesi (Thump)
 * 3) Mekanik sürgü / bolt şakırtısı (+25ms)
 * 4) Barut kuyruğu + yere düşen boş kovan şıngırtısı (+350ms)
 */

const vary = () => 0.94 + Math.random() * 0.12;

function playShellDrop(bus, t, isShotgunShell = false) {
  const dropT = t + 0.34 + Math.random() * 0.05;
  if (isShotgunShell) {
    // UTAS-53 plastik/pirinç fişek kovanı
    bus.tone(dropT, {
      type: 'triangle',
      freqStart: 540 * vary(),
      freqEnd: 290,
      duration: 0.032,
      gainPeak: 0.05,
      wetAmount: 0.25,
    });
    bus.tone(dropT + 0.075, {
      type: 'triangle',
      freqStart: 480 * vary(),
      freqEnd: 260,
      duration: 0.025,
      gainPeak: 0.03,
      wetAmount: 0.2,
    });
    return;
  }

  // Asfalta düşen pirinç kovan şıngırtısı
  const f1 = 3650 * vary();
  bus.tone(dropT, {
    type: 'sine',
    freqStart: f1,
    freqEnd: f1 * 0.88,
    duration: 0.038,
    gainPeak: 0.045,
    wetAmount: 0.35,
  });
  bus.tone(dropT + 0.075, {
    type: 'sine',
    freqStart: f1 * 1.07,
    freqEnd: f1 * 0.94,
    duration: 0.028,
    gainPeak: 0.028,
    wetAmount: 0.3,
  });
}

function playPumpCycle(bus, t) {
  // UTAS-53 220ms sonra net "çak-çak" pompalama mekanizması
  bus.noiseBurst(t + 0.22, {
    buffer: bus.whiteNoise,
    duration: 0.055,
    filterType: 'bandpass',
    freqStart: 1950 * vary(),
    freqEnd: 980,
    q: 2.8,
    gainPeak: 0.18,
    wetAmount: 0.28,
  });
  bus.tone(t + 0.22, {
    type: 'square',
    freqStart: 440,
    freqEnd: 220,
    duration: 0.03,
    gainPeak: 0.08,
    wetAmount: 0.15,
  });
  bus.noiseBurst(t + 0.34, {
    buffer: bus.whiteNoise,
    duration: 0.055,
    filterType: 'bandpass',
    freqStart: 2450 * vary(),
    freqEnd: 1280,
    q: 3.1,
    gainPeak: 0.2,
    wetAmount: 0.28,
  });
  bus.tone(t + 0.34, {
    type: 'square',
    freqStart: 560,
    freqEnd: 280,
    duration: 0.032,
    gainPeak: 0.09,
    wetAmount: 0.15,
  });
}

const GUN_PROFILES = {
  rifle: {
    // MPT-76: Keskin, disiplinli 7.62mm piyade tüfeği
    crack: { freqStart: 3200, freqEnd: 1400, q: 0.9, duration: 0.016, gain: 0.56 },
    thump: { type: 'triangle', freqStart: 175, freqEnd: 36, duration: 0.13, gain: 0.54 },
    bolt: { delay: 0.025, freqStart: 2500, freqEnd: 1150, q: 2.6, duration: 0.032, gain: 0.18 },
    tail: { freqStart: 2100, freqEnd: 320, q: 0.75, duration: 0.18, gain: 0.42, wet: 0.58 },
    shell: 'brass',
  },
  shotgun: {
    // UTAS-53: Göğüs titreten derin bas patlama + 220ms sonra "çak-çak"
    crack: { freqStart: 2600, freqEnd: 950, q: 0.7, duration: 0.022, gain: 0.65 },
    thump: { type: 'sine', freqStart: 138, freqEnd: 28, duration: 0.26, gain: 0.72 },
    bolt: { delay: 0.028, freqStart: 1650, freqEnd: 780, q: 2.1, duration: 0.04, gain: 0.2 },
    tail: { freqStart: 1850, freqEnd: 175, q: 0.65, duration: 0.32, gain: 0.58, wet: 0.68 },
    shell: 'shotgun',
    hasPump: true,
  },
  sniper: {
    // KNT-76: Çok yüksek şok dalgalı çatlama + uzun şehir/tünel yankısı
    crack: { freqStart: 4200, freqEnd: 1550, q: 0.85, duration: 0.02, gain: 0.72 },
    thump: { type: 'sawtooth', freqStart: 190, freqEnd: 32, duration: 0.24, gain: 0.62 },
    bolt: { delay: 0.03, freqStart: 2800, freqEnd: 1300, q: 2.8, duration: 0.038, gain: 0.2 },
    tail: { freqStart: 3200, freqEnd: 210, q: 0.6, duration: 0.38, gain: 0.56, wet: 0.85 },
    shell: 'brass',
  },
  smg: {
    // SAR-109T: Seri, sıkı, yüksek tempolu mekanik tıkırtı
    crack: { freqStart: 3500, freqEnd: 1650, q: 1.0, duration: 0.012, gain: 0.42 },
    thump: { type: 'triangle', freqStart: 215, freqEnd: 62, duration: 0.075, gain: 0.36 },
    bolt: { delay: 0.02, freqStart: 3100, freqEnd: 1600, q: 3.2, duration: 0.022, gain: 0.16 },
    tail: { freqStart: 2600, freqEnd: 640, q: 1.0, duration: 0.095, gain: 0.28, wet: 0.38 },
    shell: 'brass',
  },
  lmg: {
    // PMT-76: Ağır metalik şerit/sürgü şakırtılı dolgun bas tarama
    crack: { freqStart: 2900, freqEnd: 1150, q: 0.8, duration: 0.017, gain: 0.56 },
    thump: { type: 'sawtooth', freqStart: 156, freqEnd: 35, duration: 0.15, gain: 0.58 },
    bolt: { delay: 0.024, freqStart: 2250, freqEnd: 980, q: 2.9, duration: 0.036, gain: 0.24 },
    tail: { freqStart: 1950, freqEnd: 260, q: 0.72, duration: 0.2, gain: 0.45, wet: 0.62 },
    shell: 'brass',
    beltClack: true,
  },
  pistol: {
    // SAR-9: Hızlı, keskin 9mm tabanca sesi
    crack: { freqStart: 3600, freqEnd: 1500, q: 0.95, duration: 0.013, gain: 0.46 },
    thump: { type: 'triangle', freqStart: 220, freqEnd: 56, duration: 0.09, gain: 0.42 },
    bolt: { delay: 0.022, freqStart: 2900, freqEnd: 1450, q: 3.0, duration: 0.024, gain: 0.15 },
    tail: { freqStart: 2300, freqEnd: 460, q: 0.9, duration: 0.12, gain: 0.32, wet: 0.45 },
    shell: 'brass',
  },
  deagle: {
    // Desert Eagle .50: Aşırı ağır, yankılı "top gibi" .50 kalibre patlaması
    crack: { freqStart: 3100, freqEnd: 1100, q: 0.75, duration: 0.022, gain: 0.68 },
    thump: { type: 'sawtooth', freqStart: 148, freqEnd: 28, duration: 0.24, gain: 0.7 },
    bolt: { delay: 0.032, freqStart: 2350, freqEnd: 1050, q: 2.6, duration: 0.042, gain: 0.22 },
    tail: { freqStart: 2600, freqEnd: 200, q: 0.62, duration: 0.3, gain: 0.54, wet: 0.78 },
    shell: 'brass',
  },
  launcher: {
    // MGL-40: Derin pnömatik "THOOMP!" 40mm bomba atar tüp çıkışı
    crack: { freqStart: 1180, freqEnd: 360, q: 1.4, duration: 0.032, gain: 0.44 },
    thump: { type: 'sine', freqStart: 148, freqEnd: 46, duration: 0.22, gain: 0.78 },
    bolt: { delay: 0.045, freqStart: 1450, freqEnd: 620, q: 2.2, duration: 0.045, gain: 0.16 },
    tail: { freqStart: 920, freqEnd: 155, q: 0.85, duration: 0.24, gain: 0.42, wet: 0.58 },
    shell: 'none',
  },
  heavy_sniper: {
    // BORA-12: Gök gürültüsü gibi ağır keskin nişancı patlaması + uzun yankı
    crack: { freqStart: 4600, freqEnd: 1400, q: 0.75, duration: 0.026, gain: 0.8 },
    thump: { type: 'sawtooth', freqStart: 158, freqEnd: 24, duration: 0.32, gain: 0.78 },
    bolt: { delay: 0.034, freqStart: 2950, freqEnd: 1200, q: 2.8, duration: 0.044, gain: 0.24 },
    tail: { freqStart: 3500, freqEnd: 170, q: 0.55, duration: 0.48, gain: 0.66, wet: 0.92 },
    shell: 'brass',
  },
};

export function playSynthesizedGunshot(bus, profileName) {
  const t = bus.ctx.currentTime;

  if (profileName === 'shotgun_pump_only') {
    playPumpCycle(bus, t);
    return;
  }

  const p = GUN_PROFILES[profileName] || GUN_PROFILES.rifle;

  // Katman 1: Namlu çatlaması (ilk 12-20ms)
  bus.noiseBurst(t, {
    buffer: bus.crackNoise,
    duration: p.crack.duration * vary(),
    filterType: 'bandpass',
    freqStart: p.crack.freqStart * vary(),
    freqEnd: p.crack.freqEnd * vary(),
    q: p.crack.q,
    attack: 0.001,
    gainPeak: p.crack.gain,
    wetAmount: 0.25,
  });

  // Katman 2: Sub-Bass göğüs darbesi
  bus.tone(t, {
    type: p.thump.type,
    freqStart: p.thump.freqStart * vary(),
    freqEnd: p.thump.freqEnd * vary(),
    duration: p.thump.duration,
    attack: 0.0015,
    gainPeak: p.thump.gain,
    wetAmount: 0.14,
  });

  // Katman 3: Mekanik sürgü / bolt şakırtısı (+25ms)
  bus.noiseBurst(t + p.bolt.delay, {
    buffer: bus.whiteNoise,
    duration: p.bolt.duration,
    filterType: 'bandpass',
    freqStart: p.bolt.freqStart * vary(),
    freqEnd: p.bolt.freqEnd * vary(),
    q: p.bolt.q,
    attack: 0.001,
    gainPeak: p.bolt.gain,
    wetAmount: 0.15,
  });
  if (p.beltClack) {
    bus.tone(t + 0.015, {
      type: 'square',
      freqStart: 1320 * vary(),
      freqEnd: 740,
      duration: 0.022,
      gainPeak: 0.075,
      wetAmount: 0.1,
    });
  }

  // Katman 4: Barut kuyruğu + boş kovan şıngırtısı
  bus.noiseBurst(t + 0.006, {
    buffer: bus.pinkNoise,
    duration: p.tail.duration * vary(),
    filterType: 'bandpass',
    freqStart: p.tail.freqStart * vary(),
    freqEnd: p.tail.freqEnd * vary(),
    q: p.tail.q,
    attack: 0.004,
    gainPeak: p.tail.gain,
    wetAmount: p.tail.wet,
  });

  if (p.hasPump) {
    playPumpCycle(bus, t);
  }
  if (p.shell !== 'none') {
    playShellDrop(bus, t, p.shell === 'shotgun');
  }
}
