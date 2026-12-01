/**
 * Eseguito da "prelint" (npm run lint): controlli che Theme Check non fa.
 *
 * 1. Build solo se manca vite-tag.liquid: con theme dev attivo una build cancella e ricarica gli asset remoti.
 * 2. Ogni entrypoint deve essere in vite-tag.liquid, altrimenti la section resta senza JS/CSS in silenzio
 *    (watch avviato prima della creazione del file → riavviarlo).
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const viteTag = join(root, 'snippets', 'vite-tag.liquid');

if (!existsSync(viteTag)) {
  console.log('vite-tag.liquid mancante: eseguo la build.');
  execSync('npm run build', { cwd: root, stdio: 'inherit' });
}

const snippet = readFileSync(viteTag, 'utf8');
const missing = readdirSync(join(root, 'frontend', 'entrypoints')).filter(
  (file) => !snippet.includes(`/frontend/entrypoints/${file}"`),
);

// 3. CSS inlinati (inline_asset_content): servono il nome senza hash (un watch avviato prima di una modifica a
//    vite.config.js produce ancora gli hash) e meno di 15 KB. Margine a 14 KB.
const INLINE_LIMIT = 14 * 1024;
const inlineCss = readdirSync(join(root, 'frontend', 'entrypoints')).filter(
  (file) => file.endsWith('.css') && file !== 'theme.css',
);
for (const dir of ['assets', '.build-check']) {
  if (!existsSync(join(root, dir))) continue;
  for (const name of inlineCss) {
    const file = join(root, dir, name);
    if (!existsSync(file)) {
      if (dir === 'assets') {
        console.warn(
          `\n⚠️  assets/${name} mancante: inline_asset_content non trova il file e la section resta senza stili. ` +
            'Riavvia `npm run start:watch` (o esegui `npm run build`).\n',
        );
      }
      continue;
    }
    const size = readFileSync(file).length;
    if (size > INLINE_LIMIT) {
      console.warn(
        `\n⚠️  ${dir}/${name} pesa ${(size / 1024).toFixed(1)} KB: oltre i 15 KB Shopify non lo inlina più ` +
          '(inline_asset_content) e la parte che lo usa resta senza stili. Alleggeriscilo.\n',
      );
    }
  }
}

if (missing.length) {
  console.warn(
    `\n⚠️  Entrypoint non presenti in snippets/vite-tag.liquid: ${missing.join(', ')}\n` +
      '   Le section che li usano non caricano il loro JS/CSS. Riavvia `npm run start:watch` (o esegui `npm run build`).\n',
  );
} else {
  console.log('vite-tag.liquid: tutti gli entrypoint presenti.');
}

// 4. Icone: una size-* di base nella classe ridimensiona il disegno da 20px e lo sgrana (va nel parametro size).
const iconIssues = [];
for (const dir of ['sections', 'snippets', 'blocks', 'layout', 'templates']) {
  if (!existsSync(join(root, dir))) continue;
  for (const file of readdirSync(join(root, dir))) {
    if (!file.endsWith('.liquid') || file === 'icon.liquid') continue;
    const source = readFileSync(join(root, dir, file), 'utf8');
    for (const match of source.matchAll(/render 'icon'[\s\S]*?%\}/g)) {
      const classes = match[0].match(/class:\s*'([^']*)'/)?.[1] ?? '';
      if (/(^|\s)size-/.test(classes)) {
        const line = source.slice(0, match.index).split('\n').length;
        iconIssues.push(`${dir}/${file}:${line}`);
      }
    }
  }
}
if (iconIssues.length) {
  console.warn(
    `\n⚠️  Icone con la misura nella classe (usa il parametro size: 16, 20, 24, 32, 48 o 'full'):\n   ${iconIssues.join('\n   ')}\n`,
  );
}

// 5. visible_if: Shopify rifiuta il file oltre i 250 caratteri (graffe comprese) o con parentesi, senza errori di
//    Theme Check (limite non documentato, community.shopify.dev/t/37395).
const VISIBLE_IF_LIMIT = 250;
const visibleIfIssues = [];
for (const dir of ['sections', 'blocks', 'config']) {
  if (!existsSync(join(root, dir))) continue;
  for (const file of readdirSync(join(root, dir))) {
    if (!file.endsWith('.liquid') && file !== 'settings_schema.json') continue;
    const source = readFileSync(join(root, dir, file), 'utf8');
    for (const match of source.matchAll(/"visible_if"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) {
      const expression = match[1];
      if (expression.length > VISIBLE_IF_LIMIT || /[()]/.test(expression)) {
        const line = source.slice(0, match.index).split('\n').length;
        visibleIfIssues.push(`${dir}/${file}:${line} (${expression.length} caratteri)`);
      }
    }
  }
}
if (visibleIfIssues.length) {
  console.warn(
    `\n⚠️  visible_if oltre ${VISIBLE_IF_LIMIT} caratteri o con parentesi: Shopify rifiuta il file ` +
      `(theme dev non lo carica):\n   ${visibleIfIssues.join('\n   ')}\n`,
  );
}

// 6. Licenze: snippets/license.liquid non rigenerato dopo una modifica a LICENSE o THIRD_PARTY_NOTICES.md.
spawnSync(process.execPath, ['tools/build-license.mjs', '--check'], { cwd: root, stdio: 'inherit' });

// 7. Commenti (CLAUDE.md → Commenti nel codice): date nei commenti (la cronaca va nel commit o in docs/) e commenti
//    che arriverebbero al browser (<!-- --> e // o /* */ in <script>/<style> inline dei Liquid).
const COMMENT = /\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}|^[ \t]*#[^\n]*$|\/\*[\s\S]*?\*\/|(?<![:'"\w\\])\/\/[^\n]*/gm;
const DATE = /\b20\d\d-\d\d-\d\d\b/;
const GENERATED_SNIPPETS = /^(vite-tag|icon(-\d+)?|license)\.liquid$/;
const datedComments = [];
const servedComments = [];
const sourceFiles = [
  ...['layout', 'sections', 'snippets', 'blocks', 'templates'].flatMap((dir) =>
    existsSync(join(root, dir))
      ? readdirSync(join(root, dir)).filter((f) => f.endsWith('.liquid') && !GENERATED_SNIPPETS.test(f)).map((f) => `${dir}/${f}`)
      : [],
  ),
  ...readdirSync(join(root, 'frontend'), { recursive: true })
    .filter((f) => /\.(js|css)$/.test(f))
    .map((f) => `frontend/${f.split('\\').join('/')}`),
];
const lineOf = (source, index) => source.slice(0, index).split('\n').length;
for (const file of sourceFiles) {
  const source = readFileSync(join(root, file), 'utf8');
  for (const match of source.matchAll(COMMENT)) {
    if (DATE.test(match[0])) datedComments.push(`${file}:${lineOf(source, match.index)}`);
  }
  if (!file.endsWith('.liquid')) continue;
  for (const match of source.matchAll(/<!--(?!lcp-preload)[\s\S]*?-->/g)) {
    servedComments.push(`${file}:${lineOf(source, match.index)} (<!-- -->)`);
  }
  for (const block of source.matchAll(/<(script|style)\b[^>]*>([\s\S]*?)<\/\1>|\{%-?\s*style\s*-?%\}([\s\S]*?)\{%-?\s*endstyle\s*-?%\}/g)) {
    const body = (block[2] ?? block[3]).replace(/\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/g, (m) => ' '.repeat(m.length));
    const offset = block.index + block[0].indexOf(block[2] ?? block[3]);
    for (const match of body.matchAll(/\/\*[\s\S]*?\*\/|(?<![:'"\w\\])\/\/[^\n]*/g)) {
      servedComments.push(`${file}:${lineOf(source, offset + match.index)}`);
    }
  }
}
if (datedComments.length) {
  console.warn(
    `\n⚠️  Commenti con date (la cronaca va nel commit o in docs/, nel codice solo la regola):\n   ${datedComments.join('\n   ')}\n`,
  );
}
if (servedComments.length) {
  console.warn(
    `\n⚠️  Commenti che arrivano al browser (usa {% comment %} o #):\n   ${servedComments.join('\n   ')}\n`,
  );
}
