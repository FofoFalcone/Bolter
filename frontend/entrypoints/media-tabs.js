/**
 * <media-tabs> (sections/media-tabs.liquid): tablist ARIA (frecce, Home, Fine, attivazione automatica) e
 * avanzamento con una sola animazione WAAPI della barra del tab attivo: la sua fine passa al tab successivo, la
 * pausa la ferma dov'è. In pausa col pulsante (data-stopped), al passaggio del mouse, col focus dentro, fuori dallo
 * schermo e nel theme editor col blocco selezionato. Con "riduci movimento" niente avanzamento né video.
 */

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

class MediaTabs extends HTMLElement {
  connectedCallback() {
    this.tabs = Array.from(this.querySelectorAll('[data-tab]'));
    this.panels = Array.from(this.querySelectorAll('[data-tab-panel]'));
    this.tablist = this.querySelector('[role="tablist"]');
    this.pauseButton = this.querySelector('[data-tabs-pause]');
    if (!this.tabs.length || this.tabs.length !== this.panels.length) return;

    this.interval = Number(this.dataset.interval) || 6000;
    if (reducedMotion.matches) {
      this.removeAttribute('data-autoplay');
      if (this.pauseButton) this.pauseButton.hidden = true;
    }
    this.autoplay = this.hasAttribute('data-autoplay');
    this.state = { stopped: false, hovered: false, focused: false, inView: false, editor: false };

    this.abort = new AbortController();
    const { signal } = this.abort;
    this.tablist.addEventListener('click', this.onClick, { signal });
    this.tablist.addEventListener('keydown', this.onKeyDown, { signal });
    this.pauseButton?.addEventListener('click', this.onPause, { signal });
    this.addEventListener('pointerenter', () => this.setState({ hovered: true }), { signal });
    this.addEventListener('pointerleave', () => this.setState({ hovered: false }), { signal });
    this.addEventListener('focusin', () => this.setState({ focused: true }), { signal });
    this.addEventListener('focusout', (event) => {
      if (!this.contains(event.relatedTarget)) this.setState({ focused: false });
    }, { signal });
    document.addEventListener('shopify:block:select', this.onBlockSelect, { signal });
    document.addEventListener('shopify:block:deselect', this.onBlockDeselect, { signal });

    this.observer = new IntersectionObserver(([entry]) => this.setState({ inView: entry.isIntersecting }));
    this.observer.observe(this);

    const selected = this.tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    this.select(Math.max(0, selected));
  }

  disconnectedCallback() {
    this.abort?.abort();
    this.observer?.disconnect();
    this.progress?.cancel();
  }

  select(index, { focus = false } = {}) {
    this.index = index;
    this.tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      this.panels[i].setAttribute('aria-hidden', String(!active));
    });
    const tab = this.tabs[index];
    if (focus) tab.focus();
    this.revealTab(tab);
    this.startProgress();
    this.update();
  }

  /** Sotto i 750px la fila scorre: il tab attivo resta in vista, senza muovere la pagina. */
  revealTab(tab) {
    const list = this.tablist;
    if (list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({
      left: tab.offsetLeft - list.clientWidth / 2 + tab.offsetWidth / 2,
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
  }

  startProgress() {
    this.progress?.cancel();
    this.progress = null;
    if (!this.autoplay) return;
    const bar = this.tabs[this.index].querySelector('[data-tab-progress]');
    if (!bar) return;
    this.progress = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: this.interval,
      easing: 'linear',
      fill: 'forwards',
    });
    this.progress.onfinish = () => this.select((this.index + 1) % this.tabs.length);
  }

  setState(changes) {
    Object.assign(this.state, changes);
    this.update();
  }

  /** Avanzamento e video secondo lo stato. */
  update() {
    const { stopped, hovered, focused, inView, editor } = this.state;
    if (this.progress) {
      const running = !stopped && !hovered && !focused && inView && !editor;
      if (running && this.progress.playState === 'paused') this.progress.play();
      else if (!running && this.progress.playState === 'running') this.progress.pause();
    }
    this.panels.forEach((panel, i) => {
      const video = panel.querySelector('video');
      if (!video) return;
      if (i === this.index && inView && !stopped && !reducedMotion.matches) video.play().catch(() => {});
      else video.pause();
    });
  }

  onClick = (event) => {
    const tab = event.target.closest('[data-tab]');
    if (tab) this.select(this.tabs.indexOf(tab));
  };

  onKeyDown = (event) => {
    const last = this.tabs.length - 1;
    const keys = {
      ArrowRight: this.index === last ? 0 : this.index + 1,
      ArrowLeft: this.index === 0 ? last : this.index - 1,
      Home: 0,
      End: last,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    this.select(keys[event.key], { focus: true });
  };

  onPause = () => {
    const stopped = !this.state.stopped;
    this.toggleAttribute('data-stopped', stopped);
    const { labelPlay, labelPause } = this.pauseButton.dataset;
    this.pauseButton.setAttribute('aria-label', stopped ? labelPlay : labelPause);
    this.setState({ stopped });
  };

  onBlockSelect = (event) => {
    const index = this.panels.findIndex((panel) => panel === event.target || panel.contains(event.target));
    if (index < 0) return;
    this.state.editor = true;
    this.select(index);
  };

  onBlockDeselect = (event) => {
    if (this.panels.some((panel) => panel === event.target || panel.contains(event.target))) {
      this.setState({ editor: false });
    }
  };
}

if (!customElements.get('media-tabs')) {
  customElements.define('media-tabs', MediaTabs);
}
