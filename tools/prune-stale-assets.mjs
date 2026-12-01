/**
 * Plugin Vite (solo nel watch): dopo ogni build elimina da assets/ i file che la build non ha prodotto.
 * Nel watch assets/ non si svuota (theme dev ricaricherebbe tutto a ogni salvataggio), quindi senza questo
 * i file con gli hash vecchi si accumulano e theme dev li carica tutti sul tema remoto.
 */

import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

export default function pruneStaleAssets({ publicDir }) {
  let outDir;
  let publicFiles = new Set();

  return {
    name: 'bolter:prune-stale-assets',
    apply: 'build',

    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
      const publicPath = resolve(config.root, publicDir);
      publicFiles = new Set(existsSync(publicPath) ? readdirSync(publicPath) : []);
    },

    // Dopo i writeBundle degli altri plugin: i file nuovi sono già scritti
    writeBundle: {
      order: 'post',
      sequential: true,
      handler(_options, bundle) {
        const keep = new Set(Object.keys(bundle));
        let removed = 0;
        for (const entry of readdirSync(outDir, { withFileTypes: true })) {
          // Solo file al primo livello (assets/ su Shopify è piatta); .vite/ contiene il manifest corrente
          if (!entry.isFile() || keep.has(entry.name) || publicFiles.has(entry.name)) continue;
          rmSync(join(outDir, entry.name));
          removed++;
        }
        if (removed) this.info(`${removed} file obsoleti rimossi da ${outDir}`);
      },
    },
  };
}
