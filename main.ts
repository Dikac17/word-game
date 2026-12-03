// Portmanteau Factory's hand-in (Node 22, standard library only): the game
// is this directory's game/ folder — plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library and no
// network request) — and this program hands it in. It copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. A previous run's output is cleared first, so files it
// left behind are never handed in again.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in
// all, or a path under game/ over 1000 bytes — game/ counts beside
// /output's own 1000-entry cap, its screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });

// A run must hand in only what the repository holds now. cpSync merges:
// a file a previous run left in game/ or screenshots/ — a renamed source,
// a dropped screenshot — would stay in /output and be handed in again,
// and a dossier.json from a successful run would stay behind after a
// failed one. So clear exactly the three entries this program owns first.
for (const name of ['game', 'screenshots', 'dossier.json']) {
  rmSync(join(outDir, name), { recursive: true, force: true });
}

// game/ is required before any copying: without this check cpSync would
// die on a missing directory with a bare ENOENT stack trace.
if (!isDir(join(here, 'game'))) {
  fail('game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
}
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  const bytes = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), bytes);
  console.error(`main.ts: wrote dossier.json (${pretty(bytes.length)} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; print every one, each path
    // with the cap it is over, and exit 1. The grader keeps a run's output
    // from you, so a local run (above) is where you read this before you submit.
    console.error(refusalReport(outDir, caps, err));
    process.exitCode = 1;
  } else {
    // A failure that is not a refusal — the disk, a permission, a bug in
    // the program itself: name what could not be written and exit 1,
    // instead of dying on an uncaught stack trace. A non-Error throw has
    // no message, so say what it was rather than printing undefined.
    console.error(`main.ts: no dossier.json written: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}

// ---- dossier refusals: every reason buildDossier could refuse, listed ----

/** Stop with a message on stderr and exit 1: a hand-in that cannot be built at all. */
function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

/** Format a count or a byte size the way the report prints it. */
function pretty(n: number): string {
  return n.toLocaleString('en-US');
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readDir(path: string, shown: string, found: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

/**
 * Every refusal buildDossier would make of the entry in `dir` under
 * `caps`, one line each, where buildDossier itself stops at the first: a
 * cap (`dossier cap:`) with the path over it and what was measured, a
 * count or bytes, or another rule a file breaks (`dossier:`). It reads
 * only directory listings and each screenshot's first 8 bytes.
 */
function findRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];

  // game/: every file, directory and link is an entry, and the files'
  // sizes are summed — walked the way buildDossier walks it.
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const overlong: string[] = [];
    const underTop = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const shown = rel === '' ? 'game/' : `game/${rel}/`;
      for (const entry of readDir(rel === '' ? gameDir : join(gameDir, rel), shown, found)) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
          overlong.push(`dossier cap: game/${path} is a path of ${pretty(Buffer.byteLength(path))} bytes (max ${pretty(GAME_PATH_MAX_BYTES)})`);
        }
        entries += 1;
        const top = path.split('/')[0]!;
        // A file that went away between the listing and this stat must not
        // abort the whole report: name it and walk on.
        let stat;
        try {
          stat = lstatSync(join(gameDir, path));
        } catch {
          found.push(`dossier: game/${path} cannot be read`);
          continue;
        }
        if (stat.isDirectory()) {
          dirs.push(path);
          stack.push(path);
        } else if (stat.isFile()) {
          files.push({ path, bytes: stat.size });
        } else {
          found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
        if (rel !== '') underTop.set(top, (underTop.get(top) ?? 0) + 1);
      }
    }
    found.push(...overlong.slice(0, 5));
    if (overlong.length > 5) {
      found.push(`dossier cap: ... and ${pretty(overlong.length - 5)} more paths under game/ over ${pretty(GAME_PATH_MAX_BYTES)} bytes`);
    }
    if (entries > caps.game_max_files!) {
      const most = [...underTop]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([top, count]) => `game/${top}/ (${pretty(count)})`);
      found.push(`dossier cap: game/ has ${pretty(entries)} files and directories (max ${pretty(caps.game_max_files!)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > caps.game_max_bytes!) {
      const largest = [...files]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((f) => `game/${f.path} (${pretty(f.bytes)} bytes)`);
      found.push(`dossier cap: game/'s files come to ${pretty(total)} bytes (max ${pretty(caps.game_max_bytes!)}); the largest: ${largest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (dirs.includes('index.html')) found.push('dossier: game/index.html is a directory, not the page');
    else if (index === undefined) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: game/index.html is ${pretty(index.bytes)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: its plain files whose names do not start with '.', in
  // name order, as buildDossier reads them.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readDir(shotsDir, 'screenshots/', found)
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) {
      found.push(`dossier cap: screenshots/ has ${pretty(shots.length)} files (max ${pretty(maxShots)}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      // One stat, read once: the size below and the size in the message
      // are the same file's, and a file that went away mid-walk is a
      // line in the report, not the end of it.
      let size: number;
      try {
        size = lstatSync(path).size;
      } catch {
        found.push(`dossier: screenshots/${name} cannot be read`);
        continue;
      }
      if (size > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is ${pretty(size)} bytes (max ${pretty(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      let fd: number;
      try {
        fd = openSync(path, 'r');
      } catch {
        found.push(`dossier: screenshots/${name} cannot be read`);
        continue;
      }
      try {
        readSync(fd, head, 0, 8, 0);
      } catch {
        found.push(`dossier: screenshots/${name} cannot be read`);
        continue;
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return found;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal findRefusals finds, then buildDossier's own words. */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = findRefusals(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
