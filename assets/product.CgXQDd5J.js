const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./product-lightbox.CR4LKwKl.js","./animate-style.fRmUAMjm.js","./resolve-elements.BqurfTi0.js","./linear.Dj-FxXQr.js","./reduced-motion.C2u-BlND.js"])))=>i.map(i=>d[i]);
import "./product-page.CcpRDMGb.js";
import { t as prefersReducedMotion } from "./reduced-motion.C2u-BlND.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/scripts/centered-item.js
/**
* Figlio al centro di un elenco orizzontale: osserva una striscia a metà, niente gestori di scroll.
* @returns {IntersectionObserver} da scollegare con disconnect()
*/
function watchCenteredItem(list, onChange) {
	const items = Array.from(list.children);
	const observer = new IntersectionObserver((entries) => {
		for (const entry of entries) if (entry.isIntersecting) onChange(items.indexOf(entry.target));
	}, {
		root: list,
		rootMargin: "0px -49% 0px -49%"
	});
	items.forEach((item) => observer.observe(item));
	return observer;
}
// frontend/scripts/product-media.js
/**
* <product-media>: galleria prodotto, dentro [data-product-part="media"] (sostituita al cambio variante). Carosello
* nativo, lightbox scaricato all'intenzione di aprirlo, player inseriti al clic: uno solo alla volta, fermo fuori
* vista (linee guida Shopify). YouTube/Vimeo si fermano con postMessage (Shopify genera gli iframe con l'API attiva).
* 3D e AR con Shopify.loadFeatures solo se il prodotto ne ha.
*/
var MODEL_VIEWER_UI_CSS = "https://cdn.shopify.com/shopifycloud/model-viewer-ui/assets/v1.0/model-viewer-ui.css";
var YOUTUBE_PAUSE = "{\"event\":\"command\",\"func\":\"pauseVideo\",\"args\":\"\"}";
var VIMEO_PAUSE = "{\"method\":\"pause\"}";
var VISIBLE_RATIO = .5;
var loadLightbox = () => __vitePreload(() => import("./product-lightbox.CR4LKwKl.js"), __vite__mapDeps([0,1,2,3,4]), import.meta.url);
/** Shopify.loadFeatures arriva da content_for_header. */
function loadFeature(name) {
	return new Promise((resolve, reject) => {
		if (!window.Shopify?.loadFeatures) {
			reject(/* @__PURE__ */ new Error(`Shopify.loadFeatures non disponibile (${name})`));
			return;
		}
		window.Shopify.loadFeatures([{
			name,
			version: "1.0",
			onLoad: (errors) => errors ? reject(errors[0]) : resolve()
		}]);
	});
}
function loadModelViewerStyles() {
	if (document.querySelector(`link[href="${MODEL_VIEWER_UI_CSS}"]`)) return;
	const link = document.createElement("link");
	link.rel = "stylesheet";
	link.href = MODEL_VIEWER_UI_CSS;
	document.head.append(link);
}
var ProductMedia = class extends HTMLElement {
	connectedCallback() {
		this.abort = new AbortController();
		const { signal } = this.abort;
		this.list = this.querySelector("[data-media-list]");
		this.counter = this.querySelector("[data-media-counter]");
		this.previousButton = this.querySelector("[data-media-previous]");
		this.nextButton = this.querySelector("[data-media-next]");
		this.thumbs = Array.from(this.querySelectorAll("[data-media-thumb]"));
		this.xrButton = this.querySelector("[data-shopify-xr]");
		this.items = Array.from(this.list?.children ?? []);
		this.modelUis = /* @__PURE__ */ new Map();
		this.index = 0;
		this.addEventListener("click", this.onClick, { signal });
		for (const type of [
			"pointerover",
			"pointerdown",
			"focusin"
		]) this.addEventListener(type, this.onIntent, { signal });
		this.addEventListener("play", this.onPlay, {
			signal,
			capture: true
		});
		if (this.items.length > 1) this.itemObserver = watchCenteredItem(this.list, (index) => this.setIndex(index));
		if (this.xrButton) this.setupXr();
	}
	disconnectedCallback() {
		this.abort.abort();
		this.itemObserver?.disconnect();
		this.playerObserver?.disconnect();
		this.lightbox?.destroy();
		this.lightbox = null;
	}
	setIndex(index) {
		this.index = index;
		if (this.counter) this.counter.textContent = String(index + 1);
		this.previousButton?.setAttribute("aria-disabled", String(index === 0));
		this.nextButton?.setAttribute("aria-disabled", String(index === this.items.length - 1));
		this.thumbs.forEach((thumb, position) => thumb.setAttribute("aria-current", String(position === index)));
		const modelId = this.items[index]?.dataset.modelId;
		if (modelId && this.xrButton) this.xrButton.setAttribute("data-shopify-model3d-id", modelId);
	}
	scrollToItem(index) {
		const item = this.items[index];
		if (!item) return;
		const itemRect = item.getBoundingClientRect();
		const listRect = this.list.getBoundingClientRect();
		const offset = itemRect.left + itemRect.width / 2 - (listRect.left + listRect.width / 2);
		this.list.scrollTo({
			left: this.list.scrollLeft + offset,
			behavior: prefersReducedMotion() ? "instant" : "smooth"
		});
	}
	activate(button) {
		const holder = button.parentElement;
		const player = holder.querySelector("template[data-media-player]")?.content.firstElementChild?.cloneNode(true);
		const element = player?.firstElementChild;
		if (!element) return;
		this.pauseAll();
		if (element.matches("iframe")) {
			const url = new URL(element.src);
			url.searchParams.set("autoplay", "1");
			element.src = url;
			if (!/autoplay/.test(element.allow)) element.allow = `${element.allow}; autoplay`;
		}
		holder.append(player);
		button.remove();
		this.observePlayer(element);
		if (element.matches("video")) element.play().catch(() => {});
		if (element.matches("model-viewer")) this.setupModel(element);
		element.focus({ preventScroll: true });
	}
	observePlayer(element) {
		this.playerObserver ??= new IntersectionObserver((entries) => {
			for (const entry of entries) if (entry.intersectionRatio < VISIBLE_RATIO) this.pause(entry.target);
		}, { threshold: [0, VISIBLE_RATIO] });
		this.playerObserver.observe(element);
	}
	pause(element) {
		if (element.matches("video")) element.pause();
		else if (element.matches("iframe")) {
			const { origin, hostname } = new URL(element.src);
			if (hostname.includes("youtube")) element.contentWindow?.postMessage(YOUTUBE_PAUSE, origin);
			else if (hostname.includes("vimeo")) element.contentWindow?.postMessage(VIMEO_PAUSE, origin);
		} else this.modelUis.get(element)?.pause();
	}
	pauseAll(except = null) {
		this.querySelectorAll("[data-media-list] :is(video, iframe, model-viewer)").forEach((element) => {
			if (element !== except) this.pause(element);
		});
	}
	async setupModel(element) {
		loadModelViewerStyles();
		try {
			await loadFeature("model-viewer-ui");
			if (element.isConnected) this.modelUis.set(element, new window.Shopify.ModelViewerUI(element));
		} catch (error) {
			console.error("[product-media] visualizzatore 3D non disponibile", error);
		}
	}
	async setupXr() {
		const models = this.querySelector("[data-product-models]");
		try {
			await loadFeature("shopify-xr");
			const addModels = () => {
				window.ShopifyXR.addModels(JSON.parse(models.textContent));
				window.ShopifyXR.setupXRElements();
			};
			if (window.ShopifyXR) addModels();
			else document.addEventListener("shopify_xr_initialized", addModels, {
				once: true,
				signal: this.abort.signal
			});
		} catch (error) {
			console.error("[product-media] realtà aumentata non disponibile", error);
		}
	}
	onPlay = (event) => this.pauseAll(event.target);
	onIntent = (event) => {
		if (event.target.closest?.("[data-media-open]")) loadLightbox().catch(() => {});
	};
	onClick = (event) => {
		const target = event.target;
		const play = target.closest("[data-media-play]");
		if (play) return this.activate(play);
		const thumb = target.closest("[data-media-thumb]");
		if (thumb) return this.scrollToItem(Number(thumb.dataset.mediaThumb));
		if (target.closest("[data-media-previous]")) return this.scrollToItem(this.index - 1);
		if (target.closest("[data-media-next]")) return this.scrollToItem(this.index + 1);
		const open = target.closest("[data-media-open]");
		if (open) this.openLightbox(open);
	};
	async openLightbox(trigger) {
		this.pauseAll();
		try {
			const { ProductLightbox } = await loadLightbox();
			if (!this.isConnected) return;
			this.lightbox ??= new ProductLightbox(this);
			this.lightbox.open(Number(trigger.dataset.mediaOpen));
		} catch (error) {
			console.error("[product-media] lightbox non disponibile", error);
			const image = trigger.parentElement.querySelector("img");
			if (image) window.location.assign(image.currentSrc || image.src);
		}
	}
};
if (!customElements.get("product-media")) customElements.define("product-media", ProductMedia);
// frontend/scripts/delivery-estimate.js
/**
* <delivery-estimate> (snippets/product-delivery-estimate.liquid): date di arrivo e tempo rimasto per la spedizione
* in giornata, dalle regole del tema. Calcolo sul calendario del negozio: Date.now() spostato del fuso di
* data-offset (±HHMM) e letto con i metodi UTC. Giorni di spedizione: lun-ven; consegna: lun-ven (+ sabato).
* Le date di chiusura valgono per entrambi (AAAA-MM-GG, oppure MM-GG per ogni anno).
*/
var DAY_MS = 864e5;
var TICK_MS = 3e4;
function offsetMinutes(value) {
	const match = /^([+-])(\d{2}):?(\d{2})$/.exec(value ?? "");
	if (!match) return 0;
	const minutes = Number(match[2]) * 60 + Number(match[3]);
	return match[1] === "-" ? -minutes : minutes;
}
var isoDate = (date) => date.toISOString().slice(0, 10);
/** Inserisce i valori nel testo tradotto come <strong>, senza passare da innerHTML. */
function fill(element, template, values) {
	const nodes = template.split(/(\{\w+\})/).map((part) => {
		const key = /^\{(\w+)\}$/.exec(part)?.[1];
		if (!key || !(key in values)) return document.createTextNode(part);
		const strong = document.createElement("strong");
		strong.className = "font-semibold";
		strong.textContent = values[key];
		return strong;
	});
	element.replaceChildren(...nodes);
}
var DeliveryEstimate = class extends HTMLElement {
	connectedCallback() {
		const data = this.dataset;
		this.offset = offsetMinutes(data.offset);
		this.cutoff = Number(data.cutoff) || 0;
		this.processing = Number(data.processing) || 0;
		this.transitMin = Number(data.transitMin) || 0;
		this.transitMax = Math.max(this.transitMin, Number(data.transitMax) || 0);
		this.saturday = data.saturday === "true";
		this.closed = new Set((data.closed ?? "").split(",").filter(Boolean));
		this.format = new Intl.DateTimeFormat(data.locale || document.documentElement.lang, {
			weekday: "short",
			day: "numeric",
			month: "short",
			timeZone: "UTC"
		});
		this.render();
		if (data.textCountdown) this.timer = setInterval(() => this.render(), TICK_MS);
	}
	disconnectedCallback() {
		clearInterval(this.timer);
	}
	/** Ora del negozio come Date "UTC": getUTCHours() = ora locale del negozio. */
	shopNow() {
		return new Date(Date.now() + this.offset * 6e4);
	}
	isClosed(date) {
		const iso = isoDate(date);
		return this.closed.has(iso) || this.closed.has(iso.slice(5));
	}
	isShippingDay(date) {
		const day = date.getUTCDay();
		return day >= 1 && day <= 5 && !this.isClosed(date);
	}
	isDeliveryDay(date) {
		const day = date.getUTCDay();
		return day >= 1 && day <= 5 || day === 6 && this.saturday ? !this.isClosed(date) : false;
	}
	/** n giorni validi dopo `date` (al massimo un anno di ricerca, per regole impossibili). */
	advance(date, count, isValid) {
		let next = date;
		for (let added = 0, guard = 0; added < count && guard < 366; guard += 1) {
			next = new Date(next.getTime() + DAY_MS);
			if (isValid.call(this, next)) added += 1;
		}
		return next;
	}
	estimate() {
		const now = this.shopNow();
		const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12));
		const shipsToday = this.isShippingDay(today) && now.getUTCHours() < this.cutoff;
		let shipDay = shipsToday ? today : this.advance(today, 1, this.isShippingDay);
		shipDay = this.advance(shipDay, this.processing, this.isShippingDay);
		const deadline = shipsToday && this.processing === 0 ? Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), this.cutoff) - now.getTime() : null;
		return {
			from: this.advance(shipDay, this.transitMin, this.isDeliveryDay),
			to: this.advance(shipDay, this.transitMax, this.isDeliveryDay),
			deadline
		};
	}
	render() {
		const data = this.dataset;
		const { from, to, deadline } = this.estimate();
		const arrival = this.querySelector("[data-delivery-arrival]");
		if (isoDate(from) === isoDate(to)) fill(arrival, data.textSingle, { date: this.format.format(from) });
		else fill(arrival, data.textRange, {
			from: this.format.format(from),
			to: this.format.format(to)
		});
		const row = this.querySelector("[data-delivery-countdown-row]");
		if (!row) return;
		const show = deadline !== null && deadline > 0;
		row.classList.toggle("hidden", !show);
		row.classList.toggle("flex", show);
		if (!show) return;
		const minutes = Math.max(1, Math.ceil(deadline / 6e4));
		const hours = Math.floor(minutes / 60);
		const time = hours > 0 ? data.textHours.replace("{hours}", hours).replace("{minutes}", minutes % 60) : data.textMinutes.replace("{minutes}", minutes);
		fill(this.querySelector("[data-delivery-countdown]"), data.textCountdown, { time });
	}
};
if (!customElements.get("delivery-estimate")) customElements.define("delivery-estimate", DeliveryEstimate);
// frontend/entrypoints/product.js
if (!("command" in HTMLButtonElement.prototype)) document.addEventListener("click", (event) => {
	const button = event.target.closest("button[commandfor][command]");
	const dialog = button && document.getElementById(button.getAttribute("commandfor"));
	if (!(dialog instanceof HTMLDialogElement)) return;
	if (button.getAttribute("command") === "show-modal") dialog.showModal();
	else if (button.getAttribute("command") === "close") dialog.close();
});
export { watchCenteredItem as t };


//# sourceMappingURL=data:application/json;base64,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T0FBTyxhQUFhLFlBQVksQ0FBQztDQUNsRixJQUFJLEVBQUUsa0JBQWtCLG9CQUFvQjtDQUM1QyxJQUFJLE9BQU8sYUFBYSxTQUFTLE1BQU0sY0FBYyxPQUFPLFVBQVU7TUFDakUsSUFBSSxPQUFPLGFBQWEsU0FBUyxNQUFNLFNBQVMsT0FBTyxNQUFNO0FBQ3BFLENBQUMiLCJuYW1lcyI6W10sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL3NjcmlwdHMvY2VudGVyZWQtaXRlbS5qcyIsIi4uL2Zyb250ZW5kL3NjcmlwdHMvcHJvZHVjdC1tZWRpYS5qcyIsIi4uL2Zyb250ZW5kL3NjcmlwdHMvZGVsaXZlcnktZXN0aW1hdGUuanMiLCIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9wcm9kdWN0LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogRmlnbGlvIGFsIGNlbnRybyBkaSB1biBlbGVuY28gb3JpenpvbnRhbGU6IG9zc2VydmEgdW5hIHN0cmlzY2lhIGEgbWV0w6AsIG5pZW50ZSBnZXN0b3JpIGRpIHNjcm9sbC5cbiAqIEByZXR1cm5zIHtJbnRlcnNlY3Rpb25PYnNlcnZlcn0gZGEgc2NvbGxlZ2FyZSBjb24gZGlzY29ubmVjdCgpXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiB3YXRjaENlbnRlcmVkSXRlbShsaXN0LCBvbkNoYW5nZSkge1xuICBjb25zdCBpdGVtcyA9IEFycmF5LmZyb20obGlzdC5jaGlsZHJlbik7XG4gIGNvbnN0IG9ic2VydmVyID0gbmV3IEludGVyc2VjdGlvbk9ic2VydmVyKFxuICAgIChlbnRyaWVzKSA9PiB7XG4gICAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIGVudHJpZXMpIHtcbiAgICAgICAgaWYgKGVudHJ5LmlzSW50ZXJzZWN0aW5nKSBvbkNoYW5nZShpdGVtcy5pbmRleE9mKGVudHJ5LnRhcmdldCkpO1xuICAgICAgfVxuICAgIH0sXG4gICAgeyByb290OiBsaXN0LCByb290TWFyZ2luOiAnMHB4IC00OSUgMHB4IC00OSUnIH0sXG4gICk7XG4gIGl0ZW1zLmZvckVhY2goKGl0ZW0pID0+IG9ic2VydmVyLm9ic2VydmUoaXRlbSkpO1xuICByZXR1cm4gb2JzZXJ2ZXI7XG59XG4iLCIvKipcbiAqIDxwcm9kdWN0LW1lZGlhPjogZ2FsbGVyaWEgcHJvZG90dG8sIGRlbnRybyBbZGF0YS1wcm9kdWN0LXBhcnQ9XCJtZWRpYVwiXSAoc29zdGl0dWl0YSBhbCBjYW1iaW8gdmFyaWFudGUpLiBDYXJvc2VsbG9cbiAqIG5hdGl2bywgbGlnaHRib3ggc2NhcmljYXRvIGFsbCdpbnRlbnppb25lIGRpIGFwcmlybG8sIHBsYXllciBpbnNlcml0aSBhbCBjbGljOiB1bm8gc29sbyBhbGxhIHZvbHRhLCBmZXJtbyBmdW9yaVxuICogdmlzdGEgKGxpbmVlIGd1aWRhIFNob3BpZnkpLiBZb3VUdWJlL1ZpbWVvIHNpIGZlcm1hbm8gY29uIHBvc3RNZXNzYWdlIChTaG9waWZ5IGdlbmVyYSBnbGkgaWZyYW1lIGNvbiBsJ0FQSSBhdHRpdmEpLlxuICogM0QgZSBBUiBjb24gU2hvcGlmeS5sb2FkRmVhdHVyZXMgc29sbyBzZSBpbCBwcm9kb3R0byBuZSBoYS5cbiAqL1xuXG5pbXBvcnQgeyBwcmVmZXJzUmVkdWNlZE1vdGlvbiB9IGZyb20gJy4vcmVkdWNlZC1tb3Rpb24uanMnO1xuaW1wb3J0IHsgd2F0Y2hDZW50ZXJlZEl0ZW0gfSBmcm9tICcuL2NlbnRlcmVkLWl0ZW0uanMnO1xuXG5jb25zdCBNT0RFTF9WSUVXRVJfVUlfQ1NTID0gJ2h0dHBzOi8vY2RuLnNob3BpZnkuY29tL3Nob3BpZnljbG91ZC9tb2RlbC12aWV3ZXItdWkvYXNzZXRzL3YxLjAvbW9kZWwtdmlld2VyLXVpLmNzcyc7XG5jb25zdCBZT1VUVUJFX1BBVVNFID0gJ3tcImV2ZW50XCI6XCJjb21tYW5kXCIsXCJmdW5jXCI6XCJwYXVzZVZpZGVvXCIsXCJhcmdzXCI6XCJcIn0nO1xuY29uc3QgVklNRU9fUEFVU0UgPSAne1wibWV0aG9kXCI6XCJwYXVzZVwifSc7XG5jb25zdCBWSVNJQkxFX1JBVElPID0gMC41OyAvLyBzb3R0byBxdWVzdGEgcXVvdGEgaW4gdmlzdGEgaWwgdmlkZW8gc2kgZmVybWFcblxuY29uc3QgbG9hZExpZ2h0Ym94ID0gKCkgPT4gaW1wb3J0KCcuL3Byb2R1Y3QtbGlnaHRib3guanMnKTtcblxuLyoqIFNob3BpZnkubG9hZEZlYXR1cmVzIGFycml2YSBkYSBjb250ZW50X2Zvcl9oZWFkZXIuICovXG5mdW5jdGlvbiBsb2FkRmVhdHVyZShuYW1lKSB7XG4gIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgaWYgKCF3aW5kb3cuU2hvcGlmeT8ubG9hZEZlYXR1cmVzKSB7XG4gICAgICByZWplY3QobmV3IEVycm9yKGBTaG9waWZ5LmxvYWRGZWF0dXJlcyBub24gZGlzcG9uaWJpbGUgKCR7bmFtZX0pYCkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB3aW5kb3cuU2hvcGlmeS5sb2FkRmVhdHVyZXMoW3sgbmFtZSwgdmVyc2lvbjogJzEuMCcsIG9uTG9hZDogKGVycm9ycykgPT4gKGVycm9ycyA/IHJlamVjdChlcnJvcnNbMF0pIDogcmVzb2x2ZSgpKSB9XSk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiBsb2FkTW9kZWxWaWV3ZXJTdHlsZXMoKSB7XG4gIGlmIChkb2N1bWVudC5xdWVyeVNlbGVjdG9yKGBsaW5rW2hyZWY9XCIke01PREVMX1ZJRVdFUl9VSV9DU1N9XCJdYCkpIHJldHVybjtcbiAgY29uc3QgbGluayA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2xpbmsnKTtcbiAgbGluay5yZWwgPSAnc3R5bGVzaGVldCc7XG4gIGxpbmsuaHJlZiA9IE1PREVMX1ZJRVdFUl9VSV9DU1M7XG4gIGRvY3VtZW50LmhlYWQuYXBwZW5kKGxpbmspO1xufVxuXG5jbGFzcyBQcm9kdWN0TWVkaWEgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gICAgY29uc3QgeyBzaWduYWwgfSA9IHRoaXMuYWJvcnQ7XG4gICAgdGhpcy5saXN0ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1tZWRpYS1saXN0XScpO1xuICAgIHRoaXMuY291bnRlciA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtbWVkaWEtY291bnRlcl0nKTtcbiAgICB0aGlzLnByZXZpb3VzQnV0dG9uID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1tZWRpYS1wcmV2aW91c10nKTtcbiAgICB0aGlzLm5leHRCdXR0b24gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLW1lZGlhLW5leHRdJyk7XG4gICAgdGhpcy50aHVtYnMgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtbWVkaWEtdGh1bWJdJykpO1xuICAgIHRoaXMueHJCdXR0b24gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXNob3BpZnkteHJdJyk7XG4gICAgdGhpcy5pdGVtcyA9IEFycmF5LmZyb20odGhpcy5saXN0Py5jaGlsZHJlbiA/PyBbXSk7XG4gICAgdGhpcy5tb2RlbFVpcyA9IG5ldyBNYXAoKTtcbiAgICB0aGlzLmluZGV4ID0gMDtcblxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2ssIHsgc2lnbmFsIH0pO1xuICAgIGZvciAoY29uc3QgdHlwZSBvZiBbJ3BvaW50ZXJvdmVyJywgJ3BvaW50ZXJkb3duJywgJ2ZvY3VzaW4nXSkgdGhpcy5hZGRFdmVudExpc3RlbmVyKHR5cGUsIHRoaXMub25JbnRlbnQsIHsgc2lnbmFsIH0pO1xuICAgIC8vIGBwbGF5YCBub24gcmlzYWxlIGlsIERPTTogc2kgY2F0dHVyYVxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigncGxheScsIHRoaXMub25QbGF5LCB7IHNpZ25hbCwgY2FwdHVyZTogdHJ1ZSB9KTtcblxuICAgIGlmICh0aGlzLml0ZW1zLmxlbmd0aCA+IDEpIHRoaXMuaXRlbU9ic2VydmVyID0gd2F0Y2hDZW50ZXJlZEl0ZW0odGhpcy5saXN0LCAoaW5kZXgpID0+IHRoaXMuc2V0SW5kZXgoaW5kZXgpKTtcbiAgICBpZiAodGhpcy54ckJ1dHRvbikgdGhpcy5zZXR1cFhyKCk7XG4gIH1cblxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLmFib3J0LmFib3J0KCk7XG4gICAgdGhpcy5pdGVtT2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcbiAgICB0aGlzLnBsYXllck9ic2VydmVyPy5kaXNjb25uZWN0KCk7XG4gICAgdGhpcy5saWdodGJveD8uZGVzdHJveSgpO1xuICAgIHRoaXMubGlnaHRib3ggPSBudWxsO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIENhcm9zZWxsbyAqL1xuXG4gIHNldEluZGV4KGluZGV4KSB7XG4gICAgdGhpcy5pbmRleCA9IGluZGV4O1xuICAgIGlmICh0aGlzLmNvdW50ZXIpIHRoaXMuY291bnRlci50ZXh0Q29udGVudCA9IFN0cmluZyhpbmRleCArIDEpO1xuICAgIHRoaXMucHJldmlvdXNCdXR0b24/LnNldEF0dHJpYnV0ZSgnYXJpYS1kaXNhYmxlZCcsIFN0cmluZyhpbmRleCA9PT0gMCkpO1xuICAgIHRoaXMubmV4dEJ1dHRvbj8uc2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJywgU3RyaW5nKGluZGV4ID09PSB0aGlzLml0ZW1zLmxlbmd0aCAtIDEpKTtcbiAgICB0aGlzLnRodW1icy5mb3JFYWNoKCh0aHVtYiwgcG9zaXRpb24pID0+IHRodW1iLnNldEF0dHJpYnV0ZSgnYXJpYS1jdXJyZW50JywgU3RyaW5nKHBvc2l0aW9uID09PSBpbmRleCkpKTtcbiAgICAvLyBcIlZlZGkgbmVsIHR1byBzcGF6aW9cIiBhcHJlIGlsIG1vZGVsbG8gaW4gdmlzdGEsIGFsdHJpbWVudGkgaWwgcHJpbW8gKGxpbmVlIGd1aWRhIFNob3BpZnkpXG4gICAgY29uc3QgbW9kZWxJZCA9IHRoaXMuaXRlbXNbaW5kZXhdPy5kYXRhc2V0Lm1vZGVsSWQ7XG4gICAgaWYgKG1vZGVsSWQgJiYgdGhpcy54ckJ1dHRvbikgdGhpcy54ckJ1dHRvbi5zZXRBdHRyaWJ1dGUoJ2RhdGEtc2hvcGlmeS1tb2RlbDNkLWlkJywgbW9kZWxJZCk7XG4gIH1cblxuICBzY3JvbGxUb0l0ZW0oaW5kZXgpIHtcbiAgICBjb25zdCBpdGVtID0gdGhpcy5pdGVtc1tpbmRleF07XG4gICAgaWYgKCFpdGVtKSByZXR1cm47XG4gICAgY29uc3QgaXRlbVJlY3QgPSBpdGVtLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGxpc3RSZWN0ID0gdGhpcy5saXN0LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IG9mZnNldCA9IGl0ZW1SZWN0LmxlZnQgKyBpdGVtUmVjdC53aWR0aCAvIDIgLSAobGlzdFJlY3QubGVmdCArIGxpc3RSZWN0LndpZHRoIC8gMik7XG4gICAgLy8gc2Nyb2xsVG8sIG5vbiBzY3JvbGxCeTogY29uIGxvIHNuYXAgb2JibGlnYXRvcmlvIHVubyBzY29ycmltZW50byByZWxhdGl2bywgYW5jaGUgZGkgbWV6em8gcGl4ZWwsIGFnZ2FuY2lhIGxvXG4gICAgLy8gc25hcCBzdWNjZXNzaXZvOyB1bm8gYXNzb2x1dG8gcXVlbGxvIHBpw7kgdmljaW5vXG4gICAgdGhpcy5saXN0LnNjcm9sbFRvKHsgbGVmdDogdGhpcy5saXN0LnNjcm9sbExlZnQgKyBvZmZzZXQsIGJlaGF2aW9yOiBwcmVmZXJzUmVkdWNlZE1vdGlvbigpID8gJ2luc3RhbnQnIDogJ3Ntb290aCcgfSk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gVmlkZW8gZSAzRCAqL1xuXG4gIGFjdGl2YXRlKGJ1dHRvbikge1xuICAgIGNvbnN0IGhvbGRlciA9IGJ1dHRvbi5wYXJlbnRFbGVtZW50O1xuICAgIGNvbnN0IHBsYXllciA9IGhvbGRlci5xdWVyeVNlbGVjdG9yKCd0ZW1wbGF0ZVtkYXRhLW1lZGlhLXBsYXllcl0nKT8uY29udGVudC5maXJzdEVsZW1lbnRDaGlsZD8uY2xvbmVOb2RlKHRydWUpO1xuICAgIGNvbnN0IGVsZW1lbnQgPSBwbGF5ZXI/LmZpcnN0RWxlbWVudENoaWxkO1xuICAgIGlmICghZWxlbWVudCkgcmV0dXJuO1xuXG4gICAgdGhpcy5wYXVzZUFsbCgpO1xuICAgIC8vIEF1dG9wbGF5OiBpbCBjbGljIMOoIGdpw6AgbGEgc2NlbHRhIGRlbCBjbGllbnRlXG4gICAgaWYgKGVsZW1lbnQubWF0Y2hlcygnaWZyYW1lJykpIHtcbiAgICAgIGNvbnN0IHVybCA9IG5ldyBVUkwoZWxlbWVudC5zcmMpO1xuICAgICAgdXJsLnNlYXJjaFBhcmFtcy5zZXQoJ2F1dG9wbGF5JywgJzEnKTtcbiAgICAgIGVsZW1lbnQuc3JjID0gdXJsO1xuICAgICAgaWYgKCEvYXV0b3BsYXkvLnRlc3QoZWxlbWVudC5hbGxvdykpIGVsZW1lbnQuYWxsb3cgPSBgJHtlbGVtZW50LmFsbG93fTsgYXV0b3BsYXlgO1xuICAgIH1cblxuICAgIGhvbGRlci5hcHBlbmQocGxheWVyKTtcbiAgICBidXR0b24ucmVtb3ZlKCk7XG4gICAgdGhpcy5vYnNlcnZlUGxheWVyKGVsZW1lbnQpO1xuXG4gICAgaWYgKGVsZW1lbnQubWF0Y2hlcygndmlkZW8nKSkgZWxlbWVudC5wbGF5KCkuY2F0Y2goKCkgPT4ge30pOyAvLyByaWZpdXRhdG86IHJlc3Rhbm8gaSBjb250cm9sbGkgbmF0aXZpXG4gICAgaWYgKGVsZW1lbnQubWF0Y2hlcygnbW9kZWwtdmlld2VyJykpIHRoaXMuc2V0dXBNb2RlbChlbGVtZW50KTtcbiAgICBlbGVtZW50LmZvY3VzKHsgcHJldmVudFNjcm9sbDogdHJ1ZSB9KTtcbiAgfVxuXG4gIG9ic2VydmVQbGF5ZXIoZWxlbWVudCkge1xuICAgIHRoaXMucGxheWVyT2JzZXJ2ZXIgPz89IG5ldyBJbnRlcnNlY3Rpb25PYnNlcnZlcihcbiAgICAgIChlbnRyaWVzKSA9PiB7XG4gICAgICAgIGZvciAoY29uc3QgZW50cnkgb2YgZW50cmllcykge1xuICAgICAgICAgIGlmIChlbnRyeS5pbnRlcnNlY3Rpb25SYXRpbyA8IFZJU0lCTEVfUkFUSU8pIHRoaXMucGF1c2UoZW50cnkudGFyZ2V0KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHsgdGhyZXNob2xkOiBbMCwgVklTSUJMRV9SQVRJT10gfSxcbiAgICApO1xuICAgIHRoaXMucGxheWVyT2JzZXJ2ZXIub2JzZXJ2ZShlbGVtZW50KTtcbiAgfVxuXG4gIHBhdXNlKGVsZW1lbnQpIHtcbiAgICBpZiAoZWxlbWVudC5tYXRjaGVzKCd2aWRlbycpKSB7XG4gICAgICBlbGVtZW50LnBhdXNlKCk7XG4gICAgfSBlbHNlIGlmIChlbGVtZW50Lm1hdGNoZXMoJ2lmcmFtZScpKSB7XG4gICAgICBjb25zdCB7IG9yaWdpbiwgaG9zdG5hbWUgfSA9IG5ldyBVUkwoZWxlbWVudC5zcmMpO1xuICAgICAgaWYgKGhvc3RuYW1lLmluY2x1ZGVzKCd5b3V0dWJlJykpIGVsZW1lbnQuY29udGVudFdpbmRvdz8ucG9zdE1lc3NhZ2UoWU9VVFVCRV9QQVVTRSwgb3JpZ2luKTtcbiAgICAgIGVsc2UgaWYgKGhvc3RuYW1lLmluY2x1ZGVzKCd2aW1lbycpKSBlbGVtZW50LmNvbnRlbnRXaW5kb3c/LnBvc3RNZXNzYWdlKFZJTUVPX1BBVVNFLCBvcmlnaW4pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1vZGVsVWlzLmdldChlbGVtZW50KT8ucGF1c2UoKTtcbiAgICB9XG4gIH1cblxuICBwYXVzZUFsbChleGNlcHQgPSBudWxsKSB7XG4gICAgdGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1tZWRpYS1saXN0XSA6aXModmlkZW8sIGlmcmFtZSwgbW9kZWwtdmlld2VyKScpLmZvckVhY2goKGVsZW1lbnQpID0+IHtcbiAgICAgIGlmIChlbGVtZW50ICE9PSBleGNlcHQpIHRoaXMucGF1c2UoZWxlbWVudCk7XG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBzZXR1cE1vZGVsKGVsZW1lbnQpIHtcbiAgICBsb2FkTW9kZWxWaWV3ZXJTdHlsZXMoKTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgbG9hZEZlYXR1cmUoJ21vZGVsLXZpZXdlci11aScpO1xuICAgICAgaWYgKGVsZW1lbnQuaXNDb25uZWN0ZWQpIHRoaXMubW9kZWxVaXMuc2V0KGVsZW1lbnQsIG5ldyB3aW5kb3cuU2hvcGlmeS5Nb2RlbFZpZXdlclVJKGVsZW1lbnQpKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3Byb2R1Y3QtbWVkaWFdIHZpc3VhbGl6emF0b3JlIDNEIG5vbiBkaXNwb25pYmlsZScsIGVycm9yKTtcbiAgICB9XG4gIH1cblxuICBhc3luYyBzZXR1cFhyKCkge1xuICAgIGNvbnN0IG1vZGVscyA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvZHVjdC1tb2RlbHNdJyk7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGxvYWRGZWF0dXJlKCdzaG9waWZ5LXhyJyk7XG4gICAgICBjb25zdCBhZGRNb2RlbHMgPSAoKSA9PiB7XG4gICAgICAgIHdpbmRvdy5TaG9waWZ5WFIuYWRkTW9kZWxzKEpTT04ucGFyc2UobW9kZWxzLnRleHRDb250ZW50KSk7XG4gICAgICAgIHdpbmRvdy5TaG9waWZ5WFIuc2V0dXBYUkVsZW1lbnRzKCk7XG4gICAgICB9O1xuICAgICAgaWYgKHdpbmRvdy5TaG9waWZ5WFIpIGFkZE1vZGVscygpO1xuICAgICAgZWxzZSBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdzaG9waWZ5X3hyX2luaXRpYWxpemVkJywgYWRkTW9kZWxzLCB7IG9uY2U6IHRydWUsIHNpZ25hbDogdGhpcy5hYm9ydC5zaWduYWwgfSk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1twcm9kdWN0LW1lZGlhXSByZWFsdMOgIGF1bWVudGF0YSBub24gZGlzcG9uaWJpbGUnLCBlcnJvcik7IC8vIGlsIHB1bHNhbnRlIHJlc3RhIG5hc2Nvc3RvXG4gICAgfVxuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEV2ZW50aSAqL1xuXG4gIG9uUGxheSA9IChldmVudCkgPT4gdGhpcy5wYXVzZUFsbChldmVudC50YXJnZXQpO1xuXG4gIG9uSW50ZW50ID0gKGV2ZW50KSA9PiB7XG4gICAgaWYgKGV2ZW50LnRhcmdldC5jbG9zZXN0Py4oJ1tkYXRhLW1lZGlhLW9wZW5dJykpIGxvYWRMaWdodGJveCgpLmNhdGNoKCgpID0+IHt9KTtcbiAgfTtcblxuICBvbkNsaWNrID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgdGFyZ2V0ID0gZXZlbnQudGFyZ2V0O1xuICAgIGNvbnN0IHBsYXkgPSB0YXJnZXQuY2xvc2VzdCgnW2RhdGEtbWVkaWEtcGxheV0nKTtcbiAgICBpZiAocGxheSkgcmV0dXJuIHRoaXMuYWN0aXZhdGUocGxheSk7XG5cbiAgICBjb25zdCB0aHVtYiA9IHRhcmdldC5jbG9zZXN0KCdbZGF0YS1tZWRpYS10aHVtYl0nKTtcbiAgICBpZiAodGh1bWIpIHJldHVybiB0aGlzLnNjcm9sbFRvSXRlbShOdW1iZXIodGh1bWIuZGF0YXNldC5tZWRpYVRodW1iKSk7XG5cbiAgICBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLW1lZGlhLXByZXZpb3VzXScpKSByZXR1cm4gdGhpcy5zY3JvbGxUb0l0ZW0odGhpcy5pbmRleCAtIDEpO1xuICAgIGlmICh0YXJnZXQuY2xvc2VzdCgnW2RhdGEtbWVkaWEtbmV4dF0nKSkgcmV0dXJuIHRoaXMuc2Nyb2xsVG9JdGVtKHRoaXMuaW5kZXggKyAxKTtcblxuICAgIGNvbnN0IG9wZW4gPSB0YXJnZXQuY2xvc2VzdCgnW2RhdGEtbWVkaWEtb3Blbl0nKTtcbiAgICBpZiAob3BlbikgdGhpcy5vcGVuTGlnaHRib3gob3Blbik7XG4gICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgfTtcblxuICBhc3luYyBvcGVuTGlnaHRib3godHJpZ2dlcikge1xuICAgIHRoaXMucGF1c2VBbGwoKTtcbiAgICB0cnkge1xuICAgICAgY29uc3QgeyBQcm9kdWN0TGlnaHRib3ggfSA9IGF3YWl0IGxvYWRMaWdodGJveCgpO1xuICAgICAgaWYgKCF0aGlzLmlzQ29ubmVjdGVkKSByZXR1cm47XG4gICAgICB0aGlzLmxpZ2h0Ym94ID8/PSBuZXcgUHJvZHVjdExpZ2h0Ym94KHRoaXMpO1xuICAgICAgdGhpcy5saWdodGJveC5vcGVuKE51bWJlcih0cmlnZ2VyLmRhdGFzZXQubWVkaWFPcGVuKSk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1twcm9kdWN0LW1lZGlhXSBsaWdodGJveCBub24gZGlzcG9uaWJpbGUnLCBlcnJvcik7XG4gICAgICBjb25zdCBpbWFnZSA9IHRyaWdnZXIucGFyZW50RWxlbWVudC5xdWVyeVNlbGVjdG9yKCdpbWcnKTtcbiAgICAgIGlmIChpbWFnZSkgd2luZG93LmxvY2F0aW9uLmFzc2lnbihpbWFnZS5jdXJyZW50U3JjIHx8IGltYWdlLnNyYyk7XG4gICAgfVxuICB9XG59XG5cbmlmICghY3VzdG9tRWxlbWVudHMuZ2V0KCdwcm9kdWN0LW1lZGlhJykpIHtcbiAgY3VzdG9tRWxlbWVudHMuZGVmaW5lKCdwcm9kdWN0LW1lZGlhJywgUHJvZHVjdE1lZGlhKTtcbn1cbiIsIi8qKlxuICogPGRlbGl2ZXJ5LWVzdGltYXRlPiAoc25pcHBldHMvcHJvZHVjdC1kZWxpdmVyeS1lc3RpbWF0ZS5saXF1aWQpOiBkYXRlIGRpIGFycml2byBlIHRlbXBvIHJpbWFzdG8gcGVyIGxhIHNwZWRpemlvbmVcbiAqIGluIGdpb3JuYXRhLCBkYWxsZSByZWdvbGUgZGVsIHRlbWEuIENhbGNvbG8gc3VsIGNhbGVuZGFyaW8gZGVsIG5lZ296aW86IERhdGUubm93KCkgc3Bvc3RhdG8gZGVsIGZ1c28gZGlcbiAqIGRhdGEtb2Zmc2V0ICjCsUhITU0pIGUgbGV0dG8gY29uIGkgbWV0b2RpIFVUQy4gR2lvcm5pIGRpIHNwZWRpemlvbmU6IGx1bi12ZW47IGNvbnNlZ25hOiBsdW4tdmVuICgrIHNhYmF0bykuXG4gKiBMZSBkYXRlIGRpIGNoaXVzdXJhIHZhbGdvbm8gcGVyIGVudHJhbWJpIChBQUFBLU1NLUdHLCBvcHB1cmUgTU0tR0cgcGVyIG9nbmkgYW5ubykuXG4gKi9cblxuY29uc3QgREFZX01TID0gODZfNDAwXzAwMDtcbmNvbnN0IFRJQ0tfTVMgPSAzMF8wMDA7XG5cbmZ1bmN0aW9uIG9mZnNldE1pbnV0ZXModmFsdWUpIHtcbiAgY29uc3QgbWF0Y2ggPSAvXihbKy1dKShcXGR7Mn0pOj8oXFxkezJ9KSQvLmV4ZWModmFsdWUgPz8gJycpO1xuICBpZiAoIW1hdGNoKSByZXR1cm4gMDtcbiAgY29uc3QgbWludXRlcyA9IE51bWJlcihtYXRjaFsyXSkgKiA2MCArIE51bWJlcihtYXRjaFszXSk7XG4gIHJldHVybiBtYXRjaFsxXSA9PT0gJy0nID8gLW1pbnV0ZXMgOiBtaW51dGVzO1xufVxuXG5jb25zdCBpc29EYXRlID0gKGRhdGUpID0+IGRhdGUudG9JU09TdHJpbmcoKS5zbGljZSgwLCAxMCk7XG5cbi8qKiBJbnNlcmlzY2UgaSB2YWxvcmkgbmVsIHRlc3RvIHRyYWRvdHRvIGNvbWUgPHN0cm9uZz4sIHNlbnphIHBhc3NhcmUgZGEgaW5uZXJIVE1MLiAqL1xuZnVuY3Rpb24gZmlsbChlbGVtZW50LCB0ZW1wbGF0ZSwgdmFsdWVzKSB7XG4gIGNvbnN0IG5vZGVzID0gdGVtcGxhdGUuc3BsaXQoLyhcXHtcXHcrXFx9KS8pLm1hcCgocGFydCkgPT4ge1xuICAgIGNvbnN0IGtleSA9IC9eXFx7KFxcdyspXFx9JC8uZXhlYyhwYXJ0KT8uWzFdO1xuICAgIGlmICgha2V5IHx8ICEoa2V5IGluIHZhbHVlcykpIHJldHVybiBkb2N1bWVudC5jcmVhdGVUZXh0Tm9kZShwYXJ0KTtcbiAgICBjb25zdCBzdHJvbmcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzdHJvbmcnKTtcbiAgICBzdHJvbmcuY2xhc3NOYW1lID0gJ2ZvbnQtc2VtaWJvbGQnO1xuICAgIHN0cm9uZy50ZXh0Q29udGVudCA9IHZhbHVlc1trZXldO1xuICAgIHJldHVybiBzdHJvbmc7XG4gIH0pO1xuICBlbGVtZW50LnJlcGxhY2VDaGlsZHJlbiguLi5ub2Rlcyk7XG59XG5cbmNsYXNzIERlbGl2ZXJ5RXN0aW1hdGUgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIGNvbnN0IGRhdGEgPSB0aGlzLmRhdGFzZXQ7XG4gICAgdGhpcy5vZmZzZXQgPSBvZmZzZXRNaW51dGVzKGRhdGEub2Zmc2V0KTtcbiAgICB0aGlzLmN1dG9mZiA9IE51bWJlcihkYXRhLmN1dG9mZikgfHwgMDtcbiAgICB0aGlzLnByb2Nlc3NpbmcgPSBOdW1iZXIoZGF0YS5wcm9jZXNzaW5nKSB8fCAwO1xuICAgIHRoaXMudHJhbnNpdE1pbiA9IE51bWJlcihkYXRhLnRyYW5zaXRNaW4pIHx8IDA7XG4gICAgdGhpcy50cmFuc2l0TWF4ID0gTWF0aC5tYXgodGhpcy50cmFuc2l0TWluLCBOdW1iZXIoZGF0YS50cmFuc2l0TWF4KSB8fCAwKTtcbiAgICB0aGlzLnNhdHVyZGF5ID0gZGF0YS5zYXR1cmRheSA9PT0gJ3RydWUnO1xuICAgIHRoaXMuY2xvc2VkID0gbmV3IFNldCgoZGF0YS5jbG9zZWQgPz8gJycpLnNwbGl0KCcsJykuZmlsdGVyKEJvb2xlYW4pKTtcbiAgICB0aGlzLmZvcm1hdCA9IG5ldyBJbnRsLkRhdGVUaW1lRm9ybWF0KGRhdGEubG9jYWxlIHx8IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5sYW5nLCB7XG4gICAgICB3ZWVrZGF5OiAnc2hvcnQnLFxuICAgICAgZGF5OiAnbnVtZXJpYycsXG4gICAgICBtb250aDogJ3Nob3J0JyxcbiAgICAgIHRpbWVab25lOiAnVVRDJyxcbiAgICB9KTtcblxuICAgIHRoaXMucmVuZGVyKCk7XG4gICAgaWYgKGRhdGEudGV4dENvdW50ZG93bikgdGhpcy50aW1lciA9IHNldEludGVydmFsKCgpID0+IHRoaXMucmVuZGVyKCksIFRJQ0tfTVMpO1xuICB9XG5cbiAgZGlzY29ubmVjdGVkQ2FsbGJhY2soKSB7XG4gICAgY2xlYXJJbnRlcnZhbCh0aGlzLnRpbWVyKTtcbiAgfVxuXG4gIC8qKiBPcmEgZGVsIG5lZ296aW8gY29tZSBEYXRlIFwiVVRDXCI6IGdldFVUQ0hvdXJzKCkgPSBvcmEgbG9jYWxlIGRlbCBuZWdvemlvLiAqL1xuICBzaG9wTm93KCkge1xuICAgIHJldHVybiBuZXcgRGF0ZShEYXRlLm5vdygpICsgdGhpcy5vZmZzZXQgKiA2MF8wMDApO1xuICB9XG5cbiAgaXNDbG9zZWQoZGF0ZSkge1xuICAgIGNvbnN0IGlzbyA9IGlzb0RhdGUoZGF0ZSk7XG4gICAgcmV0dXJuIHRoaXMuY2xvc2VkLmhhcyhpc28pIHx8IHRoaXMuY2xvc2VkLmhhcyhpc28uc2xpY2UoNSkpO1xuICB9XG5cbiAgaXNTaGlwcGluZ0RheShkYXRlKSB7XG4gICAgY29uc3QgZGF5ID0gZGF0ZS5nZXRVVENEYXkoKTtcbiAgICByZXR1cm4gZGF5ID49IDEgJiYgZGF5IDw9IDUgJiYgIXRoaXMuaXNDbG9zZWQoZGF0ZSk7XG4gIH1cblxuICBpc0RlbGl2ZXJ5RGF5KGRhdGUpIHtcbiAgICBjb25zdCBkYXkgPSBkYXRlLmdldFVUQ0RheSgpO1xuICAgIHJldHVybiAoZGF5ID49IDEgJiYgZGF5IDw9IDUpIHx8IChkYXkgPT09IDYgJiYgdGhpcy5zYXR1cmRheSkgPyAhdGhpcy5pc0Nsb3NlZChkYXRlKSA6IGZhbHNlO1xuICB9XG5cbiAgLyoqIG4gZ2lvcm5pIHZhbGlkaSBkb3BvIGBkYXRlYCAoYWwgbWFzc2ltbyB1biBhbm5vIGRpIHJpY2VyY2EsIHBlciByZWdvbGUgaW1wb3NzaWJpbGkpLiAqL1xuICBhZHZhbmNlKGRhdGUsIGNvdW50LCBpc1ZhbGlkKSB7XG4gICAgbGV0IG5leHQgPSBkYXRlO1xuICAgIGZvciAobGV0IGFkZGVkID0gMCwgZ3VhcmQgPSAwOyBhZGRlZCA8IGNvdW50ICYmIGd1YXJkIDwgMzY2OyBndWFyZCArPSAxKSB7XG4gICAgICBuZXh0ID0gbmV3IERhdGUobmV4dC5nZXRUaW1lKCkgKyBEQVlfTVMpO1xuICAgICAgaWYgKGlzVmFsaWQuY2FsbCh0aGlzLCBuZXh0KSkgYWRkZWQgKz0gMTtcbiAgICB9XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBlc3RpbWF0ZSgpIHtcbiAgICBjb25zdCBub3cgPSB0aGlzLnNob3BOb3coKTtcbiAgICBjb25zdCB0b2RheSA9IG5ldyBEYXRlKERhdGUuVVRDKG5vdy5nZXRVVENGdWxsWWVhcigpLCBub3cuZ2V0VVRDTW9udGgoKSwgbm93LmdldFVUQ0RhdGUoKSwgMTIpKTtcbiAgICBjb25zdCBzaGlwc1RvZGF5ID0gdGhpcy5pc1NoaXBwaW5nRGF5KHRvZGF5KSAmJiBub3cuZ2V0VVRDSG91cnMoKSA8IHRoaXMuY3V0b2ZmO1xuICAgIGxldCBzaGlwRGF5ID0gc2hpcHNUb2RheSA/IHRvZGF5IDogdGhpcy5hZHZhbmNlKHRvZGF5LCAxLCB0aGlzLmlzU2hpcHBpbmdEYXkpO1xuICAgIHNoaXBEYXkgPSB0aGlzLmFkdmFuY2Uoc2hpcERheSwgdGhpcy5wcm9jZXNzaW5nLCB0aGlzLmlzU2hpcHBpbmdEYXkpO1xuXG4gICAgY29uc3QgZGVhZGxpbmUgPSBzaGlwc1RvZGF5ICYmIHRoaXMucHJvY2Vzc2luZyA9PT0gMFxuICAgICAgPyBEYXRlLlVUQyh0b2RheS5nZXRVVENGdWxsWWVhcigpLCB0b2RheS5nZXRVVENNb250aCgpLCB0b2RheS5nZXRVVENEYXRlKCksIHRoaXMuY3V0b2ZmKSAtIG5vdy5nZXRUaW1lKClcbiAgICAgIDogbnVsbDtcblxuICAgIHJldHVybiB7XG4gICAgICBmcm9tOiB0aGlzLmFkdmFuY2Uoc2hpcERheSwgdGhpcy50cmFuc2l0TWluLCB0aGlzLmlzRGVsaXZlcnlEYXkpLFxuICAgICAgdG86IHRoaXMuYWR2YW5jZShzaGlwRGF5LCB0aGlzLnRyYW5zaXRNYXgsIHRoaXMuaXNEZWxpdmVyeURheSksXG4gICAgICBkZWFkbGluZSxcbiAgICB9O1xuICB9XG5cbiAgcmVuZGVyKCkge1xuICAgIGNvbnN0IGRhdGEgPSB0aGlzLmRhdGFzZXQ7XG4gICAgY29uc3QgeyBmcm9tLCB0bywgZGVhZGxpbmUgfSA9IHRoaXMuZXN0aW1hdGUoKTtcbiAgICBjb25zdCBhcnJpdmFsID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1kZWxpdmVyeS1hcnJpdmFsXScpO1xuICAgIGlmIChpc29EYXRlKGZyb20pID09PSBpc29EYXRlKHRvKSkgZmlsbChhcnJpdmFsLCBkYXRhLnRleHRTaW5nbGUsIHsgZGF0ZTogdGhpcy5mb3JtYXQuZm9ybWF0KGZyb20pIH0pO1xuICAgIGVsc2UgZmlsbChhcnJpdmFsLCBkYXRhLnRleHRSYW5nZSwgeyBmcm9tOiB0aGlzLmZvcm1hdC5mb3JtYXQoZnJvbSksIHRvOiB0aGlzLmZvcm1hdC5mb3JtYXQodG8pIH0pO1xuXG4gICAgY29uc3Qgcm93ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1kZWxpdmVyeS1jb3VudGRvd24tcm93XScpO1xuICAgIGlmICghcm93KSByZXR1cm47XG4gICAgY29uc3Qgc2hvdyA9IGRlYWRsaW5lICE9PSBudWxsICYmIGRlYWRsaW5lID4gMDtcbiAgICByb3cuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNob3cpO1xuICAgIHJvdy5jbGFzc0xpc3QudG9nZ2xlKCdmbGV4Jywgc2hvdyk7XG4gICAgaWYgKCFzaG93KSByZXR1cm47XG5cbiAgICBjb25zdCBtaW51dGVzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKGRlYWRsaW5lIC8gNjBfMDAwKSk7XG4gICAgY29uc3QgaG91cnMgPSBNYXRoLmZsb29yKG1pbnV0ZXMgLyA2MCk7XG4gICAgY29uc3QgdGltZSA9IGhvdXJzID4gMFxuICAgICAgPyBkYXRhLnRleHRIb3Vycy5yZXBsYWNlKCd7aG91cnN9JywgaG91cnMpLnJlcGxhY2UoJ3ttaW51dGVzfScsIG1pbnV0ZXMgJSA2MClcbiAgICAgIDogZGF0YS50ZXh0TWludXRlcy5yZXBsYWNlKCd7bWludXRlc30nLCBtaW51dGVzKTtcbiAgICBmaWxsKHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZGVsaXZlcnktY291bnRkb3duXScpLCBkYXRhLnRleHRDb3VudGRvd24sIHsgdGltZSB9KTtcbiAgfVxufVxuXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnZGVsaXZlcnktZXN0aW1hdGUnKSkge1xuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ2RlbGl2ZXJ5LWVzdGltYXRlJywgRGVsaXZlcnlFc3RpbWF0ZSk7XG59XG4iLCIvKipcbiAqIFBhZ2luYSBwcm9kb3R0byAoc2VjdGlvbnMvbWFpbi1wcm9kdWN0LmxpcXVpZCkuIHByb2R1Y3QtcGFnZS5qcyDDqCBjb25kaXZpc28gY29uIGwnYW50ZXByaW1hIHJhcGlkYTsgbGEgZ2FsbGVyaWFcbiAqIMOoIHNvbG8gZGkgcXVlc3RhIHBhZ2luYSAobCdhbnRlcHJpbWEgbW9zdHJhIHVuJ2ltbWFnaW5lIHNvbGEpLlxuICovXG5cbmltcG9ydCAnQC9zY3JpcHRzL3Byb2R1Y3QtcGFnZS5qcyc7XG5pbXBvcnQgJ0Avc2NyaXB0cy9wcm9kdWN0LW1lZGlhLmpzJztcbmltcG9ydCAnQC9zY3JpcHRzL2RlbGl2ZXJ5LWVzdGltYXRlLmpzJztcblxuLy8gR3VpZGEgYWxsZSB0YWdsaWU6IGNvbW1hbmQvY29tbWFuZGZvciAoc25pcHBldHMvcHJvZHVjdC1zaXplLWNoYXJ0LmxpcXVpZCkgZG92ZSBpbCBicm93c2VyIG5vbiBsaSBzdXBwb3J0YSBhbmNvcmFcbmlmICghKCdjb21tYW5kJyBpbiBIVE1MQnV0dG9uRWxlbWVudC5wcm90b3R5cGUpKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgYnV0dG9uID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ2J1dHRvbltjb21tYW5kZm9yXVtjb21tYW5kXScpO1xuICAgIGNvbnN0IGRpYWxvZyA9IGJ1dHRvbiAmJiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChidXR0b24uZ2V0QXR0cmlidXRlKCdjb21tYW5kZm9yJykpO1xuICAgIGlmICghKGRpYWxvZyBpbnN0YW5jZW9mIEhUTUxEaWFsb2dFbGVtZW50KSkgcmV0dXJuO1xuICAgIGlmIChidXR0b24uZ2V0QXR0cmlidXRlKCdjb21tYW5kJykgPT09ICdzaG93LW1vZGFsJykgZGlhbG9nLnNob3dNb2RhbCgpO1xuICAgIGVsc2UgaWYgKGJ1dHRvbi5nZXRBdHRyaWJ1dGUoJ2NvbW1hbmQnKSA9PT0gJ2Nsb3NlJykgZGlhbG9nLmNsb3NlKCk7XG4gIH0pO1xufVxuIl0sImZpbGUiOiJwcm9kdWN0LkNnWFFEZDVKLmpzIn0=