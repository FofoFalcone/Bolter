const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./carousel-effects.BlkXDwpT.js","./animate-style.fRmUAMjm.js","./resolve-elements.BqurfTi0.js","./linear.Dj-FxXQr.js","./es.iJPt2S-F.js"])))=>i.map(i=>d[i]);
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/entrypoints/carousel.js
/**
* Carosello <carousel-slider> (sections/carousel.liquid). Codice originale: da Motion+ solo le idee.
* Lo scorrimento resta nativo (scroll-snap); qui frecce, paginazione, trascinamento col mouse (snap spento
* durante il gesto), scorrimento automatico con pausa (WCAG 2.2.2) ed effetti (carousel-effects.js, se servono).
* Niente supporto RTL: il tema non imposta `dir`.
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
	* Solo dal ResizeObserver: tutte le letture prima di ogni scrittura, così nessuna forza un layout.
	* offsetLeft ignora le trasformazioni degli effetti.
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
	/** La riga ha la larghezza del contenuto: non dipende dai pallini. */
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
	/** Solo scritture: le letture sono in onScroll e measure. */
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
	/** Lo snap torna solo ora, per non far scattare la traccia durante l'atterraggio. */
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
		const effects = await __vitePreload(() => import("./carousel-effects.BlkXDwpT.js"), __vite__mapDeps([0,1,2,3,4]), import.meta.url);
		if (signal.aborted) return;
		this.effects = effects;
		this.effectName = effect;
		this.resizeObserver.unobserve(this.track);
		this.resizeObserver.observe(this.track);
	}
	/** Una volta sola: le timeline seguono da sole i resize. Solo da measure(). */
	linkEffects() {
		if (!this.effects || !this.effectName || this.stopEffect) return;
		this.stopEffect = this.effects.linkEffect(this.effectName, this.track, this.slides);
	}
	/** La barra parte dalla quota già visibile: si ricollega solo quando cambia. Solo da measure(). */
	linkProgress() {
		if (!this.effects || !this.progressBar || !this.metrics) return;
		const { width, scrollWidth } = this.metrics;
		const start = Math.round(width / scrollWidth * 100) / 100;
		if (start === this.progressStart) return;
		this.progressStart = start;
		this.stopProgress?.();
		this.stopProgress = this.effects.linkProgress(this.progressBar, this.track, start);
	}
	/** quick-view.js si carica a parte: può non essere ancora definito. */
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


//# sourceMappingURL=data:application/json;base64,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LEtBQUssUUFBUSxhQUFhLFNBQVMsZUFBZSxLQUFLLFFBQVEsU0FBUztFQUN4RixPQUFPLFdBQVcsT0FBTyxRQUFRLFNBQVMsYUFBYSxVQUFVO0NBQ25FO0NBRUEsY0FBYyxPQUFPO0VBQ25CLE1BQU0sVUFBVSxNQUFNLE9BQU8sUUFBUSx1QkFBdUI7RUFDNUQsSUFBSSxDQUFDLFdBQVcsQ0FBQyxLQUFLLFdBQVc7RUFDakMsS0FBSyxVQUFVLEtBQUs7R0FDbEIsS0FBSyxRQUFRLFFBQVE7R0FDckIsUUFBUSxRQUFRLFFBQVEsY0FBYyxDQUFDLEVBQUUsY0FBYyxtQkFBbUI7R0FDMUUsT0FBTyxRQUFRLGFBQWEsWUFBWTtFQUMxQyxDQUFDO0NBQ0g7Q0FFQSxZQUFZLFVBQVU7RUFDcEIsTUFBTSxVQUFVLE1BQU0sT0FBTyxVQUFVLHVCQUF1QjtFQUM5RCxJQUFJLFNBQVMsS0FBSyxXQUFXLFNBQVMsUUFBUSxRQUFRLFlBQVk7Q0FDcEU7QUFDRjtBQUVBLElBQUksQ0FBQyxlQUFlLElBQUksaUJBQWlCLEdBQ3ZDLGVBQWUsT0FBTyxtQkFBbUIsY0FBYyIsIm5hbWVzIjpbXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvZW50cnlwb2ludHMvY2Fyb3VzZWwuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiBDYXJvc2VsbG8gPGNhcm91c2VsLXNsaWRlcj4gKHNlY3Rpb25zL2Nhcm91c2VsLmxpcXVpZCkuIENvZGljZSBvcmlnaW5hbGU6IGRhIE1vdGlvbisgc29sbyBsZSBpZGVlLlxuICogTG8gc2NvcnJpbWVudG8gcmVzdGEgbmF0aXZvIChzY3JvbGwtc25hcCk7IHF1aSBmcmVjY2UsIHBhZ2luYXppb25lLCB0cmFzY2luYW1lbnRvIGNvbCBtb3VzZSAoc25hcCBzcGVudG9cbiAqIGR1cmFudGUgaWwgZ2VzdG8pLCBzY29ycmltZW50byBhdXRvbWF0aWNvIGNvbiBwYXVzYSAoV0NBRyAyLjIuMikgZWQgZWZmZXR0aSAoY2Fyb3VzZWwtZWZmZWN0cy5qcywgc2Ugc2Vydm9ubykuXG4gKiBOaWVudGUgc3VwcG9ydG8gUlRMOiBpbCB0ZW1hIG5vbiBpbXBvc3RhIGBkaXJgLlxuICovXG5cbmNvbnN0IERPVF9TSVpFID0gMjQ7IC8vIHB4LCBhcmVhIGRpIHRvY2NvIG1pbmltYSAoV0NBRyAyLjUuOClcbmNvbnN0IFJPV19HQVAgPSAxNjsgLy8gcHgsIGdhcC00IGRlbGxhIHJpZ2EgZGVpIGNvbWFuZGlcbmNvbnN0IFNFVFRMRV9ERUxBWSA9IDE0MDsgLy8gbXMgc2VuemEgc2NvcnJpbWVudG8gZG9wbyBjdWkgbGEgdHJhY2NpYSDDqCBjb25zaWRlcmF0YSBmZXJtYVxuY29uc3QgRFJBR19USFJFU0hPTEQgPSA1OyAvLyBweDogc290dG8gw6ggdW4gY2xpY1xuY29uc3QgRFJBR19QUk9KRUNUSU9OID0gMTgwOyAvLyBtcyBkaSB2ZWxvY2l0w6AgYWdnaXVudGkgYWxsYSBwb3NpemlvbmUgZGkgcmlsYXNjaW9cblxuLy8gQ29waWEgbG9jYWxlLCBub24gaW1wb3J0IGRhIHNjcmlwdHMvcmVkdWNlZC1tb3Rpb24uanM6IGFnZ2l1bmdlcmViYmUgdW4gZmlsZSBhbGwnZW50cnlwb2ludCBwZXIgdW5hIHJpZ2FcbmNvbnN0IHByZWZlcnNSZWR1Y2VkTW90aW9uID0gKCkgPT4gd2luZG93Lm1hdGNoTWVkaWEoJyhwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiByZWR1Y2UpJykubWF0Y2hlcztcbmNvbnN0IGNsYW1wID0gKHZhbHVlLCBtaW4sIG1heCkgPT4gTWF0aC5taW4oTWF0aC5tYXgodmFsdWUsIG1pbiksIG1heCk7XG5cbmNsYXNzIENhcm91c2VsU2xpZGVyIGV4dGVuZHMgSFRNTEVsZW1lbnQge1xuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLnRyYWNrID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1jYXJvdXNlbC10cmFja10nKTtcbiAgICB0aGlzLnNsaWRlcyA9IEFycmF5LmZyb20odGhpcy50cmFjaz8uY2hpbGRyZW4gPz8gW10pO1xuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXN0YXRpYycsIHRoaXMuc2xpZGVzLmxlbmd0aCA9PT0gMCk7XG4gICAgaWYgKHRoaXMuc2xpZGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgdGhpcy5hYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgICBjb25zdCB7IHNpZ25hbCB9ID0gdGhpcy5hYm9ydDtcbiAgICB0aGlzLnByZXZpb3VzQnV0dG9ucyA9IHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtY2Fyb3VzZWwtcHJldmlvdXNdJyk7XG4gICAgdGhpcy5uZXh0QnV0dG9ucyA9IHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtY2Fyb3VzZWwtbmV4dF0nKTtcbiAgICB0aGlzLmRvdHMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcm91c2VsLWRvdHNdJyk7XG4gICAgdGhpcy5kb3RUZW1wbGF0ZSA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtY2Fyb3VzZWwtZG90LXRlbXBsYXRlXScpO1xuICAgIHRoaXMuY291bnQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcm91c2VsLWNvdW50XScpO1xuICAgIHRoaXMuY3VycmVudCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtY2Fyb3VzZWwtY3VycmVudF0nKTtcbiAgICB0aGlzLnRvdGFsID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1jYXJvdXNlbC10b3RhbF0nKTtcbiAgICB0aGlzLnN0YXR1cyA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtY2Fyb3VzZWwtc3RhdHVzXScpO1xuICAgIHRoaXMucHJvZ3Jlc3NCYXIgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcm91c2VsLXByb2dyZXNzXScpO1xuICAgIHRoaXMudG9nZ2xlID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1jYXJvdXNlbC10b2dnbGVdJyk7XG4gICAgdGhpcy5wYWdlcyA9IFswXTtcbiAgICB0aGlzLnN0b3BzID0gWzBdO1xuICAgIHRoaXMucGFnZSA9IDA7XG4gICAgLy8gSWwgdGhlbWUgZWRpdG9yIHB1w7Igcmljb2xsZWdhcmUgbG8gc3Rlc3NvIGVsZW1lbnRvIGRvcG8gYXZlcmxvIHNwb3N0YXRvXG4gICAgdGhpcy5tZXRyaWNzID0gbnVsbDtcbiAgICB0aGlzLnByb2dyZXNzU3RhcnQgPSB1bmRlZmluZWQ7XG4gICAgdGhpcy5hdFN0YXJ0ID0gdGhpcy5hdEVuZCA9IHVuZGVmaW5lZDtcbiAgICB0aGlzLnBlbmRpbmdTbGlkZSA9IHVuZGVmaW5lZDtcbiAgICB0aGlzLmVmZmVjdHMgPSB0aGlzLmVmZmVjdE5hbWUgPSB0aGlzLnN0b3BFZmZlY3QgPSB0aGlzLnN0b3BQcm9ncmVzcyA9IG51bGw7XG5cbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrLCB7IHNpZ25hbCB9KTtcbiAgICBmb3IgKGNvbnN0IHR5cGUgb2YgWydwb2ludGVyb3ZlcicsICdmb2N1c2luJ10pIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcih0eXBlLCB0aGlzLm9uSW50ZW50LCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ3Njcm9sbCcsIHRoaXMub25TY3JvbGwsIHsgc2lnbmFsLCBwYXNzaXZlOiB0cnVlIH0pO1xuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLm9uUG9pbnRlckRvd24sIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcignZHJhZ3N0YXJ0JywgKGV2ZW50KSA9PiBldmVudC5wcmV2ZW50RGVmYXVsdCgpLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoc3RhcnQnLCAoKSA9PiB0aGlzLnN0b3BBdXRvcGxheSgpLCB7IHNpZ25hbCwgcGFzc2l2ZTogdHJ1ZSB9KTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdzaG9waWZ5OmJsb2NrOnNlbGVjdCcsIHRoaXMub25CbG9ja1NlbGVjdCwgeyBzaWduYWwgfSk7XG5cbiAgICB0aGlzLnNldHVwRWZmZWN0cyhzaWduYWwpO1xuICAgIHRoaXMuc2V0dXBBdXRvcGxheShzaWduYWwpO1xuXG4gICAgLy8gTmVzc3VuYSBtaXN1cmEgcXVpIChmb3J6ZXJlYmJlIGlsIGxheW91dCk6IGxhIHByaW1hIG5vdGlmaWNhIGRlbCBSZXNpemVPYnNlcnZlciBhcnJpdmEgcHJpbWEgZGVsIHBhaW50XG4gICAgdGhpcy5yZXNpemVPYnNlcnZlciA9IG5ldyBSZXNpemVPYnNlcnZlcigoKSA9PiB0aGlzLm1lYXN1cmUoKSk7XG4gICAgdGhpcy5yZXNpemVPYnNlcnZlci5vYnNlcnZlKHRoaXMudHJhY2spO1xuICB9XG5cbiAgZGlzY29ubmVjdGVkQ2FsbGJhY2soKSB7XG4gICAgdGhpcy5hYm9ydD8uYWJvcnQoKTtcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyPy5kaXNjb25uZWN0KCk7XG4gICAgdGhpcy52aXNpYmlsaXR5T2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcbiAgICBjbGVhclRpbWVvdXQodGhpcy5zZXR0bGVUaW1lcik7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMuYXV0b3BsYXlUaW1lcik7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5mcmFtZSk7XG4gICAgdGhpcy5zdG9wRWZmZWN0Py4oKTtcbiAgICB0aGlzLnN0b3BQcm9ncmVzcz8uKCk7XG4gICAgdGhpcy5zdG9wRWZmZWN0ID0gdGhpcy5zdG9wUHJvZ3Jlc3MgPSBudWxsO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIE1pc3VyZSAqL1xuXG4gIC8qKlxuICAgKiBTb2xvIGRhbCBSZXNpemVPYnNlcnZlcjogdHV0dGUgbGUgbGV0dHVyZSBwcmltYSBkaSBvZ25pIHNjcml0dHVyYSwgY29zw6wgbmVzc3VuYSBmb3J6YSB1biBsYXlvdXQuXG4gICAqIG9mZnNldExlZnQgaWdub3JhIGxlIHRyYXNmb3JtYXppb25pIGRlZ2xpIGVmZmV0dGkuXG4gICAqL1xuICBtZWFzdXJlKCkge1xuICAgIGNvbnN0IHsgdHJhY2ssIHNsaWRlcyB9ID0gdGhpcztcbiAgICBjb25zdCB3aWR0aCA9IHRyYWNrLmNsaWVudFdpZHRoO1xuICAgIGNvbnN0IHNjcm9sbFdpZHRoID0gdHJhY2suc2Nyb2xsV2lkdGg7XG4gICAgY29uc3QgcG9zaXRpb24gPSB0cmFjay5zY3JvbGxMZWZ0O1xuICAgIGNvbnN0IGJveGVzID0gc2xpZGVzLm1hcCgoc2xpZGUpID0+ICh7IGxlZnQ6IHNsaWRlLm9mZnNldExlZnQsIHdpZHRoOiBzbGlkZS5vZmZzZXRXaWR0aCB9KSk7XG4gICAgLy8gUmlnYSBkZWkgY29tYW5kaSBuYXNjb3N0YSBzZSBzdGF0aWNhOiBzaSBtaXN1cmEgc29sbyBzZSByaWNvbXBhcmVcbiAgICBjb25zdCB3YXNTdGF0aWMgPSB0aGlzLmhhc0F0dHJpYnV0ZSgnZGF0YS1zdGF0aWMnKTtcbiAgICBjb25zdCBkb3RzU3BhY2UgPSB3YXNTdGF0aWMgPyBudWxsIDogdGhpcy5tZWFzdXJlRG90c1NwYWNlKCk7XG5cbiAgICBjb25zdCBtYXggPSBzY3JvbGxXaWR0aCAtIHdpZHRoO1xuICAgIGNvbnN0IGlzU3RhdGljID0gbWF4IDw9IDE7XG4gICAgdGhpcy5tZXRyaWNzID0geyB3aWR0aCwgc2Nyb2xsV2lkdGgsIG1heCB9O1xuICAgIHRoaXMucG9zaXRpb24gPSBwb3NpdGlvbjtcblxuICAgIC8vIFByaW1hIGRlbGxlIHNjcml0dHVyZTogaWwgY29zdHJ1dHRvcmUgZGkgVmlld1RpbWVsaW5lIGFsdHJpbWVudGkgZm9yemVyZWJiZSBpbCBsYXlvdXRcbiAgICB0aGlzLmxpbmtFZmZlY3RzKCk7XG4gICAgdGhpcy5saW5rUHJvZ3Jlc3MoKTtcblxuICAgIGNvbnN0IGNlbnRlcmVkID0gdGhpcy5kYXRhc2V0LmFsaWduID09PSAnY2VudGVyJztcbiAgICBjb25zdCBpbnNldCA9IGJveGVzWzBdLmxlZnQ7XG4gICAgdGhpcy5zdG9wcyA9IGJveGVzLm1hcCgoYm94KSA9PiB7XG4gICAgICBjb25zdCBzdG9wID0gY2VudGVyZWQgPyBib3gubGVmdCArIGJveC53aWR0aCAvIDIgLSB3aWR0aCAvIDIgOiBib3gubGVmdCAtIGluc2V0O1xuICAgICAgcmV0dXJuIGNsYW1wKHN0b3AsIDAsIE1hdGgubWF4KG1heCwgMCkpO1xuICAgIH0pO1xuICAgIHRoaXMucGFnZXMgPSBjZW50ZXJlZCA/IFsuLi5uZXcgU2V0KHRoaXMuc3RvcHMpXSA6IHRoaXMuZ3JvdXBJbnRvUGFnZXMoYm94ZXMsIGluc2V0LCB3aWR0aCk7XG5cbiAgICB0aGlzLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1zdGF0aWMnLCBpc1N0YXRpYyk7XG4gICAgLy8gU2UgbGEgcmlnYSByaWNvbXBhcmUgdmEgbGV0dGEgZG9wbyBhdmVybGEgbW9zdHJhdGE6IHVuaWNvIHJlZmxvdywgc29sbyBkYSBzdGF0aWNhIGEgc2NvcnJldm9sZVxuICAgIHRoaXMucmVuZGVyRG90cyhpc1N0YXRpYyA/IC1ST1dfR0FQIDogKGRvdHNTcGFjZSA/PyB0aGlzLm1lYXN1cmVEb3RzU3BhY2UoKSkpO1xuICAgIGlmICh0aGlzLnRvdGFsKSB0aGlzLnRvdGFsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMucGFnZXMubGVuZ3RoKTtcbiAgICB0aGlzLnVwZGF0ZSh0cnVlKTtcblxuICAgIC8vIEJsb2NjbyBzZWxlemlvbmF0byBuZWwgdGhlbWUgZWRpdG9yIHByaW1hIGRlbGxhIHByaW1hIG1pc3VyYVxuICAgIGlmICh0aGlzLnBlbmRpbmdTbGlkZSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBjb25zdCBpbmRleCA9IHRoaXMucGVuZGluZ1NsaWRlO1xuICAgICAgdGhpcy5wZW5kaW5nU2xpZGUgPSB1bmRlZmluZWQ7XG4gICAgICB0aGlzLnNjcm9sbFRyYWNrVG8odGhpcy5zdG9wc1tpbmRleF0pO1xuICAgIH1cbiAgfVxuXG4gIC8qKiBPZ25pIHBhZ2luYSBpbml6aWEgZGFsbGEgcHJpbWEgc2xpZGUgY2hlIG5vbiBlbnRyYSBkZWwgdHV0dG8gbmVsbGEgcHJlY2VkZW50ZS4gKi9cbiAgZ3JvdXBJbnRvUGFnZXMoYm94ZXMsIGluc2V0LCB3aWR0aCkge1xuICAgIGNvbnN0IHsgc3RvcHMgfSA9IHRoaXM7XG4gICAgY29uc3QgcGFnZXMgPSBbMF07XG4gICAgbGV0IHBhZ2VFbmQgPSB3aWR0aCAtIGluc2V0O1xuICAgIGJveGVzLmZvckVhY2goKGJveCwgaW5kZXgpID0+IHtcbiAgICAgIGlmIChib3gubGVmdCArIGJveC53aWR0aCA8PSBwYWdlRW5kICsgMSB8fCBzdG9wc1tpbmRleF0gPD0gcGFnZXMuYXQoLTEpKSByZXR1cm47XG4gICAgICBwYWdlcy5wdXNoKHN0b3BzW2luZGV4XSk7XG4gICAgICBwYWdlRW5kID0gc3RvcHNbaW5kZXhdICsgd2lkdGggLSBpbnNldDtcbiAgICB9KTtcbiAgICByZXR1cm4gcGFnZXM7XG4gIH1cblxuICAvKiogTGEgcmlnYSBoYSBsYSBsYXJnaGV6emEgZGVsIGNvbnRlbnV0bzogbm9uIGRpcGVuZGUgZGFpIHBhbGxpbmkuICovXG4gIG1lYXN1cmVEb3RzU3BhY2UoKSB7XG4gICAgaWYgKCF0aGlzLmRvdHMgfHwgIXRoaXMuZG90VGVtcGxhdGUpIHJldHVybiAwO1xuICAgIGNvbnN0IHJvdyA9IHRoaXMuZG90cy5wYXJlbnRFbGVtZW50O1xuICAgIHJldHVybiByb3cuY2xpZW50V2lkdGggLSAocm93LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcm91c2VsLWFjdGlvbnNdJyk/Lm9mZnNldFdpZHRoID8/IDApIC0gUk9XX0dBUDtcbiAgfVxuXG4gIHJlbmRlckRvdHMoYXZhaWxhYmxlKSB7XG4gICAgaWYgKCF0aGlzLmRvdHMgfHwgIXRoaXMuZG90VGVtcGxhdGUpIHJldHVybjtcbiAgICAvLyBQYWxsaW5pIGNoZSBub24gc3Rhbm5vIG5lbGxhIHJpZ2Eg4oaSIGNvbnRhdG9yZTogbWFpIHN1IGR1ZSByaWdoZVxuICAgIGNvbnN0IHRvb01hbnkgPSB0aGlzLnBhZ2VzLmxlbmd0aCAqIERPVF9TSVpFID4gYXZhaWxhYmxlO1xuICAgIHRoaXMuZG90cy5oaWRkZW4gPSB0b29NYW55O1xuICAgIGlmICh0aGlzLmNvdW50KSB0aGlzLmNvdW50LmhpZGRlbiA9ICF0b29NYW55O1xuICAgIGlmICh0b29NYW55IHx8IHRoaXMuZG90cy5jaGlsZHJlbi5sZW5ndGggPT09IHRoaXMucGFnZXMubGVuZ3RoKSByZXR1cm47XG5cbiAgICB0aGlzLmRvdHMucmVwbGFjZUNoaWxkcmVuKFxuICAgICAgLi4udGhpcy5wYWdlcy5tYXAoKF8sIGluZGV4KSA9PiB7XG4gICAgICAgIGNvbnN0IGRvdCA9IHRoaXMuZG90VGVtcGxhdGUuY29udGVudC5maXJzdEVsZW1lbnRDaGlsZC5jbG9uZU5vZGUodHJ1ZSk7XG4gICAgICAgIGRvdC5kYXRhc2V0LmNhcm91c2VsRG90ID0gU3RyaW5nKGluZGV4KTtcbiAgICAgICAgZG90LnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIHRoaXMucGFnZUxhYmVsKGluZGV4LCBkb3QuZ2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJykpKTtcbiAgICAgICAgcmV0dXJuIGRvdDtcbiAgICAgIH0pLFxuICAgICk7XG4gICAgdGhpcy5kb3RzQ2hhbmdlZCA9IHRydWU7XG4gIH1cblxuICBwYWdlTGFiZWwoaW5kZXgsIHRlbXBsYXRlID0gdGhpcy5zdGF0dXM/LmRhdGFzZXQubGFiZWwgPz8gJycpIHtcbiAgICByZXR1cm4gdGVtcGxhdGUucmVwbGFjZSgnX19wYWdlX18nLCBpbmRleCArIDEpLnJlcGxhY2UoJ19fdG90YWxfXycsIHRoaXMucGFnZXMubGVuZ3RoKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBTdGF0byAqL1xuXG4gIG5lYXJlc3RQYWdlKHBvc2l0aW9uKSB7XG4gICAgbGV0IG5lYXJlc3QgPSAwO1xuICAgIHRoaXMucGFnZXMuZm9yRWFjaCgoc3RvcCwgaW5kZXgpID0+IHtcbiAgICAgIGlmIChNYXRoLmFicyhzdG9wIC0gcG9zaXRpb24pIDwgTWF0aC5hYnModGhpcy5wYWdlc1tuZWFyZXN0XSAtIHBvc2l0aW9uKSkgbmVhcmVzdCA9IGluZGV4O1xuICAgIH0pO1xuICAgIHJldHVybiBuZWFyZXN0O1xuICB9XG5cbiAgLyoqIFNvbG8gc2NyaXR0dXJlOiBsZSBsZXR0dXJlIHNvbm8gaW4gb25TY3JvbGwgZSBtZWFzdXJlLiAqL1xuICB1cGRhdGUoZm9yY2UgPSBmYWxzZSkge1xuICAgIGlmICghdGhpcy5tZXRyaWNzKSByZXR1cm47XG4gICAgY29uc3QgeyBwb3NpdGlvbiB9ID0gdGhpcztcbiAgICBjb25zdCBhdFN0YXJ0ID0gcG9zaXRpb24gPD0gMTtcbiAgICBjb25zdCBhdEVuZCA9IHBvc2l0aW9uID49IHRoaXMubWV0cmljcy5tYXggLSAxO1xuICAgIGlmIChmb3JjZSB8fCBhdFN0YXJ0ICE9PSB0aGlzLmF0U3RhcnQpIHtcbiAgICAgIHRoaXMuYXRTdGFydCA9IGF0U3RhcnQ7XG4gICAgICBmb3IgKGNvbnN0IGJ1dHRvbiBvZiB0aGlzLnByZXZpb3VzQnV0dG9ucykgYnV0dG9uLnNldEF0dHJpYnV0ZSgnYXJpYS1kaXNhYmxlZCcsIFN0cmluZyhhdFN0YXJ0KSk7XG4gICAgfVxuICAgIGlmIChmb3JjZSB8fCBhdEVuZCAhPT0gdGhpcy5hdEVuZCkge1xuICAgICAgdGhpcy5hdEVuZCA9IGF0RW5kO1xuICAgICAgZm9yIChjb25zdCBidXR0b24gb2YgdGhpcy5uZXh0QnV0dG9ucykgYnV0dG9uLnNldEF0dHJpYnV0ZSgnYXJpYS1kaXNhYmxlZCcsIFN0cmluZyhhdEVuZCkpO1xuICAgIH1cblxuICAgIGNvbnN0IHBhZ2UgPSB0aGlzLm5lYXJlc3RQYWdlKHBvc2l0aW9uKTtcbiAgICBpZiAocGFnZSA9PT0gdGhpcy5wYWdlICYmICFmb3JjZSAmJiAhdGhpcy5kb3RzQ2hhbmdlZCkgcmV0dXJuO1xuICAgIHRoaXMucGFnZSA9IHBhZ2U7XG4gICAgdGhpcy5kb3RzQ2hhbmdlZCA9IGZhbHNlO1xuICAgIGlmICh0aGlzLmN1cnJlbnQpIHRoaXMuY3VycmVudC50ZXh0Q29udGVudCA9IFN0cmluZyhwYWdlICsgMSk7XG5cbiAgICBpZiAoIXRoaXMuZG90cykgcmV0dXJuO1xuICAgIGNvbnN0IHNjYWxpbmcgPSB0aGlzLmRvdHMuaGFzQXR0cmlidXRlKCdkYXRhLXNjYWxpbmcnKTtcbiAgICBBcnJheS5mcm9tKHRoaXMuZG90cy5jaGlsZHJlbikuZm9yRWFjaCgoZG90LCBpbmRleCkgPT4ge1xuICAgICAgY29uc3QgZGlzdGFuY2UgPSBNYXRoLmFicyhpbmRleCAtIHBhZ2UpO1xuICAgICAgZG90LnNldEF0dHJpYnV0ZSgnYXJpYS1jdXJyZW50JywgU3RyaW5nKGRpc3RhbmNlID09PSAwKSk7XG4gICAgICBkb3Quc3R5bGUuc2V0UHJvcGVydHkoJy0tZG90LXNjYWxlJywgc2NhbGluZyA/IE1hdGgubWF4KDEuMzUgLSBkaXN0YW5jZSAqIDAuMywgMC40NSkgOiBkaXN0YW5jZSA9PT0gMCA/IDEuMzUgOiAxKTtcbiAgICB9KTtcbiAgfVxuXG4gIG9uU2Nyb2xsID0gKCkgPT4ge1xuICAgIC8vIExldHRhIHF1aTogbmVsIHJBRiBhbHRyaSBzY3JpcHQgKE1vdGlvbiwgTGVuaXMpIHBvdHJlYmJlcm8gYXZlciBnacOgIHNjcml0dG8gc3RpbGkgZSBmb3J6ZXJlYmJlIGlsIGxheW91dFxuICAgIHRoaXMucG9zaXRpb24gPSB0aGlzLnRyYWNrLnNjcm9sbExlZnQ7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5mcmFtZSk7XG4gICAgdGhpcy5mcmFtZSA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB0aGlzLnVwZGF0ZSgpKTtcbiAgICBjbGVhclRpbWVvdXQodGhpcy5zZXR0bGVUaW1lcik7XG4gICAgdGhpcy5zZXR0bGVUaW1lciA9IHNldFRpbWVvdXQodGhpcy5vblNldHRsZWQsIFNFVFRMRV9ERUxBWSk7XG4gIH07XG5cbiAgLyoqIExvIHNuYXAgdG9ybmEgc29sbyBvcmEsIHBlciBub24gZmFyIHNjYXR0YXJlIGxhIHRyYWNjaWEgZHVyYW50ZSBsJ2F0dGVycmFnZ2lvLiAqL1xuICBvblNldHRsZWQgPSAoKSA9PiB7XG4gICAgaWYgKHRoaXMuZHJhZ2dpbmcpIHJldHVybjsgLy8gTW91c2UgZmVybW8sIGdlc3RvIG5vbiBmaW5pdG9cbiAgICB0aGlzLnBlbmRpbmdQYWdlID0gbnVsbDtcbiAgICB0aGlzLnRyYWNrLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1kcmFnZ2luZycpO1xuICAgIHRoaXMuc2NoZWR1bGVBdXRvcGxheSgpO1xuICB9O1xuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBOYXZpZ2F6aW9uZSAqL1xuXG4gIGdvVG9QYWdlKGluZGV4LCB7IGFubm91bmNlID0gZmFsc2UgfSA9IHt9KSB7XG4gICAgY29uc3QgcGFnZSA9IGNsYW1wKGluZGV4LCAwLCB0aGlzLnBhZ2VzLmxlbmd0aCAtIDEpO1xuICAgIHRoaXMucGVuZGluZ1BhZ2UgPSBwYWdlOyAvLyBQacO5IGNsaWMgcmF2dmljaW5hdGkgc2kgc29tbWFub1xuICAgIHRoaXMuc2Nyb2xsVHJhY2tUbyh0aGlzLnBhZ2VzW3BhZ2VdKTtcbiAgICBpZiAoYW5ub3VuY2UgJiYgdGhpcy5zdGF0dXMpIHRoaXMuc3RhdHVzLnRleHRDb250ZW50ID0gdGhpcy5wYWdlTGFiZWwocGFnZSk7XG4gIH1cblxuICBzY3JvbGxUcmFja1RvKGxlZnQpIHtcbiAgICB0aGlzLnRyYWNrLnNjcm9sbFRvKHsgbGVmdCwgYmVoYXZpb3I6IHByZWZlcnNSZWR1Y2VkTW90aW9uKCkgPyAnaW5zdGFudCcgOiAnc21vb3RoJyB9KTtcbiAgICBjbGVhclRpbWVvdXQodGhpcy5zZXR0bGVUaW1lcik7XG4gICAgdGhpcy5zZXR0bGVUaW1lciA9IHNldFRpbWVvdXQodGhpcy5vblNldHRsZWQsIFNFVFRMRV9ERUxBWSAqIDQpOyAvLyBOZXNzdW4gZXZlbnRvIHNjcm9sbCBzZSDDqCBnacOgIGzDrFxuICB9XG5cbiAgb25DbGljayA9IChldmVudCkgPT4ge1xuICAgIGlmICh0aGlzLnN1cHByZXNzQ2xpY2spIHtcbiAgICAgIHRoaXMuc3VwcHJlc3NDbGljayA9IGZhbHNlO1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGV2ZW50LnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHsgdGFyZ2V0IH0gPSBldmVudDtcbiAgICBjb25zdCBiYXNlID0gdGhpcy5wZW5kaW5nUGFnZSA/PyB0aGlzLnBhZ2U7XG4gICAgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1jYXJvdXNlbC1wcmV2aW91c10nKSkge1xuICAgICAgdGhpcy5zdG9wQXV0b3BsYXkoKTtcbiAgICAgIHRoaXMuZ29Ub1BhZ2UoYmFzZSAtIDEsIHsgYW5ub3VuY2U6IHRydWUgfSk7XG4gICAgfSBlbHNlIGlmICh0YXJnZXQuY2xvc2VzdCgnW2RhdGEtY2Fyb3VzZWwtbmV4dF0nKSkge1xuICAgICAgdGhpcy5zdG9wQXV0b3BsYXkoKTtcbiAgICAgIHRoaXMuZ29Ub1BhZ2UoYmFzZSArIDEsIHsgYW5ub3VuY2U6IHRydWUgfSk7XG4gICAgfSBlbHNlIGlmICh0YXJnZXQuY2xvc2VzdCgnW2RhdGEtY2Fyb3VzZWwtZG90XScpKSB7XG4gICAgICB0aGlzLnN0b3BBdXRvcGxheSgpO1xuICAgICAgdGhpcy5nb1RvUGFnZShOdW1iZXIodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWNhcm91c2VsLWRvdF0nKS5kYXRhc2V0LmNhcm91c2VsRG90KSwgeyBhbm5vdW5jZTogdHJ1ZSB9KTtcbiAgICB9IGVsc2UgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1jYXJvdXNlbC10b2dnbGVdJykpIHtcbiAgICAgIHRoaXMuc2V0QXV0b3BsYXlQYXVzZWQoIXRoaXMuYXV0b3BsYXlQYXVzZWQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm9wZW5RdWlja1ZpZXcoZXZlbnQpO1xuICAgIH1cbiAgfTtcblxuICBvbkJsb2NrU2VsZWN0ID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgaW5kZXggPSB0aGlzLnNsaWRlcy5maW5kSW5kZXgoKGl0ZW0pID0+IGl0ZW0gPT09IGV2ZW50LnRhcmdldCB8fCBpdGVtLmNvbnRhaW5zKGV2ZW50LnRhcmdldCkpO1xuICAgIGlmIChpbmRleCA9PT0gLTEpIHJldHVybjtcbiAgICBpZiAoIXRoaXMubWV0cmljcykgdGhpcy5wZW5kaW5nU2xpZGUgPSBpbmRleDtcbiAgICBlbHNlIHRoaXMuc2Nyb2xsVHJhY2tUbyh0aGlzLnN0b3BzW2luZGV4XSk7XG4gIH07XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIFRyYXNjaW5hbWVudG8gY29sIG1vdXNlICovXG5cbiAgb25Qb2ludGVyRG93biA9IChldmVudCkgPT4ge1xuICAgIGlmIChldmVudC5wb2ludGVyVHlwZSAhPT0gJ21vdXNlJyB8fCBldmVudC5idXR0b24gIT09IDAgfHwgdGhpcy5oYXNBdHRyaWJ1dGUoJ2RhdGEtc3RhdGljJykpIHJldHVybjtcbiAgICBjb25zdCBkcmFnID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICAgIGNvbnN0IG9wdGlvbnMgPSB7IHNpZ25hbDogZHJhZy5zaWduYWwgfTtcbiAgICBjb25zdCBzdGFydFggPSBldmVudC5jbGllbnRYO1xuICAgIGNvbnN0IHN0YXJ0TGVmdCA9IHRoaXMudHJhY2suc2Nyb2xsTGVmdDtcbiAgICBsZXQgbW92ZWQgPSBmYWxzZTtcbiAgICBsZXQgbGFzdFggPSBzdGFydFg7XG4gICAgbGV0IGxhc3RUaW1lID0gZXZlbnQudGltZVN0YW1wO1xuICAgIGxldCB2ZWxvY2l0eSA9IDA7IC8vIHB4L21zXG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAgICdwb2ludGVybW92ZScsXG4gICAgICAobW92ZSkgPT4ge1xuICAgICAgICBjb25zdCBkaXN0YW5jZSA9IG1vdmUuY2xpZW50WCAtIHN0YXJ0WDtcbiAgICAgICAgaWYgKCFtb3ZlZCkge1xuICAgICAgICAgIGlmIChNYXRoLmFicyhkaXN0YW5jZSkgPCBEUkFHX1RIUkVTSE9MRCkgcmV0dXJuO1xuICAgICAgICAgIG1vdmVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmRyYWdnaW5nID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnN0b3BBdXRvcGxheSgpO1xuICAgICAgICAgIHRoaXMudHJhY2suc2V0QXR0cmlidXRlKCdkYXRhLWRyYWdnaW5nJywgJycpO1xuICAgICAgICAgIHRoaXMudHJhY2suc2V0UG9pbnRlckNhcHR1cmUoZXZlbnQucG9pbnRlcklkKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBlbGFwc2VkID0gbW92ZS50aW1lU3RhbXAgLSBsYXN0VGltZTtcbiAgICAgICAgaWYgKGVsYXBzZWQgPiAwKSB2ZWxvY2l0eSA9IChtb3ZlLmNsaWVudFggLSBsYXN0WCkgLyBlbGFwc2VkO1xuICAgICAgICBsYXN0WCA9IG1vdmUuY2xpZW50WDtcbiAgICAgICAgbGFzdFRpbWUgPSBtb3ZlLnRpbWVTdGFtcDtcbiAgICAgICAgdGhpcy50cmFjay5zY3JvbGxMZWZ0ID0gc3RhcnRMZWZ0IC0gZGlzdGFuY2U7XG4gICAgICB9LFxuICAgICAgb3B0aW9ucyxcbiAgICApO1xuXG4gICAgY29uc3QgZmluaXNoID0gKCkgPT4ge1xuICAgICAgZHJhZy5hYm9ydCgpO1xuICAgICAgaWYgKCFtb3ZlZCkgcmV0dXJuO1xuICAgICAgdGhpcy5kcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgLy8gSWwgY2xpYyBkZWwgcmlsYXNjaW8gbm9uIGRldmUgYXByaXJlIGlsIGxpbmsgZGVsbGEgY2FyZFxuICAgICAgdGhpcy5zdXBwcmVzc0NsaWNrID0gdHJ1ZTtcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4gKHRoaXMuc3VwcHJlc3NDbGljayA9IGZhbHNlKSwgNTApO1xuICAgICAgdGhpcy5sYW5kKHZlbG9jaXR5KTtcbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBmaW5pc2gsIG9wdGlvbnMpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZmluaXNoLCBvcHRpb25zKTtcbiAgfTtcblxuICBsYW5kKHZlbG9jaXR5KSB7XG4gICAgY29uc3QgcHJvamVjdGVkID0gdGhpcy50cmFjay5zY3JvbGxMZWZ0IC0gdmVsb2NpdHkgKiBEUkFHX1BST0pFQ1RJT047XG4gICAgaWYgKHRoaXMuZGF0YXNldC5zY3JvbGwgPT09ICdmcmVlJykge1xuICAgICAgdGhpcy5zY3JvbGxUcmFja1RvKHByb2plY3RlZCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IG5lYXJlc3QgPSB0aGlzLnN0b3BzLnJlZHVjZSgoYmVzdCwgc3RvcCkgPT4gKE1hdGguYWJzKHN0b3AgLSBwcm9qZWN0ZWQpIDwgTWF0aC5hYnMoYmVzdCAtIHByb2plY3RlZCkgPyBzdG9wIDogYmVzdCkpO1xuICAgIHRoaXMuc2Nyb2xsVHJhY2tUbyhuZWFyZXN0KTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBTY29ycmltZW50byBhdXRvbWF0aWNvICovXG5cbiAgc2V0dXBBdXRvcGxheShzaWduYWwpIHtcbiAgICBjb25zdCBzZWNvbmRzID0gTnVtYmVyKHRoaXMuZGF0YXNldC5hdXRvcGxheSk7XG4gICAgaWYgKCFzZWNvbmRzIHx8IHByZWZlcnNSZWR1Y2VkTW90aW9uKCkgfHwgd2luZG93LlNob3BpZnk/LmRlc2lnbk1vZGUpIHJldHVybjtcblxuICAgIHRoaXMuYXV0b3BsYXlEZWxheSA9IHNlY29uZHMgKiAxMDAwO1xuICAgIHRoaXMuYXV0b3BsYXlIb2xkcyA9IG5ldyBTZXQoKTtcbiAgICBpZiAodGhpcy50b2dnbGUpIHRoaXMudG9nZ2xlLmhpZGRlbiA9IGZhbHNlO1xuXG4gICAgY29uc3QgaG9sZCA9IChyZWFzb24sIGFjdGl2ZSkgPT4ge1xuICAgICAgaWYgKGFjdGl2ZSkgdGhpcy5hdXRvcGxheUhvbGRzLmFkZChyZWFzb24pO1xuICAgICAgZWxzZSB0aGlzLmF1dG9wbGF5SG9sZHMuZGVsZXRlKHJlYXNvbik7XG4gICAgICB0aGlzLnNjaGVkdWxlQXV0b3BsYXkoKTtcbiAgICB9O1xuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKGV2ZW50KSA9PiBldmVudC5wb2ludGVyVHlwZSA9PT0gJ21vdXNlJyAmJiBob2xkKCdob3ZlcicsIHRydWUpLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IGhvbGQoJ2hvdmVyJywgZmFsc2UpLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzaW4nLCAoKSA9PiBob2xkKCdmb2N1cycsIHRydWUpLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3Vzb3V0JywgKCkgPT4gaG9sZCgnZm9jdXMnLCBmYWxzZSksIHsgc2lnbmFsIH0pO1xuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Zpc2liaWxpdHljaGFuZ2UnLCAoKSA9PiBob2xkKCdoaWRkZW4nLCBkb2N1bWVudC5oaWRkZW4pLCB7IHNpZ25hbCB9KTtcblxuICAgIHRoaXMudmlzaWJpbGl0eU9ic2VydmVyID0gbmV3IEludGVyc2VjdGlvbk9ic2VydmVyKChbZW50cnldKSA9PiBob2xkKCdvZmZzY3JlZW4nLCAhZW50cnkuaXNJbnRlcnNlY3RpbmcpLCB7IHRocmVzaG9sZDogMC4zIH0pO1xuICAgIHRoaXMudmlzaWJpbGl0eU9ic2VydmVyLm9ic2VydmUodGhpcyk7XG4gIH1cblxuICBzY2hlZHVsZUF1dG9wbGF5KCkge1xuICAgIGNsZWFyVGltZW91dCh0aGlzLmF1dG9wbGF5VGltZXIpO1xuICAgIGlmICghdGhpcy5hdXRvcGxheURlbGF5IHx8IHRoaXMuYXV0b3BsYXlQYXVzZWQgfHwgdGhpcy5hdXRvcGxheUhvbGRzLnNpemUgPiAwIHx8IHRoaXMuaGFzQXR0cmlidXRlKCdkYXRhLXN0YXRpYycpKSByZXR1cm47XG4gICAgdGhpcy5hdXRvcGxheVRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmdvVG9QYWdlKHRoaXMucGFnZSA+PSB0aGlzLnBhZ2VzLmxlbmd0aCAtIDEgPyAwIDogdGhpcy5wYWdlICsgMSk7XG4gICAgfSwgdGhpcy5hdXRvcGxheURlbGF5KTtcbiAgfVxuXG4gIHNldEF1dG9wbGF5UGF1c2VkKHBhdXNlZCkge1xuICAgIHRoaXMuYXV0b3BsYXlQYXVzZWQgPSBwYXVzZWQ7XG4gICAgdGhpcy50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtcGF1c2VkJywgcGF1c2VkKTtcbiAgICBpZiAodGhpcy50b2dnbGUpIHRoaXMudG9nZ2xlLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIHBhdXNlZCA/IHRoaXMudG9nZ2xlLmRhdGFzZXQubGFiZWxQbGF5IDogdGhpcy50b2dnbGUuZGF0YXNldC5sYWJlbFBhdXNlKTtcbiAgICB0aGlzLnNjaGVkdWxlQXV0b3BsYXkoKTtcbiAgfVxuXG4gIHN0b3BBdXRvcGxheSgpIHtcbiAgICBpZiAodGhpcy5hdXRvcGxheURlbGF5ICYmICF0aGlzLmF1dG9wbGF5UGF1c2VkKSB0aGlzLnNldEF1dG9wbGF5UGF1c2VkKHRydWUpO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEVmZmV0dGkgZSBiYXJyYSAqL1xuXG4gIGFzeW5jIHNldHVwRWZmZWN0cyhzaWduYWwpIHtcbiAgICBjb25zdCBlZmZlY3QgPSBwcmVmZXJzUmVkdWNlZE1vdGlvbigpID8gbnVsbCA6IHRoaXMuZGF0YXNldC5lZmZlY3Q7XG4gICAgaWYgKCFlZmZlY3QgJiYgIXRoaXMucHJvZ3Jlc3NCYXIpIHJldHVybjtcblxuICAgIGNvbnN0IGVmZmVjdHMgPSBhd2FpdCBpbXBvcnQoJy4vY2Fyb3VzZWwtZWZmZWN0cy5qcycpO1xuICAgIGlmIChzaWduYWwuYWJvcnRlZCkgcmV0dXJuO1xuICAgIHRoaXMuZWZmZWN0cyA9IGVmZmVjdHM7XG4gICAgdGhpcy5lZmZlY3ROYW1lID0gZWZmZWN0O1xuICAgIC8vIElsIGNvbGxlZ2FtZW50byBhdnZpZW5lIGluIG1lYXN1cmUoKTogc2kgY2hpZWRlIHVuYSBudW92YSBub3RpZmljYS4gdW5vYnNlcnZlIHByaW1hLCBwZXJjaMOpIENocm9taXVtXG4gICAgLy8gaWdub3JhIG9ic2VydmUoKSBzdSB1biBlbGVtZW50byBnacOgIG9zc2VydmF0byBjb24gbG8gc3Rlc3NvIGJveC5cbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyLnVub2JzZXJ2ZSh0aGlzLnRyYWNrKTtcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyLm9ic2VydmUodGhpcy50cmFjayk7XG4gIH1cblxuICAvKiogVW5hIHZvbHRhIHNvbGE6IGxlIHRpbWVsaW5lIHNlZ3Vvbm8gZGEgc29sZSBpIHJlc2l6ZS4gU29sbyBkYSBtZWFzdXJlKCkuICovXG4gIGxpbmtFZmZlY3RzKCkge1xuICAgIGlmICghdGhpcy5lZmZlY3RzIHx8ICF0aGlzLmVmZmVjdE5hbWUgfHwgdGhpcy5zdG9wRWZmZWN0KSByZXR1cm47XG4gICAgdGhpcy5zdG9wRWZmZWN0ID0gdGhpcy5lZmZlY3RzLmxpbmtFZmZlY3QodGhpcy5lZmZlY3ROYW1lLCB0aGlzLnRyYWNrLCB0aGlzLnNsaWRlcyk7XG4gIH1cblxuICAvKiogTGEgYmFycmEgcGFydGUgZGFsbGEgcXVvdGEgZ2nDoCB2aXNpYmlsZTogc2kgcmljb2xsZWdhIHNvbG8gcXVhbmRvIGNhbWJpYS4gU29sbyBkYSBtZWFzdXJlKCkuICovXG4gIGxpbmtQcm9ncmVzcygpIHtcbiAgICBpZiAoIXRoaXMuZWZmZWN0cyB8fCAhdGhpcy5wcm9ncmVzc0JhciB8fCAhdGhpcy5tZXRyaWNzKSByZXR1cm47XG4gICAgY29uc3QgeyB3aWR0aCwgc2Nyb2xsV2lkdGggfSA9IHRoaXMubWV0cmljcztcbiAgICBjb25zdCBzdGFydCA9IE1hdGgucm91bmQoKHdpZHRoIC8gc2Nyb2xsV2lkdGgpICogMTAwKSAvIDEwMDtcbiAgICBpZiAoc3RhcnQgPT09IHRoaXMucHJvZ3Jlc3NTdGFydCkgcmV0dXJuO1xuICAgIHRoaXMucHJvZ3Jlc3NTdGFydCA9IHN0YXJ0O1xuICAgIHRoaXMuc3RvcFByb2dyZXNzPy4oKTtcbiAgICB0aGlzLnN0b3BQcm9ncmVzcyA9IHRoaXMuZWZmZWN0cy5saW5rUHJvZ3Jlc3ModGhpcy5wcm9ncmVzc0JhciwgdGhpcy50cmFjaywgc3RhcnQpO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEFudGVwcmltYSByYXBpZGEgKi9cblxuICAvKiogcXVpY2stdmlldy5qcyBzaSBjYXJpY2EgYSBwYXJ0ZTogcHXDsiBub24gZXNzZXJlIGFuY29yYSBkZWZpbml0by4gKi9cbiAgZ2V0IHF1aWNrVmlldygpIHtcbiAgICBjb25zdCBlbGVtZW50ID0gdGhpcy5kYXRhc2V0LnF1aWNrVmlldyAmJiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCh0aGlzLmRhdGFzZXQucXVpY2tWaWV3KTtcbiAgICByZXR1cm4gZWxlbWVudCAmJiB0eXBlb2YgZWxlbWVudC5zaG93ID09PSAnZnVuY3Rpb24nID8gZWxlbWVudCA6IG51bGw7XG4gIH1cblxuICBvcGVuUXVpY2tWaWV3KGV2ZW50KSB7XG4gICAgY29uc3QgdHJpZ2dlciA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdbZGF0YS1xdWljay12aWV3LXVybF0nKTtcbiAgICBpZiAoIXRyaWdnZXIgfHwgIXRoaXMucXVpY2tWaWV3KSByZXR1cm47XG4gICAgdGhpcy5xdWlja1ZpZXcuc2hvdyh7XG4gICAgICB1cmw6IHRyaWdnZXIuZGF0YXNldC5xdWlja1ZpZXdVcmwsXG4gICAgICBvcmlnaW46IHRyaWdnZXIuY2xvc2VzdCgncHJvZHVjdC1jYXJkJyk/LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcmQtbWVkaWFdJyksXG4gICAgICBsYWJlbDogdHJpZ2dlci5nZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnKSxcbiAgICB9KTtcbiAgfVxuXG4gIG9uSW50ZW50ID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgdHJpZ2dlciA9IGV2ZW50LnRhcmdldC5jbG9zZXN0Py4oJ1tkYXRhLXF1aWNrLXZpZXctdXJsXScpO1xuICAgIGlmICh0cmlnZ2VyKSB0aGlzLnF1aWNrVmlldz8ucHJlZmV0Y2godHJpZ2dlci5kYXRhc2V0LnF1aWNrVmlld1VybCk7XG4gIH07XG59XG5cbmlmICghY3VzdG9tRWxlbWVudHMuZ2V0KCdjYXJvdXNlbC1zbGlkZXInKSkge1xuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ2Nhcm91c2VsLXNsaWRlcicsIENhcm91c2VsU2xpZGVyKTtcbn1cbiJdLCJmaWxlIjoiY2Fyb3VzZWwuQS1jaXRXc28uanMifQ==