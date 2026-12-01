/**
 * Watch (tools/watch.mjs) e poi `shopify theme dev`, solo dopo la prima build: all'avvio theme dev carica i file
 * locali così come sono, e quelli che Vite sta ancora rigenerando andrebbero persi sul tema remoto.
 *
 *   node tools/dev.mjs            watch + theme dev                              (npm run start:watch)
 *   node tools/dev.mjs --events   con l'inspector degli standard events          (npm run start:events)
 *   node tools/dev.mjs --sync     con --theme-editor-sync: l'editor scrive nei JSON locali  (npm run start:sync)
 *   node tools/dev.mjs --measure  build minificata e senza sourcemap              (npm run start:measure)
 * Le opzioni si combinano; gli argomenti dopo `--` vanno a theme dev (es. --reconciliation-strategy keep-remote).
 * Per i test: DEV_THEME_COMMAND (sostituisce `shopify theme dev`), DEV_WATCH_ARGS (argomenti extra del watch).
 */

import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const args = process.argv.slice(2);
const separator = args.indexOf('--');
const options = separator === -1 ? args : args.slice(0, separator);
const themeDevArgs = separator === -1 ? [] : args.slice(separator + 1);
const unknown = options.filter((option) => !['--events', '--sync', '--measure'].includes(option));
if (unknown.length) {
  console.error(
    `[dev] Opzioni sconosciute: ${unknown.join(' ')} (valide: --events, --sync, --measure; per theme dev usa \`-- …\`)`,
  );
  process.exit(1);
}

const watchCommand = [
  join(root, 'tools', 'watch.mjs'),
  ...(options.includes('--measure') ? ['--measure'] : []),
  ...(process.env.DEV_WATCH_ARGS?.split(' ').filter(Boolean) ?? []),
];
if (options.includes('--measure')) {
  console.log(
    '[dev] Modalità misura: build minificata e senza sourcemap, come in produzione. Per i numeri ufficiali\n' +
      '      usa PageSpeed Insights sul tema caricato con `npm run shopify:push:dev`.\n',
  );
}

const READY = /built in/;

const children = [];
let themeDevStarted = false;

function shutdown(code = 0) {
  children.forEach((child) => child.kill());
  process.exit(code);
}

const vite = spawn(process.execPath, watchCommand, { cwd: root, stdio: ['inherit', 'pipe', 'pipe'] });
children.push(vite);

const forward = (stream, target) =>
  stream.on('data', (chunk) => {
    target.write(chunk);
    if (!themeDevStarted && READY.test(chunk.toString())) startThemeDev();
  });
forward(vite.stdout, process.stdout);
forward(vite.stderr, process.stderr);
vite.on('exit', (code) => shutdown(code ?? 0));

function startThemeDev() {
  themeDevStarted = true;
  console.log('\n[dev] Prima build di Vite completata: avvio shopify theme dev…\n');
  // Sempre sull'ambiente `local` (tema development personale), mai sul tema condiviso
  const flags = ['--environment local', '--live-reload hot-reload'];
  if (options.includes('--events')) flags.push('--standard-events-inspector');
  if (options.includes('--sync')) {
    flags.push('--theme-editor-sync');
    console.log(
      '[dev] Sincronizzazione con il theme editor attiva: le modifiche fatte nell\'editor del tema di sviluppo\n' +
        '      vengono salvate nei file JSON locali (templates, section group, config/settings_data.json).\n',
    );
  }
  flags.push(...themeDevArgs);
  const command = `${process.env.DEV_THEME_COMMAND ?? 'shopify theme dev'} ${flags.join(' ')}`;
  const themeDev = spawn(command, { cwd: root, stdio: 'inherit', shell: true });
  children.push(themeDev);
  themeDev.on('exit', (code) => shutdown(code ?? 0));
}

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => shutdown(0));
