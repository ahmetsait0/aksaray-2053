/**
 * Şarjör, bomba, bıçak, duvar sekmesi ve CoD/Battlefield tarzı vuruş/headshot/kill sesleri.
 */

export function playReloadStageSynth(bus, stage) {
  const t = bus.ctx.currentTime;
  if (stage === 'out') {
    bus.tone(t, { type: 'square', freqStart: 620, freqEnd: 310, duration: 0.03, gainPeak: 0.09 });
    bus.noiseBurst(t + 0.015, {
      buffer: bus.whiteNoise,
      duration: 0.085,
      filterType: 'bandpass',
      freqStart: 1650,
      freqEnd: 780,
      q: 2.5,
      gainPeak: 0.18,
      wetAmount: 0.15,
    });
  } else if (stage === 'in') {
    bus.tone(t, { type: 'triangle', freqStart: 185, freqEnd: 75, duration: 0.06, gainPeak: 0.22 });
    bus.tone(t + 0.022, { type: 'square', freqStart: 920, freqEnd: 540, duration: 0.03, gainPeak: 0.11 });
    bus.noiseBurst(t + 0.01, {
      buffer: bus.whiteNoise,
      duration: 0.065,
      filterType: 'bandpass',
      freqStart: 2200,
      freqEnd: 1200,
      q: 3.0,
      gainPeak: 0.2,
      wetAmount: 0.15,
    });
  } else if (stage === 'rack') {
    // Kurma kolu "çak-çak"
    bus.noiseBurst(t, {
      buffer: bus.whiteNoise,
      duration: 0.055,
      filterType: 'bandpass',
      freqStart: 2600,
      freqEnd: 1500,
      q: 3.2,
      gainPeak: 0.18,
      wetAmount: 0.2,
    });
    bus.noiseBurst(t + 0.09, {
      buffer: bus.whiteNoise,
      duration: 0.055,
      filterType: 'bandpass',
      freqStart: 3100,
      freqEnd: 1750,
      q: 3.4,
      gainPeak: 0.2,
      wetAmount: 0.2,
    });
    bus.tone(t + 0.09, { type: 'square', freqStart: 680, freqEnd: 340, duration: 0.032, gainPeak: 0.1 });
  }
}

export function playGrenadePinSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, { type: 'sine', freqStart: 2600, freqEnd: 1750, duration: 0.055, gainPeak: 0.13, wetAmount: 0.2 });
  bus.noiseBurst(t + 0.025, {
    buffer: bus.whiteNoise,
    duration: 0.045,
    filterType: 'highpass',
    freqStart: 3200,
    freqEnd: 1900,
    gainPeak: 0.11,
    wetAmount: 0.15,
  });
}

export function playGrenadeBounceSynth(bus, speed) {
  const t = bus.ctx.currentTime;
  const vol = Math.min(0.24, Math.max(0.05, speed * 0.019));
  bus.tone(t, { type: 'triangle', freqStart: 720, freqEnd: 320, duration: 0.05, gainPeak: vol, wetAmount: 0.38 });
  bus.noiseBurst(t, {
    buffer: bus.whiteNoise,
    duration: 0.035,
    filterType: 'bandpass',
    freqStart: 1850,
    freqEnd: 950,
    q: 2.2,
    gainPeak: vol * 0.75,
    wetAmount: 0.35,
  });
}

export function playExplosionSynth(bus, distance = 5) {
  const t = bus.ctx.currentTime;
  const atten = Math.max(0.22, 1 - distance / 58);

  // Şok dalgası + sub-bass gümbürtü + kulak dolduran patlama + dökülen moloz
  bus.noiseBurst(t, {
    buffer: bus.crackNoise,
    duration: 0.035,
    filterType: 'bandpass',
    freqStart: 2400,
    freqEnd: 650,
    q: 0.7,
    attack: 0.001,
    gainPeak: 0.72 * atten,
    wetAmount: 0.4,
  });
  bus.tone(t, {
    type: 'sine',
    freqStart: 105,
    freqEnd: 22,
    duration: 0.78,
    attack: 0.002,
    gainPeak: 0.85 * atten,
    wetAmount: 0.35,
  });
  bus.noiseBurst(t, {
    buffer: bus.pinkNoise,
    duration: 0.72,
    filterType: 'lowpass',
    freqStart: 1950,
    freqEnd: 110,
    attack: 0.004,
    gainPeak: 0.72 * atten,
    wetAmount: 0.85,
  });

  // Patlama sonrası taş / moloz dökülmesi
  for (let i = 0; i < 4; i += 1) {
    const dt = 0.14 + i * 0.11 + Math.random() * 0.05;
    bus.noiseBurst(t + dt, {
      buffer: bus.whiteNoise,
      duration: 0.065,
      filterType: 'bandpass',
      freqStart: 1150 + Math.random() * 700,
      freqEnd: 420,
      q: 1.6,
      gainPeak: (0.14 - i * 0.025) * atten,
      wetAmount: 0.55,
    });
  }
}

export function playKnifeSwingSynth(bus, isHeavy = false) {
  const t = bus.ctx.currentTime;
  bus.noiseBurst(t, {
    buffer: bus.whiteNoise,
    duration: isHeavy ? 0.24 : 0.15,
    filterType: 'bandpass',
    freqStart: isHeavy ? 1750 : 2400,
    freqEnd: isHeavy ? 340 : 540,
    q: 2.0,
    gainPeak: isHeavy ? 0.26 : 0.19,
    wetAmount: 0.15,
  });
}

export function playKnifeHitSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, { type: 'triangle', freqStart: 220, freqEnd: 58, duration: 0.095, gainPeak: 0.28, wetAmount: 0.12 });
  bus.noiseBurst(t, {
    buffer: bus.whiteNoise,
    duration: 0.075,
    filterType: 'bandpass',
    freqStart: 2900,
    freqEnd: 1050,
    q: 1.8,
    gainPeak: 0.18,
    wetAmount: 0.15,
  });
}

export function playHitmarkerSynth(bus, isHeadshot = false) {
  const t = bus.ctx.currentTime;
  if (isHeadshot) {
    // Asla gözden kaçmayan keskin, çıtır "kırılma / dink" headshot sesi
    bus.noiseBurst(t, {
      buffer: bus.crackNoise,
      duration: 0.024,
      filterType: 'bandpass',
      freqStart: 3600,
      freqEnd: 1800,
      q: 2.2,
      attack: 0.001,
      gainPeak: 0.26,
      wetAmount: 0.05,
    });
    bus.tone(t, { type: 'sine', freqStart: 1920, freqEnd: 1260, duration: 0.065, gainPeak: 0.22, wetAmount: 0.05 });
    bus.tone(t + 0.025, { type: 'triangle', freqStart: 2750, freqEnd: 1850, duration: 0.07, gainPeak: 0.18, wetAmount: 0.05 });
  } else {
    bus.tone(t, { type: 'triangle', freqStart: 880, freqEnd: 520, duration: 0.036, gainPeak: 0.11, wetAmount: 0.02 });
  }
}

export function playZombieHitSynth(bus) {
  // Tatmin edici boğuk et darbesi ("thwack")
  const t = bus.ctx.currentTime;
  bus.tone(t, { type: 'sine', freqStart: 165, freqEnd: 48, duration: 0.085, gainPeak: 0.28, wetAmount: 0.08 });
  bus.noiseBurst(t, {
    buffer: bus.pinkNoise,
    duration: 0.065,
    filterType: 'lowpass',
    freqStart: 1100,
    freqEnd: 240,
    attack: 0.002,
    gainPeak: 0.24,
    wetAmount: 0.1,
  });
}

export function playArmorHitSynth(bus) {
  // Zırhlı zombide metalik sekme ("tınk / çın")
  const t = bus.ctx.currentTime;
  bus.tone(t, { type: 'triangle', freqStart: 2250, freqEnd: 1120, duration: 0.075, gainPeak: 0.2, wetAmount: 0.22 });
  bus.tone(t + 0.012, { type: 'sine', freqStart: 3150, freqEnd: 1950, duration: 0.06, gainPeak: 0.13, wetAmount: 0.22 });
}

export function playKillConfirmSynth(bus, isHeadshot = false) {
  // Hafif ama tatmin edici son darbe bas vurgusu
  const t = bus.ctx.currentTime;
  bus.tone(t, {
    type: 'sine',
    freqStart: isHeadshot ? 135 : 115,
    freqEnd: 38,
    duration: 0.11,
    gainPeak: 0.22,
    wetAmount: 0.12,
  });
  bus.tone(t + 0.01, {
    type: 'sine',
    freqStart: isHeadshot ? 840 : 580,
    freqEnd: isHeadshot ? 1380 : 920,
    duration: 0.08,
    gainPeak: 0.14,
    wetAmount: 0.08,
  });
}

export function playZombieDeathSynth(bus, typeId = 'walker') {
  const t = bus.ctx.currentTime;
  const baseFreq = typeId === 'armored' ? 88 : typeId === 'runner' ? 162 : 118;
  bus.tone(t, { type: 'sawtooth', freqStart: baseFreq, freqEnd: 36, duration: 0.36, gainPeak: 0.2, wetAmount: 0.35 });
  bus.noiseBurst(t + 0.03, {
    buffer: bus.pinkNoise,
    duration: 0.28,
    filterType: 'bandpass',
    freqStart: 680,
    freqEnd: 170,
    q: 1.5,
    gainPeak: 0.16,
    wetAmount: 0.38,
  });
}

export function playZombieAttackSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.noiseBurst(t, {
    buffer: bus.whiteNoise,
    duration: 0.15,
    filterType: 'bandpass',
    freqStart: 1200,
    freqEnd: 340,
    q: 1.5,
    gainPeak: 0.18,
    wetAmount: 0.25,
  });
}

export function playEmptyClickSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, { type: 'square', freqStart: 980, freqEnd: 460, duration: 0.026, gainPeak: 0.11, wetAmount: 0.05 });
}

export function playEquipSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.noiseBurst(t, {
    buffer: bus.whiteNoise,
    duration: 0.085,
    filterType: 'bandpass',
    freqStart: 980,
    freqEnd: 520,
    q: 1.7,
    gainPeak: 0.11,
    wetAmount: 0.1,
  });
}

export function playImpactSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.noiseBurst(t, {
    buffer: bus.whiteNoise,
    duration: 0.052,
    filterType: 'highpass',
    freqStart: 2500,
    freqEnd: 950,
    gainPeak: 0.085,
    wetAmount: 0.32,
  });
}

export function playBarricadeHitSynth(bus) {
  const t = bus.ctx.currentTime;
  // Ahşap tok darbe
  bus.tone(t, {
    type: 'triangle',
    freqStart: 155,
    freqEnd: 52,
    duration: 0.11,
    gainPeak: 0.36,
    wetAmount: 0.22,
  });
  // Ahşap çatlama / kıymık sesi
  bus.noiseBurst(t, {
    buffer: bus.crackNoise,
    duration: 0.09,
    filterType: 'bandpass',
    freqStart: 1350 + Math.random() * 350,
    freqEnd: 420,
    q: 2.1,
    attack: 0.002,
    gainPeak: 0.32,
    wetAmount: 0.25,
  });
}

export function playBarricadeBreakSynth(bus) {
  const t = bus.ctx.currentTime;
  // Şiddetli ahşap kırılma
  bus.tone(t, {
    type: 'sawtooth',
    freqStart: 140,
    freqEnd: 38,
    duration: 0.24,
    gainPeak: 0.38,
    wetAmount: 0.35,
  });
  bus.noiseBurst(t, {
    buffer: bus.crackNoise,
    duration: 0.19,
    filterType: 'bandpass',
    freqStart: 1800,
    freqEnd: 320,
    q: 1.4,
    attack: 0.001,
    gainPeak: 0.48,
    wetAmount: 0.35,
  });
  // İkinci kırık parça ve metal şıngırtı
  bus.noiseBurst(t + 0.08, {
    buffer: bus.whiteNoise,
    duration: 0.16,
    filterType: 'highpass',
    freqStart: 2200,
    freqEnd: 900,
    gainPeak: 0.22,
    wetAmount: 0.42,
  });
  bus.tone(t + 0.06, {
    type: 'square',
    freqStart: 780,
    freqEnd: 410,
    duration: 0.09,
    gainPeak: 0.11,
    wetAmount: 0.38,
  });
}

export function playHatchBangSynth(bus) {
  const t = bus.ctx.currentTime;
  // Alttan gelen tok, derin yankılı metal gümleme
  bus.tone(t, {
    type: 'sine',
    freqStart: 112,
    freqEnd: 34,
    duration: 0.32,
    attack: 0.002,
    gainPeak: 0.56,
    wetAmount: 0.55,
  });
  bus.tone(t, {
    type: 'triangle',
    freqStart: 260,
    freqEnd: 95,
    duration: 0.18,
    attack: 0.001,
    gainPeak: 0.28,
    wetAmount: 0.48,
  });
  bus.noiseBurst(t, {
    buffer: bus.pinkNoise,
    duration: 0.14,
    filterType: 'bandpass',
    freqStart: 640,
    freqEnd: 210,
    q: 2.6,
    attack: 0.002,
    gainPeak: 0.32,
    wetAmount: 0.52,
  });
}

export function playRepairHammerSynth(bus, isMetal = false) {
  const t = bus.ctx.currentTime;
  if (isMetal) {
    // Metal cıvata / kaynak takviye tınısı
    bus.tone(t, {
      type: 'triangle',
      freqStart: 1180 + Math.random() * 140,
      freqEnd: 560,
      duration: 0.075,
      gainPeak: 0.2,
      wetAmount: 0.22,
    });
    bus.noiseBurst(t, {
      buffer: bus.whiteNoise,
      duration: 0.06,
      filterType: 'highpass',
      freqStart: 2600,
      freqEnd: 1200,
      gainPeak: 0.18,
      wetAmount: 0.24,
    });
  } else {
    // Ahşap çivi / kalas çakma darbesi
    bus.tone(t, {
      type: 'triangle',
      freqStart: 290 + Math.random() * 40,
      freqEnd: 105,
      duration: 0.065,
      gainPeak: 0.28,
      wetAmount: 0.16,
    });
    bus.noiseBurst(t, {
      buffer: bus.crackNoise,
      duration: 0.045,
      filterType: 'bandpass',
      freqStart: 1850,
      freqEnd: 740,
      q: 2.4,
      gainPeak: 0.2,
      wetAmount: 0.18,
    });
  }
}

export function playAbilityOverdriveSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, {
    type: 'sawtooth',
    freqStart: 180,
    freqEnd: 540,
    duration: 0.32,
    attack: 0.02,
    gainPeak: 0.22,
    wetAmount: 0.28,
  });
  bus.tone(t + 0.08, {
    type: 'triangle',
    freqStart: 360,
    freqEnd: 920,
    duration: 0.26,
    attack: 0.015,
    gainPeak: 0.18,
    wetAmount: 0.3,
  });
}

export function playAbilityShockwaveSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, {
    type: 'sine',
    freqStart: 220,
    freqEnd: 32,
    duration: 0.52,
    attack: 0.002,
    gainPeak: 0.65,
    wetAmount: 0.45,
  });
  bus.tone(t, {
    type: 'sawtooth',
    freqStart: 1480,
    freqEnd: 240,
    duration: 0.26,
    attack: 0.003,
    gainPeak: 0.26,
    wetAmount: 0.35,
  });
  bus.noiseBurst(t, {
    buffer: bus.crackNoise,
    duration: 0.22,
    filterType: 'bandpass',
    freqStart: 3200,
    freqEnd: 480,
    q: 1.4,
    attack: 0.001,
    gainPeak: 0.44,
    wetAmount: 0.4,
  });
}

export function playAbilityThermalSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, {
    type: 'sine',
    freqStart: 620,
    freqEnd: 1380,
    duration: 0.22,
    attack: 0.01,
    gainPeak: 0.2,
    wetAmount: 0.42,
  });
  bus.tone(t + 0.16, {
    type: 'sine',
    freqStart: 1240,
    freqEnd: 1620,
    duration: 0.26,
    attack: 0.01,
    gainPeak: 0.16,
    wetAmount: 0.45,
  });
}

export function playAbilityFlareSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, {
    type: 'triangle',
    freqStart: 540,
    freqEnd: 210,
    duration: 0.12,
    gainPeak: 0.22,
    wetAmount: 0.2,
  });
  bus.noiseBurst(t + 0.03, {
    buffer: bus.whiteNoise,
    duration: 0.42,
    filterType: 'bandpass',
    freqStart: 2800,
    freqEnd: 1450,
    q: 1.8,
    attack: 0.015,
    gainPeak: 0.24,
    wetAmount: 0.32,
  });
}

export function playTurretDeploySynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, {
    type: 'triangle',
    freqStart: 190,
    freqEnd: 85,
    duration: 0.12,
    gainPeak: 0.34,
    wetAmount: 0.2,
  });
  bus.noiseBurst(t + 0.06, {
    buffer: bus.whiteNoise,
    duration: 0.09,
    filterType: 'bandpass',
    freqStart: 2200,
    freqEnd: 950,
    q: 2.6,
    gainPeak: 0.22,
    wetAmount: 0.22,
  });
  bus.tone(t + 0.16, {
    type: 'square',
    freqStart: 880,
    freqEnd: 1320,
    duration: 0.075,
    gainPeak: 0.12,
    wetAmount: 0.18,
  });
  bus.tone(t + 0.25, {
    type: 'square',
    freqStart: 1320,
    freqEnd: 1760,
    duration: 0.09,
    gainPeak: 0.13,
    wetAmount: 0.18,
  });
}

export function playTurretShotSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.noiseBurst(t, {
    buffer: bus.crackNoise,
    duration: 0.042,
    filterType: 'bandpass',
    freqStart: 2450 + Math.random() * 280,
    freqEnd: 680,
    q: 1.5,
    attack: 0.001,
    gainPeak: 0.26,
    wetAmount: 0.25,
  });
  bus.tone(t, {
    type: 'square',
    freqStart: 290,
    freqEnd: 92,
    duration: 0.055,
    attack: 0.001,
    gainPeak: 0.18,
    wetAmount: 0.18,
  });
}

export function playTurretShutdownSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, {
    type: 'sawtooth',
    freqStart: 760,
    freqEnd: 140,
    duration: 0.35,
    gainPeak: 0.16,
    wetAmount: 0.25,
  });
  bus.noiseBurst(t + 0.08, {
    buffer: bus.pinkNoise,
    duration: 0.26,
    filterType: 'lowpass',
    freqStart: 1400,
    freqEnd: 320,
    gainPeak: 0.18,
    wetAmount: 0.28,
  });
}

export function playArmoryPurchaseSynth(bus) {
  const t = bus.ctx.currentTime;
  // Tok askeri silah kasası kilit klik + mekanik sürgü + onay tınısı
  bus.tone(t, {
    type: 'triangle',
    freqStart: 210,
    freqEnd: 88,
    duration: 0.085,
    gainPeak: 0.32,
    wetAmount: 0.16,
  });
  bus.noiseBurst(t + 0.02, {
    buffer: bus.whiteNoise,
    duration: 0.06,
    filterType: 'bandpass',
    freqStart: 2400,
    freqEnd: 1150,
    q: 2.8,
    gainPeak: 0.22,
    wetAmount: 0.18,
  });
  bus.tone(t + 0.075, {
    type: 'triangle',
    freqStart: 660,
    freqEnd: 990,
    duration: 0.09,
    gainPeak: 0.16,
    wetAmount: 0.18,
  });
  bus.tone(t + 0.145, {
    type: 'sine',
    freqStart: 990,
    freqEnd: 1320,
    duration: 0.12,
    gainPeak: 0.15,
    wetAmount: 0.2,
  });
}

export function playBossSirenSynth(bus) {
  const t = bus.ctx.currentTime;
  // Kısa acil durum sivil savunma sireni + derin bas tehdidi
  for (let i = 0; i < 2; i += 1) {
    const start = t + i * 0.72;
    bus.tone(start, {
      type: 'sawtooth',
      freqStart: 380,
      freqEnd: 740,
      duration: 0.36,
      attack: 0.04,
      gainPeak: 0.2,
      wetAmount: 0.55,
    });
    bus.tone(start + 0.34, {
      type: 'sawtooth',
      freqStart: 740,
      freqEnd: 340,
      duration: 0.34,
      attack: 0.02,
      gainPeak: 0.18,
      wetAmount: 0.55,
    });
  }
  bus.tone(t, {
    type: 'sine',
    freqStart: 92,
    freqEnd: 36,
    duration: 1.25,
    attack: 0.06,
    gainPeak: 0.38,
    wetAmount: 0.5,
  });
}

export function playBossFootstepSynth(bus, distance = 12) {
  const t = bus.ctx.currentTime;
  const atten = Math.max(0.14, 1 - distance / 36);
  bus.tone(t, {
    type: 'sine',
    freqStart: 78,
    freqEnd: 24,
    duration: 0.22,
    attack: 0.004,
    gainPeak: 0.48 * atten,
    wetAmount: 0.35,
  });
  bus.noiseBurst(t, {
    buffer: bus.pinkNoise,
    duration: 0.12,
    filterType: 'lowpass',
    freqStart: 360,
    freqEnd: 90,
    gainPeak: 0.26 * atten,
    wetAmount: 0.3,
  });
}

export function playBossRoarSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, {
    type: 'sawtooth',
    freqStart: 135,
    freqEnd: 48,
    duration: 0.95,
    attack: 0.05,
    gainPeak: 0.36,
    wetAmount: 0.6,
  });
  bus.tone(t + 0.06, {
    type: 'square',
    freqStart: 88,
    freqEnd: 34,
    duration: 0.85,
    attack: 0.04,
    gainPeak: 0.26,
    wetAmount: 0.55,
  });
  bus.noiseBurst(t, {
    buffer: bus.pinkNoise,
    duration: 0.9,
    filterType: 'bandpass',
    freqStart: 620,
    freqEnd: 160,
    q: 1.3,
    attack: 0.04,
    gainPeak: 0.34,
    wetAmount: 0.62,
  });
}

export function playBossSlamSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, {
    type: 'sine',
    freqStart: 120,
    freqEnd: 20,
    duration: 0.72,
    attack: 0.002,
    gainPeak: 0.85,
    wetAmount: 0.55,
  });
  bus.noiseBurst(t, {
    buffer: bus.crackNoise,
    duration: 0.16,
    filterType: 'bandpass',
    freqStart: 1650,
    freqEnd: 280,
    q: 1.0,
    attack: 0.001,
    gainPeak: 0.58,
    wetAmount: 0.45,
  });
  bus.noiseBurst(t + 0.04, {
    buffer: bus.pinkNoise,
    duration: 0.62,
    filterType: 'lowpass',
    freqStart: 950,
    freqEnd: 110,
    gainPeak: 0.56,
    wetAmount: 0.7,
  });
}

export function playSupplyDropCueSynth(bus) {
  const t = bus.ctx.currentTime;
  bus.tone(t, {
    type: 'triangle',
    freqStart: 587.3,
    freqEnd: 587.3,
    duration: 0.11,
    gainPeak: 0.18,
    wetAmount: 0.25,
  });
  bus.tone(t + 0.12, {
    type: 'triangle',
    freqStart: 880,
    freqEnd: 1174.6,
    duration: 0.22,
    gainPeak: 0.2,
    wetAmount: 0.3,
  });
}
