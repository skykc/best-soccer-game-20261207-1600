// audio.js — semua suara disintesis WebAudio, tanpa file.
// Peluit (dua nada), tendangan (dentum rendah), dan chant penonton saat gol
// (paduan osilator + noise yang naik-turun). Tidak ada network, tidak ada aset.

let ctx = null;
let chantNodes = null;

export function ensureAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { /* tanpa audio pun game tetap jalan */ }
  return ctx;
}

function tone(freq, dur, type, gain, when = 0) {
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  } catch { /* abaikan */ }
}

export function whistle(times = 1) {
  ensureAudio();
  for (let i = 0; i < times; i++) {
    tone(2350, 0.28, 'square', 0.06, i * 0.4);
    tone(2480, 0.28, 'square', 0.04, i * 0.4);
  }
}

export function kickThump(power = 60) {
  ensureAudio();
  tone(90 + power, 0.14, 'sine', 0.16);
  tone(55, 0.1, 'triangle', 0.1);
}

export function crowdGasp() {
  ensureAudio();
  if (!ctx) return;
  try {
    const dur = 0.7;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = 0.1;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start();
  } catch { /* abaikan */ }
}

export function startChant() {
  ensureAudio();
  if (!ctx || chantNodes) return;
  try {
    const g = ctx.createGain(); g.gain.value = 0.0;
    g.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 0.4);
    g.connect(ctx.destination);
    const oscs = [196, 246.9, 293.7, 392].map((f, i) => {
      const o = ctx.createOscillator();
      o.type = i < 2 ? 'sawtooth' : 'triangle';
      o.frequency.value = f;
      o.detune.value = (i - 1.5) * 6;
      o.connect(g); o.start();
      return o;
    });
    chantNodes = { g, oscs };
    const lfo = ctx.createOscillator(); lfo.frequency.value = 2.2;
    const lg = ctx.createGain(); lg.gain.value = 0.03;
    lfo.connect(lg).connect(g.gain); lfo.start();
    chantNodes.lfo = lfo;
  } catch { /* abaikan */ }
}

export function stopChant() {
  if (!chantNodes) return;
  try {
    const { g, oscs, lfo } = chantNodes;
    g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
    setTimeout(() => { oscs.forEach((o) => { try { o.stop(); } catch {} }); try { lfo.stop(); } catch {} }, 900);
  } catch { /* abaikan */ }
  chantNodes = null;
}
