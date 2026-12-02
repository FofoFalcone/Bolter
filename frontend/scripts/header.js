/**
 * <site-header> (sections/header.liquid), importato da theme.js. Il markup funziona senza JS (popover nativi,
 * <details>): qui apertura al passaggio del mouse, posizione dei pannelli, header a scomparsa e trasparente,
 * ricerca caricata all'intenzione, filtro dei paesi, blocchi del theme editor, --header-height.
 *
 * Layout: niente misure in connectedCallback (forzerebbero il primo layout): misure dal ResizeObserver e
 * dall'IntersectionObserver; negli eventi prima le letture, poi le scritture, solo se lo stato cambia.
 */

import { refineAccountAvatar } from './account-avatar.js';
import { setupDeferredAccount } from './account-deferred.js';
import { wrapFocus } from './focus-wrap.js';

const DESKTOP_QUERY = '(min-width: 990px)'; // = breakpoint lg
// Allineata a --header-height di tokens.css
const HEADER_HEIGHT_DEFAULT = { narrow: 4.5, wide: 5 }; // rem, più 1px di bordo
const HEADER_HEIGHT_WIDE_QUERY = '(width >= 46.875rem)';
const SCROLL_THRESHOLD = 8; // px di scroll minimi per cambiare stato (evita tremolii)
const HOVER_OPEN_DELAY = 120; // ms: evita aperture attraversando la barra con il mouse
const HOVER_CLOSE_DELAY = 250; // ms: tempo per passare dalla voce al pannello
const COMPACT_WIDTH = 256; // px = lg:w-64 del pannello compatto (snippets/header-panel.liquid)
const VIEWPORT_MARGIN = 16;

class SiteHeader extends HTMLElement {
  connectedCallback() {
    this.section = this.closest('.section-header') ?? this;
    this.drawer = this.querySelector('details.header-drawer');
    this.panels = Array.from(this.querySelectorAll('[data-header-panel]'));
    this.triggers = Array.from(this.querySelectorAll('[data-header-trigger]'));
    this.highlight = this.querySelector('[data-nav-highlight]');
    this.desktopQuery = window.matchMedia(DESKTOP_QUERY);
    this.abort = new AbortController();
    const signal = this.abort.signal;

    this.drawer?.addEventListener('toggle', () => this.onDrawerToggle(), { signal });
    document.addEventListener('keydown', (event) => this.onKeydown(event), { signal });
    this.desktopQuery.addEventListener('change', () => this.onBreakpointChange(), { signal });
    // Nell'evento, non in un requestAnimationFrame: lì le letture arriverebbero dopo gli stili scritti da Motion e
    // Lenis e forzerebbero il layout.
    window.addEventListener('scroll', () => this.onScroll(), { passive: true, signal });

    this.panels.forEach((panel) => {
      panel.addEventListener('beforetoggle', (event) => event.newState === 'open' && this.positionPanel(panel), { signal });
      panel.addEventListener('toggle', () => this.syncMenuState(), { signal });
    });

    this.setupHover(signal);
    this.setupHighlight(signal);
    this.setupOverlay(signal);
    this.setupLocalizationFilter(signal);
    this.setupSearch(signal);
    refineAccountAvatar(this);
    setupDeferredAccount(this, signal, () => refineAccountAvatar(this));

    document.addEventListener('shopify:block:select', (event) => this.onBlockSelect(event, true), { signal });
    document.addEventListener('shopify:block:deselect', (event) => this.onBlockSelect(event, false), { signal });

    this.resizeObserver = new ResizeObserver((entries) => this.onResize(entries));
    this.resizeObserver.observe(this.section);
    if (this.section !== this) this.resizeObserver.observe(this);
  }

  disconnectedCallback() {
    this.abort?.abort();
    this.resizeObserver?.disconnect();
    this.overlayObserver?.disconnect();
    this.overlayObserver = null;
    clearTimeout(this.openTimer);
    clearTimeout(this.closeTimer);
    this.section?.removeAttribute('data-header-hidden');
  }

  /* ------------------------------------------------------------- Altezza */

  /**
   * Primo ResizeObserver della pagina (header.js è il primo modulo di theme.js): qui il layout è pulito. Prima tutte
   * le letture, poi le scritture, perché le callback degli altri observer vengono dopo.
   */
  onResize(entries) {
    this.lastScrollY ??= window.scrollY;
    let sectionHeight = null;
    for (const entry of entries) {
      const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.target.offsetHeight;
      if (entry.target === this.section) sectionHeight = height;
      if (entry.target === this) this.ownHeight = Math.round(height);
    }
    const drawerBottom = this.drawer?.open ? this.measureHeaderBottom() : null;
    if (sectionHeight !== null) this.writeHeaderHeight(sectionHeight);
    if (drawerBottom !== null) this.writeHeaderBottom(drawerBottom);
    // Il margine dell'observer della hero è l'altezza dell'header
    if (this.overlayTarget && this.ownHeight !== this.overlayHeight) this.observeOverlay();
  }

  /**
   * Scrive --header-height solo se diversa da quella in vigore (anche dal default di tokens.css): una variabile su
   * :root ricalcola lo stile di tutta la pagina.
   */
  writeHeaderHeight(height) {
    const root = document.documentElement;
    const value = `${Math.round(height)}px`;
    const inline = root.style.getPropertyValue('--header-height');
    if (inline === value) return;
    if (!inline) {
      const rem = parseFloat(getComputedStyle(root).fontSize) || 16;
      const wide = window.matchMedia(HEADER_HEIGHT_WIDE_QUERY).matches;
      const fallback = (wide ? HEADER_HEIGHT_DEFAULT.wide : HEADER_HEIGHT_DEFAULT.narrow) * rem + 1;
      if (Math.abs(height - fallback) < 0.5) return;
    }
    root.style.setProperty('--header-height', value);
  }

  /* ------------------------------------------------------------ Pannelli */

  get openPanel() {
    return this.panels.find((panel) => panel.matches(':popover-open'));
  }

  panelFor(trigger) {
    return document.getElementById(trigger.getAttribute('popovertarget'));
  }

  triggerFor(panel) {
    return this.triggers.find((trigger) => trigger.getAttribute('popovertarget') === panel.id);
  }

  /** Pannello sotto il bordo dell'header. Tutte le misure prima delle scritture (altrimenti layout forzato). */
  positionPanel(panel) {
    const bottom = this.measureHeaderBottom();
    let left = null;
    if (panel.dataset.headerPanel === 'compact') {
      // Voce del menu o, per paese/lingua, il pulsante visibile che apre il pannello
      const trigger =
        this.triggerFor(panel) ??
        Array.from(this.querySelectorAll(`[popovertarget="${panel.id}"]:not([popovertargetaction="hide"])`)).find(
          (button) => button.getClientRects().length > 0,
        );
      if (trigger) {
        const width = Number(panel.dataset.panelWidth) || COMPACT_WIDTH;
        const maxLeft = document.documentElement.clientWidth - width - VIEWPORT_MARGIN;
        left = Math.round(Math.max(VIEWPORT_MARGIN, Math.min(trigger.getBoundingClientRect().left, maxLeft)));
      }
    }

    this.writeHeaderBottom(bottom);
    if (left !== null && left !== this.panelLeft) {
      this.panelLeft = left;
      this.style.setProperty('--panel-left', `${left}px`);
    }
  }

  measureHeaderBottom() {
    return Math.max(0, Math.round(this.getBoundingClientRect().bottom));
  }

  writeHeaderBottom(bottom) {
    if (bottom === this.headerBottom) return;
    this.headerBottom = bottom;
    this.style.setProperty('--header-bottom', `${bottom}px`);
  }

  /** Stato letto dal DOM (gli eventi toggle arrivano dopo, anche passando da un pannello all'altro). */
  syncMenuState() {
    const open = this.openPanel;
    // Prima l'evidenziazione, che misura le voci: dopo le scritture forzerebbe il layout
    if (!this.pointerInNav) this.moveHighlight(open && this.triggerFor(open));
    this.triggers.forEach((trigger) => trigger.toggleAttribute('data-open', this.panelFor(trigger) === open));
    if (open) {
      this.dataset.menuOpen = open.dataset.headerPanel === 'compact' ? 'compact' : 'mega';
      this.show(); // l'header resta visibile con un pannello aperto
    } else {
      delete this.dataset.menuOpen;
      this.openedByHover = null;
    }
    this.updateSolid();
  }

  hidePanels() {
    this.openPanel?.hidePopover();
  }

  /* -------------------------------------------- Apertura al passaggio del mouse */

  setupHover(signal) {
    if (!this.hasAttribute('data-hover-open')) return;
    const isMouse = (event) => event.pointerType === 'mouse' && this.desktopQuery.matches;

    this.triggers.forEach((trigger) => {
      trigger.addEventListener('pointerenter', (event) => isMouse(event) && this.hoverOpen(trigger), { signal });
      trigger.addEventListener('pointerleave', (event) => isMouse(event) && this.scheduleClose(), { signal });
      trigger.addEventListener('click', (event) => this.onTriggerClick(event, trigger), { signal });
    });
    this.panels.forEach((panel) => {
      panel.addEventListener('pointerenter', (event) => isMouse(event) && clearTimeout(this.closeTimer), { signal });
      panel.addEventListener('pointerleave', (event) => isMouse(event) && this.scheduleClose(), { signal });
    });
    // Le altre voci del menu chiudono il pannello aperto
    this.querySelectorAll('[data-header-nav] a').forEach((link) => {
      link.addEventListener('pointerenter', (event) => isMouse(event) && this.scheduleClose(80), { signal });
    });
  }

  hoverOpen(trigger) {
    clearTimeout(this.closeTimer);
    clearTimeout(this.openTimer);
    const panel = this.panelFor(trigger);
    if (!panel || panel.matches(':popover-open')) return;
    // Da un pannello all'altro: subito, senza ritardo
    const delay = this.openPanel ? 0 : HOVER_OPEN_DELAY;
    this.openTimer = setTimeout(() => {
      if (panel.matches(':popover-open')) return;
      this.openedByHover = panel;
      panel.showPopover({ source: trigger });
    }, delay);
  }

  scheduleClose(delay = HOVER_CLOSE_DELAY) {
    clearTimeout(this.openTimer);
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => {
      const open = this.openPanel;
      // Solo il pannello aperto dal mouse: quelli aperti con clic, tocco o tastiera restano. Mai con il focus dentro.
      if (open && open === this.openedByHover && !open.contains(document.activeElement)) open.hidePopover();
    }, delay);
  }

  /** Clic su una voce già aperta dal passaggio del mouse: resta aperta (senza, il clic la richiuderebbe). */
  onTriggerClick(event, trigger) {
    clearTimeout(this.openTimer);
    const panel = this.panelFor(trigger);
    if (panel && panel === this.openedByHover && panel.matches(':popover-open')) {
      event.preventDefault();
      this.openedByHover = null;
    }
  }

  /* ---------------------------------------------------- Evidenziazione del menu */

  setupHighlight(signal) {
    const list = this.highlight?.parentElement;
    if (!list) return;
    list.querySelectorAll(':scope > li > :is(a, button)').forEach((item) => {
      item.addEventListener('pointerenter', () => this.moveHighlight(item), { signal });
      item.addEventListener('focus', () => this.moveHighlight(item), { signal });
    });
    list.addEventListener('pointerenter', () => (this.pointerInNav = true), { signal });
    list.addEventListener('pointerleave', () => {
      this.pointerInNav = false;
      const open = this.openPanel;
      this.moveHighlight(open && this.triggerFor(open));
    }, { signal });
    list.addEventListener('focusout', (event) => {
      if (!list.contains(event.relatedTarget) && !this.openPanel) this.moveHighlight(null);
    }, { signal });
  }

  moveHighlight(target) {
    const highlight = this.highlight;
    if (!highlight) return;
    if (!target) {
      highlight.removeAttribute('data-visible');
      return;
    }
    const list = highlight.parentElement.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    // Prima comparsa: appare sulla voce, senza scorrere dalla posizione precedente
    const appearing = !highlight.hasAttribute('data-visible');
    if (appearing) highlight.style.transitionProperty = 'opacity';
    highlight.style.setProperty('--highlight-x', `${rect.left - list.left}px`);
    highlight.style.setProperty('--highlight-y', `${rect.top - list.top}px`);
    highlight.style.setProperty('--highlight-w', `${rect.width}px`);
    highlight.style.setProperty('--highlight-h', `${rect.height}px`);
    highlight.setAttribute('data-visible', '');
    if (appearing) requestAnimationFrame(() => highlight.style.removeProperty('transition-property'));
  }

  /* -------------------------------------------------------------- Ricerca */

  /** predictive-search.js si scarica all'intenzione di cercare o all'apertura del pannello. */
  setupSearch(signal) {
    const panel = document.getElementById('HeaderSearch');
    if (!panel?.querySelector('predictive-search[data-url]')) return;
    const load = () => {
      this.searchModule ??= import('./predictive-search.js');
    };
    this.querySelectorAll('[data-search-trigger]').forEach((trigger) => {
      for (const type of ['pointerenter', 'focus', 'pointerdown']) trigger.addEventListener(type, load, { signal, once: true });
    });
    panel.addEventListener('beforetoggle', load, { signal, once: true });
  }

  /* --------------------------------------------------- Paese e lingua (filtro) */

  setupLocalizationFilter(signal) {
    const input = this.querySelector('[data-localization-filter]');
    const list = this.querySelector('[data-localization-list]');
    if (!input || !list) return;
    const items = Array.from(list.querySelectorAll('li[data-name]'));
    const separator = list.querySelector('[data-localization-separator]');
    const empty = this.querySelector('[data-localization-empty]');

    input.addEventListener('input', () => {
      const query = input.value.trim().toLowerCase();
      let visible = 0;
      items.forEach((item) => {
        const match = !query || item.dataset.name.includes(query);
        item.hidden = !match;
        if (match) visible++;
      });
      if (separator) separator.hidden = Boolean(query);
      empty?.classList.toggle('hidden', visible > 0);
    }, { signal });
    // Invio nel campo: sceglie il primo paese visibile invece di inviare il form vuoto
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      items.find((item) => !item.hidden)?.querySelector('button')?.click();
    }, { signal });
  }

  /* ------------------------------------------------------ Header trasparente */

  /** La trasparenza è decisa in CSS (varianti overlay:): qui solo quando tornare pieno (data-solid). */
  setupOverlay(signal) {
    if (!this.hasAttribute('data-transparent')) return;
    this.overlayTarget = null; // a ogni connessione: l'observer della hero va ricreato
    this.findOverlayTarget();
    this.addEventListener('focusin', () => this.updateSolid(), { signal });
    this.addEventListener('focusout', () => requestAnimationFrame(() => this.updateSolid()), { signal });
    document.addEventListener('shopify:section:load', () => (this.findOverlayTarget(), this.updateSolid()), { signal });
    document.addEventListener('shopify:section:reorder', () => (this.findOverlayTarget(), this.updateSolid()), { signal });
    this.updateSolid();
  }

  findOverlayTarget() {
    const target = document.querySelector('main > .shopify-section:first-child [data-header-overlay]');
    if (target === this.overlayTarget) return;
    // Hero nuova: si parte trasparenti finché l'observer non risponde; una hero ricaricata tiene lo stato
    if (!target) this.overlayPassed = true;
    else if (!this.overlayTarget) this.overlayPassed = false;
    this.overlayTarget = target;
    this.observeOverlay();
  }

  /**
   * Hero passata = non interseca più la finestra sotto l'header (margine negativo = altezza, observer ricreato
   * quando cambia). `root: document`: nell'iframe del theme editor la radice implicita ignorerebbe rootMargin.
   */
  observeOverlay() {
    this.overlayObserver?.disconnect();
    this.overlayObserver = null;
    const target = this.overlayTarget;
    if (!target || this.ownHeight === undefined) return;
    this.overlayHeight = this.ownHeight;
    this.overlayObserver = new IntersectionObserver(
      (entries) => {
        this.overlayPassed = !entries[entries.length - 1].isIntersecting;
        this.updateSolid();
      },
      { root: document, rootMargin: `-${this.overlayHeight}px 0px 0px 0px` },
    );
    this.overlayObserver.observe(target);
  }

  updateSolid() {
    if (!this.hasAttribute('data-transparent')) return;
    const passed = this.overlayTarget?.isConnected ? this.overlayPassed : true;
    const solid = passed || Boolean(this.openPanel) || Boolean(this.drawer?.open) || this.matches(':has(:focus-visible)');
    this.toggleAttribute('data-solid', solid);
  }

  /* ------------------------------------------------------------- Menu mobile */

  onKeydown(event) {
    // Sotto i 990px pannelli e cassetto coprono la pagina: Tab gira dentro quello in primo piano
    if (event.key === 'Tab' && !this.desktopQuery.matches) {
      wrapFocus(event, this.openPanel ?? (this.drawer?.open ? this.drawer : null));
      return;
    }
    if (event.key !== 'Escape' || !this.drawer?.open || this.openPanel) return;
    this.drawer.open = false;
    this.drawer.querySelector('summary')?.focus();
  }

  onDrawerToggle() {
    const open = this.drawer.open;
    if (open) {
      // Il bordo dell'header, non la sua altezza: la barra annunci può essere in vista
      this.writeHeaderBottom(this.measureHeaderBottom());
      this.show();
    }
    else this.hidePanels(); // anche il secondo livello
    this.updateSolid();
  }

  onBreakpointChange() {
    this.hidePanels();
    if (this.desktopQuery.matches && this.drawer?.open) this.drawer.open = false;
  }

  /* ------------------------------------------------------- Header a scomparsa */

  onScroll() {
    // Letture prima di ogni scrittura. L'header trasparente lo segue observeOverlay.
    const open = this.openPanel;
    const scrollUp = this.dataset.sticky === 'scroll-up';
    const y = scrollUp ? window.scrollY : 0;
    if (open) this.positionPanel(open);

    if (!scrollUp) return;
    if (this.lastScrollY === undefined) {
      this.lastScrollY = y;
      return;
    }
    const delta = y - this.lastScrollY;
    if (Math.abs(delta) < SCROLL_THRESHOLD) return;
    this.lastScrollY = y;

    const menuOpen = this.drawer?.open || open;
    if (delta > 0 && y > (this.ownHeight ?? this.offsetHeight) && !menuOpen) this.hide();
    else if (delta < 0) this.show();
  }

  // Attributo scritto solo quando cambia: hide() arriva a ogni fotogramma di scroll
  hide() {
    if (!this.section.hasAttribute('data-header-hidden')) this.section.setAttribute('data-header-hidden', '');
  }

  show() {
    if (this.section.hasAttribute('data-header-hidden')) this.section.removeAttribute('data-header-hidden');
  }

  /* ------------------------------------------------------------- Theme editor */

  onBlockSelect(event, selected) {
    const panel = event.target.closest?.('[data-header-panel]');
    if (!panel || !this.contains(panel)) return;
    if (selected && !panel.matches(':popover-open')) panel.showPopover();
    else if (!selected && panel.matches(':popover-open')) panel.hidePopover();
  }
}

if (!customElements.get('site-header')) {
  customElements.define('site-header', SiteHeader);
}
