/**
 * Output della build tracciato per l'integrazione GitHub di Shopify, che pubblica il branch così com'è: ogni file
 * citato da vite-tag.liquid o importato da un chunk deve stare nello stesso commit, o il tema resta senza JS/CSS.
 *
 *   node tools/build-output.mjs --staged   controlla l'indice (hook .githooks/pre-commit)
 *   node tools/build-output.mjs <ref>      controlla un commit o un branch (styles:update lo fa su main)
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TAG = 'snippets/vite-tag.liquid';

function git(args, input) {
  const result = spawnSync('git', args, { cwd: root, input, maxBuffer: 512 * 1024 * 1024 });
  return result.status === 0 ? result.stdout : null;
}

// Un solo processo per tutti i file: git cat-file --batch restituisce "<sha> blob <byte>\n<contenuto>\n"
function readBlobs(objects) {
  if (!objects.length) return [];
  const out = git(['cat-file', '--batch'], objects.join('\n') + '\n') ?? Buffer.alloc(0);
  const texts = [];
  let pos = 0;
  for (let i = 0; i < objects.length && pos < out.length; i++) {
    const eol = out.indexOf(10, pos);
    const header = out.toString('utf8', pos, eol);
    if (header.endsWith(' missing')) {
      texts.push('');
      pos = eol + 1;
      continue;
    }
    const size = Number(header.split(' ')[2]);
    texts.push(out.toString('utf8', eol + 1, eol + 1 + size));
    pos = eol + 1 + size + 1;
  }
  return texts;
}

/** ref = commit/branch, oppure null per l'indice. */
export function checkBuildOutput(ref = null) {
  const prefix = ref ? `${ref}:` : ':';
  const listed = ref ? git(['ls-tree', '-r', '--name-only', ref, '--', 'assets']) : git(['ls-files', '--', 'assets']);
  const files = new Set(
    String(listed ?? '')
      .split('\n')
      .filter((file) => /^assets\/[^/]+$/.test(file))
      .map((file) => file.slice('assets/'.length)),
  );
  const tag = git(['show', `${prefix}${TAG}`]);
  if (tag === null) return { missing: [], debug: [], files: files.size };

  const cited = new Map();
  for (const [, name] of tag.toString('utf8').matchAll(/'([^'\s/]+)' \| asset_url/g)) cited.set(name, TAG);

  const scripts = [...files].filter((file) => /\.(js|css)$/.test(file));
  const debug = [];
  readBlobs(scripts.map((file) => `${prefix}assets/${file}`)).forEach((text, i) => {
    if (text.includes('sourceMappingURL=data:')) debug.push(scripts[i]);
    for (const [, name] of text.matchAll(/["'`(]\.\/([\w.-]+\.\w+)["'`)]/g)) {
      if (!cited.has(name)) cited.set(name, `assets/${scripts[i]}`);
    }
  });

  const missing = [...cited].filter(([name]) => !files.has(name)).map(([name, from]) => ({ name, from }));
  return { missing, debug, files: files.size };
}

export function describeMissing(missing, max = 8) {
  const lines = missing.slice(0, max).map(({ name, from }) => `    assets/${name}  (da ${from})`);
  if (missing.length > max) lines.push(`    … e altri ${missing.length - max}`);
  return lines.join('\n');
}

const isCli = path.resolve(process.argv[1] ?? '').toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isCli) {
  const arg = process.argv[2];
  const ref = !arg || arg === '--staged' ? null : arg;
  const { missing, debug } = checkBuildOutput(ref);
  const where = ref ?? 'il commit';

  if (debug.length) {
    console.warn(
      `⚠ ${where}: output della build del watch (non minificato, sourcemap inline) in ${debug.length} file,` +
        ` es. assets/${debug[0]}.\n  Il tema collegato lo pubblicherebbe così: per un output da produzione,` +
        ` ferma il watch e lancia npm run build.`,
    );
  }
  if (missing.length) {
    console.error(
      `\n✖ ${where}: ${missing.length} file citati dall'output della build non sono nel commit:\n` +
        `${describeMissing(missing)}\n\n` +
        `  Il tema collegato con l'integrazione GitHub di Shopify resterebbe senza questi JS/CSS.\n` +
        `  Rimedio: npm run build, poi git add assets snippets/vite-tag.liquid e ripeti il commit.\n`,
    );
    process.exit(1);
  }
}
