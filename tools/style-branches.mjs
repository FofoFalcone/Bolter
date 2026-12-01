/**
 * Branch degli stili (style/<preset>): il codice si scrive solo su main e arriva con `update`; sugli stili si
 * cambiano solo i contenuti. Mai un merge da uno stile a main.
 *
 *   npm run styles:setup    registra il merge driver "bolter-style" (una volta per clone: non viaggia col repository)
 *   npm run styles:create   crea i branch mancanti da main con le impostazioni del preset (commit locale, niente push)
 *   npm run styles:update   merge di main in ogni stile; con conflitti annulla e li elenca (niente push)
 *   npm run styles:status   commit di main da portare e commit propri di ogni stile
 *
 * Si lavora in worktree temporanei; lo stile aperto nel progetto si aggiorna lì solo se non ha modifiche.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBuildOutput, describeMissing } from './build-output.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAIN = 'main';
const STYLES = ['Essential', 'Graphic', 'Soft', 'Editorial', 'Retro']; // nomi dei preset in settings_data.json
const branchOf = (style) => `style/${style.toLowerCase()}`;

function git(args, { cwd = root, allowFail = false } = {}) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (result.status !== 0 && !allowFail) {
    console.error(`\n✖ git ${args.join(' ')}\n${result.stderr || result.stdout}`);
    process.exit(1);
  }
  return result.status === 0 ? result.stdout.trim() : null;
}

const exists = (ref) => git(['rev-parse', '--verify', '--quiet', ref], { allowFail: true }) !== null;
const currentBranch = () => git(['rev-parse', '--abbrev-ref', 'HEAD']);
const isClean = (cwd = root) => git(['status', '--porcelain'], { cwd }) === '';

/**
 * Percorso assoluto: git lancia il driver nella cartella del merge, dove lo script può non esserci. Barre normali:
 * git lo esegue con sh anche su Windows. Se il progetto cambia cartella, rilanciare `npm run styles:setup`.
 */
// Regole di merge anche in .git/info/attributes: git legge .gitattributes dal branch che riceve il merge, e uno stile
// con un .gitattributes vecchio non applicherebbe proprio le regole nuove.
const INFO_ATTRIBUTES = `# bolter-style (npm run styles:setup): non modificare a mano
* text=auto eol=lf
config/settings_data.json merge=bolter-style
templates/**/*.json merge=bolter-style
sections/*.json merge=bolter-style
assets/** merge=bolter-style
snippets/vite-tag.liquid merge=bolter-style
# /bolter-style
`;

function setup() {
  const driver = path.join(root, 'tools', 'style-merge.mjs').split(path.sep).join('/');
  git(['config', 'merge.bolter-style.name', 'Contenuti degli stili Bolter (tools/style-merge.mjs)']);
  git(['config', 'merge.bolter-style.driver', `node "${driver}" %O %A %B %P`]);
  git(['config', 'core.hooksPath', '.githooks']);
  const file = path.resolve(root, git(['rev-parse', '--git-common-dir']), 'info', 'attributes');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const kept = current.replace(/# bolter-style \(npm run styles:setup\)[\s\S]*?# \/bolter-style\n?/, '');
  fs.writeFileSync(file, kept + INFO_ATTRIBUTES);
}

function inWorktree(branch, { from } = {}, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bolter-style-'));
  fs.rmSync(dir, { recursive: true, force: true });
  git(from ? ['worktree', 'add', '-q', '-b', branch, dir, from] : ['worktree', 'add', '-q', dir, branch]);
  try {
    return fn(dir);
  } finally {
    git(['worktree', 'remove', '--force', dir], { allowFail: true });
  }
}

function readSettings(dir) {
  const text = fs.readFileSync(path.join(dir, 'config/settings_data.json'), 'utf8');
  const header = text.match(/^﻿?\s*\/\*[\s\S]*?\*\/\s*/)?.[0] ?? '';
  return { header, data: JSON.parse(text.slice(header.length)), tail: text.slice(text.trimEnd().length) };
}

function create() {
  setup();
  if (!exists(MAIN)) fail(`Il branch ${MAIN} non esiste.`);
  for (const style of STYLES) {
    const branch = branchOf(style);
    if (exists(branch)) {
      console.log(`• ${branch}: esiste già, lasciato com'è.`);
      continue;
    }
    inWorktree(branch, { from: MAIN }, (dir) => {
      const { header, data, tail } = readSettings(dir);
      const preset = data.presets?.[style];
      if (!preset) fail(`Preset "${style}" non trovato in config/settings_data.json.`);
      // Restano le section e i contenuti già salvati in current
      data.current = { ...data.current, ...structuredClone(preset) };
      fs.writeFileSync(path.join(dir, 'config/settings_data.json'), header + JSON.stringify(data, null, 2) + tail);
      git(['add', 'config/settings_data.json'], { cwd: dir });
      git(['commit', '-q', '-m', `style: avvio di ${branch} con le impostazioni del preset ${style}`], { cwd: dir });
    });
    console.log(`✔ ${branch}: creato da ${MAIN} con le impostazioni del preset ${style}.`);
  }
  console.log('\nBranch solo locali: per condividerli, git push origin <branch>.');
}

/**
 * Merge di main senza commit, poi nello stesso commit: output della build identico a main (via anche gli asset di
 * build vecchie che Shopify registra sul branch) e a capo rinormalizzati (i commit di Shopify possono portare CRLF).
 */
function mergeMain(dir, branch) {
  const merged = git(['merge', '--no-commit', '--no-ff', MAIN], { cwd: dir, allowFail: true });
  if (merged === null) {
    const conflicts = git(['diff', '--name-only', '--diff-filter=U'], { cwd: dir, allowFail: true }) || '(vedi git status)';
    git(['merge', '--abort'], { cwd: dir, allowFail: true });
    console.log(`✖ ${branch}: conflitti, merge annullato. File:\n    ${conflicts.split('\n').join('\n    ')}`);
    console.log(`  Risolvi a mano: git checkout ${branch} && git merge ${MAIN}`);
    return false;
  }
  const mainAssets = new Set((git(['ls-tree', '-r', '--name-only', MAIN, 'assets'], { cwd: dir }) || '').split('\n'));
  const stale = (git(['ls-files', 'assets'], { cwd: dir }) || '').split('\n').filter((f) => f && !mainAssets.has(f));
  if (stale.length) git(['rm', '-q', '--', ...stale], { cwd: dir });
  git(['checkout', MAIN, '--', 'assets', 'snippets/vite-tag.liquid'], { cwd: dir, allowFail: true });
  git(['add', '--renormalize', '.'], { cwd: dir });
  git(['commit', '-q', '--no-edit', '-m', `Merge ${MAIN} in ${branch}`], { cwd: dir });
  return true;
}

function update() {
  setup();
  // Gli stili prendono l'output della build di main così com'è: se è incompleto, lo sarebbero tutti i temi collegati
  const { missing } = checkBuildOutput(MAIN);
  if (missing.length) {
    fail(
      `${MAIN} ha l'output della build incompleto (${missing.length} file citati non sono nel commit):\n` +
        `${describeMissing(missing)}\n\n  Su ${MAIN}: npm run build, git add assets snippets/vite-tag.liquid, commit; poi rilancia.`,
    );
  }
  let failed = 0;
  const open = currentBranch();
  for (const style of STYLES) {
    const branch = branchOf(style);
    if (!exists(branch)) {
      console.log(`• ${branch}: non esiste (npm run styles:create).`);
      continue;
    }
    const behind = Number(git(['rev-list', '--count', `${branch}..${MAIN}`]));
    if (behind === 0) {
      console.log(`• ${branch}: già aggiornato.`);
      continue;
    }
    let ok;
    if (branch === open) {
      if (!isClean()) {
        console.log(`⚠ ${branch}: è aperto nel progetto con modifiche non committate, saltato. Committale e rilancia.`);
        failed++;
        continue;
      }
      ok = mergeMain(root, branch);
    } else {
      ok = inWorktree(branch, {}, (dir) => mergeMain(dir, branch));
    }
    if (ok) console.log(`✔ ${branch}: portati ${behind} commit di ${MAIN}.`);
    else failed++;
  }
  if (failed) process.exit(1);
}

function status() {
  for (const style of STYLES) {
    const branch = branchOf(style);
    if (!exists(branch)) {
      console.log(`${branch.padEnd(16)} non esiste`);
      continue;
    }
    const [own, missing] = git(['rev-list', '--left-right', '--count', `${branch}...${MAIN}`]).split(/\s+/).map(Number);
    console.log(`${branch.padEnd(16)} ${missing} commit di ${MAIN} da portare, ${own} commit propri`);
  }
}

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

const commands = { setup, create, update, status };
const command = process.argv[2];
if (!commands[command]) fail(`Comando: ${Object.keys(commands).join(' | ')}`);
commands[command]();
if (command === 'setup') console.log('✔ Merge driver "bolter-style" registrato in .git/config.');
