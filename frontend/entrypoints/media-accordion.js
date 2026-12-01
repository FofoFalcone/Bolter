/**
 * <media-accordion> (sections/media-accordion.liquid): all'apertura di una voce mostra il suo media (dissolvenza in
 * CSS su data-active). I video partono solo se attivi, in vista e con il movimento consentito; un pulsante li mette
 * in pausa tutti (WCAG 2.2.2). Una voce senza media lascia quello mostrato.
 */

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

class MediaAccordion extends HTMLElement {
  connectedCallback() {
    this.stage = this.querySelector('[data-media-stage]');
    if (!this.stage) return;
    this.media = Array.from(this.stage.querySelectorAll(':scope > [data-media-index]'));
    this.videoToggle = this.stage.querySelector('[data-video-toggle]');
    this.paused = reducedMotion.matches;
    this.inView = false;

    this.addEventListener('toggle', this.onToggle, true); // toggle non risale: in cattura
    this.videoToggle?.addEventListener('click', this.onVideoToggle);
    this.observer = new IntersectionObserver(([entry]) => {
      this.inView = entry.isIntersecting;
      this.updateVideos();
    });
    this.observer.observe(this.stage);

    const open = this.querySelector('details[data-media-index][open]');
    this.show(open ? open.dataset.mediaIndex : this.media[0]?.dataset.mediaIndex);
    this.syncToggle();
  }

  disconnectedCallback() {
    this.removeEventListener('toggle', this.onToggle, true);
    this.videoToggle?.removeEventListener('click', this.onVideoToggle);
    this.observer?.disconnect();
  }

  onToggle = (event) => {
    const item = event.target;
    if (item.matches?.('details[data-media-index]') && item.open) this.show(item.dataset.mediaIndex);
  };

  show(index) {
    const next = this.media.find((element) => element.dataset.mediaIndex === index);
    if (!next) return;
    this.media.forEach((element) => {
      const active = element === next;
      element.toggleAttribute('data-active', active);
      if (active) element.removeAttribute('aria-hidden');
      else element.setAttribute('aria-hidden', 'true');
    });
    this.updateVideos();
  }

  updateVideos() {
    let activeVideo = false;
    this.media.forEach((element) => {
      const video = element.querySelector('video');
      if (!video) return;
      const active = element.hasAttribute('data-active');
      if (active) activeVideo = true;
      if (active && this.inView && !this.paused) video.play().catch(() => {});
      else video.pause();
    });
    if (this.videoToggle) this.videoToggle.hidden = !activeVideo;
  }

  onVideoToggle = () => {
    this.paused = !this.paused;
    this.syncToggle();
    this.updateVideos();
  };

  syncToggle() {
    this.stage.toggleAttribute('data-paused', this.paused);
    if (!this.videoToggle) return;
    const { labelPlay, labelPause } = this.videoToggle.dataset;
    this.videoToggle.setAttribute('aria-label', this.paused ? labelPlay : labelPause);
  }
}

if (!customElements.get('media-accordion')) {
  customElements.define('media-accordion', MediaAccordion);
}
