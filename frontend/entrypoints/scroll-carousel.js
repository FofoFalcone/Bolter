/**
 * <scroll-carousel>: frecce per una lista a scorrimento nativo con scroll-snap ([data-scroll-track]). Senza JS la
 * lista scorre a mano e le frecce (solo js:) non compaiono. Una pressione = gli elementi interi in vista.
 * Usato da sections/testimonials.liquid (disposizione a carosello) e sections/customer-photos.liquid.
 */

import { prefersReducedMotion } from '@/scripts/reduced-motion.js';

class ScrollCarousel extends HTMLElement {
  connectedCallback() {
    this.track = this.querySelector('[data-scroll-track]');
    this.previous = this.querySelector('[data-scroll-previous]');
    this.next = this.querySelector('[data-scroll-next]');
    if (!this.track) return;

    this.abort = new AbortController();
    const { signal } = this.abort;
    this.previous?.addEventListener('click', () => this.go(-1), { signal });
    this.next?.addEventListener('click', () => this.go(1), { signal });
    this.track.addEventListener('scroll', this.scheduleUpdate, { passive: true, signal });
    this.resizeObserver = new ResizeObserver(this.scheduleUpdate);
    this.resizeObserver.observe(this.track);
    this.update();
  }

  disconnectedCallback() {
    this.abort?.abort();
    this.resizeObserver?.disconnect();
    cancelAnimationFrame(this.frame);
  }

  /** Passo = larghezza degli elementi interi in vista (gap compreso), almeno uno. */
  step() {
    const items = this.track.children;
    if (items.length < 2) return this.track.clientWidth;
    const pitch = Math.abs(items[1].offsetLeft - items[0].offsetLeft);
    return pitch * Math.max(1, Math.floor((this.track.clientWidth + 1) / pitch));
  }

  go(direction) {
    const button = direction < 0 ? this.previous : this.next;
    if (button?.getAttribute('aria-disabled') === 'true') return;
    const rtl = getComputedStyle(this.track).direction === 'rtl' ? -1 : 1;
    this.track.scrollBy({
      left: direction * rtl * this.step(),
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }

  scheduleUpdate = () => {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.update());
  };

  update() {
    const { scrollWidth, clientWidth } = this.track;
    const position = Math.abs(this.track.scrollLeft);
    const scrollable = scrollWidth - clientWidth > 1;
    this.toggleAttribute('data-static', !scrollable);
    this.previous?.setAttribute('aria-disabled', String(position <= 1));
    this.next?.setAttribute('aria-disabled', String(position >= scrollWidth - clientWidth - 1));
  }
}

if (!customElements.get('scroll-carousel')) {
  customElements.define('scroll-carousel', ScrollCarousel);
}
