// Tiny WebAudio synth for VERDANT: every sound is made here, no audio files.
// plant is a soft blip, water a falling patter, harvest a chime, coins a
// ding, sleep a short lullaby arpeggio, and a denied action a low thud.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function patter() {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * 0.28);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    // Deterministic patter: a fixed-seed generator, not Math.random, so the
    // sound is the same every run and the game stays reproducible.
    let a = 1234;
    for (let i = 0; i < len; i += 1) {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      const u = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      data[i] = (u * 2 - 1) * (1 - i / len) * 0.5;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    const g = c.createGain();
    g.gain.value = 0.25;
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start();
  }

  return {
    unlock() {
      ensure();
    },
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
    plant() {
      tone(420, 0.12, 'sine', 0.16, 0, 640);
    },
    water() {
      patter();
      tone(300, 0.2, 'sine', 0.08, 0.02, 180);
    },
    harvest() {
      tone(660, 0.1, 'triangle', 0.16);
      tone(880, 0.16, 'triangle', 0.16, 0.08);
    },
    coin() {
      tone(1180, 0.09, 'square', 0.07);
      tone(1560, 0.14, 'square', 0.07, 0.07);
    },
    sleep() {
      tone(523, 0.16, 'sine', 0.12);
      tone(659, 0.16, 'sine', 0.12, 0.14);
      tone(784, 0.24, 'sine', 0.12, 0.28);
    },
    denied() {
      tone(140, 0.14, 'sawtooth', 0.1, 0, 90);
    },
  };
}
