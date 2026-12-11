// Studio-grade Web Audio API Synthesizer + Real Audio Sample Layering
// Features: Master DynamicsCompressor, Urban Convolution Reverb, Soft-Clip WaveShaper,
// Continuous Multi-Harmonic Driving Engine (Combustion / Diesel / EV), Formant Animal Roars,
// Layered 8-Weapon SFX, Multi-Band Explosions, Building Collapse Debris & Metallic Car Crashes.

import wolfOggUrl from '../assets/audio/wolf.ogg';
import horseOggUrl from '../assets/audio/horse.ogg';
import fireOggUrl from '../assets/audio/fire.ogg';

export class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private shaperCurve: Float32Array<ArrayBuffer> | null = null;

  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;
  private sampleBuffers = new Map<string, AudioBuffer>();
  private samplesLoading = false;

  // Continuous driving engine nodes
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineOsc3: OscillatorNode | null = null;

  // Cooldown throttles
  private lastPoliceSiren = 0;
  private lastAmbulanceSiren = 0;
  private lastFireSiren = 0;
  private lastFireCrackle = 0;
  private lastWaterSpray = 0;
  private lastFootstep = 0;
  private lastScreech = 0;
  private lastCrash = 0;
  private lastLock = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.setupStudioBus(this.ctx);
      this.preloadSamples(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private setupStudioBus(ctx: AudioContext) {
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 5.5;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.18;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.88;

    this.masterGain.connect(this.compressor);
    this.compressor.connect(ctx.destination);

    // Urban street echo convolution impulse (0.9s crisp city reflection)
    const irLen = Math.floor(ctx.sampleRate * 0.85);
    const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < irLen; i++) {
        const t = i / irLen;
        const earlyTap = i === 1200 || i === 2900 || i === 5100 ? 0.55 : 1.0;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.8) * 0.45 * earlyTap;
      }
    }
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = ir;
    this.reverbGain = ctx.createGain();
    this.reverbGain.gain.value = 0.24;
    this.reverbNode.connect(this.reverbGain);
    this.reverbGain.connect(this.masterGain);

    // Warm soft-clip saturation curve
    const samples = 1024;
    const ab = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(ab);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * 2.4);
    }
    this.shaperCurve = curve;
  }

  private preloadSamples(ctx: AudioContext) {
    if (this.samplesLoading) return;
    this.samplesLoading = true;
    const files: [string, string][] = [
      ['wolf', wolfOggUrl],
      ['horse', horseOggUrl],
      ['fire', fireOggUrl],
    ];
    const toArrayBuffer = async (url: string): Promise<ArrayBuffer | null> => {
      if (url.startsWith('data:')) {
        const commaIdx = url.indexOf(',');
        if (commaIdx === -1) return null;
        const bin = atob(url.slice(commaIdx + 1));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
          bytes[i] = bin.charCodeAt(i);
        }
        return bytes.buffer;
      }
      const res = await fetch(url);
      return res.ok ? res.arrayBuffer() : null;
    };
    for (const [key, url] of files) {
      toArrayBuffer(url)
        .then((buf) => (buf ? ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this.sampleBuffers.set(key, decoded);
        })
        .catch(() => {});
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 2.0;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Pink-weighted noise for warmer, realistic explosions/engines
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.25) * 1.4));
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private route(node: AudioNode, sendReverb = 0.22) {
    if (!this.masterGain) return;
    node.connect(this.masterGain);
    if (this.reverbNode && sendReverb > 0) {
      const ctx = this.ctx!;
      const wet = ctx.createGain();
      wet.gain.value = sendReverb;
      node.connect(wet);
      wet.connect(this.reverbNode);
    }
  }

  private createSat(ctx: AudioContext): WaveShaperNode {
    const ws = ctx.createWaveShaper();
    if (this.shaperCurve) ws.curve = this.shaperCurve;
    ws.oversample = '2x';
    return ws;
  }

  private playBufferClip(key: string, volume: number, rate = 1, maxDur = 1.4, sendReverb = 0.35): boolean {
    const ctx = this.ensureContext();
    const buf = this.sampleBuffers.get(key);
    if (!ctx || !buf) return false;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    const dur = Math.min(buf.duration / rate, maxDur);
    gain.gain.setValueAtTime(volume, now + Math.max(0.05, dur - 0.18));
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(gain);
    this.route(gain, sendReverb);
    src.start(now, 0, dur);
    return true;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stopEngine();
  }

  isMuted(): boolean {
    return this.muted;
  }

  // ==================== CONTINUOUS REALISTIC VEHICLE ENGINE ====================

  updateEngine(active: boolean, speedKmh: number, throttle: number, role: string, isEv = false) {
    if (!active || this.muted) {
      this.stopEngine();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.engineGain) {
      this.engineFilter = ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.Q.value = 2.4;

      const sat = this.createSat(ctx);
      this.engineGain = ctx.createGain();
      this.engineGain.gain.value = 0.001;

      this.engineOsc1 = ctx.createOscillator();
      this.engineOsc2 = ctx.createOscillator();
      this.engineOsc3 = ctx.createOscillator();

      this.engineOsc1.type = isEv ? 'sine' : 'sawtooth';
      this.engineOsc2.type = isEv ? 'triangle' : 'sawtooth';
      this.engineOsc3.type = 'triangle';

      const g2 = ctx.createGain();
      g2.gain.value = 0.45;
      const g3 = ctx.createGain();
      g3.gain.value = 0.3;

      this.engineOsc1.connect(sat);
      this.engineOsc2.connect(g2);
      g2.connect(sat);
      this.engineOsc3.connect(g3);
      g3.connect(sat);

      sat.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.route(this.engineGain, 0.08);

      this.engineOsc1.start();
      this.engineOsc2.start();
      this.engineOsc3.start();
    }

    const now = ctx.currentTime;
    const absSpd = Math.abs(speedKmh);
    // Simulate 5-gear RPM sawtooth progression
    const gearSpan = 42;
    const gearMod = (absSpd % gearSpan) / gearSpan;
    const gearIdx = Math.min(4, Math.floor(absSpd / gearSpan));
    const rpmNorm = Math.min(1, 0.18 + gearMod * 0.72 + Math.abs(throttle) * 0.2 + gearIdx * 0.05);

    const baseHz =
      isEv
        ? 110 + absSpd * 2.1
        : role === 'fire_truck' || role === 'ambulance'
          ? 36 + rpmNorm * 68
          : 54 + rpmNorm * 112;

    this.engineOsc1?.frequency.setTargetAtTime(baseHz, now, 0.06);
    this.engineOsc2?.frequency.setTargetAtTime(baseHz * (isEv ? 1.5 : 2.01), now, 0.06);
    this.engineOsc3?.frequency.setTargetAtTime(baseHz * 0.5, now, 0.06);

    const cutoff = isEv ? 650 + absSpd * 7 : 260 + rpmNorm * 950 + Math.abs(throttle) * 400;
    this.engineFilter?.frequency.setTargetAtTime(cutoff, now, 0.08);

    const vol = (isEv ? 0.032 : 0.055) + Math.min(0.06, (absSpd / 200) * 0.055) + Math.abs(throttle) * 0.025;
    this.engineGain.gain.setTargetAtTime(vol, now, 0.08);
  }

  stopEngine() {
    if (!this.engineGain || !this.ctx) return;
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.engineOsc3?.stop();
      this.engineGain.disconnect();
    } catch {
      // ignore
    }
    this.engineGain = null;
    this.engineFilter = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineOsc3 = null;
  }

  playTireScreech(intensity = 0.7) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastScreech < 0.25) return;
    this.lastScreech = now;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650 + Math.random() * 280, now);
    bp.Q.value = 6.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.065 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(bp);
    bp.connect(gain);
    this.route(gain, 0.2);
    src.start(now, Math.random() * 0.6, 0.24);
  }

  // ==================== CHARACTER & SHOP SOUNDS ====================

  playFootstep(running = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const minGap = running ? 0.24 : 0.36;
    if (now - this.lastFootstep < minGap) return;
    this.lastFootstep = now;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(running ? 240 : 175, now);
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(running ? 0.075 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    src.connect(filter);
    filter.connect(gain);
    this.route(gain, 0.12);
    src.start(now, Math.random() * 0.8, 0.1);
  }

  playJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    this.route(gain, 0.15);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playFlightTakeoff() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(1950, now + 0.42);
    filter.Q.value = 1.8;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    src.connect(filter);
    filter.connect(nGain);
    this.route(nGain, 0.32);
    src.start(now, 0, 0.5);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.34);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(lp);
    lp.connect(gain);
    this.route(gain, 0.25);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playShopBuy() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51, 1567.98].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      g.gain.setValueAtTime(0.12, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(g);
      this.route(g, 0.25);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.24);
    });
  }

  playHeal() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      g.gain.setValueAtTime(0.11, now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.26);
      osc.connect(g);
      this.route(g, 0.3);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.28);
    });
  }

  playLockOn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastLock < 0.22) return;
    this.lastLock = now;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.setValueAtTime(1860, now + 0.045);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    this.route(g, 0.1);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  // ==================== REALISTIC 8-WEAPON & EXPLOSION STUDIO AUDIO ====================

  playWeapon(id: string) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (id === 'minigun') {
      // Crisp supersonic ballistic crack + mechanical breech click
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450 + Math.random() * 350, now);
      bp.Q.value = 0.8;
      const sat = this.createSat(ctx);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      src.connect(bp);
      bp.connect(sat);
      sat.connect(g);
      this.route(g, 0.3);
      src.start(now, Math.random() * 0.5, 0.085);

      const punch = ctx.createOscillator();
      const pg = ctx.createGain();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(160, now);
      punch.frequency.exponentialRampToValueAtTime(48, now + 0.055);
      pg.gain.setValueAtTime(0.16, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      punch.connect(pg);
      this.route(pg, 0.15);
      punch.start(now);
      punch.stop(now + 0.065);
      return;
    }

    if (id === 'missile') {
      // Pneumatic launch tube thump + rocket thruster ignition roar
      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(140, now);
      thump.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      tg.gain.setValueAtTime(0.22, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      thump.connect(tg);
      this.route(tg, 0.25);
      thump.start(now);
      thump.stop(now + 0.18);

      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(480, now);
      bp.frequency.exponentialRampToValueAtTime(1750, now + 0.38);
      bp.Q.value = 1.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.17, now + 0.03);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      src.connect(bp);
      bp.connect(ng);
      this.route(ng, 0.35);
      src.start(now, 0, 0.46);
      return;
    }

    if (id === 'lightning_gun') {
      // High-voltage arc snap + crisp thunder crackle
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1800, now);
      const sat = this.createSat(ctx);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.22, now);
      ng.gain.exponentialRampToValueAtTime(0.015, now + 0.08);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      src.connect(hp);
      hp.connect(sat);
      sat.connect(ng);
      this.route(ng, 0.4);
      src.start(now, Math.random() * 0.4, 0.3);

      const arc = ctx.createOscillator();
      const ag = ctx.createGain();
      arc.type = 'sawtooth';
      arc.frequency.setValueAtTime(420, now);
      arc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
      ag.gain.setValueAtTime(0.14, now);
      ag.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      arc.connect(ag);
      this.route(ag, 0.3);
      arc.start(now);
      arc.stop(now + 0.22);
      return;
    }

    if (id === 'gravity') {
      // Deep warping singularity phase pulse
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.38);
      lfo.frequency.value = 18;
      lfoG.gain.value = 45;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(g);
      this.route(g, 0.45);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.42);
      lfo.stop(now + 0.42);
      return;
    }

    if (id === 'freeze') {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3200, now);
      hp.Q.value = 2.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(hp);
      hp.connect(g);
      this.route(g, 0.3);
      src.start(now, 0, 0.24);
      return;
    }

    if (id === 'sonic') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.32);
      g.gain.setValueAtTime(0.26, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(g);
      this.route(g, 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
      return;
    }

    // Laser / Plasma layered pulse + transient zap
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const sat = this.createSat(ctx);
    const gain = ctx.createGain();
    osc.type = id === 'plasma' ? 'sawtooth' : 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(id === 'plasma' ? 320 : 880, now);
    osc.frequency.exponentialRampToValueAtTime(id === 'plasma' ? 78 : 165, now + 0.16);
    osc2.frequency.setValueAtTime(id === 'plasma' ? 160 : 440, now);
    osc2.frequency.exponentialRampToValueAtTime(55, now + 0.14);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(sat);
    osc2.connect(sat);
    sat.connect(gain);
    this.route(gain, 0.28);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.2);
    osc2.stop(now + 0.2);
  }

  playExplosion(intensity = 1, isHeavy = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = isHeavy ? 1.55 : 0.95;

    // Layer 1: Sub-bass shockwave thump (110Hz -> 24Hz)
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isHeavy ? 95 : 120, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + (isHeavy ? 0.52 : 0.32));
    subG.gain.setValueAtTime(Math.min(0.45, 0.34 * intensity), now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.6 : 0.38));
    sub.connect(subG);
    this.route(subG, 0.25);
    sub.start(now);
    sub.stop(now + 0.65);

    // Layer 2: Broadband crack & roaring fireball through lowpass sweep + soft-clipper
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3400, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + dur);

    const sat = this.createSat(ctx);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(Math.min(0.42, 0.3 * intensity), now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(lp);
    lp.connect(sat);
    sat.connect(nGain);
    this.route(nGain, 0.45);
    src.start(now, 0, dur + 0.05);

    // Layer 3: Staggered falling debris crackles for heavy blasts
    if (isHeavy) {
      for (let d = 0; d < 4; d++) {
        const delay = 0.22 + d * 0.16 + Math.random() * 0.08;
        const deb = ctx.createBufferSource();
        deb.buffer = this.getNoiseBuffer(ctx);
        const dbp = ctx.createBiquadFilter();
        dbp.type = 'bandpass';
        dbp.frequency.value = 600 + Math.random() * 900;
        const dg = ctx.createGain();
        dg.gain.setValueAtTime(0.11, now + delay);
        dg.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.18);
        deb.connect(dbp);
        dbp.connect(dg);
        this.route(dg, 0.35);
        deb.start(now + delay, Math.random() * 0.8, 0.2);
      }
    }
  }

  playBuildingCollapse() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playExplosion(1.35, true);
    const now = ctx.currentTime;

    // Sustained seismic concrete rumble + crashing masonry
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(320, now);
    lp.frequency.linearRampToValueAtTime(95, now + 1.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, now + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
    src.connect(lp);
    lp.connect(g);
    this.route(g, 0.5);
    src.start(now, 0, 1.95);
  }

  playCarCrash(intensity = 0.8) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastCrash < 0.14) return;
    this.lastCrash = now;

    const scaled = Math.min(1.4, Math.max(0.28, intensity));

    // Metallic chassis crunch (FM carrier + modulator)
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modG = ctx.createGain();
    const sat = this.createSat(ctx);
    const g = ctx.createGain();
    car.type = 'triangle';
    car.frequency.setValueAtTime(115, now);
    car.frequency.exponentialRampToValueAtTime(38, now + 0.24);
    mod.type = 'sawtooth';
    mod.frequency.value = 310;
    modG.gain.value = 240;
    mod.connect(modG);
    modG.connect(car.frequency);

    g.gain.setValueAtTime(0.24 * scaled, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    car.connect(sat);
    sat.connect(g);
    this.route(g, 0.28);
    car.start(now);
    mod.start(now);
    car.stop(now + 0.3);
    mod.stop(now + 0.3);

    // Impact crunch noise + subtle glass tinkle
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.Q.value = 0.7;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.2 * scaled, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(bp);
    bp.connect(ng);
    this.route(ng, 0.25);
    src.start(now, Math.random() * 0.5, 0.24);

    if (scaled > 0.65) {
      [3400, 4250, 5100].forEach((freq, i) => {
        const gl = ctx.createOscillator();
        const glG = ctx.createGain();
        gl.type = 'sine';
        gl.frequency.value = freq + Math.random() * 300;
        glG.gain.setValueAtTime(0.032, now + 0.03 + i * 0.025);
        glG.gain.exponentialRampToValueAtTime(0.001, now + 0.14 + i * 0.025);
        gl.connect(glG);
        this.route(glG, 0.25);
        gl.start(now + 0.03 + i * 0.025);
        gl.stop(now + 0.16 + i * 0.025);
      });
    }
  }

  playWaterSpray() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastWaterSpray < 0.11) return;
    this.lastWaterSpray = now;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1350, now);
    bp.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(bp);
    bp.connect(g);
    this.route(g, 0.15);
    src.start(now, Math.random() * 0.8, 0.15);
  }

  playFireCrackle(volumeScale = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastFireCrackle < 0.35) return;
    this.lastFireCrackle = now;

    if (this.playBufferClip('fire', 0.1 * volumeScale, 1.0, 0.65, 0.2)) {
      return;
    }

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900 + Math.random() * 1100, now);
    bp.Q.value = 2.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06 * volumeScale, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(bp);
    bp.connect(g);
    this.route(g, 0.2);
    src.start(now, Math.random() * 0.6, 0.18);
  }

  // ==================== ORGANIC FORMANT-FILTERED ANIMAL & DINO ROARS ====================

  private playFormantRoar(
    baseHz: number,
    endHz: number,
    dur: number,
    formants: [number, number, number],
    growlRate: number,
    vol = 0.22
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const glottis = ctx.createOscillator();
    glottis.type = 'sawtooth';
    glottis.frequency.setValueAtTime(baseHz, now);
    glottis.frequency.exponentialRampToValueAtTime(endHz, now + dur);

    // Sub-glottal chest rumble + breathy air noise
    const chest = ctx.createOscillator();
    chest.type = 'triangle';
    chest.frequency.setValueAtTime(baseHz * 0.5, now);
    chest.frequency.exponentialRampToValueAtTime(endHz * 0.5, now + dur);

    const breath = ctx.createBufferSource();
    breath.buffer = this.getNoiseBuffer(ctx);
    const breathG = ctx.createGain();
    breathG.gain.value = 0.38;
    breath.connect(breathG);

    // Vocal tract growl modulation
    const growlLfo = ctx.createOscillator();
    growlLfo.frequency.value = growlRate;
    const growlAmp = ctx.createGain();
    growlAmp.gain.value = 18;
    growlLfo.connect(growlAmp);
    growlAmp.connect(glottis.frequency);

    const sat = this.createSat(ctx);
    glottis.connect(sat);
    chest.connect(sat);
    breathG.connect(sat);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.07);
    env.gain.setValueAtTime(vol * 0.85, now + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    // Parallel resonant vocal-tract formants (chest, pharynx, mouth)
    formants.forEach((fHz, idx) => {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(fHz, now);
      f.frequency.linearRampToValueAtTime(fHz * 0.78, now + dur);
      f.Q.value = idx === 0 ? 2.2 : 3.4;
      const fg = ctx.createGain();
      fg.gain.value = idx === 0 ? 0.65 : idx === 1 ? 0.48 : 0.32;
      sat.connect(f);
      f.connect(fg);
      fg.connect(env);
    });

    this.route(env, 0.38);
    glottis.start(now);
    chest.start(now);
    growlLfo.start(now);
    breath.start(now, Math.random() * 0.4, dur + 0.05);

    glottis.stop(now + dur + 0.05);
    chest.stop(now + dur + 0.05);
    growlLfo.stop(now + dur + 0.05);
  }

  playAnimalSound(kindOrId: string) {
    const k = kindOrId.toLowerCase();
    if (k.includes('wolf')) {
      if (this.playBufferClip('wolf', 0.24, 1.0, 1.35, 0.35)) return;
      this.playFormantRoar(290, 175, 0.85, [480, 960, 1850], 22, 0.22);
      return;
    }
    if (k.includes('horse')) {
      if (this.playBufferClip('horse', 0.26, 1.0, 1.1, 0.3)) return;
      this.playFormantRoar(460, 260, 0.65, [620, 1300, 2200], 26, 0.2);
      return;
    }
    if (k.includes('trex') || k.includes('brachiosaurus') || k.includes('apatosaurus') || k.includes('dino')) {
      // Deep Jurassic chest roar with guttural flutter
      this.playFormantRoar(88, 36, 1.15, [190, 440, 920], 34, 0.3);
      return;
    }
    if (k.includes('raptor') || k.includes('triceratops') || k.includes('stegosaurus')) {
      this.playFormantRoar(155, 68, 0.82, [280, 680, 1420], 38, 0.24);
      return;
    }
    if (k.includes('lion') || k.includes('bear')) {
      this.playFormantRoar(105, 48, 0.92, [230, 560, 1180], 30, 0.27);
      return;
    }
    if (k.includes('stag')) {
      this.playFormantRoar(180, 95, 0.7, [340, 820, 1600], 24, 0.2);
      return;
    }
    if (k.includes('parrot') || k.includes('bird')) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1650, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.16);
      osc.frequency.linearRampToValueAtTime(1420, now + 0.28);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.44);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 2.0;
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      osc.connect(bp);
      bp.connect(g);
      this.route(g, 0.35);
      osc.start(now);
      osc.stop(now + 0.48);
      return;
    }
    this.playFormantRoar(130, 62, 0.72, [260, 620, 1300], 30, 0.22);
  }

  playRoar(kind: string) {
    this.playAnimalSound(kind);
  }

  // ==================== REALISTIC VEHICLES & SPEAKER-FILTERED SIRENS ====================

  playCarRev(isHeavy = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const sat = this.createSat(ctx);
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    const base = isHeavy ? 48 : 76;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 2.75, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(base * 1.15, now + 0.56);
    osc2.frequency.setValueAtTime(base * 2, now);
    osc2.frequency.linearRampToValueAtTime(base * 5.2, now + 0.22);
    osc2.frequency.exponentialRampToValueAtTime(base * 2.2, now + 0.56);

    filter.type = 'lowpass';
    filter.frequency.value = isHeavy ? 420 : 880;
    filter.Q.value = 2.0;

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(sat);
    osc2.connect(sat);
    sat.connect(filter);
    filter.connect(gain);
    this.route(gain, 0.24);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.6);
    osc2.stop(now + 0.6);
  }

  playCarHorn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [349.23, 440.0].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 1.4;
      g.gain.setValueAtTime(0.11, now);
      g.gain.setValueAtTime(0.11, now + 0.24);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(filter);
      filter.connect(g);
      this.route(g, 0.28);
      osc.start(now);
      osc.stop(now + 0.35);
    });
  }

  playFireAirHorn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [185, 233].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.value = 920;
      g.gain.setValueAtTime(0.15, now);
      g.gain.setValueAtTime(0.15, now + 0.42);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      osc.connect(filter);
      filter.connect(g);
      this.route(g, 0.35);
      osc.start(now);
      osc.stop(now + 0.56);
    });
  }

  playPoliceSirenPulse(volumeScale = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastPoliceSiren < 0.95) return;
    this.lastPoliceSiren = now;

    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.linearRampToValueAtTime(1440, now + 0.36);
    osc.frequency.linearRampToValueAtTime(660, now + 0.72);
    bp.type = 'bandpass';
    bp.frequency.value = 1250;
    bp.Q.value = 1.6;
    g.gain.setValueAtTime(0.08 * volumeScale, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    osc.connect(bp);
    bp.connect(g);
    this.route(g, 0.35);
    osc.start(now);
    osc.stop(now + 0.8);
  }

  playAmbulanceSirenPulse(volumeScale = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastAmbulanceSiren < 1.05) return;
    this.lastAmbulanceSiren = now;

    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(960, now);
    osc.frequency.setValueAtTime(720, now + 0.38);
    bp.type = 'bandpass';
    bp.frequency.value = 1050;
    bp.Q.value = 1.2;
    g.gain.setValueAtTime(0.085 * volumeScale, now);
    g.gain.setValueAtTime(0.085 * volumeScale, now + 0.72);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
    osc.connect(bp);
    bp.connect(g);
    this.route(g, 0.35);
    osc.start(now);
    osc.stop(now + 0.84);
  }

  playFireSirenPulse(volumeScale = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastFireSiren < 1.25) return;
    this.lastFireSiren = now;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(960, now + 0.52);
    osc.frequency.exponentialRampToValueAtTime(410, now + 1.05);
    filter.type = 'bandpass';
    filter.frequency.value = 820;
    filter.Q.value = 1.4;
    g.gain.setValueAtTime(0.1 * volumeScale, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    osc.connect(filter);
    filter.connect(g);
    this.route(g, 0.35);
    osc.start(now);
    osc.stop(now + 1.12);
  }

  // ==================== MISSION & REWARD AUDIO ====================

  playCheckpoint() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 987.77].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(0.13, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
      osc.connect(g);
      this.route(g, 0.25);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.2);
    });
  }

  playMissionVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      g.gain.setValueAtTime(0.16, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.38);
      osc.connect(g);
      this.route(g, 0.35);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.4);
    });
  }

  playMissionFail() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392.0, 349.23, 293.66, 220.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 700;
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      g.gain.setValueAtTime(0.12, now + i * 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.28);
      osc.connect(lp);
      lp.connect(g);
      this.route(g, 0.3);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.3);
    });
  }

  playRewardFanfare() {
    this.playMissionVictory();
  }

  playSuperpower() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const sat = this.createSat(ctx);
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.56);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(sat);
    sat.connect(gain);
    this.route(gain, 0.35);
    osc.start(now);
    osc.stop(now + 0.62);
  }
}
