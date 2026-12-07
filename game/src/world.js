// world.js — keadaan pertandingan dan semua aturan yang menggerakkannya.
// Modul ini memiliki lapangan, kedua tim, bola, jam, skor, dan mesin fase
// (title → play → goal → setpiece → fulltime). Mekanik bernama tinggal di
// modulnya masing-masing; di sini mereka dipanggil pada saat yang tepat.

import { PITCH, MATCH, CLUBS, SQUADS, TABLE_SEED, SCORERS_SEED, WEATHER, clamp, dist, lerp } from './config.js';
import { ballFriction, ballSpeedFor, runFactor } from './weatherGrip.js';
import { tickStamina, speedFromStamina, isExhausted } from './pressStamina.js';
import { firstTouchQuality, touchBounce, touchLabel } from './firstTouch.js';
import { laneOpenness, bestShortPassTarget, interceptionRisk } from './passLane.js';
import { pickThroughRunner, throughTarget, timeAdvantage, throughGrade, brokenBanner } from './throughLine.js';
import { shotSpeed, shotArcHeight, shotCurlOffset, shotSpread, shotOnTarget, aimPoint } from './curlShot.js';
import { lastDefenderX, isOffside, springTrap, trapMoment } from './offsideTrap.js';
import { setupFreeKick, setupPenalty, setupCorner, setupGoalKick } from './setPiece.js';
import { createCrowd, triggerRoar, triggerGasp, tickCrowd } from './crowdRoar.js';

export const PHASES = ['title', 'play', 'goal', 'setpiece', 'halftime', 'fulltime', 'paused'];

// Formasi awal (relatif terhadap arah serang +1 = ke kanan).
const FORMATION = {
  GK: { x: 0.03, y: 0.50 }, CB: { x: 0.22, y: 0.50 }, DM: { x: 0.32, y: 0.38 },
  CM: { x: 0.42, y: 0.62 }, AM: { x: 0.55, y: 0.38 }, RW: { x: 0.58, y: 0.82 },
  LW: { x: 0.58, y: 0.18 }, ST: { x: 0.72, y: 0.50 },
};

function makePlayer(spec, team, clubId, side) {
  const f = FORMATION[spec.pos];
  const x = side === 1
    ? PITCH.left + f.x * (PITCH.right - PITCH.left)
    : PITCH.right - f.x * (PITCH.right - PITCH.left);
  return {
    ...spec, team, club: clubId, side,
    x, y: PITCH.top + f.y * (PITCH.bottom - PITCH.top),
    vx: 0, vy: 0, home: team === 'home',
    speed: 150 + spec.pace * 0.55, stamina: spec.stamina,
    role: 'hold', trapFlash: 0, wall: false, touchText: '', touchT: 0,
  };
}

export function createMatch(opts = {}) {
  const weather = opts.weather || 'kering';
  const quick = !!opts.quick;
  const seed = opts.seed || 20261207;
  const home = SQUADS.senja.map((s) => makePlayer(s, 'home', 'senja', 1));
  const away = SQUADS.pelita.map((s) => makePlayer(s, 'away', 'pelita', -1));
  const state = {
    home, away, weather, quick, seed,
    ball: { x: PITCH.centerX, y: PITCH.centerY, z: 0, vx: 0, vy: 0, vz: 0, owner: null, trail: [], curl: 0, arcH: 0, arcT: 0, arcDur: 0, startX: 0, startY: 0 },
    score: { home: 0, away: 0 },
    half: 1, clock: 0, // detik nyata sejak kick-off babak ini
    phase: 'title', phaseT: 0,
    controlled: home[0],
    crowd: createCrowd(),
    banner: null, bannerT: 0,
    setPiece: null,
    pendingThrough: null,
    pendingPass: null,
    scorers: [],
    stats: {
      passes: { home: 0, away: 0 }, passesOk: { home: 0, away: 0 },
      through: { home: 0, away: 0 }, throughOk: { home: 0, away: 0 },
      linesBroken: { home: 0, away: 0 }, timeGained: { home: 0, away: 0 },
      shots: { home: 0, away: 0 }, onTarget: { home: 0, away: 0 },
      tackles: { home: 0, away: 0 }, fouls: { home: 0, away: 0 },
      possession: { home: 0, away: 0 },
    },
    table: JSON.parse(JSON.stringify(TABLE_SEED)),
    topScorers: JSON.parse(JSON.stringify(SCORERS_SEED)),
    events: [],
    shake: 0, time: 0, rngState: seed,
    goalScorer: null, lastEvent: '',
    shotPower: 0, shotCharging: false,
  };
  state.ball.owner = home[0];
  return state;
}

export function rand(state) {
  // RNG deterministis per pertandingan (mulberry32 inline).
  state.rngState = (state.rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(state.rngState ^ (state.rngState >>> 15), 1 | state.rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function halfLength(state) {
  return state.quick ? MATCH.quickHalfSeconds : MATCH.halfMinutes * MATCH.secondsPerMinute;
}

export function clockText(state) {
  const mins = Math.floor(state.clock / MATCH.secondsPerMinute) + (state.half - 1) * MATCH.halfMinutes;
  return `${String(Math.min(mins, 90)).padStart(2, '0')}:00`.slice(0, 5);
}

export function showBanner(state, text, sub = '', dur = 2.2) {
  state.banner = { text, sub }; state.bannerT = dur;
}

function teamOf(state, team) { return team === 'home' ? state.home : state.away; }
function foesOf(state, team) { return team === 'home' ? state.away : state.home; }
export function directionOf(team) { return team === 'home' ? 1 : -1; }
function goalXOf(team) { return team === 'home' ? PITCH.right : PITCH.left; }

export function goalkeeperOf(state, team) {
  return teamOf(state, team).find((p) => p.pos === 'GK');
}

export function nearestTo(state, team, x, y) {
  let best = null; let bd = Infinity;
  for (const p of teamOf(state, team)) {
    const d = dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function giveBall(state, player) {
  state.ball.owner = player;
  state.ball.lastTouch = player;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0; state.ball.z = 0;
  state.ball.curl = 0;
}

function kickoffPositions(state, team) {
  const mates = teamOf(state, team);
  const dir = directionOf(team);
  for (const p of mates) {
    const f = FORMATION[p.pos];
    p.x = dir === 1
      ? PITCH.left + f.x * (PITCH.right - PITCH.left)
      : PITCH.right - f.x * (PITCH.right - PITCH.left);
    p.y = PITCH.top + f.y * (PITCH.bottom - PITCH.top);
    p.vx = 0; p.vy = 0;
  }
  const foes = foesOf(state, team);
  for (const p of foes) {
    const f = FORMATION[p.pos];
    const fd = directionOf(p.team);
    p.x = fd === 1
      ? PITCH.left + f.x * (PITCH.right - PITCH.left)
      : PITCH.right - f.x * (PITCH.right - PITCH.left);
    p.y = PITCH.top + f.y * (PITCH.bottom - PITCH.top);
    p.vx = 0; p.vy = 0;
  }
}

export function startMatch(state) {
  state.phase = 'play'; state.phaseT = 0;
  state.clock = 0; state.half = 1;
  kickoffPositions(state, 'home');
  giveBall(state, state.home.find((p) => p.pos === 'AM'));
  state.controlled = state.ball.owner;
  showBanner(state, 'KICK-OFF', 'Senja FC vs Pelita Jaya — Liga Senja', 2.0);
}

export function startSecondHalf(state) {
  state.half = 2; state.clock = 0; state.phase = 'play'; state.phaseT = 0;
  kickoffPositions(state, 'away');
  giveBall(state, state.away.find((p) => p.pos === 'AM'));
  state.controlled = nearestTo(state, 'home', state.ball.x, state.ball.y);
  showBanner(state, 'BABAK KEDUA', '45 menit terakhir — siapa yang pecah garis?', 2.0);
}

function endHalf(state) {
  if (state.half === 1) {
    state.phase = 'halftime'; state.phaseT = 0;
    showBanner(state, 'HALF-TIME', `SEN ${state.score.home} — ${state.score.away} PEL`, 3);
  } else {
    finishMatch(state);
  }
}

function finishMatch(state) {
  state.phase = 'fulltime'; state.phaseT = 0;
  applyResultToTable(state);
  showBanner(state, 'FULL-TIME', `SEN ${state.score.home} — ${state.score.away} PEL`, 3);
}

function applyResultToTable(state) {
  const h = state.table.find((r) => r.id === 'senja');
  const a = state.table.find((r) => r.id === 'pelita');
  h.p += 1; a.p += 1;
  h.gf += state.score.home; h.ga += state.score.away;
  a.gf += state.score.away; a.ga += state.score.home;
  if (state.score.home > state.score.away) { h.w += 1; a.l += 1; }
  else if (state.score.home < state.score.away) { a.w += 1; h.l += 1; }
  else { h.d += 1; a.d += 1; }
  state.table.sort((r1, r2) => {
    const p1 = r1.w * 3 + r1.d, p2 = r2.w * 3 + r2.d;
    if (p2 !== p1) return p2 - p1;
    return (r2.gf - r2.ga) - (r1.gf - r1.ga);
  });
  for (const s of state.scorers) {
    const row = state.topScorers.find((t) => t.name === s.name);
    if (row) row.goals += 1;
    else state.topScorers.push({ name: s.name, club: s.club, goals: 1 });
  }
  state.topScorers.sort((x, y) => y.goals - x.goals);
}

function doGoal(state, team) {
  state.score[team] += 1;
  const scorer = state.ball.lastTouch;
  const name = scorer ? scorer.name : '—';
  state.scorers.push({ name, club: scorer ? (scorer.team === 'home' ? 'senja' : 'pelita') : team === 'home' ? 'senja' : 'pelita', minute: clockText(state), team });
  state.goalScorer = scorer;
  state.stats.onTarget[team] += 1;
  triggerRoar(state.crowd);
  state.shake = 9;
  state.phase = 'goal'; state.phaseT = 2.6;
  showBanner(state, 'GOOOL!', `${name} — SEN ${state.score.home} : ${state.score.away} PEL`, 2.6);
  state.events.push(`${clockText(state)}' GOL ${name} (${team === 'home' ? 'SEN' : 'PEL'})`);
  state.ball.owner = null;
  state.ball.vx = 0; state.ball.vy = 0;
}

function concedeFreeKick(state, team, x, y, reason) {
  // team = tim yang MENDAPAT tendangan bebas.
  state.stats.fouls[team === 'home' ? 'away' : 'home'] += 1;
  state.phase = 'setpiece'; state.phaseT = 0;
  state.controlled = nearestTo(state, team, x, y);
  setupFreeKick(state, team, clamp(x, PITCH.left + 40, PITCH.right - 40), clamp(y, PITCH.top + 40, PITCH.bottom - 40));
  showBanner(state, reason, 'Tendangan bebas — arahkan dengan mouse, tahan Spasi untuk power', 2.4);
}

function movePlayer(state, p, tx, ty, dt, sprint) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { p.vx = 0; p.vy = 0; return; }
  const base = p.speed * speedFromStamina(p.stamina) * runFactor(state.weather, p.stamina / 100);
  const sp = sprint ? base * 1.35 : base;
  p.vx = (dx / d) * sp; p.vy = (dy / d) * sp;
  p.x = clamp(p.x + p.vx * dt, PITCH.left - 30, PITCH.right + 30);
  p.y = clamp(p.y + p.vy * dt, PITCH.top - 30, PITCH.bottom + 30);
  tickStamina(p, sprint ? 'sprint' : 'jog', dt);
}

function aiTeammate(state, p, dt) {
  const ball = state.ball;
  const carrier = ball.owner;
  const myTeam = p.team;
  const dir = directionOf(myTeam);
  if (!carrier) {
    // Bola bebas: pemain yang ditandai mengejar akan berlari ke bola —
    // penerima umpan terobosan berlari KE TITIK UMPAN (tempat bola akan
    // tiba), bukan mengejar bola yang meluncur lebih cepat darinya.
    if (state.pendingThrough && state.pendingThrough.receiver === p) {
      movePlayer(state, p, state.pendingThrough.target.x, state.pendingThrough.target.y, dt, true);
      p.role = 'run';
    } else if (p.chase) {
      movePlayer(state, p, ball.x, ball.y, dt, true);
      p.role = 'pressing';
    } else if (p.pos !== 'GK') {
      movePlayer(state, p, PITCH.centerX - dir * 120, p.y, dt, false);
      p.role = 'hold';
    }
  } else if (carrier.team === myTeam) {
    // Tanpa bola: cari ruang — satu pelari ditunjuk untuk through line.
    if (p.pos === 'ST' || p.pos === 'RW') {
      const aheadX = clamp(p.x + dir * 60, PITCH.left, PITCH.right);
      movePlayer(state, p, aheadX, p.y + Math.sin(state.time * 0.7 + p.num) * 14, dt, false);
      p.role = 'run';
    } else if (p.pos === 'AM' || p.pos === 'CM') {
      movePlayer(state, p, carrier.x - dir * 70, carrier.y + (p.num % 2 ? 60 : -60), dt, false);
      p.role = 'support';
    } else if (p.pos === 'CB') {
      movePlayer(state, p, PITCH.centerX - dir * 180, PITCH.centerY + (p.num % 2 ? 90 : -90), dt, false);
      p.role = 'hold';
    } else {
      p.role = 'hold';
    }
  } else if (carrier) {
    // Lawan pegang bola: tekan.
    if (p.pos !== 'GK') {
      const d = dist(p.x, p.y, carrier.x, carrier.y);
      if (d < 240) {
        movePlayer(state, p, carrier.x, carrier.y, dt, d < 120);
        p.role = 'pressing';
      } else {
        movePlayer(state, p, PITCH.centerX - dir * 120, p.y, dt, false);
        p.role = 'hold';
      }
    }
  }
  if (p.pos === 'GK') goalkeeperAI(state, p, dt);
}

function goalkeeperAI(state, gk, dt) {
  const ball = state.ball;
  const gx = gk.team === 'home' ? PITCH.left + 10 : PITCH.right - 10;
  const targetY = clamp(ball.y, PITCH.centerY - 70, PITCH.centerY + 70);
  const danger = ball.owner === null && Math.abs(ball.vx) > 200 &&
    ((gk.team === 'home' && ball.vx < 0) || (gk.team === 'away' && ball.vx > 0));
  if (danger) {
    // Menyelam ke arah bola yang meluncur ke gawang.
    movePlayer(state, gk, ball.x, ball.y, dt, true);
  } else {
    movePlayer(state, gk, gx, targetY, dt, false);
  }
  gk.role = 'hold';
}

function trySteal(state, defender, carrier, dt) {
  const d = dist(defender.x, defender.y, carrier.x, carrier.y);
  if (d > 26 || state.ball.owner !== carrier) return;
  if ((defender.stealT || 0) > 0) return;
  // Satu percobaan tekel per ~0,9 detik per pemain — bola tidak langsung hilang.
  defender.stealT = 0.9;
  const p = defender === state.controlled ? 0.30 : 0.16;
  if (rand(state) < p) {
    // Tekel dari belakang saat lawan sprint = pelanggaran (12%).
    const foul = rand(state) < 0.12 && defender.team === 'away';
    if (foul) {
      concedeFreeKick(state, carrier.team, carrier.x, carrier.y, 'PELANGGARAN!');
      state.events.push(`${clockText(state)}' Pelanggaran — tendangan bebas ${carrier.team === 'home' ? 'SEN' : 'PEL'}`);
      return;
    }
    giveBall(state, defender);
    state.stats.tackles[defender.team] += 1;
    if (defender.team === 'home') state.controlled = defender;
    state.lastEvent = 'Tackle bersih!';
  }
}

function launchPass(state, from, target, opts) {
  const ball = state.ball;
  const speed = opts.speed || 520;
  const d = dist(from.x, from.y, target.x, target.y);
  const t = d / speed;
  ball.owner = null;
  ball.lastTouch = from;
  ball.vx = ((target.x - from.x) / d) * speed;
  ball.vy = ((target.y - from.y) / d) * speed;
  ball.startX = from.x; ball.startY = from.y;
  ball.arcT = 0; ball.arcDur = t; ball.arcH = opts.arcH || 0; ball.curl = opts.curl || 0;
  ball.z = 0; ball.vz = 0;
  state.pendingPass = { target, receiver: opts.receiver || null, team: from.team, kind: opts.kind || 'pass', t, elapsed: 0 };
}

export function doShortPass(state) {
  const carrier = state.ball.owner;
  if (!carrier || state.phase !== 'play') return;
  const mates = teamOf(state, carrier.team).filter((p) => p !== carrier);
  const target = bestShortPassTarget(carrier, mates, foesOf(state, carrier.team));
  if (!target) return;
  state.stats.passes[carrier.team] += 1;
  launchPass(state, carrier, target, { receiver: target, kind: 'pass', speed: 540 });
  state.lastEvent = `Umpan ${carrier.name} → ${target.name}`;
}

export function doThroughBall(state) {
  const carrier = state.ball.owner;
  if (!carrier || state.phase !== 'play') return;
  const dir = directionOf(carrier.team);
  const pick = pickThroughRunner(carrier, teamOf(state, carrier.team), foesOf(state, carrier.team), dir);
  if (!pick) { showBanner(state, 'TAK ADA RUANG', 'Tidak ada pelari di depan garis — sabar, bentuk serangan dulu', 1.6); return; }
  const target = throughTarget(pick.runner, dir);
  const adv = timeAdvantage(pick.runner, foesOf(state, carrier.team), target, pick.runner.speed);
  const off = isOffside(pick.runner.x, foesOf(state, carrier.team), dir);
  state.stats.through[carrier.team] += 1;
  state.stats.passes[carrier.team] += 1;
  launchPass(state, carrier, target, { receiver: pick.runner, kind: 'through', speed: 420, arcH: 10 });
  state.pendingThrough = { receiver: pick.runner, target, advantage: adv, offside: off, team: carrier.team };
  state.lastEvent = `THROUGH LINE → ${pick.runner.name}`;
}

export function doShoot(state, aimX, aimY, power) {
  const carrier = state.ball.owner;
  if (!carrier || state.phase !== 'play') return;
  const dir = directionOf(carrier.team);
  const gx = goalXOf(carrier.team);
  const goalY = PITCH.centerY;
  const aim = aimX !== undefined
    ? aimPoint(carrier, aimX, aimY, gx, goalY, PITCH.goalHalf)
    : { x: gx, y: goalY + (rand(state) - 0.5) * 70, power: power || 70 };
  const p = aim.power;
  const spread = shotSpread(p, carrier.stamina);
  const aimY2 = clamp(aim.y + (rand(state) - 0.5) * spread * 2, goalY - PITCH.goalHalf + 6, goalY + PITCH.goalHalf - 6);
  const d = dist(carrier.x, carrier.y, gx, aimY2);
  const speed = shotSpeed(p);
  const curl = (rand(state) - 0.5) * 1.2;
  const ball = state.ball;
  ball.owner = null;
  ball.lastTouch = carrier;
  ball.vx = ((gx - carrier.x) / d) * speed;
  ball.vy = ((aimY2 - carrier.y) / d) * speed;
  ball.startX = carrier.x; ball.startY = carrier.y;
  ball.arcT = 0; ball.arcDur = d / speed; ball.arcH = shotArcHeight(p, d);
  ball.curl = shotCurlOffset(curl, d);
  ball.z = 0; ball.vz = 0;
  state.stats.shots[carrier.team] += 1;
  state.pendingPass = { target: { x: gx, y: aimY2 }, receiver: null, team: carrier.team, kind: 'shot', t: d / speed, elapsed: 0 };
  state.lastEvent = `TEMBAKAN ${carrier.name} — power ${p}`;
  triggerGasp(state.crowd, 25);
}

function resolvePassArrival(state) {
  const pp = state.pendingPass;
  if (!pp) return;
  const ball = state.ball;
  // Siapa yang paling dekat dengan bola sekarang?
  let best = null; let bd = Infinity;
  for (const p of [...state.home, ...state.away]) {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  if (pp.kind === 'shot') { state.pendingPass = null; return; }
  if (bd > 46) return; // belum ada yang sampai
  // Bola yang meluncur kencang (>300 px/detik) hanya bisa dikontrol penerima
  // yang tepat berada di jalurnya (≤26 px); bek yang kebetulan berdiri di
  // dekat jalur (≤46 px) tidak bisa serta-merta memotongnya — ia harus
  // benar-benar menghadang (≤14 px) atau menunggu bola melambat.
  const speed = Math.hypot(ball.vx, ball.vy);
  const isReceiver = pp.receiver && best === pp.receiver;
  if (speed > 300) {
    if (isReceiver && bd <= 32) { /* penerima menjebak bola kencang */ }
    else if (!isReceiver && bd <= 14) { /* bek menghadang tepat di jalur */ }
    else return;
  }
  if (pp.kind === 'through' && state.pendingThrough) {
    const th = state.pendingThrough;
    if (th.offside && best === th.receiver) {
      // Offside! Tendangan bebas untuk lawan di titik umpan dimainkan.
      state.pendingThrough = null; state.pendingPass = null;
      ball.owner = null; ball.vx = 0; ball.vy = 0;
      concedeFreeKick(state, best.team === 'home' ? 'away' : 'home', ball.x, ball.y, 'OFFSIDE!');
      state.events.push(`${clockText(state)}' Offside — ${th.receiver.name}`);
      return;
    }
    if (best === th.receiver) {
      const q = firstTouchQuality(best, 640, state.weather);
      best.touchText = touchLabel(q); best.touchT = 1.4;
      giveBall(state, best);
      state.stats.throughOk[th.team] += 1;
      state.stats.passesOk[th.team] += 1;
      state.stats.linesBroken[th.team] += 1;
      state.stats.timeGained[th.team] += th.advantage;
      showBanner(state, brokenBanner(th.advantage), `THROUGH ×${state.stats.linesBroken[th.team]} — ${best.name} lolos dari jebakan`, 1.8);
      state.events.push(`${clockText(state)}' LINE BROKEN +${th.advantage.toFixed(1)}s (${best.name})`);
      if (best.team === 'home') state.controlled = best;
      state.pendingThrough = null; state.pendingPass = null;
      return;
    }
    // Lawan memotong terobosan.
    state.pendingThrough = null; state.pendingPass = null;
    giveBall(state, best);
    if (best.team === 'home') state.controlled = best;
    showBanner(state, 'LINE CUT', `${best.name} memotong umpan terobosan`, 1.4);
    return;
  }
  // Umpan pendek biasa.
  const q = firstTouchQuality(best, 540, state.weather);
  const bounce = touchBounce(q);
  best.touchText = touchLabel(q); best.touchT = 1.2;
  giveBall(state, best);
  if (best.team === pp.team) state.stats.passesOk[pp.team] += 1;
  if (best.team === 'home') state.controlled = best;
  state.pendingPass = null;
  // Bola memantul sedikit dari kaki bila sentuhan buruk.
  ball.x += (rand(state) - 0.5) * bounce; ball.y += (rand(state) - 0.5) * bounce;
}

function updateBallFree(state, dt) {
  const ball = state.ball;
  const fric = ballFriction(state.weather) * ballSpeedFor(state.weather);
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > 0) {
    const ns = Math.max(0, sp - fric * dt);
    ball.vx = (ball.vx / sp) * ns; ball.vy = (ball.vy / sp) * ns;
  }
  // Busur tembakan: z naik-turun; curl menggeser lateral seiring waktu.
  if (ball.arcDur > 0) {
    ball.arcT += dt;
    const t = clamp(ball.arcT / ball.arcDur, 0, 1);
    ball.z = ball.arcH * 4 * t * (1 - t);
    const side = ball.curl * Math.sin(t * Math.PI);
    ball.x += 0; // curl diterapkan via vy tambahan di bawah
    ball.vy += (side * 60) * dt;
  } else {
    ball.z = Math.max(0, ball.z - 300 * dt);
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Jejak bola untuk render.
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  // Pantul tepi atas/bawah diganti lemparan ke dalam: bola keluar sisi lapangan
  // diberikan ke tim yang TIDAK terakhir menyentuh bola.
  if (state.phase === 'play' && (ball.y < PITCH.top - 4 || ball.y > PITCH.bottom + 4)) {
    const top = ball.y < PITCH.centerY;
    const team = ball.lastTouch && ball.lastTouch.team === 'home' ? 'away' : 'home';
    throwIn(state, team, clamp(ball.x, PITCH.left + 20, PITCH.right - 20), top ? PITCH.top : PITCH.bottom);
    return;
  }

  // Garis gawang: kiri (gawang tim home) dan kanan (gawang tim away).
  // Hanya dihitung saat fase play — bola di dalam gawang saat selebrasi
  // tidak boleh memicu gol kedua.
  const inMouth = Math.abs(ball.y - PITCH.centerY) <= PITCH.goalHalf;
  if (state.phase === 'play' && ball.x <= PITCH.left - 4) {
    if (inMouth && ball.z < 46) { doGoal(state, 'away'); return; }
    if (ball.x <= PITCH.left - PITCH.goalDepth - 2) {
      ball.x = PITCH.left - PITCH.goalDepth - 2; ball.vx = Math.abs(ball.vx) * 0.4;
      outOfPlay(state, 'left');
    }
  }
  if (state.phase === 'play' && ball.x >= PITCH.right + 4) {
    if (inMouth && ball.z < 46) { doGoal(state, 'home'); return; }
    if (ball.x >= PITCH.right + PITCH.goalDepth + 2) {
      ball.x = PITCH.right + PITCH.goalDepth + 2; ball.vx = -Math.abs(ball.vx) * 0.4;
      outOfPlay(state, 'right');
    }
  }

  // Bola berhenti di tengah lapangan tanpa pemilik → perebutan.
  if (sp < 12 && !ball.owner) {
    const near = nearestTo(state, 'home', ball.x, ball.y);
    const nearA = nearestTo(state, 'away', ball.x, ball.y);
    const dh = dist(near.x, near.y, ball.x, ball.y);
    const da = dist(nearA.x, nearA.y, ball.x, ball.y);
    if (dh < 24) giveBall(state, near);
    else if (da < 24) giveBall(state, nearA);
  }
  resolvePassArrival(state);
}

function outOfPlay(state, side) {
  const ball = state.ball;
  const lastTouch = ball.lastTouch;
  const top = ball.y < PITCH.centerY;
  // Bola keluar melewati garis gawang: korner bila terakhir disentuh bek,
  // tendangan gawang bila disentuh penyerang.
  const attackingHome = side === 'right';
  const team = attackingHome ? 'home' : 'away';
  const defTeam = attackingHome ? 'away' : 'home';
  state.phase = 'setpiece'; state.phaseT = 0;
  ball.owner = null; ball.vx = 0; ball.vy = 0; ball.z = 0;
  const corner = lastTouch && lastTouch.team === defTeam;
  if (corner) {
    state.controlled = nearestTo(state, team, ball.x, ball.y);
    setupCorner(state, team, top);
    showBanner(state, 'KORNER', `${team === 'home' ? 'SEN' : 'PEL'} dari sudut — arahkan, tahan Spasi`, 2.2);
  } else {
    state.controlled = goalkeeperOf(state, defTeam);
    setupGoalKick(state, defTeam);
    showBanner(state, 'TENDANGAN GAWANG', 'Kiper memulai dari belakang', 2.0);
  }
}

function updateSetPiece(state, input, dt) {
  const sp = state.setPiece;
  if (!sp) { state.phase = 'play'; return; }
  // Power mengisi saat Spasi ditahan; lepas = tendang.
  if (input.space) {
    sp.power = Math.min(100, sp.power + 90 * dt);
    state.shotCharging = true;
  } else if (state.shotCharging) {
    state.shotCharging = false;
    executeSetPiece(state, sp);
  }
  // Arah mengikuti mouse.
  if (input.mouseX !== undefined) {
    sp.aimX = input.mouseX; sp.aimY = input.mouseY;
  }
}

function executeSetPiece(state, sp) {
  const taker = state.controlled;
  const dir = directionOf(sp.team);
  const gx = sp.team === 'home' ? PITCH.right : PITCH.left;
  let target, speed, arcH;
  if (sp.kind === 'penalty') {
    target = { x: gx, y: PITCH.centerY + (rand(state) - 0.5) * 80 };
    speed = shotSpeed(55 + sp.power * 0.4); arcH = shotArcHeight(60, 150);
  } else if (sp.kind === 'corner') {
    target = { x: gx - dir * 150, y: PITCH.centerY + (rand(state) - 0.5) * 120 };
    speed = 560; arcH = 46;
  } else {
    const aimY = clamp(sp.aimY ?? PITCH.centerY, PITCH.top, PITCH.bottom);
    const distGoal = dist(sp.x, sp.y, gx, aimY);
    target = { x: gx, y: aimY };
    speed = 380 + sp.power * 3.4; arcH = shotArcHeight(sp.power, distGoal);
  }
  const d = dist(sp.x, sp.y, target.x, target.y);
  const ball = state.ball;
  ball.x = sp.x; ball.y = sp.y; ball.z = 0;
  ball.owner = null;
  ball.lastTouch = taker;
  ball.vx = ((target.x - sp.x) / d) * speed;
  ball.vy = ((target.y - sp.y) / d) * speed;
  ball.startX = sp.x; ball.startY = sp.y;
  ball.arcT = 0; ball.arcDur = d / speed; ball.arcH = arcH; ball.curl = 0;
  if (sp.kind === 'freekick' || sp.kind === 'penalty') state.stats.shots[sp.team] += 1;
  state.setPiece = null;
  state.phase = 'play'; state.phaseT = 0;
  state.pendingPass = { target, receiver: null, team: sp.team, kind: sp.kind === 'corner' ? 'pass' : 'shot', t: d / speed, elapsed: 0 };
  state.lastEvent = `${sp.kind === 'freekick' ? 'Tendangan bebas' : sp.kind === 'penalty' ? 'Penalti' : 'Korner'} — power ${Math.round(sp.power)}`;
}

export function update(state, input, dt) {
  state.time += dt;
  if (state.bannerT > 0) state.bannerT -= dt;
  if (state.bannerT <= 0) state.banner = null;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 22 * dt);
  tickCrowd(state.crowd, dt);
  for (const p of [...state.home, ...state.away]) {
    if (p.trapFlash > 0) p.trapFlash -= dt;
    if (p.touchT > 0) p.touchT -= dt;
  }

  if (state.phase === 'paused') return;
  if (state.phase === 'title') return;
  if (state.phase === 'fulltime') return;
  if (state.phase === 'halftime') {
    state.phaseT += dt;
    if (state.phaseT > 3.2) startSecondHalf(state);
    return;
  }
  if (state.phase === 'goal') {
    state.phaseT += dt;
    // Bola dibekukan di dalam gawang selama selebrasi — memanggil
    // updateBallFree di sini membuat gol terhitung ulang tiap frame.
    if (state.phaseT > 2.6) {
      const conceding = state.score.home > state.score.away ? 'away' : 'home';
      kickoffPositions(state, conceding);
      giveBall(state, teamOf(state, conceding).find((p) => p.pos === 'AM'));
      state.controlled = nearestTo(state, 'home', state.ball.x, state.ball.y);
      state.phase = 'play'; state.phaseT = 0;
    }
    return;
  }
  if (state.phase === 'setpiece') {
    updateSetPiece(state, input, dt);
    return;
  }

  // === fase play ===
  state.clock += dt;
  if (state.clock >= halfLength(state)) { endHalf(state); return; }

  const ball = state.ball;
  const carrier = ball.owner;
  if (carrier) {
    state.stats.possession[carrier.team] += dt;
    ball.x = carrier.x + (carrier.vx * 0.12 || 0);
    ball.y = carrier.y + 14;
    ball.trail.push({ x: ball.x, y: ball.y, z: 0 });
    if (ball.trail.length > 14) ball.trail.shift();
  }

  // Pemain yang dikendalikan (keyboard + mouse).
  const ctrl = state.controlled;
  if (ctrl && carrier && carrier.team === 'home' && carrier !== ctrl) {
    // Bola di kaki rekan — kendali pindah otomatis ke pembawa bola.
    state.controlled = carrier;
  } else if (ctrl && !carrier) {
    state.controlled = nearestTo(state, 'home', ball.x, ball.y);
  } else if (ctrl && carrier && carrier.team === 'away') {
    state.controlled = nearestTo(state, 'home', ball.x, ball.y);
  }
  const me = state.controlled;
  if (me) {
    let mx = 0, my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;
    if (mx || my) {
      const len = Math.hypot(mx, my);
      const sp = me.speed * speedFromStamina(me.stamina) * runFactor(state.weather, me.stamina / 100) * (input.sprint ? 1.35 : 1);
      me.vx = (mx / len) * sp; me.vy = (my / len) * sp;
      me.x = clamp(me.x + me.vx * dt, PITCH.left - 30, PITCH.right + 30);
      me.y = clamp(me.y + me.vy * dt, PITCH.top - 30, PITCH.bottom + 30);
      tickStamina(me, input.sprint ? 'sprint' : 'jog', dt);
      me.role = input.sprint ? 'pressing' : 'hold';
    } else {
      me.vx = 0; me.vy = 0;
      tickStamina(me, 'idle', dt);
    }
    // Aksi sekali tekan (edge-triggered oleh main.js lewat input.pressed).
    if (input.pressedPass) { input.pressedPass = false; doShortPass(state); }
    if (input.pressedThrough) { input.pressedThrough = false; doThroughBall(state); }
    if (input.pressedShoot) {
      input.pressedShoot = false;
      if (ball.owner === me) doShoot(state, input.mouseX, input.mouseY, input.shotPower || 70);
    }
    if (input.pressedClick && ball.owner === me) {
      input.pressedClick = false;
      const gx = goalXOf('home');
      if (input.mouseX !== undefined && Math.abs(input.mouseX - gx) < 160) {
        doShoot(state, input.mouseX, input.mouseY, 75);
      } else {
        // Klik rekan = umpan ke arah klik; klik ruang kosong = terobosan.
        const mates = teamOf(state, 'home').filter((p) => p !== me);
        let clicked = null; let bd = Infinity;
        for (const m of mates) {
          const d = dist(m.x, m.y, input.mouseX, input.mouseY);
          if (d < bd) { bd = d; clicked = m; }
        }
        if (clicked && bd < 60) {
          state.stats.passes.home += 1;
          launchPass(state, me, clicked, { receiver: clicked, kind: 'pass', speed: 540 });
        } else {
          doThroughBall(state);
        }
      }
    }
  }

  // AI semua pemain lain.
  // Tandai 2 pemain terdekat tiap tim sebagai pengejar bola bebas.
  if (!ball.owner) {
    for (const team of ['home', 'away']) {
      const mates = [...teamOf(state, team)].sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      mates.forEach((m, i) => { m.chase = m.pos !== 'GK' && i < 2; });
    }
  }
  for (const p of [...state.home, ...state.away]) {
    if (p === me) continue;
    if (p.stealT > 0) p.stealT -= dt;
    if (p.pos === 'GK') { goalkeeperAI(state, p, dt); continue; }
    if (ball.owner === p) {
      // AI pembawa bola: giring maju, umpan bila ditekan, tembak bila dekat gawang.
      // Keputusan dibatasi satu per ~1,2 detik supaya tidak spam umpan.
      p.decideT = Math.max(0, (p.decideT || 0) - dt);
      const dir = directionOf(p.team);
      const gx = goalXOf(p.team);
      const dGoal = dist(p.x, p.y, gx, PITCH.centerY);
      const presser = nearestTo(state, p.team === 'home' ? 'away' : 'home', p.x, p.y);
      const pressed = dist(presser.x, presser.y, p.x, p.y) < 46;
      if (dGoal < 260 && p.decideT <= 0 && rand(state) < 0.02) {
        p.decideT = 1.2;
        doShoot(state, undefined, undefined, 60 + rand(state) * 35);
      } else if (pressed && p.decideT <= 0 && rand(state) < 0.03) {
        p.decideT = 1.2;
        if (rand(state) < 0.4) doThroughBallAI(state, p);
        else doShortPassAI(state, p);
      } else {
        movePlayer(state, p, p.x + dir * 130, p.y + Math.sin(state.time + p.num) * 20, dt, false);
      }
      continue;
    }
    aiTeammate(state, p, dt);
  }

  // Jebakan offside AI sesekali saat momennya tepat.
  if (ball.owner && ball.owner.team === 'home') {
    const defs = state.away;
    if (trapMoment(ball.x, state.home, defs, 1) && rand(state) < 0.004) {
      springTrap(defs, -1);
      showBanner(state, 'OFFSIDE TRAP!', 'Lini Pelita maju serentak — awas jebakan', 1.4);
    }
  }

  // Tekel: tiap bek dekat pembawa bola mencoba merebut.
  if (carrier) {
    for (const p of foesOf(state, carrier.team)) {
      if (p.pos !== 'GK') trySteal(state, p, carrier, dt);
    }
  }

  // Bola bebas bergerak.
  if (!ball.owner) updateBallFree(state, dt);
  else {
    ball.z = 0;
    resolvePassArrival(state);
  }

  // Kiper menepis tembakan yang mengarah ke gawang.
  if (!ball.owner && state.pendingPass && state.pendingPass.kind === 'shot') {
    const targetTeam = state.pendingPass.team === 'home' ? 'away' : 'home';
    const gk = goalkeeperOf(state, targetTeam);
    const d = dist(gk.x, gk.y, ball.x, ball.y);
    if (d < 30 && ball.z < 40) {
      ball.vx = -ball.vx * 0.35; ball.vy = (rand(state) - 0.5) * 260;
      ball.arcH = 0; ball.arcDur = 0;
      state.pendingPass = null;
      triggerGasp(state.crowd, 60);
      showBanner(state, 'PENYELAMATAN!', `${gk.name} menepis bola`, 1.6);
      state.events.push(`${clockText(state)}' Penyelamatan ${gk.name}`);
    }
  }
}

function doShortPassAI(state, carrier) {
  const mates = teamOf(state, carrier.team).filter((p) => p !== carrier);
  const target = bestShortPassTarget(carrier, mates, foesOf(state, carrier.team));
  if (!target) return;
  state.stats.passes[carrier.team] += 1;
  launchPass(state, carrier, target, { receiver: target, kind: 'pass', speed: 540 });
}

function doThroughBallAI(state, carrier) {
  const dir = directionOf(carrier.team);
  const pick = pickThroughRunner(carrier, teamOf(state, carrier.team), foesOf(state, carrier.team), dir);
  if (!pick) return;
  const target = throughTarget(pick.runner, dir);
  state.stats.through[carrier.team] += 1;
  state.stats.passes[carrier.team] += 1;
  launchPass(state, carrier, target, { receiver: pick.runner, kind: 'through', speed: 420, arcH: 10 });
  state.pendingThrough = { receiver: pick.runner, target, advantage: 1.2, offside: false, team: carrier.team };
}

// Bola mati cepat: lemparan ke dalam (bola keluar sisi atas/bawah).
export function throwIn(state, team, x, y) {
  const mates = teamOf(state, team);
  const taker = nearestTo(state, team, x, y);
  state.controlled = taker;
  taker.x = clamp(x, PITCH.left + 10, PITCH.right - 10);
  taker.y = y < PITCH.centerY ? PITCH.top + 4 : PITCH.bottom - 4;
  giveBall(state, taker);
  state.phase = 'play';
}
