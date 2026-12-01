/**
 * Galleria orizzontale guidata dallo scroll <scroll-gallery> (adattata dagli esempi Motion "Scroll pinning" e
 * "Scroll horizontal"): area sticky, traccia e barra animate con scroll(animation) su timeline native.
 * Attiva solo con PINNED_QUERY; altrimenti è un carosello normale e lo script non fa nulla.
 */

import { animate } from 'motion/mini';
import { scroll, GroupAnimation } from 'motion';

// Deve coincidere con la media query in scroll-gallery.css
const PINNED_QUERY = '(min-width: 750px) and (prefers-reduced-motion: no-preference)';

class ScrollGallery extends HTMLElement {
  connectedCallback() {
    this.track = this.querySelector('.scroll-gallery__track');
    this.progressBar = this.querySelector('.scroll-gallery__progress-bar');
    this.items = Array.from(this.querySelectorAll('.scroll-gallery__item'));
    if (!this.track || this.items.length < 2) return;

    this.mediaQuery = window.matchMedia(PINNED_QUERY);
    this.update = this.update.bind(this);
    this.handleFocusIn = this.handleFocusIn.bind(this);
    this.handleBlockSelect = this.handleBlockSelect.bind(this);

    this.mediaQuery.addEventListener('change', this.update);
    this.addEventListener('focusin', this.handleFocusIn);
    document.addEventListener('shopify:block:select', this.handleBlockSelect);

    // Misure solo nel ResizeObserver (anche la prima): le animazioni si ricreano se cambia la distanza
    this.distance = undefined;
    this.resizeObserver = new ResizeObserver(() => {
      const previous = this.distance;
      this.measure();
      if (this.distance !== previous) this.scheduleUpdate();
    });
    this.resizeObserver.observe(this.track);
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.updateFrame);
    this.teardown();
    this.mediaQuery?.removeEventListener('change', this.update);
    this.removeEventListener('focusin', this.handleFocusIn);
    document.removeEventListener('shopify:block:select', this.handleBlockSelect);
    this.resizeObserver?.disconnect();
  }

  get isPinned() {
    return this.mediaQuery.matches;
  }

  measure() {
    const first = this.items[0];
    const last = this.items[this.items.length - 1];
    this.distance = last.offsetLeft - first.offsetLeft;
  }

  teardown() {
    if (!this.scrollLink) return;
    const { animation, stop } = this.scrollLink;
    // cancel() prima di stop(): su un'animazione attiva stop() fa commitStyles e la traccia resterebbe spostata
    animation.cancel();
    stop();
    this.scrollLink = null;
  }

  /**
   * Fotogramma dopo, non nel callback del ResizeObserver: scroll() vi registrerebbe un ResizeObserver di Motion
   * ("ResizeObserver loop completed with undelivered notifications"), e in connectedCallback forzerebbe il layout.
   */
  scheduleUpdate() {
    cancelAnimationFrame(this.updateFrame);
    this.updateFrame = requestAnimationFrame(() => {
      this.updateFrame = 0;
      this.update();
    });
  }

  update() {
    this.teardown();
    if (!this.isPinned || this.distance === undefined) return;

    // Prima le animazioni, poi un solo scroll(): Motion misura una volta sola, dopo le scritture
    const transition = { ease: 'linear' };
    const animations = [animate(this.track, { translate: ['0 0', `${-this.distance}px 0`] }, transition)];
    if (this.progressBar) animations.push(animate(this.progressBar, { scale: ['0 1', '1 1'] }, transition));

    const animation = new GroupAnimation(animations);
    this.scrollLink = { animation, stop: scroll(animation, { target: this, offset: ['start start', 'end end'] }) };
  }

  scrollToItem(item, behavior = 'instant') {
    if (!this.isPinned || !this.distance) return;
    const progress = (item.offsetLeft - this.items[0].offsetLeft) / this.distance;
    const top = this.getBoundingClientRect().top + window.scrollY;
    const scrollable = this.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + progress * scrollable, behavior });
  }

  handleFocusIn(event) {
    const item = event.target.closest('.scroll-gallery__item');
    if (item) this.scrollToItem(item);
  }

  handleBlockSelect(event) {
    const item = this.items.find((el) => el === event.target || el.contains(event.target));
    if (item) this.scrollToItem(item, 'smooth');
  }
}

if (!customElements.get('scroll-gallery')) {
  customElements.define('scroll-gallery', ScrollGallery);
}
