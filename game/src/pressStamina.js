// pressStamina.js — menekan (pressing) dan sprint menguras stamina.
// Aturannya sederhana dan terlihat: tiap pemain punya tangki 0–100.
// Sprint menguras 14/detik, pressing menguras 9/detik, jalan memulihkan 6/detik.
// Di bawah 30 stamina, pemain melambat dan sentuhan pertamanya memburuk —
// jadi menekan membabi buta menghukum tim sendiri di menit akhir.

import { clamp } from './config.js';

export const DRAIN = { sprint: 14, press: 9, jog: 2 };
export const REGEN = { walk: 6, idle: 9 };

// Satu tick stamina untuk seorang pemain. `mode` adalah 'sprint' | 'press' |
// 'jog' | 'walk' | 'idle'. Mengembalikan stamina baru (0–100).
export function tickStamina(player, mode, dt) {
  let s = player.stamina;
  if (mode === 'sprint') s -= DRAIN.sprint * dt;
  else if (mode === 'press') s -= DRAIN.press * dt;
  else if (mode === 'jog') s -= DRAIN.jog * dt;
  else if (mode === 'walk') s += REGEN.walk * dt;
  else s += REGEN.idle * dt;
  player.stamina = clamp(s, 0, 100);
  return player.stamina;
}

// Faktor kecepatan dari stamina: 100 → 1.00, 50 → 0.86, 0 → 0.72.
export function speedFromStamina(stamina) {
  return 0.72 + 0.28 * clamp(stamina, 0, 100) / 100;
}

// Apakah pemain ini kelelahan (HUD menampilkan bar merah + "LELAH")?
export function isExhausted(player) {
  return player.stamina < 30;
}

// Tekanan tim: rata-rata stamina tim lawan yang sedang menekan, dipakai HUD
// untuk menunjukkan seberapa keras pressing berjalan.
export function teamPressLevel(team) {
  if (!team.length) return 0;
  const pressing = team.filter((p) => p.role === 'pressing').length;
  return pressing / team.length;
}

// Rata-rata stamina satu tim (0–100) untuk strip footer.
export function teamStamina(team) {
  if (!team.length) return 0;
  return team.reduce((sum, p) => sum + p.stamina, 0) / team.length;
}
