// render.js — semua yang terlihat di layar, digambar di satu canvas 1280x720.
// Tiga lapis HUD yang padat: (1) scoreboard atas — klub, skor, jam, babak,
// cuaca, penghitung THROUGH; (2) banner tengah — payoff tiap aksi bernama;
// (3) strip bawah — kartu pemain + stamina, cuaca, kontrol, dan posisi liga.
// Arah seni "SENJA": poster datar, tribun bata, garis kapur putih.

import { PITCH, PALETTE, CLUBS, WEATHER, CONTROLS, clamp, dist } from './config.js';
import { fanJump } from './crowdRoar.js';
import { weatherCallout } from './weatherGrip.js';

const W = 1280, H = 720;

function club(id) { return CLUBS.find((c) => c.id === id); }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, state) {
  const night = state.weather === 'malam';
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (night) { g.addColorStop(0, '#1c1440'); g.addColorStop(1, '#3b2360'); }
  else { g.addColorStop(0, '#f4842b'); g.addColorStop(0.45, '#e85d3d'); g.addColorStop(1, '#7a2e4d'); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (night) {
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 40; i++) {
      const x = (i * 173) % W, y = (i * 97) % 70;
      ctx.globalAlpha = 0.5 + (i % 3) * 0.2;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

function drawStands(ctx, state) {
  // Tribun: empat sisi di sekeliling lapangan, bata senja.
  ctx.fillStyle = PALETTE.standDark;
  ctx.fillRect(28, 52, W - 56, H - 104);
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(36, 60, W - 72, H - 120);
  // Penonton: titik-titik berwarna yang melompat saat gelombang gol.
  const t = state.time;
  let idx = 0;
  const total = 420;
  for (let i = 0; i < total; i++) {
    let x, y;
    const side = i % 4;
    const k = Math.floor(i / 4);
    if (side === 0) { x = 44 + (k % 58) * 20; y = 66 + Math.floor(k / 58) * 9; }
    else if (side === 1) { x = 44 + (k % 58) * 20; y = 648 - Math.floor(k / 58) * 9; }
    else if (side === 2) { x = 44 + Math.floor(k / 26) * 9; y = 84 + (k % 26) * 20; }
    else { x = 1228 - Math.floor(k / 26) * 9; y = 84 + (k % 26) * 20; }
    const jump = fanJump(state.crowd, idx++, total, t);
    // Penonton yang melompat (gelombang gol) digambar lebih besar + kuning.
    if (jump > 8) {
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(x - 1, y - jump, 7, 7);
    } else {
      ctx.fillStyle = (i % 5 === 0) ? PALETTE.crowdB : (i % 3 === 0 ? '#ff8fa3' : PALETTE.crowdA);
      ctx.fillRect(x, y - jump, 5, 5);
    }
  }
  // Lampu sorot di kondisi malam.
  if (state.weather === 'malam') {
    ctx.fillStyle = 'rgba(255,209,102,0.10)';
    for (const [x, y] of [[120, 70], [1160, 70], [120, 650], [1160, 650]]) {
      ctx.beginPath(); ctx.arc(x, y, 120, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawPitch(ctx, state) {
  const night = state.weather === 'malam';
  // Rumput berjalur.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? PALETTE.grassA : PALETTE.grassB;
    if (night) ctx.fillStyle = i % 2 ? '#2f7a3c' : '#2a6e36';
    ctx.fillRect(PITCH.left + i * ((PITCH.right - PITCH.left) / 10), PITCH.top, (PITCH.right - PITCH.left) / 10 + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Garis tengah + lingkaran tengah.
  ctx.beginPath();
  ctx.moveTo(PITCH.centerX, PITCH.top); ctx.lineTo(PITCH.centerX, PITCH.bottom); ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.centerX, PITCH.centerY, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath(); ctx.arc(PITCH.centerX, PITCH.centerY, 4, 0, Math.PI * 2); ctx.fill();
  // Kotak penalti + kotak gawang, kedua sisi.
  for (const dir of [1, -1]) {
    const bx = dir === 1 ? PITCH.right : PITCH.left;
    ctx.strokeRect(dir === 1 ? bx - 150 : bx, PITCH.centerY - 130, 150, 260);
    ctx.strokeRect(dir === 1 ? bx - 62 : bx, PITCH.centerY - 74, 62, 148);
    ctx.beginPath(); ctx.arc(dir === 1 ? bx - 104 : bx + 104, PITCH.centerY, 3, 0, Math.PI * 2); ctx.fill();
  }
  // Titik sudut.
  for (const [x, y] of [[PITCH.left, PITCH.top], [PITCH.right, PITCH.top], [PITCH.left, PITCH.bottom], [PITCH.right, PITCH.bottom]]) {
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke();
  }
  // Gawang: tiang + jaring.
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? PITCH.right : PITCH.left;
    const gx2 = gx + dir * PITCH.goalDepth;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(Math.min(gx, gx2), PITCH.centerY - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(gx + dir * (i * PITCH.goalDepth / 5), PITCH.centerY - PITCH.goalHalf); ctx.lineTo(gx + dir * (i * PITCH.goalDepth / 5), PITCH.centerY + PITCH.goalHalf); ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      const y = PITCH.centerY - PITCH.goalHalf + i * (PITCH.goalHalf * 2 / 6);
      ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx2, y); ctx.stroke();
    }
  }
}

function drawThroughLine(ctx, state) {
  const th = state.pendingThrough;
  if (!th || state.phase !== 'play') return;
  const ball = state.ball;
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ball.startX || ball.x, ball.startY || ball.y); ctx.lineTo(th.target.x, th.target.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffb703';
  ctx.beginPath(); ctx.arc(th.target.x, th.target.y, 22 + Math.sin(state.time * 6) * 4, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RUANG', th.target.x, th.target.y + 38);
  ctx.restore();
}

function drawPlayer(ctx, state, p) {
  const c = club(p.club);
  const isCtrl = state.controlled === p;
  const tired = p.stamina < 30;
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Badan: lingkaran kit + nomor.
  ctx.fillStyle = c.color;
  ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = isCtrl ? 3 : 1.5;
  ctx.strokeStyle = isCtrl ? '#ffb703' : c.trim;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Arah hadap (tanda kecil).
  if (p.vx || p.vy) {
    const len = Math.hypot(p.vx, p.vy) || 1;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + (p.vx / len) * 19, p.y + (p.vy / len) * 19); ctx.stroke();
  }
  // Cincin stamina untuk pemain yang dikendalikan.
  if (isCtrl) {
    ctx.strokeStyle = tired ? '#ff4444' : '#7CFC98';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 18, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(p.name, p.x, p.y - 30);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = tired ? '#ff8888' : '#d8ffd8';
    ctx.fillText(`${p.pos} · STA ${Math.round(p.stamina)}${tired ? ' · LELAH' : ''}`, p.x, p.y - 44);
  }
  // Label sentuhan pertama.
  if (p.touchT > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(p.touchText, p.x, p.y - 30);
  }
  // Kilau jebakan offside.
  if (p.trapFlash > 0) {
    ctx.strokeStyle = `rgba(255,80,80,${clamp(p.trapFlash, 0, 1)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawBall(ctx, state) {
  const ball = state.ball;
  // Jejak.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    ctx.fillStyle = `rgba(255,255,255,${0.05 + (i / ball.trail.length) * 0.16})`;
    ctx.beginPath(); ctx.arc(t.x, t.y, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Bayangan di tanah + bola (naik setinggi z).
  ctx.fillStyle = PALETTE.ballShadow;
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 4, 8 - Math.min(ball.z / 12, 4), 4, 0, 0, Math.PI * 2); ctx.fill();
  const by = ball.y - ball.z;
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath(); ctx.arc(ball.x, by, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#14213d'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#14213d';
  ctx.beginPath(); ctx.arc(ball.x - 2, by - 1, 2, 0, Math.PI * 2); ctx.fill();
}

function drawRain(ctx, state) {
  if (state.weather !== 'hujan') return;
  ctx.strokeStyle = 'rgba(180,220,255,0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const x = ((i * 173 + state.time * 260) % W);
    const y = ((i * 331 + state.time * 520) % H);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 12); ctx.stroke();
  }
}

function drawScoreboard(ctx, state) {
  const w = 560, x = (W - w) / 2, y = 8;
  ctx.fillStyle = 'rgba(20,33,61,0.92)';
  roundRect(ctx, x, y, w, 46, 10); ctx.fill();
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, x, y, w, 4, 2); ctx.fill();
  ctx.textBaseline = 'middle';
  // Baris atas: cuaca (kiri) — THROUGH (kanan).
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(WEATHER[state.weather].label, x + 12, y + 15);
  ctx.fillStyle = '#ffb703';
  ctx.textAlign = 'right';
  ctx.fillText(`THROUGH ×${state.stats.linesBroken.home}`, x + w - 12, y + 15);
  // Tengah: SEN — skor — PEL (posisi dijauhkan dari label tepi).
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('SEN', x + 104, y + 24);
  ctx.fillText('PEL', x + w - 104, y + 24);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${state.score.home} — ${state.score.away}`, x + w / 2, y + 22);
  // Baris bawah: nama liga (kiri) — jam + babak (tengah) — mekanik (kanan).
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb3d9';
  ctx.fillText('DERBY SENJA', x + 12, y + 38);
  const mins = Math.floor(state.clock) + (state.half - 1) * 45;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'center';
  ctx.fillText(`${String(Math.min(mins, 90)).padStart(2, '0')}'  ·  BABAK ${state.half}`, x + w / 2, y + 38);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#9fb3d9';
  ctx.textAlign = 'right';
  ctx.fillText('THE THROUGH LINE', x + w - 12, y + 38);
}

function drawBanner(ctx, state) {
  if (!state.banner || state.bannerT <= 0) return;
  const a = clamp(state.bannerT, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillStyle = 'rgba(20,33,61,0.85)';
  const tw = ctx.measureText(state.banner.text).width;
  roundRect(ctx, W / 2 - tw / 2 - 30, 250, tw + 60, 66, 12); ctx.fill();
  ctx.fillStyle = '#ffb703';
  ctx.fillText(state.banner.text, W / 2, 284);
  if (state.banner.sub) {
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.banner.sub, W / 2, 330);
  }
  ctx.restore();
}

function drawBottomStrip(ctx, state) {
  const y = H - 56;
  ctx.fillStyle = 'rgba(20,33,61,0.92)';
  roundRect(ctx, 28, y, W - 56, 44, 10); ctx.fill();
  const me = state.controlled;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(me ? `${me.name}  #${me.num}  ${me.pos}` : '—', 44, y + 14);
  // Bar stamina.
  if (me) {
    ctx.fillStyle = '#333';
    roundRect(ctx, 44, y + 26, 190, 9, 4); ctx.fill();
    ctx.fillStyle = me.stamina < 30 ? '#ff4444' : '#7CFC98';
    roundRect(ctx, 44, y + 26, 190 * (me.stamina / 100), 9, 4); ctx.fill();
    ctx.fillStyle = '#9fb3d9'; ctx.font = '11px sans-serif';
    ctx.fillText(`STAMINA ${Math.round(me.stamina)}`, 242, y + 31);
  }
  // Tengah: cuaca + payoff.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px sans-serif';
  ctx.fillText(weatherCallout(state.weather), W / 2, y + 14);
  ctx.fillStyle = '#ffffff'; ctx.font = '12px sans-serif';
  const th = state.stats;
  ctx.fillText(`THROUGH ${th.throughOk.home}/${th.through.home}  ·  LINE BROKEN ${th.linesBroken.home}  ·  WAKTU DIDAPAT +${th.timeGained.home.toFixed(1)}s  ·  TEMBAKAN ${th.shots.home}`, W / 2, y + 31);
  // Kanan: kontrol.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fb3d9'; ctx.font = '11px sans-serif';
  ctx.fillText('X umpan · C THE THROUGH LINE · Z tembak · Shift sprint', W - 44, y + 14);
  const pos = leaguePosition(state, 'senja');
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Liga Senja: SENJA FC peringkat #${pos} · 12 klub · 32 pemain · 3 cuaca`, W - 44, y + 31);
}

export function leaguePosition(state, clubId) {
  const rows = state.table.map((r) => ({ ...r, pts: r.w * 3 + r.d }));
  rows.sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga));
  return rows.findIndex((r) => r.id === clubId) + 1;
}

function drawSetPieceUI(ctx, state) {
  const sp = state.setPiece;
  if (!sp) return;
  const dir = sp.team === 'home' ? 1 : -1;
  const gx = sp.team === 'home' ? PITCH.right : PITCH.left;
  const aimY = clamp(sp.aimY ?? PITCH.centerY, PITCH.top, PITCH.bottom);
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(gx, aimY); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffb703';
  ctx.beginPath(); ctx.arc(gx, aimY, 8, 0, Math.PI * 2); ctx.fill();
  // Power bar.
  ctx.fillStyle = 'rgba(20,33,61,0.9)';
  roundRect(ctx, W / 2 - 150, 120, 300, 22, 8); ctx.fill();
  ctx.fillStyle = sp.power > 80 ? '#ff4444' : '#ffb703';
  roundRect(ctx, W / 2 - 146, 124, 292 * (sp.power / 100), 14, 6); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${sp.kind === 'freekick' ? 'TENDANGAN BEBAS' : sp.kind === 'penalty' ? 'PENALTI' : sp.kind === 'corner' ? 'KORNER' : 'TENDANGAN GAWANG'} — POWER ${Math.round(sp.power)}`, W / 2, 112);
  ctx.font = '12px sans-serif';
  ctx.fillText('Arahkan dengan mouse · tahan Spasi untuk power · lepas untuk menendang', W / 2, 156);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(16,12,34,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('DERBY SENJA', W / 2, 170);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('★ THE THROUGH LINE ★', W / 2, 222);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Umpan terobosan ke ruang — pecahkan garis, ukur waktumu.', W / 2, 256);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('SENJA FC  vs  PELITA JAYA', W / 2, 308);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#9fb3d9';
  ctx.fillText('Liga Senja · 12 klub · 32 pemain bernama · 3 kondisi lapangan · 2 babak × 45 menit', W / 2, 336);
  // Cuaca.
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PILIH CUACA  —  [1] KERING   [2] HUJAN (GRIP -18%)   [3] MALAM', W / 2, 392);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`Cuaca: ${WEATHER[state.weather].label} — ${WEATHER[state.weather].note}`, W / 2, 418);
  // Kontrol.
  ctx.fillStyle = '#ffffff'; ctx.font = '14px sans-serif';
  CONTROLS.forEach((c, i) => {
    ctx.fillText(`${c[0]} — ${c[1]}`, W / 2, 452 + i * 22);
  });
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('TEKAN ENTER UNTUK KICK-OFF', W / 2, 640);
}

function drawResult(ctx, state) {
  ctx.fillStyle = 'rgba(16,12,34,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('FULL-TIME', W / 2, 66);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`SENJA FC  ${state.score.home} — ${state.score.away}  PELITA JAYA`, W / 2, 112);
  const verdict = state.score.home > state.score.away ? 'SENJA FC MENANG — garis berhasil dipecahkan!'
    : state.score.home < state.score.away ? 'PELITA JAYA MENANG — garis Senja dipotong.'
    : 'IMBANG — dua garis sama-sama keras.';
  ctx.font = '16px sans-serif'; ctx.fillStyle = '#ffd9a0';
  ctx.fillText(verdict, W / 2, 146);

  // Panel kiri: pencetak gol + statistik THE THROUGH LINE.
  const px = 90, py = 178, pw = 500, ph = 300;
  ctx.fillStyle = 'rgba(20,33,61,0.95)';
  roundRect(ctx, px, py, pw, ph, 12); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb703'; ctx.font = 'bold 16px sans-serif';
  ctx.fillText('PENCETAK GOL', px + 18, py + 26);
  ctx.fillStyle = '#ffffff'; ctx.font = '14px sans-serif';
  if (!state.scorers.length) ctx.fillText('Tidak ada gol — pertahanan menang malam ini.', px + 18, py + 52);
  state.scorers.slice(0, 6).forEach((s, i) => {
    ctx.fillText(`${s.minute}'  ${s.name}  (${s.team === 'home' ? 'SEN' : 'PEL'})`, px + 18, py + 52 + i * 22);
  });
  const th = state.stats;
  ctx.fillStyle = '#ffb703'; ctx.font = 'bold 16px sans-serif';
  ctx.fillText('THE THROUGH LINE', px + 18, py + 196);
  ctx.fillStyle = '#ffffff'; ctx.font = '14px sans-serif';
  ctx.fillText(`Umpan terobosan: ${th.throughOk.home}/${th.through.home} berhasil`, px + 18, py + 222);
  ctx.fillText(`LINE BROKEN: ${th.linesBroken.home} kali`, px + 18, py + 246);
  ctx.fillText(`Waktu total didapat: +${th.timeGained.home.toFixed(1)} detik`, px + 18, py + 270);
  ctx.fillText(`Tembakan: ${th.shots.home} · Umpan: ${th.passesOk.home}/${th.passes.home} · Tekel: ${th.tackles.home}`, px + 18, py + 292);

  // Panel kanan: klasemen + top skor.
  const qx = 640, qy = 178, qw = 550, qh = 300;
  ctx.fillStyle = 'rgba(20,33,61,0.95)';
  roundRect(ctx, qx, qy, qw, qh, 12); ctx.fill();
  ctx.fillStyle = '#ffb703'; ctx.font = 'bold 16px sans-serif';
  ctx.fillText('KLASEMEN LIGA SENJA', qx + 18, qy + 26);
  ctx.fillStyle = '#ffffff'; ctx.font = '13px sans-serif';
  const rows = state.table.map((r) => ({ ...r, pts: r.w * 3 + r.d }));
  rows.sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga));
  rows.slice(0, 6).forEach((r, i) => {
    const c = club(r.id);
    const hl = r.id === 'senja' || r.id === 'pelita';
    ctx.fillStyle = hl ? '#ffb703' : '#ffffff';
    ctx.fillText(`${i + 1}. ${c.name}   ${r.p}M  ${r.w}W ${r.d}D ${r.l}L  ${r.gf}-${r.ga}  ${r.pts} pts`, qx + 18, qy + 52 + i * 21);
  });
  ctx.fillStyle = '#ffb703'; ctx.font = 'bold 16px sans-serif';
  ctx.fillText('TOP SKOR', qx + 18, qy + 190);
  ctx.fillStyle = '#ffffff'; ctx.font = '13px sans-serif';
  state.topScorers.slice(0, 4).forEach((s, i) => {
    ctx.fillText(`${i + 1}. ${s.name} (${club(s.club).short}) — ${s.goals} gol`, qx + 18, qy + 216 + i * 21);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fb3d9'; ctx.font = '13px sans-serif';
  ctx.fillText('Tekan R untuk laga ulang · 12 klub · 32 pemain · 3 cuaca · Trofi Liga Senja menanti juara', W / 2, 516);
}

function drawHalftime(ctx, state) {
  ctx.fillStyle = 'rgba(16,12,34,0.66)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb703'; ctx.font = 'bold 44px sans-serif';
  ctx.fillText('HALF-TIME', W / 2, 300);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SENJA FC  ${state.score.home} — ${state.score.away}  PELITA JAYA`, W / 2, 350);
  ctx.font = '15px sans-serif'; ctx.fillStyle = '#ffd9a0';
  ctx.fillText(`LINE BROKEN ${state.stats.linesBroken.home} kali · waktu didapat +${state.stats.timeGained.home.toFixed(1)}s`, W / 2, 386);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(16,12,34,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px sans-serif';
  ctx.fillText('JEDA  —  tekan P untuk lanjut', W / 2, 360);
}

export function render(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, state);
  drawStands(ctx, state);
  drawPitch(ctx, state);
  drawThroughLine(ctx, state);
  // Urutkan gambar pemain dari atas ke bawah supaya kaki tidak menimpa kepala.
  const players = [...state.home, ...state.away].sort((a, b) => a.y - b.y);
  for (const p of players) drawPlayer(ctx, state, p);
  drawBall(ctx, state);
  drawRain(ctx, state);
  if (state.phase === 'setpiece') drawSetPieceUI(ctx, state);
  ctx.restore();

  // HUD selalu di atas, tanpa goyangan. Layar hasil punya panelnya sendiri,
  // jadi scoreboard + strip bawah disembunyikan saat full-time.
  if (state.phase !== 'fulltime') drawScoreboard(ctx, state);
  drawBanner(ctx, state);
  if (state.phase !== 'title' && state.phase !== 'fulltime') drawBottomStrip(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'halftime') drawHalftime(ctx, state);
  if (state.phase === 'fulltime') drawResult(ctx, state);
  if (state.phase === 'paused') drawPaused(ctx);
  // Footer strip — branding mekanik + angka konten, selalu terlihat.
  ctx.fillStyle = 'rgba(20,33,61,0.85)';
  ctx.fillRect(0, H - 18, W, 18);
  ctx.fillStyle = '#9fb3d9'; ctx.font = '11px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('DERBY SENJA · THE THROUGH LINE · 12 KLUB · 32 PEMAIN · 3 CUACA · LIGA SENJA 2026 · TROFI MENANTI JUARA', W / 2, H - 9);
}
