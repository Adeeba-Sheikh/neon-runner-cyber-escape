// Procedural Web Audio API sound effects & synthwave music engine
// Works offline with zero external audio assets required.

const STORAGE_MUTE_KEY = 'neon_runner_muted';

class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = localStorage.getItem(STORAGE_MUTE_KEY) === 'true';
    this.musicPlaying = false;
    this.musicTimer = null;
    this.stepIndex = 0;
    this.intensity = 0; // 0..1 based on speed/boost
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.gain.value = 0.24;
      this.sfxGain.gain.value = 0.55;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyMuteState();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  applyMuteState() {
    if (!this.masterGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    localStorage.setItem(STORAGE_MUTE_KEY, String(this.muted));
    this.applyMuteState();
    return this.muted;
  }

  toggleMute() {
    this.ensureContext();
    return this.setMuted(!this.muted);
  }

  isMuted() {
    return this.muted;
  }

  setIntensity(val) {
    this.intensity = Math.max(0, Math.min(1, val));
  }

  // ---- SFX ----

  playFootstep() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125 + Math.random() * 20, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.055);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playLaneSwitch() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.07);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playJump() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.17);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playSlide() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;

    // Filtered noise burst for cyber slide
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.24);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.22);
    filter.Q.value = 2.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  playCoin(combo = 1) {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const pitchBoost = Math.min(combo - 1, 6) * 55;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';

    const baseFreq = 740 + pitchBoost;
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.setValueAtTime(baseFreq * 1.33, now + 0.055);
    osc2.frequency.setValueAtTime(baseFreq * 2, now);
    osc2.frequency.setValueAtTime(baseFreq * 2.66, now + 0.055);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.18);
    osc2.stop(now + 0.18);
  }

  playPowerup(type) {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const notes =
      type === 'shield'
        ? [392, 493.88, 587.33, 783.99]
        : type === 'magnet'
        ? [440, 554.37, 659.25, 880]
        : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  playShieldBreak() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.28);

    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  playCollision() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;

    // Low boom
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.46);

    // Impact noise
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.28);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
  }

  // ---- BACKGROUND SYNTHWAVE MUSIC ----

  startMusic() {
    if (!this.ensureContext()) return;
    if (this.musicPlaying) return;
    this.musicPlaying = true;
    this.stepIndex = 0;
    this.scheduleNextBeat();
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  scheduleNextBeat() {
    if (!this.musicPlaying || !this.ctx) return;

    const bpm = 126 + this.intensity * 18;
    const stepMs = (60 / bpm / 2) * 1000; // 8th-note pulse

    if (!this.muted && this.ctx.state === 'running') {
      this.playMusicStep(this.stepIndex);
    }

    this.stepIndex = (this.stepIndex + 1) % 32;
    this.musicTimer = setTimeout(() => this.scheduleNextBeat(), stepMs);
  }

  playMusicStep(step) {
    const now = this.ctx.currentTime;

    // Driving darksynth bass progression (A minor -> F -> C -> G)
    const bassNotes = [
      110.0, 110.0, 110.0, 110.0, 110.0, 110.0, 110.0, 110.0,
      87.31, 87.31, 87.31, 87.31, 87.31, 87.31, 87.31, 87.31,
      130.81, 130.81, 130.81, 130.81, 130.81, 130.81, 130.81, 130.81,
      98.0, 98.0, 98.0, 98.0, 98.0, 98.0, 123.47, 130.81
    ];

    const bassFreq = bassNotes[step];
    const bassOsc = this.ctx.createOscillator();
    const bassFilter = this.ctx.createBiquadFilter();
    const bassGain = this.ctx.createGain();

    bassOsc.type = 'sawtooth';
    bassOsc.frequency.setValueAtTime(bassFreq, now);
    bassFilter.type = 'lowpass';
    bassFilter.frequency.setValueAtTime(420 + this.intensity * 380, now);
    bassFilter.frequency.exponentialRampToValueAtTime(160, now + 0.14);

    bassGain.gain.setValueAtTime(step % 2 === 0 ? 0.28 : 0.16, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    bassOsc.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(this.musicGain);
    bassOsc.start(now);
    bassOsc.stop(now + 0.17);

    // Kick on quarter beats
    if (step % 2 === 0) {
      const kick = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(125, now);
      kick.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      kGain.gain.setValueAtTime(0.32, now);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      kick.connect(kGain);
      kGain.connect(this.musicGain);
      kick.start(now);
      kick.stop(now + 0.11);
    }

    // Neon arp lead on select steps
    const arpPattern = [440, 0, 523.25, 659.25, 587.33, 0, 523.25, 493.88];
    const arpFreq = arpPattern[step % 8];
    if (arpFreq > 0) {
      const arp = this.ctx.createOscillator();
      const aGain = this.ctx.createGain();
      arp.type = 'triangle';
      arp.frequency.setValueAtTime(arpFreq, now);
      aGain.gain.setValueAtTime(0.08 + this.intensity * 0.05, now);
      aGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      arp.connect(aGain);
      aGain.connect(this.musicGain);
      arp.start(now);
      arp.stop(now + 0.15);
    }
  }
}

export const soundManager = new SoundManager();
