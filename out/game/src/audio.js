let ctx = null;
let master = null;

function ensureCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function tone(freq, dur, type = 'sine', gain = 0.2, slide = 0, when = 0) {
  const ac = ensureCtx();
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freq + slide), t0 + dur);
  }
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function noiseBurst(dur, gain = 0.2, freq = 1200, when = 0) {
  const ac = ensureCtx();
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 1;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

export function sfxWater() {
  noiseBurst(0.18, 0.18, 900);
  tone(700, 0.2, 'sine', 0.12, -500);
}

export function sfxPlant() {
  tone(180, 0.12, 'sine', 0.2, 60);
  noiseBurst(0.08, 0.1, 500);
}

export function sfxHarvest() {
  const notes = [660, 830, 990];
  notes.forEach((f, i) => tone(f, 0.18, 'triangle', 0.15, 0, i * 0.08));
}

export function sfxCoin() {
  tone(880, 0.08, 'square', 0.08);
  tone(1320, 0.12, 'square', 0.08, 0, 0.08);
}

export function sfxError() {
  tone(120, 0.25, 'sawtooth', 0.12, -30);
}
