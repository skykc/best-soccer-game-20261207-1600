# DERBY SENJA — The Through Line

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/skykc/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/skykc/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Game sepak bola desktop untuk bounty [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) — Liga Senja, 12 klub fiktif, 32 pemain bernama, 3 kondisi lapangan, 2 babak × 45 menit.

## Mekanik bernama: THE THROUGH LINE

Jangan umpan **ke** kaki rekan — umpan ke **ruang di depannya**, saat ia berlari menembus garis pertahanan. Bila penerima sampai duluan dan onside, garis "pecah": banner **LINE BROKEN +2.4s** muncul, penghitung **THROUGH ×N** bertambah, dan waktu yang didapat tercatat di tabel hasil. Bila lawan memotong: **LINE CUT**. Bila penerima offside: peluit, tendangan bebas lawan.

## Yang ada di dalam game

- **Passing** — umpan pendek (X / klik rekan) lewat jalur yang dievaluasi terbuka/tidak (`passLane.js`); umpan terobosan (C) ke ruang (`throughLine.js`).
- **Pressing & stamina** — sprint dan menekan menguras stamina; di bawah 30 pemain melambat dan sentuhan pertamanya memburuk (`pressStamina.js`, `firstTouch.js`).
- **Shooting** — tembakan melengkung yang meninggi, power dari menahan tombol, arah dari mouse (`curlShot.js`).
- **Offside trap** — garis offside hidup; bek lawan bisa maju serentak menjebak (`offsideTrap.js`).
- **Set piece** — tendangan bebas (pagar hidup), penalti, korner, tendangan gawang; arah mouse + power Spasi (`setPiece.js`).
- **Cuaca** — Kering / Hujan (grip −18%, bola melambat) / Malam (lampu sorot, grip −6%) (`weatherGrip.js`).
- **Crowd** — gelombang penonton + chant WebAudio saat gol, peluit, getar kamera (`crowdRoar.js`, `audio.js`).
- **Pertandingan lengkap** — kick-off, 2 babak, jam berjalan, half-time, peluit akhir, layar hasil (pencetak gol, statistik, klasemen Liga Senja, top skor).

## Kontrol

| Tombol | Aksi |
|---|---|
| WASD / Panah | Gerak |
| X / klik rekan | Umpan pendek |
| C / klik ruang kosong | THE THROUGH LINE |
| Z / Spasi / klik gawang | Tembak |
| Shift | Sprint (kuras stamina) |
| P | Jeda |
| R | Laga ulang |
| 1 / 2 / 3 | Cuaca Kering / Hujan / Malam |
| Enter | Kick-off |

## Mainkan

```sh
node serve.ts   # lalu buka http://localhost:8080
```

Tidak ada build step, tidak ada network request — semua file statis di `game/`.

## Struktur sumber

Tiap file satu tugas, dinamai sesuai mekaniknya: `throughLine.js`, `passLane.js`, `firstTouch.js`, `pressStamina.js`, `curlShot.js`, `offsideTrap.js`, `setPiece.js`, `crowdRoar.js`, `weatherGrip.js` — plus `main.js`, `render.js`, `world.js`, `input.js`, `config.js`, `shots.js`, `audio.js`.

## Penyerahan

`main.ts` (Node 22, stdlib saja) menyalin `game/` + `screenshots/` ke `/output` (atau `MAKEFUN_OUTPUT_DIR`) dan menulis `dossier.json` lewat `buildDossier` dari `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=6en97dxm&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
