// curlShot.js — tembakan melengkung yang meninggi.
// Tembakan punya tiga angka: power (0–100, dari berapa lama tombol ditahan
// atau seberapa jauh klik dari gawang), arah, dan curl (lengkungan lateral).
// Bola naik (sumbu z) mengikuti busur: naik cepat, memuncak di tengah jalan,
// lalu turun ke gawang — itulah "tembakan yang meninggi" yang dilihat juri.

import { clamp, dist } from './config.js';

// Kecepatan awal bola dari power: 260 px/detik (pelan) sampai 780 (keras).
export function shotSpeed(power) {
  return 260 + clamp(power, 0, 100) * 5.2;
}

// Tinggi puncak busur (px layar): tembakan keras naik lebih tinggi.
export function shotArcHeight(power, distance) {
  return clamp(26 + power * 0.55 + distance * 0.02, 26, 110);
}

// Lengkungan lateral total (px) selama bola terbang: curl -1..1.
export function shotCurlOffset(curl, distance) {
  return clamp(curl, -1, 1) * clamp(distance * 0.22, 0, 90);
}

// Akurasi: makin besar power, makin besar simpangan dari titik bidik.
// Stamina rendah memperbesar simpangan.
export function shotSpread(power, stamina) {
  const base = 4 + power * 0.22;
  const tired = clamp((60 - stamina) / 60, 0, 1) * 14;
  return base + tired;
}

// Apakah tembakan ini gol? Bola mencapai garis gawang dalam lebar gawang
// dan di bawah mistar (z < 46) — kiper bisa menepis bila ia sampai duluan.
export function shotOnTarget(ballX, ballY, ballZ, goalY, goalHalf) {
  const insidePosts = Math.abs(ballY - goalY) <= goalHalf - 4;
  const underBar = ballZ < 46;
  return insidePosts && underBar;
}

// Titik bidik dari klik mouse: arah dari penembak ke titik klik, dijepit ke
// dalam gawang supaya tembakan tidak melenceng keluar lapangan.
export function aimPoint(shooter, clickX, clickY, goalX, goalY, goalHalf) {
  const d = dist(shooter.x, shooter.y, clickX, clickY);
  const t = clamp(d / 500, 0.25, 1);
  return { x: goalX, y: clamp(clickY, goalY - goalHalf + 10, goalY + goalHalf - 10), power: Math.round(t * 100) };
}
