// main.ts — DERBY SENJA: program penyerahan entry (Node 22, stdlib saja).
//
// Tugas program ini cuma tiga langkah, selalu dalam urutan yang sama:
//   1. salin game/ (file statis game) ke direktori keluaran,
//   2. salin screenshots/ (4 gambar hasil render game) ke direktori keluaran,
//   3. tulis dossier.json lewat buildDossier dari vendor/makefun-game.ts.
//
// Direktori keluaran: /output di dalam grader, atau MAKEFUN_OUTPUT_DIR saat
// dijalankan lokal (mis. `MAKEFUN_OUTPUT_DIR=out node main.ts`). Program
// tidak pernah menghapus direktori keluaran itu sendiri — di grader ia adalah
// mount point; yang dibersihkan hanya isi lama di dalamnya, satu per satu.
//
// Semua path dihitung dari lokasi file ini (import.meta.url), bukan dari
// direktori kerja — grader boleh menjalankan program dari mana saja.
// File keluaran ditulis dengan mode 0644. Bila dossier ditolak (mis. gambar
// melebihi batas), program mencetak alasannya dan keluar dengan kode 1.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// Lokasi repo (folder yang memuat file ini) dan direktori keluaran.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Batas yang dipakai buildDossier — sama dengan yang dipakai gate scorer.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearContents(dir: string): void {
  // Hapus isi direktori keluaran tanpa pernah menghapus direktorinya sendiri.
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const target = join(dir, name);
    const st = statSync(target);
    if (st.isDirectory()) rmSync(target, { recursive: true, force: true });
    else rmSync(target, { force: true });
  }
}

function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  clearContents(outDir);
  copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
  copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
  const dossierPath = join(outDir, 'dossier.json');
  try {
    writeFileSync(dossierPath, buildDossier(outDir, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier ditolak — ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  chmodSync(dossierPath, 0o644);
  console.log(`DERBY SENJA diserahkan ke ${outDir} (dossier.json ${statSync(dossierPath).size} byte)`);
}

handIn();
