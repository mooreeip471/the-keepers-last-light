// The Keeper's Last Light — hand-in program for make.fun's escape room bounty.
// Copies this repository's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR when set, otherwise /output) and writes dossier.json
// there with the vendored make.fun library. Node 22, standard library only.
// Running it twice produces identical bytes: the previous copies are removed
// first, so nothing stale can leak into the dossier.
//
// Local check:  MAKEFUN_OUTPUT_DIR=/tmp/keeper-out node main.ts

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: dossier text budget, at most four
// screenshots of 256 KiB each, and the game tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handInGame(): void {
  mkdirSync(outputDir, { recursive: true });
  for (const part of ['game', 'screenshots']) {
    rmSync(join(outputDir, part), { recursive: true, force: true });
    cpSync(join(repoDir, part), join(outputDir, part), { recursive: true });
  }
  rmSync(join(outputDir, 'dossier.json'), { force: true });
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
}

try {
  handInGame();
  console.log(`handed in game/ and screenshots/ to ${outputDir} with dossier.json`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
