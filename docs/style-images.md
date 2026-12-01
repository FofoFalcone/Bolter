# Contenuti demo degli stili

Ogni tema di stile (`style/essential`, `style/graphic`, `style/soft`, `style/editorial`, `style/retro`) è una demo per un pubblico diverso, quindi ha **prodotti, collezioni e immagini propri** (scelta dell'utente del 2026-12-01). Tutti i cataloghi stanno nello stesso negozio `bolter-development`; ogni tema mostra solo le sue collezioni.

| Stile | Settore | Marchio | Collezioni | Prodotti |
|---|---|---|---|---|
| Essential | Stampa 3D | Voxelia | quelle già nel negozio | **catalogo Voxelia già presente** (scelta dell'utente: Essential resta sulle stampanti 3D), nessun CSV |
| Graphic | Streetwear e merch | Volt Supply (inventato) | T-shirt, Felpe e giacche, Accessori | 12, CSV |
| Soft | Skincare e benessere | Lune Botanica (inventato) | Cura del viso, Cura del corpo, Rituali | 12, CSV |
| Editorial | Moda e oggetti di design | Atelier Sette (inventato) | Abbigliamento, Borse e accessori, Oggetti | 12, CSV |
| Retro | Audio, gaming e luci neon | Pulsewave (inventato) | Audio, Gaming, Luci | 12, CSV |

`riserva-casa-cucina` (marchio Ordinario: Cucina, Tavola, Casa) è il catalogo fatto per Essential prima della scelta delle stampanti 3D: completo di immagini e CSV, non va nel negozio. È una riserva per uno stile futuro o per un cliente del settore.

## File

- `demo-content/catalog.json`: **fonte unica**. Per ogni stile marchio, collezioni, prodotti (testi in italiano, prezzi, varianti, peso, i due soggetti delle foto) e i 14 scatti di contenuto, più il "DNA" fotografico (`packshot` per le foto prodotto, `dna` per le altre) e `common` (regole valide per tutti). `existing_catalog: true` = prodotti già nel negozio, solo immagini di contenuto.
- `demo-content/images.json`: registro delle immagini, scritto dallo script. Le voci di ComfyUI hanno `source: "comfyui"`, seed e tentativo; quelle di Figma hanno nodo e URL.
- `demo-content/images/<stile>/<chiave>.png`: le immagini, fuori da git (~1,5 MB l'una).
- `demo-content/csv/<stile>-products.csv`: export prodotti da importare in Shopify.
- `tools/demo-content.mjs`: `generate` (ComfyUI), `add` (Figma), `status`, `csv`. Istruzioni in testa al file.
- File Figma "Bolter – immagini degli stili" (bozze dell'utente): https://www.figma.com/design/ncUTbOhErWCAMHwMGnPeaj. Contiene le immagini fatte con Figma (Graphic e la riserva casa-cucina); i primi 5 frame sono la prova delle hero, e il primo è l'hero desktop di Essential.

## Immagini per stile

- **24 foto prodotto** in 4:5 (2 per prodotto): `<handle>-1` su fondo dello stile (`packshot`), `<handle>-2` ambientata o in uso (`dna`). Il 4:5 regge anche le card quadrate di Graphic e Retro, perché il soggetto è centrato con margine. Essential non le ha.
- **14 immagini di contenuto** per le section della home:

| Chiave | Section | Formato | Zona del testo |
|---|---|---|---|
| `hero-desktop` / `hero-mobile` | `main-index` (`image` / `image_mobile`) | 16:9 / 9:16 | terzo inferiore / metà inferiore |
| `carousel-<collezione>` ×3 | `carousel` 1, una slide per collezione | 4:5 | in basso a sinistra |
| `new-1…3` | `carousel` 2 (quadrata sotto i 750px, 16:9 sopra) | 16:9, soggetto nel quadrato centrale | in basso a sinistra |
| `shop-the-look` | `shop-the-look` (mai ritagliata) | 4:3 | nessuna; i due prodotti di `shop_the_look` ben visibili e separati |
| `story` | `image-with-text-parallax` | 4:5, soggetto nel 70% centrale | fuori dall'immagine |
| `lookbook-<stagione>` ×4 | `scroll-gallery` (testo bianco) | 4:5 | in basso |

Lo shop-the-look è una scena generata con gli stessi prodotti descritti allo stesso modo, non le foto del catalogo: somiglia ma non coincide. Per una demo più precisa si può comporre la foto prodotto vera nella scena.

Uno stile si genera tutto con lo stesso strumento, perché modelli diversi hanno rese diverse: Graphic (prodotti e 30 immagini su 38) e la riserva sono di Figma, il resto di ComfyUI.

## Come si genera

Prompt = soggetto (`shots` o `subject`) + `packshot` o `dna` dello stile + `common`. Prompt in inglese, che i modelli seguono meglio.

**Niente scritte nelle immagini**: Z-Image scrive molto bene, e con CFG 1 il prompt negativo non conta, quindi tutto ciò che nel prompt somiglia a un testo finisce nella foto. Il 2026-12-01 avevano scritte 20 immagini su 152 ("SUMMER", "FF6BD0", ideogrammi), tutte lookbook e hero. Regole:
- Lo spazio per il testo del tema si descrive come composizione ("the lower third calm, darker and empty"), mai con "text", "caption" o "overlay text".
- Niente intestazioni nel soggetto ("Summer: …" veniva scritto tale e quale): la stagione va dentro la frase ("summertime atmosphere").
- I codici colore (`#ff6bd6`) restano nel catalogo come riferimento, ma lo script li toglie dal prompt (`withoutHex`): nel prompt contano i nomi dei colori.
- Si scrive cosa si vede, non cosa evitare: nominare un oggetto, anche per escluderlo, lo fa comparire (in Retro "no palm trees" dava palme).

### In locale con ComfyUI + Z-Image Turbo (strada principale)

Scelta dell'utente del 2026-12-01, quando i crediti Figma erano finiti: gratis e senza limiti, sulla RTX 4060 (8 GB VRAM, 32 GB RAM) del PC di sviluppo.

**Installazione** (già fatta):
- ComfyUI portatile per Windows in `D:\ComfyUI\ComfyUI_windows_portable`: pacchetto ufficiale `ComfyUI_windows_portable_nvidia.7z` (https://docs.comfy.org/installation/comfyui_portable_windows), estratto con `C:\Windows\System32\tar.exe`. Il `tar` di Git Bash non legge i 7z e Esplora file dà "Errore irreparabile 0x8000FFFF" su un archivio ancora in download.
- Modello Z-Image Turbo (Alibaba Tongyi, licenza Apache 2.0: immagini utilizzabili commercialmente), file ufficiali di `Comfy-Org/z_image_turbo` (https://docs.comfy.org/tutorials/image/z-image/z-image-turbo) in `ComfyUI\models\`: `diffusion_models\z_image_turbo_bf16.safetensors` (12,3 GB), `text_encoders\qwen_3_4b.safetensors` (8 GB), `vae\ae.safetensors` (335 MB). La documentazione lo indica per 16 GB di VRAM; con 8 GB ComfyUI tiene parte del modello in RAM, quindi è più lento.

**Uso**:
1. Doppio clic su `D:\ComfyUI\ComfyUI_windows_portable\run_nvidia_gpu.bat` e finestra lasciata aperta. È pronto quando stampa `To see the GUI go to: http://127.0.0.1:8188`. Nel registro le righe su `triton`, `hip` o `torch_npu` non disponibili sono normali.
2. Dalla cartella del progetto:

```bash
node tools/demo-content.mjs generate <stile>               # tutte le immagini mancanti dello stile
node tools/demo-content.mjs generate <stile> <chiave> …    # rigenera quelle chiavi con un seed nuovo
node tools/demo-content.mjs status                         # cosa manca, stile per stile
```

3. Controllo delle immagini in `demo-content/images/<stile>/` (vedi Checklist). Se un'immagine sbaglia sempre allo stesso modo, il problema è il prompt: si corregge in `catalog.json`.
4. Chiusa la finestra di ComfyUI, la scheda video torna libera.

Il grafo è quello del workflow ufficiale (`image_z_image_turbo` in Comfy-Org/workflow_templates): 8 passi, CFG 1, `res_multistep` + `simple`, shift 3. Misure: 1024×1280 per il 4:5, 1920×1088 / 1088×1920 per le hero, 1600×1200 per lo shop-the-look. Il seed dipende da stile, chiave e tentativo: la stessa richiesta dà la stessa immagine. Tempo misurato il 2026-12-01: 35 s per un 1024×1280, compreso il primo caricamento del modello; le immagini più grandi richiedono di più. Per usare un altro indirizzo: variabile `COMFYUI_URL`.

### Con Figma

Strumento: `generate_image` del server MCP di Figma (modello predefinito `gpt-image-2.5-flare`), poi `node tools/demo-content.mjs add <stile> <chiave>=<nodeId>@<url> …`. Limiti misurati il 2026-12-01:
- Crediti AI del piano Figma Starter finiti dopo ~70 generazioni in un giorno; si ricaricano a mezzanotte UTC.
- Risoluzione: 1024×1280 per il 4:5, 1536×864 per il 16:9, 1280×960 per il 4:3. Per hero e immagini a tutta larghezza conviene ingrandirle 2× prima del caricamento.
- Gli URL delle immagini valgono 7 giorni (`generated` in `images.json`).

### Checklist

Mani e dita, oggetti fusi tra loro, scritte finte, loghi o disegni riconoscibili di marchi reali (scartate con Figma: scarpe con la striscia di un marchio noto, un cappellino che copriva il viso come una maschera), volti riconoscibili, zona del testo libera.

## Import in Shopify

Shopify scarica le immagini dagli URL del CSV durante l'import, quindi servono URL pubblici. Si usano quelli dei File del negozio:
1. Admin → Contenuti → File: caricamento a mano delle immagini di `demo-content/images/<stile>/` **con il nome originale** (`<chiave>.png`). Le foto prodotto hanno nomi unici tra gli stili; quelle di contenuto si ripetono (`hero-desktop.png` in ogni stile) e Shopify aggiunge un suffisso, ma si scelgono nell'editor e il CSV non le usa.
2. `node tools/demo-content.mjs csv [stile…]` costruisce gli URL (`https://bolter-development.myshopify.com/cdn/shop/files/<chiave>.png`, oppure `SHOP_FILES_URL`) e scrive il CSV di uno stile solo se rispondono tutte le sue foto prodotto. Se un'immagine viene rigenerata, va ricaricata nei File prima dell'import.

Con questo metodo anche Graphic, generato con Figma, non dipende più dagli URL di Figma che scadono.

Prodotti attivi e pubblicati sul negozio online, giacenza tracciata da Shopify (12-48 pezzi per variante, vendita bloccata a zero). Valori come nel modello ufficiale (`TRUE`, `Active`, `DENY`). La colonna `Inventory quantity` vale **solo per i negozi con una sola sede** (help.shopify.com → Using CSV files): con più sedi i prodotti arrivano a zero (successo il 2026-12-01 nel negozio di sviluppo: l'export dei prodotti non ha più la colonna della quantità). In quel caso le giacenze si caricano con il CSV dell'inventario:
1. `node tools/demo-content.mjs stock --location "<sede>"` scrive `demo-content/csv/inventory-import.csv` dal catalogo, con le stesse quantità del CSV prodotti, per tutte le varianti dei cataloghi. Il nome della sede deve essere identico a quello di Impostazioni → Sedi (maiuscole comprese).
2. Prodotti → Inventario → Importa → quel file.

Se Shopify rifiuta le colonne, si parte dal suo export: Prodotti → **Inventario** → Esporta, formato "All states" (l'export di Prodotti → Esporta è un'altra cosa), poi `stock <export.csv> [--location "<sede>"]`, che tiene intestazioni e sedi dell'export.

Import:
1. Admin → Prodotti → Importa → `demo-content/csv/<stile>-products.csv`. La colonna `Collection` crea o riempie una collezione manuale (un prodotto, una collezione); i prodotti hanno il tag `stile-<stile>`.
2. Sul branch dello stile (`git switch style/<stile>`, `npm run start:sync`) collega nella home le collezioni e i prodotti dello stile e scegli le immagini di contenuto. I File del negozio sono condivisi tra i temi: nome con il prefisso dello stile (`soft-hero-desktop.png`), testo alternativo in Contenuti → File (il tema lo legge da `image.alt`).
3. Commit sul branch dello stile, mai su `main` (CLAUDE.md → Branch degli stili).

Ricerca, `/collections/all` e i prodotti consigliati mostrano i cataloghi di tutti gli stili insieme: è il prezzo di un solo negozio. Nella demo si naviga dalle collezioni dello stile.
