/**
 * "Aksaray Kıyamet Sürüsü" (Horde) dalga yöneticisi:
 * - Dalga 1: 24, Dalga 2: 38, Dalga 3: 54, Dalga 4: 72, Dalga 5+: her dalgada +22 zombi.
 * - 5 doğma noktasından 2–4'lü gruplar hâlinde hızlı aralıklarla (1.1s -> 0.55s) doğar.
 * - Haritada aynı anda en fazla 48 aktif zombi canlı tutulur.
 */
export function createWaveManager({
  gameState,
  zombieManager,
  bossManager,
  onWaveStart,
  onWaveCleared,
}) {
  let spawnCooldown = 0;
  let maxConcurrent = 48;
  let spawnInterval = 1.1;

  function computeWaveConfig(waveNum) {
    const w = Math.max(1, waveNum);
    let totalToSpawn;
    if (w === 1) totalToSpawn = 24;
    else if (w === 2) totalToSpawn = 38;
    else if (w === 3) totalToSpawn = 54;
    else if (w === 4) totalToSpawn = 72;
    else totalToSpawn = 72 + (w - 4) * 22;

    const concurrentCap = 48;
    const interval = Math.max(0.55, 1.1 - (w - 1) * 0.11);

    let armoredRate = 0;
    let runnerRate = 0.22;
    if (w === 2) {
      runnerRate = 0.38;
    } else if (w >= 3) {
      armoredRate = Math.min(0.34, 0.12 + (w - 3) * 0.04);
      runnerRate = Math.min(0.46, 0.36 + (w - 3) * 0.02);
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

  let currentWeights = { walker: 0.78, runner: 0.22, armored: 0 };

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

    const isBossWave = waveNum > 0 && waveNum % 5 === 0;
    const w = gameState.wave;
    w.number = waveNum;
    w.state = 'active';
    w.totalToSpawn = cfg.totalToSpawn;
    w.spawned = 0;
    w.remaining = cfg.totalToSpawn + (isBossWave ? 1 : 0);
    w.intermissionTimer = 0;
    w.bannerText = isBossWave
      ? `DALGA ${waveNum} — BÖLGE LİDERİ SALDIRISI!`
      : `DALGA ${waveNum} BAŞLADI`;
    w.bannerSub = isBossWave
      ? 'AKSARAY GOLYATI KAVŞAĞA GİRDİ! Kafasına ve parlayan omuz çekirdeklerine nişan al!'
      : waveNum >= 3
        ? `KIYAMET SÜRÜSÜ: ${cfg.totalToSpawn} Enfekte (Zırhlılar ve Altgeçit Koşucuları!)`
        : `Aksaray Savunma Hattı — ${cfg.totalToSpawn} Enfekte Yaklaşıyor`;
    w.bannerTimer = isBossWave ? 5.2 : 3.6;

    if (isBossWave) {
      bossManager?.spawnForWave?.(waveNum);
    }

    // Dalga başında 5 giriş noktasından 8–12 zombilik ilk sürü hemen sahneye çıksın
    const initialBurst = Math.min(12, Math.max(8, Math.floor(cfg.totalToSpawn * 0.35)));
    const initialTypes = [];
    for (let i = 0; i < initialBurst; i += 1) {
      initialTypes.push(pickTypeForWave());
    }
    zombieManager.spawnBurstFromWave(initialTypes);
    w.spawned += initialBurst;
    spawnCooldown = Math.min(0.85, spawnInterval);
    onWaveStart?.(waveNum);
  }

  function startMatch() {
    zombieManager.clear();
    bossManager?.clear?.();
    startWave(1);
  }

  function jumpToWave(waveNum) {
    zombieManager.clear();
    bossManager?.clear?.();
    startWave(Math.max(1, Math.round(waveNum)));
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
    const bossAliveCount = bossManager?.isAlive?.() ? 1 : 0;
    const unspawned = Math.max(0, w.totalToSpawn - w.spawned);
    w.remaining = unspawned + activeCount + bossAliveCount;

    if (unspawned > 0 && activeCount < maxConcurrent) {
      spawnCooldown -= dt;
      if (spawnCooldown <= 0) {
        const room = maxConcurrent - activeCount;
        const wantedBurst = 2 + Math.floor(Math.random() * 3); // 2-4 zombilik grup
        const burstCount = Math.min(unspawned, room, wantedBurst);
        const burstTypes = [];
        for (let i = 0; i < burstCount; i += 1) {
          burstTypes.push(pickTypeForWave());
        }
        zombieManager.spawnBurstFromWave(burstTypes);
        w.spawned += burstCount;
        spawnCooldown = spawnInterval * (0.85 + Math.random() * 0.3);
      }
    }

    if (w.spawned >= w.totalToSpawn && activeCount === 0 && bossAliveCount === 0) {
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
    jumpToWave,
    update,
  };
}
