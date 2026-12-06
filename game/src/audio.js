// Tiny synthesised sounds, no audio files: every beep is an oscillator,
// started only after the player has pressed a key or clicked.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      ctx = new Audio();
    } catch {
      ctx = null;
    }
    return ctx;
  }
  function beep(freq, seconds, type, gain) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.06, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  }
  return {
    unlock() { ensure(); },
    setMuted(value) { muted = !!value; },
    click() { beep(660, 0.06, 'square', 0.04); },
    drill() { beep(110, 0.12, 'sawtooth', 0.03); },
    discovery() {
      beep(523, 0.12, 'sine', 0.07);
      setTimeout(() => beep(784, 0.2, 'sine', 0.07), 120);
    },
    deposit() {
      beep(392, 0.1, 'triangle', 0.07);
      setTimeout(() => beep(587, 0.16, 'triangle', 0.07), 100);
    },
  };
}
