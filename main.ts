import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const source = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
// Refuse overlapping paths before clearing anything. The output mount itself is preserved.
if (dirname(output) === output || output === source || source.startsWith(output + '/') || output.startsWith(source + '/')) {
  console.error('Refusal: output must be separate from the source repository.');
  process.exit(1);
}
try {
  mkdirSync(output, { recursive: true });
  for (const entry of readdirSync(output)) rmSync(join(output, entry), { recursive: true, force: true });
  for (const folder of ['game', 'screenshots']) cpSync(join(source, folder), join(output, folder), { recursive: true });
  const bytes = buildDossier(output, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(output, 'dossier.json'), bytes);
  console.log(`Switchyard FC: game, screenshots and dossier written to ${output}`);
} catch (error) {
  const reasons = error instanceof AggregateError ? error.errors : [error];
  for (const reason of reasons) console.error(`Refusal: ${reason?.message || String(reason)}`);
  process.exitCode = 1;
}
