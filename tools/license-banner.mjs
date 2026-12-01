/**
 * Plugin Vite: avvisi di licenza nei bundle, perché la minificazione toglie i commenti e Motion/Lenis non ne hanno.
 * Titolarità su theme.js/theme.css, avviso MIT su ogni chunk con una libreria. I CSS inlinati restano senza.
 *
 * Gira alla fine di generateBundle: prima, la riscrittura di theme.js da parte di Vite (__vite__mapDeps) la
 * perderebbe. Gli hash dei nomi non includono l'intestazione.
 */

const GLOBAL_ENTRY = 'theme';
const OWNER = 'Bolter Theme (c) 2026 Alfonso Falcone. Tutti i diritti riservati. Licenze: snippets/license.liquid';

// Pacchetti MIT che finiscono nei bundle JS (stesso elenco di THIRD_PARTY_NOTICES.md)
const LIBRARIES = [
  { match: /node_modules[\\/](motion|motion-dom|motion-utils)[\\/]/, notice: 'Motion (c) 2024 Motion B.V., MIT License' },
  { match: /node_modules[\\/]framer-motion[\\/]/, notice: 'Framer Motion (c) 2018 Framer B.V., MIT License' },
  { match: /node_modules[\\/]lenis[\\/]/, notice: 'Lenis (c) 2024 darkroom.engineering, MIT License' },
];
const TAILWIND = 'Tailwind CSS (c) Tailwind Labs, Inc., MIT License';

const comment = (lines) => `/*! ${lines.join(' | ')} */\n`;

function addBanners(_options, bundle) {
  for (const file of Object.values(bundle)) {
    if (file.type === 'chunk') {
      const lines = [];
      if (file.isEntry && file.name === GLOBAL_ENTRY) lines.push(OWNER);
      for (const { match, notice } of LIBRARIES) {
        if (file.moduleIds.some((id) => match.test(id))) lines.push(notice);
      }
      if (lines.length) file.code = comment(lines) + file.code;
    } else if (file.fileName.startsWith(`${GLOBAL_ENTRY}.`) && file.fileName.endsWith('.css')) {
      file.source = comment([OWNER, TAILWIND]) + String(file.source);
    }
  }
}

export default function licenseBanner() {
  return {
    name: 'bolter:license-banner',
    apply: 'build',
    enforce: 'post',
    generateBundle: { order: 'post', handler: addBanners },
  };
}
