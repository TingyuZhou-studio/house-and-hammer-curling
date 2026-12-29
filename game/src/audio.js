// Sound, synthesised live with WebAudio — no audio files. A low ice rumble
// while a stone travels, a granite clack on contact scaled by the hit, the
// brush swishing while sweeping, and a soft two-note chime when an end is
// scored. Everything is created on the first user gesture.

let ctx = null;
let rumbleGain = null;
let brushGain = null;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();

  // Looping filtered noise: the stone on pebbled ice.
  const noise = makeNoiseSource();
  const rumbleFilter = ctx.createBiquadFilter();
  rumbleFilter.type = 'lowpass';
  rumbleFilter.frequency.value = 320;
  rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0;
  noise.connect(rumbleFilter).connect(rumbleGain).connect(ctx.destination);
  noise.start();

  // Brighter noise band for the brush.
  const brushNoise = makeNoiseSource();
  const brushFilter = ctx.createBiquadFilter();
  brushFilter.type = 'bandpass';
  brushFilter.frequency.value = 2400;
  brushFilter.Q.value = 0.7;
  brushGain = ctx.createGain();
  brushGain.gain.value = 0;
  brushNoise.connect(brushFilter).connect(brushGain).connect(ctx.destination);
  brushNoise.start();
}

function makeNoiseSource() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  return src;
}

// speed 0..1 of the fastest travelling stone; brush 0..1 sweeping effort.
export function setTravelSound(speed, brush) {
  if (!ctx) return;
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(Math.min(0.16, speed * 0.18), t, 0.08);
  brushGain.gain.setTargetAtTime(brush * 0.05, t, 0.05);
}

export function clack(strength) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + strength * 900, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.05 + strength * 0.22, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.14);
  // A short noise tick on top, like granite kissing granite.
  const tick = makeNoiseSource();
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 3200;
  const tickGain = ctx.createGain();
  tickGain.gain.setValueAtTime(strength * 0.12, t);
  tickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  tick.connect(hp).connect(tickGain).connect(ctx.destination);
  tick.start(t);
  tick.stop(t + 0.06);
}

export function releaseWhoosh() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = makeNoiseSource();
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(500, t);
  bp.frequency.exponentialRampToValueAtTime(1500, t + 0.25);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.07, t + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  src.connect(bp).connect(gain).connect(ctx.destination);
  src.start(t);
  src.stop(t + 0.4);
}

export function endChime(won) {
  if (!ctx) return;
  const notes = won ? [523.25, 783.99] : [392, 329.63];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.16;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.75);
  });
}
