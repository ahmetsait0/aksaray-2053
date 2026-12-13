/**
 * Sonsuz dalga yöneticisi:
 * - Her dalgada zombi sayısı, doğma hızı, Koşucu ve 3. dalgadan itibaren Zırhlı oranı artar.
 * - Dalgalar arası 12 saniyelik hazırlık süresi ve +500 bonus puan verir.
 * - 60 FPS için aynı anda aktif zombi sayısı ~28 ile sınırlandırılır.
 */
export function createWaveManager({
  gameState,
  zombieManager,
  onWaveStart,
  onWaveCleared,
}) {
  let spawnCooldown = 0;
  let maxConcurrent = 12;
  let spawnInterval = 1.85;

  function computeWaveConfig(waveNum) {
    const w = Math.max(1, waveNum);
    const totalToSpawn = 10 + (w - 1) * 4;
    const concurrentCap = Math.min(28, 12 + (w - 1) * 3);
    const interval = Math.max(0.55, 1.85 - (w - 1) * 0.13);

    let armoredRate = 0;
    let runnerRate = 0.2;
    if (w === 2) {
      runnerRate = 0.36;
    } else if (w >= 3) {
      armoredRate = Math.min(0.34, 0.12 + (w - 3) * 0.04);
      runnerRate = Math.min(0.44, 0.34 + (w - 3) * 0.02);
    }
    const walkerRate = Math.max(0.2, 1 - armoredRate - runnerRate);

    return {
      totalToSpawn,
      concurrentCap,
      interval,
      weights: {
        walker: walkerRate,
        runner: runnerRate,
        armored: armoredRate,
      },
    };
  }

  let currentWeights = { walker: 0.8, runner: 0.2, armored: 0 };

  function pickTypeForWave() {
    const r = Math.random();
    if (r < currentWeights.armored) return 'armored';
    if (r < currentWeights.armored + currentWeights.runner) return 'runner';
    return 'walker';
  }

  function startWave(waveNum) {
    const cfg = computeWaveConfig(waveNum);
    maxConcurrent = cfg.concurrentCap;
    spawnInterval = cfg.interval;
    currentWeights = cfg.weights;

    const w = gameState.wave;
    w.number = waveNum;
    w.state = 'active';
    w.totalToSpawn = cfg.totalToSpawn;
    w.spawned = 0;
    w.remaining = cfg.totalToSpawn;
    w.intermissionTimer = 0;
    w.bannerText = `DALGA ${waveNum} BAŞLADI`;
    w.bannerSub =
      waveNum >= 3
        ? 'DİKKAT: Zırhlı Enfekteler ve Altgeçit Koşucuları Yaklaşıyor!'
        : 'Aksaray Kavşağı Savunma Hattını Koru';
    w.bannerTimer = 3.4;

    // Dalga başında 4–6 zombilik ilk öncü grup hemen sahaya insin
    const initialBurst = Math.min(6, Math.max(4, Math.floor(cfg.totalToSpawn * 0.4)));
    for (let i = 0; i < initialBurst; i += 1) {
      zombieManager.spawnFromWave(pickTypeForWave());
      w.spawned += 1;
    }
    spawnCooldown = Math.min(1.1, spawnInterval);
    onWaveStart?.(waveNum);
  }

  function startMatch() {
    zombieManager.clear();
    startWave(1);
  }

  function update(rawDt) {
    if (gameState.phase !== 'playing') return;
    const dt = Math.min(rawDt, 0.05);
    const w = gameState.wave;

    if (w.bannerTimer > 0 && w.state === 'active') {
      w.bannerTimer = Math.max(0, w.bannerTimer - dt);
    }

    if (w.state === 'intermission') {
      w.intermissionTimer = Math.max(0, w.intermissionTimer - dt);
      const sec = Math.ceil(w.intermissionTimer);
      w.bannerText = `DALGA ${w.number} TEMİZLENDİ — SONRAKİ DALGA: ${sec} sn`;
      w.bannerSub = 'Karakoldaki ikmal sandığından mühimmat ve can yenileyebilirsin (+500 PUAN)';
      w.bannerTimer = 0.25;
      w.remaining = 0;

      if (w.intermissionTimer <= 0) {
        startWave(w.number + 1);
      }
      return;
    }

    const activeCount = zombieManager.getActiveCount();
    const unspawned = Math.max(0, w.totalToSpawn - w.spawned);
    w.remaining = unspawned + activeCount;

    if (unspawned > 0 && activeCount < maxConcurrent) {
      spawnCooldown -= dt;
      if (spawnCooldown <= 0) {
        zombieManager.spawnFromWave(pickTypeForWave());
        w.spawned += 1;
        spawnCooldown = spawnInterval * (0.85 + Math.random() * 0.3);
      }
    }

    if (w.spawned >= w.totalToSpawn && activeCount === 0) {
      w.state = 'intermission';
      w.intermissionTimer = 12.0;
      w.remaining = 0;
      w.bannerText = `DALGA ${w.number} TEMİZLENDİ — SONRAKİ DALGA: 12 sn`;
      w.bannerSub = 'Karakoldaki ikmal sandığından mühimmat ve can yenileyebilirsin (+500 PUAN)';
      w.bannerTimer = 0.5;
      onWaveCleared?.(w.number);
    }
  }

  return {
    startMatch,
    update,
  };
}
