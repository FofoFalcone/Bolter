const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./animations.XaErM0OS.js","./animate-style.fRmUAMjm.js","./resolve-elements.BqurfTi0.js","./linear.Dj-FxXQr.js","./stagger.Cs6MVgXF.js","./product-card.BmIM4bs9.js","./standard-events.BCyKApR1.js","./preload-helper.DDTdSCVL.js"])))=>i.map(i=>d[i]);
import { i as withCollectionUpdateEvent, o as withSearchUpdateEvent } from "./standard-events.BCyKApR1.js";
import { i as wrapFocus, t as initDeferredMedia } from "./deferred-scripts.BNJD0Yc7.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/scripts/price-range.js
/**
* Slider del prezzo a due maniglie — custom element <price-range> (snippets/facets-panel.liquid).
*
* Componente del tema, senza librerie, secondo il pattern WAI-ARIA "Multi-Thumb Slider"
* (https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/):
* - due maniglie role="slider" con aria-valuenow / aria-valuetext (importo nella valuta del negozio); i limiti
*   di ciascuna seguono l'altra (aria-valuemax del minimo = valore del massimo e viceversa), così non si incrociano;
* - tastiera: frecce ±1, Pagina su/giù ±10% dell'intervallo, Home/Fine agli estremi consentiti;
* - puntatore (mouse, tocco, penna): si trascina una maniglia oppure si tocca la barra, che sposta la maniglia
*   più vicina e la lascia trascinare; pointer capture, nessuno scroll della pagina mentre si trascina;
* - posizioni nelle variabili CSS --range-min / --range-max (in %), calcolate anche dal Liquid: nessun salto
*   all'avvio. Lo stile è tutto nelle utility Tailwind del markup;
* - importo in un'etichetta sopra la maniglia (hover, focus da tastiera, trascinamento anche col tocco), aria-hidden:
*   ai lettori di schermo lo dice già aria-valuetext.
*
* Eventi (bubbling) per chi lo usa (frontend/entrypoints/collection.js):
* - input: a ogni spostamento (trascinamento, tasto);
* - change: a fine spostamento (rilascio della maniglia, tasto), quando conviene aggiornare i risultati.
* Valori: element.values → { min, max } in unità intere; element.setValues(min, max) senza eventi (sincronizzazione
* dai campi Da/A). L'attributo data-dragging resta durante il trascinamento.
*/
var formatters = /* @__PURE__ */ new Map();
/** Importo intero nella valuta `currency` (es. "40 €"), per aria-valuetext. */
function formatPrice(value, currency) {
	if (!formatters.has(currency)) {
		let formatter = null;
		try {
			formatter = new Intl.NumberFormat(document.documentElement.lang || void 0, {
				style: "currency",
				currency,
				maximumFractionDigits: 0
			});
		} catch {}
		formatters.set(currency, formatter);
	}
	return formatters.get(currency)?.format(value) ?? String(value);
}
var clamp = (value, min, max) => Math.min(max, Math.max(min, value));
var PriceRange = class extends HTMLElement {
	connectedCallback() {
		this.track = this.querySelector("[data-price-range-track]");
		this.thumbs = {
			min: this.querySelector("[data-thumb=\"min\"]"),
			max: this.querySelector("[data-thumb=\"max\"]")
		};
		if (!this.track || !this.thumbs.min || !this.thumbs.max) return;
		this.limit = Number(this.dataset.max) || 0;
		this.current = {
			min: Number(this.thumbs.min.getAttribute("aria-valuenow")) || 0,
			max: Number(this.thumbs.max.getAttribute("aria-valuenow")) || this.limit
		};
		this.abort = new AbortController();
		const signal = this.abort.signal;
		this.addEventListener("pointerdown", this.onPointerDown, { signal });
		this.addEventListener("pointermove", this.onPointerMove, { signal });
		this.addEventListener("pointerup", this.onPointerEnd, { signal });
		this.addEventListener("pointercancel", this.onPointerEnd, { signal });
		this.addEventListener("keydown", this.onKeyDown, { signal });
		this.render();
	}
	disconnectedCallback() {
		this.abort?.abort();
	}
	get values() {
		return { ...this.current };
	}
	/** Imposta i valori senza emettere eventi (es. importi digitati nei campi Da/A). */
	setValues(min, max) {
		this.current.max = clamp(Math.ceil(max), 0, this.limit);
		this.current.min = clamp(Math.floor(min), 0, this.current.max);
		this.render();
	}
	/** Sposta la maniglia `name` a `value`, entro i limiti dati dall'altra maniglia. */
	move(name, value) {
		const next = name === "min" ? clamp(Math.round(value), 0, this.current.max) : clamp(Math.round(value), this.current.min, this.limit);
		if (next === this.current[name]) return false;
		this.current[name] = next;
		this.render();
		this.dispatchEvent(new Event("input", { bubbles: true }));
		return true;
	}
	render() {
		const { min, max } = this.current;
		const percent = (value) => this.limit ? value / this.limit * 100 : 0;
		this.style.setProperty("--range-min", `${percent(min)}%`);
		this.style.setProperty("--range-max", `${percent(max)}%`);
		const currency = this.dataset.currency;
		const { min: minThumb, max: maxThumb } = this.thumbs;
		minThumb.setAttribute("aria-valuenow", min);
		minThumb.setAttribute("aria-valuemax", max);
		minThumb.setAttribute("aria-valuetext", formatPrice(min, currency));
		maxThumb.setAttribute("aria-valuenow", max);
		maxThumb.setAttribute("aria-valuemin", min);
		maxThumb.setAttribute("aria-valuetext", formatPrice(max, currency));
		minThumb.querySelector("[data-thumb-value]").textContent = minThumb.getAttribute("aria-valuetext");
		maxThumb.querySelector("[data-thumb-value]").textContent = maxThumb.getAttribute("aria-valuetext");
	}
	/** Valore corrispondente alla coordinata orizzontale `clientX` sulla barra. */
	valueAt(clientX) {
		const rect = this.track.getBoundingClientRect();
		return (rect.width ? clamp((clientX - rect.left) / rect.width, 0, 1) : 0) * this.limit;
	}
	/** Maniglia più vicina a `value`; a parità (maniglie sovrapposte) quella nella direzione del movimento. */
	nearest(value) {
		const { min, max } = this.current;
		if (min === max) return value > max ? "max" : "min";
		return Math.abs(value - min) <= Math.abs(value - max) ? "min" : "max";
	}
	/** La maniglia usata per ultima resta sopra: se si sovrappongono si può sempre riprenderla. */
	bringToFront(name) {
		this.thumbs.min.toggleAttribute("data-front", name === "min");
		this.thumbs.max.toggleAttribute("data-front", name === "max");
	}
	onPointerDown = (event) => {
		if (event.button !== 0 || !this.limit) return;
		const value = this.valueAt(event.clientX);
		const thumb = event.target.closest("[data-thumb]");
		const name = thumb?.dataset.thumb ?? this.nearest(value);
		event.preventDefault();
		this.drag = {
			name,
			pointerId: event.pointerId,
			moved: false
		};
		this.setPointerCapture(event.pointerId);
		this.toggleAttribute("data-dragging", true);
		this.bringToFront(name);
		this.thumbs[name].focus({
			preventScroll: true,
			focusVisible: false
		});
		if (!thumb) this.drag.moved = this.move(name, value);
	};
	onPointerMove = (event) => {
		if (!this.drag || event.pointerId !== this.drag.pointerId) return;
		if (this.move(this.drag.name, this.valueAt(event.clientX))) this.drag.moved = true;
	};
	onPointerEnd = (event) => {
		if (!this.drag || event.pointerId !== this.drag.pointerId) return;
		const { moved } = this.drag;
		this.drag = null;
		this.removeAttribute("data-dragging");
		if (moved) this.dispatchEvent(new Event("change", { bubbles: true }));
	};
	onKeyDown = (event) => {
		const thumb = event.target.closest("[data-thumb]");
		if (!thumb) return;
		const name = thumb.dataset.thumb;
		const value = this.current[name];
		const page = Math.max(1, Math.round(this.limit / 10));
		const targets = {
			ArrowLeft: value - 1,
			ArrowDown: value - 1,
			ArrowRight: value + 1,
			ArrowUp: value + 1,
			PageDown: value - page,
			PageUp: value + page,
			Home: name === "min" ? 0 : this.current.min,
			End: name === "min" ? this.current.max : this.limit
		};
		if (!(event.key in targets)) return;
		event.preventDefault();
		this.bringToFront(name);
		if (this.move(name, targets[event.key])) this.dispatchEvent(new Event("change", { bubbles: true }));
	};
};
if (!customElements.get("price-range")) customElements.define("price-range", PriceRange);
// frontend/entrypoints/collection.js
/**
* Filtri e ordinamento di collezione e ricerca — custom element <product-facets> (sections/main-collection.liquid,
* sections/main-search.liquid con data-results-type="search").
*
* Standard events: shopify:collection:update nella collezione; nella ricerca shopify:search:update, sia a ogni
* modifica di filtri e ordinamento sia all'arrivo sulla pagina con una ricerca appena inviata (form della pagina
* o dell'header: la ricerca si invia con una navigazione normale). Non all'arrivo da "indietro", ricaricamento,
* cambio di pagina dei risultati o theme editor: non sono nuove ricerche.
*
* Miglioramento progressivo di filtri e ordinamento, che senza JS funzionano con form GET e link:
* - ogni modifica (casella, prezzo, ordinamento, chip dei filtri attivi, "Cancella tutto") richiede la section
*   con la Section Rendering API (stesso URL + section_id) e sostituisce le parti [data-facets-part];
*   id stabili → focus, gruppi aperti e scroll del cassetto restano dove erano;
* - URL aggiornato con history.replaceState (link condivisibile): i filtri non aggiungono voci alla cronologia,
*   "indietro" porta alla pagina precedente invece di annullarli uno a uno (scelta dell'utente del 2026-11-06,
*   Horizon usa pushState);
* - standard event shopify:collection:update dal form dei filtri, con promise risolta col numero di prodotti;
* - richieste superate da una modifica successiva interrotte (AbortController); se una richiesta fallisce si
*   apre l'URL in modo classico;
* - prezzo: aggiornamento dopo una pausa nella digitazione; slider a due maniglie <price-range>
*   (frontend/scripts/price-range.js) sincronizzato con i campi Da/A, aggiornamento al rilascio della maniglia;
* - da 990px, barra orizzontale: una tendina aperta alla volta (details[name]), chiusa da clic fuori ed Esc;
* - anteprima rapida: clic sulla card → <quick-view> della section (frontend/entrypoints/quick-view.js).
*
* Caricato dalla section con {% render 'vite-tag', entry: 'collection.js' %}.
*/
var PRICE_DELAY = 600;
var desktop = window.matchMedia("(min-width: 990px)");
var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
var SORT_KEYS = {
	manual: "MANUAL",
	"best-selling": "BEST_SELLING",
	"title-ascending": "TITLE",
	"title-descending": "TITLE",
	"price-ascending": "PRICE",
	"price-descending": "PRICE",
	"created-ascending": "CREATED",
	"created-descending": "CREATED"
};
var SEARCH_SORT_KEYS = {
	relevance: "RELEVANCE",
	"price-ascending": "PRICE",
	"price-descending": "PRICE"
};
/** Pagina aperta con una ricerca nuova: navigazione normale (non indietro/ricarica) sulla prima pagina dei risultati. */
function isNewSearchNavigation() {
	const navigation = performance.getEntriesByType?.("navigation")[0];
	const page = Number(new URLSearchParams(window.location.search).get("page") ?? 1);
	return navigation?.type === "navigate" && page <= 1 && !window.Shopify?.designMode;
}
/** Parametri dell'URL attuale, senza la pagina (un nuovo filtro riparte dalla prima). */
function currentParams() {
	const params = new URLSearchParams(window.location.search);
	params.delete("page");
	return params;
}
/** Confronto tra insiemi di parametri indipendente dall'ordine. */
function sortedQuery(params) {
	const copy = new URLSearchParams(params);
	copy.sort();
	return copy.toString();
}
/** Slider spostato → campi Da/A. A un estremo il campo resta vuoto: nessun limite su quel lato. */
function syncFromPriceRange(range) {
	const fieldset = range.closest("[data-facets-price]");
	const { min, max } = range.values;
	const minField = fieldset?.querySelector("[data-price-input=\"min\"]");
	const maxField = fieldset?.querySelector("[data-price-input=\"max\"]");
	if (minField) minField.value = min > 0 ? String(min) : "";
	if (maxField) maxField.value = max < Number(range.dataset.max) ? String(max) : "";
}
/** Campi Da/A digitati → slider (campo vuoto = estremo). */
function syncToPriceRange(field) {
	const fieldset = field.closest("[data-facets-price]");
	const range = fieldset?.querySelector("price-range");
	if (typeof range?.setValues !== "function") return;
	const read = (name, fallback) => {
		const input = fieldset.querySelector(`[data-price-input="${name}"]`);
		const value = input?.value === "" ? NaN : Number(input?.value);
		return Number.isFinite(value) ? value : fallback;
	};
	range.setValues(read("min", 0), read("max", Number(range.dataset.max)));
}
/** Parametro dell'URL dei filtri → ProductFilter degli standard events (stessi campi della Storefront API). */
function toProductFilter(name, value, input) {
	if (name === "filter.v.availability") return { available: value === "1" };
	if (name.startsWith("filter.v.option.")) return { variantOption: {
		name: input?.dataset.filterLabel ?? name.slice(16),
		value: input?.dataset.valueLabel ?? value
	} };
	if (name === "filter.p.vendor") return { productVendor: value };
	if (name === "filter.p.product_type") return { productType: value };
	if (name === "filter.p.tag") return { tag: value };
	if (name === "filter.p.t.category") return { category: { id: value } };
	const metafield = name.match(/^filter\.([pv])\.m\.([^.]+)\.(.+)$/);
	if (metafield) {
		const [, scope, namespace, key] = metafield;
		return { [scope === "p" ? "productMetafield" : "variantMetafield"]: {
			namespace,
			key,
			value
		} };
	}
	const taxonomy = name.match(/^filter\.[pv]\.t\.(.+)$/);
	if (taxonomy) return { taxonomyMetafield: {
		key: taxonomy[1],
		value
	} };
	return null;
}
var ProductFacets = class ProductFacets extends HTMLElement {
	connectedCallback() {
		this.sectionId = this.dataset.sectionId;
		this.abort = new AbortController();
		const signal = this.abort.signal;
		this.addEventListener("change", this.onChange, { signal });
		this.addEventListener("input", this.onInput, { signal });
		this.addEventListener("submit", this.onSubmit, { signal });
		this.addEventListener("click", this.onClick, { signal });
		this.addEventListener("pointerover", this.onIntent, { signal });
		this.addEventListener("focusin", this.onIntent, { signal });
		this.addEventListener("keydown", this.onKeyDown, { signal });
		document.addEventListener("click", this.onDocumentClick, { signal });
		window.addEventListener("popstate", this.onPopState, { signal });
		desktop.addEventListener("change", () => this.closeDrawer(), { signal });
		if (this.isSearch && !ProductFacets.searchAnnounced && isNewSearchNavigation()) {
			ProductFacets.searchAnnounced = true;
			const results = this.querySelector("[data-facets-results]");
			withSearchUpdateEvent({
				target: this.closest(".shopify-section")?.querySelector("[data-search-form]") ?? this.form ?? this,
				payload: this.eventPayload(new URLSearchParams(window.location.search)),
				run: async () => Number(results?.dataset.productsCount ?? 0)
			}).catch(() => {});
		}
	}
	get isSearch() {
		return this.dataset.resultsType === "search";
	}
	disconnectedCallback() {
		this.abort?.abort();
		this.request?.abort();
		clearTimeout(this.priceTimer);
	}
	get form() {
		return this.querySelector("[data-facets-form]");
	}
	get sortSelect() {
		return this.querySelector("[data-facets-sort]");
	}
	get panel() {
		return this.querySelector("[data-facets-panel]");
	}
	/**
	* Parametri attuali di filtri e ordinamento (pagina esclusa: un nuovo filtro riparte dalla prima). Nella ricerca
	* partono dai parametri di base (data-base-params: termini e opzioni), anche quando i filtri sono disattivati.
	*/
	formParams() {
		const params = new URLSearchParams(this.dataset.baseParams ?? "");
		const baseNames = new Set(params.keys());
		if (this.form) {
			for (const [name, value] of new FormData(this.form)) if (name !== "sort_by" && value !== "" && !baseNames.has(name)) params.append(name, value);
		}
		const sort = this.sortSelect;
		if (sort && sort.value && sort.value !== sort.dataset.default) params.set("sort_by", sort.value);
		else if (!sort) {
			const current = new URLSearchParams(window.location.search).get("sort_by");
			if (current) params.set("sort_by", current);
		}
		return params;
	}
	/** Payload di shopify:collection:update o shopify:search:update per i parametri `params`. */
	eventPayload(params) {
		const productFilters = this.productFilters(params);
		if (this.isSearch) return { search: {
			query: params.get("q") ?? "",
			...productFilters.length && { productFilters },
			sortKey: SEARCH_SORT_KEYS[params.get("sort_by")] ?? "RELEVANCE"
		} };
		const sortKey = SORT_KEYS[params.get("sort_by")];
		return {
			collection: {
				id: this.dataset.collectionGid ?? null,
				handle: this.dataset.collectionHandle,
				productsCount: Number(this.dataset.collectionCount)
			},
			...productFilters.length && { productFilters },
			...sortKey && { sortKey }
		};
	}
	/** Parametri filter.* → ProductFilter[] degli standard events (prezzo riunito in un solo filtro). */
	productFilters(params) {
		const productFilters = [];
		const price = {};
		for (const [name, value] of params) if (name === "filter.v.price.gte") price.min = Number(value);
		else if (name === "filter.v.price.lte") price.max = Number(value);
		else if (name.startsWith("filter.")) {
			const input = this.form?.querySelector(`input[name="${CSS.escape(name)}"][value="${CSS.escape(value)}"]`);
			const filter = toProductFilter(name, value, input);
			if (filter) productFilters.push(filter);
		}
		if (Object.keys(price).length) productFilters.push({ price });
		return productFilters;
	}
	/** Applica i parametri: evento standard, richiesta della section, sostituzione delle parti, URL. */
	update(params) {
		const query = params.toString();
		if (sortedQuery(params) === sortedQuery(currentParams())) return Promise.resolve();
		const url = `${window.location.pathname}${query ? `?${query}` : ""}`;
		history.replaceState({}, "", url);
		return (this.isSearch ? withSearchUpdateEvent : withCollectionUpdateEvent)({
			target: this.form ?? this,
			payload: this.eventPayload(params),
			run: () => this.render(url)
		}).catch((error) => {
			if (error?.name !== "AbortError") window.location.replace(url);
		});
	}
	/** Richiede la section per `url` e la applica. Restituisce il numero di prodotti trovati. */
	async render(url) {
		this.request?.abort();
		const request = new AbortController();
		this.request = request;
		this.querySelector("[data-facets-results]")?.setAttribute("aria-busy", "true");
		try {
			const sectionUrl = new URL(url, window.location.origin);
			sectionUrl.searchParams.set("section_id", this.sectionId);
			const response = await fetch(sectionUrl, { signal: request.signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const html = new DOMParser().parseFromString(await response.text(), "text/html");
			if (request.signal.aborted) throw new DOMException("Superata", "AbortError");
			this.replaceParts(html);
			return Number(html.querySelector("[data-facets-results]")?.dataset.productsCount ?? 0);
		} finally {
			if (this.request === request) {
				this.request = null;
				this.querySelector("[data-facets-results]")?.removeAttribute("aria-busy");
			}
		}
	}
	/** Sostituisce le parti [data-facets-part] mantenendo focus, gruppi aperti e scroll del cassetto. */
	replaceParts(html) {
		const focusedId = document.activeElement?.id;
		const openGroups = new Map([...this.querySelectorAll("details[id]")].map((details) => [details.id, details.open]));
		const scrollTop = this.querySelector("[data-facets-scroll]")?.scrollTop ?? 0;
		const dragging = this.querySelector("price-range[data-dragging]");
		for (const next of html.querySelectorAll("[data-facets-part]")) {
			const current = this.querySelector(`[data-facets-part="${next.dataset.facetsPart}"]`);
			if (!current || dragging && current.contains(dragging)) continue;
			current.replaceWith(document.importNode(next, true));
		}
		for (const [id, open] of openGroups) {
			const details = document.getElementById(id);
			if (details) details.open = open;
		}
		const newScroller = this.querySelector("[data-facets-scroll]");
		if (newScroller) newScroller.scrollTop = scrollTop;
		if (focusedId && this.contains(document.getElementById(focusedId))) document.getElementById(focusedId).focus({ preventScroll: true });
		const results = this.querySelector("[data-facets-results]");
		if (results && !reducedMotion.matches) results.animate([{ opacity: 0 }, { opacity: 1 }], {
			duration: 250,
			easing: "cubic-bezier(0.22, 1, 0.36, 1)"
		});
		if (results) initDeferredMedia(results);
		if (results?.querySelector("[data-animate-scroll]")) __vitePreload(async () => {
			const { initAnimations } = await import("./animations.XaErM0OS.js");
			return { initAnimations };
		}, __vite__mapDeps([0,1,2,3,4]), import.meta.url).then(({ initAnimations }) => initAnimations(results));
		if (results?.querySelector("product-card [data-card-swatches]")) __vitePreload(() => import("./product-card.BmIM4bs9.js"), __vite__mapDeps([5,6,7]), import.meta.url);
		const status = this.parentElement?.querySelector("[data-facets-status]");
		const count = this.querySelector("[data-facets-part=\"count\"]");
		if (status && count) status.textContent = count.textContent.trim();
		if (this.focusAfterUpdate) {
			const target = this.focusAfterUpdate === "count" ? count : document.getElementById(this.focusAfterUpdate);
			this.focusAfterUpdate = null;
			(target ?? count)?.focus({ preventScroll: true });
		}
	}
	/**
	* Campo prezzo: se l'importo non è valido mostra il messaggio del gruppo, collegato con aria-describedby, e
	* imposta aria-invalid. Restituisce true se il campo è valido.
	*/
	validatePrice(field) {
		const fieldset = field.closest("[data-facets-price]");
		const error = fieldset?.querySelector("[data-price-error]");
		let anyInvalid = false;
		for (const input of fieldset?.querySelectorAll("[data-price-input]") ?? []) {
			const invalid = !input.checkValidity();
			anyInvalid ||= invalid;
			if (invalid) input.setAttribute("aria-invalid", "true");
			else input.removeAttribute("aria-invalid");
			if (error) {
				if (invalid) input.setAttribute("aria-describedby", error.id);
				else input.removeAttribute("aria-describedby");
			}
		}
		if (error) error.hidden = !anyInvalid;
		return field.checkValidity();
	}
	closeDrawer() {
		const panel = this.panel;
		if (panel?.matches(":popover-open")) panel.hidePopover();
	}
	onChange = (event) => {
		const target = event.target;
		if (target.matches("[data-facets-sort]")) {
			this.update(this.formParams());
			return;
		}
		if (!target.closest("[data-facets-form]")) return;
		if (target.matches("price-range")) {
			clearTimeout(this.priceTimer);
			syncFromPriceRange(target);
		} else if (target.type === "number") {
			clearTimeout(this.priceTimer);
			if (!this.validatePrice(target)) return;
		}
		this.update(this.formParams());
	};
	/**
	* Prezzo: lo slider segue i campi e viceversa mentre si trascina o si digita; i risultati si aggiornano al
	* rilascio della maniglia (change) o dopo una pausa nella digitazione (change dei campi arriva solo uscendo).
	*/
	onInput = (event) => {
		const target = event.target;
		if (!target.closest("[data-facets-form]")) return;
		if (target.matches("price-range")) {
			syncFromPriceRange(target);
			return;
		}
		if (target.type !== "number") return;
		syncToPriceRange(target);
		clearTimeout(this.priceTimer);
		this.priceTimer = setTimeout(() => {
			if (this.validatePrice(target)) this.update(this.formParams());
		}, PRICE_DELAY);
	};
	/** "Mostra N prodotti" del cassetto (e "Applica" senza JS): i risultati sono già aggiornati, si chiude. */
	onSubmit = (event) => {
		event.preventDefault();
		clearTimeout(this.priceTimer);
		if (event.target.matches("[data-facets-sort-form]")) {
			this.update(this.formParams());
			return;
		}
		this.update(this.formParams());
		if (this.panel?.matches(":popover-open")) {
			this.closeDrawer();
			this.querySelector("[data-facets-results]")?.scrollIntoView({
				behavior: reducedMotion.matches ? "auto" : "smooth",
				block: "start"
			});
		}
	};
	onClick = (event) => {
		const link = event.target.closest("a[data-facets-link]");
		if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && event.button === 0) {
			event.preventDefault();
			const params = new URL(link.href, window.location.origin).searchParams;
			params.delete("page");
			const group = link.closest("details[data-facet-group]");
			if (group) this.focusAfterUpdate = `${group.id}-summary`;
			else if (link.closest("[data-facets-part=\"active\"], [data-facets-results]")) this.focusAfterUpdate = "count";
			else if (link.closest("[data-facets-part=\"clear\"]")) this.focusAfterUpdate = this.querySelector("[data-facets-submit]")?.id;
			this.update(params);
			return;
		}
		const trigger = event.target.closest("[data-quick-view-url]");
		if (!trigger) return;
		if (!this.quickView) {
			window.location.assign(trigger.dataset.quickViewUrl);
			return;
		}
		this.quickView.show({
			url: trigger.dataset.quickViewUrl,
			origin: trigger.closest("product-card")?.querySelector("[data-card-media]"),
			label: trigger.getAttribute("aria-label")
		});
	};
	/** Puntatore o focus su una card: il contenuto dell'anteprima rapida parte in anticipo. */
	onIntent = (event) => {
		const trigger = event.target.closest?.("[data-quick-view-url]");
		if (trigger) this.quickView?.prefetch(trigger.dataset.quickViewUrl);
	};
	/** Barra orizzontale (da 990px): Esc chiude la tendina aperta e riporta il focus sul suo titolo. */
	onKeyDown = (event) => {
		if (event.key === "Tab" && this.panel?.matches(":popover-open")) {
			wrapFocus(event, this.panel);
			return;
		}
		if (event.key !== "Escape" || !this.isToolbar) return;
		const details = event.target.closest("details[data-facet-group][open]");
		if (!details) return;
		details.open = false;
		details.querySelector("summary")?.focus();
	};
	/** Barra orizzontale (da 990px): il clic fuori chiude la tendina aperta. */
	onDocumentClick = (event) => {
		if (!this.isToolbar) return;
		for (const details of this.querySelectorAll("details[data-facet-group][open]")) if (!details.contains(event.target)) details.open = false;
	};
	onPopState = () => {
		this.render(window.location.href).catch((error) => {
			if (error?.name !== "AbortError") window.location.reload();
		});
	};
	get isToolbar() {
		return this.dataset.layout === "toolbar" && desktop.matches;
	}
	/** <quick-view> della section, quando definito (quick-view.js si carica a parte). */
	get quickView() {
		const element = this.dataset.quickView && document.getElementById(this.dataset.quickView);
		return element && typeof element.show === "function" ? element : null;
	}
};
if (!customElements.get("product-facets")) customElements.define("product-facets", ProductFacets);


//# sourceMappingURL=data:application/json;base64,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QU0sV0FBVyxLQUFLLGlCQUFpQixpQ0FBaUMsR0FDM0UsSUFBSSxDQUFDLFFBQVEsU0FBUyxNQUFNLE1BQU0sR0FBRyxRQUFRLE9BQU87Q0FFeEQ7Q0FFQSxtQkFBbUI7RUFFakIsS0FBSyxPQUFPLE9BQU8sU0FBUyxJQUFJLENBQUMsQ0FBQyxPQUFPLFVBQVU7R0FDakQsSUFBSSxPQUFPLFNBQVMsY0FBYyxPQUFPLFNBQVMsT0FBTztFQUMzRCxDQUFDO0NBQ0g7Q0FFQSxJQUFJLFlBQVk7RUFDZCxPQUFPLEtBQUssUUFBUSxXQUFXLGFBQWEsUUFBUTtDQUN0RDs7Q0FHQSxJQUFJLFlBQVk7RUFDZCxNQUFNLFVBQVUsS0FBSyxRQUFRLGFBQWEsU0FBUyxlQUFlLEtBQUssUUFBUSxTQUFTO0VBQ3hGLE9BQU8sV0FBVyxPQUFPLFFBQVEsU0FBUyxhQUFhLFVBQVU7Q0FDbkU7QUFDRjtBQUVBLElBQUksQ0FBQyxlQUFlLElBQUksZ0JBQWdCLEdBQ3RDLGVBQWUsT0FBTyxrQkFBa0IsYUFBYSIsIm5hbWVzIjpbXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvc2NyaXB0cy9wcmljZS1yYW5nZS5qcyIsIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL2NvbGxlY3Rpb24uanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXHJcbiAqIFNsaWRlciBkZWwgcHJlenpvIGEgZHVlIG1hbmlnbGllIOKAlCBjdXN0b20gZWxlbWVudCA8cHJpY2UtcmFuZ2U+IChzbmlwcGV0cy9mYWNldHMtcGFuZWwubGlxdWlkKS5cclxuICpcclxuICogQ29tcG9uZW50ZSBkZWwgdGVtYSwgc2VuemEgbGlicmVyaWUsIHNlY29uZG8gaWwgcGF0dGVybiBXQUktQVJJQSBcIk11bHRpLVRodW1iIFNsaWRlclwiXHJcbiAqIChodHRwczovL3d3dy53My5vcmcvV0FJL0FSSUEvYXBnL3BhdHRlcm5zL3NsaWRlci1tdWx0aXRodW1iLyk6XHJcbiAqIC0gZHVlIG1hbmlnbGllIHJvbGU9XCJzbGlkZXJcIiBjb24gYXJpYS12YWx1ZW5vdyAvIGFyaWEtdmFsdWV0ZXh0IChpbXBvcnRvIG5lbGxhIHZhbHV0YSBkZWwgbmVnb3ppbyk7IGkgbGltaXRpXHJcbiAqICAgZGkgY2lhc2N1bmEgc2VndW9ubyBsJ2FsdHJhIChhcmlhLXZhbHVlbWF4IGRlbCBtaW5pbW8gPSB2YWxvcmUgZGVsIG1hc3NpbW8gZSB2aWNldmVyc2EpLCBjb3PDrCBub24gc2kgaW5jcm9jaWFubztcclxuICogLSB0YXN0aWVyYTogZnJlY2NlIMKxMSwgUGFnaW5hIHN1L2dpw7kgwrExMCUgZGVsbCdpbnRlcnZhbGxvLCBIb21lL0ZpbmUgYWdsaSBlc3RyZW1pIGNvbnNlbnRpdGk7XHJcbiAqIC0gcHVudGF0b3JlIChtb3VzZSwgdG9jY28sIHBlbm5hKTogc2kgdHJhc2NpbmEgdW5hIG1hbmlnbGlhIG9wcHVyZSBzaSB0b2NjYSBsYSBiYXJyYSwgY2hlIHNwb3N0YSBsYSBtYW5pZ2xpYVxyXG4gKiAgIHBpw7kgdmljaW5hIGUgbGEgbGFzY2lhIHRyYXNjaW5hcmU7IHBvaW50ZXIgY2FwdHVyZSwgbmVzc3VubyBzY3JvbGwgZGVsbGEgcGFnaW5hIG1lbnRyZSBzaSB0cmFzY2luYTtcclxuICogLSBwb3NpemlvbmkgbmVsbGUgdmFyaWFiaWxpIENTUyAtLXJhbmdlLW1pbiAvIC0tcmFuZ2UtbWF4IChpbiAlKSwgY2FsY29sYXRlIGFuY2hlIGRhbCBMaXF1aWQ6IG5lc3N1biBzYWx0b1xyXG4gKiAgIGFsbCdhdnZpby4gTG8gc3RpbGUgw6ggdHV0dG8gbmVsbGUgdXRpbGl0eSBUYWlsd2luZCBkZWwgbWFya3VwO1xyXG4gKiAtIGltcG9ydG8gaW4gdW4nZXRpY2hldHRhIHNvcHJhIGxhIG1hbmlnbGlhIChob3ZlciwgZm9jdXMgZGEgdGFzdGllcmEsIHRyYXNjaW5hbWVudG8gYW5jaGUgY29sIHRvY2NvKSwgYXJpYS1oaWRkZW46XHJcbiAqICAgYWkgbGV0dG9yaSBkaSBzY2hlcm1vIGxvIGRpY2UgZ2nDoCBhcmlhLXZhbHVldGV4dC5cclxuICpcclxuICogRXZlbnRpIChidWJibGluZykgcGVyIGNoaSBsbyB1c2EgKGZyb250ZW5kL2VudHJ5cG9pbnRzL2NvbGxlY3Rpb24uanMpOlxyXG4gKiAtIGlucHV0OiBhIG9nbmkgc3Bvc3RhbWVudG8gKHRyYXNjaW5hbWVudG8sIHRhc3RvKTtcclxuICogLSBjaGFuZ2U6IGEgZmluZSBzcG9zdGFtZW50byAocmlsYXNjaW8gZGVsbGEgbWFuaWdsaWEsIHRhc3RvKSwgcXVhbmRvIGNvbnZpZW5lIGFnZ2lvcm5hcmUgaSByaXN1bHRhdGkuXHJcbiAqIFZhbG9yaTogZWxlbWVudC52YWx1ZXMg4oaSIHsgbWluLCBtYXggfSBpbiB1bml0w6AgaW50ZXJlOyBlbGVtZW50LnNldFZhbHVlcyhtaW4sIG1heCkgc2VuemEgZXZlbnRpIChzaW5jcm9uaXp6YXppb25lXHJcbiAqIGRhaSBjYW1waSBEYS9BKS4gTCdhdHRyaWJ1dG8gZGF0YS1kcmFnZ2luZyByZXN0YSBkdXJhbnRlIGlsIHRyYXNjaW5hbWVudG8uXHJcbiAqL1xyXG5cclxuY29uc3QgZm9ybWF0dGVycyA9IG5ldyBNYXAoKTtcclxuXHJcbi8qKiBJbXBvcnRvIGludGVybyBuZWxsYSB2YWx1dGEgYGN1cnJlbmN5YCAoZXMuIFwiNDAg4oKsXCIpLCBwZXIgYXJpYS12YWx1ZXRleHQuICovXHJcbmZ1bmN0aW9uIGZvcm1hdFByaWNlKHZhbHVlLCBjdXJyZW5jeSkge1xyXG4gIGlmICghZm9ybWF0dGVycy5oYXMoY3VycmVuY3kpKSB7XHJcbiAgICBsZXQgZm9ybWF0dGVyID0gbnVsbDtcclxuICAgIHRyeSB7XHJcbiAgICAgIGZvcm1hdHRlciA9IG5ldyBJbnRsLk51bWJlckZvcm1hdChkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQubGFuZyB8fCB1bmRlZmluZWQsIHtcclxuICAgICAgICBzdHlsZTogJ2N1cnJlbmN5JyxcclxuICAgICAgICBjdXJyZW5jeSxcclxuICAgICAgICBtYXhpbXVtRnJhY3Rpb25EaWdpdHM6IDAsXHJcbiAgICAgIH0pO1xyXG4gICAgfSBjYXRjaCB7XHJcbiAgICAgIC8vIFZhbHV0YSBub24gcmljb25vc2NpdXRhIGRhIEludGw6IHNvbG8gaWwgbnVtZXJvXHJcbiAgICB9XHJcbiAgICBmb3JtYXR0ZXJzLnNldChjdXJyZW5jeSwgZm9ybWF0dGVyKTtcclxuICB9XHJcbiAgcmV0dXJuIGZvcm1hdHRlcnMuZ2V0KGN1cnJlbmN5KT8uZm9ybWF0KHZhbHVlKSA/PyBTdHJpbmcodmFsdWUpO1xyXG59XHJcblxyXG5jb25zdCBjbGFtcCA9ICh2YWx1ZSwgbWluLCBtYXgpID0+IE1hdGgubWluKG1heCwgTWF0aC5tYXgobWluLCB2YWx1ZSkpO1xyXG5cclxuY2xhc3MgUHJpY2VSYW5nZSBleHRlbmRzIEhUTUxFbGVtZW50IHtcclxuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcclxuICAgIHRoaXMudHJhY2sgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXByaWNlLXJhbmdlLXRyYWNrXScpO1xyXG4gICAgdGhpcy50aHVtYnMgPSB7XHJcbiAgICAgIG1pbjogdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS10aHVtYj1cIm1pblwiXScpLFxyXG4gICAgICBtYXg6IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtdGh1bWI9XCJtYXhcIl0nKSxcclxuICAgIH07XHJcbiAgICBpZiAoIXRoaXMudHJhY2sgfHwgIXRoaXMudGh1bWJzLm1pbiB8fCAhdGhpcy50aHVtYnMubWF4KSByZXR1cm47XHJcblxyXG4gICAgdGhpcy5saW1pdCA9IE51bWJlcih0aGlzLmRhdGFzZXQubWF4KSB8fCAwO1xyXG4gICAgdGhpcy5jdXJyZW50ID0ge1xyXG4gICAgICBtaW46IE51bWJlcih0aGlzLnRodW1icy5taW4uZ2V0QXR0cmlidXRlKCdhcmlhLXZhbHVlbm93JykpIHx8IDAsXHJcbiAgICAgIG1heDogTnVtYmVyKHRoaXMudGh1bWJzLm1heC5nZXRBdHRyaWJ1dGUoJ2FyaWEtdmFsdWVub3cnKSkgfHwgdGhpcy5saW1pdCxcclxuICAgIH07XHJcblxyXG4gICAgdGhpcy5hYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcclxuICAgIGNvbnN0IHNpZ25hbCA9IHRoaXMuYWJvcnQuc2lnbmFsO1xyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHRoaXMub25Qb2ludGVyRG93biwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgdGhpcy5vblBvaW50ZXJNb3ZlLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5vblBvaW50ZXJFbmQsIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgdGhpcy5vblBvaW50ZXJFbmQsIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5vbktleURvd24sIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy5yZW5kZXIoKTtcclxuICB9XHJcblxyXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xyXG4gICAgdGhpcy5hYm9ydD8uYWJvcnQoKTtcclxuICB9XHJcblxyXG4gIGdldCB2YWx1ZXMoKSB7XHJcbiAgICByZXR1cm4geyAuLi50aGlzLmN1cnJlbnQgfTtcclxuICB9XHJcblxyXG4gIC8qKiBJbXBvc3RhIGkgdmFsb3JpIHNlbnphIGVtZXR0ZXJlIGV2ZW50aSAoZXMuIGltcG9ydGkgZGlnaXRhdGkgbmVpIGNhbXBpIERhL0EpLiAqL1xyXG4gIHNldFZhbHVlcyhtaW4sIG1heCkge1xyXG4gICAgdGhpcy5jdXJyZW50Lm1heCA9IGNsYW1wKE1hdGguY2VpbChtYXgpLCAwLCB0aGlzLmxpbWl0KTtcclxuICAgIHRoaXMuY3VycmVudC5taW4gPSBjbGFtcChNYXRoLmZsb29yKG1pbiksIDAsIHRoaXMuY3VycmVudC5tYXgpO1xyXG4gICAgdGhpcy5yZW5kZXIoKTtcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBWYWxvcmkgKi9cclxuXHJcbiAgLyoqIFNwb3N0YSBsYSBtYW5pZ2xpYSBgbmFtZWAgYSBgdmFsdWVgLCBlbnRybyBpIGxpbWl0aSBkYXRpIGRhbGwnYWx0cmEgbWFuaWdsaWEuICovXHJcbiAgbW92ZShuYW1lLCB2YWx1ZSkge1xyXG4gICAgY29uc3QgbmV4dCA9XHJcbiAgICAgIG5hbWUgPT09ICdtaW4nXHJcbiAgICAgICAgPyBjbGFtcChNYXRoLnJvdW5kKHZhbHVlKSwgMCwgdGhpcy5jdXJyZW50Lm1heClcclxuICAgICAgICA6IGNsYW1wKE1hdGgucm91bmQodmFsdWUpLCB0aGlzLmN1cnJlbnQubWluLCB0aGlzLmxpbWl0KTtcclxuICAgIGlmIChuZXh0ID09PSB0aGlzLmN1cnJlbnRbbmFtZV0pIHJldHVybiBmYWxzZTtcclxuICAgIHRoaXMuY3VycmVudFtuYW1lXSA9IG5leHQ7XHJcbiAgICB0aGlzLnJlbmRlcigpO1xyXG4gICAgdGhpcy5kaXNwYXRjaEV2ZW50KG5ldyBFdmVudCgnaW5wdXQnLCB7IGJ1YmJsZXM6IHRydWUgfSkpO1xyXG4gICAgcmV0dXJuIHRydWU7XHJcbiAgfVxyXG5cclxuICByZW5kZXIoKSB7XHJcbiAgICBjb25zdCB7IG1pbiwgbWF4IH0gPSB0aGlzLmN1cnJlbnQ7XHJcbiAgICBjb25zdCBwZXJjZW50ID0gKHZhbHVlKSA9PiAodGhpcy5saW1pdCA/ICh2YWx1ZSAvIHRoaXMubGltaXQpICogMTAwIDogMCk7XHJcbiAgICB0aGlzLnN0eWxlLnNldFByb3BlcnR5KCctLXJhbmdlLW1pbicsIGAke3BlcmNlbnQobWluKX0lYCk7XHJcbiAgICB0aGlzLnN0eWxlLnNldFByb3BlcnR5KCctLXJhbmdlLW1heCcsIGAke3BlcmNlbnQobWF4KX0lYCk7XHJcblxyXG4gICAgY29uc3QgY3VycmVuY3kgPSB0aGlzLmRhdGFzZXQuY3VycmVuY3k7XHJcbiAgICBjb25zdCB7IG1pbjogbWluVGh1bWIsIG1heDogbWF4VGh1bWIgfSA9IHRoaXMudGh1bWJzO1xyXG4gICAgbWluVGh1bWIuc2V0QXR0cmlidXRlKCdhcmlhLXZhbHVlbm93JywgbWluKTtcclxuICAgIG1pblRodW1iLnNldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZW1heCcsIG1heCk7XHJcbiAgICBtaW5UaHVtYi5zZXRBdHRyaWJ1dGUoJ2FyaWEtdmFsdWV0ZXh0JywgZm9ybWF0UHJpY2UobWluLCBjdXJyZW5jeSkpO1xyXG4gICAgbWF4VGh1bWIuc2V0QXR0cmlidXRlKCdhcmlhLXZhbHVlbm93JywgbWF4KTtcclxuICAgIG1heFRodW1iLnNldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZW1pbicsIG1pbik7XHJcbiAgICBtYXhUaHVtYi5zZXRBdHRyaWJ1dGUoJ2FyaWEtdmFsdWV0ZXh0JywgZm9ybWF0UHJpY2UobWF4LCBjdXJyZW5jeSkpO1xyXG5cclxuICAgIC8vIEV0aWNoZXR0YSBzb3ByYSBsYSBtYW5pZ2xpYTogc2VndWUgc3ViaXRvIGlsIHZhbG9yZSAobmllbnRlIGNpZnJlIGFuaW1hdGUsIHJlc3RlcmViYmVybyBpbmRpZXRybyByaXNwZXR0byBhbCBkaXRvKVxyXG4gICAgbWluVGh1bWIucXVlcnlTZWxlY3RvcignW2RhdGEtdGh1bWItdmFsdWVdJykudGV4dENvbnRlbnQgPSBtaW5UaHVtYi5nZXRBdHRyaWJ1dGUoJ2FyaWEtdmFsdWV0ZXh0Jyk7XHJcbiAgICBtYXhUaHVtYi5xdWVyeVNlbGVjdG9yKCdbZGF0YS10aHVtYi12YWx1ZV0nKS50ZXh0Q29udGVudCA9IG1heFRodW1iLmdldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZXRleHQnKTtcclxuICB9XHJcblxyXG4gIC8qKiBWYWxvcmUgY29ycmlzcG9uZGVudGUgYWxsYSBjb29yZGluYXRhIG9yaXp6b250YWxlIGBjbGllbnRYYCBzdWxsYSBiYXJyYS4gKi9cclxuICB2YWx1ZUF0KGNsaWVudFgpIHtcclxuICAgIGNvbnN0IHJlY3QgPSB0aGlzLnRyYWNrLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xyXG4gICAgY29uc3QgcmF0aW8gPSByZWN0LndpZHRoID8gY2xhbXAoKGNsaWVudFggLSByZWN0LmxlZnQpIC8gcmVjdC53aWR0aCwgMCwgMSkgOiAwO1xyXG4gICAgcmV0dXJuIHJhdGlvICogdGhpcy5saW1pdDtcclxuICB9XHJcblxyXG4gIC8qKiBNYW5pZ2xpYSBwacO5IHZpY2luYSBhIGB2YWx1ZWA7IGEgcGFyaXTDoCAobWFuaWdsaWUgc292cmFwcG9zdGUpIHF1ZWxsYSBuZWxsYSBkaXJlemlvbmUgZGVsIG1vdmltZW50by4gKi9cclxuICBuZWFyZXN0KHZhbHVlKSB7XHJcbiAgICBjb25zdCB7IG1pbiwgbWF4IH0gPSB0aGlzLmN1cnJlbnQ7XHJcbiAgICBpZiAobWluID09PSBtYXgpIHJldHVybiB2YWx1ZSA+IG1heCA/ICdtYXgnIDogJ21pbic7XHJcbiAgICByZXR1cm4gTWF0aC5hYnModmFsdWUgLSBtaW4pIDw9IE1hdGguYWJzKHZhbHVlIC0gbWF4KSA/ICdtaW4nIDogJ21heCc7XHJcbiAgfVxyXG5cclxuICAvKiogTGEgbWFuaWdsaWEgdXNhdGEgcGVyIHVsdGltYSByZXN0YSBzb3ByYTogc2Ugc2kgc292cmFwcG9uZ29ubyBzaSBwdcOyIHNlbXByZSByaXByZW5kZXJsYS4gKi9cclxuICBicmluZ1RvRnJvbnQobmFtZSkge1xyXG4gICAgdGhpcy50aHVtYnMubWluLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1mcm9udCcsIG5hbWUgPT09ICdtaW4nKTtcclxuICAgIHRoaXMudGh1bWJzLm1heC50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtZnJvbnQnLCBuYW1lID09PSAnbWF4Jyk7XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gUHVudGF0b3JlICovXHJcblxyXG4gIG9uUG9pbnRlckRvd24gPSAoZXZlbnQpID0+IHtcclxuICAgIGlmIChldmVudC5idXR0b24gIT09IDAgfHwgIXRoaXMubGltaXQpIHJldHVybjtcclxuICAgIGNvbnN0IHZhbHVlID0gdGhpcy52YWx1ZUF0KGV2ZW50LmNsaWVudFgpO1xyXG4gICAgY29uc3QgdGh1bWIgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtdGh1bWJdJyk7XHJcbiAgICBjb25zdCBuYW1lID0gdGh1bWI/LmRhdGFzZXQudGh1bWIgPz8gdGhpcy5uZWFyZXN0KHZhbHVlKTtcclxuXHJcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpOyAvLyBuaWVudGUgc2VsZXppb25lIGRpIHRlc3RvIG7DqSBzY3JvbGxcclxuICAgIHRoaXMuZHJhZyA9IHsgbmFtZSwgcG9pbnRlcklkOiBldmVudC5wb2ludGVySWQsIG1vdmVkOiBmYWxzZSB9O1xyXG4gICAgdGhpcy5zZXRQb2ludGVyQ2FwdHVyZShldmVudC5wb2ludGVySWQpO1xyXG4gICAgdGhpcy50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtZHJhZ2dpbmcnLCB0cnVlKTtcclxuICAgIHRoaXMuYnJpbmdUb0Zyb250KG5hbWUpO1xyXG4gICAgLy8gZm9jdXNWaXNpYmxlOiBmYWxzZTogbmllbnRlIGFuZWxsbyBuw6kgZXRpY2hldHRhIGZpc3NhIGRvcG8gaWwgcmlsYXNjaW8gcGVyIGNoaSB1c2EgaWwgcHVudGF0b3JlXHJcbiAgICB0aGlzLnRodW1ic1tuYW1lXS5mb2N1cyh7IHByZXZlbnRTY3JvbGw6IHRydWUsIGZvY3VzVmlzaWJsZTogZmFsc2UgfSk7XHJcbiAgICAvLyBUb2NjbyBzdWxsYSBiYXJyYTogbGEgbWFuaWdsaWEgcmFnZ2l1bmdlIHN1Yml0byBpbCBwdW50byAoY29uIGxhIHRyYW5zaXppb25lIENTUylcclxuICAgIGlmICghdGh1bWIpIHRoaXMuZHJhZy5tb3ZlZCA9IHRoaXMubW92ZShuYW1lLCB2YWx1ZSk7XHJcbiAgfTtcclxuXHJcbiAgb25Qb2ludGVyTW92ZSA9IChldmVudCkgPT4ge1xyXG4gICAgaWYgKCF0aGlzLmRyYWcgfHwgZXZlbnQucG9pbnRlcklkICE9PSB0aGlzLmRyYWcucG9pbnRlcklkKSByZXR1cm47XHJcbiAgICBpZiAodGhpcy5tb3ZlKHRoaXMuZHJhZy5uYW1lLCB0aGlzLnZhbHVlQXQoZXZlbnQuY2xpZW50WCkpKSB0aGlzLmRyYWcubW92ZWQgPSB0cnVlO1xyXG4gIH07XHJcblxyXG4gIG9uUG9pbnRlckVuZCA9IChldmVudCkgPT4ge1xyXG4gICAgaWYgKCF0aGlzLmRyYWcgfHwgZXZlbnQucG9pbnRlcklkICE9PSB0aGlzLmRyYWcucG9pbnRlcklkKSByZXR1cm47XHJcbiAgICBjb25zdCB7IG1vdmVkIH0gPSB0aGlzLmRyYWc7XHJcbiAgICB0aGlzLmRyYWcgPSBudWxsO1xyXG4gICAgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtZHJhZ2dpbmcnKTtcclxuICAgIGlmIChtb3ZlZCkgdGhpcy5kaXNwYXRjaEV2ZW50KG5ldyBFdmVudCgnY2hhbmdlJywgeyBidWJibGVzOiB0cnVlIH0pKTtcclxuICB9O1xyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gVGFzdGllcmEgKi9cclxuXHJcbiAgb25LZXlEb3duID0gKGV2ZW50KSA9PiB7XHJcbiAgICBjb25zdCB0aHVtYiA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdbZGF0YS10aHVtYl0nKTtcclxuICAgIGlmICghdGh1bWIpIHJldHVybjtcclxuICAgIGNvbnN0IG5hbWUgPSB0aHVtYi5kYXRhc2V0LnRodW1iO1xyXG4gICAgY29uc3QgdmFsdWUgPSB0aGlzLmN1cnJlbnRbbmFtZV07XHJcbiAgICBjb25zdCBwYWdlID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZCh0aGlzLmxpbWl0IC8gMTApKTtcclxuICAgIGNvbnN0IHRhcmdldHMgPSB7XHJcbiAgICAgIEFycm93TGVmdDogdmFsdWUgLSAxLFxyXG4gICAgICBBcnJvd0Rvd246IHZhbHVlIC0gMSxcclxuICAgICAgQXJyb3dSaWdodDogdmFsdWUgKyAxLFxyXG4gICAgICBBcnJvd1VwOiB2YWx1ZSArIDEsXHJcbiAgICAgIFBhZ2VEb3duOiB2YWx1ZSAtIHBhZ2UsXHJcbiAgICAgIFBhZ2VVcDogdmFsdWUgKyBwYWdlLFxyXG4gICAgICBIb21lOiBuYW1lID09PSAnbWluJyA/IDAgOiB0aGlzLmN1cnJlbnQubWluLFxyXG4gICAgICBFbmQ6IG5hbWUgPT09ICdtaW4nID8gdGhpcy5jdXJyZW50Lm1heCA6IHRoaXMubGltaXQsXHJcbiAgICB9O1xyXG4gICAgaWYgKCEoZXZlbnQua2V5IGluIHRhcmdldHMpKSByZXR1cm47XHJcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgdGhpcy5icmluZ1RvRnJvbnQobmFtZSk7XHJcbiAgICBpZiAodGhpcy5tb3ZlKG5hbWUsIHRhcmdldHNbZXZlbnQua2V5XSkpIHRoaXMuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoJ2NoYW5nZScsIHsgYnViYmxlczogdHJ1ZSB9KSk7XHJcbiAgfTtcclxufVxyXG5cclxuaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ3ByaWNlLXJhbmdlJykpIHtcclxuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ3ByaWNlLXJhbmdlJywgUHJpY2VSYW5nZSk7XHJcbn1cclxuIiwiLyoqXHJcbiAqIEZpbHRyaSBlIG9yZGluYW1lbnRvIGRpIGNvbGxlemlvbmUgZSByaWNlcmNhIOKAlCBjdXN0b20gZWxlbWVudCA8cHJvZHVjdC1mYWNldHM+IChzZWN0aW9ucy9tYWluLWNvbGxlY3Rpb24ubGlxdWlkLFxyXG4gKiBzZWN0aW9ucy9tYWluLXNlYXJjaC5saXF1aWQgY29uIGRhdGEtcmVzdWx0cy10eXBlPVwic2VhcmNoXCIpLlxyXG4gKlxyXG4gKiBTdGFuZGFyZCBldmVudHM6IHNob3BpZnk6Y29sbGVjdGlvbjp1cGRhdGUgbmVsbGEgY29sbGV6aW9uZTsgbmVsbGEgcmljZXJjYSBzaG9waWZ5OnNlYXJjaDp1cGRhdGUsIHNpYSBhIG9nbmlcclxuICogbW9kaWZpY2EgZGkgZmlsdHJpIGUgb3JkaW5hbWVudG8gc2lhIGFsbCdhcnJpdm8gc3VsbGEgcGFnaW5hIGNvbiB1bmEgcmljZXJjYSBhcHBlbmEgaW52aWF0YSAoZm9ybSBkZWxsYSBwYWdpbmFcclxuICogbyBkZWxsJ2hlYWRlcjogbGEgcmljZXJjYSBzaSBpbnZpYSBjb24gdW5hIG5hdmlnYXppb25lIG5vcm1hbGUpLiBOb24gYWxsJ2Fycml2byBkYSBcImluZGlldHJvXCIsIHJpY2FyaWNhbWVudG8sXHJcbiAqIGNhbWJpbyBkaSBwYWdpbmEgZGVpIHJpc3VsdGF0aSBvIHRoZW1lIGVkaXRvcjogbm9uIHNvbm8gbnVvdmUgcmljZXJjaGUuXHJcbiAqXHJcbiAqIE1pZ2xpb3JhbWVudG8gcHJvZ3Jlc3Npdm8gZGkgZmlsdHJpIGUgb3JkaW5hbWVudG8sIGNoZSBzZW56YSBKUyBmdW56aW9uYW5vIGNvbiBmb3JtIEdFVCBlIGxpbms6XHJcbiAqIC0gb2duaSBtb2RpZmljYSAoY2FzZWxsYSwgcHJlenpvLCBvcmRpbmFtZW50bywgY2hpcCBkZWkgZmlsdHJpIGF0dGl2aSwgXCJDYW5jZWxsYSB0dXR0b1wiKSByaWNoaWVkZSBsYSBzZWN0aW9uXHJcbiAqICAgY29uIGxhIFNlY3Rpb24gUmVuZGVyaW5nIEFQSSAoc3Rlc3NvIFVSTCArIHNlY3Rpb25faWQpIGUgc29zdGl0dWlzY2UgbGUgcGFydGkgW2RhdGEtZmFjZXRzLXBhcnRdO1xyXG4gKiAgIGlkIHN0YWJpbGkg4oaSIGZvY3VzLCBncnVwcGkgYXBlcnRpIGUgc2Nyb2xsIGRlbCBjYXNzZXR0byByZXN0YW5vIGRvdmUgZXJhbm87XHJcbiAqIC0gVVJMIGFnZ2lvcm5hdG8gY29uIGhpc3RvcnkucmVwbGFjZVN0YXRlIChsaW5rIGNvbmRpdmlzaWJpbGUpOiBpIGZpbHRyaSBub24gYWdnaXVuZ29ubyB2b2NpIGFsbGEgY3Jvbm9sb2dpYSxcclxuICogICBcImluZGlldHJvXCIgcG9ydGEgYWxsYSBwYWdpbmEgcHJlY2VkZW50ZSBpbnZlY2UgZGkgYW5udWxsYXJsaSB1bm8gYSB1bm8gKHNjZWx0YSBkZWxsJ3V0ZW50ZSBkZWwgMjAyNi0xMS0wNixcclxuICogICBIb3Jpem9uIHVzYSBwdXNoU3RhdGUpO1xyXG4gKiAtIHN0YW5kYXJkIGV2ZW50IHNob3BpZnk6Y29sbGVjdGlvbjp1cGRhdGUgZGFsIGZvcm0gZGVpIGZpbHRyaSwgY29uIHByb21pc2Ugcmlzb2x0YSBjb2wgbnVtZXJvIGRpIHByb2RvdHRpO1xyXG4gKiAtIHJpY2hpZXN0ZSBzdXBlcmF0ZSBkYSB1bmEgbW9kaWZpY2Egc3VjY2Vzc2l2YSBpbnRlcnJvdHRlIChBYm9ydENvbnRyb2xsZXIpOyBzZSB1bmEgcmljaGllc3RhIGZhbGxpc2NlIHNpXHJcbiAqICAgYXByZSBsJ1VSTCBpbiBtb2RvIGNsYXNzaWNvO1xyXG4gKiAtIHByZXp6bzogYWdnaW9ybmFtZW50byBkb3BvIHVuYSBwYXVzYSBuZWxsYSBkaWdpdGF6aW9uZTsgc2xpZGVyIGEgZHVlIG1hbmlnbGllIDxwcmljZS1yYW5nZT5cclxuICogICAoZnJvbnRlbmQvc2NyaXB0cy9wcmljZS1yYW5nZS5qcykgc2luY3Jvbml6emF0byBjb24gaSBjYW1waSBEYS9BLCBhZ2dpb3JuYW1lbnRvIGFsIHJpbGFzY2lvIGRlbGxhIG1hbmlnbGlhO1xyXG4gKiAtIGRhIDk5MHB4LCBiYXJyYSBvcml6em9udGFsZTogdW5hIHRlbmRpbmEgYXBlcnRhIGFsbGEgdm9sdGEgKGRldGFpbHNbbmFtZV0pLCBjaGl1c2EgZGEgY2xpYyBmdW9yaSBlZCBFc2M7XHJcbiAqIC0gYW50ZXByaW1hIHJhcGlkYTogY2xpYyBzdWxsYSBjYXJkIOKGkiA8cXVpY2stdmlldz4gZGVsbGEgc2VjdGlvbiAoZnJvbnRlbmQvZW50cnlwb2ludHMvcXVpY2stdmlldy5qcykuXHJcbiAqXHJcbiAqIENhcmljYXRvIGRhbGxhIHNlY3Rpb24gY29uIHslIHJlbmRlciAndml0ZS10YWcnLCBlbnRyeTogJ2NvbGxlY3Rpb24uanMnICV9LlxyXG4gKi9cclxuXHJcbmltcG9ydCB7IHdpdGhDb2xsZWN0aW9uVXBkYXRlRXZlbnQsIHdpdGhTZWFyY2hVcGRhdGVFdmVudCB9IGZyb20gJ0Avc2NyaXB0cy9zdGFuZGFyZC1ldmVudHMuanMnO1xyXG5pbXBvcnQgJ0Avc2NyaXB0cy9wcmljZS1yYW5nZS5qcyc7XHJcbmltcG9ydCB7IHdyYXBGb2N1cyB9IGZyb20gJ0Avc2NyaXB0cy9mb2N1cy13cmFwLmpzJztcbmltcG9ydCB7IGluaXREZWZlcnJlZE1lZGlhIH0gZnJvbSAnQC9zY3JpcHRzL2RlZmVycmVkLXNjcmlwdHMuanMnO1xyXG5cclxuY29uc3QgUFJJQ0VfREVMQVkgPSA2MDA7IC8vIG1zIGRvcG8gbCd1bHRpbWEgY2lmcmEgZGlnaXRhdGFcclxuY29uc3QgZGVza3RvcCA9IHdpbmRvdy5tYXRjaE1lZGlhKCcobWluLXdpZHRoOiA5OTBweCknKTtcclxuY29uc3QgcmVkdWNlZE1vdGlvbiA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKScpO1xyXG5cclxuY29uc3QgU09SVF9LRVlTID0ge1xyXG4gIG1hbnVhbDogJ01BTlVBTCcsXHJcbiAgJ2Jlc3Qtc2VsbGluZyc6ICdCRVNUX1NFTExJTkcnLFxyXG4gICd0aXRsZS1hc2NlbmRpbmcnOiAnVElUTEUnLFxyXG4gICd0aXRsZS1kZXNjZW5kaW5nJzogJ1RJVExFJyxcclxuICAncHJpY2UtYXNjZW5kaW5nJzogJ1BSSUNFJyxcclxuICAncHJpY2UtZGVzY2VuZGluZyc6ICdQUklDRScsXHJcbiAgJ2NyZWF0ZWQtYXNjZW5kaW5nJzogJ0NSRUFURUQnLFxyXG4gICdjcmVhdGVkLWRlc2NlbmRpbmcnOiAnQ1JFQVRFRCcsXHJcbn07XHJcblxyXG4vLyBSaWNlcmNhOiBjaGlhdmkgYW1tZXNzZSBkYSBzaG9waWZ5OnNlYXJjaDp1cGRhdGUgKG9yZGluYW1lbnRvIHByZWRlZmluaXRvID0gcGVydGluZW56YSlcclxuY29uc3QgU0VBUkNIX1NPUlRfS0VZUyA9IHtcclxuICByZWxldmFuY2U6ICdSRUxFVkFOQ0UnLFxyXG4gICdwcmljZS1hc2NlbmRpbmcnOiAnUFJJQ0UnLFxyXG4gICdwcmljZS1kZXNjZW5kaW5nJzogJ1BSSUNFJyxcclxufTtcclxuXHJcbi8qKiBQYWdpbmEgYXBlcnRhIGNvbiB1bmEgcmljZXJjYSBudW92YTogbmF2aWdhemlvbmUgbm9ybWFsZSAobm9uIGluZGlldHJvL3JpY2FyaWNhKSBzdWxsYSBwcmltYSBwYWdpbmEgZGVpIHJpc3VsdGF0aS4gKi9cclxuZnVuY3Rpb24gaXNOZXdTZWFyY2hOYXZpZ2F0aW9uKCkge1xyXG4gIGNvbnN0IG5hdmlnYXRpb24gPSBwZXJmb3JtYW5jZS5nZXRFbnRyaWVzQnlUeXBlPy4oJ25hdmlnYXRpb24nKVswXTtcclxuICBjb25zdCBwYWdlID0gTnVtYmVyKG5ldyBVUkxTZWFyY2hQYXJhbXMod2luZG93LmxvY2F0aW9uLnNlYXJjaCkuZ2V0KCdwYWdlJykgPz8gMSk7XHJcbiAgcmV0dXJuIG5hdmlnYXRpb24/LnR5cGUgPT09ICduYXZpZ2F0ZScgJiYgcGFnZSA8PSAxICYmICF3aW5kb3cuU2hvcGlmeT8uZGVzaWduTW9kZTtcclxufVxyXG5cclxuLyoqIFBhcmFtZXRyaSBkZWxsJ1VSTCBhdHR1YWxlLCBzZW56YSBsYSBwYWdpbmEgKHVuIG51b3ZvIGZpbHRybyByaXBhcnRlIGRhbGxhIHByaW1hKS4gKi9cclxuZnVuY3Rpb24gY3VycmVudFBhcmFtcygpIHtcclxuICBjb25zdCBwYXJhbXMgPSBuZXcgVVJMU2VhcmNoUGFyYW1zKHdpbmRvdy5sb2NhdGlvbi5zZWFyY2gpO1xyXG4gIHBhcmFtcy5kZWxldGUoJ3BhZ2UnKTtcclxuICByZXR1cm4gcGFyYW1zO1xyXG59XHJcblxyXG4vKiogQ29uZnJvbnRvIHRyYSBpbnNpZW1pIGRpIHBhcmFtZXRyaSBpbmRpcGVuZGVudGUgZGFsbCdvcmRpbmUuICovXHJcbmZ1bmN0aW9uIHNvcnRlZFF1ZXJ5KHBhcmFtcykge1xyXG4gIGNvbnN0IGNvcHkgPSBuZXcgVVJMU2VhcmNoUGFyYW1zKHBhcmFtcyk7XHJcbiAgY29weS5zb3J0KCk7XHJcbiAgcmV0dXJuIGNvcHkudG9TdHJpbmcoKTtcclxufVxyXG5cclxuLyoqIFNsaWRlciBzcG9zdGF0byDihpIgY2FtcGkgRGEvQS4gQSB1biBlc3RyZW1vIGlsIGNhbXBvIHJlc3RhIHZ1b3RvOiBuZXNzdW4gbGltaXRlIHN1IHF1ZWwgbGF0by4gKi9cclxuZnVuY3Rpb24gc3luY0Zyb21QcmljZVJhbmdlKHJhbmdlKSB7XHJcbiAgY29uc3QgZmllbGRzZXQgPSByYW5nZS5jbG9zZXN0KCdbZGF0YS1mYWNldHMtcHJpY2VdJyk7XHJcbiAgY29uc3QgeyBtaW4sIG1heCB9ID0gcmFuZ2UudmFsdWVzO1xyXG4gIGNvbnN0IG1pbkZpZWxkID0gZmllbGRzZXQ/LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXByaWNlLWlucHV0PVwibWluXCJdJyk7XHJcbiAgY29uc3QgbWF4RmllbGQgPSBmaWVsZHNldD8ucXVlcnlTZWxlY3RvcignW2RhdGEtcHJpY2UtaW5wdXQ9XCJtYXhcIl0nKTtcclxuICBpZiAobWluRmllbGQpIG1pbkZpZWxkLnZhbHVlID0gbWluID4gMCA/IFN0cmluZyhtaW4pIDogJyc7XHJcbiAgaWYgKG1heEZpZWxkKSBtYXhGaWVsZC52YWx1ZSA9IG1heCA8IE51bWJlcihyYW5nZS5kYXRhc2V0Lm1heCkgPyBTdHJpbmcobWF4KSA6ICcnO1xyXG59XHJcblxyXG4vKiogQ2FtcGkgRGEvQSBkaWdpdGF0aSDihpIgc2xpZGVyIChjYW1wbyB2dW90byA9IGVzdHJlbW8pLiAqL1xyXG5mdW5jdGlvbiBzeW5jVG9QcmljZVJhbmdlKGZpZWxkKSB7XHJcbiAgY29uc3QgZmllbGRzZXQgPSBmaWVsZC5jbG9zZXN0KCdbZGF0YS1mYWNldHMtcHJpY2VdJyk7XHJcbiAgY29uc3QgcmFuZ2UgPSBmaWVsZHNldD8ucXVlcnlTZWxlY3RvcigncHJpY2UtcmFuZ2UnKTtcclxuICBpZiAodHlwZW9mIHJhbmdlPy5zZXRWYWx1ZXMgIT09ICdmdW5jdGlvbicpIHJldHVybjtcclxuICBjb25zdCByZWFkID0gKG5hbWUsIGZhbGxiYWNrKSA9PiB7XHJcbiAgICBjb25zdCBpbnB1dCA9IGZpZWxkc2V0LnF1ZXJ5U2VsZWN0b3IoYFtkYXRhLXByaWNlLWlucHV0PVwiJHtuYW1lfVwiXWApO1xyXG4gICAgY29uc3QgdmFsdWUgPSBpbnB1dD8udmFsdWUgPT09ICcnID8gTmFOIDogTnVtYmVyKGlucHV0Py52YWx1ZSk7XHJcbiAgICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHZhbHVlKSA/IHZhbHVlIDogZmFsbGJhY2s7XHJcbiAgfTtcclxuICByYW5nZS5zZXRWYWx1ZXMocmVhZCgnbWluJywgMCksIHJlYWQoJ21heCcsIE51bWJlcihyYW5nZS5kYXRhc2V0Lm1heCkpKTtcclxufVxyXG5cclxuLyoqIFBhcmFtZXRybyBkZWxsJ1VSTCBkZWkgZmlsdHJpIOKGkiBQcm9kdWN0RmlsdGVyIGRlZ2xpIHN0YW5kYXJkIGV2ZW50cyAoc3Rlc3NpIGNhbXBpIGRlbGxhIFN0b3JlZnJvbnQgQVBJKS4gKi9cclxuZnVuY3Rpb24gdG9Qcm9kdWN0RmlsdGVyKG5hbWUsIHZhbHVlLCBpbnB1dCkge1xyXG4gIGlmIChuYW1lID09PSAnZmlsdGVyLnYuYXZhaWxhYmlsaXR5JykgcmV0dXJuIHsgYXZhaWxhYmxlOiB2YWx1ZSA9PT0gJzEnIH07XHJcbiAgaWYgKG5hbWUuc3RhcnRzV2l0aCgnZmlsdGVyLnYub3B0aW9uLicpKSB7XHJcbiAgICByZXR1cm4geyB2YXJpYW50T3B0aW9uOiB7IG5hbWU6IGlucHV0Py5kYXRhc2V0LmZpbHRlckxhYmVsID8/IG5hbWUuc2xpY2UoMTYpLCB2YWx1ZTogaW5wdXQ/LmRhdGFzZXQudmFsdWVMYWJlbCA/PyB2YWx1ZSB9IH07XHJcbiAgfVxyXG4gIGlmIChuYW1lID09PSAnZmlsdGVyLnAudmVuZG9yJykgcmV0dXJuIHsgcHJvZHVjdFZlbmRvcjogdmFsdWUgfTtcclxuICBpZiAobmFtZSA9PT0gJ2ZpbHRlci5wLnByb2R1Y3RfdHlwZScpIHJldHVybiB7IHByb2R1Y3RUeXBlOiB2YWx1ZSB9O1xyXG4gIGlmIChuYW1lID09PSAnZmlsdGVyLnAudGFnJykgcmV0dXJuIHsgdGFnOiB2YWx1ZSB9O1xyXG4gIGlmIChuYW1lID09PSAnZmlsdGVyLnAudC5jYXRlZ29yeScpIHJldHVybiB7IGNhdGVnb3J5OiB7IGlkOiB2YWx1ZSB9IH07XHJcbiAgY29uc3QgbWV0YWZpZWxkID0gbmFtZS5tYXRjaCgvXmZpbHRlclxcLihbcHZdKVxcLm1cXC4oW14uXSspXFwuKC4rKSQvKTtcclxuICBpZiAobWV0YWZpZWxkKSB7XHJcbiAgICBjb25zdCBbLCBzY29wZSwgbmFtZXNwYWNlLCBrZXldID0gbWV0YWZpZWxkO1xyXG4gICAgcmV0dXJuIHsgW3Njb3BlID09PSAncCcgPyAncHJvZHVjdE1ldGFmaWVsZCcgOiAndmFyaWFudE1ldGFmaWVsZCddOiB7IG5hbWVzcGFjZSwga2V5LCB2YWx1ZSB9IH07XHJcbiAgfVxyXG4gIGNvbnN0IHRheG9ub215ID0gbmFtZS5tYXRjaCgvXmZpbHRlclxcLltwdl1cXC50XFwuKC4rKSQvKTtcclxuICBpZiAodGF4b25vbXkpIHJldHVybiB7IHRheG9ub215TWV0YWZpZWxkOiB7IGtleTogdGF4b25vbXlbMV0sIHZhbHVlIH0gfTtcclxuICByZXR1cm4gbnVsbDtcclxufVxyXG5cclxuY2xhc3MgUHJvZHVjdEZhY2V0cyBleHRlbmRzIEhUTUxFbGVtZW50IHtcclxuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcclxuICAgIHRoaXMuc2VjdGlvbklkID0gdGhpcy5kYXRhc2V0LnNlY3Rpb25JZDtcclxuICAgIHRoaXMuYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XHJcbiAgICBjb25zdCBzaWduYWwgPSB0aGlzLmFib3J0LnNpZ25hbDtcclxuXHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIHRoaXMub25DaGFuZ2UsIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMub25JbnB1dCwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ3N1Ym1pdCcsIHRoaXMub25TdWJtaXQsIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25DbGljaywgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJvdmVyJywgdGhpcy5vbkludGVudCwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzaW4nLCB0aGlzLm9uSW50ZW50LCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duLCB7IHNpZ25hbCB9KTtcclxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkRvY3VtZW50Q2xpY2ssIHsgc2lnbmFsIH0pO1xyXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvcHN0YXRlJywgdGhpcy5vblBvcFN0YXRlLCB7IHNpZ25hbCB9KTtcclxuICAgIC8vIENhc3NldHRvIGFwZXJ0byBlIGZpbmVzdHJhIGFsbGFyZ2F0YSBvbHRyZSBpIDk5MHB4OiBpbCBwb3BvdmVyIGRpdmVudGVyZWJiZSBsYSBiYXJyYSBsYXRlcmFsZVxyXG4gICAgZGVza3RvcC5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB0aGlzLmNsb3NlRHJhd2VyKCksIHsgc2lnbmFsIH0pO1xyXG5cclxuICAgIC8vIFJpY2VyY2EgYXBwZW5hIGludmlhdGEgKGFuY2hlIGRhbGwnaGVhZGVyKTogbCdldmVudG8gcGFydGUgYWxsJ2Fycml2bywgdW5hIHNvbGEgdm9sdGEgcGVyIGNhcmljYW1lbnRvXHJcbiAgICBpZiAodGhpcy5pc1NlYXJjaCAmJiAhUHJvZHVjdEZhY2V0cy5zZWFyY2hBbm5vdW5jZWQgJiYgaXNOZXdTZWFyY2hOYXZpZ2F0aW9uKCkpIHtcclxuICAgICAgUHJvZHVjdEZhY2V0cy5zZWFyY2hBbm5vdW5jZWQgPSB0cnVlO1xyXG4gICAgICBjb25zdCByZXN1bHRzID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mYWNldHMtcmVzdWx0c10nKTtcclxuICAgICAgd2l0aFNlYXJjaFVwZGF0ZUV2ZW50KHtcclxuICAgICAgICAvLyBJbCBmb3JtIGRlbGxhIHJpY2VyY2Egw6ggbmVsbCdpbnRlc3RhemlvbmUgZGVsbGEgc2VjdGlvbiwgZnVvcmkgZGEgPHByb2R1Y3QtZmFjZXRzPlxyXG4gICAgICAgIHRhcmdldDogdGhpcy5jbG9zZXN0KCcuc2hvcGlmeS1zZWN0aW9uJyk/LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXNlYXJjaC1mb3JtXScpID8/IHRoaXMuZm9ybSA/PyB0aGlzLFxyXG4gICAgICAgIHBheWxvYWQ6IHRoaXMuZXZlbnRQYXlsb2FkKG5ldyBVUkxTZWFyY2hQYXJhbXMod2luZG93LmxvY2F0aW9uLnNlYXJjaCkpLFxyXG4gICAgICAgIHJ1bjogYXN5bmMgKCkgPT4gTnVtYmVyKHJlc3VsdHM/LmRhdGFzZXQucHJvZHVjdHNDb3VudCA/PyAwKSxcclxuICAgICAgfSkuY2F0Y2goKCkgPT4ge30pO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgZ2V0IGlzU2VhcmNoKCkge1xyXG4gICAgcmV0dXJuIHRoaXMuZGF0YXNldC5yZXN1bHRzVHlwZSA9PT0gJ3NlYXJjaCc7XHJcbiAgfVxyXG5cclxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcclxuICAgIHRoaXMuYWJvcnQ/LmFib3J0KCk7XHJcbiAgICB0aGlzLnJlcXVlc3Q/LmFib3J0KCk7XHJcbiAgICBjbGVhclRpbWVvdXQodGhpcy5wcmljZVRpbWVyKTtcclxuICB9XHJcblxyXG4gIGdldCBmb3JtKCkge1xyXG4gICAgcmV0dXJuIHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZmFjZXRzLWZvcm1dJyk7XHJcbiAgfVxyXG5cclxuICBnZXQgc29ydFNlbGVjdCgpIHtcclxuICAgIHJldHVybiB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1zb3J0XScpO1xyXG4gIH1cclxuXHJcbiAgZ2V0IHBhbmVsKCkge1xyXG4gICAgcmV0dXJuIHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZmFjZXRzLXBhbmVsXScpO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIFBhcmFtZXRyaSAqL1xyXG5cclxuICAvKipcclxuICAgKiBQYXJhbWV0cmkgYXR0dWFsaSBkaSBmaWx0cmkgZSBvcmRpbmFtZW50byAocGFnaW5hIGVzY2x1c2E6IHVuIG51b3ZvIGZpbHRybyByaXBhcnRlIGRhbGxhIHByaW1hKS4gTmVsbGEgcmljZXJjYVxyXG4gICAqIHBhcnRvbm8gZGFpIHBhcmFtZXRyaSBkaSBiYXNlIChkYXRhLWJhc2UtcGFyYW1zOiB0ZXJtaW5pIGUgb3B6aW9uaSksIGFuY2hlIHF1YW5kbyBpIGZpbHRyaSBzb25vIGRpc2F0dGl2YXRpLlxyXG4gICAqL1xyXG4gIGZvcm1QYXJhbXMoKSB7XHJcbiAgICBjb25zdCBwYXJhbXMgPSBuZXcgVVJMU2VhcmNoUGFyYW1zKHRoaXMuZGF0YXNldC5iYXNlUGFyYW1zID8/ICcnKTtcclxuICAgIGNvbnN0IGJhc2VOYW1lcyA9IG5ldyBTZXQocGFyYW1zLmtleXMoKSk7XHJcbiAgICBpZiAodGhpcy5mb3JtKSB7XHJcbiAgICAgIGZvciAoY29uc3QgW25hbWUsIHZhbHVlXSBvZiBuZXcgRm9ybURhdGEodGhpcy5mb3JtKSkge1xyXG4gICAgICAgIC8vIEwnb3JkaW5hbWVudG8gc2kgbGVnZ2UgZGFsbGEgc2VsZWN0IChpbCBjYW1wbyBuYXNjb3N0byBzZXJ2ZSBzb2xvIHNlbnphIEpTKTsgdGVybWluaSBlIG9wemlvbmkgZGVsbGFcclxuICAgICAgICAvLyByaWNlcmNhIHNvbm8gZ2nDoCBuZWkgcGFyYW1ldHJpIGRpIGJhc2VcclxuICAgICAgICBpZiAobmFtZSAhPT0gJ3NvcnRfYnknICYmIHZhbHVlICE9PSAnJyAmJiAhYmFzZU5hbWVzLmhhcyhuYW1lKSkgcGFyYW1zLmFwcGVuZChuYW1lLCB2YWx1ZSk7XHJcbiAgICAgIH1cclxuICAgIH1cclxuICAgIGNvbnN0IHNvcnQgPSB0aGlzLnNvcnRTZWxlY3Q7XHJcbiAgICBpZiAoc29ydCAmJiBzb3J0LnZhbHVlICYmIHNvcnQudmFsdWUgIT09IHNvcnQuZGF0YXNldC5kZWZhdWx0KSBwYXJhbXMuc2V0KCdzb3J0X2J5Jywgc29ydC52YWx1ZSk7XHJcbiAgICBlbHNlIGlmICghc29ydCkge1xyXG4gICAgICBjb25zdCBjdXJyZW50ID0gbmV3IFVSTFNlYXJjaFBhcmFtcyh3aW5kb3cubG9jYXRpb24uc2VhcmNoKS5nZXQoJ3NvcnRfYnknKTtcclxuICAgICAgaWYgKGN1cnJlbnQpIHBhcmFtcy5zZXQoJ3NvcnRfYnknLCBjdXJyZW50KTtcclxuICAgIH1cclxuICAgIHJldHVybiBwYXJhbXM7XHJcbiAgfVxyXG5cclxuICAvKiogUGF5bG9hZCBkaSBzaG9waWZ5OmNvbGxlY3Rpb246dXBkYXRlIG8gc2hvcGlmeTpzZWFyY2g6dXBkYXRlIHBlciBpIHBhcmFtZXRyaSBgcGFyYW1zYC4gKi9cclxuICBldmVudFBheWxvYWQocGFyYW1zKSB7XHJcbiAgICBjb25zdCBwcm9kdWN0RmlsdGVycyA9IHRoaXMucHJvZHVjdEZpbHRlcnMocGFyYW1zKTtcclxuICAgIGlmICh0aGlzLmlzU2VhcmNoKSB7XHJcbiAgICAgIHJldHVybiB7XHJcbiAgICAgICAgc2VhcmNoOiB7XHJcbiAgICAgICAgICBxdWVyeTogcGFyYW1zLmdldCgncScpID8/ICcnLFxyXG4gICAgICAgICAgLi4uKHByb2R1Y3RGaWx0ZXJzLmxlbmd0aCAmJiB7IHByb2R1Y3RGaWx0ZXJzIH0pLFxyXG4gICAgICAgICAgc29ydEtleTogU0VBUkNIX1NPUlRfS0VZU1twYXJhbXMuZ2V0KCdzb3J0X2J5JyldID8/ICdSRUxFVkFOQ0UnLFxyXG4gICAgICAgIH0sXHJcbiAgICAgIH07XHJcbiAgICB9XHJcblxyXG4gICAgY29uc3Qgc29ydEtleSA9IFNPUlRfS0VZU1twYXJhbXMuZ2V0KCdzb3J0X2J5JyldO1xyXG4gICAgcmV0dXJuIHtcclxuICAgICAgY29sbGVjdGlvbjoge1xyXG4gICAgICAgIGlkOiB0aGlzLmRhdGFzZXQuY29sbGVjdGlvbkdpZCA/PyBudWxsLFxyXG4gICAgICAgIGhhbmRsZTogdGhpcy5kYXRhc2V0LmNvbGxlY3Rpb25IYW5kbGUsXHJcbiAgICAgICAgcHJvZHVjdHNDb3VudDogTnVtYmVyKHRoaXMuZGF0YXNldC5jb2xsZWN0aW9uQ291bnQpLFxyXG4gICAgICB9LFxyXG4gICAgICAuLi4ocHJvZHVjdEZpbHRlcnMubGVuZ3RoICYmIHsgcHJvZHVjdEZpbHRlcnMgfSksXHJcbiAgICAgIC4uLihzb3J0S2V5ICYmIHsgc29ydEtleSB9KSxcclxuICAgIH07XHJcbiAgfVxyXG5cclxuICAvKiogUGFyYW1ldHJpIGZpbHRlci4qIOKGkiBQcm9kdWN0RmlsdGVyW10gZGVnbGkgc3RhbmRhcmQgZXZlbnRzIChwcmV6em8gcml1bml0byBpbiB1biBzb2xvIGZpbHRybykuICovXHJcbiAgcHJvZHVjdEZpbHRlcnMocGFyYW1zKSB7XHJcbiAgICBjb25zdCBwcm9kdWN0RmlsdGVycyA9IFtdO1xyXG4gICAgY29uc3QgcHJpY2UgPSB7fTtcclxuICAgIGZvciAoY29uc3QgW25hbWUsIHZhbHVlXSBvZiBwYXJhbXMpIHtcclxuICAgICAgaWYgKG5hbWUgPT09ICdmaWx0ZXIudi5wcmljZS5ndGUnKSBwcmljZS5taW4gPSBOdW1iZXIodmFsdWUpO1xyXG4gICAgICBlbHNlIGlmIChuYW1lID09PSAnZmlsdGVyLnYucHJpY2UubHRlJykgcHJpY2UubWF4ID0gTnVtYmVyKHZhbHVlKTtcclxuICAgICAgZWxzZSBpZiAobmFtZS5zdGFydHNXaXRoKCdmaWx0ZXIuJykpIHtcclxuICAgICAgICBjb25zdCBpbnB1dCA9IHRoaXMuZm9ybT8ucXVlcnlTZWxlY3RvcihgaW5wdXRbbmFtZT1cIiR7Q1NTLmVzY2FwZShuYW1lKX1cIl1bdmFsdWU9XCIke0NTUy5lc2NhcGUodmFsdWUpfVwiXWApO1xyXG4gICAgICAgIGNvbnN0IGZpbHRlciA9IHRvUHJvZHVjdEZpbHRlcihuYW1lLCB2YWx1ZSwgaW5wdXQpO1xyXG4gICAgICAgIGlmIChmaWx0ZXIpIHByb2R1Y3RGaWx0ZXJzLnB1c2goZmlsdGVyKTtcclxuICAgICAgfVxyXG4gICAgfVxyXG4gICAgaWYgKE9iamVjdC5rZXlzKHByaWNlKS5sZW5ndGgpIHByb2R1Y3RGaWx0ZXJzLnB1c2goeyBwcmljZSB9KTtcclxuICAgIHJldHVybiBwcm9kdWN0RmlsdGVycztcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBBZ2dpb3JuYW1lbnRvICovXHJcblxyXG4gIC8qKiBBcHBsaWNhIGkgcGFyYW1ldHJpOiBldmVudG8gc3RhbmRhcmQsIHJpY2hpZXN0YSBkZWxsYSBzZWN0aW9uLCBzb3N0aXR1emlvbmUgZGVsbGUgcGFydGksIFVSTC4gKi9cclxuICB1cGRhdGUocGFyYW1zKSB7XHJcbiAgICBjb25zdCBxdWVyeSA9IHBhcmFtcy50b1N0cmluZygpO1xyXG4gICAgLy8gTmVzc3VuYSBtb2RpZmljYSByZWFsZSAoZXMuIGNoYW5nZSBhbGwndXNjaXRhIGRhbCBwcmV6em8gZ2nDoCBhcHBsaWNhdG8gZG9wbyBsYSBwYXVzYSk6IG5pZW50ZSByaWNoaWVzdGFcclxuICAgIGlmIChzb3J0ZWRRdWVyeShwYXJhbXMpID09PSBzb3J0ZWRRdWVyeShjdXJyZW50UGFyYW1zKCkpKSByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKCk7XHJcbiAgICBjb25zdCB1cmwgPSBgJHt3aW5kb3cubG9jYXRpb24ucGF0aG5hbWV9JHtxdWVyeSA/IGA/JHtxdWVyeX1gIDogJyd9YDtcclxuICAgIGhpc3RvcnkucmVwbGFjZVN0YXRlKHt9LCAnJywgdXJsKTtcclxuXHJcbiAgICBjb25zdCB3aXRoVXBkYXRlRXZlbnQgPSB0aGlzLmlzU2VhcmNoID8gd2l0aFNlYXJjaFVwZGF0ZUV2ZW50IDogd2l0aENvbGxlY3Rpb25VcGRhdGVFdmVudDtcclxuICAgIHJldHVybiB3aXRoVXBkYXRlRXZlbnQoe1xyXG4gICAgICB0YXJnZXQ6IHRoaXMuZm9ybSA/PyB0aGlzLFxyXG4gICAgICBwYXlsb2FkOiB0aGlzLmV2ZW50UGF5bG9hZChwYXJhbXMpLFxyXG4gICAgICBydW46ICgpID0+IHRoaXMucmVuZGVyKHVybCksXHJcbiAgICB9KS5jYXRjaCgoZXJyb3IpID0+IHtcclxuICAgICAgLy8gSW50ZXJyb3R0YSBkYSB1bmEgbW9kaWZpY2Egc3VjY2Vzc2l2YTogY2kgcGVuc2EgcXVlbGxhLiBBbHRyaW1lbnRpIG5hdmlnYXppb25lIGNsYXNzaWNhLCBzZW56YSBudW92YSB2b2NlLlxyXG4gICAgICBpZiAoZXJyb3I/Lm5hbWUgIT09ICdBYm9ydEVycm9yJykgd2luZG93LmxvY2F0aW9uLnJlcGxhY2UodXJsKTtcclxuICAgIH0pO1xyXG4gIH1cclxuXHJcbiAgLyoqIFJpY2hpZWRlIGxhIHNlY3Rpb24gcGVyIGB1cmxgIGUgbGEgYXBwbGljYS4gUmVzdGl0dWlzY2UgaWwgbnVtZXJvIGRpIHByb2RvdHRpIHRyb3ZhdGkuICovXHJcbiAgYXN5bmMgcmVuZGVyKHVybCkge1xyXG4gICAgdGhpcy5yZXF1ZXN0Py5hYm9ydCgpO1xyXG4gICAgY29uc3QgcmVxdWVzdCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcclxuICAgIHRoaXMucmVxdWVzdCA9IHJlcXVlc3Q7XHJcblxyXG4gICAgY29uc3QgcmVzdWx0cyA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZmFjZXRzLXJlc3VsdHNdJyk7XHJcbiAgICByZXN1bHRzPy5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsICd0cnVlJyk7XHJcbiAgICB0cnkge1xyXG4gICAgICBjb25zdCBzZWN0aW9uVXJsID0gbmV3IFVSTCh1cmwsIHdpbmRvdy5sb2NhdGlvbi5vcmlnaW4pO1xyXG4gICAgICBzZWN0aW9uVXJsLnNlYXJjaFBhcmFtcy5zZXQoJ3NlY3Rpb25faWQnLCB0aGlzLnNlY3Rpb25JZCk7XHJcbiAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2goc2VjdGlvblVybCwgeyBzaWduYWw6IHJlcXVlc3Quc2lnbmFsIH0pO1xyXG4gICAgICBpZiAoIXJlc3BvbnNlLm9rKSB0aHJvdyBuZXcgRXJyb3IoYEhUVFAgJHtyZXNwb25zZS5zdGF0dXN9YCk7XHJcbiAgICAgIGNvbnN0IGh0bWwgPSBuZXcgRE9NUGFyc2VyKCkucGFyc2VGcm9tU3RyaW5nKGF3YWl0IHJlc3BvbnNlLnRleHQoKSwgJ3RleHQvaHRtbCcpO1xyXG4gICAgICBpZiAocmVxdWVzdC5zaWduYWwuYWJvcnRlZCkgdGhyb3cgbmV3IERPTUV4Y2VwdGlvbignU3VwZXJhdGEnLCAnQWJvcnRFcnJvcicpO1xyXG4gICAgICB0aGlzLnJlcGxhY2VQYXJ0cyhodG1sKTtcclxuICAgICAgcmV0dXJuIE51bWJlcihodG1sLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1yZXN1bHRzXScpPy5kYXRhc2V0LnByb2R1Y3RzQ291bnQgPz8gMCk7XHJcbiAgICB9IGZpbmFsbHkge1xyXG4gICAgICBpZiAodGhpcy5yZXF1ZXN0ID09PSByZXF1ZXN0KSB7XHJcbiAgICAgICAgdGhpcy5yZXF1ZXN0ID0gbnVsbDtcclxuICAgICAgICB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1yZXN1bHRzXScpPy5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpO1xyXG4gICAgICB9XHJcbiAgICB9XHJcbiAgfVxyXG5cclxuICAvKiogU29zdGl0dWlzY2UgbGUgcGFydGkgW2RhdGEtZmFjZXRzLXBhcnRdIG1hbnRlbmVuZG8gZm9jdXMsIGdydXBwaSBhcGVydGkgZSBzY3JvbGwgZGVsIGNhc3NldHRvLiAqL1xyXG4gIHJlcGxhY2VQYXJ0cyhodG1sKSB7XHJcbiAgICBjb25zdCBmb2N1c2VkSWQgPSBkb2N1bWVudC5hY3RpdmVFbGVtZW50Py5pZDtcclxuICAgIGNvbnN0IG9wZW5Hcm91cHMgPSBuZXcgTWFwKFxyXG4gICAgICBbLi4udGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdkZXRhaWxzW2lkXScpXS5tYXAoKGRldGFpbHMpID0+IFtkZXRhaWxzLmlkLCBkZXRhaWxzLm9wZW5dKSxcclxuICAgICk7XHJcbiAgICBjb25zdCBzY3JvbGxlciA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZmFjZXRzLXNjcm9sbF0nKTtcclxuICAgIGNvbnN0IHNjcm9sbFRvcCA9IHNjcm9sbGVyPy5zY3JvbGxUb3AgPz8gMDtcclxuXHJcbiAgICAvLyBNYW5pZ2xpYSBkZWwgcHJlenpvIHRyYXNjaW5hdGEgaW4gcXVlc3RvIG1vbWVudG86IGkgZmlsdHJpIHNpIGFnZ2lvcm5hbm8gYWwgcmlsYXNjaW8gc3VjY2Vzc2l2byxcclxuICAgIC8vIHNvc3RpdHVpcmxpIG9yYSBpbnRlcnJvbXBlcmViYmUgaWwgdHJhc2NpbmFtZW50b1xyXG4gICAgY29uc3QgZHJhZ2dpbmcgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ3ByaWNlLXJhbmdlW2RhdGEtZHJhZ2dpbmddJyk7XHJcbiAgICBmb3IgKGNvbnN0IG5leHQgb2YgaHRtbC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1mYWNldHMtcGFydF0nKSkge1xyXG4gICAgICBjb25zdCBjdXJyZW50ID0gdGhpcy5xdWVyeVNlbGVjdG9yKGBbZGF0YS1mYWNldHMtcGFydD1cIiR7bmV4dC5kYXRhc2V0LmZhY2V0c1BhcnR9XCJdYCk7XHJcbiAgICAgIGlmICghY3VycmVudCB8fCAoZHJhZ2dpbmcgJiYgY3VycmVudC5jb250YWlucyhkcmFnZ2luZykpKSBjb250aW51ZTtcclxuICAgICAgY3VycmVudC5yZXBsYWNlV2l0aChkb2N1bWVudC5pbXBvcnROb2RlKG5leHQsIHRydWUpKTtcclxuICAgIH1cclxuXHJcbiAgICAvLyBHcnVwcGk6IGxvIHN0YXRvIHNjZWx0byBkYWxsJ3V0ZW50ZSB2aW5jZSBzdSBxdWVsbG8gcHJlZGVmaW5pdG8gZGVsIHNlcnZlclxyXG4gICAgZm9yIChjb25zdCBbaWQsIG9wZW5dIG9mIG9wZW5Hcm91cHMpIHtcclxuICAgICAgY29uc3QgZGV0YWlscyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcclxuICAgICAgaWYgKGRldGFpbHMpIGRldGFpbHMub3BlbiA9IG9wZW47XHJcbiAgICB9XHJcbiAgICBjb25zdCBuZXdTY3JvbGxlciA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZmFjZXRzLXNjcm9sbF0nKTtcclxuICAgIGlmIChuZXdTY3JvbGxlcikgbmV3U2Nyb2xsZXIuc2Nyb2xsVG9wID0gc2Nyb2xsVG9wO1xyXG4gICAgaWYgKGZvY3VzZWRJZCAmJiB0aGlzLmNvbnRhaW5zKGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGZvY3VzZWRJZCkpKSB7XHJcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGZvY3VzZWRJZCkuZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xyXG4gICAgfVxyXG5cclxuICAgIGNvbnN0IHJlc3VsdHMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1yZXN1bHRzXScpO1xyXG4gICAgaWYgKHJlc3VsdHMgJiYgIXJlZHVjZWRNb3Rpb24ubWF0Y2hlcykge1xyXG4gICAgICByZXN1bHRzLmFuaW1hdGUoW3sgb3BhY2l0eTogMCB9LCB7IG9wYWNpdHk6IDEgfV0sIHsgZHVyYXRpb246IDI1MCwgZWFzaW5nOiAnY3ViaWMtYmV6aWVyKDAuMjIsIDEsIDAuMzYsIDEpJyB9KTtcclxuICAgIH1cclxuICAgIC8vIEltbWFnaW5pIGRlbGxlIGNhcmQgZGlmZmVyaXRlIChkYXRhLWRlZmVycmVkLXJvb3QpOiBsYSBTZWN0aW9uIFJlbmRlcmluZyBsZSBtYW5kYSBuZWwgPG5vc2NyaXB0PlxuICAgIGlmIChyZXN1bHRzKSBpbml0RGVmZXJyZWRNZWRpYShyZXN1bHRzKTtcbiAgICAvLyBDYXJkIGRlaSBudW92aSByaXN1bHRhdGk6IHF1ZWxsZSBpbiB2aXN0YSByZXN0YW5vIGZlcm1lLCBsZSBhbHRyZSBjb21wYWlvbm8gYWxsbyBzY3JvbGwgKGFuaW1hdGlvbnMuanMpXG4gICAgaWYgKHJlc3VsdHM/LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWFuaW1hdGUtc2Nyb2xsXScpKSB7XG4gICAgICBpbXBvcnQoJ0Avc2NyaXB0cy9hbmltYXRpb25zLmpzJykudGhlbigoeyBpbml0QW5pbWF0aW9ucyB9KSA9PiBpbml0QW5pbWF0aW9ucyhyZXN1bHRzKSk7XG4gICAgfVxuICAgIC8vIENhcmQgY29uIGlsIHNlbGV0dG9yZSBjb2xvcmUgYXJyaXZhdGUgY29uIGkgbnVvdmkgcmlzdWx0YXRpOiBpbCBKUyBzaSBzY2FyaWNhIHNvbG8gc2Ugc2Vydm9ub1xyXG4gICAgaWYgKHJlc3VsdHM/LnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtY2FyZCBbZGF0YS1jYXJkLXN3YXRjaGVzXScpKSBpbXBvcnQoJ0Avc2NyaXB0cy9wcm9kdWN0LWNhcmQuanMnKTtcclxuXHJcbiAgICBjb25zdCBzdGF0dXMgPSB0aGlzLnBhcmVudEVsZW1lbnQ/LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1zdGF0dXNdJyk7XHJcbiAgICBjb25zdCBjb3VudCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZmFjZXRzLXBhcnQ9XCJjb3VudFwiXScpO1xyXG4gICAgaWYgKHN0YXR1cyAmJiBjb3VudCkgc3RhdHVzLnRleHRDb250ZW50ID0gY291bnQudGV4dENvbnRlbnQudHJpbSgpO1xyXG4gICAgLy8gSWwgbGluayB1c2F0byAoY2hpcCwgXCJDYW5jZWxsYSB0dXR0b1wiLCBcIlJpbXVvdmlcIiBkaSB1biBncnVwcG8pIG5vbiBlc2lzdGUgcGnDuTogaWwgZm9jdXMgdmEgYWwgdGl0b2xvIGRlbFxyXG4gICAgLy8gZ3J1cHBvIG8gYWwgY29udGVnZ2lvIGRlaSByaXN1bHRhdGlcclxuICAgIGlmICh0aGlzLmZvY3VzQWZ0ZXJVcGRhdGUpIHtcclxuICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5mb2N1c0FmdGVyVXBkYXRlID09PSAnY291bnQnID8gY291bnQgOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCh0aGlzLmZvY3VzQWZ0ZXJVcGRhdGUpO1xyXG4gICAgICB0aGlzLmZvY3VzQWZ0ZXJVcGRhdGUgPSBudWxsO1xyXG4gICAgICAodGFyZ2V0ID8/IGNvdW50KT8uZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgLyoqXHJcbiAgICogQ2FtcG8gcHJlenpvOiBzZSBsJ2ltcG9ydG8gbm9uIMOoIHZhbGlkbyBtb3N0cmEgaWwgbWVzc2FnZ2lvIGRlbCBncnVwcG8sIGNvbGxlZ2F0byBjb24gYXJpYS1kZXNjcmliZWRieSwgZVxyXG4gICAqIGltcG9zdGEgYXJpYS1pbnZhbGlkLiBSZXN0aXR1aXNjZSB0cnVlIHNlIGlsIGNhbXBvIMOoIHZhbGlkby5cclxuICAgKi9cclxuICB2YWxpZGF0ZVByaWNlKGZpZWxkKSB7XHJcbiAgICBjb25zdCBmaWVsZHNldCA9IGZpZWxkLmNsb3Nlc3QoJ1tkYXRhLWZhY2V0cy1wcmljZV0nKTtcclxuICAgIGNvbnN0IGVycm9yID0gZmllbGRzZXQ/LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXByaWNlLWVycm9yXScpO1xyXG4gICAgbGV0IGFueUludmFsaWQgPSBmYWxzZTtcclxuICAgIGZvciAoY29uc3QgaW5wdXQgb2YgZmllbGRzZXQ/LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXByaWNlLWlucHV0XScpID8/IFtdKSB7XHJcbiAgICAgIGNvbnN0IGludmFsaWQgPSAhaW5wdXQuY2hlY2tWYWxpZGl0eSgpO1xyXG4gICAgICBhbnlJbnZhbGlkIHx8PSBpbnZhbGlkO1xyXG4gICAgICBpZiAoaW52YWxpZCkgaW5wdXQuc2V0QXR0cmlidXRlKCdhcmlhLWludmFsaWQnLCAndHJ1ZScpO1xyXG4gICAgICBlbHNlIGlucHV0LnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1pbnZhbGlkJyk7XHJcbiAgICAgIGlmIChlcnJvcikge1xyXG4gICAgICAgIGlmIChpbnZhbGlkKSBpbnB1dC5zZXRBdHRyaWJ1dGUoJ2FyaWEtZGVzY3JpYmVkYnknLCBlcnJvci5pZCk7XHJcbiAgICAgICAgZWxzZSBpbnB1dC5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtZGVzY3JpYmVkYnknKTtcclxuICAgICAgfVxyXG4gICAgfVxyXG4gICAgaWYgKGVycm9yKSBlcnJvci5oaWRkZW4gPSAhYW55SW52YWxpZDtcclxuICAgIHJldHVybiBmaWVsZC5jaGVja1ZhbGlkaXR5KCk7XHJcbiAgfVxyXG5cclxuICBjbG9zZURyYXdlcigpIHtcclxuICAgIGNvbnN0IHBhbmVsID0gdGhpcy5wYW5lbDtcclxuICAgIGlmIChwYW5lbD8ubWF0Y2hlcygnOnBvcG92ZXItb3BlbicpKSBwYW5lbC5oaWRlUG9wb3ZlcigpO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEV2ZW50aSAqL1xyXG5cclxuICBvbkNoYW5nZSA9IChldmVudCkgPT4ge1xyXG4gICAgY29uc3QgdGFyZ2V0ID0gZXZlbnQudGFyZ2V0O1xyXG4gICAgaWYgKHRhcmdldC5tYXRjaGVzKCdbZGF0YS1mYWNldHMtc29ydF0nKSkge1xyXG4gICAgICB0aGlzLnVwZGF0ZSh0aGlzLmZvcm1QYXJhbXMoKSk7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuICAgIGlmICghdGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWZhY2V0cy1mb3JtXScpKSByZXR1cm47XHJcbiAgICBpZiAodGFyZ2V0Lm1hdGNoZXMoJ3ByaWNlLXJhbmdlJykpIHtcclxuICAgICAgLy8gUmlsYXNjaW8gZGVsbGEgbWFuaWdsaWEgKG8gdGFzdG8pOiByaXN1bHRhdGkgYWdnaW9ybmF0aSBzdWJpdG9cclxuICAgICAgY2xlYXJUaW1lb3V0KHRoaXMucHJpY2VUaW1lcik7XHJcbiAgICAgIHN5bmNGcm9tUHJpY2VSYW5nZSh0YXJnZXQpO1xyXG4gICAgfSBlbHNlIGlmICh0YXJnZXQudHlwZSA9PT0gJ251bWJlcicpIHtcclxuICAgICAgY2xlYXJUaW1lb3V0KHRoaXMucHJpY2VUaW1lcik7XHJcbiAgICAgIGlmICghdGhpcy52YWxpZGF0ZVByaWNlKHRhcmdldCkpIHJldHVybjtcclxuICAgIH1cclxuICAgIHRoaXMudXBkYXRlKHRoaXMuZm9ybVBhcmFtcygpKTtcclxuICB9O1xyXG5cclxuICAvKipcclxuICAgKiBQcmV6em86IGxvIHNsaWRlciBzZWd1ZSBpIGNhbXBpIGUgdmljZXZlcnNhIG1lbnRyZSBzaSB0cmFzY2luYSBvIHNpIGRpZ2l0YTsgaSByaXN1bHRhdGkgc2kgYWdnaW9ybmFubyBhbFxyXG4gICAqIHJpbGFzY2lvIGRlbGxhIG1hbmlnbGlhIChjaGFuZ2UpIG8gZG9wbyB1bmEgcGF1c2EgbmVsbGEgZGlnaXRhemlvbmUgKGNoYW5nZSBkZWkgY2FtcGkgYXJyaXZhIHNvbG8gdXNjZW5kbykuXHJcbiAgICovXHJcbiAgb25JbnB1dCA9IChldmVudCkgPT4ge1xyXG4gICAgY29uc3QgdGFyZ2V0ID0gZXZlbnQudGFyZ2V0O1xyXG4gICAgaWYgKCF0YXJnZXQuY2xvc2VzdCgnW2RhdGEtZmFjZXRzLWZvcm1dJykpIHJldHVybjtcclxuICAgIGlmICh0YXJnZXQubWF0Y2hlcygncHJpY2UtcmFuZ2UnKSkge1xyXG4gICAgICBzeW5jRnJvbVByaWNlUmFuZ2UodGFyZ2V0KTtcclxuICAgICAgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgaWYgKHRhcmdldC50eXBlICE9PSAnbnVtYmVyJykgcmV0dXJuO1xyXG4gICAgc3luY1RvUHJpY2VSYW5nZSh0YXJnZXQpO1xyXG4gICAgY2xlYXJUaW1lb3V0KHRoaXMucHJpY2VUaW1lcik7XHJcbiAgICB0aGlzLnByaWNlVGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcclxuICAgICAgaWYgKHRoaXMudmFsaWRhdGVQcmljZSh0YXJnZXQpKSB0aGlzLnVwZGF0ZSh0aGlzLmZvcm1QYXJhbXMoKSk7XHJcbiAgICB9LCBQUklDRV9ERUxBWSk7XHJcbiAgfTtcclxuXHJcbiAgLyoqIFwiTW9zdHJhIE4gcHJvZG90dGlcIiBkZWwgY2Fzc2V0dG8gKGUgXCJBcHBsaWNhXCIgc2VuemEgSlMpOiBpIHJpc3VsdGF0aSBzb25vIGdpw6AgYWdnaW9ybmF0aSwgc2kgY2hpdWRlLiAqL1xyXG4gIG9uU3VibWl0ID0gKGV2ZW50KSA9PiB7XHJcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgY2xlYXJUaW1lb3V0KHRoaXMucHJpY2VUaW1lcik7XHJcbiAgICBpZiAoZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJ1tkYXRhLWZhY2V0cy1zb3J0LWZvcm1dJykpIHtcclxuICAgICAgdGhpcy51cGRhdGUodGhpcy5mb3JtUGFyYW1zKCkpO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcbiAgICB0aGlzLnVwZGF0ZSh0aGlzLmZvcm1QYXJhbXMoKSk7XHJcbiAgICAvLyBDYXNzZXR0byAoc290dG8gaSA5OTBweCk6IHNpIGNoaXVkZSBlIHNpIHRvcm5hIGFpIHJpc3VsdGF0aSwgZ2nDoCBhZ2dpb3JuYXRpIG1lbnRyZSBzaSBzY2VnbGlldmFcclxuICAgIGlmICh0aGlzLnBhbmVsPy5tYXRjaGVzKCc6cG9wb3Zlci1vcGVuJykpIHtcclxuICAgICAgdGhpcy5jbG9zZURyYXdlcigpO1xyXG4gICAgICB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1yZXN1bHRzXScpPy5zY3JvbGxJbnRvVmlldyh7IGJlaGF2aW9yOiByZWR1Y2VkTW90aW9uLm1hdGNoZXMgPyAnYXV0bycgOiAnc21vb3RoJywgYmxvY2s6ICdzdGFydCcgfSk7XHJcbiAgICB9XHJcbiAgfTtcclxuXHJcbiAgb25DbGljayA9IChldmVudCkgPT4ge1xyXG4gICAgY29uc3QgbGluayA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdhW2RhdGEtZmFjZXRzLWxpbmtdJyk7XHJcbiAgICBpZiAobGluayAmJiAhZXZlbnQubWV0YUtleSAmJiAhZXZlbnQuY3RybEtleSAmJiAhZXZlbnQuc2hpZnRLZXkgJiYgZXZlbnQuYnV0dG9uID09PSAwKSB7XHJcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgIGNvbnN0IHBhcmFtcyA9IG5ldyBVUkwobGluay5ocmVmLCB3aW5kb3cubG9jYXRpb24ub3JpZ2luKS5zZWFyY2hQYXJhbXM7XHJcbiAgICAgIHBhcmFtcy5kZWxldGUoJ3BhZ2UnKTtcclxuICAgICAgLy8gSWwgbGluayBzcGFyaXNjZSBjb24gbCdhZ2dpb3JuYW1lbnRvOiBcIlJpbXVvdmlcIiBkaSB1biBncnVwcG8g4oaSIHRpdG9sbyBkZWwgZ3J1cHBvOyBjaGlwIGUgc3RhdG8gdnVvdG8g4oaSXHJcbiAgICAgIC8vIGNvbnRlZ2dpbyBkZWkgcmlzdWx0YXRpOyBcIkNhbmNlbGxhIHR1dHRvXCIgbmVsIGNhc3NldHRvIOKGkiBcIk1vc3RyYSBOIHByb2RvdHRpXCIsIGNvc8OsIHNpIHJlc3RhIG5lbCBwYW5uZWxsb1xyXG4gICAgICBjb25zdCBncm91cCA9IGxpbmsuY2xvc2VzdCgnZGV0YWlsc1tkYXRhLWZhY2V0LWdyb3VwXScpO1xyXG4gICAgICBpZiAoZ3JvdXApIHRoaXMuZm9jdXNBZnRlclVwZGF0ZSA9IGAke2dyb3VwLmlkfS1zdW1tYXJ5YDtcclxuICAgICAgZWxzZSBpZiAobGluay5jbG9zZXN0KCdbZGF0YS1mYWNldHMtcGFydD1cImFjdGl2ZVwiXSwgW2RhdGEtZmFjZXRzLXJlc3VsdHNdJykpIHRoaXMuZm9jdXNBZnRlclVwZGF0ZSA9ICdjb3VudCc7XHJcbiAgICAgIGVsc2UgaWYgKGxpbmsuY2xvc2VzdCgnW2RhdGEtZmFjZXRzLXBhcnQ9XCJjbGVhclwiXScpKSB0aGlzLmZvY3VzQWZ0ZXJVcGRhdGUgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1zdWJtaXRdJyk/LmlkO1xyXG4gICAgICB0aGlzLnVwZGF0ZShwYXJhbXMpO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcblxyXG4gICAgY29uc3QgdHJpZ2dlciA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdbZGF0YS1xdWljay12aWV3LXVybF0nKTtcclxuICAgIGlmICghdHJpZ2dlcikgcmV0dXJuO1xyXG4gICAgLy8gcXVpY2stdmlldy5qcyBhcnJpdmEgYSBwYWdpbmEgY2FyaWNhdGEgKHNuaXBwZXRzL3F1aWNrLXZpZXcubGlxdWlkLCB3aGVuOiAnaWRsZScpOiBwcmltYSBzaSBhcHJlIGxhIHBhZ2luYVxyXG4gICAgLy8gcHJvZG90dG8sIGNvbWUgc2VuemEgSlMsIGludmVjZSBkaSB1biBjbGljIGNoZSBub24gZmEgbnVsbGFcclxuICAgIGlmICghdGhpcy5xdWlja1ZpZXcpIHtcclxuICAgICAgd2luZG93LmxvY2F0aW9uLmFzc2lnbih0cmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsKTtcclxuICAgICAgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgdGhpcy5xdWlja1ZpZXcuc2hvdyh7XHJcbiAgICAgIHVybDogdHJpZ2dlci5kYXRhc2V0LnF1aWNrVmlld1VybCxcclxuICAgICAgb3JpZ2luOiB0cmlnZ2VyLmNsb3Nlc3QoJ3Byb2R1Y3QtY2FyZCcpPy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1jYXJkLW1lZGlhXScpLFxyXG4gICAgICBsYWJlbDogdHJpZ2dlci5nZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnKSxcclxuICAgIH0pO1xyXG4gIH07XHJcblxyXG4gIC8qKiBQdW50YXRvcmUgbyBmb2N1cyBzdSB1bmEgY2FyZDogaWwgY29udGVudXRvIGRlbGwnYW50ZXByaW1hIHJhcGlkYSBwYXJ0ZSBpbiBhbnRpY2lwby4gKi9cclxuICBvbkludGVudCA9IChldmVudCkgPT4ge1xyXG4gICAgY29uc3QgdHJpZ2dlciA9IGV2ZW50LnRhcmdldC5jbG9zZXN0Py4oJ1tkYXRhLXF1aWNrLXZpZXctdXJsXScpO1xyXG4gICAgaWYgKHRyaWdnZXIpIHRoaXMucXVpY2tWaWV3Py5wcmVmZXRjaCh0cmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsKTtcclxuICB9O1xyXG5cclxuICAvKiogQmFycmEgb3JpenpvbnRhbGUgKGRhIDk5MHB4KTogRXNjIGNoaXVkZSBsYSB0ZW5kaW5hIGFwZXJ0YSBlIHJpcG9ydGEgaWwgZm9jdXMgc3VsIHN1byB0aXRvbG8uICovXHJcbiAgb25LZXlEb3duID0gKGV2ZW50KSA9PiB7XHJcbiAgICAvLyBDYXNzZXR0byBkZWkgZmlsdHJpIGFwZXJ0byAoc290dG8gaSA5OTBweCk6IFRhYiBnaXJhIGRlbnRybyBpbCBwYW5uZWxsbyBpbnZlY2UgZGkgZmluaXJlIHNvdHRvIGlsIHZlbG9cclxuICAgIGlmIChldmVudC5rZXkgPT09ICdUYWInICYmIHRoaXMucGFuZWw/Lm1hdGNoZXMoJzpwb3BvdmVyLW9wZW4nKSkge1xyXG4gICAgICB3cmFwRm9jdXMoZXZlbnQsIHRoaXMucGFuZWwpO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcbiAgICBpZiAoZXZlbnQua2V5ICE9PSAnRXNjYXBlJyB8fCAhdGhpcy5pc1Rvb2xiYXIpIHJldHVybjtcclxuICAgIGNvbnN0IGRldGFpbHMgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnZGV0YWlsc1tkYXRhLWZhY2V0LWdyb3VwXVtvcGVuXScpO1xyXG4gICAgaWYgKCFkZXRhaWxzKSByZXR1cm47XHJcbiAgICBkZXRhaWxzLm9wZW4gPSBmYWxzZTtcclxuICAgIGRldGFpbHMucXVlcnlTZWxlY3Rvcignc3VtbWFyeScpPy5mb2N1cygpO1xyXG4gIH07XHJcblxyXG4gIC8qKiBCYXJyYSBvcml6em9udGFsZSAoZGEgOTkwcHgpOiBpbCBjbGljIGZ1b3JpIGNoaXVkZSBsYSB0ZW5kaW5hIGFwZXJ0YS4gKi9cclxuICBvbkRvY3VtZW50Q2xpY2sgPSAoZXZlbnQpID0+IHtcclxuICAgIGlmICghdGhpcy5pc1Rvb2xiYXIpIHJldHVybjtcclxuICAgIGZvciAoY29uc3QgZGV0YWlscyBvZiB0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ2RldGFpbHNbZGF0YS1mYWNldC1ncm91cF1bb3Blbl0nKSkge1xyXG4gICAgICBpZiAoIWRldGFpbHMuY29udGFpbnMoZXZlbnQudGFyZ2V0KSkgZGV0YWlscy5vcGVuID0gZmFsc2U7XHJcbiAgICB9XHJcbiAgfTtcclxuXHJcbiAgb25Qb3BTdGF0ZSA9ICgpID0+IHtcclxuICAgIC8vIEluZGlldHJvL2F2YW50aSBkZW50cm8gbGEgcGFnaW5hIChpIGZpbHRyaSBub24gY3JlYW5vIHZvY2ksIHVuJ2FuY29yYSBzw6wpOiByaXN1bHRhdGkgY29tZSBuZWxsJ1VSTCwgc2VuemEgZXZlbnRvXHJcbiAgICB0aGlzLnJlbmRlcih3aW5kb3cubG9jYXRpb24uaHJlZikuY2F0Y2goKGVycm9yKSA9PiB7XHJcbiAgICAgIGlmIChlcnJvcj8ubmFtZSAhPT0gJ0Fib3J0RXJyb3InKSB3aW5kb3cubG9jYXRpb24ucmVsb2FkKCk7XHJcbiAgICB9KTtcclxuICB9O1xyXG5cclxuICBnZXQgaXNUb29sYmFyKCkge1xyXG4gICAgcmV0dXJuIHRoaXMuZGF0YXNldC5sYXlvdXQgPT09ICd0b29sYmFyJyAmJiBkZXNrdG9wLm1hdGNoZXM7XHJcbiAgfVxyXG5cclxuICAvKiogPHF1aWNrLXZpZXc+IGRlbGxhIHNlY3Rpb24sIHF1YW5kbyBkZWZpbml0byAocXVpY2stdmlldy5qcyBzaSBjYXJpY2EgYSBwYXJ0ZSkuICovXHJcbiAgZ2V0IHF1aWNrVmlldygpIHtcclxuICAgIGNvbnN0IGVsZW1lbnQgPSB0aGlzLmRhdGFzZXQucXVpY2tWaWV3ICYmIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKHRoaXMuZGF0YXNldC5xdWlja1ZpZXcpO1xyXG4gICAgcmV0dXJuIGVsZW1lbnQgJiYgdHlwZW9mIGVsZW1lbnQuc2hvdyA9PT0gJ2Z1bmN0aW9uJyA/IGVsZW1lbnQgOiBudWxsO1xyXG4gIH1cclxufVxyXG5cclxuaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ3Byb2R1Y3QtZmFjZXRzJykpIHtcclxuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ3Byb2R1Y3QtZmFjZXRzJywgUHJvZHVjdEZhY2V0cyk7XHJcbn1cclxuIl0sImZpbGUiOiJjb2xsZWN0aW9uLmg5djJQOW1sLmpzIn0=