/**
 * Anteprima rapida del prodotto: <quick-view> (snippets/quick-view.liquid). show({ url, origin, label }) apre il
 * <dialog> e carica sections/quick-view.liquid con la Section Rendering API; dentro, <product-page> come nella
 * pagina prodotto. Effetto "warp": idea dell'esempio Motion+ "Warp overlay", codice originale (non copiarne).
 * Molle di Motion eseguite con WAAPI (motion/mini + spring): nessun motore di animazione JS nel bundle.
 */

import { animate } from 'motion/mini';
import { spring } from 'motion';
import { prefersReducedMotion } from '@/scripts/reduced-motion.js';
import '@/scripts/product-page.js';

const SECTION_ID = 'quick-view';
// bounce: 0: il pannello cambia molto di misura, anche un piccolo rimbalzo lo farebbe crescere oltre e poi tornare
const OPEN_SPRING = { type: spring, visualDuration: 0.5, bounce: 0 };
const CLOSE_TWEEN = { duration: 0.42, ease: [0.4, 0, 0.2, 1] };
const WARP_TIMING = { duration: 0.6, times: [0, 0.35, 1], ease: 'easeOut' };
const PERSPECTIVE = 1200;
const BASE_TILT = 10;
const DIRECTION_TILT = 22;
const DIRECTION_SKEW = 8;
// Uguale all'immagine di sections/quick-view.liquid
const PANEL_IMAGE_CLASS =
  'absolute inset-x-0 top-4 mx-auto h-[calc(100%-1rem)] w-auto max-w-full rounded-lg object-contain md:inset-0 md:size-full md:rounded-none md:object-cover';

const cache = new Map();
// Il contenuto dipende dal carrello (quantità massima, unità già nel carrello): dopo ogni modifica la cache non vale
document.addEventListener('cart:sections-rendered', () => cache.clear());
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const centerOf = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

/** Una richiesta per URL; ritentata se fallisce. */
function load(url) {
  let request = cache.get(url);
  if (!request) {
    const sectionUrl = new URL(url, window.location.origin);
    sectionUrl.searchParams.set('section_id', SECTION_ID);
    request = fetch(sectionUrl).then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    });
    request.catch(() => cache.delete(url));
    cache.set(url, request);
  }
  return request;
}

const isOnScreen = (rect) =>
  rect.width > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;

/** Transform per `amount` 0 (piatto) … 1: stesse funzioni a ogni valore, così il browser le interpola. */
function warp(from, to) {
  const a = centerOf(from);
  const b = centerOf(to);
  const nx = clamp((b.x - a.x) / window.innerWidth, -1, 1);
  const ny = clamp((b.y - a.y) / window.innerHeight, -1, 1);
  const rx = BASE_TILT - ny * DIRECTION_TILT;
  const ry = nx * DIRECTION_TILT;
  const kx = -nx * DIRECTION_SKEW;
  const ky = (-ny * DIRECTION_SKEW) / 2;
  return (amount) =>
    `perspective(${PERSPECTIVE}px) rotateX(${rx * amount}deg) rotateY(${ry * amount}deg) ` +
    `skew(${kx * amount}deg, ${ky * amount}deg)`;
}

function flip(rect, target) {
  const a = centerOf(rect);
  const b = centerOf(target);
  return { translate: `${b.x - a.x}px ${b.y - a.y}px`, scale: `${target.width / rect.width} ${target.height / rect.height}` };
}

/** Arrotonda solo gli angoli di `inner` che coincidono con quelli di `outer`. */
function cornerRadii(inner, outer, radius) {
  const near = (a, b) => Math.abs(a - b) < 1;
  const corner = (x, y) => (near(inner[x], outer[x]) && near(inner[y], outer[y]) ? radius : '0px');
  return `${corner('left', 'top')} ${corner('right', 'top')} ${corner('right', 'bottom')} ${corner('left', 'bottom')}`;
}

function copyImage(image, className) {
  const copy = new Image();
  copy.src = image.currentSrc || image.src;
  // Proporzioni note da subito: servono per calcolare dove atterra il volo
  copy.width = image.naturalWidth;
  copy.height = image.naturalHeight;
  copy.alt = '';
  copy.className = className;
  return copy;
}

const rectFrame = (rect) => ({
  width: `${rect.width}px`,
  height: `${rect.height}px`,
  translate: `${rect.left}px ${rect.top}px`,
});

class QuickView extends HTMLElement {
  connectedCallback() {
    this.dialog = this.querySelector('dialog');
    this.backdrop = this.querySelector('[data-quick-view-backdrop]');
    this.panel = this.querySelector('[data-quick-view-panel]');
    this.content = this.querySelector('[data-quick-view-content]');
    this.skeleton = this.querySelector('template[data-quick-view-skeleton]');
    if (!this.dialog || !this.panel || !this.content || !this.skeleton) return;

    this.abort = new AbortController();
    const signal = this.abort.signal;
    this.addEventListener('click', this.onClick, { signal });
    // pointerdown copre il tocco, che non ha un passaggio del puntatore
    for (const type of ['pointerover', 'pointerdown', 'focusin']) this.addEventListener(type, this.onDetailsIntent, { signal });
    this.dialog.addEventListener('cancel', this.onCancel, { signal });
    this.dialog.addEventListener('close', this.cleanup, { signal });
  }

  disconnectedCallback() {
    this.abort?.abort();
    if (this.dialog?.open) this.dialog.close();
    this.cleanup();
  }

  prefetch(url) {
    load(url).catch(() => {});
  }

  /**
   * @param {object} options
   * @param {string} options.url
   * @param {HTMLElement} [options.origin]  riquadro della card da cui parte l'animazione (con la sua <img>)
   * @param {string} [options.label]    nome accessibile del dialog finché il contenuto non è caricato
   */
  show({ url, origin = null, label = '' }) {
    if (!this.dialog || this.dialog.open) return;
    const request = (this.request = Symbol(url));
    this.origin = origin;

    this.dialog.removeAttribute('aria-labelledby');
    this.dialog.setAttribute('aria-label', label);
    this.content.replaceChildren(this.skeleton.content.cloneNode(true));
    const originImage = origin?.querySelector('img');
    const media = this.content.querySelector('[data-quick-view-media]');
    if (originImage && media) media.append(copyImage(originImage, PANEL_IMAGE_CLASS));

    this.dialog.showModal();
    // Il dialog è largo 100vw: la misura resta valida quando la barra di scorrimento sparisce qualche fotogramma dopo
    this.panelRect = this.panel.getBoundingClientRect();
    if (!prefersReducedMotion()) this.animateOpen(originImage, media);

    load(url)
      .then((html) => request === this.request && this.render(html))
      .catch(() => request === this.request && this.renderError(url));
  }

  close() {
    if (!this.dialog?.open) return Promise.resolve();
    this.closing ??= this.animateClose()
      .catch(() => {})
      .then(() => this.dialog.close());
    return this.closing;
  }

  /** Chiamata da <product-page>: col carrello a cassetto l'anteprima lascia il posto. */
  afterAddToCart() {
    return document.querySelector('cart-drawer') ? this.close() : Promise.resolve();
  }

  render(html) {
    if (!this.dialog.open || this.closing) return;
    const root = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-quick-view-root]');
    if (!root) throw new Error('[quick-view] contenuto non trovato');

    // L'immagine della card resta sotto quella del prodotto finché questa non è caricata
    const placeholder = this.content.querySelector('[data-quick-view-media] img');
    const media = root.querySelector('[data-quick-view-media]');
    if (placeholder && media) media.prepend(placeholder);

    this.content.replaceChildren(root);

    const title = this.content.querySelector('[data-quick-view-title]');
    if (title) {
      title.id ||= `${this.id}-title`;
      this.dialog.removeAttribute('aria-label');
      this.dialog.setAttribute('aria-labelledby', title.id);
    }
    const info = this.content.querySelector('product-page > :last-child');
    if (info && !prefersReducedMotion()) animate(info, { opacity: [0, 1] }, { duration: 0.25 });
  }

  renderError(url) {
    if (!this.dialog.open || this.closing) return;
    const box = document.createElement('div');
    box.className = 'flex size-full flex-col items-center justify-center gap-4 p-8 text-center';
    const message = document.createElement('p');
    message.className = 'text-body text-foreground';
    message.setAttribute('role', 'alert');
    message.textContent = this.dataset.error;
    const link = document.createElement('a');
    link.className = 'button button-primary';
    link.href = url;
    link.textContent = this.dataset.viewProduct;
    box.append(message, link);
    this.content.replaceChildren(box);
  }

  animateOpen(originImage, media) {
    const from = this.origin?.getBoundingClientRect();
    animate(this.backdrop, { opacity: [0, 1] }, { duration: 0.3 });

    if (!from || !isOnScreen(from)) {
      animate(this.panel, { opacity: [0, 1], scale: [0.96, 1] }, { duration: 0.25, ease: 'easeOut' });
      return;
    }

    // Misurato prima di animare il pannello: dopo, le sue trasformazioni falserebbero la misura
    const landing = media && this.mediaFrame(media);
    const bend = warp(from, this.panelRect);
    const start = flip(this.panelRect, from);
    const panelOpening = animate(
      this.panel,
      { translate: [start.translate, '0px 0px'], scale: [start.scale, '1 1'], transform: [bend(1), bend(0)] },
      OPEN_SPRING,
    );
    animate(this.panel, { opacity: [0, 1] }, { duration: 0.2 });
    animate(this.content, { opacity: [0, 1] }, { duration: 0.25, delay: 0.2 });

    if (!originImage || !media) return;
    const ghost = this.createGhost(originImage, from, getComputedStyle(this.origin).borderRadius);
    // La card si nasconde solo quando la copia in volo è pronta
    ghost
      .querySelector('img')
      .decode()
      .catch(() => {})
      .then(() => this.dialog.open && !this.closing && this.origin && (this.origin.style.visibility = 'hidden'));

    const flight = animate(ghost, { ...this.frames(from, landing.rect), borderRadius: landing.radius }, OPEN_SPRING);
    animate(ghost, { transform: [bend(0), bend(1), bend(0)] }, WARP_TIMING);
    // Dissolvenza a pannello fermo: le due immagini possono non coincidere al pixel (ritaglio diverso)
    Promise.all([flight, panelOpening])
      .then(() => ghost === this.ghost && animate(ghost, { opacity: [1, 0] }, { duration: 0.15, ease: 'easeOut' }))
      .catch(() => {})
      .then(() => ghost === this.ghost && this.removeGhost());
  }

  async animateClose() {
    if (prefersReducedMotion()) return;
    this.removeGhost();

    // Riletto solo senza animazioni in corso: serve il rettangolo senza trasformazioni
    if (this.panel.getAnimations().length === 0) this.panelRect = this.panel.getBoundingClientRect();
    const to = this.origin?.isConnected ? this.origin.getBoundingClientRect() : null;
    const animations = [
      animate(this.backdrop, { opacity: 0 }, { duration: 0.3 }),
      animate(this.content, { opacity: 0 }, { duration: 0.12 }),
    ];

    if (!to || !isOnScreen(to)) {
      animations.push(animate(this.panel, { opacity: 0, scale: 0.96 }, { duration: 0.2, ease: 'easeIn' }));
      await Promise.all(animations);
      return;
    }

    const bend = warp(this.panelRect, to);
    const end = flip(this.panelRect, to);
    animations.push(
      animate(this.panel, { translate: end.translate, scale: end.scale, transform: [bend(0), bend(1)] }, CLOSE_TWEEN),
      animate(this.panel, { opacity: 0 }, { duration: 0.2, delay: 0.12 }),
    );

    // Torna l'immagine attuale: la variante scelta può averla cambiata
    const media = this.content.querySelector('[data-quick-view-media]');
    const image = media?.querySelector('img:last-of-type');
    const start = image?.complete ? this.mediaFrame(media) : null;
    // Su mobile il pannello scorre: con l'immagine già uscita in alto la copia partirebbe da fuori dal pannello
    if (start && start.rect.top >= this.panelRect.top - 1) {
      const ghost = this.createGhost(image, start.rect, start.radius);
      animations.push(
        animate(ghost, { ...this.frames(start.rect, to), borderRadius: getComputedStyle(this.origin).borderRadius }, CLOSE_TWEEN),
        animate(ghost, { transform: [bend(0), bend(1), bend(0)] }, { ...WARP_TIMING, duration: CLOSE_TWEEN.duration }),
      );
    }
    await Promise.all(animations);
  }

  mediaFrame(media) {
    const image = media.querySelector('img:last-of-type');
    const rect = (image ?? media).getBoundingClientRect();
    const radius = image ? getComputedStyle(image).borderTopLeftRadius : '0px';
    if (radius !== '0px') return { rect, radius };
    return { rect, radius: cornerRadii(rect, this.panelRect, getComputedStyle(this.panel).borderTopLeftRadius) };
  }

  frames(from, to) {
    const a = rectFrame(from);
    const b = rectFrame(to);
    return { width: [a.width, b.width], height: [a.height, b.height], translate: [a.translate, b.translate] };
  }

  createGhost(image, rect, radius) {
    this.removeGhost();
    const ghost = document.createElement('div');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.className = 'pointer-events-none fixed top-0 left-0 z-10 overflow-hidden bg-surface shadow-500';
    Object.assign(ghost.style, rectFrame(rect), { borderRadius: radius });
    ghost.append(copyImage(image, 'size-full object-cover'));
    this.dialog.append(ghost);
    this.ghost = ghost;
    return ghost;
  }

  removeGhost() {
    this.ghost?.remove();
    this.ghost = null;
  }

  onClick = (event) => {
    if (event.target.closest('[data-quick-view-close], [data-quick-view-backdrop]')) this.close();
  };

  onCancel = (event) => {
    event.preventDefault();
    this.close();
  };

  /** Precarica l'immagine della pagina prodotto per la transizione tra pagine; il template si consuma. */
  onDetailsIntent = (event) => {
    const part = event.target.closest?.('[data-product-part="details-link"]');
    const template = part?.querySelector('template[data-quick-view-preload]');
    if (template && event.target.closest('a')) template.replaceWith(template.content);
  };

  /** Anche per la chiusura del browser senza animazione. */
  cleanup = () => {
    this.request = null;
    this.closing = null;
    this.removeGhost();
    if (this.origin) this.origin.style.visibility = '';
    this.origin = null;
    for (const element of [this.panel, this.content, this.backdrop]) {
      element?.getAnimations().forEach((animation) => animation.cancel());
      element?.removeAttribute('style');
    }
    this.content?.replaceChildren();
  };
}

if (!customElements.get('quick-view')) {
  customElements.define('quick-view', QuickView);
}
