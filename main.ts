// Lentera Langit hand-in program.
//
// The grader runs this file with plain Node from an unrelated working
// directory, a read-only repository and a writable /output mount. So every
// path below is anchored to this file's own location, never to the cwd,
// and /output itself is treated as furniture: we clear what is inside it,
// we never remove or recreate the mount point.
//
// What lands in the output directory is exactly the entry: the playable
// game under game/, the four screenshots under screenshots/, and a
// dossier.json produced by the kit library from those two trees. Copying
// is done file by file in sorted order with fixed permission bits, so two
// runs over the same repository write byte-identical trees.

import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Caps the scorer hands to buildDossier for this bounty; passing the same
// numbers here means a local run fails exactly where the gate would.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Empty a directory without touching the directory itself. The output
// mount rejects being deleted, renamed or chmodded, so only its children
// are fair game.
function clearInside(dir: string): void {
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

// Recursively copy one tree, entries visited in name order so the result
// does not depend on filesystem enumeration order. Directories end up
// 0755 and files 0644 regardless of how the repository was checked out.
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  const names = readdirSync(from).sort();
  for (const name of names) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) {
      copyTree(src, dst);
    } else {
      copyFileSync(src, dst);
      chmodSync(dst, 0o644);
    }
  }
}

function main(): void {
  // Fail loudly here rather than hand the gate an empty shell: the entry
  // is only meaningful with a playable index page and its screenshots.
  for (const required of ['game/index.html', 'screenshots/1-play.jpg']) {
    if (!existsSync(join(repoRoot, required))) {
      throw new Error(`missing ${required} — refusing to hand in an incomplete entry`);
    }
  }
  if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });
  clearInside(outputDir);
  copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
  copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  chmodSync(join(outputDir, 'dossier.json'), 0o644);
  const shotCount = readdirSync(join(outputDir, 'screenshots')).length;
  console.log(`Lentera Langit handed in: game/, ${shotCount} screenshots, dossier.json`);
}

main();
