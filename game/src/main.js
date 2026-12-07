// main.js — titik masuk game: loop, fase, dan jembatan ke dunia luar.
// Membaca ?shot= & ?seed= untuk screenshot, ?quick=1 untuk playtest cepat,
// dan mengekspos window.__shotReady + window.__soccer untuk otomasi.

import { createMatch, startMatch, update, clockText, doThroughBall, doShortPass, doShoot } from './world.js';
import { render } from './render.js';
import { createInput, bindInput } from './input.js';
import { ensureAudio, whistle, kickThump, startChant, stopChant, crowdGasp } from './audio.js';
import { tickCrowd } from './crowdRoar.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '20261207', 10);
const quick = params.get('quick') === '1';
const shotName = params.get('shot');

// Mode screenshot: sembunyikan baris petunjuk HTML di bawah canvas supaya
// tangkapan 1280x720 berisi kanvas saja, tanpa teks yang terpotong.
if (shotName) {
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
}

const state = createMatch({ seed, quick, weather: params.get('weather') || 'kering' });
const input = createInput();

let last = performance.now();
let shotApplied = false;
let shotFrames = 0;
let lastPhase = state.phase;
let lastScore = { ...state.score };

bindInput(input, canvas, {
  onKey(code) {
    ensureAudio();
    if (code === 'Enter' && state.phase === 'title') {
      startMatch(state);
      whistle(1);
    }
  },
  onClick() { ensureAudio(); },
});

function step(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  // Mode screenshot: terapkan preset sekali, lalu biarkan dunia berjalan.
  if (shotName && !shotApplied) {
    applyShot(state, shotName, seed);
    shotApplied = true;
  }

  // Jeda / ulang.
  if (input.pressedPause) {
    input.pressedPause = false;
    if (state.phase === 'play') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'play';
  }
  if (input.pressedRestart) {
    input.pressedRestart = false;
    const fresh = createMatch({ seed, quick, weather: state.weather });
    Object.keys(state).forEach((k) => delete state[k]);
    Object.assign(state, fresh);
    startMatch(state);
  }
  if (input.weatherKey) {
    state.weather = input.weatherKey;
    input.weatherKey = null;
  }
  if (input.pressedEnter) {
    input.pressedEnter = false;
    if (state.phase === 'title') { startMatch(state); whistle(1); }
    else if (state.phase === 'fulltime') {
      const fresh = createMatch({ seed: seed + 1, quick, weather: state.weather });
      Object.keys(state).forEach((k) => delete state[k]);
      Object.assign(state, fresh);
      startMatch(state);
    }
  }

  // Suara mengikuti peristiwa.
  if (state.phase === 'goal' && lastPhase !== 'goal') {
    startChant();
    setTimeout(stopChant, 3200);
  }
  if (state.score.home + state.score.away > lastScore.home + lastScore.away) {
    lastScore = { ...state.score };
    kickThump(90);
  }
  if (state.phase === 'fulltime' && lastPhase !== 'fulltime') whistle(3);
  if (state.phase === 'halftime' && lastPhase !== 'halftime') whistle(2);
  lastPhase = state.phase;

  // Tembakan keyboard: tahan Z/Spasi = isi power, lepas = tembak.
  if (state.phase === 'play' && state.ball.owner === state.controlled) {
    if (input.space && !state.setPiece) {
      input.shotPower = Math.min(100, (input.shotPower || 0) + 120 * dt);
    } else if (!input.space && input.shotPower > 75 && state.ball.owner) {
      // Dilepas setelah mengisi: tembak ke arah gawang lawan.
      input.pressedShoot = true;
      input.shotPower = 70;
    } else if (!input.space) {
      input.shotPower = 70;
    }
  }

  // Mode screenshot: bekukan dunia setelah preset diterapkan (2 frame) —
  // bola, banner, dan pemain tetap persis seperti yang ditata shots.js,
  // sementara gelombang penonton tetap beranimasi lewat tickCrowd.
  const frozenShot = shotName && shotApplied && shotFrames >= 2;
  if (frozenShot) {
    state.time += dt;
    tickCrowd(state.crowd, dt);
  } else {
    update(state, input, dt);
  }
  render(ctx, state);

  // Sinyal siap screenshot: 3 frame setelah preset diterapkan.
  if (shotName && shotApplied) {
    shotFrames++;
    if (shotFrames >= 3) window.__shotReady = true;
  }
  requestAnimationFrame(step);
}

window.__soccer = {
  state,
  input,
  start: () => startMatch(state),
  clockText: () => clockText(state),
  version: 'derby-senja-1.0',
};

// Kait debug untuk playtest/probe otomatis (bukan bagian dari permainan).
window.__soccerDebug = {
  through: () => doThroughBall(state),
  pass: () => doShortPass(state),
  shoot: () => doShoot(state, undefined, undefined, 80),
};

requestAnimationFrame(step);
