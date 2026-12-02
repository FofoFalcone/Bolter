/**
 * <bento-grid> (sections/bento-grid.liquid): i video delle tessere partono solo in vista e mai con "riduci
 * movimento"; ogni tessera ha il suo pulsante di pausa (WCAG 2.2.2), stato in data-paused sulla tessera.
 */

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

class BentoGrid extends HTMLElement {
  connectedCallback() {
    this.tiles = Array.from(this.querySelectorAll('[data-bento-tile]')).filter((tile) => tile.querySelector('video'));
    if (!this.tiles.length) return;
    this.visible = new Set();
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) this.visible.add(target);
        else this.visible.delete(target);
        this.sync(target);
      });
    });
    this.tiles.forEach((tile) => this.observer.observe(tile));
    this.addEventListener('click', this.onClick);
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    this.removeEventListener('click', this.onClick);
  }

  sync(tile) {
    const video = tile.querySelector('video');
    const play = this.visible.has(tile) && !tile.hasAttribute('data-paused') && !reducedMotion.matches;
    if (play) video.play().catch(() => {});
    else video.pause();
  }

  onClick = (event) => {
    const button = event.target.closest('[data-bento-video-toggle]');
    if (!button) return;
    const tile = button.closest('[data-bento-tile]');
    const paused = !tile.hasAttribute('data-paused');
    tile.toggleAttribute('data-paused', paused);
    button.setAttribute('aria-label', paused ? button.dataset.labelPlay : button.dataset.labelPause);
    this.sync(tile);
  };
}

if (!customElements.get('bento-grid')) {
  customElements.define('bento-grid', BentoGrid);
}
