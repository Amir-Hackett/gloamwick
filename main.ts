// Gloamwick's hand-in (Node 22, standard library only). Copies the static game in game/ and the
// screenshots in screenshots/ to the output folder, then writes dossier.json with the kit's
// buildDossier. The grader's output folder is /output; MAKEFUN_OUTPUT_DIR replaces it locally.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's limits, as the rules state them. */
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyFolder(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) throw new Error(`${name}/ is missing beside main.ts`);
  cpSync(from, join(outputDir, name), { recursive: true });
}

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  copyFolder('game');
  copyFolder('screenshots');
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, scorerCaps));
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    console.error(`main.ts: buildDossier refused the entry: ${error.message}`);
    process.exitCode = 1;
  }
}

handIn();
