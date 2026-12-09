const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./animations.Bver1e_w.js","./animate-style.fRmUAMjm.js","./resolve-elements.BqurfTi0.js","./linear.Dj-FxXQr.js","./stagger.Cs6MVgXF.js","./product-card.CA7S01Fp.js","./standard-events.CZItH84p.js","./preload-helper.DDTdSCVL.js"])))=>i.map(i=>d[i]);
import { i as withCollectionUpdateEvent, o as withSearchUpdateEvent } from "./standard-events.CZItH84p.js";
import { i as wrapFocus, t as initDeferredMedia } from "./deferred-scripts.eGFkxumy.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/scripts/price-range.js
/**
* <price-range>: slider del prezzo a due maniglie (snippets/facets-panel.liquid), pattern WAI-ARIA Multi-Thumb
* Slider. I limiti ARIA di ogni maniglia seguono l'altra, così non si incrociano; --range-min/--range-max calcolate
* anche dal Liquid (nessun salto all'avvio).
* API: eventi input (a ogni spostamento) e change (a fine spostamento), `values` { min, max },
* setValues(min, max) senza eventi, data-dragging durante il trascinamento.
*/
var formatters = /* @__PURE__ */ new Map();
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
	/** Senza eventi (es. importi digitati nei campi Da/A). */
	setValues(min, max) {
		this.current.max = clamp(Math.ceil(max), 0, this.limit);
		this.current.min = clamp(Math.floor(min), 0, this.current.max);
		this.render();
	}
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
	valueAt(clientX) {
		const rect = this.track.getBoundingClientRect();
		return (rect.width ? clamp((clientX - rect.left) / rect.width, 0, 1) : 0) * this.limit;
	}
	/** Con le maniglie sovrapposte, quella nella direzione del movimento. */
	nearest(value) {
		const { min, max } = this.current;
		if (min === max) return value > max ? "max" : "min";
		return Math.abs(value - min) <= Math.abs(value - max) ? "min" : "max";
	}
	/** L'ultima usata resta sopra: sovrapposte, si può sempre riprenderla. */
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
* Filtri e ordinamento di collezione e ricerca: <product-facets> (main-collection, main-search con
* data-results-type="search"). Senza JS funzionano con form GET e link; con JS ogni modifica sostituisce le parti
* [data-facets-part] via Section Rendering API (id stabili: focus, gruppi aperti e scroll restano).
* URL con replaceState: i filtri non creano voci nella cronologia (scelta dell'utente).
* shopify:search:update anche all'arrivo con una ricerca nuova, non con indietro/ricarica/cambio pagina.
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
function isNewSearchNavigation() {
	const navigation = performance.getEntriesByType?.("navigation")[0];
	const page = Number(new URLSearchParams(window.location.search).get("page") ?? 1);
	return navigation?.type === "navigate" && page <= 1 && !window.Shopify?.designMode;
}
/** Senza la pagina: un nuovo filtro riparte dalla prima. */
function currentParams() {
	const params = new URLSearchParams(window.location.search);
	params.delete("page");
	return params;
}
function sortedQuery(params) {
	const copy = new URLSearchParams(params);
	copy.sort();
	return copy.toString();
}
/** A un estremo il campo resta vuoto: nessun limite su quel lato. */
function syncFromPriceRange(range) {
	const fieldset = range.closest("[data-facets-price]");
	const { min, max } = range.values;
	const minField = fieldset?.querySelector("[data-price-input=\"min\"]");
	const maxField = fieldset?.querySelector("[data-price-input=\"max\"]");
	if (minField) minField.value = min > 0 ? String(min) : "";
	if (maxField) maxField.value = max < Number(range.dataset.max) ? String(max) : "";
}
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
/** Parametro filter.* → ProductFilter degli standard events (campi della Storefront API). */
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
	/** Nella ricerca si parte da data-base-params (termini e opzioni), anche con i filtri disattivati. */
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
	/** Il prezzo è un solo filtro con min e max. */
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
	/** Restituisce il numero di prodotti trovati. */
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
			const { initAnimations } = await import("./animations.Bver1e_w.js");
			return { initAnimations };
		}, __vite__mapDeps([0,1,2,3,4]), import.meta.url).then(({ initAnimations }) => initAnimations(results));
		if (results?.querySelector("product-card :is([data-card-swatches], [data-quick-add-form])")) __vitePreload(() => import("./product-card.CA7S01Fp.js"), __vite__mapDeps([5,6,7]), import.meta.url);
		const status = this.parentElement?.querySelector("[data-facets-status]");
		const count = this.querySelector("[data-facets-part=\"count\"]");
		if (status && count) status.textContent = count.textContent.trim();
		if (this.focusAfterUpdate) {
			const target = this.focusAfterUpdate === "count" ? count : document.getElementById(this.focusAfterUpdate);
			this.focusAfterUpdate = null;
			(target ?? count)?.focus({ preventScroll: true });
		}
	}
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
	/** Il change dei campi prezzo arriva solo uscendo: i risultati si aggiornano dopo una pausa. */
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
	/** "Mostra N prodotti" del cassetto: i risultati sono già aggiornati, si chiude e si torna lì. */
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
	onIntent = (event) => {
		const trigger = event.target.closest?.("[data-quick-view-url]");
		if (trigger) this.quickView?.prefetch(trigger.dataset.quickViewUrl);
	};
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
	/** Null finché quick-view.js (caricato a parte) non lo definisce. */
	get quickView() {
		const element = this.dataset.quickView && document.getElementById(this.dataset.quickView);
		return element && typeof element.show === "function" ? element : null;
	}
};
if (!customElements.get("product-facets")) customElements.define("product-facets", ProductFacets);


//# sourceMappingURL=data:application/json;base64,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TSxNQUFNLEdBQUcsUUFBUSxPQUFPO0NBRXhEO0NBRUEsbUJBQW1CO0VBRWpCLEtBQUssT0FBTyxPQUFPLFNBQVMsSUFBSSxDQUFDLENBQUMsT0FBTyxVQUFVO0dBQ2pELElBQUksT0FBTyxTQUFTLGNBQWMsT0FBTyxTQUFTLE9BQU87RUFDM0QsQ0FBQztDQUNIO0NBRUEsSUFBSSxZQUFZO0VBQ2QsT0FBTyxLQUFLLFFBQVEsV0FBVyxhQUFhLFFBQVE7Q0FDdEQ7O0NBR0EsSUFBSSxZQUFZO0VBQ2QsTUFBTSxVQUFVLEtBQUssUUFBUSxhQUFhLFNBQVMsZUFBZSxLQUFLLFFBQVEsU0FBUztFQUN4RixPQUFPLFdBQVcsT0FBTyxRQUFRLFNBQVMsYUFBYSxVQUFVO0NBQ25FO0FBQ0Y7QUFFQSxJQUFJLENBQUMsZUFBZSxJQUFJLGdCQUFnQixHQUN0QyxlQUFlLE9BQU8sa0JBQWtCLGFBQWEiLCJuYW1lcyI6W10sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL3NjcmlwdHMvcHJpY2UtcmFuZ2UuanMiLCIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9jb2xsZWN0aW9uLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogPHByaWNlLXJhbmdlPjogc2xpZGVyIGRlbCBwcmV6em8gYSBkdWUgbWFuaWdsaWUgKHNuaXBwZXRzL2ZhY2V0cy1wYW5lbC5saXF1aWQpLCBwYXR0ZXJuIFdBSS1BUklBIE11bHRpLVRodW1iXG4gKiBTbGlkZXIuIEkgbGltaXRpIEFSSUEgZGkgb2duaSBtYW5pZ2xpYSBzZWd1b25vIGwnYWx0cmEsIGNvc8OsIG5vbiBzaSBpbmNyb2NpYW5vOyAtLXJhbmdlLW1pbi8tLXJhbmdlLW1heCBjYWxjb2xhdGVcbiAqIGFuY2hlIGRhbCBMaXF1aWQgKG5lc3N1biBzYWx0byBhbGwnYXZ2aW8pLlxuICogQVBJOiBldmVudGkgaW5wdXQgKGEgb2duaSBzcG9zdGFtZW50bykgZSBjaGFuZ2UgKGEgZmluZSBzcG9zdGFtZW50byksIGB2YWx1ZXNgIHsgbWluLCBtYXggfSxcbiAqIHNldFZhbHVlcyhtaW4sIG1heCkgc2VuemEgZXZlbnRpLCBkYXRhLWRyYWdnaW5nIGR1cmFudGUgaWwgdHJhc2NpbmFtZW50by5cbiAqL1xuXG5jb25zdCBmb3JtYXR0ZXJzID0gbmV3IE1hcCgpO1xuXG5mdW5jdGlvbiBmb3JtYXRQcmljZSh2YWx1ZSwgY3VycmVuY3kpIHtcbiAgaWYgKCFmb3JtYXR0ZXJzLmhhcyhjdXJyZW5jeSkpIHtcbiAgICBsZXQgZm9ybWF0dGVyID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgZm9ybWF0dGVyID0gbmV3IEludGwuTnVtYmVyRm9ybWF0KGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5sYW5nIHx8IHVuZGVmaW5lZCwge1xuICAgICAgICBzdHlsZTogJ2N1cnJlbmN5JyxcbiAgICAgICAgY3VycmVuY3ksXG4gICAgICAgIG1heGltdW1GcmFjdGlvbkRpZ2l0czogMCxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gVmFsdXRhIG5vbiByaWNvbm9zY2l1dGEgZGEgSW50bDogc29sbyBpbCBudW1lcm9cbiAgICB9XG4gICAgZm9ybWF0dGVycy5zZXQoY3VycmVuY3ksIGZvcm1hdHRlcik7XG4gIH1cbiAgcmV0dXJuIGZvcm1hdHRlcnMuZ2V0KGN1cnJlbmN5KT8uZm9ybWF0KHZhbHVlKSA/PyBTdHJpbmcodmFsdWUpO1xufVxuXG5jb25zdCBjbGFtcCA9ICh2YWx1ZSwgbWluLCBtYXgpID0+IE1hdGgubWluKG1heCwgTWF0aC5tYXgobWluLCB2YWx1ZSkpO1xuXG5jbGFzcyBQcmljZVJhbmdlIGV4dGVuZHMgSFRNTEVsZW1lbnQge1xuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLnRyYWNrID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wcmljZS1yYW5nZS10cmFja10nKTtcbiAgICB0aGlzLnRodW1icyA9IHtcbiAgICAgIG1pbjogdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS10aHVtYj1cIm1pblwiXScpLFxuICAgICAgbWF4OiB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRodW1iPVwibWF4XCJdJyksXG4gICAgfTtcbiAgICBpZiAoIXRoaXMudHJhY2sgfHwgIXRoaXMudGh1bWJzLm1pbiB8fCAhdGhpcy50aHVtYnMubWF4KSByZXR1cm47XG5cbiAgICB0aGlzLmxpbWl0ID0gTnVtYmVyKHRoaXMuZGF0YXNldC5tYXgpIHx8IDA7XG4gICAgdGhpcy5jdXJyZW50ID0ge1xuICAgICAgbWluOiBOdW1iZXIodGhpcy50aHVtYnMubWluLmdldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZW5vdycpKSB8fCAwLFxuICAgICAgbWF4OiBOdW1iZXIodGhpcy50aHVtYnMubWF4LmdldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZW5vdycpKSB8fCB0aGlzLmxpbWl0LFxuICAgIH07XG5cbiAgICB0aGlzLmFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICAgIGNvbnN0IHNpZ25hbCA9IHRoaXMuYWJvcnQuc2lnbmFsO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLm9uUG9pbnRlckRvd24sIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLm9uUG9pbnRlck1vdmUsIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5vblBvaW50ZXJFbmQsIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIHRoaXMub25Qb2ludGVyRW5kLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93biwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuYWJvcnQ/LmFib3J0KCk7XG4gIH1cblxuICBnZXQgdmFsdWVzKCkge1xuICAgIHJldHVybiB7IC4uLnRoaXMuY3VycmVudCB9O1xuICB9XG5cbiAgLyoqIFNlbnphIGV2ZW50aSAoZXMuIGltcG9ydGkgZGlnaXRhdGkgbmVpIGNhbXBpIERhL0EpLiAqL1xuICBzZXRWYWx1ZXMobWluLCBtYXgpIHtcbiAgICB0aGlzLmN1cnJlbnQubWF4ID0gY2xhbXAoTWF0aC5jZWlsKG1heCksIDAsIHRoaXMubGltaXQpO1xuICAgIHRoaXMuY3VycmVudC5taW4gPSBjbGFtcChNYXRoLmZsb29yKG1pbiksIDAsIHRoaXMuY3VycmVudC5tYXgpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gVmFsb3JpICovXG5cbiAgbW92ZShuYW1lLCB2YWx1ZSkge1xuICAgIGNvbnN0IG5leHQgPVxuICAgICAgbmFtZSA9PT0gJ21pbidcbiAgICAgICAgPyBjbGFtcChNYXRoLnJvdW5kKHZhbHVlKSwgMCwgdGhpcy5jdXJyZW50Lm1heClcbiAgICAgICAgOiBjbGFtcChNYXRoLnJvdW5kKHZhbHVlKSwgdGhpcy5jdXJyZW50Lm1pbiwgdGhpcy5saW1pdCk7XG4gICAgaWYgKG5leHQgPT09IHRoaXMuY3VycmVudFtuYW1lXSkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuY3VycmVudFtuYW1lXSA9IG5leHQ7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICB0aGlzLmRpc3BhdGNoRXZlbnQobmV3IEV2ZW50KCdpbnB1dCcsIHsgYnViYmxlczogdHJ1ZSB9KSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICByZW5kZXIoKSB7XG4gICAgY29uc3QgeyBtaW4sIG1heCB9ID0gdGhpcy5jdXJyZW50O1xuICAgIGNvbnN0IHBlcmNlbnQgPSAodmFsdWUpID0+ICh0aGlzLmxpbWl0ID8gKHZhbHVlIC8gdGhpcy5saW1pdCkgKiAxMDAgOiAwKTtcbiAgICB0aGlzLnN0eWxlLnNldFByb3BlcnR5KCctLXJhbmdlLW1pbicsIGAke3BlcmNlbnQobWluKX0lYCk7XG4gICAgdGhpcy5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1yYW5nZS1tYXgnLCBgJHtwZXJjZW50KG1heCl9JWApO1xuXG4gICAgY29uc3QgY3VycmVuY3kgPSB0aGlzLmRhdGFzZXQuY3VycmVuY3k7XG4gICAgY29uc3QgeyBtaW46IG1pblRodW1iLCBtYXg6IG1heFRodW1iIH0gPSB0aGlzLnRodW1icztcbiAgICBtaW5UaHVtYi5zZXRBdHRyaWJ1dGUoJ2FyaWEtdmFsdWVub3cnLCBtaW4pO1xuICAgIG1pblRodW1iLnNldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZW1heCcsIG1heCk7XG4gICAgbWluVGh1bWIuc2V0QXR0cmlidXRlKCdhcmlhLXZhbHVldGV4dCcsIGZvcm1hdFByaWNlKG1pbiwgY3VycmVuY3kpKTtcbiAgICBtYXhUaHVtYi5zZXRBdHRyaWJ1dGUoJ2FyaWEtdmFsdWVub3cnLCBtYXgpO1xuICAgIG1heFRodW1iLnNldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZW1pbicsIG1pbik7XG4gICAgbWF4VGh1bWIuc2V0QXR0cmlidXRlKCdhcmlhLXZhbHVldGV4dCcsIGZvcm1hdFByaWNlKG1heCwgY3VycmVuY3kpKTtcblxuICAgIC8vIE5pZW50ZSBjaWZyZSBhbmltYXRlOiByZXN0ZXJlYmJlcm8gaW5kaWV0cm8gcmlzcGV0dG8gYWwgZGl0b1xuICAgIG1pblRodW1iLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRodW1iLXZhbHVlXScpLnRleHRDb250ZW50ID0gbWluVGh1bWIuZ2V0QXR0cmlidXRlKCdhcmlhLXZhbHVldGV4dCcpO1xuICAgIG1heFRodW1iLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRodW1iLXZhbHVlXScpLnRleHRDb250ZW50ID0gbWF4VGh1bWIuZ2V0QXR0cmlidXRlKCdhcmlhLXZhbHVldGV4dCcpO1xuICB9XG5cbiAgdmFsdWVBdChjbGllbnRYKSB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMudHJhY2suZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcmF0aW8gPSByZWN0LndpZHRoID8gY2xhbXAoKGNsaWVudFggLSByZWN0LmxlZnQpIC8gcmVjdC53aWR0aCwgMCwgMSkgOiAwO1xuICAgIHJldHVybiByYXRpbyAqIHRoaXMubGltaXQ7XG4gIH1cblxuICAvKiogQ29uIGxlIG1hbmlnbGllIHNvdnJhcHBvc3RlLCBxdWVsbGEgbmVsbGEgZGlyZXppb25lIGRlbCBtb3ZpbWVudG8uICovXG4gIG5lYXJlc3QodmFsdWUpIHtcbiAgICBjb25zdCB7IG1pbiwgbWF4IH0gPSB0aGlzLmN1cnJlbnQ7XG4gICAgaWYgKG1pbiA9PT0gbWF4KSByZXR1cm4gdmFsdWUgPiBtYXggPyAnbWF4JyA6ICdtaW4nO1xuICAgIHJldHVybiBNYXRoLmFicyh2YWx1ZSAtIG1pbikgPD0gTWF0aC5hYnModmFsdWUgLSBtYXgpID8gJ21pbicgOiAnbWF4JztcbiAgfVxuXG4gIC8qKiBMJ3VsdGltYSB1c2F0YSByZXN0YSBzb3ByYTogc292cmFwcG9zdGUsIHNpIHB1w7Igc2VtcHJlIHJpcHJlbmRlcmxhLiAqL1xuICBicmluZ1RvRnJvbnQobmFtZSkge1xuICAgIHRoaXMudGh1bWJzLm1pbi50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtZnJvbnQnLCBuYW1lID09PSAnbWluJyk7XG4gICAgdGhpcy50aHVtYnMubWF4LnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1mcm9udCcsIG5hbWUgPT09ICdtYXgnKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBQdW50YXRvcmUgKi9cblxuICBvblBvaW50ZXJEb3duID0gKGV2ZW50KSA9PiB7XG4gICAgaWYgKGV2ZW50LmJ1dHRvbiAhPT0gMCB8fCAhdGhpcy5saW1pdCkgcmV0dXJuO1xuICAgIGNvbnN0IHZhbHVlID0gdGhpcy52YWx1ZUF0KGV2ZW50LmNsaWVudFgpO1xuICAgIGNvbnN0IHRodW1iID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLXRodW1iXScpO1xuICAgIGNvbnN0IG5hbWUgPSB0aHVtYj8uZGF0YXNldC50aHVtYiA/PyB0aGlzLm5lYXJlc3QodmFsdWUpO1xuXG4gICAgZXZlbnQucHJldmVudERlZmF1bHQoKTsgLy8gbmllbnRlIHNlbGV6aW9uZSBkaSB0ZXN0byBuw6kgc2Nyb2xsXG4gICAgdGhpcy5kcmFnID0geyBuYW1lLCBwb2ludGVySWQ6IGV2ZW50LnBvaW50ZXJJZCwgbW92ZWQ6IGZhbHNlIH07XG4gICAgdGhpcy5zZXRQb2ludGVyQ2FwdHVyZShldmVudC5wb2ludGVySWQpO1xuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLWRyYWdnaW5nJywgdHJ1ZSk7XG4gICAgdGhpcy5icmluZ1RvRnJvbnQobmFtZSk7XG4gICAgLy8gTmllbnRlIGFuZWxsbyBuw6kgZXRpY2hldHRhIGZpc3NhIGRvcG8gaWwgcmlsYXNjaW8gcGVyIGNoaSB1c2EgaWwgcHVudGF0b3JlXG4gICAgdGhpcy50aHVtYnNbbmFtZV0uZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlLCBmb2N1c1Zpc2libGU6IGZhbHNlIH0pO1xuICAgIGlmICghdGh1bWIpIHRoaXMuZHJhZy5tb3ZlZCA9IHRoaXMubW92ZShuYW1lLCB2YWx1ZSk7XG4gIH07XG5cbiAgb25Qb2ludGVyTW92ZSA9IChldmVudCkgPT4ge1xuICAgIGlmICghdGhpcy5kcmFnIHx8IGV2ZW50LnBvaW50ZXJJZCAhPT0gdGhpcy5kcmFnLnBvaW50ZXJJZCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLm1vdmUodGhpcy5kcmFnLm5hbWUsIHRoaXMudmFsdWVBdChldmVudC5jbGllbnRYKSkpIHRoaXMuZHJhZy5tb3ZlZCA9IHRydWU7XG4gIH07XG5cbiAgb25Qb2ludGVyRW5kID0gKGV2ZW50KSA9PiB7XG4gICAgaWYgKCF0aGlzLmRyYWcgfHwgZXZlbnQucG9pbnRlcklkICE9PSB0aGlzLmRyYWcucG9pbnRlcklkKSByZXR1cm47XG4gICAgY29uc3QgeyBtb3ZlZCB9ID0gdGhpcy5kcmFnO1xuICAgIHRoaXMuZHJhZyA9IG51bGw7XG4gICAgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtZHJhZ2dpbmcnKTtcbiAgICBpZiAobW92ZWQpIHRoaXMuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoJ2NoYW5nZScsIHsgYnViYmxlczogdHJ1ZSB9KSk7XG4gIH07XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIFRhc3RpZXJhICovXG5cbiAgb25LZXlEb3duID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgdGh1bWIgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtdGh1bWJdJyk7XG4gICAgaWYgKCF0aHVtYikgcmV0dXJuO1xuICAgIGNvbnN0IG5hbWUgPSB0aHVtYi5kYXRhc2V0LnRodW1iO1xuICAgIGNvbnN0IHZhbHVlID0gdGhpcy5jdXJyZW50W25hbWVdO1xuICAgIGNvbnN0IHBhZ2UgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHRoaXMubGltaXQgLyAxMCkpO1xuICAgIGNvbnN0IHRhcmdldHMgPSB7XG4gICAgICBBcnJvd0xlZnQ6IHZhbHVlIC0gMSxcbiAgICAgIEFycm93RG93bjogdmFsdWUgLSAxLFxuICAgICAgQXJyb3dSaWdodDogdmFsdWUgKyAxLFxuICAgICAgQXJyb3dVcDogdmFsdWUgKyAxLFxuICAgICAgUGFnZURvd246IHZhbHVlIC0gcGFnZSxcbiAgICAgIFBhZ2VVcDogdmFsdWUgKyBwYWdlLFxuICAgICAgSG9tZTogbmFtZSA9PT0gJ21pbicgPyAwIDogdGhpcy5jdXJyZW50Lm1pbixcbiAgICAgIEVuZDogbmFtZSA9PT0gJ21pbicgPyB0aGlzLmN1cnJlbnQubWF4IDogdGhpcy5saW1pdCxcbiAgICB9O1xuICAgIGlmICghKGV2ZW50LmtleSBpbiB0YXJnZXRzKSkgcmV0dXJuO1xuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgdGhpcy5icmluZ1RvRnJvbnQobmFtZSk7XG4gICAgaWYgKHRoaXMubW92ZShuYW1lLCB0YXJnZXRzW2V2ZW50LmtleV0pKSB0aGlzLmRpc3BhdGNoRXZlbnQobmV3IEV2ZW50KCdjaGFuZ2UnLCB7IGJ1YmJsZXM6IHRydWUgfSkpO1xuICB9O1xufVxuXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgncHJpY2UtcmFuZ2UnKSkge1xuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ3ByaWNlLXJhbmdlJywgUHJpY2VSYW5nZSk7XG59XG4iLCIvKipcbiAqIEZpbHRyaSBlIG9yZGluYW1lbnRvIGRpIGNvbGxlemlvbmUgZSByaWNlcmNhOiA8cHJvZHVjdC1mYWNldHM+IChtYWluLWNvbGxlY3Rpb24sIG1haW4tc2VhcmNoIGNvblxuICogZGF0YS1yZXN1bHRzLXR5cGU9XCJzZWFyY2hcIikuIFNlbnphIEpTIGZ1bnppb25hbm8gY29uIGZvcm0gR0VUIGUgbGluazsgY29uIEpTIG9nbmkgbW9kaWZpY2Egc29zdGl0dWlzY2UgbGUgcGFydGlcbiAqIFtkYXRhLWZhY2V0cy1wYXJ0XSB2aWEgU2VjdGlvbiBSZW5kZXJpbmcgQVBJIChpZCBzdGFiaWxpOiBmb2N1cywgZ3J1cHBpIGFwZXJ0aSBlIHNjcm9sbCByZXN0YW5vKS5cbiAqIFVSTCBjb24gcmVwbGFjZVN0YXRlOiBpIGZpbHRyaSBub24gY3JlYW5vIHZvY2kgbmVsbGEgY3Jvbm9sb2dpYSAoc2NlbHRhIGRlbGwndXRlbnRlKS5cbiAqIHNob3BpZnk6c2VhcmNoOnVwZGF0ZSBhbmNoZSBhbGwnYXJyaXZvIGNvbiB1bmEgcmljZXJjYSBudW92YSwgbm9uIGNvbiBpbmRpZXRyby9yaWNhcmljYS9jYW1iaW8gcGFnaW5hLlxuICovXG5cbmltcG9ydCB7IHdpdGhDb2xsZWN0aW9uVXBkYXRlRXZlbnQsIHdpdGhTZWFyY2hVcGRhdGVFdmVudCB9IGZyb20gJ0Avc2NyaXB0cy9zdGFuZGFyZC1ldmVudHMuanMnO1xuaW1wb3J0ICdAL3NjcmlwdHMvcHJpY2UtcmFuZ2UuanMnO1xuaW1wb3J0IHsgd3JhcEZvY3VzIH0gZnJvbSAnQC9zY3JpcHRzL2ZvY3VzLXdyYXAuanMnO1xuaW1wb3J0IHsgaW5pdERlZmVycmVkTWVkaWEgfSBmcm9tICdAL3NjcmlwdHMvZGVmZXJyZWQtc2NyaXB0cy5qcyc7XG5cbmNvbnN0IFBSSUNFX0RFTEFZID0gNjAwO1xuY29uc3QgZGVza3RvcCA9IHdpbmRvdy5tYXRjaE1lZGlhKCcobWluLXdpZHRoOiA5OTBweCknKTtcbmNvbnN0IHJlZHVjZWRNb3Rpb24gPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHByZWZlcnMtcmVkdWNlZC1tb3Rpb246IHJlZHVjZSknKTtcblxuY29uc3QgU09SVF9LRVlTID0ge1xuICBtYW51YWw6ICdNQU5VQUwnLFxuICAnYmVzdC1zZWxsaW5nJzogJ0JFU1RfU0VMTElORycsXG4gICd0aXRsZS1hc2NlbmRpbmcnOiAnVElUTEUnLFxuICAndGl0bGUtZGVzY2VuZGluZyc6ICdUSVRMRScsXG4gICdwcmljZS1hc2NlbmRpbmcnOiAnUFJJQ0UnLFxuICAncHJpY2UtZGVzY2VuZGluZyc6ICdQUklDRScsXG4gICdjcmVhdGVkLWFzY2VuZGluZyc6ICdDUkVBVEVEJyxcbiAgJ2NyZWF0ZWQtZGVzY2VuZGluZyc6ICdDUkVBVEVEJyxcbn07XG5cbi8vIExlIHNvbGUgY2hpYXZpIGFtbWVzc2UgZGEgc2hvcGlmeTpzZWFyY2g6dXBkYXRlXG5jb25zdCBTRUFSQ0hfU09SVF9LRVlTID0ge1xuICByZWxldmFuY2U6ICdSRUxFVkFOQ0UnLFxuICAncHJpY2UtYXNjZW5kaW5nJzogJ1BSSUNFJyxcbiAgJ3ByaWNlLWRlc2NlbmRpbmcnOiAnUFJJQ0UnLFxufTtcblxuZnVuY3Rpb24gaXNOZXdTZWFyY2hOYXZpZ2F0aW9uKCkge1xuICBjb25zdCBuYXZpZ2F0aW9uID0gcGVyZm9ybWFuY2UuZ2V0RW50cmllc0J5VHlwZT8uKCduYXZpZ2F0aW9uJylbMF07XG4gIGNvbnN0IHBhZ2UgPSBOdW1iZXIobmV3IFVSTFNlYXJjaFBhcmFtcyh3aW5kb3cubG9jYXRpb24uc2VhcmNoKS5nZXQoJ3BhZ2UnKSA/PyAxKTtcbiAgcmV0dXJuIG5hdmlnYXRpb24/LnR5cGUgPT09ICduYXZpZ2F0ZScgJiYgcGFnZSA8PSAxICYmICF3aW5kb3cuU2hvcGlmeT8uZGVzaWduTW9kZTtcbn1cblxuLyoqIFNlbnphIGxhIHBhZ2luYTogdW4gbnVvdm8gZmlsdHJvIHJpcGFydGUgZGFsbGEgcHJpbWEuICovXG5mdW5jdGlvbiBjdXJyZW50UGFyYW1zKCkge1xuICBjb25zdCBwYXJhbXMgPSBuZXcgVVJMU2VhcmNoUGFyYW1zKHdpbmRvdy5sb2NhdGlvbi5zZWFyY2gpO1xuICBwYXJhbXMuZGVsZXRlKCdwYWdlJyk7XG4gIHJldHVybiBwYXJhbXM7XG59XG5cbmZ1bmN0aW9uIHNvcnRlZFF1ZXJ5KHBhcmFtcykge1xuICBjb25zdCBjb3B5ID0gbmV3IFVSTFNlYXJjaFBhcmFtcyhwYXJhbXMpO1xuICBjb3B5LnNvcnQoKTtcbiAgcmV0dXJuIGNvcHkudG9TdHJpbmcoKTtcbn1cblxuLyoqIEEgdW4gZXN0cmVtbyBpbCBjYW1wbyByZXN0YSB2dW90bzogbmVzc3VuIGxpbWl0ZSBzdSBxdWVsIGxhdG8uICovXG5mdW5jdGlvbiBzeW5jRnJvbVByaWNlUmFuZ2UocmFuZ2UpIHtcbiAgY29uc3QgZmllbGRzZXQgPSByYW5nZS5jbG9zZXN0KCdbZGF0YS1mYWNldHMtcHJpY2VdJyk7XG4gIGNvbnN0IHsgbWluLCBtYXggfSA9IHJhbmdlLnZhbHVlcztcbiAgY29uc3QgbWluRmllbGQgPSBmaWVsZHNldD8ucXVlcnlTZWxlY3RvcignW2RhdGEtcHJpY2UtaW5wdXQ9XCJtaW5cIl0nKTtcbiAgY29uc3QgbWF4RmllbGQgPSBmaWVsZHNldD8ucXVlcnlTZWxlY3RvcignW2RhdGEtcHJpY2UtaW5wdXQ9XCJtYXhcIl0nKTtcbiAgaWYgKG1pbkZpZWxkKSBtaW5GaWVsZC52YWx1ZSA9IG1pbiA+IDAgPyBTdHJpbmcobWluKSA6ICcnO1xuICBpZiAobWF4RmllbGQpIG1heEZpZWxkLnZhbHVlID0gbWF4IDwgTnVtYmVyKHJhbmdlLmRhdGFzZXQubWF4KSA/IFN0cmluZyhtYXgpIDogJyc7XG59XG5cbmZ1bmN0aW9uIHN5bmNUb1ByaWNlUmFuZ2UoZmllbGQpIHtcbiAgY29uc3QgZmllbGRzZXQgPSBmaWVsZC5jbG9zZXN0KCdbZGF0YS1mYWNldHMtcHJpY2VdJyk7XG4gIGNvbnN0IHJhbmdlID0gZmllbGRzZXQ/LnF1ZXJ5U2VsZWN0b3IoJ3ByaWNlLXJhbmdlJyk7XG4gIGlmICh0eXBlb2YgcmFuZ2U/LnNldFZhbHVlcyAhPT0gJ2Z1bmN0aW9uJykgcmV0dXJuO1xuICBjb25zdCByZWFkID0gKG5hbWUsIGZhbGxiYWNrKSA9PiB7XG4gICAgY29uc3QgaW5wdXQgPSBmaWVsZHNldC5xdWVyeVNlbGVjdG9yKGBbZGF0YS1wcmljZS1pbnB1dD1cIiR7bmFtZX1cIl1gKTtcbiAgICBjb25zdCB2YWx1ZSA9IGlucHV0Py52YWx1ZSA9PT0gJycgPyBOYU4gOiBOdW1iZXIoaW5wdXQ/LnZhbHVlKTtcbiAgICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHZhbHVlKSA/IHZhbHVlIDogZmFsbGJhY2s7XG4gIH07XG4gIHJhbmdlLnNldFZhbHVlcyhyZWFkKCdtaW4nLCAwKSwgcmVhZCgnbWF4JywgTnVtYmVyKHJhbmdlLmRhdGFzZXQubWF4KSkpO1xufVxuXG4vKiogUGFyYW1ldHJvIGZpbHRlci4qIOKGkiBQcm9kdWN0RmlsdGVyIGRlZ2xpIHN0YW5kYXJkIGV2ZW50cyAoY2FtcGkgZGVsbGEgU3RvcmVmcm9udCBBUEkpLiAqL1xuZnVuY3Rpb24gdG9Qcm9kdWN0RmlsdGVyKG5hbWUsIHZhbHVlLCBpbnB1dCkge1xuICBpZiAobmFtZSA9PT0gJ2ZpbHRlci52LmF2YWlsYWJpbGl0eScpIHJldHVybiB7IGF2YWlsYWJsZTogdmFsdWUgPT09ICcxJyB9O1xuICBpZiAobmFtZS5zdGFydHNXaXRoKCdmaWx0ZXIudi5vcHRpb24uJykpIHtcbiAgICByZXR1cm4geyB2YXJpYW50T3B0aW9uOiB7IG5hbWU6IGlucHV0Py5kYXRhc2V0LmZpbHRlckxhYmVsID8/IG5hbWUuc2xpY2UoMTYpLCB2YWx1ZTogaW5wdXQ/LmRhdGFzZXQudmFsdWVMYWJlbCA/PyB2YWx1ZSB9IH07XG4gIH1cbiAgaWYgKG5hbWUgPT09ICdmaWx0ZXIucC52ZW5kb3InKSByZXR1cm4geyBwcm9kdWN0VmVuZG9yOiB2YWx1ZSB9O1xuICBpZiAobmFtZSA9PT0gJ2ZpbHRlci5wLnByb2R1Y3RfdHlwZScpIHJldHVybiB7IHByb2R1Y3RUeXBlOiB2YWx1ZSB9O1xuICBpZiAobmFtZSA9PT0gJ2ZpbHRlci5wLnRhZycpIHJldHVybiB7IHRhZzogdmFsdWUgfTtcbiAgaWYgKG5hbWUgPT09ICdmaWx0ZXIucC50LmNhdGVnb3J5JykgcmV0dXJuIHsgY2F0ZWdvcnk6IHsgaWQ6IHZhbHVlIH0gfTtcbiAgY29uc3QgbWV0YWZpZWxkID0gbmFtZS5tYXRjaCgvXmZpbHRlclxcLihbcHZdKVxcLm1cXC4oW14uXSspXFwuKC4rKSQvKTtcbiAgaWYgKG1ldGFmaWVsZCkge1xuICAgIGNvbnN0IFssIHNjb3BlLCBuYW1lc3BhY2UsIGtleV0gPSBtZXRhZmllbGQ7XG4gICAgcmV0dXJuIHsgW3Njb3BlID09PSAncCcgPyAncHJvZHVjdE1ldGFmaWVsZCcgOiAndmFyaWFudE1ldGFmaWVsZCddOiB7IG5hbWVzcGFjZSwga2V5LCB2YWx1ZSB9IH07XG4gIH1cbiAgY29uc3QgdGF4b25vbXkgPSBuYW1lLm1hdGNoKC9eZmlsdGVyXFwuW3B2XVxcLnRcXC4oLispJC8pO1xuICBpZiAodGF4b25vbXkpIHJldHVybiB7IHRheG9ub215TWV0YWZpZWxkOiB7IGtleTogdGF4b25vbXlbMV0sIHZhbHVlIH0gfTtcbiAgcmV0dXJuIG51bGw7XG59XG5cbmNsYXNzIFByb2R1Y3RGYWNldHMgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuc2VjdGlvbklkID0gdGhpcy5kYXRhc2V0LnNlY3Rpb25JZDtcbiAgICB0aGlzLmFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICAgIGNvbnN0IHNpZ25hbCA9IHRoaXMuYWJvcnQuc2lnbmFsO1xuXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCB0aGlzLm9uQ2hhbmdlLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgdGhpcy5vbklucHV0LCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ3N1Ym1pdCcsIHRoaXMub25TdWJtaXQsIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2ssIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm92ZXInLCB0aGlzLm9uSW50ZW50LCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzaW4nLCB0aGlzLm9uSW50ZW50LCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93biwgeyBzaWduYWwgfSk7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uRG9jdW1lbnRDbGljaywgeyBzaWduYWwgfSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvcHN0YXRlJywgdGhpcy5vblBvcFN0YXRlLCB7IHNpZ25hbCB9KTtcbiAgICAvLyBDYXNzZXR0byBhcGVydG8gb2x0cmUgaSA5OTBweCBkaXZlbnRlcmViYmUgbGEgYmFycmEgbGF0ZXJhbGVcbiAgICBkZXNrdG9wLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHRoaXMuY2xvc2VEcmF3ZXIoKSwgeyBzaWduYWwgfSk7XG5cbiAgICAvLyBVbmEgc29sYSB2b2x0YSBwZXIgY2FyaWNhbWVudG9cbiAgICBpZiAodGhpcy5pc1NlYXJjaCAmJiAhUHJvZHVjdEZhY2V0cy5zZWFyY2hBbm5vdW5jZWQgJiYgaXNOZXdTZWFyY2hOYXZpZ2F0aW9uKCkpIHtcbiAgICAgIFByb2R1Y3RGYWNldHMuc2VhcmNoQW5ub3VuY2VkID0gdHJ1ZTtcbiAgICAgIGNvbnN0IHJlc3VsdHMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1yZXN1bHRzXScpO1xuICAgICAgd2l0aFNlYXJjaFVwZGF0ZUV2ZW50KHtcbiAgICAgICAgLy8gSWwgZm9ybSBkZWxsYSByaWNlcmNhIMOoIGZ1b3JpIGRhIDxwcm9kdWN0LWZhY2V0cz5cbiAgICAgICAgdGFyZ2V0OiB0aGlzLmNsb3Nlc3QoJy5zaG9waWZ5LXNlY3Rpb24nKT8ucXVlcnlTZWxlY3RvcignW2RhdGEtc2VhcmNoLWZvcm1dJykgPz8gdGhpcy5mb3JtID8/IHRoaXMsXG4gICAgICAgIHBheWxvYWQ6IHRoaXMuZXZlbnRQYXlsb2FkKG5ldyBVUkxTZWFyY2hQYXJhbXMod2luZG93LmxvY2F0aW9uLnNlYXJjaCkpLFxuICAgICAgICBydW46IGFzeW5jICgpID0+IE51bWJlcihyZXN1bHRzPy5kYXRhc2V0LnByb2R1Y3RzQ291bnQgPz8gMCksXG4gICAgICB9KS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfVxuICB9XG5cbiAgZ2V0IGlzU2VhcmNoKCkge1xuICAgIHJldHVybiB0aGlzLmRhdGFzZXQucmVzdWx0c1R5cGUgPT09ICdzZWFyY2gnO1xuICB9XG5cbiAgZGlzY29ubmVjdGVkQ2FsbGJhY2soKSB7XG4gICAgdGhpcy5hYm9ydD8uYWJvcnQoKTtcbiAgICB0aGlzLnJlcXVlc3Q/LmFib3J0KCk7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMucHJpY2VUaW1lcik7XG4gIH1cblxuICBnZXQgZm9ybSgpIHtcbiAgICByZXR1cm4gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mYWNldHMtZm9ybV0nKTtcbiAgfVxuXG4gIGdldCBzb3J0U2VsZWN0KCkge1xuICAgIHJldHVybiB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1zb3J0XScpO1xuICB9XG5cbiAgZ2V0IHBhbmVsKCkge1xuICAgIHJldHVybiB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1wYW5lbF0nKTtcbiAgfVxuXG4gIC8qKiBOZWxsYSByaWNlcmNhIHNpIHBhcnRlIGRhIGRhdGEtYmFzZS1wYXJhbXMgKHRlcm1pbmkgZSBvcHppb25pKSwgYW5jaGUgY29uIGkgZmlsdHJpIGRpc2F0dGl2YXRpLiAqL1xuICBmb3JtUGFyYW1zKCkge1xuICAgIGNvbnN0IHBhcmFtcyA9IG5ldyBVUkxTZWFyY2hQYXJhbXModGhpcy5kYXRhc2V0LmJhc2VQYXJhbXMgPz8gJycpO1xuICAgIGNvbnN0IGJhc2VOYW1lcyA9IG5ldyBTZXQocGFyYW1zLmtleXMoKSk7XG4gICAgaWYgKHRoaXMuZm9ybSkge1xuICAgICAgZm9yIChjb25zdCBbbmFtZSwgdmFsdWVdIG9mIG5ldyBGb3JtRGF0YSh0aGlzLmZvcm0pKSB7XG4gICAgICAgIC8vIHNvcnRfYnkgbmFzY29zdG8gc2VydmUgc29sbyBzZW56YSBKUzogY29uIEpTIHZhbGUgbGEgc2VsZWN0XG4gICAgICAgIGlmIChuYW1lICE9PSAnc29ydF9ieScgJiYgdmFsdWUgIT09ICcnICYmICFiYXNlTmFtZXMuaGFzKG5hbWUpKSBwYXJhbXMuYXBwZW5kKG5hbWUsIHZhbHVlKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY29uc3Qgc29ydCA9IHRoaXMuc29ydFNlbGVjdDtcbiAgICBpZiAoc29ydCAmJiBzb3J0LnZhbHVlICYmIHNvcnQudmFsdWUgIT09IHNvcnQuZGF0YXNldC5kZWZhdWx0KSBwYXJhbXMuc2V0KCdzb3J0X2J5Jywgc29ydC52YWx1ZSk7XG4gICAgZWxzZSBpZiAoIXNvcnQpIHtcbiAgICAgIGNvbnN0IGN1cnJlbnQgPSBuZXcgVVJMU2VhcmNoUGFyYW1zKHdpbmRvdy5sb2NhdGlvbi5zZWFyY2gpLmdldCgnc29ydF9ieScpO1xuICAgICAgaWYgKGN1cnJlbnQpIHBhcmFtcy5zZXQoJ3NvcnRfYnknLCBjdXJyZW50KTtcbiAgICB9XG4gICAgcmV0dXJuIHBhcmFtcztcbiAgfVxuXG4gIGV2ZW50UGF5bG9hZChwYXJhbXMpIHtcbiAgICBjb25zdCBwcm9kdWN0RmlsdGVycyA9IHRoaXMucHJvZHVjdEZpbHRlcnMocGFyYW1zKTtcbiAgICBpZiAodGhpcy5pc1NlYXJjaCkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2VhcmNoOiB7XG4gICAgICAgICAgcXVlcnk6IHBhcmFtcy5nZXQoJ3EnKSA/PyAnJyxcbiAgICAgICAgICAuLi4ocHJvZHVjdEZpbHRlcnMubGVuZ3RoICYmIHsgcHJvZHVjdEZpbHRlcnMgfSksXG4gICAgICAgICAgc29ydEtleTogU0VBUkNIX1NPUlRfS0VZU1twYXJhbXMuZ2V0KCdzb3J0X2J5JyldID8/ICdSRUxFVkFOQ0UnLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9XG5cbiAgICBjb25zdCBzb3J0S2V5ID0gU09SVF9LRVlTW3BhcmFtcy5nZXQoJ3NvcnRfYnknKV07XG4gICAgcmV0dXJuIHtcbiAgICAgIGNvbGxlY3Rpb246IHtcbiAgICAgICAgaWQ6IHRoaXMuZGF0YXNldC5jb2xsZWN0aW9uR2lkID8/IG51bGwsXG4gICAgICAgIGhhbmRsZTogdGhpcy5kYXRhc2V0LmNvbGxlY3Rpb25IYW5kbGUsXG4gICAgICAgIHByb2R1Y3RzQ291bnQ6IE51bWJlcih0aGlzLmRhdGFzZXQuY29sbGVjdGlvbkNvdW50KSxcbiAgICAgIH0sXG4gICAgICAuLi4ocHJvZHVjdEZpbHRlcnMubGVuZ3RoICYmIHsgcHJvZHVjdEZpbHRlcnMgfSksXG4gICAgICAuLi4oc29ydEtleSAmJiB7IHNvcnRLZXkgfSksXG4gICAgfTtcbiAgfVxuXG4gIC8qKiBJbCBwcmV6em8gw6ggdW4gc29sbyBmaWx0cm8gY29uIG1pbiBlIG1heC4gKi9cbiAgcHJvZHVjdEZpbHRlcnMocGFyYW1zKSB7XG4gICAgY29uc3QgcHJvZHVjdEZpbHRlcnMgPSBbXTtcbiAgICBjb25zdCBwcmljZSA9IHt9O1xuICAgIGZvciAoY29uc3QgW25hbWUsIHZhbHVlXSBvZiBwYXJhbXMpIHtcbiAgICAgIGlmIChuYW1lID09PSAnZmlsdGVyLnYucHJpY2UuZ3RlJykgcHJpY2UubWluID0gTnVtYmVyKHZhbHVlKTtcbiAgICAgIGVsc2UgaWYgKG5hbWUgPT09ICdmaWx0ZXIudi5wcmljZS5sdGUnKSBwcmljZS5tYXggPSBOdW1iZXIodmFsdWUpO1xuICAgICAgZWxzZSBpZiAobmFtZS5zdGFydHNXaXRoKCdmaWx0ZXIuJykpIHtcbiAgICAgICAgY29uc3QgaW5wdXQgPSB0aGlzLmZvcm0/LnF1ZXJ5U2VsZWN0b3IoYGlucHV0W25hbWU9XCIke0NTUy5lc2NhcGUobmFtZSl9XCJdW3ZhbHVlPVwiJHtDU1MuZXNjYXBlKHZhbHVlKX1cIl1gKTtcbiAgICAgICAgY29uc3QgZmlsdGVyID0gdG9Qcm9kdWN0RmlsdGVyKG5hbWUsIHZhbHVlLCBpbnB1dCk7XG4gICAgICAgIGlmIChmaWx0ZXIpIHByb2R1Y3RGaWx0ZXJzLnB1c2goZmlsdGVyKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKE9iamVjdC5rZXlzKHByaWNlKS5sZW5ndGgpIHByb2R1Y3RGaWx0ZXJzLnB1c2goeyBwcmljZSB9KTtcbiAgICByZXR1cm4gcHJvZHVjdEZpbHRlcnM7XG4gIH1cblxuICB1cGRhdGUocGFyYW1zKSB7XG4gICAgY29uc3QgcXVlcnkgPSBwYXJhbXMudG9TdHJpbmcoKTtcbiAgICAvLyBFcy4gY2hhbmdlIGFsbCd1c2NpdGEgZGEgdW4gcHJlenpvIGdpw6AgYXBwbGljYXRvIGRvcG8gbGEgcGF1c2FcbiAgICBpZiAoc29ydGVkUXVlcnkocGFyYW1zKSA9PT0gc29ydGVkUXVlcnkoY3VycmVudFBhcmFtcygpKSkgcmV0dXJuIFByb21pc2UucmVzb2x2ZSgpO1xuICAgIGNvbnN0IHVybCA9IGAke3dpbmRvdy5sb2NhdGlvbi5wYXRobmFtZX0ke3F1ZXJ5ID8gYD8ke3F1ZXJ5fWAgOiAnJ31gO1xuICAgIGhpc3RvcnkucmVwbGFjZVN0YXRlKHt9LCAnJywgdXJsKTtcblxuICAgIGNvbnN0IHdpdGhVcGRhdGVFdmVudCA9IHRoaXMuaXNTZWFyY2ggPyB3aXRoU2VhcmNoVXBkYXRlRXZlbnQgOiB3aXRoQ29sbGVjdGlvblVwZGF0ZUV2ZW50O1xuICAgIHJldHVybiB3aXRoVXBkYXRlRXZlbnQoe1xuICAgICAgdGFyZ2V0OiB0aGlzLmZvcm0gPz8gdGhpcyxcbiAgICAgIHBheWxvYWQ6IHRoaXMuZXZlbnRQYXlsb2FkKHBhcmFtcyksXG4gICAgICBydW46ICgpID0+IHRoaXMucmVuZGVyKHVybCksXG4gICAgfSkuY2F0Y2goKGVycm9yKSA9PiB7XG4gICAgICAvLyBBYm9ydEVycm9yID0gc3VwZXJhdGEgZGEgdW5hIG1vZGlmaWNhIHN1Y2Nlc3NpdmEsIGNoZSBjaSBwZW5zYSBsZWlcbiAgICAgIGlmIChlcnJvcj8ubmFtZSAhPT0gJ0Fib3J0RXJyb3InKSB3aW5kb3cubG9jYXRpb24ucmVwbGFjZSh1cmwpO1xuICAgIH0pO1xuICB9XG5cbiAgLyoqIFJlc3RpdHVpc2NlIGlsIG51bWVybyBkaSBwcm9kb3R0aSB0cm92YXRpLiAqL1xuICBhc3luYyByZW5kZXIodXJsKSB7XG4gICAgdGhpcy5yZXF1ZXN0Py5hYm9ydCgpO1xuICAgIGNvbnN0IHJlcXVlc3QgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gICAgdGhpcy5yZXF1ZXN0ID0gcmVxdWVzdDtcblxuICAgIGNvbnN0IHJlc3VsdHMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1yZXN1bHRzXScpO1xuICAgIHJlc3VsdHM/LnNldEF0dHJpYnV0ZSgnYXJpYS1idXN5JywgJ3RydWUnKTtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc2VjdGlvblVybCA9IG5ldyBVUkwodXJsLCB3aW5kb3cubG9jYXRpb24ub3JpZ2luKTtcbiAgICAgIHNlY3Rpb25Vcmwuc2VhcmNoUGFyYW1zLnNldCgnc2VjdGlvbl9pZCcsIHRoaXMuc2VjdGlvbklkKTtcbiAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2goc2VjdGlvblVybCwgeyBzaWduYWw6IHJlcXVlc3Quc2lnbmFsIH0pO1xuICAgICAgaWYgKCFyZXNwb25zZS5vaykgdGhyb3cgbmV3IEVycm9yKGBIVFRQICR7cmVzcG9uc2Uuc3RhdHVzfWApO1xuICAgICAgY29uc3QgaHRtbCA9IG5ldyBET01QYXJzZXIoKS5wYXJzZUZyb21TdHJpbmcoYXdhaXQgcmVzcG9uc2UudGV4dCgpLCAndGV4dC9odG1sJyk7XG4gICAgICBpZiAocmVxdWVzdC5zaWduYWwuYWJvcnRlZCkgdGhyb3cgbmV3IERPTUV4Y2VwdGlvbignU3VwZXJhdGEnLCAnQWJvcnRFcnJvcicpO1xuICAgICAgdGhpcy5yZXBsYWNlUGFydHMoaHRtbCk7XG4gICAgICByZXR1cm4gTnVtYmVyKGh0bWwucXVlcnlTZWxlY3RvcignW2RhdGEtZmFjZXRzLXJlc3VsdHNdJyk/LmRhdGFzZXQucHJvZHVjdHNDb3VudCA/PyAwKTtcbiAgICB9IGZpbmFsbHkge1xuICAgICAgaWYgKHRoaXMucmVxdWVzdCA9PT0gcmVxdWVzdCkge1xuICAgICAgICB0aGlzLnJlcXVlc3QgPSBudWxsO1xuICAgICAgICB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1yZXN1bHRzXScpPy5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJlcGxhY2VQYXJ0cyhodG1sKSB7XG4gICAgY29uc3QgZm9jdXNlZElkID0gZG9jdW1lbnQuYWN0aXZlRWxlbWVudD8uaWQ7XG4gICAgY29uc3Qgb3Blbkdyb3VwcyA9IG5ldyBNYXAoXG4gICAgICBbLi4udGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdkZXRhaWxzW2lkXScpXS5tYXAoKGRldGFpbHMpID0+IFtkZXRhaWxzLmlkLCBkZXRhaWxzLm9wZW5dKSxcbiAgICApO1xuICAgIGNvbnN0IHNjcm9sbGVyID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mYWNldHMtc2Nyb2xsXScpO1xuICAgIGNvbnN0IHNjcm9sbFRvcCA9IHNjcm9sbGVyPy5zY3JvbGxUb3AgPz8gMDtcblxuICAgIC8vIFNvc3RpdHVpcmUgbG8gc2xpZGVyIGR1cmFudGUgaWwgdHJhc2NpbmFtZW50byBsbyBpbnRlcnJvbXBlcmViYmU6IHNpIGFnZ2lvcm5hIGFsIHJpbGFzY2lvXG4gICAgY29uc3QgZHJhZ2dpbmcgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ3ByaWNlLXJhbmdlW2RhdGEtZHJhZ2dpbmddJyk7XG4gICAgZm9yIChjb25zdCBuZXh0IG9mIGh0bWwucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtZmFjZXRzLXBhcnRdJykpIHtcbiAgICAgIGNvbnN0IGN1cnJlbnQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoYFtkYXRhLWZhY2V0cy1wYXJ0PVwiJHtuZXh0LmRhdGFzZXQuZmFjZXRzUGFydH1cIl1gKTtcbiAgICAgIGlmICghY3VycmVudCB8fCAoZHJhZ2dpbmcgJiYgY3VycmVudC5jb250YWlucyhkcmFnZ2luZykpKSBjb250aW51ZTtcbiAgICAgIGN1cnJlbnQucmVwbGFjZVdpdGgoZG9jdW1lbnQuaW1wb3J0Tm9kZShuZXh0LCB0cnVlKSk7XG4gICAgfVxuXG4gICAgLy8gTG8gc3RhdG8gc2NlbHRvIGRhbGwndXRlbnRlIHZpbmNlIHN1IHF1ZWxsbyBwcmVkZWZpbml0byBkZWwgc2VydmVyXG4gICAgZm9yIChjb25zdCBbaWQsIG9wZW5dIG9mIG9wZW5Hcm91cHMpIHtcbiAgICAgIGNvbnN0IGRldGFpbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgICBpZiAoZGV0YWlscykgZGV0YWlscy5vcGVuID0gb3BlbjtcbiAgICB9XG4gICAgY29uc3QgbmV3U2Nyb2xsZXIgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1zY3JvbGxdJyk7XG4gICAgaWYgKG5ld1Njcm9sbGVyKSBuZXdTY3JvbGxlci5zY3JvbGxUb3AgPSBzY3JvbGxUb3A7XG4gICAgaWYgKGZvY3VzZWRJZCAmJiB0aGlzLmNvbnRhaW5zKGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGZvY3VzZWRJZCkpKSB7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChmb2N1c2VkSWQpLmZvY3VzKHsgcHJldmVudFNjcm9sbDogdHJ1ZSB9KTtcbiAgICB9XG5cbiAgICBjb25zdCByZXN1bHRzID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mYWNldHMtcmVzdWx0c10nKTtcbiAgICBpZiAocmVzdWx0cyAmJiAhcmVkdWNlZE1vdGlvbi5tYXRjaGVzKSB7XG4gICAgICByZXN1bHRzLmFuaW1hdGUoW3sgb3BhY2l0eTogMCB9LCB7IG9wYWNpdHk6IDEgfV0sIHsgZHVyYXRpb246IDI1MCwgZWFzaW5nOiAnY3ViaWMtYmV6aWVyKDAuMjIsIDEsIDAuMzYsIDEpJyB9KTtcbiAgICB9XG4gICAgLy8gTGEgU2VjdGlvbiBSZW5kZXJpbmcgbWFuZGEgbGUgaW1tYWdpbmkgZGlmZmVyaXRlIG5lbCA8bm9zY3JpcHQ+XG4gICAgaWYgKHJlc3VsdHMpIGluaXREZWZlcnJlZE1lZGlhKHJlc3VsdHMpO1xuICAgIGlmIChyZXN1bHRzPy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hbmltYXRlLXNjcm9sbF0nKSkge1xuICAgICAgaW1wb3J0KCdAL3NjcmlwdHMvYW5pbWF0aW9ucy5qcycpLnRoZW4oKHsgaW5pdEFuaW1hdGlvbnMgfSkgPT4gaW5pdEFuaW1hdGlvbnMocmVzdWx0cykpO1xuICAgIH1cbiAgICBpZiAocmVzdWx0cz8ucXVlcnlTZWxlY3RvcigncHJvZHVjdC1jYXJkIDppcyhbZGF0YS1jYXJkLXN3YXRjaGVzXSwgW2RhdGEtcXVpY2stYWRkLWZvcm1dKScpKSBpbXBvcnQoJ0Avc2NyaXB0cy9wcm9kdWN0LWNhcmQuanMnKTtcblxuICAgIGNvbnN0IHN0YXR1cyA9IHRoaXMucGFyZW50RWxlbWVudD8ucXVlcnlTZWxlY3RvcignW2RhdGEtZmFjZXRzLXN0YXR1c10nKTtcbiAgICBjb25zdCBjb3VudCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZmFjZXRzLXBhcnQ9XCJjb3VudFwiXScpO1xuICAgIGlmIChzdGF0dXMgJiYgY291bnQpIHN0YXR1cy50ZXh0Q29udGVudCA9IGNvdW50LnRleHRDb250ZW50LnRyaW0oKTtcbiAgICAvLyBJbCBsaW5rIHVzYXRvIG5vbiBlc2lzdGUgcGnDuTogaWwgZm9jdXMgdmEgZG92ZSBsJ2hhIGluZGlyaXp6YXRvIG9uQ2xpY2tcbiAgICBpZiAodGhpcy5mb2N1c0FmdGVyVXBkYXRlKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmZvY3VzQWZ0ZXJVcGRhdGUgPT09ICdjb3VudCcgPyBjb3VudCA6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKHRoaXMuZm9jdXNBZnRlclVwZGF0ZSk7XG4gICAgICB0aGlzLmZvY3VzQWZ0ZXJVcGRhdGUgPSBudWxsO1xuICAgICAgKHRhcmdldCA/PyBjb3VudCk/LmZvY3VzKHsgcHJldmVudFNjcm9sbDogdHJ1ZSB9KTtcbiAgICB9XG4gIH1cblxuICB2YWxpZGF0ZVByaWNlKGZpZWxkKSB7XG4gICAgY29uc3QgZmllbGRzZXQgPSBmaWVsZC5jbG9zZXN0KCdbZGF0YS1mYWNldHMtcHJpY2VdJyk7XG4gICAgY29uc3QgZXJyb3IgPSBmaWVsZHNldD8ucXVlcnlTZWxlY3RvcignW2RhdGEtcHJpY2UtZXJyb3JdJyk7XG4gICAgbGV0IGFueUludmFsaWQgPSBmYWxzZTtcbiAgICBmb3IgKGNvbnN0IGlucHV0IG9mIGZpZWxkc2V0Py5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1wcmljZS1pbnB1dF0nKSA/PyBbXSkge1xuICAgICAgY29uc3QgaW52YWxpZCA9ICFpbnB1dC5jaGVja1ZhbGlkaXR5KCk7XG4gICAgICBhbnlJbnZhbGlkIHx8PSBpbnZhbGlkO1xuICAgICAgaWYgKGludmFsaWQpIGlucHV0LnNldEF0dHJpYnV0ZSgnYXJpYS1pbnZhbGlkJywgJ3RydWUnKTtcbiAgICAgIGVsc2UgaW5wdXQucmVtb3ZlQXR0cmlidXRlKCdhcmlhLWludmFsaWQnKTtcbiAgICAgIGlmIChlcnJvcikge1xuICAgICAgICBpZiAoaW52YWxpZCkgaW5wdXQuc2V0QXR0cmlidXRlKCdhcmlhLWRlc2NyaWJlZGJ5JywgZXJyb3IuaWQpO1xuICAgICAgICBlbHNlIGlucHV0LnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1kZXNjcmliZWRieScpO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoZXJyb3IpIGVycm9yLmhpZGRlbiA9ICFhbnlJbnZhbGlkO1xuICAgIHJldHVybiBmaWVsZC5jaGVja1ZhbGlkaXR5KCk7XG4gIH1cblxuICBjbG9zZURyYXdlcigpIHtcbiAgICBjb25zdCBwYW5lbCA9IHRoaXMucGFuZWw7XG4gICAgaWYgKHBhbmVsPy5tYXRjaGVzKCc6cG9wb3Zlci1vcGVuJykpIHBhbmVsLmhpZGVQb3BvdmVyKCk7XG4gIH1cblxuICBvbkNoYW5nZSA9IChldmVudCkgPT4ge1xuICAgIGNvbnN0IHRhcmdldCA9IGV2ZW50LnRhcmdldDtcbiAgICBpZiAodGFyZ2V0Lm1hdGNoZXMoJ1tkYXRhLWZhY2V0cy1zb3J0XScpKSB7XG4gICAgICB0aGlzLnVwZGF0ZSh0aGlzLmZvcm1QYXJhbXMoKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICghdGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWZhY2V0cy1mb3JtXScpKSByZXR1cm47XG4gICAgaWYgKHRhcmdldC5tYXRjaGVzKCdwcmljZS1yYW5nZScpKSB7XG4gICAgICBjbGVhclRpbWVvdXQodGhpcy5wcmljZVRpbWVyKTtcbiAgICAgIHN5bmNGcm9tUHJpY2VSYW5nZSh0YXJnZXQpO1xuICAgIH0gZWxzZSBpZiAodGFyZ2V0LnR5cGUgPT09ICdudW1iZXInKSB7XG4gICAgICBjbGVhclRpbWVvdXQodGhpcy5wcmljZVRpbWVyKTtcbiAgICAgIGlmICghdGhpcy52YWxpZGF0ZVByaWNlKHRhcmdldCkpIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy51cGRhdGUodGhpcy5mb3JtUGFyYW1zKCkpO1xuICB9O1xuXG4gIC8qKiBJbCBjaGFuZ2UgZGVpIGNhbXBpIHByZXp6byBhcnJpdmEgc29sbyB1c2NlbmRvOiBpIHJpc3VsdGF0aSBzaSBhZ2dpb3JuYW5vIGRvcG8gdW5hIHBhdXNhLiAqL1xuICBvbklucHV0ID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgdGFyZ2V0ID0gZXZlbnQudGFyZ2V0O1xuICAgIGlmICghdGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWZhY2V0cy1mb3JtXScpKSByZXR1cm47XG4gICAgaWYgKHRhcmdldC5tYXRjaGVzKCdwcmljZS1yYW5nZScpKSB7XG4gICAgICBzeW5jRnJvbVByaWNlUmFuZ2UodGFyZ2V0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRhcmdldC50eXBlICE9PSAnbnVtYmVyJykgcmV0dXJuO1xuICAgIHN5bmNUb1ByaWNlUmFuZ2UodGFyZ2V0KTtcbiAgICBjbGVhclRpbWVvdXQodGhpcy5wcmljZVRpbWVyKTtcbiAgICB0aGlzLnByaWNlVGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmICh0aGlzLnZhbGlkYXRlUHJpY2UodGFyZ2V0KSkgdGhpcy51cGRhdGUodGhpcy5mb3JtUGFyYW1zKCkpO1xuICAgIH0sIFBSSUNFX0RFTEFZKTtcbiAgfTtcblxuICAvKiogXCJNb3N0cmEgTiBwcm9kb3R0aVwiIGRlbCBjYXNzZXR0bzogaSByaXN1bHRhdGkgc29ubyBnacOgIGFnZ2lvcm5hdGksIHNpIGNoaXVkZSBlIHNpIHRvcm5hIGzDrC4gKi9cbiAgb25TdWJtaXQgPSAoZXZlbnQpID0+IHtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIGNsZWFyVGltZW91dCh0aGlzLnByaWNlVGltZXIpO1xuICAgIGlmIChldmVudC50YXJnZXQubWF0Y2hlcygnW2RhdGEtZmFjZXRzLXNvcnQtZm9ybV0nKSkge1xuICAgICAgdGhpcy51cGRhdGUodGhpcy5mb3JtUGFyYW1zKCkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZSh0aGlzLmZvcm1QYXJhbXMoKSk7XG4gICAgaWYgKHRoaXMucGFuZWw/Lm1hdGNoZXMoJzpwb3BvdmVyLW9wZW4nKSkge1xuICAgICAgdGhpcy5jbG9zZURyYXdlcigpO1xuICAgICAgdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mYWNldHMtcmVzdWx0c10nKT8uc2Nyb2xsSW50b1ZpZXcoeyBiZWhhdmlvcjogcmVkdWNlZE1vdGlvbi5tYXRjaGVzID8gJ2F1dG8nIDogJ3Ntb290aCcsIGJsb2NrOiAnc3RhcnQnIH0pO1xuICAgIH1cbiAgfTtcblxuICBvbkNsaWNrID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgbGluayA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdhW2RhdGEtZmFjZXRzLWxpbmtdJyk7XG4gICAgaWYgKGxpbmsgJiYgIWV2ZW50Lm1ldGFLZXkgJiYgIWV2ZW50LmN0cmxLZXkgJiYgIWV2ZW50LnNoaWZ0S2V5ICYmIGV2ZW50LmJ1dHRvbiA9PT0gMCkge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGNvbnN0IHBhcmFtcyA9IG5ldyBVUkwobGluay5ocmVmLCB3aW5kb3cubG9jYXRpb24ub3JpZ2luKS5zZWFyY2hQYXJhbXM7XG4gICAgICBwYXJhbXMuZGVsZXRlKCdwYWdlJyk7XG4gICAgICAvLyBJbCBsaW5rIHNwYXJpc2NlIGNvbiBsJ2FnZ2lvcm5hbWVudG86IGlsIGZvY3VzIHZhIHN1IHVuIGVsZW1lbnRvIHZpY2lubyBjaGUgcmVzdGEgKG5lbCBjYXNzZXR0bywgaWxcbiAgICAgIC8vIHB1bHNhbnRlIGRpIGludmlvLCBjb3PDrCBub24gc2kgZXNjZSBkYWwgcGFubmVsbG8pXG4gICAgICBjb25zdCBncm91cCA9IGxpbmsuY2xvc2VzdCgnZGV0YWlsc1tkYXRhLWZhY2V0LWdyb3VwXScpO1xuICAgICAgaWYgKGdyb3VwKSB0aGlzLmZvY3VzQWZ0ZXJVcGRhdGUgPSBgJHtncm91cC5pZH0tc3VtbWFyeWA7XG4gICAgICBlbHNlIGlmIChsaW5rLmNsb3Nlc3QoJ1tkYXRhLWZhY2V0cy1wYXJ0PVwiYWN0aXZlXCJdLCBbZGF0YS1mYWNldHMtcmVzdWx0c10nKSkgdGhpcy5mb2N1c0FmdGVyVXBkYXRlID0gJ2NvdW50JztcbiAgICAgIGVsc2UgaWYgKGxpbmsuY2xvc2VzdCgnW2RhdGEtZmFjZXRzLXBhcnQ9XCJjbGVhclwiXScpKSB0aGlzLmZvY3VzQWZ0ZXJVcGRhdGUgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZhY2V0cy1zdWJtaXRdJyk/LmlkO1xuICAgICAgdGhpcy51cGRhdGUocGFyYW1zKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB0cmlnZ2VyID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLXF1aWNrLXZpZXctdXJsXScpO1xuICAgIGlmICghdHJpZ2dlcikgcmV0dXJuO1xuICAgIC8vIHF1aWNrLXZpZXcuanMgYXJyaXZhIGEgcGFnaW5hIGNhcmljYXRhOiBwcmltYSBzaSBhcHJlIGxhIHBhZ2luYSBwcm9kb3R0bywgY29tZSBzZW56YSBKU1xuICAgIGlmICghdGhpcy5xdWlja1ZpZXcpIHtcbiAgICAgIHdpbmRvdy5sb2NhdGlvbi5hc3NpZ24odHJpZ2dlci5kYXRhc2V0LnF1aWNrVmlld1VybCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMucXVpY2tWaWV3LnNob3coe1xuICAgICAgdXJsOiB0cmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsLFxuICAgICAgb3JpZ2luOiB0cmlnZ2VyLmNsb3Nlc3QoJ3Byb2R1Y3QtY2FyZCcpPy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1jYXJkLW1lZGlhXScpLFxuICAgICAgbGFiZWw6IHRyaWdnZXIuZ2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJyksXG4gICAgfSk7XG4gIH07XG5cbiAgb25JbnRlbnQgPSAoZXZlbnQpID0+IHtcbiAgICBjb25zdCB0cmlnZ2VyID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3Q/LignW2RhdGEtcXVpY2stdmlldy11cmxdJyk7XG4gICAgaWYgKHRyaWdnZXIpIHRoaXMucXVpY2tWaWV3Py5wcmVmZXRjaCh0cmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsKTtcbiAgfTtcblxuICBvbktleURvd24gPSAoZXZlbnQpID0+IHtcbiAgICAvLyBDYXNzZXR0byBhcGVydG86IFRhYiByZXN0YSBuZWwgcGFubmVsbG8gaW52ZWNlIGRpIGZpbmlyZSBzb3R0byBpbCB2ZWxvXG4gICAgaWYgKGV2ZW50LmtleSA9PT0gJ1RhYicgJiYgdGhpcy5wYW5lbD8ubWF0Y2hlcygnOnBvcG92ZXItb3BlbicpKSB7XG4gICAgICB3cmFwRm9jdXMoZXZlbnQsIHRoaXMucGFuZWwpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoZXZlbnQua2V5ICE9PSAnRXNjYXBlJyB8fCAhdGhpcy5pc1Rvb2xiYXIpIHJldHVybjtcbiAgICBjb25zdCBkZXRhaWxzID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ2RldGFpbHNbZGF0YS1mYWNldC1ncm91cF1bb3Blbl0nKTtcbiAgICBpZiAoIWRldGFpbHMpIHJldHVybjtcbiAgICBkZXRhaWxzLm9wZW4gPSBmYWxzZTtcbiAgICBkZXRhaWxzLnF1ZXJ5U2VsZWN0b3IoJ3N1bW1hcnknKT8uZm9jdXMoKTtcbiAgfTtcblxuICBvbkRvY3VtZW50Q2xpY2sgPSAoZXZlbnQpID0+IHtcbiAgICBpZiAoIXRoaXMuaXNUb29sYmFyKSByZXR1cm47XG4gICAgZm9yIChjb25zdCBkZXRhaWxzIG9mIHRoaXMucXVlcnlTZWxlY3RvckFsbCgnZGV0YWlsc1tkYXRhLWZhY2V0LWdyb3VwXVtvcGVuXScpKSB7XG4gICAgICBpZiAoIWRldGFpbHMuY29udGFpbnMoZXZlbnQudGFyZ2V0KSkgZGV0YWlscy5vcGVuID0gZmFsc2U7XG4gICAgfVxuICB9O1xuXG4gIG9uUG9wU3RhdGUgPSAoKSA9PiB7XG4gICAgLy8gVW4nYW5jb3JhIGNyZWEgdm9jaSBuZWxsYSBjcm9ub2xvZ2lhOiByaXN1bHRhdGkgY29tZSBuZWxsJ1VSTCwgc2VuemEgZXZlbnRvXG4gICAgdGhpcy5yZW5kZXIod2luZG93LmxvY2F0aW9uLmhyZWYpLmNhdGNoKChlcnJvcikgPT4ge1xuICAgICAgaWYgKGVycm9yPy5uYW1lICE9PSAnQWJvcnRFcnJvcicpIHdpbmRvdy5sb2NhdGlvbi5yZWxvYWQoKTtcbiAgICB9KTtcbiAgfTtcblxuICBnZXQgaXNUb29sYmFyKCkge1xuICAgIHJldHVybiB0aGlzLmRhdGFzZXQubGF5b3V0ID09PSAndG9vbGJhcicgJiYgZGVza3RvcC5tYXRjaGVzO1xuICB9XG5cbiAgLyoqIE51bGwgZmluY2jDqSBxdWljay12aWV3LmpzIChjYXJpY2F0byBhIHBhcnRlKSBub24gbG8gZGVmaW5pc2NlLiAqL1xuICBnZXQgcXVpY2tWaWV3KCkge1xuICAgIGNvbnN0IGVsZW1lbnQgPSB0aGlzLmRhdGFzZXQucXVpY2tWaWV3ICYmIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKHRoaXMuZGF0YXNldC5xdWlja1ZpZXcpO1xuICAgIHJldHVybiBlbGVtZW50ICYmIHR5cGVvZiBlbGVtZW50LnNob3cgPT09ICdmdW5jdGlvbicgPyBlbGVtZW50IDogbnVsbDtcbiAgfVxufVxuXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgncHJvZHVjdC1mYWNldHMnKSkge1xuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ3Byb2R1Y3QtZmFjZXRzJywgUHJvZHVjdEZhY2V0cyk7XG59XG4iXSwiZmlsZSI6ImNvbGxlY3Rpb24uRElYMUg3NlkuanMifQ==