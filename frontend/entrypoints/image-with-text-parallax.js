/**
 * Immagine con testo parallax: custom element <parallax-section>. Adattato dall'esempio Motion "Parallax"
 * (https://motion.dev/examples/js-parallax). L'immagine è più alta della cornice di 2 × offset.
 *
 * scroll() di Motion misura in modo sincrono section e viewport: un solo scroll() per entrambe le animazioni,
 * agganciato dopo il primo layout e non in connectedCallback, dove forzerebbe il layout.
 */

import { animate } from 'motion/mini';
import { scroll, GroupAnimation } from 'motion';

const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';

/**
 * Esegue `callback` nel primo callback di un ResizeObserver: dopo il layout, prima del paint, le letture non
 * forzano nulla. Va bene solo perché con l'offset 'start end'/'end start' scroll() non registra ResizeObserver
 * propri; con 'start start'/'end end' darebbe "ResizeObserver loop…": allora si aggancia al fotogramma dopo, come
 * in scroll-text-reveal.js.
 */
function afterLayout(element, callback) {
  const observer = new ResizeObserver(() => {
    observer.disconnect();
    callback();
  });
  observer.observe(element);
  return () => observer.disconnect();
}

class ParallaxSection extends HTMLElement {
  connectedCallback() {
    this.image = this.querySelector('.parallax__image');
    this.content = this.querySelector('[data-parallax-content]');
    this.offset = Number(this.dataset.offset) || 80;

    this.mediaQuery = window.matchMedia(MOTION_QUERY);
    this.update = this.update.bind(this);
    this.mediaQuery.addEventListener('change', this.update);
    this.cancelSetup = afterLayout(this, this.update);
  }

  disconnectedCallback() {
    this.cancelSetup?.();
    this.teardown();
    this.mediaQuery?.removeEventListener('change', this.update);
  }

  teardown() {
    if (!this.scrollLink) return;
    const { animation, stop } = this.scrollLink;
    // cancel() prima di stop(): nell'ordine opposto Motion scriverebbe la traslazione corrente negli stili inline
    animation.cancel();
    stop();
    this.scrollLink = null;
  }

  update() {
    this.teardown();
    if (!this.mediaQuery.matches) return;

    const { offset } = this;
    const transition = { ease: 'linear' };
    // Prima tutte le animazioni (scritture), poi un solo scroll(): Motion misura section e viewport una volta sola
    const animations = [];
    if (this.image) animations.push(animate(this.image, { translate: [`0 ${-offset}px`, `0 ${offset}px`] }, transition));
    if (this.content) {
      animations.push(animate(this.content, { translate: [`0 ${offset / 2}px`, `0 ${-offset / 2}px`] }, transition));
    }
    if (animations.length === 0) return;

    const animation = new GroupAnimation(animations);
    this.scrollLink = { animation, stop: scroll(animation, { target: this, offset: ['start end', 'end start'] }) };
  }
}

if (!customElements.get('parallax-section')) {
  customElements.define('parallax-section', ParallaxSection);
}
