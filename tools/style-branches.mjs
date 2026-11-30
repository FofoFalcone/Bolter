/**
 * Branch degli stili del tema: uno per preset (style/essential, style/graphic, style/soft, style/editorial,
 * style/retro), sullo stesso negozio di sviluppo, con contenuti e immagini pensati per quello stile.
 *
 * Regola: il codice si scrive solo su main e arriva negli stili con `update`; sui branch degli stili si cambiano solo
 * i contenuti (template, gruppi di section, impostazioni scelte nell'editor, testi). Mai un merge da uno stile a main.
 *
 * Uso:
 *   npm run styles:setup    registra il merge driver "bolter-style" (tools/style-merge.mjs) in .git/config.
 *                           Serve una volta per ogni clone: la configurazione dei driver non viaggia con il repository.
 *   npm run styles:create   crea i branch mancanti da main, con `current` di settings_data.json = valori del preset
 *                           dello stile (il negozio si apre già nello stile giusto). Commit locale, niente push.
 *   npm run styles:update   porta main in ogni branch di stile (merge). Si ferma e annulla il merge di uno stile se ci
 *                           sono conflitti, e li elenca. Niente push.
 *   npm run styles:status   commit di main non ancora portati in ogni stile, e commit propri dello stile.
 *
 * I branch si preparano in un worktree temporaneo (git worktree): la cartella del progetto e le sue modifiche non
 * vengono toccate. Unica eccezione: lo stile attualmente aperto nella cartella del progetto, aggiornato lì solo se
 * non ha modifiche non committate.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
 * Percorso assoluto dello script: git lancia il driver nella cartella del merge, che può essere un worktree
 * temporaneo o un branch dove tools/style-merge.mjs non c'è ancora. Barre normali: git lo esegue con sh anche su
 * Windows. Se il progetto cambia cartella, rilanciare `npm run styles:setup`.
 */
function setup() {
  const driver = path.join(root, 'tools', 'style-merge.mjs').split(path.sep).join('/');
  git(['config', 'merge.bolter-style.name', 'Contenuti degli stili Bolter (tools/style-merge.mjs)']);
  git(['config', 'merge.bolter-style.driver', `node "${driver}" %O %A %B %P`]);
}

/** Esegue fn in un worktree temporaneo sul branch indicato (creato da `from` se serve), poi lo rimuove. */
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
      // Impostazioni della pagina = quelle del preset; restano le section e i contenuti già salvati in current
      data.current = { ...data.current, ...structuredClone(preset) };
      fs.writeFileSync(path.join(dir, 'config/settings_data.json'), header + JSON.stringify(data, null, 2) + tail);
      git(['add', 'config/settings_data.json'], { cwd: dir });
      git(['commit', '-q', '-m', `style: avvio di ${branch} con le impostazioni del preset ${style}`], { cwd: dir });
    });
    console.log(`✔ ${branch}: creato da ${MAIN} con le impostazioni del preset ${style}.`);
  }
  console.log('\nBranch solo locali: per condividerli, git push origin <branch>.');
}

function mergeMain(dir, branch) {
  const merged = git(['merge', '--no-edit', '-m', `Merge ${MAIN} in ${branch}`, MAIN], { cwd: dir, allowFail: true });
  if (merged !== null) return true;
  const conflicts = git(['diff', '--name-only', '--diff-filter=U'], { cwd: dir, allowFail: true }) || '(vedi git status)';
  git(['merge', '--abort'], { cwd: dir, allowFail: true });
  console.log(`✖ ${branch}: conflitti, merge annullato. File:\n    ${conflicts.split('\n').join('\n    ')}`);
  console.log(`  Risolvi a mano: git checkout ${branch} && git merge ${MAIN}`);
  return false;
}

function update() {
  setup();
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
