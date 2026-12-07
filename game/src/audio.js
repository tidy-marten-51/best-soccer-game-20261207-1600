// Aurora Cup — every sound is synthesized with WebAudio: a kick thump, a
// referee's whistle and a crowd cheer made of filtered noise. No audio files,
// and nothing plays until the player first presses a key or clicks, so the
// browser's autoplay rules stay happy.

export function createSoundBank() {
  const bank = {
    ctx: null,
    muted: false,
    // Lazily create the context on the first user gesture.
    ensure() {
      if (!bank.ctx) {
        try {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          bank.ctx = new Ctor();
        } catch {
          bank.ctx = null;
        }
      }
      if (bank.ctx && bank.ctx.state === 'suspended') bank.ctx.resume();
      return bank.ctx;
    },
    toggleMute() {
      bank.muted = !bank.muted;
      return bank.muted;
    },
    // A short low thump: a sine that drops from 160 Hz to 60 Hz.
    kick(hard) {
      const ctx = bank.ctx;
      if (!ctx || bank.muted) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hard ? 170 : 130, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);
      gain.gain.setValueAtTime(hard ? 0.5 : 0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    },
    // A whistle: two peeps of a bright square wave through a band-pass.
    whistle(long) {
      const ctx = bank.ctx;
      if (!ctx || bank.muted) return;
      const now = ctx.currentTime;
      const peeps = long ? [0, 0.45, 0.9] : [0];
      for (const start of peeps) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'square';
        osc.frequency.value = 2350;
        filter.type = 'bandpass';
        filter.frequency.value = 2350;
        filter.Q.value = 8;
        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.exponentialRampToValueAtTime(0.12, now + start + 0.03);
        gain.gain.setValueAtTime(0.12, now + start + 0.28);
        gain.gain.exponentialRampToValueAtTime(0.001, now + start + 0.36);
        osc.connect(filter).connect(gain).connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + 0.4);
      }
    },
    // A cheer: a swell of white noise through a low-pass, louder on goals.
    cheer(big) {
      const ctx = bank.ctx;
      if (!ctx || bank.muted) return;
      const now = ctx.currentTime;
      const length = Math.floor(ctx.sampleRate * (big ? 2.4 : 0.9));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const swell = Math.min(1, i / (length * 0.15));
        const fade = 1 - i / length;
        data[i] = (Math.random() * 2 - 1) * swell * fade * (big ? 0.5 : 0.22);
      }
      const source = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      source.buffer = buffer;
      source.connect(filter).connect(ctx.destination);
      source.start(now);
    },
  };
  return bank;
}
