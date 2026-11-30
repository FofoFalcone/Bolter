/**
 * Merge driver "bolter-style" (.gitattributes) per i file di contenuto: config/settings_data.json,
 * templates/**\/*.json, sections/*.json. Lo registra `npm run styles:setup` (tools/style-branches.mjs).
 *
 * Git lo chiama solo quando un file è cambiato da entrambe le parti dall'ultimo merge. Comportamento:
 * - sui branch degli stili (style/*), cioè quando si porta main in uno stile:
 *   - settings_data.json: tutto da main (preset, schemi aggiunti dal codice) tranne `current`, che resta quello del
 *     branch: sono le impostazioni dello stile scelte nell'editor;
 *   - template e gruppi di section: resta la versione del branch (contenuti e immagini dello stile). Le novità di
 *     main su un file che lo stile ha modificato non arrivano: vanno riportate a mano dall'editor o dal JSON;
 * - su qualsiasi altro branch (main, feature): normale merge a tre vie del testo (git merge-file), con i conflitti
 *   segnati come al solito. Il driver non cambia nulla nello sviluppo normale.
 *
 * Argomenti (da git): %O base, %A versione corrente (qui va scritto il risultato), %B versione in arrivo, %P percorso.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const [base, ours, theirs, file] = process.argv.slice(2);

const branch = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).stdout.trim();

if (!branch.startsWith('style/')) {
  const result = spawnSync('git', ['merge-file', '-L', 'ours', '-L', 'base', '-L', 'theirs', ours, base, theirs], {
    stdio: 'inherit',
  });
  process.exit(result.status === 0 ? 0 : 1);
}

if (file === 'config/settings_data.json') {
  // I file salvati da Shopify iniziano con un commento "auto-generated", che JSON.parse non accetta
  const split = (text) => {
    const header = text.match(/^﻿?\s*\/\*[\s\S]*?\*\/\s*/)?.[0] ?? '';
    return { header, data: JSON.parse(text.slice(header.length)) };
  };
  try {
    const branchFile = split(fs.readFileSync(ours, 'utf8'));
    const mainFile = split(fs.readFileSync(theirs, 'utf8'));
    const merged = { ...mainFile.data, current: branchFile.data.current };
    fs.writeFileSync(ours, branchFile.header + JSON.stringify(merged, null, 2) + '\n');
    process.exit(0);
  } catch (error) {
    console.error(`style-merge: ${file} non è un JSON leggibile (${error.message}): risolvi il conflitto a mano.`);
    process.exit(1);
  }
}

// Template e gruppi di section: la versione del branch (già in %A) è il risultato
process.exit(0);
