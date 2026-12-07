// offsideTrap.js — garis offside dan jebakan offside.
// Aturan yang dipakai game: penyerang offside bila ia menerima bola di depan
// bek terakhir lawan (tidak termasuk kiper) saat umpan dimainkan. Bek bisa
// "menjebak": saat lawan bersiap mengumpan terobosan, garis pertahanan maju
// serentak 30 px — penyerang yang tadinya onside tiba-tiba offside.

import { PITCH } from './config.js';

// Posisi x bek terakhir lawan (bek lapangan paling belakang, bukan kiper),
// dilihat dari arah serangan `direction` (+1 menyerang ke kanan, -1 ke kiri).
export function lastDefenderX(defenders, direction) {
  const field = defenders.filter((d) => d.pos !== 'GK');
  if (!field.length) return direction === 1 ? PITCH.left : PITCH.right;
  return direction === 1
    ? Math.min(...field.map((d) => d.x))
    : Math.max(...field.map((d) => d.x));
}

// Apakah penerima offside pada posisi (x) saat umpan dimainkan?
export function isOffside(receiverX, defenders, direction) {
  const line = lastDefenderX(defenders, direction);
  if (direction === 1) return receiverX > line + 2;
  return receiverX < line - 2;
}

// Jebakan offside: seluruh garis pertahanan maju `step` px serentak.
// Mengembalikan posisi garis baru (untuk banner "TRAP!").
export function springTrap(defenders, direction, step = 30) {
  for (const d of defenders) {
    if (d.pos === 'GK') continue;
    d.x += direction * step;
    d.trapFlash = 1.2;
  }
  return lastDefenderX(defenders, direction);
}

// Apakah momen ini tepat untuk menjebak? Lawan menguasai bola di sepertiga
// tengah dan penyerang kita sudah berada di garis pertahanan mereka.
export function trapMoment(ballX, attackers, defenders, direction) {
  const mid = direction === 1 ? ballX > PITCH.centerX - 120 : ballX < PITCH.centerX + 120;
  if (!mid) return false;
  const line = lastDefenderX(defenders, direction);
  return attackers.some((a) => direction === 1 ? a.x > line - 40 : a.x < line + 40);
}
