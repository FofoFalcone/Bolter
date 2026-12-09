import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as prefersReducedMotion } from "./reduced-motion.C2u-BlND.js";
import { t as watchCenteredItem } from "./product.CgXQDd5J.js";
// frontend/scripts/product-lightbox.js
/**
* Lightbox delle immagini del prodotto (snippets/product-lightbox.liquid), creato da <product-media>.
* <dialog> nativo con data-scroll-lock, scorrimento nativo tra le immagini, zoom con `scale`/`translate`. Il pinch usa
* touchmove, l'unico evento che ferma il browser sopra un'area che scorre (se lo scorrimento è già partito si lascia
* finire). API: new ProductLightbox(host), open(index), close(), destroy().
*/
var FLIGHT = {
	duration: .45,
	ease: [
		.22,
		1,
		.36,
		1
	]
};
var FADE = {
	duration: .25,
	ease: "easeOut"
};
var ZOOM_TRANSITION = "translate 250ms var(--ease-theme), scale 250ms var(--ease-theme)";
var TOGGLE_SCALE = 2.5;
var MIN_MAX_SCALE = 2;
var MAX_MAX_SCALE = 4;
var SCALE_STEP = 1.5;
var WHEEL_ZOOM_SPEED = .01;
var PAN_STEP = 80;
var DRAG_THRESHOLD = 5;
var MIN_PINCH_SCALE = 1.05;
var clamp = (value, min, max) => Math.min(max, Math.max(min, value));
var centerOf = (rect) => ({
	x: rect.left + rect.width / 2,
	y: rect.top + rect.height / 2
});
var distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
var midpoint = (a, b) => ({
	x: (a.clientX + b.clientX) / 2,
	y: (a.clientY + b.clientY) / 2
});
var isOnScreen = (rect) => rect.width > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
/** translate + scale che portano il rettangolo `base` su `rect`. */
function flip(base, rect) {
	const from = centerOf(base);
	const to = centerOf(rect);
	return {
		translate: `${to.x - from.x}px ${to.y - from.y}px`,
		scale: rect.width / base.width
	};
}
var ProductLightbox = class {
	/** @param {HTMLElement} host <product-media>, con il template del dialog e i pulsanti [data-media-open] */
	constructor(host) {
		this.host = host;
		host.append(host.querySelector("template[data-product-lightbox]").content.cloneNode(true));
		this.dialog = host.querySelector("dialog");
		this.backdrop = this.dialog.querySelector("[data-lightbox-backdrop]");
		this.track = this.dialog.querySelector("[data-lightbox-track]");
		this.controls = Array.from(this.dialog.querySelectorAll("[data-lightbox-controls]"));
		this.zoomButton = this.dialog.querySelector("[data-lightbox-zoom]");
		this.previousButton = this.dialog.querySelector("[data-lightbox-previous]");
		this.nextButton = this.dialog.querySelector("[data-lightbox-next]");
		this.indexLabel = this.dialog.querySelector("[data-lightbox-index]");
		this.slides = Array.from(this.track.children);
		this.images = this.slides.map((slide) => slide.querySelector("img"));
		this.index = 0;
		this.zoom = {
			scale: 1,
			x: 0,
			y: 0
		};
		this.width = window.innerWidth;
		this.abort = new AbortController();
		const { signal } = this.abort;
		this.dialog.addEventListener("click", this.onClick, { signal });
		this.dialog.addEventListener("keydown", this.onKeydown, { signal });
		this.dialog.addEventListener("cancel", this.onCancel, { signal });
		this.dialog.addEventListener("close", this.onClosed, { signal });
		this.track.addEventListener("pointerdown", this.onPointerDown, { signal });
		this.track.addEventListener("pointermove", this.onPointerMove, { signal });
		this.track.addEventListener("pointerup", this.onPointerEnd, { signal });
		this.track.addEventListener("pointercancel", this.onPointerEnd, { signal });
		this.track.addEventListener("touchstart", this.onTouchStart, {
			signal,
			passive: true
		});
		this.track.addEventListener("touchmove", this.onTouchMove, {
			signal,
			passive: false
		});
		this.track.addEventListener("touchend", this.onTouchEnd, {
			signal,
			passive: true
		});
		this.track.addEventListener("touchcancel", this.onTouchEnd, {
			signal,
			passive: true
		});
		this.track.addEventListener("wheel", this.onWheel, {
			signal,
			passive: false
		});
		window.addEventListener("resize", this.onResize, { signal });
		this.slideObserver = watchCenteredItem(this.track, (index) => this.setIndex(index));
	}
	destroy() {
		this.abort.abort();
		this.slideObserver.disconnect();
		if (this.dialog.open) this.dialog.close();
		this.showOrigin();
		this.dialog.remove();
	}
	get image() {
		return this.images[this.index];
	}
	originOf(index) {
		return this.triggerOf(index)?.parentElement.querySelector("img") ?? null;
	}
	triggerOf(index) {
		return this.host.querySelector(`[data-media-open="${index}"]`);
	}
	open(index) {
		if (this.dialog.open) return;
		const origin = this.originOf(index);
		const from = origin?.getBoundingClientRect();
		this.dialog.showModal();
		this.track.scrollTo({
			left: this.slides[index].offsetLeft,
			behavior: "instant"
		});
		this.setIndex(index);
		this.prepareImage(origin);
		if (prefersReducedMotion()) return;
		animateMini(this.backdrop, { opacity: [0, 1] }, FADE);
		this.controls.forEach((element) => animateMini(element, { opacity: [0, 1] }, {
			...FADE,
			delay: .15
		}));
		const image = this.image;
		if (!from || !isOnScreen(from)) {
			animateMini(image, {
				opacity: [0, 1],
				scale: [.96, 1]
			}, FADE);
			return;
		}
		this.hideOrigin(origin);
		const start = flip(image.getBoundingClientRect(), from);
		animateMini(image, {
			translate: [start.translate, "0px 0px"],
			scale: [start.scale, 1],
			borderRadius: [`${this.radiusOf(origin) / start.scale}px`, "0px"]
		}, FLIGHT);
	}
	/** La promise si risolve a dialog chiuso. */
	close() {
		if (!this.dialog.open) return Promise.resolve();
		this.closing ??= this.animateClose().catch(() => {}).then(() => this.dialog.close());
		return this.closing;
	}
	async animateClose() {
		const origin = this.originOf(this.index);
		this.alignCarousel(origin);
		if (prefersReducedMotion()) return;
		this.showOrigin();
		const image = this.image;
		const current = image.getBoundingClientRect();
		image.getAnimations().forEach((animation) => animation.cancel());
		this.zoom = {
			scale: 1,
			x: 0,
			y: 0
		};
		this.applyZoom();
		const base = image.getBoundingClientRect();
		const animations = [animateMini(this.backdrop, { opacity: 0 }, FADE), ...this.controls.map((element) => animateMini(element, { opacity: 0 }, {
			...FADE,
			duration: .12
		}))];
		const to = origin?.getBoundingClientRect();
		const start = flip(base, current);
		if (to && isOnScreen(to)) {
			this.hideOrigin(origin);
			const end = flip(base, to);
			animations.push(animateMini(image, {
				translate: [start.translate, end.translate],
				scale: [start.scale, end.scale],
				borderRadius: ["0px", `${this.radiusOf(origin) / end.scale}px`]
			}, FLIGHT));
		} else animations.push(animateMini(image, {
			opacity: 0,
			translate: [start.translate, start.translate],
			scale: [start.scale, start.scale * .96]
		}, FADE));
		await Promise.all(animations);
	}
	/** Anche per la chiusura del browser senza animazione. */
	onClosed = () => {
		this.closing = null;
		this.zoom = {
			scale: 1,
			x: 0,
			y: 0
		};
		this.dialog.removeAttribute("data-zoomed");
		this.zoomButton.setAttribute("aria-pressed", "false");
		for (const element of [
			this.backdrop,
			...this.controls,
			...this.images
		]) {
			element.getAnimations().forEach((animation) => animation.cancel());
			element.style.opacity = "";
		}
		for (const image of this.images) for (const property of [
			"translate",
			"scale",
			"transition",
			"borderRadius",
			"backgroundImage",
			"backgroundSize"
		]) image.style[property] = "";
		this.showOrigin();
		this.triggerOf(this.index)?.focus({ preventScroll: true });
	};
	/** Finché non arriva l'immagine grande, sotto si vede quella della galleria, già scaricata. */
	prepareImage(origin) {
		const image = this.image;
		image.loading = "eager";
		if (!origin || image.complete) return;
		image.style.backgroundImage = `url("${origin.currentSrc || origin.src}")`;
		image.style.backgroundSize = "100% 100%";
		image.addEventListener("load", () => {
			image.style.backgroundImage = "";
			image.style.backgroundSize = "";
		}, {
			once: true,
			signal: this.abort.signal
		});
	}
	hideOrigin(origin) {
		this.showOrigin();
		origin.style.visibility = "hidden";
		this.hiddenOrigin = origin;
	}
	showOrigin() {
		if (this.hiddenOrigin) this.hiddenOrigin.style.visibility = "";
		this.hiddenOrigin = null;
	}
	radiusOf(origin) {
		return parseFloat(getComputedStyle(origin.parentElement).borderTopLeftRadius) || 0;
	}
	/** Il carosello mobile torna sull'immagine vista per ultima (la griglia non scorre). */
	alignCarousel(origin) {
		const item = origin?.closest("li");
		const list = item?.parentElement;
		if (!list) return;
		const offset = centerOf(item.getBoundingClientRect()).x - centerOf(list.getBoundingClientRect()).x;
		list.scrollTo({
			left: list.scrollLeft + offset,
			behavior: "instant"
		});
	}
	setIndex(index) {
		if (index !== this.index) this.resetZoom(this.image);
		this.index = index;
		if (this.indexLabel) this.indexLabel.textContent = String(index + 1);
		this.previousButton?.setAttribute("aria-disabled", String(index === 0));
		this.nextButton?.setAttribute("aria-disabled", String(index === this.slides.length - 1));
		for (const neighbour of [this.images[index - 1], this.images[index + 1]]) if (neighbour) neighbour.loading = "eager";
	}
	/** aria-disabled e non disabled: il pulsante arrivato al limite non perde il focus. */
	go(direction) {
		const index = this.index + direction;
		if (index < 0 || index >= this.slides.length) return;
		this.resetZoom();
		this.track.scrollTo({
			left: this.slides[index].offsetLeft,
			behavior: prefersReducedMotion() ? "instant" : "smooth"
		});
		this.setIndex(index);
	}
	maxScale(image = this.image) {
		return clamp(Number(image.getAttribute("width")) / image.offsetWidth, MIN_MAX_SCALE, MAX_MAX_SCALE);
	}
	stageCenter() {
		return centerOf(this.image.parentElement.getBoundingClientRect());
	}
	/** Lo spostamento si ferma al bordo dello schermo. */
	bounded(scale, x, y) {
		const image = this.image;
		const slide = image.parentElement;
		const limitX = Math.max(0, (image.offsetWidth * scale - slide.clientWidth) / 2);
		const limitY = Math.max(0, (image.offsetHeight * scale - slide.clientHeight) / 2);
		return {
			scale,
			x: clamp(x, -limitX, limitX),
			y: clamp(y, -limitY, limitY)
		};
	}
	/** Tiene fermo sullo schermo `point`. */
	zoomTo(scale, point = this.stageCenter(), animated = false) {
		const next = clamp(scale, 1, this.maxScale());
		const center = this.stageCenter();
		const ratio = next / this.zoom.scale;
		this.zoom = this.bounded(next, point.x - center.x - (point.x - center.x - this.zoom.x) * ratio, point.y - center.y - (point.y - center.y - this.zoom.y) * ratio);
		if (next > 1) this.sharpen();
		this.applyZoom(animated);
	}
	panBy(dx, dy) {
		this.zoom = this.bounded(this.zoom.scale, this.zoom.x + dx, this.zoom.y + dy);
		this.applyZoom();
	}
	resetZoom(image = this.image, animated = false) {
		if (this.zoom.scale === 1) return;
		this.zoom = {
			scale: 1,
			x: 0,
			y: 0
		};
		this.applyZoom(animated, image);
	}
	toggleZoom(point) {
		if (this.zoom.scale > 1) this.resetZoom(this.image, true);
		else this.zoomTo(Math.min(TOGGLE_SCALE, this.maxScale()), point, true);
	}
	applyZoom(animated = false, image = this.image) {
		const { scale, x, y } = this.zoom;
		image.style.transition = animated && !prefersReducedMotion() ? ZOOM_TRANSITION : "none";
		image.style.translate = `${x}px ${y}px`;
		image.style.scale = String(scale);
		this.dialog.toggleAttribute("data-zoomed", scale > 1);
		this.zoomButton.setAttribute("aria-pressed", String(scale > 1));
	}
	/** Dallo stesso srcset il browser sceglie la versione per l'ingrandimento massimo. */
	sharpen() {
		const image = this.image;
		if (image.dataset.sharp !== void 0) return;
		image.dataset.sharp = "";
		image.sizes = `${Math.ceil(image.offsetWidth * this.maxScale())}px`;
	}
	onCancel = (event) => {
		event.preventDefault();
		this.close();
	};
	onClick = (event) => {
		const button = event.target.closest("button");
		if (button) {
			if (button === this.zoomButton) this.toggleZoom();
			else if (button.matches("[data-lightbox-close]")) this.close();
			else if (button === this.previousButton) this.go(-1);
			else if (button === this.nextButton) this.go(1);
			return;
		}
		if (this.dragged) {
			this.dragged = false;
			return;
		}
		if (event.target === this.image) this.toggleZoom({
			x: event.clientX,
			y: event.clientY
		});
		else if (this.zoom.scale > 1) this.resetZoom(this.image, true);
		else if (this.track.contains(event.target)) this.close();
	};
	onKeydown = (event) => {
		const zoomed = this.zoom.scale > 1;
		switch (event.key) {
			case "ArrowLeft":
				if (zoomed) this.panBy(PAN_STEP, 0);
				else this.go(-1);
				break;
			case "ArrowRight":
				if (zoomed) this.panBy(-80, 0);
				else this.go(1);
				break;
			case "ArrowUp":
				if (zoomed) this.panBy(0, PAN_STEP);
				break;
			case "ArrowDown":
				if (zoomed) this.panBy(0, -80);
				break;
			case "+":
			case "=":
				this.zoomTo(this.zoom.scale * SCALE_STEP, void 0, true);
				break;
			case "-":
				this.zoomTo(this.zoom.scale / SCALE_STEP, void 0, true);
				break;
			default: return;
		}
		event.preventDefault();
	};
	onPointerDown = (event) => {
		this.dragged = false;
		if (this.zoom.scale <= 1 || !event.isPrimary || event.target !== this.image) return;
		this.drag = {
			id: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			x: this.zoom.x,
			y: this.zoom.y
		};
		this.image.setPointerCapture(event.pointerId);
	};
	onPointerMove = (event) => {
		const { drag } = this;
		if (!drag || this.pinch || event.pointerId !== drag.id) return;
		const dx = event.clientX - drag.startX;
		const dy = event.clientY - drag.startY;
		if (!this.dragged && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
		this.dragged = true;
		this.zoom = this.bounded(this.zoom.scale, drag.x + dx, drag.y + dy);
		this.applyZoom();
	};
	onPointerEnd = () => {
		this.drag = null;
	};
	onTouchStart = (event) => {
		if (event.touches.length !== 2) return;
		const [a, b] = event.touches;
		this.drag = null;
		this.pinch = {
			distance: distance(a, b),
			mid: midpoint(a, b),
			scale: this.zoom.scale,
			x: this.zoom.x,
			y: this.zoom.y
		};
	};
	onTouchMove = (event) => {
		const { pinch } = this;
		if (!pinch || event.touches.length !== 2 || !event.cancelable) return;
		event.preventDefault();
		const [a, b] = event.touches;
		const scale = clamp(pinch.scale * distance(a, b) / pinch.distance, 1, this.maxScale());
		const mid = midpoint(a, b);
		const center = this.stageCenter();
		const ratio = scale / pinch.scale;
		this.zoom = this.bounded(scale, mid.x - center.x - (pinch.mid.x - center.x - pinch.x) * ratio, mid.y - center.y - (pinch.mid.y - center.y - pinch.y) * ratio);
		if (scale > 1) this.sharpen();
		this.applyZoom();
	};
	onTouchEnd = (event) => {
		if (!this.pinch || event.touches.length >= 2) return;
		this.pinch = null;
		if (this.zoom.scale < MIN_PINCH_SCALE) this.resetZoom(this.image, true);
	};
	onWheel = (event) => {
		if (event.ctrlKey) {
			event.preventDefault();
			this.zoomTo(this.zoom.scale * Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED), {
				x: event.clientX,
				y: event.clientY
			});
		} else if (this.zoom.scale > 1) {
			event.preventDefault();
			this.panBy(-event.deltaX, -event.deltaY);
		}
	};
	/** Rotazione: le misure dello zoom non valgono più e la slide va riallineata. */
	onResize = () => {
		if (window.innerWidth === this.width) return;
		this.width = window.innerWidth;
		if (!this.dialog.open) return;
		this.resetZoom();
		this.track.scrollTo({
			left: this.slides[this.index].offsetLeft,
			behavior: "instant"
		});
	};
};
export { ProductLightbox };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicHJvZHVjdC1saWdodGJveC5DUjRMS3dLbC5qcyIsIm5hbWVzIjpbImFuaW1hdGUiXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9zY3JpcHRzL3Byb2R1Y3QtbGlnaHRib3guanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiBMaWdodGJveCBkZWxsZSBpbW1hZ2luaSBkZWwgcHJvZG90dG8gKHNuaXBwZXRzL3Byb2R1Y3QtbGlnaHRib3gubGlxdWlkKSwgY3JlYXRvIGRhIDxwcm9kdWN0LW1lZGlhPi5cbiAqIDxkaWFsb2c+IG5hdGl2byBjb24gZGF0YS1zY3JvbGwtbG9jaywgc2NvcnJpbWVudG8gbmF0aXZvIHRyYSBsZSBpbW1hZ2luaSwgem9vbSBjb24gYHNjYWxlYC9gdHJhbnNsYXRlYC4gSWwgcGluY2ggdXNhXG4gKiB0b3VjaG1vdmUsIGwndW5pY28gZXZlbnRvIGNoZSBmZXJtYSBpbCBicm93c2VyIHNvcHJhIHVuJ2FyZWEgY2hlIHNjb3JyZSAoc2UgbG8gc2NvcnJpbWVudG8gw6ggZ2nDoCBwYXJ0aXRvIHNpIGxhc2NpYVxuICogZmluaXJlKS4gQVBJOiBuZXcgUHJvZHVjdExpZ2h0Ym94KGhvc3QpLCBvcGVuKGluZGV4KSwgY2xvc2UoKSwgZGVzdHJveSgpLlxuICovXG5cbmltcG9ydCB7IGFuaW1hdGUgfSBmcm9tICdtb3Rpb24vbWluaSc7XG5pbXBvcnQgeyBwcmVmZXJzUmVkdWNlZE1vdGlvbiB9IGZyb20gJy4vcmVkdWNlZC1tb3Rpb24uanMnO1xuaW1wb3J0IHsgd2F0Y2hDZW50ZXJlZEl0ZW0gfSBmcm9tICcuL2NlbnRlcmVkLWl0ZW0uanMnO1xuXG5jb25zdCBGTElHSFQgPSB7IGR1cmF0aW9uOiAwLjQ1LCBlYXNlOiBbMC4yMiwgMSwgMC4zNiwgMV0gfTtcbmNvbnN0IEZBREUgPSB7IGR1cmF0aW9uOiAwLjI1LCBlYXNlOiAnZWFzZU91dCcgfTtcbmNvbnN0IFpPT01fVFJBTlNJVElPTiA9ICd0cmFuc2xhdGUgMjUwbXMgdmFyKC0tZWFzZS10aGVtZSksIHNjYWxlIDI1MG1zIHZhcigtLWVhc2UtdGhlbWUpJztcbmNvbnN0IFRPR0dMRV9TQ0FMRSA9IDIuNTtcbmNvbnN0IE1JTl9NQVhfU0NBTEUgPSAyOyAvLyBhbmNoZSB1biBvcmlnaW5hbGUgcGljY29sbyBzaSBwdcOyIGluZ3JhbmRpcmUgdW4gcG8nXG5jb25zdCBNQVhfTUFYX1NDQUxFID0gNDtcbmNvbnN0IFNDQUxFX1NURVAgPSAxLjU7XG5jb25zdCBXSEVFTF9aT09NX1NQRUVEID0gMC4wMTtcbmNvbnN0IFBBTl9TVEVQID0gODA7XG5jb25zdCBEUkFHX1RIUkVTSE9MRCA9IDU7IC8vIHB4OiBzb3R0byDDqCB1biBjbGljXG5jb25zdCBNSU5fUElOQ0hfU0NBTEUgPSAxLjA1OyAvLyBzb3R0bywgYWxsYSBmaW5lIGRlbCBwaW5jaCB0b3JuYSBhIHJpcG9zb1xuXG5jb25zdCBjbGFtcCA9ICh2YWx1ZSwgbWluLCBtYXgpID0+IE1hdGgubWluKG1heCwgTWF0aC5tYXgobWluLCB2YWx1ZSkpO1xuY29uc3QgY2VudGVyT2YgPSAocmVjdCkgPT4gKHsgeDogcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAvIDIsIHk6IHJlY3QudG9wICsgcmVjdC5oZWlnaHQgLyAyIH0pO1xuY29uc3QgZGlzdGFuY2UgPSAoYSwgYikgPT4gTWF0aC5oeXBvdChhLmNsaWVudFggLSBiLmNsaWVudFgsIGEuY2xpZW50WSAtIGIuY2xpZW50WSk7XG5jb25zdCBtaWRwb2ludCA9IChhLCBiKSA9PiAoeyB4OiAoYS5jbGllbnRYICsgYi5jbGllbnRYKSAvIDIsIHk6IChhLmNsaWVudFkgKyBiLmNsaWVudFkpIC8gMiB9KTtcbmNvbnN0IGlzT25TY3JlZW4gPSAocmVjdCkgPT5cbiAgcmVjdC53aWR0aCA+IDAgJiYgcmVjdC5ib3R0b20gPiAwICYmIHJlY3QucmlnaHQgPiAwICYmIHJlY3QudG9wIDwgd2luZG93LmlubmVySGVpZ2h0ICYmIHJlY3QubGVmdCA8IHdpbmRvdy5pbm5lcldpZHRoO1xuXG4vKiogdHJhbnNsYXRlICsgc2NhbGUgY2hlIHBvcnRhbm8gaWwgcmV0dGFuZ29sbyBgYmFzZWAgc3UgYHJlY3RgLiAqL1xuZnVuY3Rpb24gZmxpcChiYXNlLCByZWN0KSB7XG4gIGNvbnN0IGZyb20gPSBjZW50ZXJPZihiYXNlKTtcbiAgY29uc3QgdG8gPSBjZW50ZXJPZihyZWN0KTtcbiAgcmV0dXJuIHsgdHJhbnNsYXRlOiBgJHt0by54IC0gZnJvbS54fXB4ICR7dG8ueSAtIGZyb20ueX1weGAsIHNjYWxlOiByZWN0LndpZHRoIC8gYmFzZS53aWR0aCB9O1xufVxuXG5leHBvcnQgY2xhc3MgUHJvZHVjdExpZ2h0Ym94IHtcbiAgLyoqIEBwYXJhbSB7SFRNTEVsZW1lbnR9IGhvc3QgPHByb2R1Y3QtbWVkaWE+LCBjb24gaWwgdGVtcGxhdGUgZGVsIGRpYWxvZyBlIGkgcHVsc2FudGkgW2RhdGEtbWVkaWEtb3Blbl0gKi9cbiAgY29uc3RydWN0b3IoaG9zdCkge1xuICAgIHRoaXMuaG9zdCA9IGhvc3Q7XG4gICAgaG9zdC5hcHBlbmQoaG9zdC5xdWVyeVNlbGVjdG9yKCd0ZW1wbGF0ZVtkYXRhLXByb2R1Y3QtbGlnaHRib3hdJykuY29udGVudC5jbG9uZU5vZGUodHJ1ZSkpO1xuXG4gICAgdGhpcy5kaWFsb2cgPSBob3N0LnF1ZXJ5U2VsZWN0b3IoJ2RpYWxvZycpO1xuICAgIHRoaXMuYmFja2Ryb3AgPSB0aGlzLmRpYWxvZy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1saWdodGJveC1iYWNrZHJvcF0nKTtcbiAgICB0aGlzLnRyYWNrID0gdGhpcy5kaWFsb2cucXVlcnlTZWxlY3RvcignW2RhdGEtbGlnaHRib3gtdHJhY2tdJyk7XG4gICAgdGhpcy5jb250cm9scyA9IEFycmF5LmZyb20odGhpcy5kaWFsb2cucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtbGlnaHRib3gtY29udHJvbHNdJykpO1xuICAgIHRoaXMuem9vbUJ1dHRvbiA9IHRoaXMuZGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxpZ2h0Ym94LXpvb21dJyk7XG4gICAgdGhpcy5wcmV2aW91c0J1dHRvbiA9IHRoaXMuZGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxpZ2h0Ym94LXByZXZpb3VzXScpO1xuICAgIHRoaXMubmV4dEJ1dHRvbiA9IHRoaXMuZGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxpZ2h0Ym94LW5leHRdJyk7XG4gICAgdGhpcy5pbmRleExhYmVsID0gdGhpcy5kaWFsb2cucXVlcnlTZWxlY3RvcignW2RhdGEtbGlnaHRib3gtaW5kZXhdJyk7XG4gICAgdGhpcy5zbGlkZXMgPSBBcnJheS5mcm9tKHRoaXMudHJhY2suY2hpbGRyZW4pO1xuICAgIHRoaXMuaW1hZ2VzID0gdGhpcy5zbGlkZXMubWFwKChzbGlkZSkgPT4gc2xpZGUucXVlcnlTZWxlY3RvcignaW1nJykpO1xuXG4gICAgdGhpcy5pbmRleCA9IDA7XG4gICAgdGhpcy56b29tID0geyBzY2FsZTogMSwgeDogMCwgeTogMCB9O1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcblxuICAgIHRoaXMuYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gICAgY29uc3QgeyBzaWduYWwgfSA9IHRoaXMuYWJvcnQ7XG4gICAgdGhpcy5kaWFsb2cuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2ssIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuZGlhbG9nLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5ZG93biwgeyBzaWduYWwgfSk7XG4gICAgLy8gRXNjOiBjaGl1c3VyYSBhbmltYXRhIGludmVjZSBkaSBxdWVsbGEgZGVsIGJyb3dzZXJcbiAgICB0aGlzLmRpYWxvZy5hZGRFdmVudExpc3RlbmVyKCdjYW5jZWwnLCB0aGlzLm9uQ2FuY2VsLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmRpYWxvZy5hZGRFdmVudExpc3RlbmVyKCdjbG9zZScsIHRoaXMub25DbG9zZWQsIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLm9uUG9pbnRlckRvd24sIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLm9uUG9pbnRlck1vdmUsIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5vblBvaW50ZXJFbmQsIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIHRoaXMub25Qb2ludGVyRW5kLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoc3RhcnQnLCB0aGlzLm9uVG91Y2hTdGFydCwgeyBzaWduYWwsIHBhc3NpdmU6IHRydWUgfSk7XG4gICAgdGhpcy50cmFjay5hZGRFdmVudExpc3RlbmVyKCd0b3VjaG1vdmUnLCB0aGlzLm9uVG91Y2hNb3ZlLCB7IHNpZ25hbCwgcGFzc2l2ZTogZmFsc2UgfSk7XG4gICAgdGhpcy50cmFjay5hZGRFdmVudExpc3RlbmVyKCd0b3VjaGVuZCcsIHRoaXMub25Ub3VjaEVuZCwgeyBzaWduYWwsIHBhc3NpdmU6IHRydWUgfSk7XG4gICAgdGhpcy50cmFjay5hZGRFdmVudExpc3RlbmVyKCd0b3VjaGNhbmNlbCcsIHRoaXMub25Ub3VjaEVuZCwgeyBzaWduYWwsIHBhc3NpdmU6IHRydWUgfSk7XG4gICAgdGhpcy50cmFjay5hZGRFdmVudExpc3RlbmVyKCd3aGVlbCcsIHRoaXMub25XaGVlbCwgeyBzaWduYWwsIHBhc3NpdmU6IGZhbHNlIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplLCB7IHNpZ25hbCB9KTtcblxuICAgIHRoaXMuc2xpZGVPYnNlcnZlciA9IHdhdGNoQ2VudGVyZWRJdGVtKHRoaXMudHJhY2ssIChpbmRleCkgPT4gdGhpcy5zZXRJbmRleChpbmRleCkpO1xuICB9XG5cbiAgZGVzdHJveSgpIHtcbiAgICB0aGlzLmFib3J0LmFib3J0KCk7XG4gICAgdGhpcy5zbGlkZU9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICBpZiAodGhpcy5kaWFsb2cub3BlbikgdGhpcy5kaWFsb2cuY2xvc2UoKTtcbiAgICB0aGlzLnNob3dPcmlnaW4oKTtcbiAgICB0aGlzLmRpYWxvZy5yZW1vdmUoKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gQXBlcnR1cmEgZSBjaGl1c3VyYSAqL1xuXG4gIGdldCBpbWFnZSgpIHtcbiAgICByZXR1cm4gdGhpcy5pbWFnZXNbdGhpcy5pbmRleF07XG4gIH1cblxuICBvcmlnaW5PZihpbmRleCkge1xuICAgIHJldHVybiB0aGlzLnRyaWdnZXJPZihpbmRleCk/LnBhcmVudEVsZW1lbnQucXVlcnlTZWxlY3RvcignaW1nJykgPz8gbnVsbDtcbiAgfVxuXG4gIHRyaWdnZXJPZihpbmRleCkge1xuICAgIHJldHVybiB0aGlzLmhvc3QucXVlcnlTZWxlY3RvcihgW2RhdGEtbWVkaWEtb3Blbj1cIiR7aW5kZXh9XCJdYCk7XG4gIH1cblxuICBvcGVuKGluZGV4KSB7XG4gICAgaWYgKHRoaXMuZGlhbG9nLm9wZW4pIHJldHVybjtcbiAgICBjb25zdCBvcmlnaW4gPSB0aGlzLm9yaWdpbk9mKGluZGV4KTtcbiAgICBjb25zdCBmcm9tID0gb3JpZ2luPy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcblxuICAgIHRoaXMuZGlhbG9nLnNob3dNb2RhbCgpO1xuICAgIHRoaXMudHJhY2suc2Nyb2xsVG8oeyBsZWZ0OiB0aGlzLnNsaWRlc1tpbmRleF0ub2Zmc2V0TGVmdCwgYmVoYXZpb3I6ICdpbnN0YW50JyB9KTtcbiAgICB0aGlzLnNldEluZGV4KGluZGV4KTtcbiAgICB0aGlzLnByZXBhcmVJbWFnZShvcmlnaW4pO1xuXG4gICAgaWYgKHByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHJldHVybjtcbiAgICBhbmltYXRlKHRoaXMuYmFja2Ryb3AsIHsgb3BhY2l0eTogWzAsIDFdIH0sIEZBREUpO1xuICAgIHRoaXMuY29udHJvbHMuZm9yRWFjaCgoZWxlbWVudCkgPT4gYW5pbWF0ZShlbGVtZW50LCB7IG9wYWNpdHk6IFswLCAxXSB9LCB7IC4uLkZBREUsIGRlbGF5OiAwLjE1IH0pKTtcblxuICAgIGNvbnN0IGltYWdlID0gdGhpcy5pbWFnZTtcbiAgICBpZiAoIWZyb20gfHwgIWlzT25TY3JlZW4oZnJvbSkpIHtcbiAgICAgIGFuaW1hdGUoaW1hZ2UsIHsgb3BhY2l0eTogWzAsIDFdLCBzY2FsZTogWzAuOTYsIDFdIH0sIEZBREUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmhpZGVPcmlnaW4ob3JpZ2luKTtcbiAgICBjb25zdCBiYXNlID0gaW1hZ2UuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3Qgc3RhcnQgPSBmbGlwKGJhc2UsIGZyb20pO1xuICAgIGFuaW1hdGUoXG4gICAgICBpbWFnZSxcbiAgICAgIHtcbiAgICAgICAgdHJhbnNsYXRlOiBbc3RhcnQudHJhbnNsYXRlLCAnMHB4IDBweCddLFxuICAgICAgICBzY2FsZTogW3N0YXJ0LnNjYWxlLCAxXSxcbiAgICAgICAgYm9yZGVyUmFkaXVzOiBbYCR7dGhpcy5yYWRpdXNPZihvcmlnaW4pIC8gc3RhcnQuc2NhbGV9cHhgLCAnMHB4J10sXG4gICAgICB9LFxuICAgICAgRkxJR0hULFxuICAgICk7XG4gIH1cblxuICAvKiogTGEgcHJvbWlzZSBzaSByaXNvbHZlIGEgZGlhbG9nIGNoaXVzby4gKi9cbiAgY2xvc2UoKSB7XG4gICAgaWYgKCF0aGlzLmRpYWxvZy5vcGVuKSByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKCk7XG4gICAgdGhpcy5jbG9zaW5nID8/PSB0aGlzLmFuaW1hdGVDbG9zZSgpXG4gICAgICAuY2F0Y2goKCkgPT4ge30pXG4gICAgICAudGhlbigoKSA9PiB0aGlzLmRpYWxvZy5jbG9zZSgpKTtcbiAgICByZXR1cm4gdGhpcy5jbG9zaW5nO1xuICB9XG5cbiAgYXN5bmMgYW5pbWF0ZUNsb3NlKCkge1xuICAgIGNvbnN0IG9yaWdpbiA9IHRoaXMub3JpZ2luT2YodGhpcy5pbmRleCk7XG4gICAgdGhpcy5hbGlnbkNhcm91c2VsKG9yaWdpbik7XG4gICAgaWYgKHByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHJldHVybjtcbiAgICAvLyBEdXJhbnRlIGxhIGNoaXVzdXJhIGxhIHBhZ2luYSBzaSByaXZlZGU6IGwnaW1tYWdpbmUgZGkgcGFydGVuemEgdG9ybmEgdmlzaWJpbGVcbiAgICB0aGlzLnNob3dPcmlnaW4oKTtcblxuICAgIGNvbnN0IGltYWdlID0gdGhpcy5pbWFnZTtcbiAgICBjb25zdCBjdXJyZW50ID0gaW1hZ2UuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaW1hZ2UuZ2V0QW5pbWF0aW9ucygpLmZvckVhY2goKGFuaW1hdGlvbikgPT4gYW5pbWF0aW9uLmNhbmNlbCgpKTtcbiAgICB0aGlzLnpvb20gPSB7IHNjYWxlOiAxLCB4OiAwLCB5OiAwIH07XG4gICAgdGhpcy5hcHBseVpvb20oKTtcbiAgICBjb25zdCBiYXNlID0gaW1hZ2UuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG5cbiAgICBjb25zdCBhbmltYXRpb25zID0gW1xuICAgICAgYW5pbWF0ZSh0aGlzLmJhY2tkcm9wLCB7IG9wYWNpdHk6IDAgfSwgRkFERSksXG4gICAgICAuLi50aGlzLmNvbnRyb2xzLm1hcCgoZWxlbWVudCkgPT4gYW5pbWF0ZShlbGVtZW50LCB7IG9wYWNpdHk6IDAgfSwgeyAuLi5GQURFLCBkdXJhdGlvbjogMC4xMiB9KSksXG4gICAgXTtcbiAgICBjb25zdCB0byA9IG9yaWdpbj8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3Qgc3RhcnQgPSBmbGlwKGJhc2UsIGN1cnJlbnQpO1xuXG4gICAgaWYgKHRvICYmIGlzT25TY3JlZW4odG8pKSB7XG4gICAgICB0aGlzLmhpZGVPcmlnaW4ob3JpZ2luKTtcbiAgICAgIGNvbnN0IGVuZCA9IGZsaXAoYmFzZSwgdG8pO1xuICAgICAgYW5pbWF0aW9ucy5wdXNoKFxuICAgICAgICBhbmltYXRlKFxuICAgICAgICAgIGltYWdlLFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHRyYW5zbGF0ZTogW3N0YXJ0LnRyYW5zbGF0ZSwgZW5kLnRyYW5zbGF0ZV0sXG4gICAgICAgICAgICBzY2FsZTogW3N0YXJ0LnNjYWxlLCBlbmQuc2NhbGVdLFxuICAgICAgICAgICAgYm9yZGVyUmFkaXVzOiBbJzBweCcsIGAke3RoaXMucmFkaXVzT2Yob3JpZ2luKSAvIGVuZC5zY2FsZX1weGBdLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgRkxJR0hULFxuICAgICAgICApLFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgYW5pbWF0aW9ucy5wdXNoKGFuaW1hdGUoaW1hZ2UsIHsgb3BhY2l0eTogMCwgdHJhbnNsYXRlOiBbc3RhcnQudHJhbnNsYXRlLCBzdGFydC50cmFuc2xhdGVdLCBzY2FsZTogW3N0YXJ0LnNjYWxlLCBzdGFydC5zY2FsZSAqIDAuOTZdIH0sIEZBREUpKTtcbiAgICB9XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoYW5pbWF0aW9ucyk7XG4gIH1cblxuICAvKiogQW5jaGUgcGVyIGxhIGNoaXVzdXJhIGRlbCBicm93c2VyIHNlbnphIGFuaW1hemlvbmUuICovXG4gIG9uQ2xvc2VkID0gKCkgPT4ge1xuICAgIHRoaXMuY2xvc2luZyA9IG51bGw7XG4gICAgdGhpcy56b29tID0geyBzY2FsZTogMSwgeDogMCwgeTogMCB9O1xuICAgIHRoaXMuZGlhbG9nLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS16b29tZWQnKTtcbiAgICB0aGlzLnpvb21CdXR0b24uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCAnZmFsc2UnKTtcbiAgICBmb3IgKGNvbnN0IGVsZW1lbnQgb2YgW3RoaXMuYmFja2Ryb3AsIC4uLnRoaXMuY29udHJvbHMsIC4uLnRoaXMuaW1hZ2VzXSkge1xuICAgICAgZWxlbWVudC5nZXRBbmltYXRpb25zKCkuZm9yRWFjaCgoYW5pbWF0aW9uKSA9PiBhbmltYXRpb24uY2FuY2VsKCkpO1xuICAgICAgZWxlbWVudC5zdHlsZS5vcGFjaXR5ID0gJyc7XG4gICAgfVxuICAgIGZvciAoY29uc3QgaW1hZ2Ugb2YgdGhpcy5pbWFnZXMpIHtcbiAgICAgIGZvciAoY29uc3QgcHJvcGVydHkgb2YgWyd0cmFuc2xhdGUnLCAnc2NhbGUnLCAndHJhbnNpdGlvbicsICdib3JkZXJSYWRpdXMnLCAnYmFja2dyb3VuZEltYWdlJywgJ2JhY2tncm91bmRTaXplJ10pIHtcbiAgICAgICAgaW1hZ2Uuc3R5bGVbcHJvcGVydHldID0gJyc7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuc2hvd09yaWdpbigpO1xuICAgIHRoaXMudHJpZ2dlck9mKHRoaXMuaW5kZXgpPy5mb2N1cyh7IHByZXZlbnRTY3JvbGw6IHRydWUgfSk7XG4gIH07XG5cbiAgLyoqIEZpbmNow6kgbm9uIGFycml2YSBsJ2ltbWFnaW5lIGdyYW5kZSwgc290dG8gc2kgdmVkZSBxdWVsbGEgZGVsbGEgZ2FsbGVyaWEsIGdpw6Agc2NhcmljYXRhLiAqL1xuICBwcmVwYXJlSW1hZ2Uob3JpZ2luKSB7XG4gICAgY29uc3QgaW1hZ2UgPSB0aGlzLmltYWdlO1xuICAgIGltYWdlLmxvYWRpbmcgPSAnZWFnZXInO1xuICAgIGlmICghb3JpZ2luIHx8IGltYWdlLmNvbXBsZXRlKSByZXR1cm47XG4gICAgaW1hZ2Uuc3R5bGUuYmFja2dyb3VuZEltYWdlID0gYHVybChcIiR7b3JpZ2luLmN1cnJlbnRTcmMgfHwgb3JpZ2luLnNyY31cIilgO1xuICAgIGltYWdlLnN0eWxlLmJhY2tncm91bmRTaXplID0gJzEwMCUgMTAwJSc7XG4gICAgaW1hZ2UuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAgICdsb2FkJyxcbiAgICAgICgpID0+IHtcbiAgICAgICAgaW1hZ2Uuc3R5bGUuYmFja2dyb3VuZEltYWdlID0gJyc7XG4gICAgICAgIGltYWdlLnN0eWxlLmJhY2tncm91bmRTaXplID0gJyc7XG4gICAgICB9LFxuICAgICAgeyBvbmNlOiB0cnVlLCBzaWduYWw6IHRoaXMuYWJvcnQuc2lnbmFsIH0sXG4gICAgKTtcbiAgfVxuXG4gIGhpZGVPcmlnaW4ob3JpZ2luKSB7XG4gICAgdGhpcy5zaG93T3JpZ2luKCk7XG4gICAgb3JpZ2luLnN0eWxlLnZpc2liaWxpdHkgPSAnaGlkZGVuJztcbiAgICB0aGlzLmhpZGRlbk9yaWdpbiA9IG9yaWdpbjtcbiAgfVxuXG4gIHNob3dPcmlnaW4oKSB7XG4gICAgaWYgKHRoaXMuaGlkZGVuT3JpZ2luKSB0aGlzLmhpZGRlbk9yaWdpbi5zdHlsZS52aXNpYmlsaXR5ID0gJyc7XG4gICAgdGhpcy5oaWRkZW5PcmlnaW4gPSBudWxsO1xuICB9XG5cbiAgcmFkaXVzT2Yob3JpZ2luKSB7XG4gICAgcmV0dXJuIHBhcnNlRmxvYXQoZ2V0Q29tcHV0ZWRTdHlsZShvcmlnaW4ucGFyZW50RWxlbWVudCkuYm9yZGVyVG9wTGVmdFJhZGl1cykgfHwgMDtcbiAgfVxuXG4gIC8qKiBJbCBjYXJvc2VsbG8gbW9iaWxlIHRvcm5hIHN1bGwnaW1tYWdpbmUgdmlzdGEgcGVyIHVsdGltYSAobGEgZ3JpZ2xpYSBub24gc2NvcnJlKS4gKi9cbiAgYWxpZ25DYXJvdXNlbChvcmlnaW4pIHtcbiAgICBjb25zdCBpdGVtID0gb3JpZ2luPy5jbG9zZXN0KCdsaScpO1xuICAgIGNvbnN0IGxpc3QgPSBpdGVtPy5wYXJlbnRFbGVtZW50O1xuICAgIGlmICghbGlzdCkgcmV0dXJuO1xuICAgIGNvbnN0IG9mZnNldCA9IGNlbnRlck9mKGl0ZW0uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkpLnggLSBjZW50ZXJPZihsaXN0LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpKS54O1xuICAgIC8vIHNjcm9sbFRvLCBub24gc2Nyb2xsQnk6IGNvbiBsbyBzbmFwIG9iYmxpZ2F0b3JpbyB1bm8gc2NvcnJpbWVudG8gcmVsYXRpdm8sIGFuY2hlIGRpIG1lenpvIHBpeGVsLCBhZ2dhbmNpYSBsb1xuICAgIC8vIHNuYXAgc3VjY2Vzc2l2bzsgdW5vIGFzc29sdXRvIHF1ZWxsbyBwacO5IHZpY2lub1xuICAgIGxpc3Quc2Nyb2xsVG8oeyBsZWZ0OiBsaXN0LnNjcm9sbExlZnQgKyBvZmZzZXQsIGJlaGF2aW9yOiAnaW5zdGFudCcgfSk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBOYXZpZ2F6aW9uZSAqL1xuXG4gIHNldEluZGV4KGluZGV4KSB7XG4gICAgaWYgKGluZGV4ICE9PSB0aGlzLmluZGV4KSB0aGlzLnJlc2V0Wm9vbSh0aGlzLmltYWdlKTtcbiAgICB0aGlzLmluZGV4ID0gaW5kZXg7XG4gICAgaWYgKHRoaXMuaW5kZXhMYWJlbCkgdGhpcy5pbmRleExhYmVsLnRleHRDb250ZW50ID0gU3RyaW5nKGluZGV4ICsgMSk7XG4gICAgdGhpcy5wcmV2aW91c0J1dHRvbj8uc2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJywgU3RyaW5nKGluZGV4ID09PSAwKSk7XG4gICAgdGhpcy5uZXh0QnV0dG9uPy5zZXRBdHRyaWJ1dGUoJ2FyaWEtZGlzYWJsZWQnLCBTdHJpbmcoaW5kZXggPT09IHRoaXMuc2xpZGVzLmxlbmd0aCAtIDEpKTtcbiAgICBmb3IgKGNvbnN0IG5laWdoYm91ciBvZiBbdGhpcy5pbWFnZXNbaW5kZXggLSAxXSwgdGhpcy5pbWFnZXNbaW5kZXggKyAxXV0pIHtcbiAgICAgIGlmIChuZWlnaGJvdXIpIG5laWdoYm91ci5sb2FkaW5nID0gJ2VhZ2VyJztcbiAgICB9XG4gIH1cblxuICAvKiogYXJpYS1kaXNhYmxlZCBlIG5vbiBkaXNhYmxlZDogaWwgcHVsc2FudGUgYXJyaXZhdG8gYWwgbGltaXRlIG5vbiBwZXJkZSBpbCBmb2N1cy4gKi9cbiAgZ28oZGlyZWN0aW9uKSB7XG4gICAgY29uc3QgaW5kZXggPSB0aGlzLmluZGV4ICsgZGlyZWN0aW9uO1xuICAgIGlmIChpbmRleCA8IDAgfHwgaW5kZXggPj0gdGhpcy5zbGlkZXMubGVuZ3RoKSByZXR1cm47XG4gICAgdGhpcy5yZXNldFpvb20oKTtcbiAgICB0aGlzLnRyYWNrLnNjcm9sbFRvKHsgbGVmdDogdGhpcy5zbGlkZXNbaW5kZXhdLm9mZnNldExlZnQsIGJlaGF2aW9yOiBwcmVmZXJzUmVkdWNlZE1vdGlvbigpID8gJ2luc3RhbnQnIDogJ3Ntb290aCcgfSk7XG4gICAgdGhpcy5zZXRJbmRleChpbmRleCk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gWm9vbSAqL1xuXG4gIG1heFNjYWxlKGltYWdlID0gdGhpcy5pbWFnZSkge1xuICAgIHJldHVybiBjbGFtcChOdW1iZXIoaW1hZ2UuZ2V0QXR0cmlidXRlKCd3aWR0aCcpKSAvIGltYWdlLm9mZnNldFdpZHRoLCBNSU5fTUFYX1NDQUxFLCBNQVhfTUFYX1NDQUxFKTtcbiAgfVxuXG4gIHN0YWdlQ2VudGVyKCkge1xuICAgIHJldHVybiBjZW50ZXJPZih0aGlzLmltYWdlLnBhcmVudEVsZW1lbnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkpO1xuICB9XG5cbiAgLyoqIExvIHNwb3N0YW1lbnRvIHNpIGZlcm1hIGFsIGJvcmRvIGRlbGxvIHNjaGVybW8uICovXG4gIGJvdW5kZWQoc2NhbGUsIHgsIHkpIHtcbiAgICBjb25zdCBpbWFnZSA9IHRoaXMuaW1hZ2U7XG4gICAgY29uc3Qgc2xpZGUgPSBpbWFnZS5wYXJlbnRFbGVtZW50O1xuICAgIGNvbnN0IGxpbWl0WCA9IE1hdGgubWF4KDAsIChpbWFnZS5vZmZzZXRXaWR0aCAqIHNjYWxlIC0gc2xpZGUuY2xpZW50V2lkdGgpIC8gMik7XG4gICAgY29uc3QgbGltaXRZID0gTWF0aC5tYXgoMCwgKGltYWdlLm9mZnNldEhlaWdodCAqIHNjYWxlIC0gc2xpZGUuY2xpZW50SGVpZ2h0KSAvIDIpO1xuICAgIHJldHVybiB7IHNjYWxlLCB4OiBjbGFtcCh4LCAtbGltaXRYLCBsaW1pdFgpLCB5OiBjbGFtcCh5LCAtbGltaXRZLCBsaW1pdFkpIH07XG4gIH1cblxuICAvKiogVGllbmUgZmVybW8gc3VsbG8gc2NoZXJtbyBgcG9pbnRgLiAqL1xuICB6b29tVG8oc2NhbGUsIHBvaW50ID0gdGhpcy5zdGFnZUNlbnRlcigpLCBhbmltYXRlZCA9IGZhbHNlKSB7XG4gICAgY29uc3QgbmV4dCA9IGNsYW1wKHNjYWxlLCAxLCB0aGlzLm1heFNjYWxlKCkpO1xuICAgIGNvbnN0IGNlbnRlciA9IHRoaXMuc3RhZ2VDZW50ZXIoKTtcbiAgICBjb25zdCByYXRpbyA9IG5leHQgLyB0aGlzLnpvb20uc2NhbGU7XG4gICAgdGhpcy56b29tID0gdGhpcy5ib3VuZGVkKFxuICAgICAgbmV4dCxcbiAgICAgIHBvaW50LnggLSBjZW50ZXIueCAtIChwb2ludC54IC0gY2VudGVyLnggLSB0aGlzLnpvb20ueCkgKiByYXRpbyxcbiAgICAgIHBvaW50LnkgLSBjZW50ZXIueSAtIChwb2ludC55IC0gY2VudGVyLnkgLSB0aGlzLnpvb20ueSkgKiByYXRpbyxcbiAgICApO1xuICAgIGlmIChuZXh0ID4gMSkgdGhpcy5zaGFycGVuKCk7XG4gICAgdGhpcy5hcHBseVpvb20oYW5pbWF0ZWQpO1xuICB9XG5cbiAgcGFuQnkoZHgsIGR5KSB7XG4gICAgdGhpcy56b29tID0gdGhpcy5ib3VuZGVkKHRoaXMuem9vbS5zY2FsZSwgdGhpcy56b29tLnggKyBkeCwgdGhpcy56b29tLnkgKyBkeSk7XG4gICAgdGhpcy5hcHBseVpvb20oKTtcbiAgfVxuXG4gIHJlc2V0Wm9vbShpbWFnZSA9IHRoaXMuaW1hZ2UsIGFuaW1hdGVkID0gZmFsc2UpIHtcbiAgICBpZiAodGhpcy56b29tLnNjYWxlID09PSAxKSByZXR1cm47XG4gICAgdGhpcy56b29tID0geyBzY2FsZTogMSwgeDogMCwgeTogMCB9O1xuICAgIHRoaXMuYXBwbHlab29tKGFuaW1hdGVkLCBpbWFnZSk7XG4gIH1cblxuICB0b2dnbGVab29tKHBvaW50KSB7XG4gICAgaWYgKHRoaXMuem9vbS5zY2FsZSA+IDEpIHRoaXMucmVzZXRab29tKHRoaXMuaW1hZ2UsIHRydWUpO1xuICAgIGVsc2UgdGhpcy56b29tVG8oTWF0aC5taW4oVE9HR0xFX1NDQUxFLCB0aGlzLm1heFNjYWxlKCkpLCBwb2ludCwgdHJ1ZSk7XG4gIH1cblxuICBhcHBseVpvb20oYW5pbWF0ZWQgPSBmYWxzZSwgaW1hZ2UgPSB0aGlzLmltYWdlKSB7XG4gICAgY29uc3QgeyBzY2FsZSwgeCwgeSB9ID0gdGhpcy56b29tO1xuICAgIGltYWdlLnN0eWxlLnRyYW5zaXRpb24gPSBhbmltYXRlZCAmJiAhcHJlZmVyc1JlZHVjZWRNb3Rpb24oKSA/IFpPT01fVFJBTlNJVElPTiA6ICdub25lJztcbiAgICBpbWFnZS5zdHlsZS50cmFuc2xhdGUgPSBgJHt4fXB4ICR7eX1weGA7XG4gICAgaW1hZ2Uuc3R5bGUuc2NhbGUgPSBTdHJpbmcoc2NhbGUpO1xuICAgIHRoaXMuZGlhbG9nLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS16b29tZWQnLCBzY2FsZSA+IDEpO1xuICAgIHRoaXMuem9vbUJ1dHRvbi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhzY2FsZSA+IDEpKTtcbiAgfVxuXG4gIC8qKiBEYWxsbyBzdGVzc28gc3Jjc2V0IGlsIGJyb3dzZXIgc2NlZ2xpZSBsYSB2ZXJzaW9uZSBwZXIgbCdpbmdyYW5kaW1lbnRvIG1hc3NpbW8uICovXG4gIHNoYXJwZW4oKSB7XG4gICAgY29uc3QgaW1hZ2UgPSB0aGlzLmltYWdlO1xuICAgIGlmIChpbWFnZS5kYXRhc2V0LnNoYXJwICE9PSB1bmRlZmluZWQpIHJldHVybjtcbiAgICBpbWFnZS5kYXRhc2V0LnNoYXJwID0gJyc7XG4gICAgaW1hZ2Uuc2l6ZXMgPSBgJHtNYXRoLmNlaWwoaW1hZ2Uub2Zmc2V0V2lkdGggKiB0aGlzLm1heFNjYWxlKCkpfXB4YDtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gRXZlbnRpICovXG5cbiAgb25DYW5jZWwgPSAoZXZlbnQpID0+IHtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHRoaXMuY2xvc2UoKTtcbiAgfTtcblxuICBvbkNsaWNrID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgYnV0dG9uID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ2J1dHRvbicpO1xuICAgIGlmIChidXR0b24pIHtcbiAgICAgIGlmIChidXR0b24gPT09IHRoaXMuem9vbUJ1dHRvbikgdGhpcy50b2dnbGVab29tKCk7XG4gICAgICBlbHNlIGlmIChidXR0b24ubWF0Y2hlcygnW2RhdGEtbGlnaHRib3gtY2xvc2VdJykpIHRoaXMuY2xvc2UoKTtcbiAgICAgIGVsc2UgaWYgKGJ1dHRvbiA9PT0gdGhpcy5wcmV2aW91c0J1dHRvbikgdGhpcy5nbygtMSk7XG4gICAgICBlbHNlIGlmIChidXR0b24gPT09IHRoaXMubmV4dEJ1dHRvbikgdGhpcy5nbygxKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuZHJhZ2dlZCkge1xuICAgICAgdGhpcy5kcmFnZ2VkID0gZmFsc2U7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChldmVudC50YXJnZXQgPT09IHRoaXMuaW1hZ2UpIHRoaXMudG9nZ2xlWm9vbSh7IHg6IGV2ZW50LmNsaWVudFgsIHk6IGV2ZW50LmNsaWVudFkgfSk7XG4gICAgZWxzZSBpZiAodGhpcy56b29tLnNjYWxlID4gMSkgdGhpcy5yZXNldFpvb20odGhpcy5pbWFnZSwgdHJ1ZSk7XG4gICAgZWxzZSBpZiAodGhpcy50cmFjay5jb250YWlucyhldmVudC50YXJnZXQpKSB0aGlzLmNsb3NlKCk7XG4gIH07XG5cbiAgb25LZXlkb3duID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3Qgem9vbWVkID0gdGhpcy56b29tLnNjYWxlID4gMTtcbiAgICBzd2l0Y2ggKGV2ZW50LmtleSkge1xuICAgICAgY2FzZSAnQXJyb3dMZWZ0JzpcbiAgICAgICAgaWYgKHpvb21lZCkgdGhpcy5wYW5CeShQQU5fU1RFUCwgMCk7XG4gICAgICAgIGVsc2UgdGhpcy5nbygtMSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnQXJyb3dSaWdodCc6XG4gICAgICAgIGlmICh6b29tZWQpIHRoaXMucGFuQnkoLVBBTl9TVEVQLCAwKTtcbiAgICAgICAgZWxzZSB0aGlzLmdvKDEpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ0Fycm93VXAnOlxuICAgICAgICBpZiAoem9vbWVkKSB0aGlzLnBhbkJ5KDAsIFBBTl9TVEVQKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdBcnJvd0Rvd24nOlxuICAgICAgICBpZiAoem9vbWVkKSB0aGlzLnBhbkJ5KDAsIC1QQU5fU1RFUCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnKyc6XG4gICAgICBjYXNlICc9JzpcbiAgICAgICAgdGhpcy56b29tVG8odGhpcy56b29tLnNjYWxlICogU0NBTEVfU1RFUCwgdW5kZWZpbmVkLCB0cnVlKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICctJzpcbiAgICAgICAgdGhpcy56b29tVG8odGhpcy56b29tLnNjYWxlIC8gU0NBTEVfU1RFUCwgdW5kZWZpbmVkLCB0cnVlKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBkZWZhdWx0OlxuICAgICAgICByZXR1cm47XG4gICAgfVxuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gIH07XG5cbiAgb25Qb2ludGVyRG93biA9IChldmVudCkgPT4ge1xuICAgIHRoaXMuZHJhZ2dlZCA9IGZhbHNlO1xuICAgIGlmICh0aGlzLnpvb20uc2NhbGUgPD0gMSB8fCAhZXZlbnQuaXNQcmltYXJ5IHx8IGV2ZW50LnRhcmdldCAhPT0gdGhpcy5pbWFnZSkgcmV0dXJuO1xuICAgIHRoaXMuZHJhZyA9IHsgaWQ6IGV2ZW50LnBvaW50ZXJJZCwgc3RhcnRYOiBldmVudC5jbGllbnRYLCBzdGFydFk6IGV2ZW50LmNsaWVudFksIHg6IHRoaXMuem9vbS54LCB5OiB0aGlzLnpvb20ueSB9O1xuICAgIHRoaXMuaW1hZ2Uuc2V0UG9pbnRlckNhcHR1cmUoZXZlbnQucG9pbnRlcklkKTtcbiAgfTtcblxuICBvblBvaW50ZXJNb3ZlID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgeyBkcmFnIH0gPSB0aGlzO1xuICAgIGlmICghZHJhZyB8fCB0aGlzLnBpbmNoIHx8IGV2ZW50LnBvaW50ZXJJZCAhPT0gZHJhZy5pZCkgcmV0dXJuO1xuICAgIGNvbnN0IGR4ID0gZXZlbnQuY2xpZW50WCAtIGRyYWcuc3RhcnRYO1xuICAgIGNvbnN0IGR5ID0gZXZlbnQuY2xpZW50WSAtIGRyYWcuc3RhcnRZO1xuICAgIGlmICghdGhpcy5kcmFnZ2VkICYmIE1hdGguaHlwb3QoZHgsIGR5KSA8IERSQUdfVEhSRVNIT0xEKSByZXR1cm47XG4gICAgdGhpcy5kcmFnZ2VkID0gdHJ1ZTtcbiAgICB0aGlzLnpvb20gPSB0aGlzLmJvdW5kZWQodGhpcy56b29tLnNjYWxlLCBkcmFnLnggKyBkeCwgZHJhZy55ICsgZHkpO1xuICAgIHRoaXMuYXBwbHlab29tKCk7XG4gIH07XG5cbiAgb25Qb2ludGVyRW5kID0gKCkgPT4ge1xuICAgIHRoaXMuZHJhZyA9IG51bGw7XG4gIH07XG5cbiAgb25Ub3VjaFN0YXJ0ID0gKGV2ZW50KSA9PiB7XG4gICAgaWYgKGV2ZW50LnRvdWNoZXMubGVuZ3RoICE9PSAyKSByZXR1cm47XG4gICAgY29uc3QgW2EsIGJdID0gZXZlbnQudG91Y2hlcztcbiAgICB0aGlzLmRyYWcgPSBudWxsO1xuICAgIHRoaXMucGluY2ggPSB7IGRpc3RhbmNlOiBkaXN0YW5jZShhLCBiKSwgbWlkOiBtaWRwb2ludChhLCBiKSwgc2NhbGU6IHRoaXMuem9vbS5zY2FsZSwgeDogdGhpcy56b29tLngsIHk6IHRoaXMuem9vbS55IH07XG4gIH07XG5cbiAgb25Ub3VjaE1vdmUgPSAoZXZlbnQpID0+IHtcbiAgICBjb25zdCB7IHBpbmNoIH0gPSB0aGlzO1xuICAgIGlmICghcGluY2ggfHwgZXZlbnQudG91Y2hlcy5sZW5ndGggIT09IDIgfHwgIWV2ZW50LmNhbmNlbGFibGUpIHJldHVybjtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIGNvbnN0IFthLCBiXSA9IGV2ZW50LnRvdWNoZXM7XG4gICAgY29uc3Qgc2NhbGUgPSBjbGFtcCgocGluY2guc2NhbGUgKiBkaXN0YW5jZShhLCBiKSkgLyBwaW5jaC5kaXN0YW5jZSwgMSwgdGhpcy5tYXhTY2FsZSgpKTtcbiAgICBjb25zdCBtaWQgPSBtaWRwb2ludChhLCBiKTtcbiAgICBjb25zdCBjZW50ZXIgPSB0aGlzLnN0YWdlQ2VudGVyKCk7XG4gICAgY29uc3QgcmF0aW8gPSBzY2FsZSAvIHBpbmNoLnNjYWxlO1xuICAgIHRoaXMuem9vbSA9IHRoaXMuYm91bmRlZChcbiAgICAgIHNjYWxlLFxuICAgICAgbWlkLnggLSBjZW50ZXIueCAtIChwaW5jaC5taWQueCAtIGNlbnRlci54IC0gcGluY2gueCkgKiByYXRpbyxcbiAgICAgIG1pZC55IC0gY2VudGVyLnkgLSAocGluY2gubWlkLnkgLSBjZW50ZXIueSAtIHBpbmNoLnkpICogcmF0aW8sXG4gICAgKTtcbiAgICBpZiAoc2NhbGUgPiAxKSB0aGlzLnNoYXJwZW4oKTtcbiAgICB0aGlzLmFwcGx5Wm9vbSgpO1xuICB9O1xuXG4gIG9uVG91Y2hFbmQgPSAoZXZlbnQpID0+IHtcbiAgICBpZiAoIXRoaXMucGluY2ggfHwgZXZlbnQudG91Y2hlcy5sZW5ndGggPj0gMikgcmV0dXJuO1xuICAgIHRoaXMucGluY2ggPSBudWxsO1xuICAgIGlmICh0aGlzLnpvb20uc2NhbGUgPCBNSU5fUElOQ0hfU0NBTEUpIHRoaXMucmVzZXRab29tKHRoaXMuaW1hZ2UsIHRydWUpO1xuICB9O1xuXG4gIG9uV2hlZWwgPSAoZXZlbnQpID0+IHtcbiAgICBpZiAoZXZlbnQuY3RybEtleSkge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuem9vbVRvKHRoaXMuem9vbS5zY2FsZSAqIE1hdGguZXhwKC1ldmVudC5kZWx0YVkgKiBXSEVFTF9aT09NX1NQRUVEKSwgeyB4OiBldmVudC5jbGllbnRYLCB5OiBldmVudC5jbGllbnRZIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy56b29tLnNjYWxlID4gMSkge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMucGFuQnkoLWV2ZW50LmRlbHRhWCwgLWV2ZW50LmRlbHRhWSk7XG4gICAgfVxuICB9O1xuXG4gIC8qKiBSb3RhemlvbmU6IGxlIG1pc3VyZSBkZWxsbyB6b29tIG5vbiB2YWxnb25vIHBpw7kgZSBsYSBzbGlkZSB2YSByaWFsbGluZWF0YS4gKi9cbiAgb25SZXNpemUgPSAoKSA9PiB7XG4gICAgaWYgKHdpbmRvdy5pbm5lcldpZHRoID09PSB0aGlzLndpZHRoKSByZXR1cm47XG4gICAgdGhpcy53aWR0aCA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGlmICghdGhpcy5kaWFsb2cub3BlbikgcmV0dXJuO1xuICAgIHRoaXMucmVzZXRab29tKCk7XG4gICAgdGhpcy50cmFjay5zY3JvbGxUbyh7IGxlZnQ6IHRoaXMuc2xpZGVzW3RoaXMuaW5kZXhdLm9mZnNldExlZnQsIGJlaGF2aW9yOiAnaW5zdGFudCcgfSk7XG4gIH07XG59XG4iXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7QUFXQSxJQUFNLFNBQVM7Q0FBRSxVQUFVO0NBQU0sTUFBTTtFQUFDO0VBQU07RUFBRztFQUFNO0NBQUM7QUFBRTtBQUMxRCxJQUFNLE9BQU87Q0FBRSxVQUFVO0NBQU0sTUFBTTtBQUFVO0FBQy9DLElBQU0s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