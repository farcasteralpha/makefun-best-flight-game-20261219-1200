// Sound: a little WebAudio engine hum, wind, chimes and thuds, all made
// in code — no audio files. Starts on the first user gesture; M mutes.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 62;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null) {
    if (muted || !ensure()) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  }

  return {
    unlock() { if (!muted) ensure(); },
    setEngine(speedRatio, flying) {
      if (!ctx || !engineGain) return;
      const target = muted || !flying ? 0 : 0.028 + speedRatio * 0.05;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engineOsc.frequency.setTargetAtTime(54 + speedRatio * 66, ctx.currentTime, 0.12);
    },
    ring(combo) { tone(660 + combo * 70, 0.35, 'sine', 0.18); tone(990 + combo * 70, 0.5, 'sine', 0.1); },
    drop() { tone(520, 0.4, 'triangle', 0.12, 180); },
    delivered() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.15), i * 90)); },
    thud() { tone(90, 0.3, 'square', 0.16, 45); },
    alarm() { tone(880, 0.16, 'square', 0.07); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.55, 'triangle', 0.16), i * 130)); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    get muted() { return muted; },
  };
}
