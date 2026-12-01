/**
 * Frase rivelata allo scroll: custom element <scroll-text-reveal> (sections/scroll-text-reveal.liquid).
 * Riscrittura in JS vanilla dell'esempio Motion "Text scroll word reveal"
 * (https://motion.dev/examples/react-text-scroll-word-reveal).
 *
 * scroll() di Motion misura in modo sincrono section e viewport: per questo un solo GroupAnimation e un solo
 * scroll() (una misura, non una per parola), agganciati dopo il primo layout e non in connectedCallback.
 */

import { animate } from 'motion/mini';
import { scroll, GroupAnimation } from 'motion';

const START_OPACITY = 0.15; // deve coincidere con il CSS
const SPREAD = 0.8; // porzione dello scroll su cui si distribuiscono gli inizi delle parole
const WORD_DURATION = 0.2; // in avanzamento 0–1
const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';

function wordRange(index, count) {
  const start = count <= 1 ? 0 : (index / (count - 1)) * SPREAD;
  return { start, end: Math.min(1, start + WORD_DURATION) };
}

/**
 * Esegue `callback` nel fotogramma dopo il primo layout di `element`: il layout è ancora valido e la misura di
 * Motion non lo forza. Non direttamente nel callback del ResizeObserver: con questo offset scroll() registra un
 * proprio ResizeObserver, e farlo durante la consegna delle osservazioni lancia su window "ResizeObserver loop
 * completed with undelivered notifications". Il fotogramma d'attesa mostra il CSS, uguale all'avanzamento 0.
 */
function afterFirstLayout(element, callback) {
  let frame = 0;
  const observer = new ResizeObserver(() => {
    observer.disconnect();
    frame = requestAnimationFrame(() => callback());
  });
  observer.observe(element);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}

class ScrollTextReveal extends HTMLElement {
  connectedCallback() {
    this.words = Array.from(this.querySelectorAll('.scroll-text-reveal__word'));
    this.progressBar = this.querySelector('.scroll-text-reveal__progress-bar');

    this.mediaQuery = window.matchMedia(MOTION_QUERY);
    this.update = this.update.bind(this);
    this.mediaQuery.addEventListener('change', this.update);
    this.cancelSetup = afterFirstLayout(this, this.update);
  }

  disconnectedCallback() {
    this.cancelSetup?.();
    this.teardown();
    this.mediaQuery?.removeEventListener('change', this.update);
  }

  teardown() {
    if (!this.scrollLink) return;
    const { animation, stop } = this.scrollLink;
    // cancel() prima di stop(): nell'ordine opposto Motion scriverebbe l'opacità corrente negli stili inline
    animation.cancel();
    stop();
    this.scrollLink = null;
  }

  update() {
    this.teardown();
    if (!this.mediaQuery.matches || this.words.length === 0) return;

    const animations = this.words.map((word, index) => {
      const { start, end } = wordRange(index, this.words.length);
      return animate(
        word,
        { opacity: [START_OPACITY, START_OPACITY, 1, 1] },
        { ease: 'linear', times: [0, start, end, 1] },
      );
    });
    if (this.progressBar) animations.push(animate(this.progressBar, { scale: ['1 0', '1 1'] }, { ease: 'linear' }));

    const animation = new GroupAnimation(animations);
    this.scrollLink = { animation, stop: scroll(animation, { target: this, offset: ['start start', 'end end'] }) };
  }
}

if (!customElements.get('scroll-text-reveal')) {
  customElements.define('scroll-text-reveal', ScrollTextReveal);
}
