/**
 * Collezioni in tab: <collection-tabs> (sections/collection-tabs.liquid). Adattato dall'esempio Motion "Tab select":
 * pattern ARIA tabs con roving tabindex; indicatore con motion/mini invece di animateLayout (pacchetto completo,
 * molto più pesante); card della nuova tab a onda dal centro (esempio "Stagger grid").
 */

import { animate } from 'motion/mini';
import { stagger } from 'motion';

const TRANSITION = { duration: 0.3, ease: [0.4, 0, 0.2, 1] };

// Copia locale, non import da reduced-motion.js: l'import aggiunge un file (una richiesta) all'entrypoint
const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

class CollectionTabs extends HTMLElement {
  connectedCallback() {
    this.tablist = this.querySelector(':scope > [role="tablist"]');
    if (!this.tablist) return;

    this.tabs = Array.from(this.tablist.querySelectorAll('[role="tab"]'));
    this.panels = this.tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    this.indicator = this.tablist.querySelector('.collection-tabs__indicator');

    this.handleClick = this.handleClick.bind(this);
    this.handleKeydown = this.handleKeydown.bind(this);
    this.handleBlockSelect = this.handleBlockSelect.bind(this);

    this.tablist.addEventListener('click', this.handleClick);
    this.tablist.addEventListener('keydown', this.handleKeydown);
    document.addEventListener('shopify:block:select', this.handleBlockSelect);

    const selected = this.tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    this.select(Math.max(0, selected), { animated: false });

    // Misure solo nel ResizeObserver (prima del primo paint): qui, dopo le scritture, forzerebbero il layout.
    // Anche le singole tab: col font caricato cambiano larghezza anche se la barra (che scorre) no.
    this.resizeObserver = new ResizeObserver(() => this.measureTabs());
    this.resizeObserver.observe(this.tablist);
    for (const tab of this.tabs) this.resizeObserver.observe(tab);
  }

  disconnectedCallback() {
    if (!this.tablist) return;
    this.tablist.removeEventListener('click', this.handleClick);
    this.tablist.removeEventListener('keydown', this.handleKeydown);
    document.removeEventListener('shopify:block:select', this.handleBlockSelect);
    this.resizeObserver?.disconnect();
  }

  handleClick(event) {
    const tab = event.target.closest('[role="tab"]');
    if (!tab) return;
    this.select(this.tabs.indexOf(tab));
  }

  handleKeydown(event) {
    const last = this.tabs.length - 1;
    const keys = {
      ArrowRight: this.current === last ? 0 : this.current + 1,
      ArrowLeft: this.current === 0 ? last : this.current - 1,
      Home: 0,
      End: last,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    this.select(keys[event.key], { focus: true });
  }

  handleBlockSelect(event) {
    const index = this.panels.findIndex((panel) => panel === event.target || panel.contains(event.target));
    if (index !== -1) this.select(index, { animated: false });
  }

  select(index, { animated = true, focus = false } = {}) {
    if (index === this.current) return;
    const shouldAnimate = animated && !prefersReducedMotion();
    // Colonne lette dal pannello ancora visibile (stesse classi), prima delle scritture: dopo forzerebbero il layout
    const columns = shouldAnimate ? this.countColumns(this.panels[this.current]) : 1;
    this.current = index;

    this.tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      this.panels[i].hidden = !selected;
    });

    if (focus) this.tabs[index].focus();

    this.moveIndicator({ animated: shouldAnimate });

    if (shouldAnimate) {
      const grid = this.panels[index].querySelector('.collection-tabs__grid');
      const items = grid.querySelectorAll('.collection-tabs__item');
      // Già entrate col cambio di tab: non devono animarsi di nuovo allo scroll
      items.forEach((item) => item.removeAttribute('data-animate-scroll'));
      animate(
        items,
        { opacity: [0, 1], scale: [0.92, 1] },
        {
          duration: 0.4,
          ease: [0.22, 1, 0.36, 1],
          delay: stagger(0.05, { from: 'center', grid: [columns, Math.ceil(items.length / columns)] }),
        },
      );
    }
  }

  countColumns(panel) {
    const grid = panel?.querySelector('.collection-tabs__grid');
    if (!grid) return 1;
    return Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length);
  }

  measureTabs() {
    this.tabBoxes = this.tabs.map((tab) => ({ left: tab.offsetLeft, width: tab.offsetWidth }));
    this.moveIndicator({ animated: false });
  }

  /** Misure in cache: la tab attiva cambia solo colore, quindi restano valide al cambio di tab. */
  moveIndicator({ animated }) {
    const box = this.tabBoxes?.[this.current];
    if (!box || !this.indicator) return;

    const target = { translate: `${box.left}px 0`, width: `${box.width}px` };

    if (animated) {
      animate(this.indicator, target, TRANSITION);
    } else {
      Object.assign(this.indicator.style, target);
    }
  }
}

if (!customElements.get('collection-tabs')) {
  customElements.define('collection-tabs', CollectionTabs);
}
