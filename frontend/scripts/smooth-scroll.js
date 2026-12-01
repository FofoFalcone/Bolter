/**
 * Scorrimento morbido con Lenis, guidato dal frame loop di Motion (step "setup") così scroll() di Motion legge la
 * posizione dello stesso frame. Solo rotella e trackpad; importato da theme.js se attivo, con puntatore preciso e
 * senza riduzione del movimento. anchors: false lascia ai link interni lo spostamento del focus. Regole in CLAUDE.md.
 * API: initSmoothScroll(intensity), destroySmoothScroll().
 */

import Lenis from 'lenis';
import { cancelFrame, frame } from 'motion';

/** lerp più basso = scorrimento più lungo. */
const LERP = { light: 0.16, medium: 0.1, strong: 0.06 };

/**
 * Le classi che Lenis mette su <html> con queste opzioni. Se una versione nuova le cambia non si rompe nulla: torna
 * solo il layout forzato descritto in initSmoothScroll.
 */
const LENIS_CLASSES = ['lenis', 'lenis-autoToggle'];

let lenis = null;
let pending = false;
let resizeObserver = null;
let resizeQueued = false;
let skipFirstResize = true;

const step = ({ timestamp }) => lenis?.raf(timestamp);

const measure = () => {
  resizeQueued = false;
  lenis?.dimensions.resize();
};

const queueResize = () => {
  if (resizeQueued) return;
  resizeQueued = true;
  frame.read(measure);
};

/**
 * Al posto di autoResize, il cui setTimeout misurava a caricamento in corso e forzava il layout: qui al più una
 * misura per fotogramma, nella fase read. La prima notifica si salta: Lenis ha appena misurato nel costruttore.
 */
function observeResize() {
  skipFirstResize = true;
  resizeObserver = new ResizeObserver(() => {
    if (skipFirstResize) {
      skipFirstResize = false;
      return;
    }
    queueResize();
  });
  resizeObserver.observe(document.documentElement);
  window.addEventListener('resize', queueResize);
}

function unobserveResize() {
  resizeObserver?.disconnect();
  resizeObserver = null;
  window.removeEventListener('resize', queueResize);
  if (resizeQueued) cancelFrame(measure);
  resizeQueued = false;
}

/**
 * Il costruttore di Lenis misura la pagina e cambia le classi di <html>: creato subito forzava il layout due volte.
 * Qui le classi si scrivono subito e Lenis nasce nella fase read del fotogramma dopo, a layout già calcolato.
 */
export function initSmoothScroll(intensity) {
  if (lenis || pending) return;
  pending = true;
  document.documentElement.classList.add(...LENIS_CLASSES);
  // Un read chiesto dopo la fase read va al frame dopo
  frame.postRender(() => {
    frame.read(() => {
      if (!pending) return; // spento nel frattempo (riduzione del movimento)
      pending = false;
      lenis = new Lenis({
        autoRaf: false,
        autoResize: false, // observeResize()
        lerp: LERP[intensity] ?? LERP.medium,
        autoToggle: true,
        allowNestedScroll: true,
        anchors: false,
        stopInertiaOnNavigate: true,
        prevent: (node) => node.nodeName === 'DIALOG',
      });
      observeResize();
      frame.setup(step, true);
    });
  });

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.addEventListener('change', (event) => event.matches && destroySmoothScroll(), { once: true });
}

export function destroySmoothScroll() {
  if (pending) {
    pending = false;
    document.documentElement.classList.remove(...LENIS_CLASSES);
  }
  cancelFrame(step);
  unobserveResize();
  lenis?.destroy();
  lenis = null;
}
