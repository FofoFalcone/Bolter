/**
 * <page-index> (sections/page-index.liquid): link alle section successive che hanno un h2, voce attiva con un
 * IntersectionObserver, posizione sotto l'header quando è visibile. Si ricostruisce quando cambiano le section
 * (theme editor, prodotti consigliati che arrivano dopo).
 */

import { prefersReducedMotion } from '@/scripts/reduced-motion.js';

const REBUILD_DELAY = 200;

class PageIndex extends HTMLElement {
  connectedCallback() {
    this.section = this.closest('.shopify-section');
    this.list = this.querySelector('[data-page-index-list]');
    this.template = this.querySelector('[data-page-index-item]');
    if (!this.section || !this.list || !this.template) return;

    this.abort = new AbortController();
    const { signal } = this.abort;
    this.list.addEventListener('click', this.onClick, { signal });
    this.followHeader(signal);

    this.build();
    // Section aggiunte, tolte o riempite dopo (prodotti consigliati): elenco rifatto solo se i titoli cambiano
    this.mutations = new MutationObserver(() => {
      clearTimeout(this.rebuildTimer);
      this.rebuildTimer = setTimeout(() => this.build(), REBUILD_DELAY);
    });
    if (this.section.parentElement) this.mutations.observe(this.section.parentElement, { childList: true, subtree: true });
  }

  disconnectedCallback() {
    this.abort?.abort();
    this.mutations?.disconnect();
    this.headerObserver?.disconnect();
    this.activeObserver?.disconnect();
    clearTimeout(this.rebuildTimer);
  }

  /** Header fisso visibile: la barra si ferma sotto; header nascosto allo scroll o non fisso: in cima. */
  followHeader(signal) {
    const header = document.querySelector('.section-header');
    const mode = header?.querySelector('site-header')?.dataset.sticky ?? 'none';
    const update = () => {
      const visible = mode !== 'none' && !header.hasAttribute('data-header-hidden');
      this.section.style.setProperty('--page-index-top', visible ? 'var(--header-height)' : '0px');
    };
    update();
    if (mode !== 'scroll_up') return;
    this.headerObserver = new MutationObserver(update);
    this.headerObserver.observe(header, { attributes: true, attributeFilter: ['data-header-hidden'] });
    signal.addEventListener('abort', () => this.headerObserver.disconnect());
  }

  targets() {
    const found = [];
    for (let element = this.section.nextElementSibling; element; element = element.nextElementSibling) {
      if (!element.classList.contains('shopify-section') || element.hidden) continue;
      const heading = element.querySelector('h2');
      const text = heading?.textContent.replace(/\s+/g, ' ').trim();
      if (text) found.push({ section: element, heading, text });
    }
    return found;
  }

  build() {
    const targets = this.targets();
    const signature = targets.map((target) => `${target.section.id}:${target.text}`).join('|');
    if (signature === this.signature) return;
    this.signature = signature;

    const enough = targets.length >= Number(this.dataset.minLinks || 2);
    const notice = this.querySelector('[data-page-index-empty]');
    if (notice) notice.hidden = enough;
    this.section.hidden = !enough && !notice;
    this.list.hidden = !enough;

    this.activeObserver?.disconnect();
    this.links = new Map();
    const items = targets.map(({ section, text }) => {
      const item = this.template.content.firstElementChild.cloneNode(true);
      const link = item.querySelector('a');
      link.href = `#${section.id}`;
      link.textContent = text;
      this.links.set(section, link);
      return item;
    });
    this.list.replaceChildren(...items);
    if (!enough) return;

    // Le ancore si fermano sotto header e barra (focus compreso, WCAG 2.4.11)
    const margin = `calc(var(--page-index-top, 0px) + ${this.offsetHeight}px + 1rem)`;
    targets.forEach(({ section }) => (section.style.scrollMarginTop = margin));
    this.observeActive(targets);
  }

  /** Attiva = l'ultima section, in ordine, che occupa la fascia alta dello schermo. */
  observeActive(targets) {
    const visible = new Set();
    this.activeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)));
        const current = targets.findLast(({ section }) => visible.has(section))?.section;
        this.setActive(current);
      },
      { rootMargin: '-20% 0px -60% 0px' },
    );
    targets.forEach(({ section }) => this.activeObserver.observe(section));
  }

  setActive(section) {
    if (section === this.active) return;
    this.active = section;
    this.links.forEach((link, target) => {
      if (target === section) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    // Su mobile la fila scorre: la voce attiva resta in vista, senza muovere la pagina
    const link = section && this.links.get(section);
    if (link && this.list.scrollWidth > this.list.clientWidth) {
      this.list.scrollTo({
        left: link.offsetLeft - this.list.clientWidth / 2 + link.offsetWidth / 2,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
  }

  onClick = (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', link.hash);
    // Il focus segue il link (lettori di schermo, tastiera) senza un secondo salto
    const heading = target.querySelector('h2');
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  };
}

if (!customElements.get('page-index')) {
  customElements.define('page-index', PageIndex);
}
