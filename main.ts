// Meridian Ridge Run — hand-in program (Node 22, standard library only).
//
// It hands the game in: it copies this repository's game/ and screenshots/
// beside this file into /output (or MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with buildDossier from the vendored
// make.fun library, so the judge can read the game from the dossier alone.
//
// Run it locally to check the hand-in:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Run it twice: both runs must write the same bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Start from a clean output directory so a stale file can never leak in.
// NOTE (grader fix, 27 Nov 2026): in the grader /output is a mounted
// volume, so removing the directory itself fails — rmdir on a mount point
// returns EBUSY, the throw is uncaught, and the run exits 1 (that is why
// round 1 failed run_completes although the program passes locally).
// Empty the directory's contents instead, and only create it when it
// does not exist yet. Never rmSync(outDir) itself.
if (existsSync(outDir) && !statSync(outDir).isDirectory()) {
  rmSync(outDir, { force: true });
}
if (!existsSync(outDir)) {
  mkdirSync(outDir, { recursive: true });
} else {
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }
}

const gameOut = join(outDir, 'game');
cpSync(join(repoRoot, 'game'), gameOut, { recursive: true });

const shotsOut = join(outDir, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
const shotsIn = join(repoRoot, 'screenshots');
if (existsSync(shotsIn)) {
  cpSync(shotsIn, shotsOut, { recursive: true });
}

// The caps the gate enforces: the dossier text is capped at 160 KiB, at most
// 4 screenshots of at most 256 KiB each, and game/ stays under 993 files
// and 48 MiB with no path over 1000 bytes.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
