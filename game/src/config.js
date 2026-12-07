// DERBY SENJA — config.js
// Satu-satunya tempat data statis tinggal: ukuran lapangan, palet seni "SENJA",
// 12 klub Liga Senja, 32 pemain bernama, 3 kondisi lapangan, dan angka-angka
// penyeimbang. Tidak ada logika pertandingan di sini — hanya fakta yang dibaca
// modul lain, supaya mengubah angka tidak pernah menyentuh cara main.

export const PITCH = {
  // Lapangan dalam koordinat dunia (canvas 1280x720, tribun di sekelilingnya).
  left: 96, top: 104, right: 1184, bottom: 616,
  goalHalf: 62,          // setengah lebar gawang (px)
  goalDepth: 26,         // kedalaman gawang di luar garis
  centerX: 640, centerY: 360,
};

export const MATCH = {
  halfMinutes: 45,       // satu babak = 45 menit pertandingan
  secondsPerMinute: 1,   // 1 detik nyata = 1 menit pertandingan
  quickHalfSeconds: 10,  // ?quick=1: babak dipersingkat untuk playtest
  playersPerTeam: 6,     // 5 pemain lapangan + 1 kiper
  winPoints: 3,
};

export const PALETTE = {
  // Arah seni "SENJA": poster datar senja — hijau lapangan berlapis, tribun
  // oranye bata, garis kapur putih, langit malam ungu di kondisi Malam.
  grassA: '#3f9e4d', grassB: '#379147',
  line: '#f4f1e6', chalk: '#ffffff',
  stand: '#b4552d', standDark: '#8f3f20', crowdA: '#ffd9a0', crowdB: '#7ec8e3',
  nightSky: '#241a3d', nightGlow: '#ffd166',
  homeKit: '#ff7a1a', homeTrim: '#ffffff',
  awayKit: '#1f6feb', awayTrim: '#ffd166',
  ball: '#ffffff', ballShadow: 'rgba(0,0,0,0.35)',
  hud: '#14213d', hudText: '#ffffff', accent: '#ffb703',
};

// 12 klub Liga Senja (fiktif — bukan klub nyata mana pun).
export const CLUBS = [
  { id: 'senja',   name: 'Senja FC',       short: 'SEN', color: '#ff7a1a', trim: '#ffffff', city: 'Kota Senja' },
  { id: 'pelita',  name: 'Pelita Jaya',    short: 'PEL', color: '#1f6feb', trim: '#ffd166', city: 'Pelita' },
  { id: 'garuda',  name: 'Garuda Muda',    short: 'GAR', color: '#d62828', trim: '#ffffff', city: 'Garuda' },
  { id: 'ombak',   name: 'Ombak Biru',     short: 'OMB', color: '#00b4d8', trim: '#ffffff', city: 'Ombak' },
  { id: 'merapi',  name: 'Merapi United',  short: 'MER', color: '#7b2cbf', trim: '#ffd166', city: 'Merapi' },
  { id: 'cendra',  name: 'Cendrawasih',    short: 'CEN', color: '#2a9d8f', trim: '#ffffff', city: 'Cendrawasih' },
  { id: 'komodo',  name: 'Komodo FC',      short: 'KOM', color: '#80b918', trim: '#14213d', city: 'Komodo' },
  { id: 'bromo',   name: 'Bromo Rovers',   short: 'BRO', color: '#5a189a', trim: '#ffffff', city: 'Bromo' },
  { id: 'toba',    name: 'Danau Toba',     short: 'TOB', color: '#0077b6', trim: '#90e0ef', city: 'Toba' },
  { id: 'rimba',   name: 'Rimba FC',       short: 'RIM', color: '#386641', trim: '#ffd166', city: 'Rimba' },
  { id: 'pesisir', name: 'Pesisir United', short: 'PES', color: '#e9c46a', trim: '#14213d', city: 'Pesisir' },
  { id: 'langit',  name: 'Langit Sore',    short: 'LAN', color: '#ef476f', trim: '#ffffff', city: 'Langit' },
];

// Skuad penuh dua tim yang bertanding malam ini (6 pemain tiap tim).
export const SQUADS = {
  senja: [
    { name: 'Dimas Anggara',  num: 10, pos: 'AM', pace: 88, pass: 91, shot: 84, stamina: 90, captain: true },
    { name: 'Raka Pratama',   num: 9,  pos: 'ST', pace: 90, pass: 74, shot: 92, stamina: 84 },
    { name: 'Bima Sakti',     num: 7,  pos: 'RW', pace: 93, pass: 80, shot: 82, stamina: 86 },
    { name: 'Fajar Nugroho',  num: 8,  pos: 'CM', pace: 82, pass: 88, shot: 76, stamina: 92 },
    { name: 'Agus Wibowo',    num: 4,  pos: 'CB', pace: 78, pass: 76, shot: 60, stamina: 88 },
    { name: 'Yoga Saputra',   num: 1,  pos: 'GK', pace: 70, pass: 70, shot: 40, stamina: 95 },
  ],
  pelita: [
    { name: 'Rizky Ramadhan', num: 9,  pos: 'ST', pace: 89, pass: 72, shot: 90, stamina: 83 },
    { name: 'Andi Wijaya',    num: 10, pos: 'AM', pace: 86, pass: 89, shot: 82, stamina: 88, captain: true },
    { name: 'Putra Mahesa',   num: 7,  pos: 'LW', pace: 91, pass: 78, shot: 80, stamina: 85 },
    { name: 'Sigit Prasetyo', num: 6,  pos: 'DM', pace: 80, pass: 84, shot: 68, stamina: 90 },
    { name: 'Eko Purnomo',    num: 5,  pos: 'CB', pace: 77, pass: 74, shot: 58, stamina: 87 },
    { name: 'Budi Santoso',   num: 1,  pos: 'GK', pace: 68, pass: 68, shot: 38, stamina: 94 },
  ],
};

// Bintang 10 klub lain — mengisi klasemen dan daftar top skor (total 32 nama).
export const STARS = {
  garuda: ['Arif Hidayat', 'Dewa Kusuma'],
  ombak: ['Gilang Ramadhan', 'Nanda Pratama'],
  merapi: ['Hendra Gunawan', 'Yoga Firmansyah'],
  cendra: ['Made Wirawan', 'Kadek Suartana'],
  komodo: ['Rian Saputra', 'Doni Kusuma'],
  bromo: ['Fikri Maulana', 'Bagas Prakoso'],
  toba: ['Hotman Sitorus', 'Jhon Panjaitan'],
  rimba: ['Eko Wahyudi', 'Slamet Riyadi'],
  pesisir: ['Rizal Fahmi', 'Iqbal Ramadhan'],
  langit: ['Dedi Kurniawan', 'Farhan Aziz'],
};

// Klasemen awal Liga Senja sebelum laga malam ini (10 klub lain sudah main).
export const TABLE_SEED = [
  { id: 'garuda', p: 9, w: 6, d: 2, l: 1, gf: 17, ga: 8 },
  { id: 'ombak',  p: 9, w: 6, d: 1, l: 2, gf: 15, ga: 9 },
  { id: 'senja',  p: 9, w: 5, d: 3, l: 1, gf: 16, ga: 9 },
  { id: 'merapi', p: 9, w: 5, d: 2, l: 2, gf: 14, ga: 10 },
  { id: 'pelita', p: 9, w: 5, d: 1, l: 3, gf: 13, ga: 11 },
  { id: 'cendra', p: 9, w: 4, d: 3, l: 2, gf: 12, ga: 10 },
  { id: 'komodo', p: 9, w: 4, d: 2, l: 3, gf: 11, ga: 11 },
  { id: 'toba',   p: 9, w: 3, d: 3, l: 3, gf: 10, ga: 11 },
  { id: 'bromo',  p: 9, w: 3, d: 2, l: 4, gf: 9,  ga: 12 },
  { id: 'rimba',  p: 9, w: 2, d: 3, l: 4, gf: 8,  ga: 13 },
  { id: 'pesisir',p: 9, w: 1, d: 3, l: 5, gf: 7,  ga: 14 },
  { id: 'langit', p: 9, w: 1, d: 1, l: 7, gf: 6,  ga: 18 },
];

// Top skor awal (gol) — diperbarui oleh gol di laga ini.
export const SCORERS_SEED = [
  { name: 'Raka Pratama',   club: 'senja',  goals: 8 },
  { name: 'Rizky Ramadhan', club: 'pelita', goals: 7 },
  { name: 'Arif Hidayat',   club: 'garuda', goals: 7 },
  { name: 'Gilang Ramadhan',club: 'ombak',  goals: 6 },
  { name: 'Dimas Anggara',  club: 'senja',  goals: 5 },
  { name: 'Hendra Gunawan', club: 'merapi', goals: 5 },
  { name: 'Made Wirawan',   club: 'cendra', goals: 4 },
  { name: 'Andi Wijaya',    club: 'pelita', goals: 4 },
];

// Tiga kondisi lapangan — masing-masing mengubah grip dan kecepatan bola.
export const WEATHER = {
  kering: { label: 'KERING',  grip: 1.0,  ballSpeed: 1.0,  rain: false, night: false, note: 'Lapangan kering — bola meluncur penuh' },
  hujan:  { label: 'HUJAN',   grip: 0.82, ballSpeed: 0.9,  rain: true,  night: false, note: 'HUJAN — GRIP -18%, bola melambat' },
  malam:  { label: 'MALAM',   grip: 0.94, ballSpeed: 0.95, rain: false, night: true,  note: 'MALAM — lampu sorot, grip -6%' },
};

export const CONTROLS = [
  ['WASD / Panah', 'Gerak'],
  ['X / Klik rekan', 'Umpan pendek'],
  ['C / Shift+Klik', 'THE THROUGH LINE'],
  ['Z / Spasi / Klik gawang', 'Tembak'],
  ['Shift', 'Sprint (kuras stamina)'],
  ['P', 'Jeda'], ['R', 'Ulang laga'], ['1/2/3', 'Cuaca'],
];

// RNG kecil yang bisa di-seed supaya screenshot deterministis.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function lerp(a, b, t) { return a + (b - a) * t; }
