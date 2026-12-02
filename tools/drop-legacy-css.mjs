/**
 * Plugin Vite: toglie dai CSS minificati le parti che Tailwind scrive per browser più vecchi dei minimi del tema
 * (cssTarget in vite.config.js), che lì non si applicano mai:
 * - copie di riserva dei colori con color-mix(): ogni colore con opacità è scritto due volte, un valore fisso e la
 *   versione vera dentro @supports (color:color-mix(in lab, red, red)). Si toglie il contenitore e Lightning CSS,
 *   riminificando con gli stessi browser, unisce le due regole; le dichiarazioni di riserva rimaste si tolgono a mano;
 * - @layer properties: valori iniziali delle variabili --tw-* per i browser senza @property, sotto una condizione
 *   vera solo prima di Safari 16.4 e Firefox 128. Si toglie solo se la condizione è esattamente questa.
 * Su theme.css: da 20,40 a 19,4 KiB Brotli; confrontando selettori e valori finali nessuna regola persa o cambiata.
 * Solo con la minificazione (non nel watch di debug). L'hash del nome resta quello calcolato da Vite: stesso
 * sorgente, stesso risultato.
 */
import { transform } from 'lightningcss';

const SUPPORTS = '@supports (color:color-mix(in lab, red, red)){';
const LEGACY_PROPERTIES =
  '@layer properties{@supports (((-webkit-hyphens:none)) and (not (margin-trim:inline))) or ((-moz-orient:inline) and (not (color:rgb(from red r g b)))){';

/** 'safari16.4' → { safari: 16 << 16 | 4 << 8 } (formato dei target di Lightning CSS). */
function toTargets(list) {
  const targets = {};
  for (const entry of list) {
    const match = entry.match(/^([a-z]+)(\d+)(?:\.(\d+))?$/);
    if (match) targets[match[1]] = (Number(match[2]) << 16) | (Number(match[3] ?? 0) << 8);
  }
  return targets;
}

/** Fine del blocco che si apre con la graffa in posizione open (indice dopo la graffa di chiusura). */
function blockEnd(css, open) {
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) return i + 1;
  }
  return css.length;
}

/** Blocchi che iniziano con head: tolti del tutto (keepContent false) o sostituiti dal loro contenuto. */
function replaceBlocks(css, head, keepContent) {
  let out = '';
  let index = 0;
  for (;;) {
    const start = css.indexOf(head, index);
    if (start < 0) break;
    const end = blockEnd(css, start + head.indexOf('{'));
    out += css.slice(index, start) + (keepContent ? css.slice(start + head.length, end - 1) : '');
    index = end;
  }
  return out + css.slice(index);
}

export default function dropLegacyCss({ cssTarget }) {
  const targets = toTargets(cssTarget);
  let minify = false;
  return {
    name: 'bolter-drop-legacy-css',
    apply: 'build',
    configResolved(config) {
      minify = Boolean(config.build.minify);
    },
    generateBundle(_, bundle) {
      if (!minify) return;
      for (const asset of Object.values(bundle)) {
        if (asset.type !== 'asset' || !asset.fileName.endsWith('.css')) continue;
        let css = String(asset.source);
        if (!css.includes(SUPPORTS) && !css.includes(LEGACY_PROPERTIES)) continue;
        css = replaceBlocks(css, LEGACY_PROPERTIES, false);
        css = replaceBlocks(css, SUPPORTS, true);
        const { code } = transform({ filename: asset.fileName, code: Buffer.from(css), minify: true, targets });
        // Lightning CSS tiene come riserva la dichiarazione che precede la stessa proprietà con color-mix(): vince
        // comunque la seconda, quindi la prima si toglie (valore senza ; né graffe: non attraversa altre regole)
        asset.source = code
          .toString()
          .replace(/([{;])([a-z-]+):(?:(?!color-mix)[^;{}])*;(?=\2:[^;{}]*color-mix)/g, '$1');
      }
    },
  };
}
