/**
 * Hero: custom element <hero-banner> (sections/main-index.liquid), caricato solo con un video o l'effetto di
 * profondità. Il video parte da solo solo con movimento consentito e senza "risparmio dati", ha il pulsante di
 * pausa (WCAG 2.2.2) e si ferma fuori dallo schermo.
 * L'aggancio allo scroll si fa dopo il primo layout: scroll() di Motion misura in modo sincrono hero e viewport, e
 * in connectedCallback forzerebbe il layout.
 */

import { animate } from 'motion/mini';
import { scroll, GroupAnimation } from 'motion';

const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
const SCROLL_OFFSET = ['start start', 'end start']; // da hero in cima allo schermo a hero uscita

/**
 * Esegue `callback` nel primo callback di un ResizeObserver: dopo il layout, prima del paint, le letture non
 * forzano nulla. Va bene solo perché con SCROLL_OFFSET scroll() non registra ResizeObserver propri; con offset
 * come 'start start'/'end end' darebbe "ResizeObserver loop…": allora si aggancia al fotogramma dopo, come in
 * scroll-text-reveal.js.
 */
function afterLayout(element, callback) {
  const observer = new ResizeObserver(() => {
    observer.disconnect();
    callback();
  });
  observer.observe(element);
  return () => observer.disconnect();
}

class HeroBanner extends HTMLElement {
  connectedCallback() {
    this.media = this.querySelector('[data-hero-media]');
    this.content = this.querySelector('[data-hero-content]');
    this.video = this.querySelector('video');
    this.toggle = this.querySelector('[data-hero-toggle]');
    this.motionQuery = window.matchMedia(MOTION_QUERY);

    this.onMotionChange = this.onMotionChange.bind(this);
    this.motionQuery.addEventListener('change', this.onMotionChange);

    if (this.video) this.setupVideo();
    if (this.hasAttribute('data-scroll-effect')) this.cancelSetup = afterLayout(this, () => this.setupScroll());
  }

  disconnectedCallback() {
    this.motionQuery?.removeEventListener('change', this.onMotionChange);
    this.visibilityObserver?.disconnect();
    this.cancelSetup?.();
    this.teardownScroll();
  }

  onMotionChange() {
    this.setupScroll();
    if (!this.video) return;
    this.wantsPlay = this.canAutoplay();
    this.syncPlayback();
  }

  canAutoplay() {
    return this.motionQuery.matches && !navigator.connection?.saveData;
  }

  setupVideo() {
    const { video } = this;
    this.wantsPlay = this.canAutoplay();
    this.inView = false;

    video.addEventListener('playing', () => {
      video.setAttribute('data-ready', '');
      this.setPaused(false);
    });
    video.addEventListener('pause', () => this.setPaused(true));

    this.toggle?.addEventListener('click', () => {
      this.wantsPlay = video.paused;
      this.syncPlayback();
    });

    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      this.inView = entry.isIntersecting;
      this.syncPlayback();
    });
    this.visibilityObserver.observe(this);

    this.setPaused(!this.wantsPlay);
  }

  syncPlayback() {
    const { video } = this;
    if (this.wantsPlay && this.inView) {
      // play() può essere rifiutato (autoplay, risparmio energetico): resta l'immagine
      video.play()?.catch(() => this.setPaused(true));
    } else if (!video.paused) {
      video.pause();
    }
  }

  setPaused(paused) {
    this.toggleAttribute('data-paused', paused);
    if (!this.toggle) return;
    this.toggle.setAttribute('aria-label', paused ? this.toggle.dataset.labelPlay : this.toggle.dataset.labelPause);
  }

  setupScroll() {
    this.teardownScroll();
    if (!this.hasAttribute('data-scroll-effect') || !this.motionQuery.matches) return;

    // Prima tutte le animazioni (scritture), poi un solo scroll(): Motion misura hero e viewport una volta sola
    const animations = [];
    if (this.media) {
      animations.push(animate(this.media, { transform: ['translateY(0%)', 'translateY(30%)'] }, { ease: 'linear' }));
    }
    if (this.content) {
      animations.push(
        animate(
          this.content,
          { transform: ['translateY(0%)', 'translateY(-15%)'], opacity: [1, 0, 0] },
          { ease: 'linear', opacity: { ease: 'linear', times: [0, 0.6, 1] } },
        ),
      );
    }
    if (animations.length === 0) return;

    const animation = new GroupAnimation(animations);
    this.scrollLink = { animation, stop: scroll(animation, { target: this, offset: SCROLL_OFFSET }) };
  }

  teardownScroll() {
    if (!this.scrollLink) return;
    const { animation, stop } = this.scrollLink;
    // cancel() prima di stop(): nell'ordine opposto Motion scriverebbe i valori correnti negli stili inline
    animation.cancel();
    stop();
    this.scrollLink = null;
  }
}

if (!customElements.get('hero-banner')) {
  customElements.define('hero-banner', HeroBanner);
}
