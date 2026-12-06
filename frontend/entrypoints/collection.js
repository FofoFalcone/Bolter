/**
 * Filtri e ordinamento di collezione e ricerca: <product-facets> (main-collection, main-search con
 * data-results-type="search"). Senza JS funzionano con form GET e link; con JS ogni modifica sostituisce le parti
 * [data-facets-part] via Section Rendering API (id stabili: focus, gruppi aperti e scroll restano).
 * URL con replaceState: i filtri non creano voci nella cronologia (scelta dell'utente).
 * shopify:search:update anche all'arrivo con una ricerca nuova, non con indietro/ricarica/cambio pagina.
 */

import { withCollectionUpdateEvent, withSearchUpdateEvent } from '@/scripts/standard-events.js';
import '@/scripts/price-range.js';
import { wrapFocus } from '@/scripts/focus-wrap.js';
import { initDeferredMedia } from '@/scripts/deferred-scripts.js';

const PRICE_DELAY = 600;
const desktop = window.matchMedia('(min-width: 990px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const SORT_KEYS = {
  manual: 'MANUAL',
  'best-selling': 'BEST_SELLING',
  'title-ascending': 'TITLE',
  'title-descending': 'TITLE',
  'price-ascending': 'PRICE',
  'price-descending': 'PRICE',
  'created-ascending': 'CREATED',
  'created-descending': 'CREATED',
};

// Le sole chiavi ammesse da shopify:search:update
const SEARCH_SORT_KEYS = {
  relevance: 'RELEVANCE',
  'price-ascending': 'PRICE',
  'price-descending': 'PRICE',
};

function isNewSearchNavigation() {
  const navigation = performance.getEntriesByType?.('navigation')[0];
  const page = Number(new URLSearchParams(window.location.search).get('page') ?? 1);
  return navigation?.type === 'navigate' && page <= 1 && !window.Shopify?.designMode;
}

/** Senza la pagina: un nuovo filtro riparte dalla prima. */
function currentParams() {
  const params = new URLSearchParams(window.location.search);
  params.delete('page');
  return params;
}

function sortedQuery(params) {
  const copy = new URLSearchParams(params);
  copy.sort();
  return copy.toString();
}

/** A un estremo il campo resta vuoto: nessun limite su quel lato. */
function syncFromPriceRange(range) {
  const fieldset = range.closest('[data-facets-price]');
  const { min, max } = range.values;
  const minField = fieldset?.querySelector('[data-price-input="min"]');
  const maxField = fieldset?.querySelector('[data-price-input="max"]');
  if (minField) minField.value = min > 0 ? String(min) : '';
  if (maxField) maxField.value = max < Number(range.dataset.max) ? String(max) : '';
}

function syncToPriceRange(field) {
  const fieldset = field.closest('[data-facets-price]');
  const range = fieldset?.querySelector('price-range');
  if (typeof range?.setValues !== 'function') return;
  const read = (name, fallback) => {
    const input = fieldset.querySelector(`[data-price-input="${name}"]`);
    const value = input?.value === '' ? NaN : Number(input?.value);
    return Number.isFinite(value) ? value : fallback;
  };
  range.setValues(read('min', 0), read('max', Number(range.dataset.max)));
}

/** Parametro filter.* → ProductFilter degli standard events (campi della Storefront API). */
function toProductFilter(name, value, input) {
  if (name === 'filter.v.availability') return { available: value === '1' };
  if (name.startsWith('filter.v.option.')) {
    return { variantOption: { name: input?.dataset.filterLabel ?? name.slice(16), value: input?.dataset.valueLabel ?? value } };
  }
  if (name === 'filter.p.vendor') return { productVendor: value };
  if (name === 'filter.p.product_type') return { productType: value };
  if (name === 'filter.p.tag') return { tag: value };
  if (name === 'filter.p.t.category') return { category: { id: value } };
  const metafield = name.match(/^filter\.([pv])\.m\.([^.]+)\.(.+)$/);
  if (metafield) {
    const [, scope, namespace, key] = metafield;
    return { [scope === 'p' ? 'productMetafield' : 'variantMetafield']: { namespace, key, value } };
  }
  const taxonomy = name.match(/^filter\.[pv]\.t\.(.+)$/);
  if (taxonomy) return { taxonomyMetafield: { key: taxonomy[1], value } };
  return null;
}

class ProductFacets extends HTMLElement {
  connectedCallback() {
    this.sectionId = this.dataset.sectionId;
    this.abort = new AbortController();
    const signal = this.abort.signal;

    this.addEventListener('change', this.onChange, { signal });
    this.addEventListener('input', this.onInput, { signal });
    this.addEventListener('submit', this.onSubmit, { signal });
    this.addEventListener('click', this.onClick, { signal });
    this.addEventListener('pointerover', this.onIntent, { signal });
    this.addEventListener('focusin', this.onIntent, { signal });
    this.addEventListener('keydown', this.onKeyDown, { signal });
    document.addEventListener('click', this.onDocumentClick, { signal });
    window.addEventListener('popstate', this.onPopState, { signal });
    // Cassetto aperto oltre i 990px diventerebbe la barra laterale
    desktop.addEventListener('change', () => this.closeDrawer(), { signal });

    // Una sola volta per caricamento
    if (this.isSearch && !ProductFacets.searchAnnounced && isNewSearchNavigation()) {
      ProductFacets.searchAnnounced = true;
      const results = this.querySelector('[data-facets-results]');
      withSearchUpdateEvent({
        // Il form della ricerca è fuori da <product-facets>
        target: this.closest('.shopify-section')?.querySelector('[data-search-form]') ?? this.form ?? this,
        payload: this.eventPayload(new URLSearchParams(window.location.search)),
        run: async () => Number(results?.dataset.productsCount ?? 0),
      }).catch(() => {});
    }
  }

  get isSearch() {
    return this.dataset.resultsType === 'search';
  }

  disconnectedCallback() {
    this.abort?.abort();
    this.request?.abort();
    clearTimeout(this.priceTimer);
  }

  get form() {
    return this.querySelector('[data-facets-form]');
  }

  get sortSelect() {
    return this.querySelector('[data-facets-sort]');
  }

  get panel() {
    return this.querySelector('[data-facets-panel]');
  }

  /** Nella ricerca si parte da data-base-params (termini e opzioni), anche con i filtri disattivati. */
  formParams() {
    const params = new URLSearchParams(this.dataset.baseParams ?? '');
    const baseNames = new Set(params.keys());
    if (this.form) {
      for (const [name, value] of new FormData(this.form)) {
        // sort_by nascosto serve solo senza JS: con JS vale la select
        if (name !== 'sort_by' && value !== '' && !baseNames.has(name)) params.append(name, value);
      }
    }
    const sort = this.sortSelect;
    if (sort && sort.value && sort.value !== sort.dataset.default) params.set('sort_by', sort.value);
    else if (!sort) {
      const current = new URLSearchParams(window.location.search).get('sort_by');
      if (current) params.set('sort_by', current);
    }
    return params;
  }

  eventPayload(params) {
    const productFilters = this.productFilters(params);
    if (this.isSearch) {
      return {
        search: {
          query: params.get('q') ?? '',
          ...(productFilters.length && { productFilters }),
          sortKey: SEARCH_SORT_KEYS[params.get('sort_by')] ?? 'RELEVANCE',
        },
      };
    }

    const sortKey = SORT_KEYS[params.get('sort_by')];
    return {
      collection: {
        id: this.dataset.collectionGid ?? null,
        handle: this.dataset.collectionHandle,
        productsCount: Number(this.dataset.collectionCount),
      },
      ...(productFilters.length && { productFilters }),
      ...(sortKey && { sortKey }),
    };
  }

  /** Il prezzo è un solo filtro con min e max. */
  productFilters(params) {
    const productFilters = [];
    const price = {};
    for (const [name, value] of params) {
      if (name === 'filter.v.price.gte') price.min = Number(value);
      else if (name === 'filter.v.price.lte') price.max = Number(value);
      else if (name.startsWith('filter.')) {
        const input = this.form?.querySelector(`input[name="${CSS.escape(name)}"][value="${CSS.escape(value)}"]`);
        const filter = toProductFilter(name, value, input);
        if (filter) productFilters.push(filter);
      }
    }
    if (Object.keys(price).length) productFilters.push({ price });
    return productFilters;
  }

  update(params) {
    const query = params.toString();
    // Es. change all'uscita da un prezzo già applicato dopo la pausa
    if (sortedQuery(params) === sortedQuery(currentParams())) return Promise.resolve();
    const url = `${window.location.pathname}${query ? `?${query}` : ''}`;
    history.replaceState({}, '', url);

    const withUpdateEvent = this.isSearch ? withSearchUpdateEvent : withCollectionUpdateEvent;
    return withUpdateEvent({
      target: this.form ?? this,
      payload: this.eventPayload(params),
      run: () => this.render(url),
    }).catch((error) => {
      // AbortError = superata da una modifica successiva, che ci pensa lei
      if (error?.name !== 'AbortError') window.location.replace(url);
    });
  }

  /** Restituisce il numero di prodotti trovati. */
  async render(url) {
    this.request?.abort();
    const request = new AbortController();
    this.request = request;

    const results = this.querySelector('[data-facets-results]');
    results?.setAttribute('aria-busy', 'true');
    try {
      const sectionUrl = new URL(url, window.location.origin);
      sectionUrl.searchParams.set('section_id', this.sectionId);
      const response = await fetch(sectionUrl, { signal: request.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const html = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (request.signal.aborted) throw new DOMException('Superata', 'AbortError');
      this.replaceParts(html);
      return Number(html.querySelector('[data-facets-results]')?.dataset.productsCount ?? 0);
    } finally {
      if (this.request === request) {
        this.request = null;
        this.querySelector('[data-facets-results]')?.removeAttribute('aria-busy');
      }
    }
  }

  replaceParts(html) {
    const focusedId = document.activeElement?.id;
    const openGroups = new Map(
      [...this.querySelectorAll('details[id]')].map((details) => [details.id, details.open]),
    );
    const scroller = this.querySelector('[data-facets-scroll]');
    const scrollTop = scroller?.scrollTop ?? 0;

    // Sostituire lo slider durante il trascinamento lo interromperebbe: si aggiorna al rilascio
    const dragging = this.querySelector('price-range[data-dragging]');
    for (const next of html.querySelectorAll('[data-facets-part]')) {
      const current = this.querySelector(`[data-facets-part="${next.dataset.facetsPart}"]`);
      if (!current || (dragging && current.contains(dragging))) continue;
      current.replaceWith(document.importNode(next, true));
    }

    // Lo stato scelto dall'utente vince su quello predefinito del server
    for (const [id, open] of openGroups) {
      const details = document.getElementById(id);
      if (details) details.open = open;
    }
    const newScroller = this.querySelector('[data-facets-scroll]');
    if (newScroller) newScroller.scrollTop = scrollTop;
    if (focusedId && this.contains(document.getElementById(focusedId))) {
      document.getElementById(focusedId).focus({ preventScroll: true });
    }

    const results = this.querySelector('[data-facets-results]');
    if (results && !reducedMotion.matches) {
      results.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
    // La Section Rendering manda le immagini differite nel <noscript>
    if (results) initDeferredMedia(results);
    if (results?.querySelector('[data-animate-scroll]')) {
      import('@/scripts/animations.js').then(({ initAnimations }) => initAnimations(results));
    }
    if (results?.querySelector('product-card :is([data-card-swatches], [data-quick-add-form])')) import('@/scripts/product-card.js');

    const status = this.parentElement?.querySelector('[data-facets-status]');
    const count = this.querySelector('[data-facets-part="count"]');
    if (status && count) status.textContent = count.textContent.trim();
    // Il link usato non esiste più: il focus va dove l'ha indirizzato onClick
    if (this.focusAfterUpdate) {
      const target = this.focusAfterUpdate === 'count' ? count : document.getElementById(this.focusAfterUpdate);
      this.focusAfterUpdate = null;
      (target ?? count)?.focus({ preventScroll: true });
    }
  }

  validatePrice(field) {
    const fieldset = field.closest('[data-facets-price]');
    const error = fieldset?.querySelector('[data-price-error]');
    let anyInvalid = false;
    for (const input of fieldset?.querySelectorAll('[data-price-input]') ?? []) {
      const invalid = !input.checkValidity();
      anyInvalid ||= invalid;
      if (invalid) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      if (error) {
        if (invalid) input.setAttribute('aria-describedby', error.id);
        else input.removeAttribute('aria-describedby');
      }
    }
    if (error) error.hidden = !anyInvalid;
    return field.checkValidity();
  }

  closeDrawer() {
    const panel = this.panel;
    if (panel?.matches(':popover-open')) panel.hidePopover();
  }

  onChange = (event) => {
    const target = event.target;
    if (target.matches('[data-facets-sort]')) {
      this.update(this.formParams());
      return;
    }
    if (!target.closest('[data-facets-form]')) return;
    if (target.matches('price-range')) {
      clearTimeout(this.priceTimer);
      syncFromPriceRange(target);
    } else if (target.type === 'number') {
      clearTimeout(this.priceTimer);
      if (!this.validatePrice(target)) return;
    }
    this.update(this.formParams());
  };

  /** Il change dei campi prezzo arriva solo uscendo: i risultati si aggiornano dopo una pausa. */
  onInput = (event) => {
    const target = event.target;
    if (!target.closest('[data-facets-form]')) return;
    if (target.matches('price-range')) {
      syncFromPriceRange(target);
      return;
    }
    if (target.type !== 'number') return;
    syncToPriceRange(target);
    clearTimeout(this.priceTimer);
    this.priceTimer = setTimeout(() => {
      if (this.validatePrice(target)) this.update(this.formParams());
    }, PRICE_DELAY);
  };

  /** "Mostra N prodotti" del cassetto: i risultati sono già aggiornati, si chiude e si torna lì. */
  onSubmit = (event) => {
    event.preventDefault();
    clearTimeout(this.priceTimer);
    if (event.target.matches('[data-facets-sort-form]')) {
      this.update(this.formParams());
      return;
    }
    this.update(this.formParams());
    if (this.panel?.matches(':popover-open')) {
      this.closeDrawer();
      this.querySelector('[data-facets-results]')?.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    }
  };

  onClick = (event) => {
    const link = event.target.closest('a[data-facets-link]');
    if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && event.button === 0) {
      event.preventDefault();
      const params = new URL(link.href, window.location.origin).searchParams;
      params.delete('page');
      // Il link sparisce con l'aggiornamento: il focus va su un elemento vicino che resta (nel cassetto, il
      // pulsante di invio, così non si esce dal pannello)
      const group = link.closest('details[data-facet-group]');
      if (group) this.focusAfterUpdate = `${group.id}-summary`;
      else if (link.closest('[data-facets-part="active"], [data-facets-results]')) this.focusAfterUpdate = 'count';
      else if (link.closest('[data-facets-part="clear"]')) this.focusAfterUpdate = this.querySelector('[data-facets-submit]')?.id;
      this.update(params);
      return;
    }

    const trigger = event.target.closest('[data-quick-view-url]');
    if (!trigger) return;
    // quick-view.js arriva a pagina caricata: prima si apre la pagina prodotto, come senza JS
    if (!this.quickView) {
      window.location.assign(trigger.dataset.quickViewUrl);
      return;
    }
    this.quickView.show({
      url: trigger.dataset.quickViewUrl,
      origin: trigger.closest('product-card')?.querySelector('[data-card-media]'),
      label: trigger.getAttribute('aria-label'),
    });
  };

  onIntent = (event) => {
    const trigger = event.target.closest?.('[data-quick-view-url]');
    if (trigger) this.quickView?.prefetch(trigger.dataset.quickViewUrl);
  };

  onKeyDown = (event) => {
    // Cassetto aperto: Tab resta nel pannello invece di finire sotto il velo
    if (event.key === 'Tab' && this.panel?.matches(':popover-open')) {
      wrapFocus(event, this.panel);
      return;
    }
    if (event.key !== 'Escape' || !this.isToolbar) return;
    const details = event.target.closest('details[data-facet-group][open]');
    if (!details) return;
    details.open = false;
    details.querySelector('summary')?.focus();
  };

  onDocumentClick = (event) => {
    if (!this.isToolbar) return;
    for (const details of this.querySelectorAll('details[data-facet-group][open]')) {
      if (!details.contains(event.target)) details.open = false;
    }
  };

  onPopState = () => {
    // Un'ancora crea voci nella cronologia: risultati come nell'URL, senza evento
    this.render(window.location.href).catch((error) => {
      if (error?.name !== 'AbortError') window.location.reload();
    });
  };

  get isToolbar() {
    return this.dataset.layout === 'toolbar' && desktop.matches;
  }

  /** Null finché quick-view.js (caricato a parte) non lo definisce. */
  get quickView() {
    const element = this.dataset.quickView && document.getElementById(this.dataset.quickView);
    return element && typeof element.show === 'function' ? element : null;
  }
}

if (!customElements.get('product-facets')) {
  customElements.define('product-facets', ProductFacets);
}
