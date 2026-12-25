export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.running = false;
    this.bikeAudio = null;

    // Engine nodes
    this.engineGain = null;
    this.engineFilter = null;
    this.pulseTimer = 0;
    this.oscA = null;
    this.oscB = null;
    this.oscSub = null;
    this.oscGain = null;

    // Noise buffer shared across wind, rain, water, gravel, thunder
    this.noiseBuffer = null;

    // Ambient loops
    this.windGain = null;
    this.windFilter = null;
    this.rainGain = null;
    this.rainFilter = null;
    this.surfaceGain = null;
    this.surfaceFilter = null;
    this.waterGain = null;
    this.lastPop = 0;
    this.hailTimer = 0;
    this.prevThrottle = 0;
  }

  ensureInit() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();

    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.72;
    this.master.connect(this.ctx.destination);

    // Build 3-second stereo white noise buffer
    const len = this.ctx.sampleRate * 3;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Continuous motorcycle drone/resonance layer (paired with crank pulses for realism!)
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 500;
    this.engineFilter.Q.value = 3.2;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);

    this.oscGain = this.ctx.createGain();
    this.oscGain.gain.value = 0.35;
    this.oscGain.connect(this.engineFilter);

    this.oscA = this.ctx.createOscillator();
    this.oscA.type = 'sawtooth';
    this.oscA.frequency.value = 45;
    this.oscA.connect(this.oscGain);
    this.oscA.start();

    this.oscB = this.ctx.createOscillator();
    this.oscB.type = 'triangle';
    this.oscB.frequency.value = 90;
    const gB = this.ctx.createGain();
    gB.gain.value = 0.45;
    this.oscB.connect(gB);
    gB.connect(this.oscGain);
    this.oscB.start();

    this.oscSub = this.ctx.createOscillator();
    this.oscSub.type = 'sine';
    this.oscSub.frequency.value = 28;
    const gSub = this.ctx.createGain();
    gSub.gain.value = 0.68;
    this.oscSub.connect(gSub);
    gSub.connect(this.oscGain);
    this.oscSub.start();

    // Helper for looping noise beds
    const makeNoiseLoop = (filterType, freq, q = 1.0) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filt = this.ctx.createBiquadFilter();
      filt.type = filterType;
      filt.frequency.value = freq;
      filt.Q.value = q;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(filt);
      filt.connect(gain);
      gain.connect(this.master);
      src.start();
      return { filt, gain };
    };

    const wind = makeNoiseLoop('bandpass', 420, 1.3);
    this.windFilter = wind.filt;
    this.windGain = wind.gain;

    const rain = makeNoiseLoop('bandpass', 2400, 0.7);
    this.rainFilter = rain.filt;
    this.rainGain = rain.gain;

    const surface = makeNoiseLoop('bandpass', 850, 0.9);
    this.surfaceFilter = surface.filt;
    this.surfaceGain = surface.gain;

    const water = makeNoiseLoop('lowpass', 950, 0.6);
    this.waterGain = water.gain;

    // Deep airbox intake rush layer (gives real throttle growl!)
    const intake = makeNoiseLoop('bandpass', 620, 2.1);
    this.intakeFilter = intake.filt;
    this.intakeGain = intake.gain;

    // Subtle high-RPM straight-cut transmission / clutch whine
    this.whineOsc = this.ctx.createOscillator();
    this.whineOsc.type = 'sine';
    this.whineOsc.frequency.value = 320;
    this.whineGain = this.ctx.createGain();
    this.whineGain.gain.value = 0;
    this.whineOsc.connect(this.whineGain);
    this.whineGain.connect(this.master);
    this.whineOsc.start();

    this.running = true;
  }

  setBike(bikeSpec) {
    this.bikeAudio = bikeSpec.audio;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.06);
    }
  }

  playStarter() {
    this.ensureInit();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    // Electric crank-crank-VROOM!
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.linearRampToValueAtTime(145, now + 0.14);
    osc.frequency.linearRampToValueAtTime(108, now + 0.24);
    osc.frequency.linearRampToValueAtTime(175, now + 0.42);
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 340;
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  playExhaustPulse(rpmNorm, throttle) {
    if (!this.ctx || !this.bikeAudio || this.muted) return;
    const now = this.ctx.currentTime;
    const cfg = this.bikeAudio;
    const pOsc = this.ctx.createOscillator();
    const pGain = this.ctx.createGain();
    const pFilt = this.ctx.createBiquadFilter();

    pOsc.type = cfg.type === 'sport_twin' ? 'sawtooth' : 'triangle';
    const basePitch = cfg.baseFreq * (1.25 + rpmNorm * 2.55);
    pOsc.frequency.setValueAtTime(basePitch * 1.35, now);
    pOsc.frequency.exponentialRampToValueAtTime(Math.max(24, basePitch * 0.65), now + 0.075);

    pFilt.type = 'lowpass';
    pFilt.frequency.value = cfg.exhaustCutoff * (0.65 + rpmNorm * 1.45 + throttle * 0.55);

    const amp = (0.14 + throttle * 0.18) * cfg.rumble;
    pGain.gain.setValueAtTime(0.001, now);
    pGain.gain.linearRampToValueAtTime(amp, now + 0.006);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    pOsc.connect(pFilt);
    pFilt.connect(pGain);
    pGain.connect(this.master);
    pOsc.start(now);
    pOsc.stop(now + 0.09);
  }

  playExhaustPop() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 320 + Math.random() * 280;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(now, Math.random() * 2, 0.11);
  }

  playGearShift() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.06);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playHorn() {
    this.ensureInit();
    if (!this.ctx || !this.bikeAudio || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = this.bikeAudio.hornFreqs || [340, 425];

    // Himalayan cliff echo effect (original + two decaying reflections!)
    const echoes = [
      { delay: 0, vol: 0.28 },
      { delay: 0.34, vol: 0.10 },
      { delay: 0.72, vol: 0.04 },
    ];
    for (const echo of echoes) {
      for (const f of freqs) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const filt = this.ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + echo.delay);
        filt.type = 'bandpass';
        filt.frequency.value = f * 2.1;
        filt.Q.value = 2.0;
        g.gain.setValueAtTime(0.0001, now + echo.delay);
        g.gain.linearRampToValueAtTime(echo.vol, now + echo.delay + 0.025);
        g.gain.setValueAtTime(echo.vol, now + echo.delay + 0.28);
        g.gain.exponentialRampToValueAtTime(0.0001, now + echo.delay + 0.36);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        osc.start(now + echo.delay);
        osc.stop(now + echo.delay + 0.38);
      }
    }
  }

  playThunder() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(220, now);
    filt.frequency.exponentialRampToValueAtTime(55, now + 2.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 3.2);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 3.3);
  }

  playPassChime() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    // Resonant Tibetan singing bowl chord
    for (const [freq, amp] of [[256, 0.18], [512, 0.09], [768, 0.05]]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 3.4);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 3.5);
    }
  }

  playHailPing() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400 + Math.random() * 1400, now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playCountdownBeep(isGo = false) {
    this.ensureInit();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isGo ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    if (isGo) osc.frequency.exponentialRampToValueAtTime(1180, now + 0.25);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(isGo ? 0.28 : 0.2, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.42 : 0.2));
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + (isGo ? 0.45 : 0.22));
  }

  playWhoosh() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 1.6;
    filt.frequency.setValueAtTime(320, now);
    filt.frequency.exponentialRampToValueAtTime(1600, now + 0.14);
    filt.frequency.exponentialRampToValueAtTime(280, now + 0.36);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(now, Math.random(), 0.4);
  }

  update({ dt, rpm, redline, throttle, speedKmh, surface, weather, crosswind, riding }) {
    if (!this.ctx || !this.running || !this.bikeAudio) return;
    const now = this.ctx.currentTime;
    const cfg = this.bikeAudio;
    const rpmNorm = Math.max(0, Math.min(1.1, rpm / Math.max(1000, redline)));

    // Continuous harmonic engine tone
    const baseHz = cfg.baseFreq * (0.95 + rpmNorm * 3.15);
    this.oscA.frequency.setTargetAtTime(baseHz * cfg.cylinders, now, 0.04);
    this.oscB.frequency.setTargetAtTime(baseHz * cfg.cylinders * 2.0, now, 0.04);
    this.oscSub.frequency.setTargetAtTime(baseHz * 0.55, now, 0.04);
    this.engineFilter.frequency.setTargetAtTime(cfg.exhaustCutoff * (0.6 + rpmNorm * 1.9 + throttle * 0.6), now, 0.05);

    const engVol = riding ? (0.16 + throttle * 0.18 + rpmNorm * 0.14) : 0.06;
    this.engineGain.gain.setTargetAtTime(engVol, now, 0.05);

    if (this.intakeGain) {
      this.intakeGain.gain.setTargetAtTime(riding ? throttle * (0.04 + rpmNorm * 0.11) : 0, now, 0.08);
      this.intakeFilter.frequency.setTargetAtTime(420 + rpmNorm * 980, now, 0.08);
    }
    if (this.whineOsc && this.whineGain) {
      this.whineOsc.frequency.setTargetAtTime(220 + rpmNorm * 880, now, 0.05);
      this.whineGain.gain.setTargetAtTime(riding ? Math.max(0, rpmNorm - 0.35) * 0.028 : 0, now, 0.08);
    }

    // Real crank-angle exhaust pulses (slow thump on single-cylinder, rapid howl on twin!)
    const pulsesPerSec = Math.max(4, (rpm / 60) * 0.5 * cfg.cylinders);
    this.pulseTimer += dt;
    const interval = 1 / pulsesPerSec;
    if (this.pulseTimer >= interval) {
      this.pulseTimer %= interval;
      if (riding || Math.random() < 0.85) {
        this.playExhaustPulse(rpmNorm, riding ? throttle : 0.05);
      }
    }

    // Authentic exhaust pop / crackle when chopping throttle at high RPM!
    if (this.prevThrottle > 0.6 && throttle < 0.15 && rpmNorm > 0.42 && now - this.lastPop > 0.25) {
      if (Math.random() < cfg.popProb) {
        this.playExhaustPop();
        this.lastPop = now;
      }
    }
    this.prevThrottle = throttle;

    // High-altitude rushing wind & crosswind gusts
    const windAmt = Math.min(1, (speedKmh / 140) * 0.72 + (Math.abs(crosswind) / 14) * 0.52);
    this.windGain.gain.setTargetAtTime(riding ? 0.05 + windAmt * 0.34 : 0.05 + (Math.abs(crosswind) / 18) * 0.16, now, 0.12);
    this.windFilter.frequency.setTargetAtTime(280 + windAmt * 880, now, 0.12);

    // Weather precipitation audio
    let rainVol = 0;
    if (weather === 'rain') rainVol = 0.28;
    else if (weather === 'hail') rainVol = 0.22;
    else if (weather === 'snow') rainVol = 0.09;
    this.rainGain.gain.setTargetAtTime(rainVol, now, 0.2);
    this.rainFilter.frequency.setTargetAtTime(weather === 'snow' ? 680 : weather === 'hail' ? 3200 : 2200, now, 0.2);

    if (weather === 'hail' && Math.random() < dt * 7.5) {
      this.playHailPing();
    }

    // Surface-specific tire & splash audio
    const speedFactor = riding ? Math.min(1, speedKmh / 75) : 0;
    if (surface === 'water') {
      this.waterGain.gain.setTargetAtTime(0.08 + speedFactor * 0.48, now, 0.08);
      this.surfaceGain.gain.setTargetAtTime(0.04 + speedFactor * 0.16, now, 0.1);
      this.surfaceFilter.frequency.setTargetAtTime(700, now, 0.1);
    } else if (surface === 'gravel' || surface === 'rockfall' || surface === 'cracked') {
      this.waterGain.gain.setTargetAtTime(0, now, 0.12);
      this.surfaceGain.gain.setTargetAtTime(speedFactor * 0.24, now, 0.08);
      this.surfaceFilter.frequency.setTargetAtTime(1150, now, 0.1);
    } else if (surface === 'slush') {
      this.waterGain.gain.setTargetAtTime(speedFactor * 0.14, now, 0.1);
      this.surfaceGain.gain.setTargetAtTime(speedFactor * 0.20, now, 0.08);
      this.surfaceFilter.frequency.setTargetAtTime(520, now, 0.1);
    } else if (surface === 'ice' || surface === 'sand') {
      this.waterGain.gain.setTargetAtTime(0, now, 0.12);
      this.surfaceGain.gain.setTargetAtTime(speedFactor * 0.14, now, 0.08);
      this.surfaceFilter.frequency.setTargetAtTime(surface === 'ice' ? 2400 : 880, now, 0.1);
    } else {
      this.waterGain.gain.setTargetAtTime(0, now, 0.12);
      this.surfaceGain.gain.setTargetAtTime(speedFactor * 0.05, now, 0.12);
      this.surfaceFilter.frequency.setTargetAtTime(420, now, 0.12);
    }
  }
}
