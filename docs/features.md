# Bolter: caratteristiche principali

Panoramica di cosa offre il tema, per orientarsi in fretta. Il dettaglio tecnico sta altrove: regole e architettura in [CLAUDE.md](../CLAUDE.md), stato di ogni funzionalità Shopify in [shopify-alignment.md](shopify-alignment.md), voci aperte e misure in [roadmap.md](roadmap.md), pipeline e consegna in [README.md](../README.md).

Bolter è un tema Shopify Online Store 2.0 proprietario, in italiano (lingua predefinita) e inglese, sia nel negozio sia nell'editor del tema. Si costruisce con Vite, Tailwind CSS v4 e Motion; il merchant configura tutto dal theme editor.

## 1. Stili e personalizzazione

### Cinque stili pronti

Preset in `config/settings_data.json`, ciascuno con un pubblico e un catalogo demo propri (branch `style/*`, vedi [style-images.md](style-images.md)).

| Stile | Pubblico | Font (titoli / testo) | Carattere |
|---|---|---|---|
| Essential | generalista (demo: stampa 3D) | Inter / Inter | pulito, ombre morbide, movimento discreto |
| Graphic | streetwear e merch | Space Grotesk / Space Grotesk | neo-brutalista: ombre nette, bordi spessi, pulsanti che si "premono" |
| Soft | beauty e benessere | Fraunces / DM Sans | header fluttuante, titoli con ornamento, movimento lento |
| Editorial | moda e design | Playfair Display / Instrument Sans | rivista: logo al centro, titoli numerati |
| Retro | audio, gaming, luci (neon/synthwave) | Syne / Outfit | ombre luminose, titoli neon, separatore laser, animazioni vivaci |

### Leve combinabili (Impostazioni tema)

- **Colori**: 5 schemi con ruoli fissi (pagina, tenue, scuro, accento, contrasto). Ogni schema ha 4 colori obbligatori; titoli, bordi, secondario, card, badge e campi sono facoltativi e si calcolano da soli. Sfondi sfumati facoltativi. Testo attenuato e bordi calcolati per garantire il contrasto su ogni schema.
- **Modalità scura automatica**: segue il dispositivo; le section chiare e neutre diventano scure, quelle colorate restano.
- **Tipografia**: font di titoli e testo, scala dei titoli, titoli in maiuscolo.
- **Stile**: angoli (squadrati → ampi), forma dei pulsanti (pillola, arrotondata, squadrata), spessore dei bordi, ombre (morbide, nessuna, nette, luminose).
- **Struttura e dettagli**: header (logo a sinistra, al centro con menu sotto, fluttuante), titoli delle section (6 varianti), separatori tra section, texture (grana, puntini), testi delle card, badge (6 forme), immagini ad arco, pulsanti maiuscoli e con freccia, carattere delle animazioni (4), nome del negozio grande nel footer.
- **Layout**: larghezza massima della pagina; le section con griglie o immagini grandi possono andare a tutta larghezza.
- **Card prodotto**: riquadro, ombra, proporzioni dell'immagine, seconda immagine al passaggio, campioni delle varianti, aggiunta rapida, valutazione.
- **Movimento**: scorrimento morbido (3 intensità), transizioni tra pagine (11 effetti più "Mista", immagine che vola dalla card alla pagina prodotto), barra di caricamento tra le pagine.

## 2. Section

Tutte con schema di colori proprio, default sensati e anteprima nel selettore "Aggiungi section".

| Gruppo | Section |
|---|---|
| Apertura | Hero (4 disposizioni: testo sulla foto, blocco di colore, foto incorniciata, divisa con etichetta; video, ritaglio per smartphone, header trasparente) |
| Testo e contenuto | Contenuto libero (theme blocks annidati: titolo, testo, pulsante, immagine, gruppo, app block), Colonne, Immagine e testo parallax, Frase animata allo scroll, FAQ, Indice della pagina |
| Prodotti e collezioni | Prodotto in evidenza, Carosello (prodotti, immagini o misto), Collezioni in tab, Elenco collezioni, Prodotti consigliati, Punti sull'immagine (shop the look) |
| Media e animazioni | Galleria animata (8 disposizioni: lista, griglia, coverflow, pila di carte, cilindro, anello, spirale, sfera), Galleria a scorrimento, Collage (3 composizioni, adesivi), Mosaico (bento), Accordion con media, Tab di media, Video (al clic o di sfondo), Ticker (9 varianti: loghi, testi, verticale, guidato dallo scroll, trascinabile…) |
| Fiducia e conversione | Testimonianze (griglia o carosello, logo della testata), Foto dei clienti, Prima e dopo, Tabella di confronto, Conto alla rovescia, Newsletter, Pop-up newsletter |
| Informazioni prodotto | Specifiche (gruppi, valori dai metafield, "Mostra tutte"), Nella confezione |
| Form | Modulo di contatto (recapiti dal negozio, privacy e termini come caselle separate) |

Testimonianze, Foto dei clienti e Nella confezione possono leggere i contenuti da metaobject.

## 3. Pagina prodotto

- **Galleria**: griglia o foto grande con miniature da 990px, carosello sotto; lightbox con zoom e pinch; video Shopify, YouTube/Vimeo e modelli 3D caricati al clic, con "Vedi nel tuo spazio".
- **Varianti**: campioni colore o immagine, opzioni a card con immagine, prezzo e risparmio, combined listings (prodotti diversi come opzioni dello stesso).
- **Blocchi**: marca, titolo, prezzo (scontato, unitario, rate), selettore varianti, quantità (regole e prezzi a scaglioni, disponibilità residua), pulsanti d'acquisto con pagamento rapido, accessori da aggiungere insieme, ritiro in negozio, descrizione, schede apribili, testo, valutazione, consegna stimata, guida alle taglie, badge dei premi.
- **Acquisto**: abbonamenti (selling plan), buono regalo con destinatario, barra d'acquisto fissa, contenitore Shop Promise.
- **Dati strutturati**: prodotto con valutazione aggregata, breadcrumb.

## 4. Collezione e ricerca

- Filtri Search & Discovery: cassetto su mobile, barra laterale o orizzontale da 990px; campioni e immagini nei valori, slider del prezzo a due maniglie, chip dei filtri attivi.
- Ordinamento, paginazione, aggiornamento senza ricaricare la pagina (la cronologia non si riempie).
- Ricerca con gli stessi filtri, risultati anche di articoli e pagine; ricerca predittiva nell'header.
- Card prodotto: anteprima rapida (con pagamento rapido), aggiunta rapida, campioni delle varianti, seconda immagine.

## 5. Carrello

- Pagina o cassetto, con aggiornamenti senza ricaricare e conferme brevi (toast).
- Codici sconto, barra della spedizione gratuita (soglia per valuta), note, righe annidate e bundle.
- Attributi facoltativi: confezione regalo, messaggio regalo, data di consegna preferita.
- Prodotti consigliati nel cassetto, prima data di consegna stimata.

## 6. Navigazione e parti comuni

- **Header**: 3 disposizioni, fisso o a scomparsa, trasparente sopra la hero; menu fino a 3 livelli con mega menu (colonne o tessere, card con immagine) o tendina; cassetto mobile; selettori paese/valuta e lingua; account cliente Shopify.
- **Barra annunci**: più messaggi a rotazione, testi già tradotti o personalizzati.
- **Footer**: newsletter (fascia o colonna), colonne di link, descrizione del marchio, social, dati aziendali, policy, paese e lingua, metodi di pagamento, nome del negozio grande.
- **Pagine**: pagina standard (3 larghezze di colonna), contatti, blog con articolo in evidenza e filtro per tag, articolo (autore, tempo di lettura, condivisione, precedente/successivo, commenti, barra di lettura), 404, password, buono regalo, elenco collezioni.

## 7. Funzionalità che di solito richiedono app

Aggiunta rapida dalle card, anteprima rapida, consigli nel carrello, accessori nel form prodotto, consegna stimata, guida alle taglie, valutazioni (dai metafield standard), foto dei clienti, pop-up newsletter, barra della spedizione gratuita, conto alla rovescia, punti sull'immagine, confezione regalo e messaggio, barra d'acquisto fissa, mega menu.

## 8. Piattaforma Shopify

- Standard storefront events (`shopify:*`) su prodotto, collezione, ricerca e carrello; storefront actions `updateCart` e `openCart`, con riscontro visibile quando un agente o un'app modifica il carrello.
- Section Rendering API per varianti, filtri, carrello, anteprima rapida.
- Theme blocks e app block, fonti dinamiche (metafield, metaobject), dati strutturati, SEO del `<head>` (canonical, Open Graph, politica di reso).
- Banner cookie e consenso gestiti da Shopify; icona "Your Privacy Choices" nel footer.

## 9. Performance, accessibilità, SEO

- Solo `theme.css` e `theme.js` globali; il JS di ogni section arriva quando la section sta per entrare nello schermo, le immagini lontane dopo la foto principale. CSS globale sotto ~20 KiB Brotli.
- Foto della prima section con priorità alta e preload; niente animazioni sull'elemento LCP; CLS a 0.
- WCAG 2.2 AA: HTML semantico, tastiera e focus visibili, contrasti verificati sui 5 stili, `prefers-reduced-motion` ovunque, pausa per i contenuti in movimento.
- Theme Check a 0 errori; Lighthouse misurato sul tema di sviluppo (vedi roadmap).

## 10. Sviluppo e consegna

- Sorgenti in `frontend/`, output in `assets/` (tracciato in git per l'integrazione GitHub di Shopify).
- `main` = codice; `style/*` = contenuti di ogni stile demo, aggiornati con `npm run styles:update`.
- Consegna ai clienti da un repository privato con un branch per negozio (`npm run deploy:branch`): il cliente riceve solo il tema compilato e le sue modifiche dall'editor restano.
- Licenza proprietaria, dipendenze in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Ancora da provare sullo store

Funzionalità scritte ma non ancora viste con dati reali (elenco completo in [roadmap.md](roadmap.md)): galleria prodotto con video e modelli 3D, articoli del blog, abbonamenti, ritiro in negozio, buono regalo con destinatario, combined listings.
