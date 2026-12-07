// crowdRoar.js — penonton bereaksi saat bola melewati garis.
// Tribun bukan hiasan mati: tiap penonton punya fase; saat gol, gelombang
// (wave) merambat mengelilingi stadion, chant WebAudio naik, dan banner
// "GOOOL!" memenuhi layar. Kegembiraan mereda perlahan setelahnya.

import { clamp } from './config.js';

// Keadaan tribun: 0 tenang, 100 meledak.
export function createCrowd() {
  return { excitement: 18, wave: 0, waveActive: false, waveT: 0, chant: 0 };
}

// Gol! Picu gelombang + chant penuh.
export function triggerRoar(crowd) {
  crowd.excitement = 100;
  crowd.waveActive = true;
  crowd.waveT = 0;
  crowd.chant = 1;
  return crowd;
}

// Peluang bagus (tembakan membentur tiang / penyelamatan besar): riuh sedang.
export function triggerGasp(crowd, amount = 45) {
  crowd.excitement = clamp(crowd.excitement + amount, 0, 90);
  crowd.chant = Math.max(crowd.chant, 0.4);
  return crowd;
}

// Satu tick: gelombang merambat, kegembiraan mereda menuju 18.
export function tickCrowd(crowd, dt) {
  crowd.excitement = clamp(crowd.excitement - 9 * dt + 0, 18, 100);
  if (crowd.waveActive) {
    crowd.waveT += dt;
    crowd.wave = crowd.waveT * 2.4;
    if (crowd.waveT > 3.2) { crowd.waveActive = false; crowd.wave = 0; }
  }
  crowd.chant = clamp(crowd.chant - 0.25 * dt, 0, 1);
  return crowd;
}

// Ketinggian lompatan penonton ke-i di tribun (0–14 px) — gelombang memberi
// pola sinus yang merambat; kegembiraan memberi getar acak kecil.
export function fanJump(crowd, index, total, t) {
  const pos = index / total;
  let jump = 0;
  if (crowd.waveActive) {
    const d = Math.abs(((pos - crowd.wave) % 1 + 1) % 1 - 0.5);
    jump = Math.max(0, 14 * (1 - d * 4));
  }
  const buzz = crowd.excitement > 60 ? Math.sin(t * 9 + index * 1.7) * 2.5 : 0;
  return jump + Math.max(0, buzz);
}
