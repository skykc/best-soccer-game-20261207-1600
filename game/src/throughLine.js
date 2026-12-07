// throughLine.js — THE THROUGH LINE, mekanik bernama game ini.
// Idenya: jangan umpan KE kaki rekan — umpan ke RUANG di depannya, saat ia
// berlari menembus garis pertahanan. Bila penerima sampai duluan dan onside,
// garis pertahanan "pecah": tim mendapat keunggulan waktu yang diukur dalam
// detik (+2.4s dst.) dan penghitung THROUGH bertambah. Bila lawan memotong
// atau penerima offside, garis "terpotong" (LINE CUT).
//
// Payoff yang tampil di layar:
//   "LINE BROKEN +2.4s"  — banner tengah saat terobosan berhasil
//   "THROUGH ×3"         — penghitung di scoreboard & layar hasil
//   "LINE CUT"           — saat dipotong lawan
//   "+2.4s"              — keunggulan waktu vs bek terdekat penerima

import { clamp, dist } from './config.js';
import { laneOpenness } from './passLane.js';

// Cari pelari terbaik untuk umpan terobosan: rekan yang bergerak maju ke ruang
// kosong di depan garis pertahanan lawan. Mengembalikan { runner, lead } atau
// null bila tidak ada ruang yang layak.
export function pickThroughRunner(passer, mates, opponents, direction) {
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === passer || m.pos === 'GK') continue;
    // Ruang di depan pelari (searah serangan) harus kosong.
    const aheadX = m.x + direction * 55;
    const aheadY = m.y;
    let nearestFoe = Infinity;
    for (const o of opponents) {
      if (o.pos === 'GK') continue;
      nearestFoe = Math.min(nearestFoe, dist(aheadX, aheadY, o.x, o.y));
    }
    const forward = direction * (m.x - passer.x);
    if (forward < -10) continue; // pelari harus di depan pengumpan
    const open = laneOpenness(passer, { x: aheadX, y: aheadY }, opponents);
    const score = nearestFoe * 0.9 + open * 0.6 + forward * 0.25;
    if (score > bestScore) { bestScore = score; best = { runner: m, lead: { x: aheadX, y: aheadY }, space: nearestFoe }; }
  }
  return best;
}

// Titik umpan: 55 px di depan pelari, dikoreksi arah larinya supaya bola
// tiba saat ia sampai. Pelari sprint ~245 px/detik menempuh 55 px dalam
// 0,22 detik; bola 420 px/detik menempuh jarak pengumpan→titik dalam ~0,5
// detik — jadi penerima TIBA DULUAN dan menunggu bola, bukan mengejarnya
// dari belakang (yang mustahil karena bola lebih cepat darinya).
export function throughTarget(runner, direction) {
  const vx = runner.vx || 0, vy = runner.vy || 0;
  const speed = Math.hypot(vx, vy) || 1;
  return {
    x: runner.x + direction * 55 + (vx / speed) * 16,
    y: runner.y + (vy / speed) * 16,
  };
}

// Keunggulan waktu (detik) yang didapat saat garis pecah: selisih waktu tempuh
// bek terdekat vs penerima menuju titik umpan. Makin besar, makin bersih.
export function timeAdvantage(receiver, opponents, target, receiverSpeed) {
  const dRecv = dist(receiver.x, receiver.y, target.x, target.y);
  const tRecv = dRecv / Math.max(receiverSpeed, 60);
  let tFoe = Infinity;
  for (const o of opponents) {
    if (o.pos === 'GK') continue;
    const d = dist(o.x, o.y, target.x, target.y);
    tFoe = Math.min(tFoe, d / Math.max(o.speed || 150, 60));
  }
  return clamp(tFoe - tRecv, -1.5, 4.5);
}

// Nilai sebuah terobosan untuk tabel hasil: 0–100.
export function throughGrade(advantageSeconds, completed) {
  if (!completed) return 0;
  return clamp(Math.round(55 + advantageSeconds * 18), 0, 100);
}

// Teks banner saat garis pecah.
export function brokenBanner(advantageSeconds) {
  return `LINE BROKEN +${advantageSeconds.toFixed(1)}s`;
}
