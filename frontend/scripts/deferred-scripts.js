/**
 * Script e immagini delle section caricati quando servono (motivi e regole in CLAUDE.md).
 * Script: <template data-deferred-script="near|idle"> di vite-tag-deferred, copiati con fetchpriority="low" a uno
 * schermo dalla vista (near) o a pagina caricata (idle). Immagini: <noscript data-deferred-media> di deferred-media,
 * inserito come HTML a uno schermo dalla vista. Nel theme editor gli snippet stampano tutto direttamente.
 * API: initDeferredScripts(root), initDeferredMedia(root), loadWhenNeeded(elements, load).
 */

const NEAR_MARGIN = '100% 0px'; // uno schermo sopra e sotto la vista
const IDLE_TIMEOUT = 2000;

const inserted = new Set();

let observer;
const pending = new Map();

function activate(template) {
  if (template.dataset.deferredLoaded !== undefined) return;
  template.dataset.deferredLoaded = '';

  // Prima i modulepreload, poi gli script: le dipendenze partono insieme all'entrypoint
  const nodes = [...template.content.querySelectorAll('link[rel="modulepreload"], script[src]')].sort(
    (a, b) => (a.localName === 'script') - (b.localName === 'script'),
  );
  for (const node of nodes) {
    const url = node.getAttribute('src') ?? node.getAttribute('href');
    if (!url || inserted.has(url)) continue;
    inserted.add(url);
    // Elemento nuovo, non un clone: gli script copiati da un <template> potrebbero non partire
    const element = document.createElement(node.localName);
    for (const { name, value } of node.attributes) element.setAttribute(name, value);
    element.setAttribute('fetchpriority', 'low');
    document.head.append(element);
  }
}

/**
 * Con JS attivo il contenuto del <noscript> è testo; se arriva da DOMParser (Section Rendering), che analizza
 * senza scripting, è già fatto di elementi e textContent è vuoto.
 */
function insertMedia(noscript) {
  if (!noscript.isConnected) return;
  if (noscript.childElementCount) {
    noscript.replaceWith(...noscript.childNodes);
    return;
  }
  const template = document.createElement('template');
  template.innerHTML = noscript.textContent;
  noscript.replaceWith(template.content);
}

function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        pending.get(entry.target)?.forEach((action) => action());
        pending.delete(entry.target);
      }
    },
    { rootMargin: NEAR_MARGIN },
  );
  return observer;
}

/**
 * Osserva il [data-deferred-root] più vicino o la section (<template> e <noscript> non hanno dimensioni). False se
 * non c'è nulla da osservare. Mai data-deferred-root in un carosello orizzontale: il margine è solo verticale.
 */
function whenNear(element, action) {
  const target = element.closest('[data-deferred-root]') ?? element.closest('.shopify-section') ?? element.parentElement;
  if (!target) return false;
  if (!pending.has(target)) {
    pending.set(target, []);
    getObserver().observe(target);
  }
  pending.get(target).push(action);
  return true;
}

function whenIdle(callback) {
  const schedule = () =>
    'requestIdleCallback' in window
      ? requestIdleCallback(callback, { timeout: IDLE_TIMEOUT })
      : setTimeout(callback, 200);
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}

/**
 * `load` una volta sola, quando una section di `elements` è a uno schermo dalla vista o a pagina caricata. Per gli
 * import() di theme.js sotto la piega: partono con priorità alta e competerebbero con la foto LCP.
 */
export function loadWhenNeeded(elements, load) {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    load();
  };
  if (!('IntersectionObserver' in window)) {
    run();
    return;
  }
  for (const element of elements) whenNear(element, run);
  whenIdle(run);
}

export function initDeferredScripts(root = document) {
  const templates = root.querySelectorAll('template[data-deferred-script]:not([data-deferred-loaded])');
  const idle = [];

  for (const template of templates) {
    if (template.dataset.deferredScript === 'idle' || !('IntersectionObserver' in window)) {
      idle.push(template);
      continue;
    }
    whenNear(template, () => activate(template));
  }

  if (idle.length) whenIdle(() => idle.forEach(activate));
}

export function initDeferredMedia(root = document) {
  for (const noscript of root.querySelectorAll('noscript[data-deferred-media]:not([data-deferred-queued])')) {
    noscript.dataset.deferredQueued = '';
    // Senza IntersectionObserver subito: meglio un'immagine in anticipo che una che non arriva mai
    if (!('IntersectionObserver' in window) || !whenNear(noscript, () => insertMedia(noscript))) insertMedia(noscript);
  }
}
