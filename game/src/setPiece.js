// setPiece.js — bola mati: tendangan bebas, penalti, korner, tendangan gawang.
// Tiap situasi menata ulang pemain di posisi yang benar, memasang pagar hidup
// untuk tendangan bebas, lalu memberi pemain kendali penuh: arah dengan mouse,
// power dengan menahan Spasi, dan tembak dengan melepasnya.

import { PITCH, clamp } from './config.js';

// Jenis bola mati yang dikenal game.
export const SET_PIECES = ['freekick', 'penalty', 'corner', 'goalkick', 'kickoff'];

// Pagar hidup: 2–4 pemain lawan berdiri 90 px dari bola, sejajar garis gawang.
export function buildWall(defenders, ballX, ballY, count) {
  const wall = defenders.filter((d) => d.pos !== 'GK').slice(0, count);
  wall.forEach((d, i) => {
    const dir = ballX < PITCH.centerX ? 1 : -1;
    d.x = ballX + dir * 92;
    d.y = ballY + (i - (count - 1) / 2) * 30;
    d.wall = true;
  });
  return wall;
}

// Posisi awal tendangan bebas: dari titik pelanggaran, pengambil di belakang bola.
export function setupFreeKick(state, team, x, y) {
  state.setPiece = { kind: 'freekick', x, y, power: 0, aiming: true, team };
  const taker = state.controlled;
  taker.x = x - (team === 'home' ? 26 : -26);
  taker.y = y;
  const foes = team === 'home' ? state.away : state.home;
  buildWall(foes, x, y, 3);
  const gk = foes.find((p) => p.pos === 'GK');
  if (gk) { gk.x = team === 'home' ? PITCH.right - 14 : PITCH.left + 14; gk.y = PITCH.centerY; }
  return state.setPiece;
}

// Penalti: bola di titik putih, penendang 11 meter dari gawang.
export function setupPenalty(state, team) {
  const dir = team === 'home' ? 1 : -1;
  const x = dir === 1 ? PITCH.right - 150 : PITCH.left + 150;
  const y = PITCH.centerY;
  state.setPiece = { kind: 'penalty', x, y, power: 0, aiming: true, team };
  const taker = state.controlled;
  taker.x = x - dir * 30; taker.y = y;
  const foes = team === 'home' ? state.away : state.home;
  const gk = foes.find((p) => p.pos === 'GK');
  if (gk) { gk.x = dir === 1 ? PITCH.right - 12 : PITCH.left + 12; gk.y = PITCH.centerY; }
  return state.setPiece;
}

// Korner: bola di sudut, pengambil di dekatnya, kotak penalti diisi pemain.
export function setupCorner(state, team, top) {
  const dir = team === 'home' ? 1 : -1;
  const x = dir === 1 ? PITCH.right - 6 : PITCH.left + 6;
  const y = top ? PITCH.top + 6 : PITCH.bottom - 6;
  state.setPiece = { kind: 'corner', x, y, power: 0, aiming: true, team };
  const taker = state.controlled;
  taker.x = x - dir * 24; taker.y = y + (top ? 26 : -26);
  const boxX = dir === 1 ? PITCH.right - 170 : PITCH.left + 170;
  const mates = team === 'home' ? state.home : state.away;
  const foes = team === 'home' ? state.away : state.home;
  mates.forEach((m, i) => { if (m !== taker && m.pos !== 'GK') { m.x = boxX - dir * (i % 2) * 46; m.y = PITCH.centerY + (i - 2) * 44; } });
  foes.forEach((f, i) => { if (f.pos !== 'GK') { f.x = boxX - dir * 20 - dir * (i % 2) * 40; f.y = PITCH.centerY + (i - 2) * 48; } });
  return state.setPiece;
}

// Tendangan gawang: kiper memegang bola, lawan mundur ke luar kotak.
export function setupGoalKick(state, team) {
  const dir = team === 'home' ? 1 : -1;
  const x = dir === 1 ? PITCH.left + 40 : PITCH.right - 40;
  const y = PITCH.centerY;
  state.setPiece = { kind: 'goalkick', x, y, power: 0, aiming: true, team };
  const gk = (team === 'home' ? state.home : state.away).find((p) => p.pos === 'GK');
  if (gk) { gk.x = x; gk.y = y; state.controlled = gk; }
  return state.setPiece;
}

// Kick-off tengah setelah gol / awal babak: semua kembali ke formasi.
export function setupKickoff(state, team) {
  state.setPiece = null;
  return state.setPiece;
}
