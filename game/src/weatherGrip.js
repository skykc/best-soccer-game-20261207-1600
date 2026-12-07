// weatherGrip.js — cuaca mengubah cengkeraman lapangan dan laju bola.
// Satu-satunya modul yang tahu soal cuaca: modul lain hanya bertanya
// "berapa grip sekarang" dan "berapa cepat bola meluncur".

import { WEATHER, clamp } from './config.js';

// Grip efektif lapangan: 1.0 kering, 0.82 hujan, 0.94 malam.
export function gripFor(condition) {
  const w = WEATHER[condition] || WEATHER.kering;
  return w.grip;
}

// Pengali kecepatan bola pada kondisi ini.
export function ballSpeedFor(condition) {
  const w = WEATHER[condition] || WEATHER.kering;
  return w.ballSpeed;
}

// Gesekan bola per detik: makin rendah grip, makin jauh bola menggelinding
// (lapangan basah licin) tapi makin lambat akselerasi awalnya.
export function ballFriction(condition) {
  return 150 * gripFor(condition) + 40;
}

// Kecepatan lari pemain dikali grip: hujan membuat semua orang sedikit
// lebih lambat dan lebih sering terpeleset pada sentuhan pertama.
export function runFactor(condition, stamina01) {
  const g = gripFor(condition);
  return clamp(0.55 + 0.45 * g, 0, 1) * (0.72 + 0.28 * stamina01);
}

// Teks yang tampil di HUD saat kondisi berubah — juri membaca angkanya.
export function weatherCallout(condition) {
  const w = WEATHER[condition] || WEATHER.kering;
  return `${w.label} — ${w.note}`;
}

// Hujan: posisi tetesan untuk render (deterministis dari seed & waktu).
export function rainDrops(seed, t, count, w, h) {
  const drops = [];
  for (let i = 0; i < count; i++) {
    const x = ((seed * 7919 + i * 173) % 1280 + t * 260 + i * 37) % w;
    const y = ((seed * 104729 + i * 331) % 720 + t * 520) % h;
    drops.push({ x, y, len: 9 + (i % 3) * 4 });
  }
  return drops;
}
