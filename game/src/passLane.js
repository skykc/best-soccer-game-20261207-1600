// passLane.js — apakah jalur umpan dari pengumpan ke penerima terbuka?
// Jalur dianggap terbuka bila tidak ada lawan dalam koridor sempit di
// sepanjang garis umpan. Modul ini dipakai umpan pendek (X) dan umpan
// terobosan (C): umpan ke jalur tertutup berisiko dipotong lawan.

import { clamp, dist } from './config.js';

// Jarak tegak lurus titik (px,py) ke segmen garis (x1,y1)-(x2,y2).
function pointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = clamp(t, 0, 1);
  return dist(px, py, x1 + t * dx, y1 + t * dy);
}

// Lawan yang berdiri di koridor umpan (dalam 26 px dari garis) + seberapa
// dekat ia ke garis. Mengembalikan lawan terdekat di jalur, atau null.
export function laneBlocker(from, to, opponents) {
  let worst = null;
  let worstD = Infinity;
  for (const o of opponents) {
    const d = pointToSegment(o.x, o.y, from.x, from.y, to.x, to.y);
    if (d < 26 && d < worstD) { worst = o; worstD = d; }
  }
  return worst ? { player: worst, clearance: worstD } : null;
}

// 0–100: 100 = jalur bersih total, 0 = lawan berdiri tepat di garis umpan.
export function laneOpenness(from, to, opponents) {
  const block = laneBlocker(from, to, opponents);
  if (!block) return 100;
  return clamp(Math.round((block.clearance / 26) * 100), 0, 99);
}

// Peluang umpan dipotong (0–1) dari keterbukaan jalur + jarak umpan.
export function interceptionRisk(from, to, opponents) {
  const open = laneOpenness(from, to, opponents);
  const d = dist(from.x, from.y, to.x, to.y);
  const distanceFactor = clamp(d / 700, 0.15, 1);
  return clamp((1 - open / 100) * distanceFactor, 0, 0.95);
}

// Pilih rekan terbaik untuk umpan pendek: paling terbuka + paling maju.
export function bestShortPassTarget(passer, mates, opponents) {
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === passer) continue;
    const open = laneOpenness(passer, m, opponents);
    const forward = passer.team === 'home' ? m.x - passer.x : passer.x - m.x;
    const score = open + clamp(forward / 4, -20, 40);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}
