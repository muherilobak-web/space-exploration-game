// main.ts — program pengantar Suar Terakhir.
// Menyalin game/ dan screenshots/ ke folder keluaran, lalu meminta pustaka
// vendor menulis dossier.json di folder itu.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Dossier ditolak: ${err.message}${err.limit ? ` (batas: ${err.limit})` : ''}`);
  } else {
    console.error(`Dossier ditolak: ${(err as Error).message}`);
  }
  process.exit(1);
}
console.log(`Dossier ditulis ke ${join(outDir, 'dossier.json')}`);
console.log(`Keluaran: ${outDir} (game/ + screenshots/ + dossier.json)`);
