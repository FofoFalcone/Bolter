/**
 * Animazioni dichiarative con Motion, caricate da theme.js solo se servono. Attributi:
 * data-animate="<preset>" (una volta, all'ingresso), data-animate-stagger (figli in sequenza; data-animate-from
 * first|center|last, su una griglia CSS in 2D), data-animate-scroll (vedi setupReveal); facoltativi in secondi
 * data-animate-delay|duration|interval. Stato nascosto in animations.css: mai sopra la piega (CLAUDE.md).
 * API: initAnimations(root, { animateInView }), PRESETS.
 */

import { animate } from 'motion/mini';
import { stagger } from 'motion';

// `translate`/`scale` individuali, non `transform`: lo stile inline finale non copre i transform del tema (hover)
export const PRESETS = {
  fade: { opacity: [0, 1] },
  'fade-up': { opacity: [0, 1], translate: ['0 24px', '0 0'] },
  'fade-down': { opacity: [0, 1], translate: ['0 -24px', '0 0'] },
  'fade-left': { opacity: [0, 1], translate: ['24px 0', '0 0'] },
  'fade-right': { opacity: [0, 1], translate: ['-24px 0', '0 0'] },
  'zoom-in': { opacity: [0, 1], scale: [0.94, 1] },
  pop: { opacity: [0, 1], scale: [0.5, 1] },
};

/**
 * Carattere delle animazioni (data-motion su <html>, da head-styles.liquid; assente = subtle). distance moltiplica
 * gli spostamenti, scale aggiunge un ingrandimento. Il rimbalzo di pop va bene per card e testi, mai per i pannelli.
 */
const CHARACTERS = {
  subtle: { duration: 0.6, interval: 0.08, ease: [0.22, 1, 0.36, 1], distance: 1 },
  snappy: { duration: 0.35, interval: 0.04, ease: [0.16, 1, 0.3, 1], distance: 1.6 },
  gentle: { duration: 1.1, interval: 0.14, ease: [0.25, 1, 0.5, 1], distance: 0.6, scale: 0.98 },
  pop: { duration: 0.55, interval: 0.07, ease: [0.34, 1.56, 0.64, 1], distance: 0.75, scale: 0.9 },
};
const CHARACTER = CHARACTERS[document.documentElement.dataset.motion] ?? CHARACTERS.subtle;

const DEFAULTS = {
  duration: CHARACTER.duration,
  interval: CHARACTER.interval,
  ease: CHARACTER.ease,
};

const scaleTranslate = (value) =>
  value.replace(/-?\d+(?:\.\d+)?px/g, (px) => `${Math.round(parseFloat(px) * CHARACTER.distance)}px`);

const adapted = new Map();

function adaptPreset(name, preset) {
  if (CHARACTER === CHARACTERS.subtle) return preset;
  if (adapted.has(name)) return adapted.get(name);
  const keyframes = { ...preset };
  if (keyframes.translate) keyframes.translate = keyframes.translate.map(scaleTranslate);
  if (CHARACTER.scale && !keyframes.scale) keyframes.scale = [CHARACTER.scale, 1];
  adapted.set(name, keyframes);
  return keyframes;
}

const VIEW_OPTIONS = {
  amount: 0.2,
  margin: '0px 0px -10% 0px',
};

// Copia locale, non import da reduced-motion.js: aggiungerebbe un file (una richiesta) al chunk delle animazioni
const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function readNumber(el, attr, fallback) {
  const value = parseFloat(el.getAttribute(attr));
  return Number.isFinite(value) ? value : fallback;
}

function getPreset(name, el) {
  const preset = PRESETS[name];
  if (!preset) {
    console.warn(`[animations] preset "${name}" sconosciuto, uso "fade".`, el);
    return adaptPreset('fade', PRESETS.fade);
  }
  return adaptPreset(name, preset);
}

/**
 * Un solo IntersectionObserver (non inView di Motion, uno per elemento): nella stessa callback prima tutte le letture
 * (griglia degli stagger), poi tutte le animazioni. Altrimenti le letture seguono gli stili già scritti e forzano il
 * layout.
 */
const starters = new WeakMap(); // elemento → prepare (letture) che restituisce l'avvio (scritture)
let observer = null;

function onIntersection(entries) {
  const starts = [];
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    observer.unobserve(entry.target);
    const prepare = starters.get(entry.target);
    starters.delete(entry.target);
    if (prepare) starts.push(prepare());
  }
  starts.forEach((start) => start());
}

function observe(el, prepare) {
  observer ??= new IntersectionObserver(onIntersection, {
    rootMargin: VIEW_OPTIONS.margin,
    threshold: VIEW_OPTIONS.amount,
  });
  starters.set(el, prepare);
  observer.observe(el);
}

document.addEventListener('shopify:section:unload', (event) => {
  event.target.querySelectorAll?.('[data-animate-ready]').forEach((el) => {
    observer?.unobserve(el);
    starters.delete(el);
    revealObserver?.unobserve(el);
    revealPending.delete(el);
  });
});

/**
 * data-animate-scroll: il CSS non nasconde nulla. Alla prima notifica gli elementi già nello schermo restano fermi
 * (foto LCP), gli altri si nascondono fuori schermo e compaiono allo scroll (regole in CLAUDE.md → Animazioni).
 * Chi anima da sé un elemento gli toglie data-animate-scroll.
 */
const REVEAL_MAX_DELAY = 0.32;
let revealObserver = null;
/** Elemento → 'first' / 'enter' (prima notifica non ancora arrivata) o 'waiting' (nascosto, fuori schermo). */
const revealPending = new Map();

function stopReveal(el) {
  revealObserver.unobserve(el);
  revealPending.delete(el);
}

function onReveal(entries) {
  const entering = [];
  for (const entry of entries) {
    const el = entry.target;
    const state = revealPending.get(el);
    if (!state) continue;
    if (!el.hasAttribute('data-animate-scroll')) {
      stopReveal(el);
      continue;
    }
    if (state !== 'waiting') {
      const { top, bottom } = entry.boundingClientRect;
      if (top < window.innerHeight && bottom > 0) {
        stopReveal(el);
        if (state === 'enter') entering.push(entry);
      } else {
        revealPending.set(el, 'waiting');
        el.style.opacity = '0';
      }
      continue;
    }
    if (!entry.isIntersecting) continue;
    stopReveal(el);
    entering.push(entry);
  }

  // Misure dell'observer, non del layout
  entering.sort(
    (a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left,
  );
  entering.forEach(({ target }, index) => {
    animate(target, getPreset(target.dataset.animateScroll, target), {
      duration: readNumber(target, 'data-animate-duration', DEFAULTS.duration),
      delay: Math.min(index * DEFAULTS.interval, REVEAL_MAX_DELAY),
      ease: DEFAULTS.ease,
    });
  });
}

function setupReveal(el, animateInView) {
  revealObserver ??= new IntersectionObserver(onReveal, {
    rootMargin: VIEW_OPTIONS.margin,
    threshold: VIEW_OPTIONS.amount,
  });
  // Nascosto subito: la prima notifica arriva al fotogramma successivo
  if (animateInView) el.style.opacity = '0';
  revealPending.set(el, animateInView ? 'enter' : 'first');
  revealObserver.observe(el);
}

/** Avanti/indietro senza bfcache: niente comparsa (la foto della pagina prodotto torna sulla card). */
const isRevisit = () => performance.getEntriesByType?.('navigation')[0]?.type === 'back_forward';

function setupSingle(el) {
  const keyframes = getPreset(el.dataset.animate, el);

  observe(el, () => () => {
    animate(el, keyframes, {
      duration: readNumber(el, 'data-animate-duration', DEFAULTS.duration),
      delay: readNumber(el, 'data-animate-delay', 0),
      ease: DEFAULTS.ease,
    });
  });
}

function setupStagger(container) {
  const keyframes = getPreset(container.dataset.animateStagger, container);
  const children = Array.from(container.children);
  if (children.length === 0) return;

  observe(container, () => {
    const staggerOptions = { startDelay: readNumber(container, 'data-animate-delay', 0) };
    const from = container.dataset.animateFrom;
    if (from && STAGGER_ORIGINS.includes(from)) {
      staggerOptions.from = from;
      const grid = readGrid(container, children.length);
      if (grid) staggerOptions.grid = grid;
    }

    return () => {
      animate(children, keyframes, {
        duration: readNumber(container, 'data-animate-duration', DEFAULTS.duration),
        delay: stagger(readNumber(container, 'data-animate-interval', DEFAULTS.interval), staggerOptions),
        ease: DEFAULTS.ease,
      });
    };
  });
}

const STAGGER_ORIGINS = ['first', 'center', 'last'];

/** Letta all'animazione, quindi giusta per il breakpoint attuale. */
function readGrid(container, count) {
  const style = getComputedStyle(container);
  if (!style.display.includes('grid')) return null;
  const columns = style.gridTemplateColumns.split(' ').filter(Boolean).length;
  if (columns < 2) return null;
  return [columns, Math.ceil(count / columns)];
}

/** Inizializza `root` saltando gli elementi già pronti; animateInView anima anche ciò che è già nello schermo. */
export function initAnimations(root = document, { animateInView = false } = {}) {
  if (prefersReducedMotion()) return;

  root.querySelectorAll('[data-animate]').forEach((el) => {
    if (el.hasAttribute('data-animate-ready')) return;
    el.setAttribute('data-animate-ready', '');
    setupSingle(el);
  });

  root.querySelectorAll('[data-animate-stagger]').forEach((container) => {
    if (container.hasAttribute('data-animate-ready')) return;
    container.setAttribute('data-animate-ready', '');
    setupStagger(container);
  });

  if (isRevisit()) return;
  root.querySelectorAll('[data-animate-scroll]').forEach((el) => {
    if (el.hasAttribute('data-animate-ready')) return;
    el.setAttribute('data-animate-ready', '');
    setupReveal(el, animateInView);
  });
}
