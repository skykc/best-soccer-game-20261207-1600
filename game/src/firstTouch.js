// firstTouch.js — sentuhan pertama menentukan apakah umpan jadi serangan
// atau jadi bola liar. Kualitasnya dihitung dari skill pemain, kecepatan bola
// yang datang, stamina, dan grip cuaca — lalu dipakai world.js untuk
// memutuskan seberapa jauh bola memantul dari kaki penerima.

import { clamp } from './config.js';
import { gripFor } from './weatherGrip.js';

// Skor sentuhan 0–100. 90+ = bola menempel, 60–89 = terkendali, <60 = memantul.
export function firstTouchQuality(player, incomingSpeed, condition) {
  const skill = (player.pass + player.pace) / 2;
  const speedPenalty = clamp(incomingSpeed / 12, 0, 30);
  const staminaBonus = clamp(player.stamina, 0, 100) * 0.12;
  const gripPenalty = (1 - gripFor(condition)) * 22;
  return clamp(skill - speedPenalty + staminaBonus - gripPenalty, 5, 99);
}

// Jarak pantul (px) setelah menerima bola — makin buruk sentuhan, makin jauh.
export function touchBounce(quality) {
  if (quality >= 90) return 2;
  if (quality >= 75) return 7;
  if (quality >= 60) return 16;
  return 30;
}

// Label yang tampil di atas pemain saat menerima umpan terobosan.
export function touchLabel(quality) {
  if (quality >= 90) return 'MENEMPEL';
  if (quality >= 75) return 'TERKENDALI';
  if (quality >= 60) return 'GOYANG';
  return 'LIAR!';
}
