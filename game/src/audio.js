// Synthesized sound effects with the Web Audio API. One job: tiny bleeps and
// booms made from oscillators, no audio files, no network. Everything is a
// no-op until the player first interacts, so the page never needs permission
// up front.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    try {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audio.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + duration);
      gain.gain.setValueAtTime(volume, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + duration);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  function noiseBurst(duration, volume) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    try {
      const length = Math.floor(audio.sampleRate * duration);
      const buffer = audio.createBuffer(1, length, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      gain.gain.setValueAtTime(volume, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(audio.destination);
      source.start();
    } catch {
      // Sound is garnish.
    }
  }

  return {
    ensure,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    start() {
      tone(392, 0.12, 'triangle', 0.16);
      setTimeout(() => tone(523, 0.14, 'triangle', 0.16), 90);
    },
    catchShard(combo) {
      // Pitch climbs with the combo: the streak sounds better the longer it runs.
      const base = 520 + Math.min(combo, 8) * 55;
      tone(base, 0.1, 'sine', 0.18, base * 1.5);
    },
    comboLost() {
      tone(300, 0.18, 'sawtooth', 0.08, 140);
    },
    nearMiss() {
      tone(880, 0.08, 'sine', 0.12, 1320);
    },
    meteorHit() {
      noiseBurst(0.28, 0.3);
      tone(110, 0.35, 'sawtooth', 0.2, 45);
    },
    waveUp() {
      tone(440, 0.1, 'triangle', 0.15);
      setTimeout(() => tone(587, 0.1, 'triangle', 0.15), 100);
      setTimeout(() => tone(880, 0.16, 'triangle', 0.15), 200);
    },
    waveClear() {
      tone(523, 0.1, 'triangle', 0.15);
      setTimeout(() => tone(659, 0.1, 'triangle', 0.15), 90);
      setTimeout(() => tone(784, 0.1, 'triangle', 0.15), 180);
      setTimeout(() => tone(1047, 0.2, 'triangle', 0.16), 270);
    },
    dash() {
      tone(300, 0.16, 'sine', 0.14, 980);
      noiseBurst(0.12, 0.08);
    },
    bomb() {
      noiseBurst(0.5, 0.38);
      tone(90, 0.5, 'sawtooth', 0.22, 32);
      setTimeout(() => tone(660, 0.12, 'sine', 0.1, 990), 60);
    },
    gameOver() {
      tone(392, 0.22, 'triangle', 0.16, 370);
      setTimeout(() => tone(311, 0.22, 'triangle', 0.16, 294), 200);
      setTimeout(() => tone(233, 0.5, 'triangle', 0.16, 110), 400);
    },
  };
}
