// shots.js — preset deterministis untuk 4 screenshot.
// Tiap preset menata ulang keadaan pertandingan (posisi pemain, bola, skor,
// jam, cuaca, banner) lalu membiarkan render berjalan — jadi gambar yang
// diambil adalah render asli dari kode game, bukan komposit.

import { PITCH } from './config.js';
import { showBanner } from './world.js';
import { triggerRoar } from './crowdRoar.js';

function place(state, team, num, x, y) {
  const p = state[team].find((q) => q.num === num);
  if (p) { p.x = x; p.y = y; p.vx = 0; p.vy = 0; }
  return p;
}

export function applyShot(state, name, seed) {
  state.phase = 'play';
  state.phaseT = 0;
  const ball = state.ball;
  ball.owner = null; ball.vx = 0; ball.vy = 0; ball.z = 0; ball.trail = [];

  if (name === 'cover') {
    // Umpan terobosan meluncur — THE THROUGH LINE di tengah aksi.
    state.weather = 'kering';
    state.half = 2; state.clock = 22; // menit 67
    state.score = { home: 1, away: 0 };
    state.stats.linesBroken.home = 2;
    state.stats.through.home = 3; state.stats.throughOk.home = 2;
    state.stats.timeGained.home = 4.7;
    state.stats.shots.home = 5; state.stats.passes.home = 41; state.stats.passesOk.home = 36;
    // Senja menyerang ke kanan; Dimas mengumpan dari bawah, Raka berlari ke ruang.
    // Pengumpan ditaruh di bawah banner tengah supaya label namanya tidak tertutup.
    place(state, 'home', 10, 480, 440);
    place(state, 'home', 9, 760, 300);
    place(state, 'home', 7, 700, 500);
    place(state, 'home', 8, 430, 500);
    place(state, 'home', 4, 300, 360);
    place(state, 'home', 1, 130, 360);
    place(state, 'away', 9, 920, 300);
    place(state, 'away', 10, 680, 240);
    place(state, 'away', 7, 840, 460);
    place(state, 'away', 6, 600, 380);
    place(state, 'away', 5, 980, 360);
    place(state, 'away', 1, 1160, 360);
    const runner = state.home.find((p) => p.num === 9);
    const passer = state.home.find((p) => p.num === 10);
    ball.x = 640; ball.y = 395; ball.vx = 620; ball.vy = -30;
    ball.startX = 480; ball.startY = 440; ball.arcT = 0.2; ball.arcDur = 0.5; ball.arcH = 12; ball.curl = 0;
    ball.trail = [
      { x: 500, y: 432, z: 0 }, { x: 540, y: 424, z: 0 }, { x: 580, y: 414, z: 0 },
      { x: 610, y: 405, z: 0 }, { x: 640, y: 395, z: 0 },
    ];
    state.pendingThrough = {
      receiver: runner, target: { x: 880, y: 300 }, advantage: 2.4,
      offside: false, team: 'home',
    };
    state.pendingPass = { target: { x: 880, y: 300 }, receiver: runner, team: 'home', kind: 'through', t: 0.5, elapsed: 0.2 };
    runner.touchText = ''; runner.role = 'run';
    state.controlled = passer;
    passer.stamina = 82;
    showBanner(state, 'LINE BROKEN +2.4s', 'THROUGH ×3 — Raka Pratama lolos dari jebakan', 999);
    state.bannerT = 999;
    state.crowd.excitement = 55;
  }

  if (name === 'setpiece') {
    // Tendangan bebas di depan kotak — pagar hidup + power bar.
    state.weather = 'hujan';
    state.half = 1; state.clock = 31; // menit 31
    state.score = { home: 0, away: 0 };
    state.stats.linesBroken.home = 1;
    state.stats.through.home = 2; state.stats.throughOk.home = 1;
    state.stats.timeGained.home = 2.1;
    place(state, 'home', 10, 830, 330);
    place(state, 'home', 9, 1010, 300);
    place(state, 'home', 7, 950, 470);
    place(state, 'home', 8, 700, 430);
    place(state, 'home', 4, 500, 330);
    place(state, 'home', 1, 130, 360);
    place(state, 'away', 9, 900, 200);
    place(state, 'away', 10, 700, 250);
    place(state, 'away', 7, 820, 440);
    place(state, 'away', 6, 950, 330);
    place(state, 'away', 5, 1050, 360);
    place(state, 'away', 1, 1170, 360);
    // Pagar hidup 3 orang di depan bola.
    place(state, 'away', 6, 960, 330);
    place(state, 'away', 5, 960, 300);
    place(state, 'away', 7, 960, 360);
    ball.x = 880; ball.y = 330;
    const taker = state.home.find((p) => p.num === 10);
    state.controlled = taker;
    taker.stamina = 88;
    state.phase = 'setpiece';
    state.setPiece = { kind: 'freekick', x: 880, y: 330, power: 62, aiming: true, team: 'home', aimX: 1160, aimY: 300 };
    // Tanpa banner tengah: panel tendangan bebas + garis bidik sudah menjelaskan.
    state.banner = null; state.bannerT = 0;
    state.crowd.excitement = 48;
  }

  if (name === 'goal') {
    // Gol + selebrasi + gelombang penonton.
    state.weather = 'malam';
    state.half = 2; state.clock = 38; // menit 83
    state.score = { home: 2, away: 1 };
    state.stats.linesBroken.home = 4;
    state.stats.through.home = 6; state.stats.throughOk.home = 4;
    state.stats.timeGained.home = 8.9;
    state.stats.shots.home = 9; state.stats.passes.home = 78; state.stats.passesOk.home = 69;
    place(state, 'home', 9, 1130, 330);
    place(state, 'home', 10, 980, 380);
    place(state, 'home', 7, 1050, 200);
    place(state, 'home', 8, 900, 480);
    place(state, 'home', 4, 600, 330);
    place(state, 'home', 1, 130, 360);
    place(state, 'away', 1, 1168, 380);
    place(state, 'away', 5, 1080, 300);
    place(state, 'away', 6, 1000, 420);
    place(state, 'away', 9, 700, 300);
    place(state, 'away', 10, 800, 450);
    place(state, 'away', 7, 600, 250);
    ball.x = 1170; ball.y = 335; ball.z = 12;
    ball.trail = [
      { x: 1000, y: 360, z: 40 }, { x: 1040, y: 352, z: 34 }, { x: 1080, y: 345, z: 26 },
      { x: 1120, y: 340, z: 18 }, { x: 1170, y: 335, z: 12 },
    ];
    const scorer = state.home.find((p) => p.num === 9);
    state.controlled = scorer;
    scorer.stamina = 64;
    state.scorers = [
      { name: 'Raka Pratama', club: 'senja', minute: "23'", team: 'home' },
      { name: 'Rizky Ramadhan', club: 'pelita', minute: "51'", team: 'away' },
      { name: 'Raka Pratama', club: 'senja', minute: "83'", team: 'home' },
    ];
    state.phase = 'goal';
    state.phaseT = 0.4;
    triggerRoar(state.crowd);
    state.crowd.waveT = 0.9;
    state.shake = 5;
    showBanner(state, 'GOOOL!', 'Raka Pratama — SEN 2 : 1 PEL · THROUGH ×4', 999);
    state.bannerT = 999;
  }

  if (name === 'result') {
    // Layar hasil akhir + klasemen.
    state.weather = 'kering';
    state.half = 2; state.clock = 45;
    state.score = { home: 3, away: 1 };
    state.stats.linesBroken.home = 5;
    state.stats.through.home = 8; state.stats.throughOk.home = 5;
    state.stats.timeGained.home = 11.6;
    state.stats.shots.home = 12; state.stats.passes.home = 96; state.stats.passesOk.home = 84;
    state.stats.tackles.home = 14;
    state.scorers = [
      { name: 'Raka Pratama', club: 'senja', minute: "23'", team: 'home' },
      { name: 'Dimas Anggara', club: 'senja', minute: "47'", team: 'home' },
      { name: 'Rizky Ramadhan', club: 'pelita', minute: "51'", team: 'away' },
      { name: 'Raka Pratama', club: 'senja', minute: "83'", team: 'home' },
    ];
    state.topScorers = [
      { name: 'Raka Pratama', club: 'senja', goals: 10 },
      { name: 'Rizky Ramadhan', club: 'pelita', goals: 8 },
      { name: 'Arif Hidayat', club: 'garuda', goals: 7 },
      { name: 'Gilang Ramadhan', club: 'ombak', goals: 6 },
      { name: 'Dimas Anggara', club: 'senja', goals: 6 },
    ];
    // Terapkan hasil ke klasemen (Senja naik).
    const h = state.table.find((r) => r.id === 'senja');
    const a = state.table.find((r) => r.id === 'pelita');
    h.p += 1; h.w += 1; h.gf += 3; h.ga += 1;
    a.p += 1; a.l += 1; a.gf += 1; a.ga += 3;
    state.table.sort((r1, r2) => (r2.w * 3 + r2.d) - (r1.w * 3 + r1.d) || (r2.gf - r2.ga) - (r1.gf - r1.ga));
    state.phase = 'fulltime';
    state.phaseT = 0;
    showBanner(state, 'FULL-TIME', 'SEN 3 — 1 PEL', 999);
    state.bannerT = 0; // banner disembunyikan — layar hasil yang bicara
    state.banner = null;
  }

  window.__shotReady = false;
}
