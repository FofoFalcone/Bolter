/**
 * Merge driver "bolter-style" (.gitattributes, registrato da `npm run styles:setup`) per i file di contenuto e per
 * l'output della build. Sugli stili: settings_data.json da main tranne `current`; template e gruppi restano del branch
 * (le novità di main su un file modificato dallo stile vanno riportate a mano); assets/ e vite-tag.liquid da main
 * (sono il codice compilato: le copie che Shopify registra sul branch vanno sempre in conflitto). Altrove: git merge-file.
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

if (file.startsWith('assets/') || file === 'snippets/vite-tag.liquid') {
  fs.copyFileSync(theirs, ours);
  process.exit(0);
}

if (file === 'config/settings_data.json') {
  // Commento "auto-generated" di Shopify in testa: JSON.parse non lo accetta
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

// Template e gruppi: il risultato è la versione del branch, già in %A
process.exit(0);
