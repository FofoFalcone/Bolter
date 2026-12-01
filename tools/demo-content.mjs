// Contenuti demo dei temi di stile (docs/style-images.md): immagini generate e CSV prodotti.
// Le foto prodotto dei CSV sono quelle caricate a mano nei File del negozio con il nome originale (<chiave>.png):
// il CSV di uno stile si scrive solo se rispondono tutte.
// Uso:
//   node tools/demo-content.mjs add <stile> <chiave>=<nodeId>@<url> …   registra e scarica le immagini
//   node tools/demo-content.mjs generate <stile> [chiave…] [--force]    genera in locale con ComfyUI (docs/style-images.md)
//   node tools/demo-content.mjs csv [stile…]                            scrive demo-content/csv/<stile>-products.csv
//   node tools/demo-content.mjs stock --location "<sede>" [export.csv]  CSV dell'inventario con le giacenze (docs/style-images.md)
//   node tools/demo-content.mjs status                                  immagini mancanti per stile
// Chiavi: <handle>-1 / <handle>-2 per i prodotti, lo slot del contenuto (es. hero-desktop) per il resto.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'demo-content');
const MANIFEST = path.join(DIR, 'images.json');
const catalog = JSON.parse(fs.readFileSync(path.join(DIR, 'catalog.json'), 'utf8'));
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};

const expectedKeys = (style) => [
  ...style.products.flatMap((p) => [`${p.handle}-1`, `${p.handle}-2`]),
  ...style.content.map((c) => c.slot),
];

async function add(styleId, entries) {
  if (!catalog.styles.some((s) => s.id === styleId)) throw new Error(`Stile sconosciuto: ${styleId}`);
  manifest[styleId] ??= {};
  const outDir = path.join(DIR, 'images', styleId);
  fs.mkdirSync(outDir, { recursive: true });
  for (const entry of entries) {
    const match = entry.match(/^([^=]+)=([^@]+)@(https:\/\/\S+)$/);
    if (!match) throw new Error(`Voce non valida: ${entry}`);
    const [, key, nodeId, url] = match;
    manifest[styleId][key] = { nodeId, url, generated: new Date().toISOString().slice(0, 10) };
    const file = path.join(outDir, `${key}.png`);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${key}: download ${response.status}`);
    fs.writeFileSync(file, Buffer.from(await response.arrayBuffer()));
    console.log(`${styleId}/${key}.png`);
  }
  fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
}

const COLUMNS = [
  'Title', 'URL handle', 'Description', 'Vendor', 'Product category', 'Type', 'Tags',
  'Published on online store', 'Status', 'SKU', 'Option1 name', 'Option1 value', 'Price',
  'Compare-at price', 'Charge tax', 'Inventory tracker', 'Inventory quantity',
  'Continue selling when out of stock', 'Weight value (grams)', 'Weight unit for display',
  'Requires shipping', 'Fulfillment service', 'Product image URL', 'Image position',
  'Image alt text', 'Gift card', 'Collection',
];

const cell = (value) => {
  const text = value == null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// Giacenza da 12 a 48 pezzi, sempre la stessa per SKU. Vale solo se il negozio ha una sola sede (docs/style-images.md).
const stockOf = (sku) => 12 + ([...sku].reduce((hash, char) => (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0, 7) % 37);

function variantsOf(style, product) {
  if (product.sizes) return { name: 'Taglia', values: style.sizes.map((size) => [size, product.price]) };
  if (product.options) return product.options;
  return { name: 'Title', values: [['Default Title', product.price]] };
}

// Shopify scarica le immagini dagli URL durante l'import: servono quelle pubbliche dei File del negozio.
const SHOP_FILES = process.env.SHOP_FILES_URL ?? 'https://bolter-development.myshopify.com/cdn/shop/files/';

async function csv(only) {
  const outDir = path.join(DIR, 'csv');
  fs.mkdirSync(outDir, { recursive: true });
  for (const style of catalog.styles.filter((s) => !only.length || only.includes(s.id))) {
    if (style.existing_catalog) {
      console.log(`${style.id}: catalogo già nel negozio, nessun CSV`);
      continue;
    }
    const keys = style.products.flatMap((p) => [`${p.handle}-1`, `${p.handle}-2`]);
    const images = Object.fromEntries(keys.map((key) => [key, { url: `${SHOP_FILES}${key}.png` }]));
    const checks = await Promise.all(keys.map((key) => fetch(images[key].url, { method: 'HEAD' }).then((r) => r.ok, () => false)));
    const absent = keys.filter((key, i) => !checks[i]);
    if (absent.length) {
      const list = absent.length > 6 ? `${absent.slice(0, 6).join(', ')}…` : absent.join(', ');
      console.log(`${style.id}: saltato, ${absent.length} foto prodotto non trovate nei File del negozio (${list})`);
      continue;
    }
    const rows = [COLUMNS];
    const missing = [];
    style.products.forEach((product, index) => {
      const variants = variantsOf(style, product);
      const photos = [1, 2]
        .map((n) => ({ n, image: images[`${product.handle}-${n}`] }))
        .filter(({ n, image }) => image || !missing.push(`${product.handle}-${n}`));
      const alts = [product.title, `${product.title}, ambientata`];
      const lines = Math.max(variants.values.length, photos.length);
      for (let i = 0; i < lines; i++) {
        const first = i === 0;
        const variant = variants.values[i];
        const photo = photos[i];
        const row = Object.fromEntries(COLUMNS.map((column) => [column, '']));
        row['URL handle'] = product.handle;
        if (first) {
          Object.assign(row, {
            Title: product.title,
            Description: `<p>${product.desc}</p>`,
            Vendor: style.vendor,
            Type: product.type,
            Tags: `stile-${style.id}, ${product.type}`,
            'Published on online store': 'TRUE',
            Status: 'Active',
            'Gift card': 'FALSE',
            Collection: product.collection,
            'Option1 name': variants.name,
          });
        }
        if (variant) {
          const [value, price] = variant;
          const sku = `${style.id.slice(0, 3).toUpperCase()}-${String(index + 1).padStart(2, '0')}-${i + 1}`;
          Object.assign(row, {
            SKU: sku,
            'Option1 value': value,
            Price: price.toFixed(2),
            'Compare-at price': product.compare ? product.compare.toFixed(2) : '',
            'Charge tax': 'TRUE',
            'Inventory tracker': 'shopify',
            'Inventory quantity': stockOf(sku),
            'Continue selling when out of stock': 'DENY',
            'Weight value (grams)': product.weight,
            'Weight unit for display': 'g',
            'Requires shipping': 'TRUE',
            'Fulfillment service': 'manual',
          });
        }
        if (photo) {
          row['Product image URL'] = photo.image.url;
          row['Image position'] = photo.n;
          row['Image alt text'] = alts[photo.n - 1];
        }
        rows.push(COLUMNS.map((column) => row[column]));
      }
    });
    const file = path.join(outDir, `${style.id}-products.csv`);
    fs.writeFileSync(file, `${rows.map((row) => row.map(cell).join(',')).join('\n')}\n`);
    console.log(`${path.relative(ROOT, file)}: ${style.products.length} prodotti${missing.length ? `, ${missing.length} immagini mancanti` : ''}`);
  }
}

// Z-Image Turbo in ComfyUI: grafo del workflow ufficiale (Comfy-Org/workflow_templates, image_z_image_turbo) in formato API.
const COMFYUI = process.env.COMFYUI_URL ?? 'http://127.0.0.1:8188';
const SIZES = { '4:5': [1024, 1280], '16:9': [1920, 1088], '9:16': [1088, 1920], '4:3': [1600, 1200] };

function sizeOf([width, height]) {
  const ratio = width / height;
  const [key] = Object.entries({ '4:5': 0.8, '16:9': 16 / 9, '9:16': 9 / 16, '4:3': 4 / 3 })
    .sort((a, b) => Math.abs(a[1] - ratio) - Math.abs(b[1] - ratio))[0];
  return SIZES[key];
}

// Z-Image scrive molto bene: i codici colore del catalogo finivano nelle foto come scritte ("FF6BD0").
const withoutHex = (prompt) => prompt.replace(/\s*\(#[0-9a-f]{3,8}\)/gi, '').replace(/#[0-9a-f]{6}\b/gi, '');

function jobsOf(style) {
  const common = catalog.common;
  const products = style.products.flatMap((product) => [
    { key: `${product.handle}-1`, prompt: `${product.shots[0]}. ${style.packshot} ${common}`, size: SIZES['4:5'] },
    { key: `${product.handle}-2`, prompt: `${product.shots[1]}. ${style.dna} ${common}`, size: SIZES['4:5'] },
  ]);
  const content = style.content.map((shot) => ({ key: shot.slot, prompt: `${shot.subject} ${style.dna} ${common}`, size: sizeOf(shot.ratio) }));
  return [...products, ...content].map((job) => ({ ...job, prompt: withoutHex(job.prompt) }));
}

const seedOf = (text) => [...text].reduce((hash, char) => (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0, 7);

function graph({ prompt, size: [width, height], seed, prefix }) {
  return {
    28: { class_type: 'UNETLoader', inputs: { unet_name: 'z_image_turbo_bf16.safetensors', weight_dtype: 'default' } },
    30: { class_type: 'CLIPLoader', inputs: { clip_name: 'qwen_3_4b.safetensors', type: 'lumina2', device: 'default' } },
    29: { class_type: 'VAELoader', inputs: { vae_name: 'ae.safetensors' } },
    27: { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['30', 0] } },
    33: { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['27', 0] } },
    13: { class_type: 'EmptySD3LatentImage', inputs: { width, height, batch_size: 1 } },
    11: { class_type: 'ModelSamplingAuraFlow', inputs: { shift: 3, model: ['28', 0] } },
    3: {
      class_type: 'KSampler',
      inputs: {
        seed, steps: 8, cfg: 1, sampler_name: 'res_multistep', scheduler: 'simple', denoise: 1,
        model: ['11', 0], positive: ['27', 0], negative: ['33', 0], latent_image: ['13', 0],
      },
    },
    8: { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['29', 0] } },
    9: { class_type: 'SaveImage', inputs: { filename_prefix: prefix, images: ['8', 0] } },
  };
}

async function comfy(pathname, init) {
  const response = await fetch(`${COMFYUI}${pathname}`, init);
  if (!response.ok) throw new Error(`ComfyUI ${pathname}: ${response.status} ${await response.text()}`);
  return response;
}

// generate <stile> [chiave…] [--force]: senza chiavi genera le mancanti; --force rigenera con un seed nuovo.
async function generate(styleId, args) {
  const style = catalog.styles.find((s) => s.id === styleId);
  if (!style) throw new Error(`Stile sconosciuto: ${styleId}`);
  const force = args.includes('--force');
  const wanted = args.filter((arg) => !arg.startsWith('--'));
  manifest[styleId] ??= {};
  const jobs = jobsOf(style).filter((job) => (wanted.length ? wanted.includes(job.key) : !manifest[styleId][job.key]));
  if (!jobs.length) return console.log(`${styleId}: niente da generare`);
  await comfy('/system_stats').catch(() => {
    throw new Error(`ComfyUI non risponde su ${COMFYUI}: avvialo con run_nvidia_gpu.bat`);
  });
  const outDir = path.join(DIR, 'images', styleId);
  fs.mkdirSync(outDir, { recursive: true });
  for (const job of jobs) {
    const previous = manifest[styleId][job.key];
    if (previous && !force && !wanted.length) continue;
    const attempt = previous?.source === 'comfyui' && (force || wanted.length) ? (previous.attempt ?? 0) + 1 : 0;
    const seed = seedOf(`${styleId}/${job.key}/${attempt}`);
    const started = Date.now();
    const { prompt_id: id } = await (
      await comfy('/prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: graph({ ...job, seed, prefix: `bolter/${styleId}-${job.key}` }) }),
      })
    ).json();
    let image;
    while (!image) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const history = await (await comfy(`/history/${id}`)).json();
      const entry = history[id];
      if (entry?.status?.status_str === 'error') throw new Error(`${job.key}: errore di ComfyUI ${JSON.stringify(entry.status.messages)}`);
      image = entry?.outputs?.['9']?.images?.[0];
    }
    const query = new URLSearchParams({ filename: image.filename, subfolder: image.subfolder, type: image.type });
    const bytes = Buffer.from(await (await comfy(`/view?${query}`)).arrayBuffer());
    fs.writeFileSync(path.join(outDir, `${job.key}.png`), bytes);
    manifest[styleId][job.key] = { source: 'comfyui', model: 'z-image-turbo', seed, attempt, size: job.size.join('x'), generated: new Date().toISOString().slice(0, 10) };
    fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`${styleId}/${job.key}.png  ${job.size.join('×')}  ${((Date.now() - started) / 1000).toFixed(0)} s`);
  }
}

function status() {
  for (const style of catalog.styles) {
    const missing = expectedKeys(style).filter((key) => !manifest[style.id]?.[key]);
    const list = missing.length > 6 ? `${missing.slice(0, 6).join(', ')}…` : missing.join(', ');
    console.log(`${style.id}: ${expectedKeys(style).length - missing.length}/${expectedKeys(style).length}${missing.length ? ` — mancano ${list}` : ''}`);
  }
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') field += text[i++];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',') row.push(field), (field = '');
    else if (char === '\n') row.push(field), rows.push(row), (row = []), (field = '');
    else if (char !== '\r') field += char;
  }
  if (field || row.length) row.push(field), rows.push(row);
  return rows;
}

// Con più sedi Shopify ignora "Inventory quantity" del CSV prodotti: la giacenza si carica con il CSV dell'inventario.
// Si parte dall'export dell'Admin (Prodotti → Inventario → Esporta, formato "All states"), così colonne e nomi delle sedi
// sono quelli del negozio; si tengono solo le righe dei cataloghi demo nella sede scelta.
function stock(args) {
  const flag = args.indexOf('--location');
  const wanted = flag >= 0 ? args[flag + 1] : null;
  const file = args.find((arg, i) => !arg.startsWith('--') && (flag < 0 || i !== flag + 1));
  const skus = new Map();
  const variants = [];
  for (const style of catalog.styles) {
    style.products.forEach((product, index) => {
      const { name, values } = variantsOf(style, product);
      values.forEach(([value], i) => {
        const sku = `${style.id.slice(0, 3).toUpperCase()}-${String(index + 1).padStart(2, '0')}-${i + 1}`;
        skus.set(`${product.handle}|${value}`, sku);
        variants.push({ handle: product.handle, title: product.title, name, value, sku });
      });
    });
  }
  const dest = path.join(DIR, 'csv', 'inventory-import.csv');
  const write = (header, rows, location) => {
    fs.writeFileSync(dest, `${[header, ...rows].map((row) => row.map(cell).join(',')).join('\n')}\n`);
    console.log(`${path.relative(ROOT, dest)}: ${rows.length} varianti nella sede "${location}"`);
  };
  const usage = 'Uso: stock --location "<sede>" (dal catalogo) oppure stock <export.csv> [--location "<sede>"] con l\'export di Admin → Prodotti → Inventario → Esporta ("All states").';

  // Senza export: colonne minime della documentazione (Handle, Location e Option1 Value obbligatorie).
  if (!file) {
    if (!wanted) return console.log(usage);
    const header = ['Handle', 'Title', 'Option1 Name', 'Option1 Value', 'SKU', 'Location', 'On hand (new)'];
    return write(header, variants.map((v) => [v.handle, v.title, v.name, v.value, v.sku, wanted, stockOf(v.sku)]), wanted);
  }
  if (!fs.existsSync(file)) return console.log(`File non trovato: ${file}\n${usage}`);
  const [header, ...rows] = parseCsv(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')).filter((row) => row.some(Boolean));
  const norm = (name) => name.toLowerCase().replace(/\s+/g, '');
  const col = (name) => header.findIndex((column) => norm(column) === norm(name));
  const target = col('On hand (new)');
  if (col('Location') < 0 || target < 0) {
    return console.log(`${file} non è un export dell'inventario (è quello dei prodotti?).\n${usage}`);
  }
  const ours = rows.filter((row) => skus.has(`${row[col('Handle')]}|${row[col('Option1 Value')]}`));
  const locations = [...new Set(ours.map((row) => row[col('Location')]))];
  const location = wanted ?? (locations.length === 1 ? locations[0] : null);
  if (!location || !locations.includes(location)) {
    return console.log(`Sedi nell'export: ${locations.map((name) => `"${name}"`).join(', ') || 'nessuna riga dei cataloghi demo'}. Scegline una con --location.`);
  }
  const out = ours.filter((row) => row[col('Location')] === location).map((row) => {
    const copy = [...row];
    copy[target] = stockOf(skus.get(`${row[col('Handle')]}|${row[col('Option1 Value')]}`));
    return copy;
  });
  write(header, out, location);
}

const [command, ...args] = process.argv.slice(2);
if (command === 'add') await add(args[0], args.slice(1));
else if (command === 'csv') await csv(args);
else if (command === 'status') status();
else if (command === 'stock') stock(args);
else if (command === 'generate') await generate(args[0], args.slice(1));
else console.log('Comandi: add <stile> <chiave>=<nodeId>@<url> …, generate <stile> [chiave…] [--force], csv [stile…], stock --location "<sede>" [export.csv], status');
