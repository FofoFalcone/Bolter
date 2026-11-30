const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./carousel-effects.Bfjx1EAL.js","./animate-style.fRmUAMjm.js","./resolve-elements.BqurfTi0.js","./linear.Dj-FxXQr.js","./es.iJPt2S-F.js"])))=>i.map(i=>d[i]);
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/entrypoints/carousel.js
/**
* Carosello — custom element <carousel-slider> (sections/carousel.liquid).
*
* Codice originale con API native: dagli esempi "Carousel" di Motion+ solo le idee.
* Lo scorrimento resta quello del browser (scroll-snap): tocco, rotella, trackpad e tastiera funzionano anche senza
* questo script. Qui si aggiungono:
* - frecce e paginazione (pallini, contatore o barra). Una pagina è ciò che entra nello schermo, calcolata sulle
*   larghezze reali: slide larghe e strette possono convivere;
* - trascinamento col mouse (il tocco è già nativo). Lo snap si spegne durante il gesto, altrimenti il browser
*   riporterebbe la traccia alla slide più vicina a ogni movimento;
* - scorrimento automatico opzionale, con pausa (WCAG 2.2.2). Si ferma al passaggio del mouse, col focus, fuori dallo
*   schermo e per sempre dopo un gesto del cliente; mai con movimento ridotto né nel theme editor;
* - effetti e barra: frontend/entrypoints/carousel-effects.js, importato solo se servono.
*
* Non gestisce la direzione da destra a sinistra: il layout non imposta `dir` e le lingue del tema sono italiano e inglese.
*/
var DOT_SIZE = 24;
var ROW_GAP = 16;
var SETTLE_DELAY = 140;
var DRAG_THRESHOLD = 5;
var DRAG_PROJECTION = 180;
var prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var clamp = (value, min, max) => Math.min(Math.max(value, min), max);
var CarouselSlider = class extends HTMLElement {
	connectedCallback() {
		this.track = this.querySelector("[data-carousel-track]");
		this.slides = Array.from(this.track?.children ?? []);
		this.toggleAttribute("data-static", this.slides.length === 0);
		if (this.slides.length === 0) return;
		this.abort = new AbortController();
		const { signal } = this.abort;
		this.previousButtons = this.querySelectorAll("[data-carousel-previous]");
		this.nextButtons = this.querySelectorAll("[data-carousel-next]");
		this.dots = this.querySelector("[data-carousel-dots]");
		this.dotTemplate = this.querySelector("[data-carousel-dot-template]");
		this.count = this.querySelector("[data-carousel-count]");
		this.current = this.querySelector("[data-carousel-current]");
		this.total = this.querySelector("[data-carousel-total]");
		this.status = this.querySelector("[data-carousel-status]");
		this.progressBar = this.querySelector("[data-carousel-progress]");
		this.toggle = this.querySelector("[data-carousel-toggle]");
		this.pages = [0];
		this.stops = [0];
		this.page = 0;
		this.metrics = null;
		this.progressStart = void 0;
		this.atStart = this.atEnd = void 0;
		this.pendingSlide = void 0;
		this.effects = this.effectName = this.stopEffect = this.stopProgress = null;
		this.addEventListener("click", this.onClick, { signal });
		for (const type of ["pointerover", "focusin"]) this.addEventListener(type, this.onIntent, { signal });
		this.track.addEventListener("scroll", this.onScroll, {
			signal,
			passive: true
		});
		this.track.addEventListener("pointerdown", this.onPointerDown, { signal });
		this.track.addEventListener("dragstart", (event) => event.preventDefault(), { signal });
		this.track.addEventListener("touchstart", () => this.stopAutoplay(), {
			signal,
			passive: true
		});
		document.addEventListener("shopify:block:select", this.onBlockSelect, { signal });
		this.setupEffects(signal);
		this.setupAutoplay(signal);
		this.resizeObserver = new ResizeObserver(() => this.measure());
		this.resizeObserver.observe(this.track);
	}
	disconnectedCallback() {
		this.abort?.abort();
		this.resizeObserver?.disconnect();
		this.visibilityObserver?.disconnect();
		clearTimeout(this.settleTimer);
		clearTimeout(this.autoplayTimer);
		cancelAnimationFrame(this.frame);
		this.stopEffect?.();
		this.stopProgress?.();
		this.stopEffect = this.stopProgress = null;
	}
	/**
	* Posizione di scorrimento a cui si ferma ogni slide. offsetLeft ignora le trasformazioni degli effetti.
	* Chiamata solo dal ResizeObserver, con il layout appena calcolato: tutte le letture vengono prima di ogni scrittura,
	* così nessuna forza un nuovo layout. Le misure restano in cache fino al resize successivo.
	*/
	measure() {
		const { track, slides } = this;
		const width = track.clientWidth;
		const scrollWidth = track.scrollWidth;
		const position = track.scrollLeft;
		const boxes = slides.map((slide) => ({
			left: slide.offsetLeft,
			width: slide.offsetWidth
		}));
		const dotsSpace = this.hasAttribute("data-static") ? null : this.measureDotsSpace();
		const max = scrollWidth - width;
		const isStatic = max <= 1;
		this.metrics = {
			width,
			scrollWidth,
			max
		};
		this.position = position;
		this.linkEffects();
		this.linkProgress();
		const centered = this.dataset.align === "center";
		const inset = boxes[0].left;
		this.stops = boxes.map((box) => {
			return clamp(centered ? box.left + box.width / 2 - width / 2 : box.left - inset, 0, Math.max(max, 0));
		});
		this.pages = centered ? [...new Set(this.stops)] : this.groupIntoPages(boxes, inset, width);
		this.toggleAttribute("data-static", isStatic);
		this.renderDots(isStatic ? -16 : dotsSpace ?? this.measureDotsSpace());
		if (this.total) this.total.textContent = String(this.pages.length);
		this.update(true);
		if (this.pendingSlide !== void 0) {
			const index = this.pendingSlide;
			this.pendingSlide = void 0;
			this.scrollTrackTo(this.stops[index]);
		}
	}
	/** Ogni pagina inizia dalla prima slide che non entra del tutto nella precedente. */
	groupIntoPages(boxes, inset, width) {
		const { stops } = this;
		const pages = [0];
		let pageEnd = width - inset;
		boxes.forEach((box, index) => {
			if (box.left + box.width <= pageEnd + 1 || stops[index] <= pages.at(-1)) return;
			pages.push(stops[index]);
			pageEnd = stops[index] + width - inset;
		});
		return pages;
	}
	/** Spazio per i pallini accanto ai pulsanti. La riga ha la larghezza del contenuto: non dipende dai pallini. */
	measureDotsSpace() {
		if (!this.dots || !this.dotTemplate) return 0;
		const row = this.dots.parentElement;
		return row.clientWidth - (row.querySelector("[data-carousel-actions]")?.offsetWidth ?? 0) - ROW_GAP;
	}
	renderDots(available) {
		if (!this.dots || !this.dotTemplate) return;
		const tooMany = this.pages.length * DOT_SIZE > available;
		this.dots.hidden = tooMany;
		if (this.count) this.count.hidden = !tooMany;
		if (tooMany || this.dots.children.length === this.pages.length) return;
		this.dots.replaceChildren(...this.pages.map((_, index) => {
			const dot = this.dotTemplate.content.firstElementChild.cloneNode(true);
			dot.dataset.carouselDot = String(index);
			dot.setAttribute("aria-label", this.pageLabel(index, dot.getAttribute("aria-label")));
			return dot;
		}));
		this.dotsChanged = true;
	}
	pageLabel(index, template = this.status?.dataset.label ?? "") {
		return template.replace("__page__", index + 1).replace("__total__", this.pages.length);
	}
	nearestPage(position) {
		let nearest = 0;
		this.pages.forEach((stop, index) => {
			if (Math.abs(stop - position) < Math.abs(this.pages[nearest] - position)) nearest = index;
		});
		return nearest;
	}
	/** Solo scritture: posizione letta nell'evento scroll (o in measure), larghezze dalla cache delle misure. */
	update(force = false) {
		if (!this.metrics) return;
		const { position } = this;
		const atStart = position <= 1;
		const atEnd = position >= this.metrics.max - 1;
		if (force || atStart !== this.atStart) {
			this.atStart = atStart;
			for (const button of this.previousButtons) button.setAttribute("aria-disabled", String(atStart));
		}
		if (force || atEnd !== this.atEnd) {
			this.atEnd = atEnd;
			for (const button of this.nextButtons) button.setAttribute("aria-disabled", String(atEnd));
		}
		const page = this.nearestPage(position);
		if (page === this.page && !force && !this.dotsChanged) return;
		this.page = page;
		this.dotsChanged = false;
		if (this.current) this.current.textContent = String(page + 1);
		if (!this.dots) return;
		const scaling = this.dots.hasAttribute("data-scaling");
		Array.from(this.dots.children).forEach((dot, index) => {
			const distance = Math.abs(index - page);
			dot.setAttribute("aria-current", String(distance === 0));
			dot.style.setProperty("--dot-scale", scaling ? Math.max(1.35 - distance * .3, .45) : distance === 0 ? 1.35 : 1);
		});
	}
	onScroll = () => {
		this.position = this.track.scrollLeft;
		cancelAnimationFrame(this.frame);
		this.frame = requestAnimationFrame(() => this.update());
		clearTimeout(this.settleTimer);
		this.settleTimer = setTimeout(this.onSettled, SETTLE_DELAY);
	};
	/** Scorrimento finito: lo snap torna attivo solo ora, per non far scattare la traccia durante l'atterraggio. */
	onSettled = () => {
		if (this.dragging) return;
		this.pendingPage = null;
		this.track.removeAttribute("data-dragging");
		this.scheduleAutoplay();
	};
	goToPage(index, { announce = false } = {}) {
		const page = clamp(index, 0, this.pages.length - 1);
		this.pendingPage = page;
		this.scrollTrackTo(this.pages[page]);
		if (announce && this.status) this.status.textContent = this.pageLabel(page);
	}
	scrollTrackTo(left) {
		this.track.scrollTo({
			left,
			behavior: prefersReducedMotion() ? "instant" : "smooth"
		});
		clearTimeout(this.settleTimer);
		this.settleTimer = setTimeout(this.onSettled, 560);
	}
	onClick = (event) => {
		if (this.suppressClick) {
			this.suppressClick = false;
			event.preventDefault();
			event.stopPropagation();
			return;
		}
		const { target } = event;
		const base = this.pendingPage ?? this.page;
		if (target.closest("[data-carousel-previous]")) {
			this.stopAutoplay();
			this.goToPage(base - 1, { announce: true });
		} else if (target.closest("[data-carousel-next]")) {
			this.stopAutoplay();
			this.goToPage(base + 1, { announce: true });
		} else if (target.closest("[data-carousel-dot]")) {
			this.stopAutoplay();
			this.goToPage(Number(target.closest("[data-carousel-dot]").dataset.carouselDot), { announce: true });
		} else if (target.closest("[data-carousel-toggle]")) this.setAutoplayPaused(!this.autoplayPaused);
		else this.openQuickView(event);
	};
	onBlockSelect = (event) => {
		const index = this.slides.findIndex((item) => item === event.target || item.contains(event.target));
		if (index === -1) return;
		if (!this.metrics) this.pendingSlide = index;
		else this.scrollTrackTo(this.stops[index]);
	};
	onPointerDown = (event) => {
		if (event.pointerType !== "mouse" || event.button !== 0 || this.hasAttribute("data-static")) return;
		const drag = new AbortController();
		const options = { signal: drag.signal };
		const startX = event.clientX;
		const startLeft = this.track.scrollLeft;
		let moved = false;
		let lastX = startX;
		let lastTime = event.timeStamp;
		let velocity = 0;
		window.addEventListener("pointermove", (move) => {
			const distance = move.clientX - startX;
			if (!moved) {
				if (Math.abs(distance) < DRAG_THRESHOLD) return;
				moved = true;
				this.dragging = true;
				this.stopAutoplay();
				this.track.setAttribute("data-dragging", "");
				this.track.setPointerCapture(event.pointerId);
			}
			const elapsed = move.timeStamp - lastTime;
			if (elapsed > 0) velocity = (move.clientX - lastX) / elapsed;
			lastX = move.clientX;
			lastTime = move.timeStamp;
			this.track.scrollLeft = startLeft - distance;
		}, options);
		const finish = () => {
			drag.abort();
			if (!moved) return;
			this.dragging = false;
			this.suppressClick = true;
			setTimeout(() => this.suppressClick = false, 50);
			this.land(velocity);
		};
		window.addEventListener("pointerup", finish, options);
		window.addEventListener("pointercancel", finish, options);
	};
	/** Dal rilascio: prosegue secondo la velocità e, con lo snap attivo, atterra sulla slide più vicina. */
	land(velocity) {
		const projected = this.track.scrollLeft - velocity * DRAG_PROJECTION;
		if (this.dataset.scroll === "free") {
			this.scrollTrackTo(projected);
			return;
		}
		const nearest = this.stops.reduce((best, stop) => Math.abs(stop - projected) < Math.abs(best - projected) ? stop : best);
		this.scrollTrackTo(nearest);
	}
	setupAutoplay(signal) {
		const seconds = Number(this.dataset.autoplay);
		if (!seconds || prefersReducedMotion() || window.Shopify?.designMode) return;
		this.autoplayDelay = seconds * 1e3;
		this.autoplayHolds = /* @__PURE__ */ new Set();
		if (this.toggle) this.toggle.hidden = false;
		const hold = (reason, active) => {
			if (active) this.autoplayHolds.add(reason);
			else this.autoplayHolds.delete(reason);
			this.scheduleAutoplay();
		};
		this.track.addEventListener("pointerenter", (event) => event.pointerType === "mouse" && hold("hover", true), { signal });
		this.track.addEventListener("pointerleave", () => hold("hover", false), { signal });
		this.track.addEventListener("focusin", () => hold("focus", true), { signal });
		this.track.addEventListener("focusout", () => hold("focus", false), { signal });
		document.addEventListener("visibilitychange", () => hold("hidden", document.hidden), { signal });
		this.visibilityObserver = new IntersectionObserver(([entry]) => hold("offscreen", !entry.isIntersecting), { threshold: .3 });
		this.visibilityObserver.observe(this);
	}
	scheduleAutoplay() {
		clearTimeout(this.autoplayTimer);
		if (!this.autoplayDelay || this.autoplayPaused || this.autoplayHolds.size > 0 || this.hasAttribute("data-static")) return;
		this.autoplayTimer = setTimeout(() => {
			this.goToPage(this.page >= this.pages.length - 1 ? 0 : this.page + 1);
		}, this.autoplayDelay);
	}
	setAutoplayPaused(paused) {
		this.autoplayPaused = paused;
		this.toggleAttribute("data-paused", paused);
		if (this.toggle) this.toggle.setAttribute("aria-label", paused ? this.toggle.dataset.labelPlay : this.toggle.dataset.labelPause);
		this.scheduleAutoplay();
	}
	stopAutoplay() {
		if (this.autoplayDelay && !this.autoplayPaused) this.setAutoplayPaused(true);
	}
	async setupEffects(signal) {
		const effect = prefersReducedMotion() ? null : this.dataset.effect;
		if (!effect && !this.progressBar) return;
		const effects = await __vitePreload(() => import("./carousel-effects.Bfjx1EAL.js"), __vite__mapDeps([0,1,2,3,4]), import.meta.url);
		if (signal.aborted) return;
		this.effects = effects;
		this.effectName = effect;
		this.resizeObserver.unobserve(this.track);
		this.resizeObserver.observe(this.track);
	}
	/** Effetto delle slide, una volta per collegamento: le timeline seguono da sole i resize. Solo da measure(). */
	linkEffects() {
		if (!this.effects || !this.effectName || this.stopEffect) return;
		this.stopEffect = this.effects.linkEffect(this.effectName, this.track, this.slides);
	}
	/**
	* La barra parte dalla quota già visibile, che cambia con la larghezza: si ricollega solo quando cambia.
	* Solo da measure(), prima delle sue scritture, con le larghezze appena lette.
	*/
	linkProgress() {
		if (!this.effects || !this.progressBar || !this.metrics) return;
		const { width, scrollWidth } = this.metrics;
		const start = Math.round(width / scrollWidth * 100) / 100;
		if (start === this.progressStart) return;
		this.progressStart = start;
		this.stopProgress?.();
		this.stopProgress = this.effects.linkProgress(this.progressBar, this.track, start);
	}
	/** <quick-view> della section, quando definito (quick-view.js si carica a parte). */
	get quickView() {
		const element = this.dataset.quickView && document.getElementById(this.dataset.quickView);
		return element && typeof element.show === "function" ? element : null;
	}
	openQuickView(event) {
		const trigger = event.target.closest("[data-quick-view-url]");
		if (!trigger || !this.quickView) return;
		this.quickView.show({
			url: trigger.dataset.quickViewUrl,
			origin: trigger.closest("product-card")?.querySelector("[data-card-media]"),
			label: trigger.getAttribute("aria-label")
		});
	}
	onIntent = (event) => {
		const trigger = event.target.closest?.("[data-quick-view-url]");
		if (trigger) this.quickView?.prefetch(trigger.dataset.quickViewUrl);
	};
};
if (!customElements.get("carousel-slider")) customElements.define("carousel-slider", CarouselSlider);


//# sourceMappingURL=data:application/json;base64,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WTtFQUNkLE1BQU0sVUFBVSxLQUFLLFFBQVEsYUFBYSxTQUFTLGVBQWUsS0FBSyxRQUFRLFNBQVM7RUFDeEYsT0FBTyxXQUFXLE9BQU8sUUFBUSxTQUFTLGFBQWEsVUFBVTtDQUNuRTtDQUVBLGNBQWMsT0FBTztFQUNuQixNQUFNLFVBQVUsTUFBTSxPQUFPLFFBQVEsdUJBQXVCO0VBQzVELElBQUksQ0FBQyxXQUFXLENBQUMsS0FBSyxXQUFXO0VBQ2pDLEtBQUssVUFBVSxLQUFLO0dBQ2xCLEtBQUssUUFBUSxRQUFRO0dBQ3JCLFFBQVEsUUFBUSxRQUFRLGNBQWMsQ0FBQyxFQUFFLGNBQWMsbUJBQW1CO0dBQzFFLE9BQU8sUUFBUSxhQUFhLFlBQVk7RUFDMUMsQ0FBQztDQUNIO0NBRUEsWUFBWSxVQUFVO0VBQ3BCLE1BQU0sVUFBVSxNQUFNLE9BQU8sVUFBVSx1QkFBdUI7RUFDOUQsSUFBSSxTQUFTLEtBQUssV0FBVyxTQUFTLFFBQVEsUUFBUSxZQUFZO0NBQ3BFO0FBQ0Y7QUFFQSxJQUFJLENBQUMsZUFBZSxJQUFJLGlCQUFpQixHQUN2QyxlQUFlLE9BQU8sbUJBQW1CLGNBQWMiLCJuYW1lcyI6W10sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL2Nhcm91c2VsLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxyXG4gKiBDYXJvc2VsbG8g4oCUIGN1c3RvbSBlbGVtZW50IDxjYXJvdXNlbC1zbGlkZXI+IChzZWN0aW9ucy9jYXJvdXNlbC5saXF1aWQpLlxyXG4gKlxyXG4gKiBDb2RpY2Ugb3JpZ2luYWxlIGNvbiBBUEkgbmF0aXZlOiBkYWdsaSBlc2VtcGkgXCJDYXJvdXNlbFwiIGRpIE1vdGlvbisgc29sbyBsZSBpZGVlLlxyXG4gKiBMbyBzY29ycmltZW50byByZXN0YSBxdWVsbG8gZGVsIGJyb3dzZXIgKHNjcm9sbC1zbmFwKTogdG9jY28sIHJvdGVsbGEsIHRyYWNrcGFkIGUgdGFzdGllcmEgZnVuemlvbmFubyBhbmNoZSBzZW56YVxyXG4gKiBxdWVzdG8gc2NyaXB0LiBRdWkgc2kgYWdnaXVuZ29ubzpcclxuICogLSBmcmVjY2UgZSBwYWdpbmF6aW9uZSAocGFsbGluaSwgY29udGF0b3JlIG8gYmFycmEpLiBVbmEgcGFnaW5hIMOoIGNpw7IgY2hlIGVudHJhIG5lbGxvIHNjaGVybW8sIGNhbGNvbGF0YSBzdWxsZVxyXG4gKiAgIGxhcmdoZXp6ZSByZWFsaTogc2xpZGUgbGFyZ2hlIGUgc3RyZXR0ZSBwb3Nzb25vIGNvbnZpdmVyZTtcclxuICogLSB0cmFzY2luYW1lbnRvIGNvbCBtb3VzZSAoaWwgdG9jY28gw6ggZ2nDoCBuYXRpdm8pLiBMbyBzbmFwIHNpIHNwZWduZSBkdXJhbnRlIGlsIGdlc3RvLCBhbHRyaW1lbnRpIGlsIGJyb3dzZXJcclxuICogICByaXBvcnRlcmViYmUgbGEgdHJhY2NpYSBhbGxhIHNsaWRlIHBpw7kgdmljaW5hIGEgb2duaSBtb3ZpbWVudG87XHJcbiAqIC0gc2NvcnJpbWVudG8gYXV0b21hdGljbyBvcHppb25hbGUsIGNvbiBwYXVzYSAoV0NBRyAyLjIuMikuIFNpIGZlcm1hIGFsIHBhc3NhZ2dpbyBkZWwgbW91c2UsIGNvbCBmb2N1cywgZnVvcmkgZGFsbG9cclxuICogICBzY2hlcm1vIGUgcGVyIHNlbXByZSBkb3BvIHVuIGdlc3RvIGRlbCBjbGllbnRlOyBtYWkgY29uIG1vdmltZW50byByaWRvdHRvIG7DqSBuZWwgdGhlbWUgZWRpdG9yO1xyXG4gKiAtIGVmZmV0dGkgZSBiYXJyYTogZnJvbnRlbmQvZW50cnlwb2ludHMvY2Fyb3VzZWwtZWZmZWN0cy5qcywgaW1wb3J0YXRvIHNvbG8gc2Ugc2Vydm9uby5cclxuICpcclxuICogTm9uIGdlc3Rpc2NlIGxhIGRpcmV6aW9uZSBkYSBkZXN0cmEgYSBzaW5pc3RyYTogaWwgbGF5b3V0IG5vbiBpbXBvc3RhIGBkaXJgIGUgbGUgbGluZ3VlIGRlbCB0ZW1hIHNvbm8gaXRhbGlhbm8gZSBpbmdsZXNlLlxyXG4gKi9cclxuXHJcbmNvbnN0IERPVF9TSVpFID0gMjQ7IC8vIHB4LCBhcmVhIGRpIHRvY2NvIG1pbmltYSAoV0NBRyAyLjUuOClcclxuY29uc3QgUk9XX0dBUCA9IDE2OyAvLyBweCwgZ2FwLTQgZGVsbGEgcmlnYSBkZWkgY29tYW5kaVxyXG5jb25zdCBTRVRUTEVfREVMQVkgPSAxNDA7IC8vIG1zIHNlbnphIHNjb3JyaW1lbnRvIGRvcG8gY3VpIGxhIHRyYWNjaWEgw6ggY29uc2lkZXJhdGEgZmVybWFcclxuY29uc3QgRFJBR19USFJFU0hPTEQgPSA1OyAvLyBweDogc290dG8gw6ggdW4gY2xpY1xyXG5jb25zdCBEUkFHX1BST0pFQ1RJT04gPSAxODA7IC8vIG1zIGRpIHZlbG9jaXTDoCBhZ2dpdW50aSBhbGxhIHBvc2l6aW9uZSBkaSByaWxhc2Npb1xyXG5cclxuLy8gQ29waWEgbG9jYWxlLCBub24gaW1wb3J0IGRhIHNjcmlwdHMvcmVkdWNlZC1tb3Rpb24uanM6IGwnaW1wb3J0IGFnZ2l1bmdldmEgdW4gZmlsZSBhbGwnZW50cnlwb2ludCAoMiDihpIgMyksIGNpb8OoXHJcbi8vIHVuYSByaWNoaWVzdGEgaW4gcGnDuSBwZXIgdW5hIHJpZ2EgKG1pc3VyYXRvIGlsIDIwMjYtMTEtMTEpLlxyXG5jb25zdCBwcmVmZXJzUmVkdWNlZE1vdGlvbiA9ICgpID0+IHdpbmRvdy5tYXRjaE1lZGlhKCcocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKScpLm1hdGNoZXM7XHJcbmNvbnN0IGNsYW1wID0gKHZhbHVlLCBtaW4sIG1heCkgPT4gTWF0aC5taW4oTWF0aC5tYXgodmFsdWUsIG1pbiksIG1heCk7XHJcblxyXG5jbGFzcyBDYXJvdXNlbFNsaWRlciBleHRlbmRzIEhUTUxFbGVtZW50IHtcclxuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcclxuICAgIHRoaXMudHJhY2sgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcm91c2VsLXRyYWNrXScpO1xyXG4gICAgdGhpcy5zbGlkZXMgPSBBcnJheS5mcm9tKHRoaXMudHJhY2s/LmNoaWxkcmVuID8/IFtdKTtcclxuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXN0YXRpYycsIHRoaXMuc2xpZGVzLmxlbmd0aCA9PT0gMCk7XHJcbiAgICBpZiAodGhpcy5zbGlkZXMubGVuZ3RoID09PSAwKSByZXR1cm47XHJcblxyXG4gICAgdGhpcy5hYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcclxuICAgIGNvbnN0IHsgc2lnbmFsIH0gPSB0aGlzLmFib3J0O1xyXG4gICAgdGhpcy5wcmV2aW91c0J1dHRvbnMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWNhcm91c2VsLXByZXZpb3VzXScpO1xyXG4gICAgdGhpcy5uZXh0QnV0dG9ucyA9IHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtY2Fyb3VzZWwtbmV4dF0nKTtcclxuICAgIHRoaXMuZG90cyA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtY2Fyb3VzZWwtZG90c10nKTtcclxuICAgIHRoaXMuZG90VGVtcGxhdGUgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcm91c2VsLWRvdC10ZW1wbGF0ZV0nKTtcclxuICAgIHRoaXMuY291bnQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcm91c2VsLWNvdW50XScpO1xyXG4gICAgdGhpcy5jdXJyZW50ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1jYXJvdXNlbC1jdXJyZW50XScpO1xyXG4gICAgdGhpcy50b3RhbCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtY2Fyb3VzZWwtdG90YWxdJyk7XHJcbiAgICB0aGlzLnN0YXR1cyA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtY2Fyb3VzZWwtc3RhdHVzXScpO1xyXG4gICAgdGhpcy5wcm9ncmVzc0JhciA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtY2Fyb3VzZWwtcHJvZ3Jlc3NdJyk7XHJcbiAgICB0aGlzLnRvZ2dsZSA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtY2Fyb3VzZWwtdG9nZ2xlXScpO1xyXG4gICAgdGhpcy5wYWdlcyA9IFswXTtcclxuICAgIHRoaXMuc3RvcHMgPSBbMF07XHJcbiAgICB0aGlzLnBhZ2UgPSAwO1xyXG4gICAgLy8gQ2FjaGUgZGVsbGUgbWlzdXJlIGF6emVyYXRhOiBpbCB0aGVtZSBlZGl0b3IgcHXDsiByaWNvbGxlZ2FyZSBsbyBzdGVzc28gZWxlbWVudG8gZG9wbyBhdmVybG8gc3Bvc3RhdG9cclxuICAgIHRoaXMubWV0cmljcyA9IG51bGw7XHJcbiAgICB0aGlzLnByb2dyZXNzU3RhcnQgPSB1bmRlZmluZWQ7XHJcbiAgICB0aGlzLmF0U3RhcnQgPSB0aGlzLmF0RW5kID0gdW5kZWZpbmVkO1xyXG4gICAgdGhpcy5wZW5kaW5nU2xpZGUgPSB1bmRlZmluZWQ7XHJcbiAgICB0aGlzLmVmZmVjdHMgPSB0aGlzLmVmZmVjdE5hbWUgPSB0aGlzLnN0b3BFZmZlY3QgPSB0aGlzLnN0b3BQcm9ncmVzcyA9IG51bGw7XHJcblxyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25DbGljaywgeyBzaWduYWwgfSk7XHJcbiAgICBmb3IgKGNvbnN0IHR5cGUgb2YgWydwb2ludGVyb3ZlcicsICdmb2N1c2luJ10pIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcih0eXBlLCB0aGlzLm9uSW50ZW50LCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcignc2Nyb2xsJywgdGhpcy5vblNjcm9sbCwgeyBzaWduYWwsIHBhc3NpdmU6IHRydWUgfSk7XHJcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5vblBvaW50ZXJEb3duLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcignZHJhZ3N0YXJ0JywgKGV2ZW50KSA9PiBldmVudC5wcmV2ZW50RGVmYXVsdCgpLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigndG91Y2hzdGFydCcsICgpID0+IHRoaXMuc3RvcEF1dG9wbGF5KCksIHsgc2lnbmFsLCBwYXNzaXZlOiB0cnVlIH0pO1xyXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignc2hvcGlmeTpibG9jazpzZWxlY3QnLCB0aGlzLm9uQmxvY2tTZWxlY3QsIHsgc2lnbmFsIH0pO1xyXG5cclxuICAgIHRoaXMuc2V0dXBFZmZlY3RzKHNpZ25hbCk7XHJcbiAgICB0aGlzLnNldHVwQXV0b3BsYXkoc2lnbmFsKTtcclxuXHJcbiAgICAvLyBOZXNzdW5hIG1pc3VyYSBxdWk6IGlsIG1vZHVsbyBnaXJhIG1lbnRyZSBsYSBwYWdpbmEgZmEgaWwgcHJpbW8gbGF5b3V0LCBlIGxlZ2dlcmUgb3JhIGxvIGZvcnplcmViYmUgKGNvbiBsZVxyXG4gICAgLy8gc2NyaXR0dXJlIGFwcGVuYSBmYXR0ZSkuIExhIHByaW1hIG5vdGlmaWNhIGRlbCBSZXNpemVPYnNlcnZlciBhcnJpdmEgZG9wbyBpbCBsYXlvdXQgZSBwcmltYSBkZWwgcHJpbW8gcGFpbnQuXHJcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyID0gbmV3IFJlc2l6ZU9ic2VydmVyKCgpID0+IHRoaXMubWVhc3VyZSgpKTtcclxuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLnRyYWNrKTtcclxuICB9XHJcblxyXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xyXG4gICAgdGhpcy5hYm9ydD8uYWJvcnQoKTtcclxuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcclxuICAgIHRoaXMudmlzaWJpbGl0eU9ic2VydmVyPy5kaXNjb25uZWN0KCk7XHJcbiAgICBjbGVhclRpbWVvdXQodGhpcy5zZXR0bGVUaW1lcik7XHJcbiAgICBjbGVhclRpbWVvdXQodGhpcy5hdXRvcGxheVRpbWVyKTtcclxuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMuZnJhbWUpO1xyXG4gICAgdGhpcy5zdG9wRWZmZWN0Py4oKTtcclxuICAgIHRoaXMuc3RvcFByb2dyZXNzPy4oKTtcclxuICAgIHRoaXMuc3RvcEVmZmVjdCA9IHRoaXMuc3RvcFByb2dyZXNzID0gbnVsbDtcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBNaXN1cmUgKi9cclxuXHJcbiAgLyoqXHJcbiAgICogUG9zaXppb25lIGRpIHNjb3JyaW1lbnRvIGEgY3VpIHNpIGZlcm1hIG9nbmkgc2xpZGUuIG9mZnNldExlZnQgaWdub3JhIGxlIHRyYXNmb3JtYXppb25pIGRlZ2xpIGVmZmV0dGkuXHJcbiAgICogQ2hpYW1hdGEgc29sbyBkYWwgUmVzaXplT2JzZXJ2ZXIsIGNvbiBpbCBsYXlvdXQgYXBwZW5hIGNhbGNvbGF0bzogdHV0dGUgbGUgbGV0dHVyZSB2ZW5nb25vIHByaW1hIGRpIG9nbmkgc2NyaXR0dXJhLFxyXG4gICAqIGNvc8OsIG5lc3N1bmEgZm9yemEgdW4gbnVvdm8gbGF5b3V0LiBMZSBtaXN1cmUgcmVzdGFubyBpbiBjYWNoZSBmaW5vIGFsIHJlc2l6ZSBzdWNjZXNzaXZvLlxyXG4gICAqL1xyXG4gIG1lYXN1cmUoKSB7XHJcbiAgICBjb25zdCB7IHRyYWNrLCBzbGlkZXMgfSA9IHRoaXM7XHJcbiAgICBjb25zdCB3aWR0aCA9IHRyYWNrLmNsaWVudFdpZHRoO1xyXG4gICAgY29uc3Qgc2Nyb2xsV2lkdGggPSB0cmFjay5zY3JvbGxXaWR0aDtcclxuICAgIGNvbnN0IHBvc2l0aW9uID0gdHJhY2suc2Nyb2xsTGVmdDtcclxuICAgIGNvbnN0IGJveGVzID0gc2xpZGVzLm1hcCgoc2xpZGUpID0+ICh7IGxlZnQ6IHNsaWRlLm9mZnNldExlZnQsIHdpZHRoOiBzbGlkZS5vZmZzZXRXaWR0aCB9KSk7XHJcbiAgICAvLyBMYSByaWdhIGRlaSBjb21hbmRpIMOoIG5hc2Nvc3RhIG1lbnRyZSBsYSB0cmFjY2lhIMOoIHN0YXRpY2E6IGluIHF1ZWwgY2FzbyBsYSBzaSBtaXN1cmEgc29sbyBzZSByaWNvbXBhcmVcclxuICAgIGNvbnN0IHdhc1N0YXRpYyA9IHRoaXMuaGFzQXR0cmlidXRlKCdkYXRhLXN0YXRpYycpO1xyXG4gICAgY29uc3QgZG90c1NwYWNlID0gd2FzU3RhdGljID8gbnVsbCA6IHRoaXMubWVhc3VyZURvdHNTcGFjZSgpO1xyXG5cclxuICAgIGNvbnN0IG1heCA9IHNjcm9sbFdpZHRoIC0gd2lkdGg7XHJcbiAgICBjb25zdCBpc1N0YXRpYyA9IG1heCA8PSAxO1xyXG4gICAgdGhpcy5tZXRyaWNzID0geyB3aWR0aCwgc2Nyb2xsV2lkdGgsIG1heCB9O1xyXG4gICAgdGhpcy5wb3NpdGlvbiA9IHBvc2l0aW9uO1xyXG5cclxuICAgIC8vIEVmZmV0dGkgZSBiYXJyYSBjb24gaWwgbGF5b3V0IGFuY29yYSBwdWxpdG86IGlsIGNvc3RydXR0b3JlIGRpIFZpZXdUaW1lbGluZSBhZ2dpb3JuYSBpbCBsYXlvdXQgZGVsIHNvZ2dldHRvLCBlXHJcbiAgICAvLyBkb3BvIGxlIHNjcml0dHVyZSBxdWkgc290dG8gbG8gZm9yemVyZWJiZVxyXG4gICAgdGhpcy5saW5rRWZmZWN0cygpO1xyXG4gICAgdGhpcy5saW5rUHJvZ3Jlc3MoKTtcclxuXHJcbiAgICBjb25zdCBjZW50ZXJlZCA9IHRoaXMuZGF0YXNldC5hbGlnbiA9PT0gJ2NlbnRlcic7XHJcbiAgICBjb25zdCBpbnNldCA9IGJveGVzWzBdLmxlZnQ7XHJcbiAgICB0aGlzLnN0b3BzID0gYm94ZXMubWFwKChib3gpID0+IHtcclxuICAgICAgY29uc3Qgc3RvcCA9IGNlbnRlcmVkID8gYm94LmxlZnQgKyBib3gud2lkdGggLyAyIC0gd2lkdGggLyAyIDogYm94LmxlZnQgLSBpbnNldDtcclxuICAgICAgcmV0dXJuIGNsYW1wKHN0b3AsIDAsIE1hdGgubWF4KG1heCwgMCkpO1xyXG4gICAgfSk7XHJcbiAgICB0aGlzLnBhZ2VzID0gY2VudGVyZWQgPyBbLi4ubmV3IFNldCh0aGlzLnN0b3BzKV0gOiB0aGlzLmdyb3VwSW50b1BhZ2VzKGJveGVzLCBpbnNldCwgd2lkdGgpO1xyXG5cclxuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXN0YXRpYycsIGlzU3RhdGljKTtcclxuICAgIC8vIFJpZ2EgbmFzY29zdGEgKHN0YXRpY2EpID0gbmVzc3VubyBzcGF6aW8sIGNvbWUgbGEgbWlzdXJlcmViYmUgaWwgYnJvd3Nlci4gU2Ugcmljb21wYXJlIG9yYSwgdmEgbGV0dGEgZG9wb1xyXG4gICAgLy8gYXZlcmxhIG1vc3RyYXRhOiB1bmljbyByZWZsb3csIHNvbG8gcXVhbmRvIHVuIHJlc2l6ZSBmYSBwYXNzYXJlIGxhIHRyYWNjaWEgZGEgZmVybWEgYSBzY29ycmV2b2xlLlxyXG4gICAgdGhpcy5yZW5kZXJEb3RzKGlzU3RhdGljID8gLVJPV19HQVAgOiAoZG90c1NwYWNlID8/IHRoaXMubWVhc3VyZURvdHNTcGFjZSgpKSk7XHJcbiAgICBpZiAodGhpcy50b3RhbCkgdGhpcy50b3RhbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnBhZ2VzLmxlbmd0aCk7XHJcbiAgICB0aGlzLnVwZGF0ZSh0cnVlKTtcclxuXHJcbiAgICAvLyBCbG9jY28gc2VsZXppb25hdG8gbmVsIHRoZW1lIGVkaXRvciBwcmltYSBkZWxsYSBwcmltYSBtaXN1cmEgKGxhIHNlY3Rpb24gcmljYXJpY2F0YSByaWNldmUgc3ViaXRvIGJsb2NrOnNlbGVjdClcclxuICAgIGlmICh0aGlzLnBlbmRpbmdTbGlkZSAhPT0gdW5kZWZpbmVkKSB7XHJcbiAgICAgIGNvbnN0IGluZGV4ID0gdGhpcy5wZW5kaW5nU2xpZGU7XHJcbiAgICAgIHRoaXMucGVuZGluZ1NsaWRlID0gdW5kZWZpbmVkO1xyXG4gICAgICB0aGlzLnNjcm9sbFRyYWNrVG8odGhpcy5zdG9wc1tpbmRleF0pO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgLyoqIE9nbmkgcGFnaW5hIGluaXppYSBkYWxsYSBwcmltYSBzbGlkZSBjaGUgbm9uIGVudHJhIGRlbCB0dXR0byBuZWxsYSBwcmVjZWRlbnRlLiAqL1xyXG4gIGdyb3VwSW50b1BhZ2VzKGJveGVzLCBpbnNldCwgd2lkdGgpIHtcclxuICAgIGNvbnN0IHsgc3RvcHMgfSA9IHRoaXM7XHJcbiAgICBjb25zdCBwYWdlcyA9IFswXTtcclxuICAgIGxldCBwYWdlRW5kID0gd2lkdGggLSBpbnNldDtcclxuICAgIGJveGVzLmZvckVhY2goKGJveCwgaW5kZXgpID0+IHtcclxuICAgICAgaWYgKGJveC5sZWZ0ICsgYm94LndpZHRoIDw9IHBhZ2VFbmQgKyAxIHx8IHN0b3BzW2luZGV4XSA8PSBwYWdlcy5hdCgtMSkpIHJldHVybjtcclxuICAgICAgcGFnZXMucHVzaChzdG9wc1tpbmRleF0pO1xyXG4gICAgICBwYWdlRW5kID0gc3RvcHNbaW5kZXhdICsgd2lkdGggLSBpbnNldDtcclxuICAgIH0pO1xyXG4gICAgcmV0dXJuIHBhZ2VzO1xyXG4gIH1cclxuXHJcbiAgLyoqIFNwYXppbyBwZXIgaSBwYWxsaW5pIGFjY2FudG8gYWkgcHVsc2FudGkuIExhIHJpZ2EgaGEgbGEgbGFyZ2hlenphIGRlbCBjb250ZW51dG86IG5vbiBkaXBlbmRlIGRhaSBwYWxsaW5pLiAqL1xyXG4gIG1lYXN1cmVEb3RzU3BhY2UoKSB7XHJcbiAgICBpZiAoIXRoaXMuZG90cyB8fCAhdGhpcy5kb3RUZW1wbGF0ZSkgcmV0dXJuIDA7XHJcbiAgICBjb25zdCByb3cgPSB0aGlzLmRvdHMucGFyZW50RWxlbWVudDtcclxuICAgIHJldHVybiByb3cuY2xpZW50V2lkdGggLSAocm93LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcm91c2VsLWFjdGlvbnNdJyk/Lm9mZnNldFdpZHRoID8/IDApIC0gUk9XX0dBUDtcclxuICB9XHJcblxyXG4gIHJlbmRlckRvdHMoYXZhaWxhYmxlKSB7XHJcbiAgICBpZiAoIXRoaXMuZG90cyB8fCAhdGhpcy5kb3RUZW1wbGF0ZSkgcmV0dXJuO1xyXG4gICAgLy8gU2UgaSBwYWxsaW5pIG5vbiBzdGFubm8gbmVsbGEgcmlnYSBhY2NhbnRvIGFpIHB1bHNhbnRpLCBhbCBsb3JvIHBvc3RvIGlsIGNvbnRhdG9yZTogbWFpIHN1IGR1ZSByaWdoZVxyXG4gICAgY29uc3QgdG9vTWFueSA9IHRoaXMucGFnZXMubGVuZ3RoICogRE9UX1NJWkUgPiBhdmFpbGFibGU7XHJcbiAgICB0aGlzLmRvdHMuaGlkZGVuID0gdG9vTWFueTtcclxuICAgIGlmICh0aGlzLmNvdW50KSB0aGlzLmNvdW50LmhpZGRlbiA9ICF0b29NYW55O1xyXG4gICAgaWYgKHRvb01hbnkgfHwgdGhpcy5kb3RzLmNoaWxkcmVuLmxlbmd0aCA9PT0gdGhpcy5wYWdlcy5sZW5ndGgpIHJldHVybjtcclxuXHJcbiAgICB0aGlzLmRvdHMucmVwbGFjZUNoaWxkcmVuKFxyXG4gICAgICAuLi50aGlzLnBhZ2VzLm1hcCgoXywgaW5kZXgpID0+IHtcclxuICAgICAgICBjb25zdCBkb3QgPSB0aGlzLmRvdFRlbXBsYXRlLmNvbnRlbnQuZmlyc3RFbGVtZW50Q2hpbGQuY2xvbmVOb2RlKHRydWUpO1xyXG4gICAgICAgIGRvdC5kYXRhc2V0LmNhcm91c2VsRG90ID0gU3RyaW5nKGluZGV4KTtcclxuICAgICAgICBkb3Quc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgdGhpcy5wYWdlTGFiZWwoaW5kZXgsIGRvdC5nZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnKSkpO1xyXG4gICAgICAgIHJldHVybiBkb3Q7XHJcbiAgICAgIH0pLFxyXG4gICAgKTtcclxuICAgIHRoaXMuZG90c0NoYW5nZWQgPSB0cnVlO1xyXG4gIH1cclxuXHJcbiAgcGFnZUxhYmVsKGluZGV4LCB0ZW1wbGF0ZSA9IHRoaXMuc3RhdHVzPy5kYXRhc2V0LmxhYmVsID8/ICcnKSB7XHJcbiAgICByZXR1cm4gdGVtcGxhdGUucmVwbGFjZSgnX19wYWdlX18nLCBpbmRleCArIDEpLnJlcGxhY2UoJ19fdG90YWxfXycsIHRoaXMucGFnZXMubGVuZ3RoKTtcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBTdGF0byAqL1xyXG5cclxuICBuZWFyZXN0UGFnZShwb3NpdGlvbikge1xyXG4gICAgbGV0IG5lYXJlc3QgPSAwO1xyXG4gICAgdGhpcy5wYWdlcy5mb3JFYWNoKChzdG9wLCBpbmRleCkgPT4ge1xyXG4gICAgICBpZiAoTWF0aC5hYnMoc3RvcCAtIHBvc2l0aW9uKSA8IE1hdGguYWJzKHRoaXMucGFnZXNbbmVhcmVzdF0gLSBwb3NpdGlvbikpIG5lYXJlc3QgPSBpbmRleDtcclxuICAgIH0pO1xyXG4gICAgcmV0dXJuIG5lYXJlc3Q7XHJcbiAgfVxyXG5cclxuICAvKiogU29sbyBzY3JpdHR1cmU6IHBvc2l6aW9uZSBsZXR0YSBuZWxsJ2V2ZW50byBzY3JvbGwgKG8gaW4gbWVhc3VyZSksIGxhcmdoZXp6ZSBkYWxsYSBjYWNoZSBkZWxsZSBtaXN1cmUuICovXHJcbiAgdXBkYXRlKGZvcmNlID0gZmFsc2UpIHtcclxuICAgIGlmICghdGhpcy5tZXRyaWNzKSByZXR1cm47IC8vIFByaW1hIG1pc3VyYSBub24gYW5jb3JhIGFycml2YXRhXHJcbiAgICBjb25zdCB7IHBvc2l0aW9uIH0gPSB0aGlzO1xyXG4gICAgY29uc3QgYXRTdGFydCA9IHBvc2l0aW9uIDw9IDE7XHJcbiAgICBjb25zdCBhdEVuZCA9IHBvc2l0aW9uID49IHRoaXMubWV0cmljcy5tYXggLSAxO1xyXG4gICAgaWYgKGZvcmNlIHx8IGF0U3RhcnQgIT09IHRoaXMuYXRTdGFydCkge1xyXG4gICAgICB0aGlzLmF0U3RhcnQgPSBhdFN0YXJ0O1xyXG4gICAgICBmb3IgKGNvbnN0IGJ1dHRvbiBvZiB0aGlzLnByZXZpb3VzQnV0dG9ucykgYnV0dG9uLnNldEF0dHJpYnV0ZSgnYXJpYS1kaXNhYmxlZCcsIFN0cmluZyhhdFN0YXJ0KSk7XHJcbiAgICB9XHJcbiAgICBpZiAoZm9yY2UgfHwgYXRFbmQgIT09IHRoaXMuYXRFbmQpIHtcclxuICAgICAgdGhpcy5hdEVuZCA9IGF0RW5kO1xyXG4gICAgICBmb3IgKGNvbnN0IGJ1dHRvbiBvZiB0aGlzLm5leHRCdXR0b25zKSBidXR0b24uc2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJywgU3RyaW5nKGF0RW5kKSk7XHJcbiAgICB9XHJcblxyXG4gICAgY29uc3QgcGFnZSA9IHRoaXMubmVhcmVzdFBhZ2UocG9zaXRpb24pO1xyXG4gICAgaWYgKHBhZ2UgPT09IHRoaXMucGFnZSAmJiAhZm9yY2UgJiYgIXRoaXMuZG90c0NoYW5nZWQpIHJldHVybjtcclxuICAgIHRoaXMucGFnZSA9IHBhZ2U7XHJcbiAgICB0aGlzLmRvdHNDaGFuZ2VkID0gZmFsc2U7XHJcbiAgICBpZiAodGhpcy5jdXJyZW50KSB0aGlzLmN1cnJlbnQudGV4dENvbnRlbnQgPSBTdHJpbmcocGFnZSArIDEpO1xyXG5cclxuICAgIGlmICghdGhpcy5kb3RzKSByZXR1cm47XHJcbiAgICBjb25zdCBzY2FsaW5nID0gdGhpcy5kb3RzLmhhc0F0dHJpYnV0ZSgnZGF0YS1zY2FsaW5nJyk7XHJcbiAgICBBcnJheS5mcm9tKHRoaXMuZG90cy5jaGlsZHJlbikuZm9yRWFjaCgoZG90LCBpbmRleCkgPT4ge1xyXG4gICAgICBjb25zdCBkaXN0YW5jZSA9IE1hdGguYWJzKGluZGV4IC0gcGFnZSk7XHJcbiAgICAgIGRvdC5zZXRBdHRyaWJ1dGUoJ2FyaWEtY3VycmVudCcsIFN0cmluZyhkaXN0YW5jZSA9PT0gMCkpO1xyXG4gICAgICBkb3Quc3R5bGUuc2V0UHJvcGVydHkoJy0tZG90LXNjYWxlJywgc2NhbGluZyA/IE1hdGgubWF4KDEuMzUgLSBkaXN0YW5jZSAqIDAuMywgMC40NSkgOiBkaXN0YW5jZSA9PT0gMCA/IDEuMzUgOiAxKTtcclxuICAgIH0pO1xyXG4gIH1cclxuXHJcbiAgb25TY3JvbGwgPSAoKSA9PiB7XHJcbiAgICAvLyBMZXR0YSBxdWksIGFsbCdpbml6aW8gZGVpIHBhc3NpIGRpIHJlbmRlcmluZzogbmVsIHJlcXVlc3RBbmltYXRpb25GcmFtZSBhbHRyaSBzY3JpcHQgKE1vdGlvbiwgTGVuaXMpIHBvdHJlYmJlcm9cclxuICAgIC8vIGF2ZXIgZ2nDoCBzY3JpdHRvIHN0aWxpLCBlIGxhIGxldHR1cmEgZm9yemVyZWJiZSBpbCBsYXlvdXRcclxuICAgIHRoaXMucG9zaXRpb24gPSB0aGlzLnRyYWNrLnNjcm9sbExlZnQ7XHJcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLmZyYW1lKTtcclxuICAgIHRoaXMuZnJhbWUgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy51cGRhdGUoKSk7XHJcbiAgICBjbGVhclRpbWVvdXQodGhpcy5zZXR0bGVUaW1lcik7XHJcbiAgICB0aGlzLnNldHRsZVRpbWVyID0gc2V0VGltZW91dCh0aGlzLm9uU2V0dGxlZCwgU0VUVExFX0RFTEFZKTtcclxuICB9O1xyXG5cclxuICAvKiogU2NvcnJpbWVudG8gZmluaXRvOiBsbyBzbmFwIHRvcm5hIGF0dGl2byBzb2xvIG9yYSwgcGVyIG5vbiBmYXIgc2NhdHRhcmUgbGEgdHJhY2NpYSBkdXJhbnRlIGwnYXR0ZXJyYWdnaW8uICovXHJcbiAgb25TZXR0bGVkID0gKCkgPT4ge1xyXG4gICAgaWYgKHRoaXMuZHJhZ2dpbmcpIHJldHVybjsgLy8gTW91c2UgZmVybW8gZHVyYW50ZSBpbCB0cmFzY2luYW1lbnRvOiBpbCBnZXN0byBub24gw6ggZmluaXRvXHJcbiAgICB0aGlzLnBlbmRpbmdQYWdlID0gbnVsbDtcclxuICAgIHRoaXMudHJhY2sucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWRyYWdnaW5nJyk7XHJcbiAgICB0aGlzLnNjaGVkdWxlQXV0b3BsYXkoKTtcclxuICB9O1xyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gTmF2aWdhemlvbmUgKi9cclxuXHJcbiAgZ29Ub1BhZ2UoaW5kZXgsIHsgYW5ub3VuY2UgPSBmYWxzZSB9ID0ge30pIHtcclxuICAgIGNvbnN0IHBhZ2UgPSBjbGFtcChpbmRleCwgMCwgdGhpcy5wYWdlcy5sZW5ndGggLSAxKTtcclxuICAgIHRoaXMucGVuZGluZ1BhZ2UgPSBwYWdlOyAvLyBQacO5IGNsaWMgcmF2dmljaW5hdGkgYXZhbnphbm8gZGkgcGnDuSBwYWdpbmUsIGFuY2hlIHNlIGxvIHNjb3JyaW1lbnRvIMOoIGFuY29yYSBpbiBjb3Jzb1xyXG4gICAgdGhpcy5zY3JvbGxUcmFja1RvKHRoaXMucGFnZXNbcGFnZV0pO1xyXG4gICAgaWYgKGFubm91bmNlICYmIHRoaXMuc3RhdHVzKSB0aGlzLnN0YXR1cy50ZXh0Q29udGVudCA9IHRoaXMucGFnZUxhYmVsKHBhZ2UpO1xyXG4gIH1cclxuXHJcbiAgc2Nyb2xsVHJhY2tUbyhsZWZ0KSB7XHJcbiAgICB0aGlzLnRyYWNrLnNjcm9sbFRvKHsgbGVmdCwgYmVoYXZpb3I6IHByZWZlcnNSZWR1Y2VkTW90aW9uKCkgPyAnaW5zdGFudCcgOiAnc21vb3RoJyB9KTtcclxuICAgIGNsZWFyVGltZW91dCh0aGlzLnNldHRsZVRpbWVyKTtcclxuICAgIHRoaXMuc2V0dGxlVGltZXIgPSBzZXRUaW1lb3V0KHRoaXMub25TZXR0bGVkLCBTRVRUTEVfREVMQVkgKiA0KTsgLy8gTmVzc3VuIGV2ZW50byBzY3JvbGwgc2Ugw6ggZ2nDoCBsw6xcclxuICB9XHJcblxyXG4gIG9uQ2xpY2sgPSAoZXZlbnQpID0+IHtcclxuICAgIGlmICh0aGlzLnN1cHByZXNzQ2xpY2spIHtcclxuICAgICAgdGhpcy5zdXBwcmVzc0NsaWNrID0gZmFsc2U7XHJcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgIGV2ZW50LnN0b3BQcm9wYWdhdGlvbigpO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcblxyXG4gICAgY29uc3QgeyB0YXJnZXQgfSA9IGV2ZW50O1xyXG4gICAgY29uc3QgYmFzZSA9IHRoaXMucGVuZGluZ1BhZ2UgPz8gdGhpcy5wYWdlO1xyXG4gICAgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1jYXJvdXNlbC1wcmV2aW91c10nKSkge1xyXG4gICAgICB0aGlzLnN0b3BBdXRvcGxheSgpO1xyXG4gICAgICB0aGlzLmdvVG9QYWdlKGJhc2UgLSAxLCB7IGFubm91bmNlOiB0cnVlIH0pO1xyXG4gICAgfSBlbHNlIGlmICh0YXJnZXQuY2xvc2VzdCgnW2RhdGEtY2Fyb3VzZWwtbmV4dF0nKSkge1xyXG4gICAgICB0aGlzLnN0b3BBdXRvcGxheSgpO1xyXG4gICAgICB0aGlzLmdvVG9QYWdlKGJhc2UgKyAxLCB7IGFubm91bmNlOiB0cnVlIH0pO1xyXG4gICAgfSBlbHNlIGlmICh0YXJnZXQuY2xvc2VzdCgnW2RhdGEtY2Fyb3VzZWwtZG90XScpKSB7XHJcbiAgICAgIHRoaXMuc3RvcEF1dG9wbGF5KCk7XHJcbiAgICAgIHRoaXMuZ29Ub1BhZ2UoTnVtYmVyKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1jYXJvdXNlbC1kb3RdJykuZGF0YXNldC5jYXJvdXNlbERvdCksIHsgYW5ub3VuY2U6IHRydWUgfSk7XHJcbiAgICB9IGVsc2UgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1jYXJvdXNlbC10b2dnbGVdJykpIHtcclxuICAgICAgdGhpcy5zZXRBdXRvcGxheVBhdXNlZCghdGhpcy5hdXRvcGxheVBhdXNlZCk7XHJcbiAgICB9IGVsc2Uge1xyXG4gICAgICB0aGlzLm9wZW5RdWlja1ZpZXcoZXZlbnQpO1xyXG4gICAgfVxyXG4gIH07XHJcblxyXG4gIG9uQmxvY2tTZWxlY3QgPSAoZXZlbnQpID0+IHtcclxuICAgIGNvbnN0IGluZGV4ID0gdGhpcy5zbGlkZXMuZmluZEluZGV4KChpdGVtKSA9PiBpdGVtID09PSBldmVudC50YXJnZXQgfHwgaXRlbS5jb250YWlucyhldmVudC50YXJnZXQpKTtcclxuICAgIGlmIChpbmRleCA9PT0gLTEpIHJldHVybjtcclxuICAgIC8vIFNlbnphIG1pc3VyZSBsZSBwb3Npemlvbmkgbm9uIHNvbm8gYW5jb3JhIG5vdGU6IGNpIHBlbnNhIG1lYXN1cmUoKVxyXG4gICAgaWYgKCF0aGlzLm1ldHJpY3MpIHRoaXMucGVuZGluZ1NsaWRlID0gaW5kZXg7XHJcbiAgICBlbHNlIHRoaXMuc2Nyb2xsVHJhY2tUbyh0aGlzLnN0b3BzW2luZGV4XSk7XHJcbiAgfTtcclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIFRyYXNjaW5hbWVudG8gY29sIG1vdXNlICovXHJcblxyXG4gIG9uUG9pbnRlckRvd24gPSAoZXZlbnQpID0+IHtcclxuICAgIGlmIChldmVudC5wb2ludGVyVHlwZSAhPT0gJ21vdXNlJyB8fCBldmVudC5idXR0b24gIT09IDAgfHwgdGhpcy5oYXNBdHRyaWJ1dGUoJ2RhdGEtc3RhdGljJykpIHJldHVybjtcclxuICAgIGNvbnN0IGRyYWcgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XHJcbiAgICBjb25zdCBvcHRpb25zID0geyBzaWduYWw6IGRyYWcuc2lnbmFsIH07XHJcbiAgICBjb25zdCBzdGFydFggPSBldmVudC5jbGllbnRYO1xyXG4gICAgY29uc3Qgc3RhcnRMZWZ0ID0gdGhpcy50cmFjay5zY3JvbGxMZWZ0O1xyXG4gICAgbGV0IG1vdmVkID0gZmFsc2U7XHJcbiAgICBsZXQgbGFzdFggPSBzdGFydFg7XHJcbiAgICBsZXQgbGFzdFRpbWUgPSBldmVudC50aW1lU3RhbXA7XHJcbiAgICBsZXQgdmVsb2NpdHkgPSAwOyAvLyBweC9tc1xyXG5cclxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKFxyXG4gICAgICAncG9pbnRlcm1vdmUnLFxyXG4gICAgICAobW92ZSkgPT4ge1xyXG4gICAgICAgIGNvbnN0IGRpc3RhbmNlID0gbW92ZS5jbGllbnRYIC0gc3RhcnRYO1xyXG4gICAgICAgIGlmICghbW92ZWQpIHtcclxuICAgICAgICAgIGlmIChNYXRoLmFicyhkaXN0YW5jZSkgPCBEUkFHX1RIUkVTSE9MRCkgcmV0dXJuO1xyXG4gICAgICAgICAgbW92ZWQgPSB0cnVlO1xyXG4gICAgICAgICAgdGhpcy5kcmFnZ2luZyA9IHRydWU7XHJcbiAgICAgICAgICB0aGlzLnN0b3BBdXRvcGxheSgpO1xyXG4gICAgICAgICAgdGhpcy50cmFjay5zZXRBdHRyaWJ1dGUoJ2RhdGEtZHJhZ2dpbmcnLCAnJyk7XHJcbiAgICAgICAgICB0aGlzLnRyYWNrLnNldFBvaW50ZXJDYXB0dXJlKGV2ZW50LnBvaW50ZXJJZCk7XHJcbiAgICAgICAgfVxyXG4gICAgICAgIGNvbnN0IGVsYXBzZWQgPSBtb3ZlLnRpbWVTdGFtcCAtIGxhc3RUaW1lO1xyXG4gICAgICAgIGlmIChlbGFwc2VkID4gMCkgdmVsb2NpdHkgPSAobW92ZS5jbGllbnRYIC0gbGFzdFgpIC8gZWxhcHNlZDtcclxuICAgICAgICBsYXN0WCA9IG1vdmUuY2xpZW50WDtcclxuICAgICAgICBsYXN0VGltZSA9IG1vdmUudGltZVN0YW1wO1xyXG4gICAgICAgIHRoaXMudHJhY2suc2Nyb2xsTGVmdCA9IHN0YXJ0TGVmdCAtIGRpc3RhbmNlO1xyXG4gICAgICB9LFxyXG4gICAgICBvcHRpb25zLFxyXG4gICAgKTtcclxuXHJcbiAgICBjb25zdCBmaW5pc2ggPSAoKSA9PiB7XHJcbiAgICAgIGRyYWcuYWJvcnQoKTtcclxuICAgICAgaWYgKCFtb3ZlZCkgcmV0dXJuO1xyXG4gICAgICB0aGlzLmRyYWdnaW5nID0gZmFsc2U7XHJcbiAgICAgIC8vIElsIHJpbGFzY2lvIGdlbmVyYSB1biBjbGljIHN1bGwnZWxlbWVudG8gc290dG8gaWwgbW91c2U6IG5vbiBkZXZlIGFwcmlyZSBpbCBsaW5rIGRlbGxhIGNhcmRcclxuICAgICAgdGhpcy5zdXBwcmVzc0NsaWNrID0gdHJ1ZTtcclxuICAgICAgc2V0VGltZW91dCgoKSA9PiAodGhpcy5zdXBwcmVzc0NsaWNrID0gZmFsc2UpLCA1MCk7XHJcbiAgICAgIHRoaXMubGFuZCh2ZWxvY2l0eSk7XHJcbiAgICB9O1xyXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGZpbmlzaCwgb3B0aW9ucyk7XHJcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGZpbmlzaCwgb3B0aW9ucyk7XHJcbiAgfTtcclxuXHJcbiAgLyoqIERhbCByaWxhc2NpbzogcHJvc2VndWUgc2Vjb25kbyBsYSB2ZWxvY2l0w6AgZSwgY29uIGxvIHNuYXAgYXR0aXZvLCBhdHRlcnJhIHN1bGxhIHNsaWRlIHBpw7kgdmljaW5hLiAqL1xyXG4gIGxhbmQodmVsb2NpdHkpIHtcclxuICAgIGNvbnN0IHByb2plY3RlZCA9IHRoaXMudHJhY2suc2Nyb2xsTGVmdCAtIHZlbG9jaXR5ICogRFJBR19QUk9KRUNUSU9OO1xyXG4gICAgaWYgKHRoaXMuZGF0YXNldC5zY3JvbGwgPT09ICdmcmVlJykge1xyXG4gICAgICB0aGlzLnNjcm9sbFRyYWNrVG8ocHJvamVjdGVkKTtcclxuICAgICAgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgY29uc3QgbmVhcmVzdCA9IHRoaXMuc3RvcHMucmVkdWNlKChiZXN0LCBzdG9wKSA9PiAoTWF0aC5hYnMoc3RvcCAtIHByb2plY3RlZCkgPCBNYXRoLmFicyhiZXN0IC0gcHJvamVjdGVkKSA/IHN0b3AgOiBiZXN0KSk7XHJcbiAgICB0aGlzLnNjcm9sbFRyYWNrVG8obmVhcmVzdCk7XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gU2NvcnJpbWVudG8gYXV0b21hdGljbyAqL1xyXG5cclxuICBzZXR1cEF1dG9wbGF5KHNpZ25hbCkge1xyXG4gICAgY29uc3Qgc2Vjb25kcyA9IE51bWJlcih0aGlzLmRhdGFzZXQuYXV0b3BsYXkpO1xyXG4gICAgaWYgKCFzZWNvbmRzIHx8IHByZWZlcnNSZWR1Y2VkTW90aW9uKCkgfHwgd2luZG93LlNob3BpZnk/LmRlc2lnbk1vZGUpIHJldHVybjtcclxuXHJcbiAgICB0aGlzLmF1dG9wbGF5RGVsYXkgPSBzZWNvbmRzICogMTAwMDtcclxuICAgIHRoaXMuYXV0b3BsYXlIb2xkcyA9IG5ldyBTZXQoKTtcclxuICAgIGlmICh0aGlzLnRvZ2dsZSkgdGhpcy50b2dnbGUuaGlkZGVuID0gZmFsc2U7XHJcblxyXG4gICAgY29uc3QgaG9sZCA9IChyZWFzb24sIGFjdGl2ZSkgPT4ge1xyXG4gICAgICBpZiAoYWN0aXZlKSB0aGlzLmF1dG9wbGF5SG9sZHMuYWRkKHJlYXNvbik7XHJcbiAgICAgIGVsc2UgdGhpcy5hdXRvcGxheUhvbGRzLmRlbGV0ZShyZWFzb24pO1xyXG4gICAgICB0aGlzLnNjaGVkdWxlQXV0b3BsYXkoKTtcclxuICAgIH07XHJcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsIChldmVudCkgPT4gZXZlbnQucG9pbnRlclR5cGUgPT09ICdtb3VzZScgJiYgaG9sZCgnaG92ZXInLCB0cnVlKSwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IGhvbGQoJ2hvdmVyJywgZmFsc2UpLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcignZm9jdXNpbicsICgpID0+IGhvbGQoJ2ZvY3VzJywgdHJ1ZSksIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy50cmFjay5hZGRFdmVudExpc3RlbmVyKCdmb2N1c291dCcsICgpID0+IGhvbGQoJ2ZvY3VzJywgZmFsc2UpLCB7IHNpZ25hbCB9KTtcclxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Zpc2liaWxpdHljaGFuZ2UnLCAoKSA9PiBob2xkKCdoaWRkZW4nLCBkb2N1bWVudC5oaWRkZW4pLCB7IHNpZ25hbCB9KTtcclxuXHJcbiAgICB0aGlzLnZpc2liaWxpdHlPYnNlcnZlciA9IG5ldyBJbnRlcnNlY3Rpb25PYnNlcnZlcigoW2VudHJ5XSkgPT4gaG9sZCgnb2Zmc2NyZWVuJywgIWVudHJ5LmlzSW50ZXJzZWN0aW5nKSwgeyB0aHJlc2hvbGQ6IDAuMyB9KTtcclxuICAgIHRoaXMudmlzaWJpbGl0eU9ic2VydmVyLm9ic2VydmUodGhpcyk7XHJcbiAgfVxyXG5cclxuICBzY2hlZHVsZUF1dG9wbGF5KCkge1xyXG4gICAgY2xlYXJUaW1lb3V0KHRoaXMuYXV0b3BsYXlUaW1lcik7XHJcbiAgICBpZiAoIXRoaXMuYXV0b3BsYXlEZWxheSB8fCB0aGlzLmF1dG9wbGF5UGF1c2VkIHx8IHRoaXMuYXV0b3BsYXlIb2xkcy5zaXplID4gMCB8fCB0aGlzLmhhc0F0dHJpYnV0ZSgnZGF0YS1zdGF0aWMnKSkgcmV0dXJuO1xyXG4gICAgdGhpcy5hdXRvcGxheVRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XHJcbiAgICAgIHRoaXMuZ29Ub1BhZ2UodGhpcy5wYWdlID49IHRoaXMucGFnZXMubGVuZ3RoIC0gMSA/IDAgOiB0aGlzLnBhZ2UgKyAxKTtcclxuICAgIH0sIHRoaXMuYXV0b3BsYXlEZWxheSk7XHJcbiAgfVxyXG5cclxuICBzZXRBdXRvcGxheVBhdXNlZChwYXVzZWQpIHtcclxuICAgIHRoaXMuYXV0b3BsYXlQYXVzZWQgPSBwYXVzZWQ7XHJcbiAgICB0aGlzLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1wYXVzZWQnLCBwYXVzZWQpO1xyXG4gICAgaWYgKHRoaXMudG9nZ2xlKSB0aGlzLnRvZ2dsZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBwYXVzZWQgPyB0aGlzLnRvZ2dsZS5kYXRhc2V0LmxhYmVsUGxheSA6IHRoaXMudG9nZ2xlLmRhdGFzZXQubGFiZWxQYXVzZSk7XHJcbiAgICB0aGlzLnNjaGVkdWxlQXV0b3BsYXkoKTtcclxuICB9XHJcblxyXG4gIHN0b3BBdXRvcGxheSgpIHtcclxuICAgIGlmICh0aGlzLmF1dG9wbGF5RGVsYXkgJiYgIXRoaXMuYXV0b3BsYXlQYXVzZWQpIHRoaXMuc2V0QXV0b3BsYXlQYXVzZWQodHJ1ZSk7XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gRWZmZXR0aSBlIGJhcnJhICovXHJcblxyXG4gIGFzeW5jIHNldHVwRWZmZWN0cyhzaWduYWwpIHtcclxuICAgIGNvbnN0IGVmZmVjdCA9IHByZWZlcnNSZWR1Y2VkTW90aW9uKCkgPyBudWxsIDogdGhpcy5kYXRhc2V0LmVmZmVjdDtcclxuICAgIGlmICghZWZmZWN0ICYmICF0aGlzLnByb2dyZXNzQmFyKSByZXR1cm47XHJcblxyXG4gICAgY29uc3QgZWZmZWN0cyA9IGF3YWl0IGltcG9ydCgnLi9jYXJvdXNlbC1lZmZlY3RzLmpzJyk7XHJcbiAgICBpZiAoc2lnbmFsLmFib3J0ZWQpIHJldHVybjtcclxuICAgIHRoaXMuZWZmZWN0cyA9IGVmZmVjdHM7XHJcbiAgICB0aGlzLmVmZmVjdE5hbWUgPSBlZmZlY3Q7XHJcbiAgICAvLyBJbCBjb2xsZWdhbWVudG8gYXZ2aWVuZSBpbiBtZWFzdXJlKCksIGNvbiBpbCBsYXlvdXQgcHVsaXRvLiBPc3NlcnZhcmUgZGkgbnVvdm8gbGEgdHJhY2NpYSBjaGllZGUgdW5hIG5vdGlmaWNhXHJcbiAgICAvLyBkb3BvIGlsIHByb3NzaW1vIGxheW91dCAocHJpbWEgZGVsIHBhaW50KSwgYW5jaGUgc2UgbGEgcHJpbWEgbWlzdXJhIMOoIGdpw6AgYXJyaXZhdGEuIFZhIHRvbHRhIHByaW1hOiBDaHJvbWl1bVxyXG4gICAgLy8gaWdub3JhIG9ic2VydmUoKSBzdSB1biBlbGVtZW50byBnacOgIG9zc2VydmF0byBjb24gbG8gc3Rlc3NvIGJveC5cclxuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIudW5vYnNlcnZlKHRoaXMudHJhY2spO1xyXG4gICAgdGhpcy5yZXNpemVPYnNlcnZlci5vYnNlcnZlKHRoaXMudHJhY2spO1xyXG4gIH1cclxuXHJcbiAgLyoqIEVmZmV0dG8gZGVsbGUgc2xpZGUsIHVuYSB2b2x0YSBwZXIgY29sbGVnYW1lbnRvOiBsZSB0aW1lbGluZSBzZWd1b25vIGRhIHNvbGUgaSByZXNpemUuIFNvbG8gZGEgbWVhc3VyZSgpLiAqL1xyXG4gIGxpbmtFZmZlY3RzKCkge1xyXG4gICAgaWYgKCF0aGlzLmVmZmVjdHMgfHwgIXRoaXMuZWZmZWN0TmFtZSB8fCB0aGlzLnN0b3BFZmZlY3QpIHJldHVybjtcclxuICAgIHRoaXMuc3RvcEVmZmVjdCA9IHRoaXMuZWZmZWN0cy5saW5rRWZmZWN0KHRoaXMuZWZmZWN0TmFtZSwgdGhpcy50cmFjaywgdGhpcy5zbGlkZXMpO1xyXG4gIH1cclxuXHJcbiAgLyoqXHJcbiAgICogTGEgYmFycmEgcGFydGUgZGFsbGEgcXVvdGEgZ2nDoCB2aXNpYmlsZSwgY2hlIGNhbWJpYSBjb24gbGEgbGFyZ2hlenphOiBzaSByaWNvbGxlZ2Egc29sbyBxdWFuZG8gY2FtYmlhLlxyXG4gICAqIFNvbG8gZGEgbWVhc3VyZSgpLCBwcmltYSBkZWxsZSBzdWUgc2NyaXR0dXJlLCBjb24gbGUgbGFyZ2hlenplIGFwcGVuYSBsZXR0ZS5cclxuICAgKi9cclxuICBsaW5rUHJvZ3Jlc3MoKSB7XHJcbiAgICBpZiAoIXRoaXMuZWZmZWN0cyB8fCAhdGhpcy5wcm9ncmVzc0JhciB8fCAhdGhpcy5tZXRyaWNzKSByZXR1cm47XHJcbiAgICBjb25zdCB7IHdpZHRoLCBzY3JvbGxXaWR0aCB9ID0gdGhpcy5tZXRyaWNzO1xyXG4gICAgY29uc3Qgc3RhcnQgPSBNYXRoLnJvdW5kKCh3aWR0aCAvIHNjcm9sbFdpZHRoKSAqIDEwMCkgLyAxMDA7XHJcbiAgICBpZiAoc3RhcnQgPT09IHRoaXMucHJvZ3Jlc3NTdGFydCkgcmV0dXJuO1xyXG4gICAgdGhpcy5wcm9ncmVzc1N0YXJ0ID0gc3RhcnQ7XHJcbiAgICB0aGlzLnN0b3BQcm9ncmVzcz8uKCk7XHJcbiAgICB0aGlzLnN0b3BQcm9ncmVzcyA9IHRoaXMuZWZmZWN0cy5saW5rUHJvZ3Jlc3ModGhpcy5wcm9ncmVzc0JhciwgdGhpcy50cmFjaywgc3RhcnQpO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEFudGVwcmltYSByYXBpZGEgKi9cclxuXHJcbiAgLyoqIDxxdWljay12aWV3PiBkZWxsYSBzZWN0aW9uLCBxdWFuZG8gZGVmaW5pdG8gKHF1aWNrLXZpZXcuanMgc2kgY2FyaWNhIGEgcGFydGUpLiAqL1xyXG4gIGdldCBxdWlja1ZpZXcoKSB7XHJcbiAgICBjb25zdCBlbGVtZW50ID0gdGhpcy5kYXRhc2V0LnF1aWNrVmlldyAmJiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCh0aGlzLmRhdGFzZXQucXVpY2tWaWV3KTtcclxuICAgIHJldHVybiBlbGVtZW50ICYmIHR5cGVvZiBlbGVtZW50LnNob3cgPT09ICdmdW5jdGlvbicgPyBlbGVtZW50IDogbnVsbDtcclxuICB9XHJcblxyXG4gIG9wZW5RdWlja1ZpZXcoZXZlbnQpIHtcclxuICAgIGNvbnN0IHRyaWdnZXIgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtcXVpY2stdmlldy11cmxdJyk7XHJcbiAgICBpZiAoIXRyaWdnZXIgfHwgIXRoaXMucXVpY2tWaWV3KSByZXR1cm47XHJcbiAgICB0aGlzLnF1aWNrVmlldy5zaG93KHtcclxuICAgICAgdXJsOiB0cmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsLFxyXG4gICAgICBvcmlnaW46IHRyaWdnZXIuY2xvc2VzdCgncHJvZHVjdC1jYXJkJyk/LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcmQtbWVkaWFdJyksXHJcbiAgICAgIGxhYmVsOiB0cmlnZ2VyLmdldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcpLFxyXG4gICAgfSk7XHJcbiAgfVxyXG5cclxuICBvbkludGVudCA9IChldmVudCkgPT4ge1xyXG4gICAgY29uc3QgdHJpZ2dlciA9IGV2ZW50LnRhcmdldC5jbG9zZXN0Py4oJ1tkYXRhLXF1aWNrLXZpZXctdXJsXScpO1xyXG4gICAgaWYgKHRyaWdnZXIpIHRoaXMucXVpY2tWaWV3Py5wcmVmZXRjaCh0cmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsKTtcclxuICB9O1xyXG59XHJcblxyXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnY2Fyb3VzZWwtc2xpZGVyJykpIHtcclxuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ2Nhcm91c2VsLXNsaWRlcicsIENhcm91c2VsU2xpZGVyKTtcclxufVxyXG4iXSwiZmlsZSI6ImNhcm91c2VsLkMyU2NLblJXLmpzIn0=