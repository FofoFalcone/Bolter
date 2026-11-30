const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./toast.D229Vpk1.js","./es.iJPt2S-F.js","./resolve-elements.BqurfTi0.js","./animate-style.fRmUAMjm.js","./linear.Dj-FxXQr.js","./spring.D11BzKLv.js","./reduced-motion.RMkcpHt6.js"])))=>i.map(i=>d[i]);
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/scripts/cart-api.js
/**
* API del carrello condivise (pagina prodotto, pagina carrello, carrello a cassetto).
*
* Tutte le modifiche passano dall'Ajax Cart API (cart/add.js, cart/change.js, cart/update.js)
* chiedendo anche l'HTML aggiornato delle section interessate (bundled section rendering):
* - header (contatore del carrello, link marcato [data-header-cart]);
* - ogni <cart-items data-section-id="…"> presente in pagina (pagina carrello, cassetto).
* Così il markup resta tutto in Liquid: qui si sostituisce solo l'HTML ricevuto.
*/
var cartRoot = () => `${window.Shopify?.routes?.root ?? "/"}cart/`;
function getHeaderSection() {
	return document.querySelector(".section-header");
}
var sectionIdOf = (element) => element?.closest(".shopify-section")?.id.replace("shopify-section-", "");
/**
* Annuncio nelle regioni live del carrello ([data-cart-status] in cassetto e pagina). Il testo è spesso lo stesso
* ("Carrello aggiornato"): va svuotato e reimpostato dopo un attimo, altrimenti i lettori di schermo non rileggono
* un testo identico al precedente.
*/
var announceTimer;
function announceCartStatus(message) {
	const regions = document.querySelectorAll("[data-cart-status]");
	regions.forEach((el) => el.textContent = "");
	clearTimeout(announceTimer);
	announceTimer = setTimeout(() => regions.forEach((el) => el.textContent = message), 100);
}
/** Id delle section da far ri-renderizzare a Shopify insieme alla modifica del carrello. */
function cartSectionIds() {
	const ids = [sectionIdOf(getHeaderSection())];
	document.querySelectorAll("cart-items[data-section-id]").forEach((el) => ids.push(el.dataset.sectionId));
	return [...new Set(ids.filter(Boolean))];
}
/**
* POST a cart/<endpoint>.js. `body` può essere FormData (form prodotto) o un oggetto (JSON).
* Aggiunge sempre le section da aggiornare. In caso di errore lancia un Error con il messaggio di Shopify.
*/
async function postCart(endpoint, body = {}) {
	const sections = cartSectionIds();
	const isForm = body instanceof FormData;
	if (isForm) {
		body.append("sections", sections.join(","));
		body.append("sections_url", window.location.pathname);
	} else body = {
		...body,
		sections,
		sections_url: window.location.pathname
	};
	const response = await fetch(`${cartRoot()}${endpoint}.js`, {
		method: "POST",
		headers: isForm ? { Accept: "application/json" } : {
			"Content-Type": "application/json",
			Accept: "application/json"
		},
		body: isForm ? body : JSON.stringify(body)
	});
	const data = await response.json();
	if (!response.ok || data.status) {
		const error = new Error(data.description || data.message || "Cart error");
		error.data = data;
		throw error;
	}
	return data;
}
/** Ricarica le section del carrello senza modifiche (es. per ripristinare dopo un errore). */
async function refreshCartSections() {
	const root = window.Shopify?.routes?.root ?? "/";
	renderCartSections(await (await fetch(`${root}?sections=${cartSectionIds().join(",")}`)).json());
}
var parse = (html) => new DOMParser().parseFromString(html, "text/html");
/** Sostituisce nel DOM le parti aggiornate: contatore dell'header e contenuto di ogni <cart-items>. */
function renderCartSections(sections) {
	if (!sections) return;
	const header = getHeaderSection();
	const headerHtml = sections[sectionIdOf(header)];
	if (headerHtml) {
		const next = parse(headerHtml).querySelector("[data-header-cart]");
		const current = header.querySelector("[data-header-cart]");
		if (next && current) current.innerHTML = next.innerHTML;
	}
	document.querySelectorAll("cart-items[data-section-id]").forEach((cartItems) => {
		const html = sections[cartItems.dataset.sectionId];
		if (!html) return;
		const next = parse(html).querySelector("cart-items");
		if (!next) return;
		const active = document.activeElement;
		const hadFocus = cartItems.contains(active);
		const activeId = hadFocus ? active.id : "";
		cartItems.innerHTML = next.innerHTML;
		if (!hadFocus) return;
		(activeId && document.getElementById(activeId) || cartItems.querySelector("[data-cart-focus]"))?.focus({ preventScroll: true });
	});
	document.dispatchEvent(new CustomEvent("cart:sections-rendered"));
}
// frontend/scripts/standard-events.js
/**
* Standard storefront events and actions (Shopify, giugno 2026).
* Doc: https://shopify.dev/docs/api/storefront-events-and-actions
*
* Il tema EMETTE eventi DOM standard (shopify:…) per le interazioni commerciali, così app e agenti
* li ascoltano senza leggere il markup o intercettare fetch. Il tema CONFIGURA le azioni
* (Shopify.actions.updateCart / openCart) che app e agenti chiamano.
*
* - Libreria ufficiale caricata dal CDN Shopify (import dinamico: niente import map né bundling).
*   Se non si carica, il tema funziona comunque: gli eventi semplicemente non vengono emessi.
* - <s-view-event>: custom element ufficiale per gli eventi di visualizzazione
*   (shopify:product:view, shopify:cart:view, shopify:collection:view), payload dal filtro Liquid
*   `standard_event_data`.
* - In sviluppo: `npm run start:events` (watch + theme dev con --standard-events-inspector).
*/
var STANDARD_EVENTS_URL = "https://cdn.shopify.com/storefront/standard-events.js";
var libraryPromise;
/** Carica (una sola volta) la libreria ufficiale degli eventi standard. Restituisce null se non disponibile. */
function loadStandardEvents() {
	libraryPromise ??= import(
		/* @vite-ignore */
		STANDARD_EVENTS_URL
).catch((error) => {
		console.warn("[standard-events] libreria non caricata: eventi standard disattivati", error);
		return null;
	});
	return libraryPromise;
}
/** Registra <s-view-event> (eventi di visualizzazione dichiarati nel Liquid). */
async function defineViewEventElement() {
	const SE = await loadStandardEvents();
	if (SE?.createViewEventElement && !customElements.get("s-view-event")) customElements.define("s-view-event", SE.createViewEventElement());
}
/** shopify:page:view — una volta per pagina, sul document, a documento pronto. */
async function dispatchPageView() {
	const SE = await loadStandardEvents();
	if (!SE?.PageViewEvent) return;
	const dispatch = () => document.dispatchEvent(new SE.PageViewEvent({ page: {
		template: document.documentElement.dataset.template ?? "",
		title: document.title,
		url: window.location.href
	} }));
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", dispatch, { once: true });
	else dispatch();
}
var errorCodeFor = (error) => error?.data?.status === 422 ? "INVALID" : "SERVICE_UNAVAILABLE";
/** Una risposta HTTP 4xx dell'Ajax Cart API è una modifica rifiutata (userErrors), non un guasto della richiesta. */
var isDeclined = (error) => typeof error?.data?.status === "number" && error.data.status < 500;
/**
* Esegue un'operazione sul carrello avvolta nell'evento standard corrispondente:
* l'evento parte PRIMA della richiesta con una promise che si risolve con il carrello aggiornato,
* oppure con userErrors (modifica rifiutata), oppure si rifiuta + shopify:cart:error (richiesta fallita).
*
* @param {object} options
* @param {EventTarget} options.target    elemento da cui emettere (prodotto, carrello, cassetto)
* @param {'CartLinesUpdateEvent'|'CartNoteUpdateEvent'|'CartDiscountUpdateEvent'|'CartAttributesUpdateEvent'} options.eventClass
* @param {object} options.payload        payload dell'evento senza `promise`
* @param {() => Promise<object>} options.run  operazione (risposta dell'Ajax Cart API)
* @param {() => Promise<object>} [options.getCart]  carrello Ajax aggiornato, se `run` non lo restituisce
*/
async function withCartEvent({ target, eventClass, payload, run, getCart }) {
	const SE = await loadStandardEvents();
	const EventClass = SE?.[eventClass];
	const deferred = EventClass?.createPromise();
	if (deferred) target.dispatchEvent(new EventClass({
		...payload,
		promise: deferred.promise
	}));
	try {
		const result = await run();
		if (deferred) {
			const ajaxCart = getCart ? await getCart() : result;
			deferred.resolve({
				cart: EventClass.createCartFromAjaxResponse(ajaxCart),
				userErrors: [],
				warnings: []
			});
		}
		return result;
	} catch (error) {
		if (deferred) {
			if (isDeclined(error)) {
				const ajaxCart = await fetchAjaxCart().catch(() => null);
				deferred.resolve({
					cart: ajaxCart ? EventClass.createCartFromAjaxResponse(ajaxCart) : null,
					userErrors: [{
						code: errorCodeFor(error),
						field: [],
						message: error.message
					}],
					warnings: []
				});
			} else {
				if (SE?.CartErrorEvent) target.dispatchEvent(new SE.CartErrorEvent({
					error: error.message,
					code: errorCodeFor(error)
				}));
				deferred.reject(error);
			}
		}
		throw error;
	}
}
async function fetchAjaxCart() {
	return (await fetch(`${window.Shopify?.routes?.root ?? "/"}cart.js`, { headers: { Accept: "application/json" } })).json();
}
/**
* shopify:product:select — al cambio delle opzioni prodotto. La promise si risolve con la variante
* calcolata dal server (`resolveVariant`), oppure null se la combinazione non esiste.
*/
async function withProductSelectEvent({ target, product, selectedOptions, resolveVariant }) {
	const SE = await loadStandardEvents();
	const deferred = SE?.ProductSelectEvent?.createPromise();
	if (deferred) target.dispatchEvent(new SE.ProductSelectEvent({
		product,
		selectedOptions,
		promise: deferred.promise
	}));
	try {
		const variant = await resolveVariant();
		deferred?.resolve({ variant: variant ?? null });
		return variant;
	} catch (error) {
		deferred?.reject(error);
		throw error;
	}
}
/**
* shopify:collection:update — al cambio di filtri o ordinamento di una collezione (dal form dei filtri).
* La promise si risolve con il numero di prodotti trovati dopo la richiesta (`run` lo restituisce),
* oppure si rifiuta se l'aggiornamento fallisce (anche se superato da una modifica successiva).
*
* @param {object} options
* @param {EventTarget} options.target   form dei filtri
* @param {object} options.payload       { collection, productFilters?, sortKey? } senza `promise`
* @param {() => Promise<number>} options.run  aggiornamento; restituisce i prodotti trovati
*/
async function withCollectionUpdateEvent({ target, payload, run }) {
	const SE = await loadStandardEvents();
	const deferred = SE?.CollectionUpdateEvent?.createPromise();
	if (deferred) target.dispatchEvent(new SE.CollectionUpdateEvent({
		...payload,
		promise: deferred.promise
	}));
	try {
		const productsCount = await run();
		deferred?.resolve({ productsCount });
		return productsCount;
	} catch (error) {
		deferred?.reject(error);
		throw error;
	}
}
/**
* shopify:search:update — ricerca inviata o filtri/ordinamento cambiati sui risultati (dal form della ricerca o
* dei filtri). La promise si risolve con il numero di risultati (`totalCount`, come da specifica) oppure si
* rifiuta se la ricerca fallisce (anche se superata da una modifica successiva).
*
* @param {object} options
* @param {EventTarget} options.target   form della ricerca o dei filtri
* @param {object} options.payload       { search: { query, productFilters?, sortKey } } senza `promise`
* @param {() => Promise<number>} options.run  ricerca; restituisce i risultati trovati
*/
async function withSearchUpdateEvent({ target, payload, run }) {
	const SE = await loadStandardEvents();
	const deferred = SE?.SearchUpdateEvent?.createPromise();
	if (deferred) target.dispatchEvent(new SE.SearchUpdateEvent({
		...payload,
		promise: deferred.promise
	}));
	try {
		const totalCount = await run();
		deferred?.resolve({ totalCount });
		return totalCount;
	} catch (error) {
		deferred?.reject(error);
		throw error;
	}
}
/**
* Riscontro di una modifica al carrello arrivata da fuori (Shopify.actions.updateCart):
* - carrello in vista (cassetto aperto o pagina carrello): il contenuto è già cambiato sotto gli occhi del cliente,
*   basta l'annuncio nella regione live del carrello;
* - altrimenti cambia solo il contatore dell'header: toast "Carrello aggiornato" con il link al carrello.
* toast.js (e Motion) si caricano solo qui, fuori dal bundle globale.
*/
function notifyExternalCartUpdate() {
	const element = document.querySelector("cart-drawer");
	const drawer = typeof element?.open === "function" ? element : null;
	const message = document.querySelector("[data-cart-status]")?.dataset.updated;
	if (element?.querySelector("dialog")?.open || document.documentElement.dataset.template === "cart") {
		if (message) announceCartStatus(message);
		return;
	}
	__vitePreload(async () => {
		const { showCartUpdatedToast } = await import("./toast.D229Vpk1.js").then((n) => n.r);
		return { showCartUpdatedToast };
	}, __vite__mapDeps([0,1,2,3,4,5,6]), import.meta.url).then(({ showCartUpdatedToast }) => showCartUpdatedToast(drawer)).catch(() => {});
}
/**
* Configura le azioni standard. Chiamata dal listener DOMContentLoaded dichiarato nel layout PRIMA di
* {{ content_for_header }} (come richiesto da Shopify), così la configurazione precede il codice delle app.
* Solo la prima configure() di ogni azione ha effetto.
*/
function configureStorefrontActions() {
	const actions = window.Shopify?.actions;
	if (!actions) return;
	actions.updateCart?.configure?.({
		eventTarget: () => document.querySelector("cart-items"),
		async handler(defaultHandler) {
			const result = await defaultHandler();
			await refreshCartSections();
			notifyExternalCartUpdate();
			return {
				...result,
				detail: {
					...result?.detail,
					handledBy: "theme"
				}
			};
		}
	});
	actions.openCart?.configure?.({ handler() {
		const drawer = document.querySelector("cart-drawer");
		if (drawer?.open) drawer.open();
		else window.location.href = `${window.Shopify?.routes?.root ?? "/"}cart`;
	} });
}
/** Avvio: chiamato da theme.js su ogni pagina. */
function initStandardEvents() {
	window.bolterTheme = {
		...window.bolterTheme,
		configureStorefrontActions
	};
	loadStandardEvents();
	defineViewEventElement();
	dispatchPageView();
	window.addEventListener("pageshow", (event) => {
		if (event.persisted) refreshCartSections().catch(() => {});
	});
}
export { withProductSelectEvent as a, getHeaderSection as c, renderCartSections as d, withCollectionUpdateEvent as i, postCart as l, initStandardEvents as n, withSearchUpdateEvent as o, withCartEvent as r, announceCartStatus as s, fetchAjaxCart as t, refreshCartSections as u };


//# sourceMappingURL=data:application/json;base64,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TUFBTSxPQUFPLEtBQUs7T0FDekIsT0FBTyxTQUFTLE9BQU8sR0FBRyxPQUFPLFNBQVMsUUFBUSxRQUFRLElBQUk7Q0FDckUsRUFDRixDQUFDO0FBQ0g7O0FBR0EsU0FBZ0IscUJBQXFCO0NBQ25DLE9BQU8sY0FBYztFQUFFLEdBQUcsT0FBTztFQUFhO0NBQTJCO0NBQ3pFLG1CQUFtQjtDQUNuQix1QkFBdUI7Q0FDdkIsaUJBQWlCO0NBSWpCLE9BQU8saUJBQWlCLGFBQWEsVUFBVTtFQUM3QyxJQUFJLE1BQU0sV0FBVyxvQkFBb0IsQ0FBQyxDQUFDLFlBQVksQ0FBQyxDQUFDO0NBQzNELENBQUM7QUFDSCIsIm5hbWVzIjpbXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvc2NyaXB0cy9jYXJ0LWFwaS5qcyIsIi4uL2Zyb250ZW5kL3NjcmlwdHMvc3RhbmRhcmQtZXZlbnRzLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxyXG4gKiBBUEkgZGVsIGNhcnJlbGxvIGNvbmRpdmlzZSAocGFnaW5hIHByb2RvdHRvLCBwYWdpbmEgY2FycmVsbG8sIGNhcnJlbGxvIGEgY2Fzc2V0dG8pLlxyXG4gKlxyXG4gKiBUdXR0ZSBsZSBtb2RpZmljaGUgcGFzc2FubyBkYWxsJ0FqYXggQ2FydCBBUEkgKGNhcnQvYWRkLmpzLCBjYXJ0L2NoYW5nZS5qcywgY2FydC91cGRhdGUuanMpXHJcbiAqIGNoaWVkZW5kbyBhbmNoZSBsJ0hUTUwgYWdnaW9ybmF0byBkZWxsZSBzZWN0aW9uIGludGVyZXNzYXRlIChidW5kbGVkIHNlY3Rpb24gcmVuZGVyaW5nKTpcclxuICogLSBoZWFkZXIgKGNvbnRhdG9yZSBkZWwgY2FycmVsbG8sIGxpbmsgbWFyY2F0byBbZGF0YS1oZWFkZXItY2FydF0pO1xyXG4gKiAtIG9nbmkgPGNhcnQtaXRlbXMgZGF0YS1zZWN0aW9uLWlkPVwi4oCmXCI+IHByZXNlbnRlIGluIHBhZ2luYSAocGFnaW5hIGNhcnJlbGxvLCBjYXNzZXR0bykuXHJcbiAqIENvc8OsIGlsIG1hcmt1cCByZXN0YSB0dXR0byBpbiBMaXF1aWQ6IHF1aSBzaSBzb3N0aXR1aXNjZSBzb2xvIGwnSFRNTCByaWNldnV0by5cclxuICovXHJcblxyXG5jb25zdCBjYXJ0Um9vdCA9ICgpID0+IGAke3dpbmRvdy5TaG9waWZ5Py5yb3V0ZXM/LnJvb3QgPz8gJy8nfWNhcnQvYDtcclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBnZXRIZWFkZXJTZWN0aW9uKCkge1xyXG4gIHJldHVybiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcuc2VjdGlvbi1oZWFkZXInKTtcclxufVxyXG5cclxuY29uc3Qgc2VjdGlvbklkT2YgPSAoZWxlbWVudCkgPT4gZWxlbWVudD8uY2xvc2VzdCgnLnNob3BpZnktc2VjdGlvbicpPy5pZC5yZXBsYWNlKCdzaG9waWZ5LXNlY3Rpb24tJywgJycpO1xyXG5cclxuLyoqXHJcbiAqIEFubnVuY2lvIG5lbGxlIHJlZ2lvbmkgbGl2ZSBkZWwgY2FycmVsbG8gKFtkYXRhLWNhcnQtc3RhdHVzXSBpbiBjYXNzZXR0byBlIHBhZ2luYSkuIElsIHRlc3RvIMOoIHNwZXNzbyBsbyBzdGVzc29cclxuICogKFwiQ2FycmVsbG8gYWdnaW9ybmF0b1wiKTogdmEgc3Z1b3RhdG8gZSByZWltcG9zdGF0byBkb3BvIHVuIGF0dGltbywgYWx0cmltZW50aSBpIGxldHRvcmkgZGkgc2NoZXJtbyBub24gcmlsZWdnb25vXHJcbiAqIHVuIHRlc3RvIGlkZW50aWNvIGFsIHByZWNlZGVudGUuXHJcbiAqL1xyXG5sZXQgYW5ub3VuY2VUaW1lcjtcclxuZXhwb3J0IGZ1bmN0aW9uIGFubm91bmNlQ2FydFN0YXR1cyhtZXNzYWdlKSB7XHJcbiAgY29uc3QgcmVnaW9ucyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWNhcnQtc3RhdHVzXScpO1xyXG4gIHJlZ2lvbnMuZm9yRWFjaCgoZWwpID0+IChlbC50ZXh0Q29udGVudCA9ICcnKSk7XHJcbiAgY2xlYXJUaW1lb3V0KGFubm91bmNlVGltZXIpO1xyXG4gIGFubm91bmNlVGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHJlZ2lvbnMuZm9yRWFjaCgoZWwpID0+IChlbC50ZXh0Q29udGVudCA9IG1lc3NhZ2UpKSwgMTAwKTtcclxufVxyXG5cclxuLyoqIElkIGRlbGxlIHNlY3Rpb24gZGEgZmFyIHJpLXJlbmRlcml6emFyZSBhIFNob3BpZnkgaW5zaWVtZSBhbGxhIG1vZGlmaWNhIGRlbCBjYXJyZWxsby4gKi9cclxuZXhwb3J0IGZ1bmN0aW9uIGNhcnRTZWN0aW9uSWRzKCkge1xyXG4gIGNvbnN0IGlkcyA9IFtzZWN0aW9uSWRPZihnZXRIZWFkZXJTZWN0aW9uKCkpXTtcclxuICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCdjYXJ0LWl0ZW1zW2RhdGEtc2VjdGlvbi1pZF0nKS5mb3JFYWNoKChlbCkgPT4gaWRzLnB1c2goZWwuZGF0YXNldC5zZWN0aW9uSWQpKTtcclxuICByZXR1cm4gWy4uLm5ldyBTZXQoaWRzLmZpbHRlcihCb29sZWFuKSldO1xyXG59XHJcblxyXG4vKipcclxuICogUE9TVCBhIGNhcnQvPGVuZHBvaW50Pi5qcy4gYGJvZHlgIHB1w7IgZXNzZXJlIEZvcm1EYXRhIChmb3JtIHByb2RvdHRvKSBvIHVuIG9nZ2V0dG8gKEpTT04pLlxyXG4gKiBBZ2dpdW5nZSBzZW1wcmUgbGUgc2VjdGlvbiBkYSBhZ2dpb3JuYXJlLiBJbiBjYXNvIGRpIGVycm9yZSBsYW5jaWEgdW4gRXJyb3IgY29uIGlsIG1lc3NhZ2dpbyBkaSBTaG9waWZ5LlxyXG4gKi9cclxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBvc3RDYXJ0KGVuZHBvaW50LCBib2R5ID0ge30pIHtcclxuICBjb25zdCBzZWN0aW9ucyA9IGNhcnRTZWN0aW9uSWRzKCk7XHJcbiAgY29uc3QgaXNGb3JtID0gYm9keSBpbnN0YW5jZW9mIEZvcm1EYXRhO1xyXG5cclxuICBpZiAoaXNGb3JtKSB7XHJcbiAgICBib2R5LmFwcGVuZCgnc2VjdGlvbnMnLCBzZWN0aW9ucy5qb2luKCcsJykpO1xyXG4gICAgYm9keS5hcHBlbmQoJ3NlY3Rpb25zX3VybCcsIHdpbmRvdy5sb2NhdGlvbi5wYXRobmFtZSk7XHJcbiAgfSBlbHNlIHtcclxuICAgIGJvZHkgPSB7IC4uLmJvZHksIHNlY3Rpb25zLCBzZWN0aW9uc191cmw6IHdpbmRvdy5sb2NhdGlvbi5wYXRobmFtZSB9O1xyXG4gIH1cclxuXHJcbiAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCBmZXRjaChgJHtjYXJ0Um9vdCgpfSR7ZW5kcG9pbnR9LmpzYCwge1xyXG4gICAgbWV0aG9kOiAnUE9TVCcsXHJcbiAgICBoZWFkZXJzOiBpc0Zvcm1cclxuICAgICAgPyB7IEFjY2VwdDogJ2FwcGxpY2F0aW9uL2pzb24nIH1cclxuICAgICAgOiB7ICdDb250ZW50LVR5cGUnOiAnYXBwbGljYXRpb24vanNvbicsIEFjY2VwdDogJ2FwcGxpY2F0aW9uL2pzb24nIH0sXHJcbiAgICBib2R5OiBpc0Zvcm0gPyBib2R5IDogSlNPTi5zdHJpbmdpZnkoYm9keSksXHJcbiAgfSk7XHJcbiAgY29uc3QgZGF0YSA9IGF3YWl0IHJlc3BvbnNlLmpzb24oKTtcclxuXHJcbiAgaWYgKCFyZXNwb25zZS5vayB8fCBkYXRhLnN0YXR1cykge1xyXG4gICAgY29uc3QgZXJyb3IgPSBuZXcgRXJyb3IoZGF0YS5kZXNjcmlwdGlvbiB8fCBkYXRhLm1lc3NhZ2UgfHwgJ0NhcnQgZXJyb3InKTtcclxuICAgIGVycm9yLmRhdGEgPSBkYXRhO1xyXG4gICAgdGhyb3cgZXJyb3I7XHJcbiAgfVxyXG4gIHJldHVybiBkYXRhO1xyXG59XHJcblxyXG4vKiogUmljYXJpY2EgbGUgc2VjdGlvbiBkZWwgY2FycmVsbG8gc2VuemEgbW9kaWZpY2hlIChlcy4gcGVyIHJpcHJpc3RpbmFyZSBkb3BvIHVuIGVycm9yZSkuICovXHJcbmV4cG9ydCBhc3luYyBmdW5jdGlvbiByZWZyZXNoQ2FydFNlY3Rpb25zKCkge1xyXG4gIGNvbnN0IHJvb3QgPSB3aW5kb3cuU2hvcGlmeT8ucm91dGVzPy5yb290ID8/ICcvJztcclxuICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGZldGNoKGAke3Jvb3R9P3NlY3Rpb25zPSR7Y2FydFNlY3Rpb25JZHMoKS5qb2luKCcsJyl9YCk7XHJcbiAgcmVuZGVyQ2FydFNlY3Rpb25zKGF3YWl0IHJlc3BvbnNlLmpzb24oKSk7XHJcbn1cclxuXHJcbmNvbnN0IHBhcnNlID0gKGh0bWwpID0+IG5ldyBET01QYXJzZXIoKS5wYXJzZUZyb21TdHJpbmcoaHRtbCwgJ3RleHQvaHRtbCcpO1xyXG5cclxuLyoqIFNvc3RpdHVpc2NlIG5lbCBET00gbGUgcGFydGkgYWdnaW9ybmF0ZTogY29udGF0b3JlIGRlbGwnaGVhZGVyIGUgY29udGVudXRvIGRpIG9nbmkgPGNhcnQtaXRlbXM+LiAqL1xyXG5leHBvcnQgZnVuY3Rpb24gcmVuZGVyQ2FydFNlY3Rpb25zKHNlY3Rpb25zKSB7XHJcbiAgaWYgKCFzZWN0aW9ucykgcmV0dXJuO1xyXG5cclxuICBjb25zdCBoZWFkZXIgPSBnZXRIZWFkZXJTZWN0aW9uKCk7XHJcbiAgY29uc3QgaGVhZGVySHRtbCA9IHNlY3Rpb25zW3NlY3Rpb25JZE9mKGhlYWRlcildO1xyXG4gIGlmIChoZWFkZXJIdG1sKSB7XHJcbiAgICBjb25zdCBuZXh0ID0gcGFyc2UoaGVhZGVySHRtbCkucXVlcnlTZWxlY3RvcignW2RhdGEtaGVhZGVyLWNhcnRdJyk7XHJcbiAgICBjb25zdCBjdXJyZW50ID0gaGVhZGVyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWhlYWRlci1jYXJ0XScpO1xyXG4gICAgLy8gU29sbyBpbCBjb250ZW51dG86IGlsIGxpbmsgcmVzdGEgbG8gc3Rlc3NvIG5vZG8sIGNvc8OsIGlsIGNhc3NldHRvIChhcGVydG8gZGEgbMOsKSBwdcOyIHJpcG9ydGFyY2kgaWwgZm9jdXNcclxuICAgIGlmIChuZXh0ICYmIGN1cnJlbnQpIGN1cnJlbnQuaW5uZXJIVE1MID0gbmV4dC5pbm5lckhUTUw7XHJcbiAgfVxyXG5cclxuICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCdjYXJ0LWl0ZW1zW2RhdGEtc2VjdGlvbi1pZF0nKS5mb3JFYWNoKChjYXJ0SXRlbXMpID0+IHtcclxuICAgIGNvbnN0IGh0bWwgPSBzZWN0aW9uc1tjYXJ0SXRlbXMuZGF0YXNldC5zZWN0aW9uSWRdO1xyXG4gICAgaWYgKCFodG1sKSByZXR1cm47XHJcbiAgICBjb25zdCBuZXh0ID0gcGFyc2UoaHRtbCkucXVlcnlTZWxlY3RvcignY2FydC1pdGVtcycpO1xyXG4gICAgaWYgKCFuZXh0KSByZXR1cm47XHJcbiAgICAvLyBTaSBzb3N0aXR1aXNjZSBpbCBjb250ZW51dG8sIG5vbiBsJ2VsZW1lbnRvOiBpbCBjdXN0b20gZWxlbWVudCAoZSBpIHN1b2kgbGlzdGVuZXIpIHJlc3RhIGxvIHN0ZXNzby5cclxuICAgIC8vIEZvY3VzOiB0b3JuYSBzdWwgY29udHJvbGxvIGNvbiBsbyBzdGVzc28gaWQgKGdsaSBpZCBkZWxsZSByaWdoZSBzb25vIHBlciBwb3NpemlvbmUsIHF1aW5kaSBkb3BvIHVuYVxyXG4gICAgLy8gcmltb3ppb25lIHZhIHN1bGxhIHJpZ2Egc3VjY2Vzc2l2YSk7IHNlIG5vbiBlc2lzdGUgcGnDuSwgc3VsIHRpdG9sbyBkZWwgY2FycmVsbG8gKFtkYXRhLWNhcnQtZm9jdXNdKS5cclxuICAgIGNvbnN0IGFjdGl2ZSA9IGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQ7XHJcbiAgICBjb25zdCBoYWRGb2N1cyA9IGNhcnRJdGVtcy5jb250YWlucyhhY3RpdmUpO1xyXG4gICAgY29uc3QgYWN0aXZlSWQgPSBoYWRGb2N1cyA/IGFjdGl2ZS5pZCA6ICcnO1xyXG4gICAgY2FydEl0ZW1zLmlubmVySFRNTCA9IG5leHQuaW5uZXJIVE1MO1xyXG4gICAgaWYgKCFoYWRGb2N1cykgcmV0dXJuO1xyXG4gICAgY29uc3QgdGFyZ2V0ID0gKGFjdGl2ZUlkICYmIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGFjdGl2ZUlkKSkgfHwgY2FydEl0ZW1zLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcnQtZm9jdXNdJyk7XHJcbiAgICB0YXJnZXQ/LmZvY3VzKHsgcHJldmVudFNjcm9sbDogdHJ1ZSB9KTtcclxuICB9KTtcclxuXHJcbiAgLy8gRGEgcXVpIHBhc3Nhbm8gdHV0dGUgbGUgbW9kaWZpY2hlIGFsIGNhcnJlbGxvICh0ZW1hLCBhcHAgY29uIFNob3BpZnkuYWN0aW9ucy51cGRhdGVDYXJ0LCByaXRvcm5vIGRhbCBiZmNhY2hlKVxyXG4gIGRvY3VtZW50LmRpc3BhdGNoRXZlbnQobmV3IEN1c3RvbUV2ZW50KCdjYXJ0OnNlY3Rpb25zLXJlbmRlcmVkJykpO1xyXG59XHJcbiIsIi8qKlxyXG4gKiBTdGFuZGFyZCBzdG9yZWZyb250IGV2ZW50cyBhbmQgYWN0aW9ucyAoU2hvcGlmeSwgZ2l1Z25vIDIwMjYpLlxyXG4gKiBEb2M6IGh0dHBzOi8vc2hvcGlmeS5kZXYvZG9jcy9hcGkvc3RvcmVmcm9udC1ldmVudHMtYW5kLWFjdGlvbnNcclxuICpcclxuICogSWwgdGVtYSBFTUVUVEUgZXZlbnRpIERPTSBzdGFuZGFyZCAoc2hvcGlmeTrigKYpIHBlciBsZSBpbnRlcmF6aW9uaSBjb21tZXJjaWFsaSwgY29zw6wgYXBwIGUgYWdlbnRpXHJcbiAqIGxpIGFzY29sdGFubyBzZW56YSBsZWdnZXJlIGlsIG1hcmt1cCBvIGludGVyY2V0dGFyZSBmZXRjaC4gSWwgdGVtYSBDT05GSUdVUkEgbGUgYXppb25pXHJcbiAqIChTaG9waWZ5LmFjdGlvbnMudXBkYXRlQ2FydCAvIG9wZW5DYXJ0KSBjaGUgYXBwIGUgYWdlbnRpIGNoaWFtYW5vLlxyXG4gKlxyXG4gKiAtIExpYnJlcmlhIHVmZmljaWFsZSBjYXJpY2F0YSBkYWwgQ0ROIFNob3BpZnkgKGltcG9ydCBkaW5hbWljbzogbmllbnRlIGltcG9ydCBtYXAgbsOpIGJ1bmRsaW5nKS5cclxuICogICBTZSBub24gc2kgY2FyaWNhLCBpbCB0ZW1hIGZ1bnppb25hIGNvbXVucXVlOiBnbGkgZXZlbnRpIHNlbXBsaWNlbWVudGUgbm9uIHZlbmdvbm8gZW1lc3NpLlxyXG4gKiAtIDxzLXZpZXctZXZlbnQ+OiBjdXN0b20gZWxlbWVudCB1ZmZpY2lhbGUgcGVyIGdsaSBldmVudGkgZGkgdmlzdWFsaXp6YXppb25lXHJcbiAqICAgKHNob3BpZnk6cHJvZHVjdDp2aWV3LCBzaG9waWZ5OmNhcnQ6dmlldywgc2hvcGlmeTpjb2xsZWN0aW9uOnZpZXcpLCBwYXlsb2FkIGRhbCBmaWx0cm8gTGlxdWlkXHJcbiAqICAgYHN0YW5kYXJkX2V2ZW50X2RhdGFgLlxyXG4gKiAtIEluIHN2aWx1cHBvOiBgbnBtIHJ1biBzdGFydDpldmVudHNgICh3YXRjaCArIHRoZW1lIGRldiBjb24gLS1zdGFuZGFyZC1ldmVudHMtaW5zcGVjdG9yKS5cclxuICovXHJcblxyXG5pbXBvcnQgeyBhbm5vdW5jZUNhcnRTdGF0dXMsIHJlZnJlc2hDYXJ0U2VjdGlvbnMgfSBmcm9tICcuL2NhcnQtYXBpLmpzJztcclxuXHJcbmNvbnN0IFNUQU5EQVJEX0VWRU5UU19VUkwgPSAnaHR0cHM6Ly9jZG4uc2hvcGlmeS5jb20vc3RvcmVmcm9udC9zdGFuZGFyZC1ldmVudHMuanMnO1xyXG5cclxubGV0IGxpYnJhcnlQcm9taXNlO1xyXG5cclxuLyoqIENhcmljYSAodW5hIHNvbGEgdm9sdGEpIGxhIGxpYnJlcmlhIHVmZmljaWFsZSBkZWdsaSBldmVudGkgc3RhbmRhcmQuIFJlc3RpdHVpc2NlIG51bGwgc2Ugbm9uIGRpc3BvbmliaWxlLiAqL1xyXG5leHBvcnQgZnVuY3Rpb24gbG9hZFN0YW5kYXJkRXZlbnRzKCkge1xyXG4gIGxpYnJhcnlQcm9taXNlID8/PSBpbXBvcnQoLyogQHZpdGUtaWdub3JlICovIFNUQU5EQVJEX0VWRU5UU19VUkwpLmNhdGNoKChlcnJvcikgPT4ge1xyXG4gICAgY29uc29sZS53YXJuKCdbc3RhbmRhcmQtZXZlbnRzXSBsaWJyZXJpYSBub24gY2FyaWNhdGE6IGV2ZW50aSBzdGFuZGFyZCBkaXNhdHRpdmF0aScsIGVycm9yKTtcclxuICAgIHJldHVybiBudWxsO1xyXG4gIH0pO1xyXG4gIHJldHVybiBsaWJyYXJ5UHJvbWlzZTtcclxufVxyXG5cclxuLyoqIFJlZ2lzdHJhIDxzLXZpZXctZXZlbnQ+IChldmVudGkgZGkgdmlzdWFsaXp6YXppb25lIGRpY2hpYXJhdGkgbmVsIExpcXVpZCkuICovXHJcbmFzeW5jIGZ1bmN0aW9uIGRlZmluZVZpZXdFdmVudEVsZW1lbnQoKSB7XHJcbiAgY29uc3QgU0UgPSBhd2FpdCBsb2FkU3RhbmRhcmRFdmVudHMoKTtcclxuICBpZiAoU0U/LmNyZWF0ZVZpZXdFdmVudEVsZW1lbnQgJiYgIWN1c3RvbUVsZW1lbnRzLmdldCgncy12aWV3LWV2ZW50JykpIHtcclxuICAgIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgncy12aWV3LWV2ZW50JywgU0UuY3JlYXRlVmlld0V2ZW50RWxlbWVudCgpKTtcclxuICB9XHJcbn1cclxuXHJcbi8qKiBzaG9waWZ5OnBhZ2U6dmlldyDigJQgdW5hIHZvbHRhIHBlciBwYWdpbmEsIHN1bCBkb2N1bWVudCwgYSBkb2N1bWVudG8gcHJvbnRvLiAqL1xyXG5hc3luYyBmdW5jdGlvbiBkaXNwYXRjaFBhZ2VWaWV3KCkge1xyXG4gIGNvbnN0IFNFID0gYXdhaXQgbG9hZFN0YW5kYXJkRXZlbnRzKCk7XHJcbiAgaWYgKCFTRT8uUGFnZVZpZXdFdmVudCkgcmV0dXJuO1xyXG4gIGNvbnN0IGRpc3BhdGNoID0gKCkgPT5cclxuICAgIGRvY3VtZW50LmRpc3BhdGNoRXZlbnQoXHJcbiAgICAgIG5ldyBTRS5QYWdlVmlld0V2ZW50KHtcclxuICAgICAgICBwYWdlOiB7XHJcbiAgICAgICAgICB0ZW1wbGF0ZTogZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LmRhdGFzZXQudGVtcGxhdGUgPz8gJycsXHJcbiAgICAgICAgICB0aXRsZTogZG9jdW1lbnQudGl0bGUsXHJcbiAgICAgICAgICB1cmw6IHdpbmRvdy5sb2NhdGlvbi5ocmVmLFxyXG4gICAgICAgIH0sXHJcbiAgICAgIH0pLFxyXG4gICAgKTtcclxuICBpZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgZGlzcGF0Y2gsIHsgb25jZTogdHJ1ZSB9KTtcclxuICBlbHNlIGRpc3BhdGNoKCk7XHJcbn1cclxuXHJcbmNvbnN0IGVycm9yQ29kZUZvciA9IChlcnJvcikgPT4gKGVycm9yPy5kYXRhPy5zdGF0dXMgPT09IDQyMiA/ICdJTlZBTElEJyA6ICdTRVJWSUNFX1VOQVZBSUxBQkxFJyk7XHJcblxyXG4vKiogVW5hIHJpc3Bvc3RhIEhUVFAgNHh4IGRlbGwnQWpheCBDYXJ0IEFQSSDDqCB1bmEgbW9kaWZpY2EgcmlmaXV0YXRhICh1c2VyRXJyb3JzKSwgbm9uIHVuIGd1YXN0byBkZWxsYSByaWNoaWVzdGEuICovXHJcbmNvbnN0IGlzRGVjbGluZWQgPSAoZXJyb3IpID0+IHR5cGVvZiBlcnJvcj8uZGF0YT8uc3RhdHVzID09PSAnbnVtYmVyJyAmJiBlcnJvci5kYXRhLnN0YXR1cyA8IDUwMDtcclxuXHJcbi8qKlxyXG4gKiBFc2VndWUgdW4nb3BlcmF6aW9uZSBzdWwgY2FycmVsbG8gYXZ2b2x0YSBuZWxsJ2V2ZW50byBzdGFuZGFyZCBjb3JyaXNwb25kZW50ZTpcclxuICogbCdldmVudG8gcGFydGUgUFJJTUEgZGVsbGEgcmljaGllc3RhIGNvbiB1bmEgcHJvbWlzZSBjaGUgc2kgcmlzb2x2ZSBjb24gaWwgY2FycmVsbG8gYWdnaW9ybmF0byxcclxuICogb3BwdXJlIGNvbiB1c2VyRXJyb3JzIChtb2RpZmljYSByaWZpdXRhdGEpLCBvcHB1cmUgc2kgcmlmaXV0YSArIHNob3BpZnk6Y2FydDplcnJvciAocmljaGllc3RhIGZhbGxpdGEpLlxyXG4gKlxyXG4gKiBAcGFyYW0ge29iamVjdH0gb3B0aW9uc1xyXG4gKiBAcGFyYW0ge0V2ZW50VGFyZ2V0fSBvcHRpb25zLnRhcmdldCAgICBlbGVtZW50byBkYSBjdWkgZW1ldHRlcmUgKHByb2RvdHRvLCBjYXJyZWxsbywgY2Fzc2V0dG8pXHJcbiAqIEBwYXJhbSB7J0NhcnRMaW5lc1VwZGF0ZUV2ZW50J3wnQ2FydE5vdGVVcGRhdGVFdmVudCd8J0NhcnREaXNjb3VudFVwZGF0ZUV2ZW50J3wnQ2FydEF0dHJpYnV0ZXNVcGRhdGVFdmVudCd9IG9wdGlvbnMuZXZlbnRDbGFzc1xyXG4gKiBAcGFyYW0ge29iamVjdH0gb3B0aW9ucy5wYXlsb2FkICAgICAgICBwYXlsb2FkIGRlbGwnZXZlbnRvIHNlbnphIGBwcm9taXNlYFxyXG4gKiBAcGFyYW0geygpID0+IFByb21pc2U8b2JqZWN0Pn0gb3B0aW9ucy5ydW4gIG9wZXJhemlvbmUgKHJpc3Bvc3RhIGRlbGwnQWpheCBDYXJ0IEFQSSlcclxuICogQHBhcmFtIHsoKSA9PiBQcm9taXNlPG9iamVjdD59IFtvcHRpb25zLmdldENhcnRdICBjYXJyZWxsbyBBamF4IGFnZ2lvcm5hdG8sIHNlIGBydW5gIG5vbiBsbyByZXN0aXR1aXNjZVxyXG4gKi9cclxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHdpdGhDYXJ0RXZlbnQoeyB0YXJnZXQsIGV2ZW50Q2xhc3MsIHBheWxvYWQsIHJ1biwgZ2V0Q2FydCB9KSB7XHJcbiAgY29uc3QgU0UgPSBhd2FpdCBsb2FkU3RhbmRhcmRFdmVudHMoKTtcclxuICBjb25zdCBFdmVudENsYXNzID0gU0U/LltldmVudENsYXNzXTtcclxuICBjb25zdCBkZWZlcnJlZCA9IEV2ZW50Q2xhc3M/LmNyZWF0ZVByb21pc2UoKTtcclxuICBpZiAoZGVmZXJyZWQpIHRhcmdldC5kaXNwYXRjaEV2ZW50KG5ldyBFdmVudENsYXNzKHsgLi4ucGF5bG9hZCwgcHJvbWlzZTogZGVmZXJyZWQucHJvbWlzZSB9KSk7XHJcblxyXG4gIHRyeSB7XHJcbiAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBydW4oKTtcclxuICAgIGlmIChkZWZlcnJlZCkge1xyXG4gICAgICBjb25zdCBhamF4Q2FydCA9IGdldENhcnQgPyBhd2FpdCBnZXRDYXJ0KCkgOiByZXN1bHQ7XHJcbiAgICAgIGRlZmVycmVkLnJlc29sdmUoeyBjYXJ0OiBFdmVudENsYXNzLmNyZWF0ZUNhcnRGcm9tQWpheFJlc3BvbnNlKGFqYXhDYXJ0KSwgdXNlckVycm9yczogW10sIHdhcm5pbmdzOiBbXSB9KTtcclxuICAgIH1cclxuICAgIHJldHVybiByZXN1bHQ7XHJcbiAgfSBjYXRjaCAoZXJyb3IpIHtcclxuICAgIGlmIChkZWZlcnJlZCkge1xyXG4gICAgICBpZiAoaXNEZWNsaW5lZChlcnJvcikpIHtcclxuICAgICAgICBjb25zdCBhamF4Q2FydCA9IGF3YWl0IGZldGNoQWpheENhcnQoKS5jYXRjaCgoKSA9PiBudWxsKTtcclxuICAgICAgICBkZWZlcnJlZC5yZXNvbHZlKHtcclxuICAgICAgICAgIGNhcnQ6IGFqYXhDYXJ0ID8gRXZlbnRDbGFzcy5jcmVhdGVDYXJ0RnJvbUFqYXhSZXNwb25zZShhamF4Q2FydCkgOiBudWxsLFxyXG4gICAgICAgICAgdXNlckVycm9yczogW3sgY29kZTogZXJyb3JDb2RlRm9yKGVycm9yKSwgZmllbGQ6IFtdLCBtZXNzYWdlOiBlcnJvci5tZXNzYWdlIH1dLFxyXG4gICAgICAgICAgd2FybmluZ3M6IFtdLFxyXG4gICAgICAgIH0pO1xyXG4gICAgICB9IGVsc2Uge1xyXG4gICAgICAgIGlmIChTRT8uQ2FydEVycm9yRXZlbnQpIHtcclxuICAgICAgICAgIHRhcmdldC5kaXNwYXRjaEV2ZW50KG5ldyBTRS5DYXJ0RXJyb3JFdmVudCh7IGVycm9yOiBlcnJvci5tZXNzYWdlLCBjb2RlOiBlcnJvckNvZGVGb3IoZXJyb3IpIH0pKTtcclxuICAgICAgICB9XHJcbiAgICAgICAgZGVmZXJyZWQucmVqZWN0KGVycm9yKTtcclxuICAgICAgfVxyXG4gICAgfVxyXG4gICAgdGhyb3cgZXJyb3I7XHJcbiAgfVxyXG59XHJcblxyXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZmV0Y2hBamF4Q2FydCgpIHtcclxuICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGZldGNoKGAke3dpbmRvdy5TaG9waWZ5Py5yb3V0ZXM/LnJvb3QgPz8gJy8nfWNhcnQuanNgLCB7XHJcbiAgICBoZWFkZXJzOiB7IEFjY2VwdDogJ2FwcGxpY2F0aW9uL2pzb24nIH0sXHJcbiAgfSk7XHJcbiAgcmV0dXJuIHJlc3BvbnNlLmpzb24oKTtcclxufVxyXG5cclxuLyoqXHJcbiAqIHNob3BpZnk6cHJvZHVjdDpzZWxlY3Qg4oCUIGFsIGNhbWJpbyBkZWxsZSBvcHppb25pIHByb2RvdHRvLiBMYSBwcm9taXNlIHNpIHJpc29sdmUgY29uIGxhIHZhcmlhbnRlXHJcbiAqIGNhbGNvbGF0YSBkYWwgc2VydmVyIChgcmVzb2x2ZVZhcmlhbnRgKSwgb3BwdXJlIG51bGwgc2UgbGEgY29tYmluYXppb25lIG5vbiBlc2lzdGUuXHJcbiAqL1xyXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gd2l0aFByb2R1Y3RTZWxlY3RFdmVudCh7IHRhcmdldCwgcHJvZHVjdCwgc2VsZWN0ZWRPcHRpb25zLCByZXNvbHZlVmFyaWFudCB9KSB7XHJcbiAgY29uc3QgU0UgPSBhd2FpdCBsb2FkU3RhbmRhcmRFdmVudHMoKTtcclxuICBjb25zdCBkZWZlcnJlZCA9IFNFPy5Qcm9kdWN0U2VsZWN0RXZlbnQ/LmNyZWF0ZVByb21pc2UoKTtcclxuICBpZiAoZGVmZXJyZWQpIHRhcmdldC5kaXNwYXRjaEV2ZW50KG5ldyBTRS5Qcm9kdWN0U2VsZWN0RXZlbnQoeyBwcm9kdWN0LCBzZWxlY3RlZE9wdGlvbnMsIHByb21pc2U6IGRlZmVycmVkLnByb21pc2UgfSkpO1xyXG4gIHRyeSB7XHJcbiAgICBjb25zdCB2YXJpYW50ID0gYXdhaXQgcmVzb2x2ZVZhcmlhbnQoKTtcclxuICAgIGRlZmVycmVkPy5yZXNvbHZlKHsgdmFyaWFudDogdmFyaWFudCA/PyBudWxsIH0pO1xyXG4gICAgcmV0dXJuIHZhcmlhbnQ7XHJcbiAgfSBjYXRjaCAoZXJyb3IpIHtcclxuICAgIGRlZmVycmVkPy5yZWplY3QoZXJyb3IpO1xyXG4gICAgdGhyb3cgZXJyb3I7XHJcbiAgfVxyXG59XHJcblxyXG4vKipcclxuICogc2hvcGlmeTpjb2xsZWN0aW9uOnVwZGF0ZSDigJQgYWwgY2FtYmlvIGRpIGZpbHRyaSBvIG9yZGluYW1lbnRvIGRpIHVuYSBjb2xsZXppb25lIChkYWwgZm9ybSBkZWkgZmlsdHJpKS5cclxuICogTGEgcHJvbWlzZSBzaSByaXNvbHZlIGNvbiBpbCBudW1lcm8gZGkgcHJvZG90dGkgdHJvdmF0aSBkb3BvIGxhIHJpY2hpZXN0YSAoYHJ1bmAgbG8gcmVzdGl0dWlzY2UpLFxyXG4gKiBvcHB1cmUgc2kgcmlmaXV0YSBzZSBsJ2FnZ2lvcm5hbWVudG8gZmFsbGlzY2UgKGFuY2hlIHNlIHN1cGVyYXRvIGRhIHVuYSBtb2RpZmljYSBzdWNjZXNzaXZhKS5cclxuICpcclxuICogQHBhcmFtIHtvYmplY3R9IG9wdGlvbnNcclxuICogQHBhcmFtIHtFdmVudFRhcmdldH0gb3B0aW9ucy50YXJnZXQgICBmb3JtIGRlaSBmaWx0cmlcclxuICogQHBhcmFtIHtvYmplY3R9IG9wdGlvbnMucGF5bG9hZCAgICAgICB7IGNvbGxlY3Rpb24sIHByb2R1Y3RGaWx0ZXJzPywgc29ydEtleT8gfSBzZW56YSBgcHJvbWlzZWBcclxuICogQHBhcmFtIHsoKSA9PiBQcm9taXNlPG51bWJlcj59IG9wdGlvbnMucnVuICBhZ2dpb3JuYW1lbnRvOyByZXN0aXR1aXNjZSBpIHByb2RvdHRpIHRyb3ZhdGlcclxuICovXHJcbmV4cG9ydCBhc3luYyBmdW5jdGlvbiB3aXRoQ29sbGVjdGlvblVwZGF0ZUV2ZW50KHsgdGFyZ2V0LCBwYXlsb2FkLCBydW4gfSkge1xyXG4gIGNvbnN0IFNFID0gYXdhaXQgbG9hZFN0YW5kYXJkRXZlbnRzKCk7XHJcbiAgY29uc3QgZGVmZXJyZWQgPSBTRT8uQ29sbGVjdGlvblVwZGF0ZUV2ZW50Py5jcmVhdGVQcm9taXNlKCk7XHJcbiAgaWYgKGRlZmVycmVkKSB0YXJnZXQuZGlzcGF0Y2hFdmVudChuZXcgU0UuQ29sbGVjdGlvblVwZGF0ZUV2ZW50KHsgLi4ucGF5bG9hZCwgcHJvbWlzZTogZGVmZXJyZWQucHJvbWlzZSB9KSk7XHJcbiAgdHJ5IHtcclxuICAgIGNvbnN0IHByb2R1Y3RzQ291bnQgPSBhd2FpdCBydW4oKTtcclxuICAgIGRlZmVycmVkPy5yZXNvbHZlKHsgcHJvZHVjdHNDb3VudCB9KTtcclxuICAgIHJldHVybiBwcm9kdWN0c0NvdW50O1xyXG4gIH0gY2F0Y2ggKGVycm9yKSB7XHJcbiAgICBkZWZlcnJlZD8ucmVqZWN0KGVycm9yKTtcclxuICAgIHRocm93IGVycm9yO1xyXG4gIH1cclxufVxyXG5cclxuLyoqXHJcbiAqIHNob3BpZnk6c2VhcmNoOnVwZGF0ZSDigJQgcmljZXJjYSBpbnZpYXRhIG8gZmlsdHJpL29yZGluYW1lbnRvIGNhbWJpYXRpIHN1aSByaXN1bHRhdGkgKGRhbCBmb3JtIGRlbGxhIHJpY2VyY2Egb1xyXG4gKiBkZWkgZmlsdHJpKS4gTGEgcHJvbWlzZSBzaSByaXNvbHZlIGNvbiBpbCBudW1lcm8gZGkgcmlzdWx0YXRpIChgdG90YWxDb3VudGAsIGNvbWUgZGEgc3BlY2lmaWNhKSBvcHB1cmUgc2lcclxuICogcmlmaXV0YSBzZSBsYSByaWNlcmNhIGZhbGxpc2NlIChhbmNoZSBzZSBzdXBlcmF0YSBkYSB1bmEgbW9kaWZpY2Egc3VjY2Vzc2l2YSkuXHJcbiAqXHJcbiAqIEBwYXJhbSB7b2JqZWN0fSBvcHRpb25zXHJcbiAqIEBwYXJhbSB7RXZlbnRUYXJnZXR9IG9wdGlvbnMudGFyZ2V0ICAgZm9ybSBkZWxsYSByaWNlcmNhIG8gZGVpIGZpbHRyaVxyXG4gKiBAcGFyYW0ge29iamVjdH0gb3B0aW9ucy5wYXlsb2FkICAgICAgIHsgc2VhcmNoOiB7IHF1ZXJ5LCBwcm9kdWN0RmlsdGVycz8sIHNvcnRLZXkgfSB9IHNlbnphIGBwcm9taXNlYFxyXG4gKiBAcGFyYW0geygpID0+IFByb21pc2U8bnVtYmVyPn0gb3B0aW9ucy5ydW4gIHJpY2VyY2E7IHJlc3RpdHVpc2NlIGkgcmlzdWx0YXRpIHRyb3ZhdGlcclxuICovXHJcbmV4cG9ydCBhc3luYyBmdW5jdGlvbiB3aXRoU2VhcmNoVXBkYXRlRXZlbnQoeyB0YXJnZXQsIHBheWxvYWQsIHJ1biB9KSB7XHJcbiAgY29uc3QgU0UgPSBhd2FpdCBsb2FkU3RhbmRhcmRFdmVudHMoKTtcclxuICBjb25zdCBkZWZlcnJlZCA9IFNFPy5TZWFyY2hVcGRhdGVFdmVudD8uY3JlYXRlUHJvbWlzZSgpO1xyXG4gIGlmIChkZWZlcnJlZCkgdGFyZ2V0LmRpc3BhdGNoRXZlbnQobmV3IFNFLlNlYXJjaFVwZGF0ZUV2ZW50KHsgLi4ucGF5bG9hZCwgcHJvbWlzZTogZGVmZXJyZWQucHJvbWlzZSB9KSk7XHJcbiAgdHJ5IHtcclxuICAgIGNvbnN0IHRvdGFsQ291bnQgPSBhd2FpdCBydW4oKTtcclxuICAgIGRlZmVycmVkPy5yZXNvbHZlKHsgdG90YWxDb3VudCB9KTtcclxuICAgIHJldHVybiB0b3RhbENvdW50O1xyXG4gIH0gY2F0Y2ggKGVycm9yKSB7XHJcbiAgICBkZWZlcnJlZD8ucmVqZWN0KGVycm9yKTtcclxuICAgIHRocm93IGVycm9yO1xyXG4gIH1cclxufVxyXG5cclxuLyoqXHJcbiAqIFJpc2NvbnRybyBkaSB1bmEgbW9kaWZpY2EgYWwgY2FycmVsbG8gYXJyaXZhdGEgZGEgZnVvcmkgKFNob3BpZnkuYWN0aW9ucy51cGRhdGVDYXJ0KTpcclxuICogLSBjYXJyZWxsbyBpbiB2aXN0YSAoY2Fzc2V0dG8gYXBlcnRvIG8gcGFnaW5hIGNhcnJlbGxvKTogaWwgY29udGVudXRvIMOoIGdpw6AgY2FtYmlhdG8gc290dG8gZ2xpIG9jY2hpIGRlbCBjbGllbnRlLFxyXG4gKiAgIGJhc3RhIGwnYW5udW5jaW8gbmVsbGEgcmVnaW9uZSBsaXZlIGRlbCBjYXJyZWxsbztcclxuICogLSBhbHRyaW1lbnRpIGNhbWJpYSBzb2xvIGlsIGNvbnRhdG9yZSBkZWxsJ2hlYWRlcjogdG9hc3QgXCJDYXJyZWxsbyBhZ2dpb3JuYXRvXCIgY29uIGlsIGxpbmsgYWwgY2FycmVsbG8uXHJcbiAqIHRvYXN0LmpzIChlIE1vdGlvbikgc2kgY2FyaWNhbm8gc29sbyBxdWksIGZ1b3JpIGRhbCBidW5kbGUgZ2xvYmFsZS5cclxuICovXHJcbmZ1bmN0aW9uIG5vdGlmeUV4dGVybmFsQ2FydFVwZGF0ZSgpIHtcclxuICBjb25zdCBlbGVtZW50ID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignY2FydC1kcmF3ZXInKTtcclxuICAvLyBTb2xvIHNlIGlsIGN1c3RvbSBlbGVtZW50IMOoIGdpw6AgZGVmaW5pdG8gKGNhcnQuanMgY2FyaWNhdG8pOiBhbHRyaW1lbnRpIGlsIGxpbmsgcG9ydGEgYWxsYSBwYWdpbmEgY2FycmVsbG9cclxuICBjb25zdCBkcmF3ZXIgPSB0eXBlb2YgZWxlbWVudD8ub3BlbiA9PT0gJ2Z1bmN0aW9uJyA/IGVsZW1lbnQgOiBudWxsO1xyXG4gIGNvbnN0IG1lc3NhZ2UgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1jYXJ0LXN0YXR1c10nKT8uZGF0YXNldC51cGRhdGVkO1xyXG4gIGlmIChlbGVtZW50Py5xdWVyeVNlbGVjdG9yKCdkaWFsb2cnKT8ub3BlbiB8fCBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuZGF0YXNldC50ZW1wbGF0ZSA9PT0gJ2NhcnQnKSB7XHJcbiAgICBpZiAobWVzc2FnZSkgYW5ub3VuY2VDYXJ0U3RhdHVzKG1lc3NhZ2UpO1xyXG4gICAgcmV0dXJuO1xyXG4gIH1cclxuICBpbXBvcnQoJy4vdG9hc3QuanMnKVxyXG4gICAgLnRoZW4oKHsgc2hvd0NhcnRVcGRhdGVkVG9hc3QgfSkgPT4gc2hvd0NhcnRVcGRhdGVkVG9hc3QoZHJhd2VyKSlcclxuICAgIC5jYXRjaCgoKSA9PiB7fSk7XHJcbn1cclxuXHJcbi8qKlxyXG4gKiBDb25maWd1cmEgbGUgYXppb25pIHN0YW5kYXJkLiBDaGlhbWF0YSBkYWwgbGlzdGVuZXIgRE9NQ29udGVudExvYWRlZCBkaWNoaWFyYXRvIG5lbCBsYXlvdXQgUFJJTUEgZGlcclxuICoge3sgY29udGVudF9mb3JfaGVhZGVyIH19IChjb21lIHJpY2hpZXN0byBkYSBTaG9waWZ5KSwgY29zw6wgbGEgY29uZmlndXJhemlvbmUgcHJlY2VkZSBpbCBjb2RpY2UgZGVsbGUgYXBwLlxyXG4gKiBTb2xvIGxhIHByaW1hIGNvbmZpZ3VyZSgpIGRpIG9nbmkgYXppb25lIGhhIGVmZmV0dG8uXHJcbiAqL1xyXG5leHBvcnQgZnVuY3Rpb24gY29uZmlndXJlU3RvcmVmcm9udEFjdGlvbnMoKSB7XHJcbiAgY29uc3QgYWN0aW9ucyA9IHdpbmRvdy5TaG9waWZ5Py5hY3Rpb25zO1xyXG4gIGlmICghYWN0aW9ucykgcmV0dXJuO1xyXG5cclxuICAvLyB1cGRhdGVDYXJ0IChjaGlhbWF0YSBkYSBhcHAvYWdlbnRpLCBtYWkgZGFsIHRlbWEpOiBTaG9waWZ5IHNjcml2ZSBpbCBjYXJyZWxsbyBlZCBlbWV0dGUgZGEgc8OpIGdsaSBldmVudGkgY2FydDoqO1xyXG4gIC8vIGlsIHRlbWEgYWdnaW9ybmEgaGVhZGVyLCBjYXNzZXR0byBlIHBhZ2luYSBjYXJyZWxsbyBzZW56YSByaWNhcmljYXJlIGUgc2VuemEgZW1ldHRlcmUgZXZlbnRpIGRvcHBpLCBwb2kgZGljZSBhbFxyXG4gIC8vIGNsaWVudGUgY29zYSDDqCBjYW1iaWF0byAoZ2xpIGFnZW50aSBXZWJNQ1AgbGF2b3Jhbm8gbmVsbGEgc3VhIHNjaGVkYSkuXHJcbiAgYWN0aW9ucy51cGRhdGVDYXJ0Py5jb25maWd1cmU/Lih7XHJcbiAgICBldmVudFRhcmdldDogKCkgPT4gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignY2FydC1pdGVtcycpLFxyXG4gICAgYXN5bmMgaGFuZGxlcihkZWZhdWx0SGFuZGxlcikge1xyXG4gICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBkZWZhdWx0SGFuZGxlcigpO1xyXG4gICAgICBhd2FpdCByZWZyZXNoQ2FydFNlY3Rpb25zKCk7XHJcbiAgICAgIG5vdGlmeUV4dGVybmFsQ2FydFVwZGF0ZSgpO1xyXG4gICAgICByZXR1cm4geyAuLi5yZXN1bHQsIGRldGFpbDogeyAuLi5yZXN1bHQ/LmRldGFpbCwgaGFuZGxlZEJ5OiAndGhlbWUnIH0gfTtcclxuICAgIH0sXHJcbiAgfSk7XHJcblxyXG4gIC8vIG9wZW5DYXJ0OiBpbCBjYXNzZXR0byBzZSBhdHRpdm8sIGFsdHJpbWVudGkgbGEgcGFnaW5hIGNhcnJlbGxvLlxyXG4gIGFjdGlvbnMub3BlbkNhcnQ/LmNvbmZpZ3VyZT8uKHtcclxuICAgIGhhbmRsZXIoKSB7XHJcbiAgICAgIGNvbnN0IGRyYXdlciA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJ2NhcnQtZHJhd2VyJyk7XHJcbiAgICAgIGlmIChkcmF3ZXI/Lm9wZW4pIGRyYXdlci5vcGVuKCk7XHJcbiAgICAgIGVsc2Ugd2luZG93LmxvY2F0aW9uLmhyZWYgPSBgJHt3aW5kb3cuU2hvcGlmeT8ucm91dGVzPy5yb290ID8/ICcvJ31jYXJ0YDtcclxuICAgIH0sXHJcbiAgfSk7XHJcbn1cclxuXHJcbi8qKiBBdnZpbzogY2hpYW1hdG8gZGEgdGhlbWUuanMgc3Ugb2duaSBwYWdpbmEuICovXHJcbmV4cG9ydCBmdW5jdGlvbiBpbml0U3RhbmRhcmRFdmVudHMoKSB7XHJcbiAgd2luZG93LmJvbHRlclRoZW1lID0geyAuLi53aW5kb3cuYm9sdGVyVGhlbWUsIGNvbmZpZ3VyZVN0b3JlZnJvbnRBY3Rpb25zIH07XHJcbiAgbG9hZFN0YW5kYXJkRXZlbnRzKCk7XHJcbiAgZGVmaW5lVmlld0V2ZW50RWxlbWVudCgpO1xyXG4gIGRpc3BhdGNoUGFnZVZpZXcoKTtcclxuXHJcbiAgLy8gUGFnaW5hIHJpcHJpc3RpbmF0YSBkYWxsYSBiYWNrL2ZvcndhcmQgY2FjaGUgKHB1bHNhbnRlIFwiaW5kaWV0cm9cIik6IGlsIGNhcnJlbGxvIHB1w7IgZXNzZXJlIGNhbWJpYXRvXHJcbiAgLy8gbmVsIGZyYXR0ZW1wbyAoZXMuIGFydGljb2xpIHJpbW9zc2kgbmVsbGEgcGFnaW5hIGNhcnJlbGxvKSDihpIgcmlhbGxpbmVhIGhlYWRlciBlIGNhcnJlbGxpLlxyXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwYWdlc2hvdycsIChldmVudCkgPT4ge1xyXG4gICAgaWYgKGV2ZW50LnBlcnNpc3RlZCkgcmVmcmVzaENhcnRTZWN0aW9ucygpLmNhdGNoKCgpID0+IHt9KTtcclxuICB9KTtcclxufVxyXG4iXSwiZmlsZSI6InN0YW5kYXJkLWV2ZW50cy5CQ3lLQXBSMS5qcyJ9