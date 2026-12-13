export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type AcousticEnvironment = 'outdoor' | 'indoor';

export interface WeaponSoundProfile {
  /** Ana patlama katmanı (Round-Robin için en az 3-5 varyasyon önerilir) */
  punch: string[];
  /** Mekanizma / sürgü / tetik sesi */
  mechanical?: string[];
  /** Açık alan yankı kuyruğu */
  tailOutdoor?: string[];
  /** Kapalı alan yankı kuyruğu */
  tailIndoor?: string[];
  /** Yere düşen boş kovan sesi */
  shellDrop?: string[];

  /** Katman bazlı ses seviyeleri (0.0 - 1.0) */
  volumes?: {
    punch?: number;
    mechanical?: number;
    tail?: number;
    shellDrop?: number;
  };

  /** Pitch randomizasyon aralığı (Varsayılan: [0.95, 1.05]) */
  pitchRange?: [number, number];
  /** Ses şiddeti randomizasyon aralığı (Varsayılan: [0.92, 1.0]) */
  gainRange?: [number, number];
  /** Boş kovanın yere düşme gecikmesi (ms, varsayılan: 380) */
  shellDelayMs?: number;
  /** Sesin tamamen sönümleneceği mesafe (metre, varsayılan: 120) */
  maxDistance?: number;
  /** Maksimum mesafede Low-Pass filtresinin ineceği frekans (Hz, varsayılan: 650) */
  minLowPassHz?: number;
}

export interface FireSoundOptions {
  weaponId: string;
  position: Vec3;
  /** Oyuncunun kendi silahı ise true (HRTF faz kaymasını önler, direkt stereo çalar) */
  isPlayer?: boolean;
  environment?: AcousticEnvironment;
}

interface ActiveVoice {
  source: AudioBufferSourceNode;
  gainNode: GainNode;
  startedAt: number;
}

export class WeaponAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  private bufferCache = new Map<string, AudioBuffer>();
  private profiles = new Map<string, WeaponSoundProfile>();
  private lastRoundRobinIndex = new Map<string, number>();
  private activeVoices: ActiveVoice[] = [];

  private listenerPos: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly maxConcurrentVoices: number;

  constructor(maxConcurrentVoices = 32) {
    this.maxConcurrentVoices = maxConcurrentVoices;
  }

  /**
   * Tarayıcı politikası gereği ilk kullanıcı etkileşiminde (click / pointerlock) çağrılmalıdır.
   */
  public async init(): Promise<void> {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });

      // Master Gain -> Dynamics Compressor -> Çıkış (Otomatik ateşte patlamayı/clipping'i önler)
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-10, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(12, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(8, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  /**
   * Bir silahın tüm ses katmanlarını önceden belleğe yükler ve decode eder.
   */
  public async registerWeapon(weaponId: string, profile: WeaponSoundProfile): Promise<void> {
    await this.init();
    this.profiles.set(weaponId, profile);

    const allUrls = [
      ...profile.punch,
      ...(profile.mechanical ?? []),
      ...(profile.tailOutdoor ?? []),
      ...(profile.tailIndoor ?? []),
      ...(profile.shellDrop ?? []),
    ];

    const uniqueUrls = Array.from(new Set(allUrls));
    await Promise.all(uniqueUrls.map((url) => this.loadBuffer(url)));
  }

  /**
   * Oyun döngüsünde (requestAnimationFrame / useFrame) kamera konumu ve yönüyle çağrılır.
   */
  public updateListener(position: Vec3, forward: Vec3, up: Vec3): void {
    this.listenerPos = position;
    if (!this.ctx) return;

    const listener = this.ctx.listener;
    const now = this.ctx.currentTime;

    if (listener.positionX) {
      listener.positionX.setValueAtTime(position.x, now);
      listener.positionY.setValueAtTime(position.y, now);
      listener.positionZ.setValueAtTime(position.z, now);

      listener.forwardX.setValueAtTime(forward.x, now);
      listener.forwardY.setValueAtTime(forward.y, now);
      listener.forwardZ.setValueAtTime(forward.z, now);

      listener.upX.setValueAtTime(up.x, now);
      listener.upY.setValueAtTime(up.y, now);
      listener.upZ.setValueAtTime(up.z, now);
    } else {
      // Eski tarayıcı yedeği
      listener.setPosition(position.x, position.y, position.z);
      listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  /**
   * Silah ateşlendiğinde 4 katmanı senkronize şekilde tetikler.
   */
  public playShot(options: FireSoundOptions): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const profile = this.profiles.get(options.weaponId);
    if (!profile) {
      console.warn(`[WeaponAudioManager] Kayıtlı olmayan silah profili: ${options.weaponId}`);
      return;
    }

    const isPlayer = options.isPlayer ?? false;
    const environment = options.environment ?? 'outdoor';
    const distance = isPlayer ? 0 : this.getDistance(this.listenerPos, options.position);
    const maxDist = profile.maxDistance ?? 120;

    // Duyma menzilinin çok dışındaki atışları CPU harcamadan ele
    if (!isPlayer && distance > maxDist * 1.25) return;

    const now = this.ctx.currentTime;
    const pitchRange = profile.pitchRange ?? [0.95, 1.05];
    const gainRange = profile.gainRange ?? [0.92, 1.0];
    const minLowPassHz = profile.minLowPassHz ?? 650;
    const vols = profile.volumes ?? {};

    // Mesafeye bağlı Low-Pass filtre frekansı (Logaritmik / algısal eğri)
    const lowPassFreq = isPlayer
      ? 20000
      : this.calculateDistanceCutoff(distance, maxDist, minLowPassHz);

    // 1. Katman: Punch / Patlama
    const punchUrl = this.pickRoundRobin(`${options.weaponId}_punch`, profile.punch);
    if (punchUrl) {
      this.spawnVoice({
        url: punchUrl,
        startTime: now,
        position: options.position,
        isPlayer,
        baseVolume: vols.punch ?? 1.0,
        pitch: this.randomRange(pitchRange[0], pitchRange[1]),
        gainJitter: this.randomRange(gainRange[0], gainRange[1]),
        lowPassFreq,
        maxDistance: maxDist,
      });
    }

    // 2. Katman: Mekanik Aksam (25 metreden uzakta duyulmaz, performans tasarrufu)
    if (profile.mechanical?.length && (isPlayer || distance < 25)) {
      const mechUrl = this.pickRoundRobin(`${options.weaponId}_mech`, profile.mechanical);
      if (mechUrl) {
        this.spawnVoice({
          url: mechUrl,
          startTime: now + 0.008, // Patlamanın hemen arkasından
          position: options.position,
          isPlayer,
          baseVolume: vols.mechanical ?? 0.55,
          pitch: this.randomRange(0.96, 1.06),
          gainJitter: this.randomRange(0.9, 1.0),
          lowPassFreq,
          maxDistance: 25,
        });
      }
    }

    // 3. Katman: Ortam Yankı Kuyruğu (Açık / Kapalı Alan)
    const tailPool = environment === 'indoor' && profile.tailIndoor?.length
      ? profile.tailIndoor
      : profile.tailOutdoor;

    if (tailPool?.length) {
      const tailUrl = this.pickRoundRobin(`${options.weaponId}_tail_${environment}`, tailPool);
      if (tailUrl) {
        this.spawnVoice({
          url: tailUrl,
          startTime: now + 0.015,
          position: options.position,
          isPlayer,
          baseVolume: vols.tail ?? 0.75,
          pitch: this.randomRange(0.97, 1.03),
          gainJitter: 1.0,
          lowPassFreq: Math.min(lowPassFreq, isPlayer ? 16000 : lowPassFreq),
          maxDistance: maxDist * 1.25,
        });
      }
    }

    // 4. Katman: Boş Kovan Düşme Sesi (12 metreden yakınsa, gecikmeli)
    if (profile.shellDrop?.length && (isPlayer || distance < 12)) {
      const shellUrl = this.pickRoundRobin(`${options.weaponId}_shell`, profile.shellDrop);
      if (shellUrl) {
        const delaySec = ((profile.shellDelayMs ?? 380) + this.randomRange(-40, 110)) / 1000;
        this.spawnVoice({
          url: shellUrl,
          startTime: now + Math.max(0.05, delaySec),
          position: options.position,
          isPlayer: false, // Oyuncunun kendi kovanı bile hafif aşağı/sağa düşer
          baseVolume: vols.shellDrop ?? 0.35,
          pitch: this.randomRange(0.9, 1.12),
          gainJitter: this.randomRange(0.85, 1.0),
          lowPassFreq: 14000,
          maxDistance: 12,
        });
      }
    }
  }

  public setMasterVolume(volume: number): void {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime, 0.02);
    }
  }

  // --- Dahili Yardımcı Metodlar ---

  private spawnVoice(params: {
    url: string;
    startTime: number;
    position: Vec3;
    isPlayer: boolean;
    baseVolume: number;
    pitch: number;
    gainJitter: number;
    lowPassFreq: number;
    maxDistance: number;
  }): void {
    if (!this.ctx || !this.masterGain) return;

    const buffer = this.bufferCache.get(params.url);
    if (!buffer) return;

    // Ses kanalı limit kontrolü (Voice Stealing)
    this.enforceVoiceLimit();

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.setValueAtTime(params.pitch, params.startTime);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(params.baseVolume * params.gainJitter, params.startTime);

    const filterNode = this.ctx.createBiquadFilter();
    filterNode.type = 'lowpass';
    filterNode.frequency.setValueAtTime(params.lowPassFreq, params.startTime);
    filterNode.Q.setValueAtTime(0.7, params.startTime);

    source.connect(filterNode);
    filterNode.connect(gainNode);

    if (params.isPlayer) {
      gainNode.connect(this.masterGain);
    } else {
      const panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 4; // 4 metre içinde tam şiddet
      panner.maxDistance = params.maxDistance;
      panner.rolloffFactor = 1.25;

      panner.positionX.setValueAtTime(params.position.x, params.startTime);
      panner.positionY.setValueAtTime(params.position.y, params.startTime);
      panner.positionZ.setValueAtTime(params.position.z, params.startTime);

      gainNode.connect(panner);
      panner.connect(this.masterGain);
    }

    const voice: ActiveVoice = { source, gainNode, startedAt: params.startTime };
    this.activeVoices.push(voice);

    source.onended = () => {
      const idx = this.activeVoices.indexOf(voice);
      if (idx !== -1) this.activeVoices.splice(idx, 1);
      source.disconnect();
      filterNode.disconnect();
      gainNode.disconnect();
    };

    source.start(params.startTime);
  }

  private enforceVoiceLimit(): void {
    if (!this.ctx || this.activeVoices.length < this.maxConcurrentVoices) return;

    // En eski sesi 15ms yumuşak fade-out ile kapat (çıtırtı/pop sesini engeller)
    const oldest = this.activeVoices.shift();
    if (!oldest) return;

    const now = this.ctx.currentTime;
    try {
      oldest.gainNode.gain.cancelScheduledValues(now);
      oldest.gainNode.gain.setValueAtTime(oldest.gainNode.gain.value, now);
      oldest.gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.015);
      oldest.source.stop(now + 0.02);
    } catch {
      // Ses zaten durmuşsa yoksay
    }
  }

  private pickRoundRobin(poolKey: string, items: string[]): string | null {
    if (items.length === 0) return null;
    if (items.length === 1) return items[0];

    const lastIdx = this.lastRoundRobinIndex.get(poolKey) ?? -1;
    let nextIdx = Math.floor(Math.random() * items.length);

    // Art arda aynı kaydı çalmayı engelle
    if (nextIdx === lastIdx) {
      nextIdx = (nextIdx + 1 + Math.floor(Math.random() * (items.length - 1))) % items.length;
    }

    this.lastRoundRobinIndex.set(poolKey, nextIdx);
    return items[nextIdx];
  }

  private calculateDistanceCutoff(distance: number, maxDistance: number, minHz: number): number {
    const t = Math.min(1, Math.max(0, distance / maxDistance));
    const maxHz = 20000;
    // Algısal üstel düşüş: 30m'de tizler yumuşar, 100m+'da derin ve boğuk duyulur
    const freq = maxHz * Math.pow(minHz / maxHz, Math.pow(t, 0.75));
    return Math.max(200, Math.min(maxHz, freq));
  }

  private async loadBuffer(url: string): Promise<AudioBuffer | null> {
    if (!this.ctx) return null;
    if (this.bufferCache.has(url)) return this.bufferCache.get(url)!;

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
      this.bufferCache.set(url, audioBuffer);
      return audioBuffer;
    } catch (err) {
      console.error(`[WeaponAudioManager] Ses dosyası yüklenemedi: ${url}`, err);
      return null;
    }
  }

  private getDistance(a: Vec3, b: Vec3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  }

  private randomRange(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }
}
