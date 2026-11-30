import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as prefersReducedMotion } from "./reduced-motion.RMkcpHt6.js";
import { t as watchCenteredItem } from "./product.CJ1hwq-3.js";
// frontend/scripts/product-lightbox.js
/**
* Lightbox delle immagini del prodotto (markup in snippets/product-lightbox.liquid, aperto da <product-media>).
*
* <dialog> nativo: focus intrappolato, Esc e pagina inerte sono del browser; il blocco dello scroll è data-scroll-lock.
* Tra un'immagine e l'altra si scorre in modo nativo (scroll-snap); frecce e tasti per chi non può o non vuole trascinare.
*
* Zoom:
* - clic o tocco sull'immagine e pulsante: ingrandisce e riduce;
* - due dita e pinch del trackpad (ctrl + rotella): zoom continuo attorno al punto tra le dita o sotto il puntatore;
* - trascinamento, rotella e frecce: spostano l'immagine ingrandita; + e - cambiano l'ingrandimento.
* Tutto con `scale` e `translate` sull'immagine (compositor). Il pinch usa touchmove, l'unico evento che permette di
* fermare il browser quando le due dita arrivano sopra un'area che scorre; se lo scorrimento è già partito non è più
* annullabile e si lascia finire.
*
* L'immagine vola dalla galleria al suo posto e ritorno. Nel frattempo sotto ha come sfondo la versione già scaricata
* dalla galleria, così non si vede un riquadro vuoto mentre arriva quella grande.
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
	/** @param {HTMLElement} host <product-media>: contiene il template del dialog e i pulsanti [data-media-open] */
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
	/** Immagine della galleria che corrisponde a quella del lightbox. */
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
	/** Chiusura animata; la promise si risolve a dialog chiuso. */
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
	/** Dialog chiuso (anche dal browser senza animazione): stato iniziale e focus sull'immagine vista per ultima. */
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
	/** Finché non arriva l'immagine grande si vede quella della galleria, già scaricata. */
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
	/** L'immagine in volo "si stacca" dalla galleria. */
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
	/** Se la galleria è un carosello si porta al centro l'elemento. Con la griglia, da 990px, non scorre e non cambia nulla. */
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
	/** Centro dell'area dell'immagine: fisso, perché l'immagine a riposo è centrata nella sua slide. */
	stageCenter() {
		return centerOf(this.image.parentElement.getBoundingClientRect());
	}
	/** Lo spostamento si ferma quando il bordo dell'immagine arriva a quello dello schermo. */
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
	/** Zoom che tiene fermo sullo schermo il punto `point`. */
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
	/** Il browser sceglie dallo stesso srcset la versione adatta all'ingrandimento massimo; quella vecchia resta finché non arriva. */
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
	/** La finestra cambia larghezza (rotazione): le misure dello zoom non valgono più, e la slide va riallineata. */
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicHJvZHVjdC1saWdodGJveC5BdGVIeFE3UC5qcyIsIm5hbWVzIjpbImFuaW1hdGUiXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9zY3JpcHRzL3Byb2R1Y3QtbGlnaHRib3guanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXHJcbiAqIExpZ2h0Ym94IGRlbGxlIGltbWFnaW5pIGRlbCBwcm9kb3R0byAobWFya3VwIGluIHNuaXBwZXRzL3Byb2R1Y3QtbGlnaHRib3gubGlxdWlkLCBhcGVydG8gZGEgPHByb2R1Y3QtbWVkaWE+KS5cclxuICpcclxuICogPGRpYWxvZz4gbmF0aXZvOiBmb2N1cyBpbnRyYXBwb2xhdG8sIEVzYyBlIHBhZ2luYSBpbmVydGUgc29ubyBkZWwgYnJvd3NlcjsgaWwgYmxvY2NvIGRlbGxvIHNjcm9sbCDDqCBkYXRhLXNjcm9sbC1sb2NrLlxyXG4gKiBUcmEgdW4naW1tYWdpbmUgZSBsJ2FsdHJhIHNpIHNjb3JyZSBpbiBtb2RvIG5hdGl2byAoc2Nyb2xsLXNuYXApOyBmcmVjY2UgZSB0YXN0aSBwZXIgY2hpIG5vbiBwdcOyIG8gbm9uIHZ1b2xlIHRyYXNjaW5hcmUuXHJcbiAqXHJcbiAqIFpvb206XHJcbiAqIC0gY2xpYyBvIHRvY2NvIHN1bGwnaW1tYWdpbmUgZSBwdWxzYW50ZTogaW5ncmFuZGlzY2UgZSByaWR1Y2U7XHJcbiAqIC0gZHVlIGRpdGEgZSBwaW5jaCBkZWwgdHJhY2twYWQgKGN0cmwgKyByb3RlbGxhKTogem9vbSBjb250aW51byBhdHRvcm5vIGFsIHB1bnRvIHRyYSBsZSBkaXRhIG8gc290dG8gaWwgcHVudGF0b3JlO1xyXG4gKiAtIHRyYXNjaW5hbWVudG8sIHJvdGVsbGEgZSBmcmVjY2U6IHNwb3N0YW5vIGwnaW1tYWdpbmUgaW5ncmFuZGl0YTsgKyBlIC0gY2FtYmlhbm8gbCdpbmdyYW5kaW1lbnRvLlxyXG4gKiBUdXR0byBjb24gYHNjYWxlYCBlIGB0cmFuc2xhdGVgIHN1bGwnaW1tYWdpbmUgKGNvbXBvc2l0b3IpLiBJbCBwaW5jaCB1c2EgdG91Y2htb3ZlLCBsJ3VuaWNvIGV2ZW50byBjaGUgcGVybWV0dGUgZGlcclxuICogZmVybWFyZSBpbCBicm93c2VyIHF1YW5kbyBsZSBkdWUgZGl0YSBhcnJpdmFubyBzb3ByYSB1bidhcmVhIGNoZSBzY29ycmU7IHNlIGxvIHNjb3JyaW1lbnRvIMOoIGdpw6AgcGFydGl0byBub24gw6ggcGnDuVxyXG4gKiBhbm51bGxhYmlsZSBlIHNpIGxhc2NpYSBmaW5pcmUuXHJcbiAqXHJcbiAqIEwnaW1tYWdpbmUgdm9sYSBkYWxsYSBnYWxsZXJpYSBhbCBzdW8gcG9zdG8gZSByaXRvcm5vLiBOZWwgZnJhdHRlbXBvIHNvdHRvIGhhIGNvbWUgc2ZvbmRvIGxhIHZlcnNpb25lIGdpw6Agc2NhcmljYXRhXHJcbiAqIGRhbGxhIGdhbGxlcmlhLCBjb3PDrCBub24gc2kgdmVkZSB1biByaXF1YWRybyB2dW90byBtZW50cmUgYXJyaXZhIHF1ZWxsYSBncmFuZGUuXHJcbiAqL1xyXG5cclxuaW1wb3J0IHsgYW5pbWF0ZSB9IGZyb20gJ21vdGlvbi9taW5pJztcclxuaW1wb3J0IHsgcHJlZmVyc1JlZHVjZWRNb3Rpb24gfSBmcm9tICcuL3JlZHVjZWQtbW90aW9uLmpzJztcclxuaW1wb3J0IHsgd2F0Y2hDZW50ZXJlZEl0ZW0gfSBmcm9tICcuL2NlbnRlcmVkLWl0ZW0uanMnO1xyXG5cclxuY29uc3QgRkxJR0hUID0geyBkdXJhdGlvbjogMC40NSwgZWFzZTogWzAuMjIsIDEsIDAuMzYsIDFdIH07XHJcbmNvbnN0IEZBREUgPSB7IGR1cmF0aW9uOiAwLjI1LCBlYXNlOiAnZWFzZU91dCcgfTtcclxuY29uc3QgWk9PTV9UUkFOU0lUSU9OID0gJ3RyYW5zbGF0ZSAyNTBtcyB2YXIoLS1lYXNlLXRoZW1lKSwgc2NhbGUgMjUwbXMgdmFyKC0tZWFzZS10aGVtZSknO1xyXG5jb25zdCBUT0dHTEVfU0NBTEUgPSAyLjU7IC8vIEluZ3JhbmRpbWVudG8gZGkgdW4gY2xpYywgc2UgbCdpbW1hZ2luZSDDqCBhYmJhc3RhbnphIGdyYW5kZVxyXG5jb25zdCBNSU5fTUFYX1NDQUxFID0gMjsgLy8gQW5jaGUgdW4gb3JpZ2luYWxlIHBpY2NvbG8gc2kgcHXDsiBpbmdyYW5kaXJlIHVuIHBvJ1xyXG5jb25zdCBNQVhfTUFYX1NDQUxFID0gNDtcclxuY29uc3QgU0NBTEVfU1RFUCA9IDEuNTsgLy8gVGFzdGkgKyBlIC1cclxuY29uc3QgV0hFRUxfWk9PTV9TUEVFRCA9IDAuMDE7XHJcbmNvbnN0IFBBTl9TVEVQID0gODA7IC8vIHB4OiB0YXN0aSBmcmVjY2lhIGNvbiBsJ2ltbWFnaW5lIGluZ3JhbmRpdGFcclxuY29uc3QgRFJBR19USFJFU0hPTEQgPSA1OyAvLyBweDogc290dG8gw6ggdW4gY2xpY1xyXG5jb25zdCBNSU5fUElOQ0hfU0NBTEUgPSAxLjA1OyAvLyBTb3R0bywgYWxsYSBmaW5lIGRlbCBwaW5jaCBsJ2ltbWFnaW5lIHRvcm5hIGEgcmlwb3NvXHJcblxyXG5jb25zdCBjbGFtcCA9ICh2YWx1ZSwgbWluLCBtYXgpID0+IE1hdGgubWluKG1heCwgTWF0aC5tYXgobWluLCB2YWx1ZSkpO1xyXG5jb25zdCBjZW50ZXJPZiA9IChyZWN0KSA9PiAoeyB4OiByZWN0LmxlZnQgKyByZWN0LndpZHRoIC8gMiwgeTogcmVjdC50b3AgKyByZWN0LmhlaWdodCAvIDIgfSk7XHJcbmNvbnN0IGRpc3RhbmNlID0gKGEsIGIpID0+IE1hdGguaHlwb3QoYS5jbGllbnRYIC0gYi5jbGllbnRYLCBhLmNsaWVudFkgLSBiLmNsaWVudFkpO1xyXG5jb25zdCBtaWRwb2ludCA9IChhLCBiKSA9PiAoeyB4OiAoYS5jbGllbnRYICsgYi5jbGllbnRYKSAvIDIsIHk6IChhLmNsaWVudFkgKyBiLmNsaWVudFkpIC8gMiB9KTtcclxuY29uc3QgaXNPblNjcmVlbiA9IChyZWN0KSA9PlxyXG4gIHJlY3Qud2lkdGggPiAwICYmIHJlY3QuYm90dG9tID4gMCAmJiByZWN0LnJpZ2h0ID4gMCAmJiByZWN0LnRvcCA8IHdpbmRvdy5pbm5lckhlaWdodCAmJiByZWN0LmxlZnQgPCB3aW5kb3cuaW5uZXJXaWR0aDtcclxuXHJcbi8qKiB0cmFuc2xhdGUgKyBzY2FsZSBjaGUgcG9ydGFubyBpbCByZXR0YW5nb2xvIGBiYXNlYCBzdSBgcmVjdGAuICovXHJcbmZ1bmN0aW9uIGZsaXAoYmFzZSwgcmVjdCkge1xyXG4gIGNvbnN0IGZyb20gPSBjZW50ZXJPZihiYXNlKTtcclxuICBjb25zdCB0byA9IGNlbnRlck9mKHJlY3QpO1xyXG4gIHJldHVybiB7IHRyYW5zbGF0ZTogYCR7dG8ueCAtIGZyb20ueH1weCAke3RvLnkgLSBmcm9tLnl9cHhgLCBzY2FsZTogcmVjdC53aWR0aCAvIGJhc2Uud2lkdGggfTtcclxufVxyXG5cclxuZXhwb3J0IGNsYXNzIFByb2R1Y3RMaWdodGJveCB7XHJcbiAgLyoqIEBwYXJhbSB7SFRNTEVsZW1lbnR9IGhvc3QgPHByb2R1Y3QtbWVkaWE+OiBjb250aWVuZSBpbCB0ZW1wbGF0ZSBkZWwgZGlhbG9nIGUgaSBwdWxzYW50aSBbZGF0YS1tZWRpYS1vcGVuXSAqL1xyXG4gIGNvbnN0cnVjdG9yKGhvc3QpIHtcclxuICAgIHRoaXMuaG9zdCA9IGhvc3Q7XHJcbiAgICBob3N0LmFwcGVuZChob3N0LnF1ZXJ5U2VsZWN0b3IoJ3RlbXBsYXRlW2RhdGEtcHJvZHVjdC1saWdodGJveF0nKS5jb250ZW50LmNsb25lTm9kZSh0cnVlKSk7XHJcblxyXG4gICAgdGhpcy5kaWFsb2cgPSBob3N0LnF1ZXJ5U2VsZWN0b3IoJ2RpYWxvZycpO1xyXG4gICAgdGhpcy5iYWNrZHJvcCA9IHRoaXMuZGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxpZ2h0Ym94LWJhY2tkcm9wXScpO1xyXG4gICAgdGhpcy50cmFjayA9IHRoaXMuZGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxpZ2h0Ym94LXRyYWNrXScpO1xyXG4gICAgdGhpcy5jb250cm9scyA9IEFycmF5LmZyb20odGhpcy5kaWFsb2cucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtbGlnaHRib3gtY29udHJvbHNdJykpO1xyXG4gICAgdGhpcy56b29tQnV0dG9uID0gdGhpcy5kaWFsb2cucXVlcnlTZWxlY3RvcignW2RhdGEtbGlnaHRib3gtem9vbV0nKTtcclxuICAgIHRoaXMucHJldmlvdXNCdXR0b24gPSB0aGlzLmRpYWxvZy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1saWdodGJveC1wcmV2aW91c10nKTtcclxuICAgIHRoaXMubmV4dEJ1dHRvbiA9IHRoaXMuZGlhbG9nLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxpZ2h0Ym94LW5leHRdJyk7XHJcbiAgICB0aGlzLmluZGV4TGFiZWwgPSB0aGlzLmRpYWxvZy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1saWdodGJveC1pbmRleF0nKTtcclxuICAgIHRoaXMuc2xpZGVzID0gQXJyYXkuZnJvbSh0aGlzLnRyYWNrLmNoaWxkcmVuKTtcclxuICAgIHRoaXMuaW1hZ2VzID0gdGhpcy5zbGlkZXMubWFwKChzbGlkZSkgPT4gc2xpZGUucXVlcnlTZWxlY3RvcignaW1nJykpO1xyXG5cclxuICAgIHRoaXMuaW5kZXggPSAwO1xyXG4gICAgdGhpcy56b29tID0geyBzY2FsZTogMSwgeDogMCwgeTogMCB9O1xyXG4gICAgdGhpcy53aWR0aCA9IHdpbmRvdy5pbm5lcldpZHRoO1xyXG5cclxuICAgIHRoaXMuYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XHJcbiAgICBjb25zdCB7IHNpZ25hbCB9ID0gdGhpcy5hYm9ydDtcclxuICAgIHRoaXMuZGlhbG9nLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMuZGlhbG9nLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5ZG93biwgeyBzaWduYWwgfSk7XHJcbiAgICAvLyBFc2M6IGNoaXVzdXJhIGFuaW1hdGEgaW52ZWNlIGRpIHF1ZWxsYSBpbW1lZGlhdGEgZGVsIGJyb3dzZXJcclxuICAgIHRoaXMuZGlhbG9nLmFkZEV2ZW50TGlzdGVuZXIoJ2NhbmNlbCcsIHRoaXMub25DYW5jZWwsIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy5kaWFsb2cuYWRkRXZlbnRMaXN0ZW5lcignY2xvc2UnLCB0aGlzLm9uQ2xvc2VkLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLm9uUG9pbnRlckRvd24sIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy50cmFjay5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMub25Qb2ludGVyTW92ZSwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHRoaXMub25Qb2ludGVyRW5kLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIHRoaXMub25Qb2ludGVyRW5kLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigndG91Y2hzdGFydCcsIHRoaXMub25Ub3VjaFN0YXJ0LCB7IHNpZ25hbCwgcGFzc2l2ZTogdHJ1ZSB9KTtcclxuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcigndG91Y2htb3ZlJywgdGhpcy5vblRvdWNoTW92ZSwgeyBzaWduYWwsIHBhc3NpdmU6IGZhbHNlIH0pO1xyXG4gICAgdGhpcy50cmFjay5hZGRFdmVudExpc3RlbmVyKCd0b3VjaGVuZCcsIHRoaXMub25Ub3VjaEVuZCwgeyBzaWduYWwsIHBhc3NpdmU6IHRydWUgfSk7XHJcbiAgICB0aGlzLnRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoY2FuY2VsJywgdGhpcy5vblRvdWNoRW5kLCB7IHNpZ25hbCwgcGFzc2l2ZTogdHJ1ZSB9KTtcclxuICAgIHRoaXMudHJhY2suYWRkRXZlbnRMaXN0ZW5lcignd2hlZWwnLCB0aGlzLm9uV2hlZWwsIHsgc2lnbmFsLCBwYXNzaXZlOiBmYWxzZSB9KTtcclxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplLCB7IHNpZ25hbCB9KTtcclxuXHJcbiAgICB0aGlzLnNsaWRlT2JzZXJ2ZXIgPSB3YXRjaENlbnRlcmVkSXRlbSh0aGlzLnRyYWNrLCAoaW5kZXgpID0+IHRoaXMuc2V0SW5kZXgoaW5kZXgpKTtcclxuICB9XHJcblxyXG4gIGRlc3Ryb3koKSB7XHJcbiAgICB0aGlzLmFib3J0LmFib3J0KCk7XHJcbiAgICB0aGlzLnNsaWRlT2JzZXJ2ZXIuZGlzY29ubmVjdCgpO1xyXG4gICAgaWYgKHRoaXMuZGlhbG9nLm9wZW4pIHRoaXMuZGlhbG9nLmNsb3NlKCk7XHJcbiAgICB0aGlzLnNob3dPcmlnaW4oKTtcclxuICAgIHRoaXMuZGlhbG9nLnJlbW92ZSgpO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBBcGVydHVyYSBlIGNoaXVzdXJhICovXHJcblxyXG4gIGdldCBpbWFnZSgpIHtcclxuICAgIHJldHVybiB0aGlzLmltYWdlc1t0aGlzLmluZGV4XTtcclxuICB9XHJcblxyXG4gIC8qKiBJbW1hZ2luZSBkZWxsYSBnYWxsZXJpYSBjaGUgY29ycmlzcG9uZGUgYSBxdWVsbGEgZGVsIGxpZ2h0Ym94LiAqL1xyXG4gIG9yaWdpbk9mKGluZGV4KSB7XHJcbiAgICByZXR1cm4gdGhpcy50cmlnZ2VyT2YoaW5kZXgpPy5wYXJlbnRFbGVtZW50LnF1ZXJ5U2VsZWN0b3IoJ2ltZycpID8/IG51bGw7XHJcbiAgfVxyXG5cclxuICB0cmlnZ2VyT2YoaW5kZXgpIHtcclxuICAgIHJldHVybiB0aGlzLmhvc3QucXVlcnlTZWxlY3RvcihgW2RhdGEtbWVkaWEtb3Blbj1cIiR7aW5kZXh9XCJdYCk7XHJcbiAgfVxyXG5cclxuICBvcGVuKGluZGV4KSB7XHJcbiAgICBpZiAodGhpcy5kaWFsb2cub3BlbikgcmV0dXJuO1xyXG4gICAgY29uc3Qgb3JpZ2luID0gdGhpcy5vcmlnaW5PZihpbmRleCk7XHJcbiAgICBjb25zdCBmcm9tID0gb3JpZ2luPy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcclxuXHJcbiAgICB0aGlzLmRpYWxvZy5zaG93TW9kYWwoKTtcclxuICAgIHRoaXMudHJhY2suc2Nyb2xsVG8oeyBsZWZ0OiB0aGlzLnNsaWRlc1tpbmRleF0ub2Zmc2V0TGVmdCwgYmVoYXZpb3I6ICdpbnN0YW50JyB9KTtcclxuICAgIHRoaXMuc2V0SW5kZXgoaW5kZXgpO1xyXG4gICAgdGhpcy5wcmVwYXJlSW1hZ2Uob3JpZ2luKTtcclxuXHJcbiAgICBpZiAocHJlZmVyc1JlZHVjZWRNb3Rpb24oKSkgcmV0dXJuO1xyXG4gICAgYW5pbWF0ZSh0aGlzLmJhY2tkcm9wLCB7IG9wYWNpdHk6IFswLCAxXSB9LCBGQURFKTtcclxuICAgIHRoaXMuY29udHJvbHMuZm9yRWFjaCgoZWxlbWVudCkgPT4gYW5pbWF0ZShlbGVtZW50LCB7IG9wYWNpdHk6IFswLCAxXSB9LCB7IC4uLkZBREUsIGRlbGF5OiAwLjE1IH0pKTtcclxuXHJcbiAgICBjb25zdCBpbWFnZSA9IHRoaXMuaW1hZ2U7XHJcbiAgICBpZiAoIWZyb20gfHwgIWlzT25TY3JlZW4oZnJvbSkpIHtcclxuICAgICAgYW5pbWF0ZShpbWFnZSwgeyBvcGFjaXR5OiBbMCwgMV0sIHNjYWxlOiBbMC45NiwgMV0gfSwgRkFERSk7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuICAgIHRoaXMuaGlkZU9yaWdpbihvcmlnaW4pO1xyXG4gICAgY29uc3QgYmFzZSA9IGltYWdlLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xyXG4gICAgY29uc3Qgc3RhcnQgPSBmbGlwKGJhc2UsIGZyb20pO1xyXG4gICAgYW5pbWF0ZShcclxuICAgICAgaW1hZ2UsXHJcbiAgICAgIHtcclxuICAgICAgICB0cmFuc2xhdGU6IFtzdGFydC50cmFuc2xhdGUsICcwcHggMHB4J10sXHJcbiAgICAgICAgc2NhbGU6IFtzdGFydC5zY2FsZSwgMV0sXHJcbiAgICAgICAgYm9yZGVyUmFkaXVzOiBbYCR7dGhpcy5yYWRpdXNPZihvcmlnaW4pIC8gc3RhcnQuc2NhbGV9cHhgLCAnMHB4J10sXHJcbiAgICAgIH0sXHJcbiAgICAgIEZMSUdIVCxcclxuICAgICk7XHJcbiAgfVxyXG5cclxuICAvKiogQ2hpdXN1cmEgYW5pbWF0YTsgbGEgcHJvbWlzZSBzaSByaXNvbHZlIGEgZGlhbG9nIGNoaXVzby4gKi9cclxuICBjbG9zZSgpIHtcclxuICAgIGlmICghdGhpcy5kaWFsb2cub3BlbikgcmV0dXJuIFByb21pc2UucmVzb2x2ZSgpO1xyXG4gICAgdGhpcy5jbG9zaW5nID8/PSB0aGlzLmFuaW1hdGVDbG9zZSgpXHJcbiAgICAgIC5jYXRjaCgoKSA9PiB7fSlcclxuICAgICAgLnRoZW4oKCkgPT4gdGhpcy5kaWFsb2cuY2xvc2UoKSk7XHJcbiAgICByZXR1cm4gdGhpcy5jbG9zaW5nO1xyXG4gIH1cclxuXHJcbiAgYXN5bmMgYW5pbWF0ZUNsb3NlKCkge1xyXG4gICAgLy8gSWwgY2Fyb3NlbGxvIG1vYmlsZSB0b3JuYSBzdWxsJ2ltbWFnaW5lIGNoZSBzaSBzdGF2YSBndWFyZGFuZG8sIGFuY2hlIHNlbnphIGFuaW1hemlvbmlcclxuICAgIGNvbnN0IG9yaWdpbiA9IHRoaXMub3JpZ2luT2YodGhpcy5pbmRleCk7XHJcbiAgICB0aGlzLmFsaWduQ2Fyb3VzZWwob3JpZ2luKTtcclxuICAgIGlmIChwcmVmZXJzUmVkdWNlZE1vdGlvbigpKSByZXR1cm47XHJcbiAgICAvLyBRdWVsbGEgZGEgY3VpIHNpIGVyYSBwYXJ0aXRpIHRvcm5hIHZpc2liaWxlOiBkdXJhbnRlIGxhIGNoaXVzdXJhIGxhIHBhZ2luYSBzaSByaXZlZGVcclxuICAgIHRoaXMuc2hvd09yaWdpbigpO1xyXG5cclxuICAgIGNvbnN0IGltYWdlID0gdGhpcy5pbWFnZTtcclxuICAgIGNvbnN0IGN1cnJlbnQgPSBpbWFnZS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcclxuICAgIGltYWdlLmdldEFuaW1hdGlvbnMoKS5mb3JFYWNoKChhbmltYXRpb24pID0+IGFuaW1hdGlvbi5jYW5jZWwoKSk7XHJcbiAgICB0aGlzLnpvb20gPSB7IHNjYWxlOiAxLCB4OiAwLCB5OiAwIH07XHJcbiAgICB0aGlzLmFwcGx5Wm9vbSgpO1xyXG4gICAgY29uc3QgYmFzZSA9IGltYWdlLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xyXG5cclxuICAgIGNvbnN0IGFuaW1hdGlvbnMgPSBbXHJcbiAgICAgIGFuaW1hdGUodGhpcy5iYWNrZHJvcCwgeyBvcGFjaXR5OiAwIH0sIEZBREUpLFxyXG4gICAgICAuLi50aGlzLmNvbnRyb2xzLm1hcCgoZWxlbWVudCkgPT4gYW5pbWF0ZShlbGVtZW50LCB7IG9wYWNpdHk6IDAgfSwgeyAuLi5GQURFLCBkdXJhdGlvbjogMC4xMiB9KSksXHJcbiAgICBdO1xyXG4gICAgY29uc3QgdG8gPSBvcmlnaW4/LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xyXG4gICAgY29uc3Qgc3RhcnQgPSBmbGlwKGJhc2UsIGN1cnJlbnQpO1xyXG5cclxuICAgIGlmICh0byAmJiBpc09uU2NyZWVuKHRvKSkge1xyXG4gICAgICB0aGlzLmhpZGVPcmlnaW4ob3JpZ2luKTtcclxuICAgICAgY29uc3QgZW5kID0gZmxpcChiYXNlLCB0byk7XHJcbiAgICAgIGFuaW1hdGlvbnMucHVzaChcclxuICAgICAgICBhbmltYXRlKFxyXG4gICAgICAgICAgaW1hZ2UsXHJcbiAgICAgICAgICB7XHJcbiAgICAgICAgICAgIHRyYW5zbGF0ZTogW3N0YXJ0LnRyYW5zbGF0ZSwgZW5kLnRyYW5zbGF0ZV0sXHJcbiAgICAgICAgICAgIHNjYWxlOiBbc3RhcnQuc2NhbGUsIGVuZC5zY2FsZV0sXHJcbiAgICAgICAgICAgIGJvcmRlclJhZGl1czogWycwcHgnLCBgJHt0aGlzLnJhZGl1c09mKG9yaWdpbikgLyBlbmQuc2NhbGV9cHhgXSxcclxuICAgICAgICAgIH0sXHJcbiAgICAgICAgICBGTElHSFQsXHJcbiAgICAgICAgKSxcclxuICAgICAgKTtcclxuICAgIH0gZWxzZSB7XHJcbiAgICAgIGFuaW1hdGlvbnMucHVzaChhbmltYXRlKGltYWdlLCB7IG9wYWNpdHk6IDAsIHRyYW5zbGF0ZTogW3N0YXJ0LnRyYW5zbGF0ZSwgc3RhcnQudHJhbnNsYXRlXSwgc2NhbGU6IFtzdGFydC5zY2FsZSwgc3RhcnQuc2NhbGUgKiAwLjk2XSB9LCBGQURFKSk7XHJcbiAgICB9XHJcbiAgICBhd2FpdCBQcm9taXNlLmFsbChhbmltYXRpb25zKTtcclxuICB9XHJcblxyXG4gIC8qKiBEaWFsb2cgY2hpdXNvIChhbmNoZSBkYWwgYnJvd3NlciBzZW56YSBhbmltYXppb25lKTogc3RhdG8gaW5pemlhbGUgZSBmb2N1cyBzdWxsJ2ltbWFnaW5lIHZpc3RhIHBlciB1bHRpbWEuICovXHJcbiAgb25DbG9zZWQgPSAoKSA9PiB7XHJcbiAgICB0aGlzLmNsb3NpbmcgPSBudWxsO1xyXG4gICAgdGhpcy56b29tID0geyBzY2FsZTogMSwgeDogMCwgeTogMCB9O1xyXG4gICAgdGhpcy5kaWFsb2cucmVtb3ZlQXR0cmlidXRlKCdkYXRhLXpvb21lZCcpO1xyXG4gICAgdGhpcy56b29tQnV0dG9uLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgJ2ZhbHNlJyk7XHJcbiAgICBmb3IgKGNvbnN0IGVsZW1lbnQgb2YgW3RoaXMuYmFja2Ryb3AsIC4uLnRoaXMuY29udHJvbHMsIC4uLnRoaXMuaW1hZ2VzXSkge1xyXG4gICAgICBlbGVtZW50LmdldEFuaW1hdGlvbnMoKS5mb3JFYWNoKChhbmltYXRpb24pID0+IGFuaW1hdGlvbi5jYW5jZWwoKSk7XHJcbiAgICAgIGVsZW1lbnQuc3R5bGUub3BhY2l0eSA9ICcnO1xyXG4gICAgfVxyXG4gICAgZm9yIChjb25zdCBpbWFnZSBvZiB0aGlzLmltYWdlcykge1xyXG4gICAgICBmb3IgKGNvbnN0IHByb3BlcnR5IG9mIFsndHJhbnNsYXRlJywgJ3NjYWxlJywgJ3RyYW5zaXRpb24nLCAnYm9yZGVyUmFkaXVzJywgJ2JhY2tncm91bmRJbWFnZScsICdiYWNrZ3JvdW5kU2l6ZSddKSB7XHJcbiAgICAgICAgaW1hZ2Uuc3R5bGVbcHJvcGVydHldID0gJyc7XHJcbiAgICAgIH1cclxuICAgIH1cclxuICAgIHRoaXMuc2hvd09yaWdpbigpO1xyXG4gICAgdGhpcy50cmlnZ2VyT2YodGhpcy5pbmRleCk/LmZvY3VzKHsgcHJldmVudFNjcm9sbDogdHJ1ZSB9KTtcclxuICB9O1xyXG5cclxuICAvKiogRmluY2jDqSBub24gYXJyaXZhIGwnaW1tYWdpbmUgZ3JhbmRlIHNpIHZlZGUgcXVlbGxhIGRlbGxhIGdhbGxlcmlhLCBnacOgIHNjYXJpY2F0YS4gKi9cclxuICBwcmVwYXJlSW1hZ2Uob3JpZ2luKSB7XHJcbiAgICBjb25zdCBpbWFnZSA9IHRoaXMuaW1hZ2U7XHJcbiAgICBpbWFnZS5sb2FkaW5nID0gJ2VhZ2VyJztcclxuICAgIGlmICghb3JpZ2luIHx8IGltYWdlLmNvbXBsZXRlKSByZXR1cm47XHJcbiAgICBpbWFnZS5zdHlsZS5iYWNrZ3JvdW5kSW1hZ2UgPSBgdXJsKFwiJHtvcmlnaW4uY3VycmVudFNyYyB8fCBvcmlnaW4uc3JjfVwiKWA7XHJcbiAgICBpbWFnZS5zdHlsZS5iYWNrZ3JvdW5kU2l6ZSA9ICcxMDAlIDEwMCUnO1xyXG4gICAgaW1hZ2UuYWRkRXZlbnRMaXN0ZW5lcihcclxuICAgICAgJ2xvYWQnLFxyXG4gICAgICAoKSA9PiB7XHJcbiAgICAgICAgaW1hZ2Uuc3R5bGUuYmFja2dyb3VuZEltYWdlID0gJyc7XHJcbiAgICAgICAgaW1hZ2Uuc3R5bGUuYmFja2dyb3VuZFNpemUgPSAnJztcclxuICAgICAgfSxcclxuICAgICAgeyBvbmNlOiB0cnVlLCBzaWduYWw6IHRoaXMuYWJvcnQuc2lnbmFsIH0sXHJcbiAgICApO1xyXG4gIH1cclxuXHJcbiAgLyoqIEwnaW1tYWdpbmUgaW4gdm9sbyBcInNpIHN0YWNjYVwiIGRhbGxhIGdhbGxlcmlhLiAqL1xyXG4gIGhpZGVPcmlnaW4ob3JpZ2luKSB7XHJcbiAgICB0aGlzLnNob3dPcmlnaW4oKTtcclxuICAgIG9yaWdpbi5zdHlsZS52aXNpYmlsaXR5ID0gJ2hpZGRlbic7XHJcbiAgICB0aGlzLmhpZGRlbk9yaWdpbiA9IG9yaWdpbjtcclxuICB9XHJcblxyXG4gIHNob3dPcmlnaW4oKSB7XHJcbiAgICBpZiAodGhpcy5oaWRkZW5PcmlnaW4pIHRoaXMuaGlkZGVuT3JpZ2luLnN0eWxlLnZpc2liaWxpdHkgPSAnJztcclxuICAgIHRoaXMuaGlkZGVuT3JpZ2luID0gbnVsbDtcclxuICB9XHJcblxyXG4gIHJhZGl1c09mKG9yaWdpbikge1xyXG4gICAgcmV0dXJuIHBhcnNlRmxvYXQoZ2V0Q29tcHV0ZWRTdHlsZShvcmlnaW4ucGFyZW50RWxlbWVudCkuYm9yZGVyVG9wTGVmdFJhZGl1cykgfHwgMDtcclxuICB9XHJcblxyXG4gIC8qKiBTZSBsYSBnYWxsZXJpYSDDqCB1biBjYXJvc2VsbG8gc2kgcG9ydGEgYWwgY2VudHJvIGwnZWxlbWVudG8uIENvbiBsYSBncmlnbGlhLCBkYSA5OTBweCwgbm9uIHNjb3JyZSBlIG5vbiBjYW1iaWEgbnVsbGEuICovXHJcbiAgYWxpZ25DYXJvdXNlbChvcmlnaW4pIHtcclxuICAgIGNvbnN0IGl0ZW0gPSBvcmlnaW4/LmNsb3Nlc3QoJ2xpJyk7XHJcbiAgICBjb25zdCBsaXN0ID0gaXRlbT8ucGFyZW50RWxlbWVudDtcclxuICAgIGlmICghbGlzdCkgcmV0dXJuO1xyXG4gICAgY29uc3Qgb2Zmc2V0ID0gY2VudGVyT2YoaXRlbS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKSkueCAtIGNlbnRlck9mKGxpc3QuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkpLng7XHJcbiAgICAvLyBzY3JvbGxUbywgbm9uIHNjcm9sbEJ5OiBjb24gbG8gc25hcCBvYmJsaWdhdG9yaW8gdW5vIHNjb3JyaW1lbnRvIHJlbGF0aXZvIGFnZ2FuY2lhIGxvIHNuYXAgc3VjY2Vzc2l2byBuZWxsYSBzdWFcclxuICAgIC8vIGRpcmV6aW9uZSBhbmNoZSBwZXIgbWV6em8gcGl4ZWwuIENvbiBsYSBzZWNvbmRhIGRpIHRyZSBpbW1hZ2luaSAoY2VudHJvIGEgKzAsNXB4KSBzaSB0b3JuYXZhIHN1bGxhIHRlcnphXHJcbiAgICAvLyAoc2VnbmFsYXRvIGRhbGwndXRlbnRlLCBtaXN1cmF0byBpbCAyMDI2LTExLTExKTsgdW5vIHNjb3JyaW1lbnRvIGFzc29sdXRvIGFnZ2FuY2lhIGxvIHNuYXAgcGnDuSB2aWNpbm9cclxuICAgIGxpc3Quc2Nyb2xsVG8oeyBsZWZ0OiBsaXN0LnNjcm9sbExlZnQgKyBvZmZzZXQsIGJlaGF2aW9yOiAnaW5zdGFudCcgfSk7XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBOYXZpZ2F6aW9uZSAqL1xyXG5cclxuICBzZXRJbmRleChpbmRleCkge1xyXG4gICAgaWYgKGluZGV4ICE9PSB0aGlzLmluZGV4KSB0aGlzLnJlc2V0Wm9vbSh0aGlzLmltYWdlKTtcclxuICAgIHRoaXMuaW5kZXggPSBpbmRleDtcclxuICAgIGlmICh0aGlzLmluZGV4TGFiZWwpIHRoaXMuaW5kZXhMYWJlbC50ZXh0Q29udGVudCA9IFN0cmluZyhpbmRleCArIDEpO1xyXG4gICAgdGhpcy5wcmV2aW91c0J1dHRvbj8uc2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJywgU3RyaW5nKGluZGV4ID09PSAwKSk7XHJcbiAgICB0aGlzLm5leHRCdXR0b24/LnNldEF0dHJpYnV0ZSgnYXJpYS1kaXNhYmxlZCcsIFN0cmluZyhpbmRleCA9PT0gdGhpcy5zbGlkZXMubGVuZ3RoIC0gMSkpO1xyXG4gICAgLy8gTGUgdmljaW5lIHNvbm8gcHJvbnRlIHByaW1hIGRpIGFycml2YXJjaVxyXG4gICAgZm9yIChjb25zdCBuZWlnaGJvdXIgb2YgW3RoaXMuaW1hZ2VzW2luZGV4IC0gMV0sIHRoaXMuaW1hZ2VzW2luZGV4ICsgMV1dKSB7XHJcbiAgICAgIGlmIChuZWlnaGJvdXIpIG5laWdoYm91ci5sb2FkaW5nID0gJ2VhZ2VyJztcclxuICAgIH1cclxuICB9XHJcblxyXG4gIC8qKiBhcmlhLWRpc2FibGVkIGUgbm9uIGRpc2FibGVkOiBpbCBwdWxzYW50ZSBhcnJpdmF0byBhbCBsaW1pdGUgbm9uIHBlcmRlIGlsIGZvY3VzLiAqL1xyXG4gIGdvKGRpcmVjdGlvbikge1xyXG4gICAgY29uc3QgaW5kZXggPSB0aGlzLmluZGV4ICsgZGlyZWN0aW9uO1xyXG4gICAgaWYgKGluZGV4IDwgMCB8fCBpbmRleCA+PSB0aGlzLnNsaWRlcy5sZW5ndGgpIHJldHVybjtcclxuICAgIHRoaXMucmVzZXRab29tKCk7XHJcbiAgICB0aGlzLnRyYWNrLnNjcm9sbFRvKHsgbGVmdDogdGhpcy5zbGlkZXNbaW5kZXhdLm9mZnNldExlZnQsIGJlaGF2aW9yOiBwcmVmZXJzUmVkdWNlZE1vdGlvbigpID8gJ2luc3RhbnQnIDogJ3Ntb290aCcgfSk7XHJcbiAgICB0aGlzLnNldEluZGV4KGluZGV4KTtcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBab29tICovXHJcblxyXG4gIG1heFNjYWxlKGltYWdlID0gdGhpcy5pbWFnZSkge1xyXG4gICAgcmV0dXJuIGNsYW1wKE51bWJlcihpbWFnZS5nZXRBdHRyaWJ1dGUoJ3dpZHRoJykpIC8gaW1hZ2Uub2Zmc2V0V2lkdGgsIE1JTl9NQVhfU0NBTEUsIE1BWF9NQVhfU0NBTEUpO1xyXG4gIH1cclxuXHJcbiAgLyoqIENlbnRybyBkZWxsJ2FyZWEgZGVsbCdpbW1hZ2luZTogZmlzc28sIHBlcmNow6kgbCdpbW1hZ2luZSBhIHJpcG9zbyDDqCBjZW50cmF0YSBuZWxsYSBzdWEgc2xpZGUuICovXHJcbiAgc3RhZ2VDZW50ZXIoKSB7XHJcbiAgICByZXR1cm4gY2VudGVyT2YodGhpcy5pbWFnZS5wYXJlbnRFbGVtZW50LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpKTtcclxuICB9XHJcblxyXG4gIC8qKiBMbyBzcG9zdGFtZW50byBzaSBmZXJtYSBxdWFuZG8gaWwgYm9yZG8gZGVsbCdpbW1hZ2luZSBhcnJpdmEgYSBxdWVsbG8gZGVsbG8gc2NoZXJtby4gKi9cclxuICBib3VuZGVkKHNjYWxlLCB4LCB5KSB7XHJcbiAgICBjb25zdCBpbWFnZSA9IHRoaXMuaW1hZ2U7XHJcbiAgICBjb25zdCBzbGlkZSA9IGltYWdlLnBhcmVudEVsZW1lbnQ7XHJcbiAgICBjb25zdCBsaW1pdFggPSBNYXRoLm1heCgwLCAoaW1hZ2Uub2Zmc2V0V2lkdGggKiBzY2FsZSAtIHNsaWRlLmNsaWVudFdpZHRoKSAvIDIpO1xyXG4gICAgY29uc3QgbGltaXRZID0gTWF0aC5tYXgoMCwgKGltYWdlLm9mZnNldEhlaWdodCAqIHNjYWxlIC0gc2xpZGUuY2xpZW50SGVpZ2h0KSAvIDIpO1xyXG4gICAgcmV0dXJuIHsgc2NhbGUsIHg6IGNsYW1wKHgsIC1saW1pdFgsIGxpbWl0WCksIHk6IGNsYW1wKHksIC1saW1pdFksIGxpbWl0WSkgfTtcclxuICB9XHJcblxyXG4gIC8qKiBab29tIGNoZSB0aWVuZSBmZXJtbyBzdWxsbyBzY2hlcm1vIGlsIHB1bnRvIGBwb2ludGAuICovXHJcbiAgem9vbVRvKHNjYWxlLCBwb2ludCA9IHRoaXMuc3RhZ2VDZW50ZXIoKSwgYW5pbWF0ZWQgPSBmYWxzZSkge1xyXG4gICAgY29uc3QgbmV4dCA9IGNsYW1wKHNjYWxlLCAxLCB0aGlzLm1heFNjYWxlKCkpO1xyXG4gICAgY29uc3QgY2VudGVyID0gdGhpcy5zdGFnZUNlbnRlcigpO1xyXG4gICAgY29uc3QgcmF0aW8gPSBuZXh0IC8gdGhpcy56b29tLnNjYWxlO1xyXG4gICAgdGhpcy56b29tID0gdGhpcy5ib3VuZGVkKFxyXG4gICAgICBuZXh0LFxyXG4gICAgICBwb2ludC54IC0gY2VudGVyLnggLSAocG9pbnQueCAtIGNlbnRlci54IC0gdGhpcy56b29tLngpICogcmF0aW8sXHJcbiAgICAgIHBvaW50LnkgLSBjZW50ZXIueSAtIChwb2ludC55IC0gY2VudGVyLnkgLSB0aGlzLnpvb20ueSkgKiByYXRpbyxcclxuICAgICk7XHJcbiAgICBpZiAobmV4dCA+IDEpIHRoaXMuc2hhcnBlbigpO1xyXG4gICAgdGhpcy5hcHBseVpvb20oYW5pbWF0ZWQpO1xyXG4gIH1cclxuXHJcbiAgcGFuQnkoZHgsIGR5KSB7XHJcbiAgICB0aGlzLnpvb20gPSB0aGlzLmJvdW5kZWQodGhpcy56b29tLnNjYWxlLCB0aGlzLnpvb20ueCArIGR4LCB0aGlzLnpvb20ueSArIGR5KTtcclxuICAgIHRoaXMuYXBwbHlab29tKCk7XHJcbiAgfVxyXG5cclxuICByZXNldFpvb20oaW1hZ2UgPSB0aGlzLmltYWdlLCBhbmltYXRlZCA9IGZhbHNlKSB7XHJcbiAgICBpZiAodGhpcy56b29tLnNjYWxlID09PSAxKSByZXR1cm47XHJcbiAgICB0aGlzLnpvb20gPSB7IHNjYWxlOiAxLCB4OiAwLCB5OiAwIH07XHJcbiAgICB0aGlzLmFwcGx5Wm9vbShhbmltYXRlZCwgaW1hZ2UpO1xyXG4gIH1cclxuXHJcbiAgdG9nZ2xlWm9vbShwb2ludCkge1xyXG4gICAgaWYgKHRoaXMuem9vbS5zY2FsZSA+IDEpIHRoaXMucmVzZXRab29tKHRoaXMuaW1hZ2UsIHRydWUpO1xyXG4gICAgZWxzZSB0aGlzLnpvb21UbyhNYXRoLm1pbihUT0dHTEVfU0NBTEUsIHRoaXMubWF4U2NhbGUoKSksIHBvaW50LCB0cnVlKTtcclxuICB9XHJcblxyXG4gIGFwcGx5Wm9vbShhbmltYXRlZCA9IGZhbHNlLCBpbWFnZSA9IHRoaXMuaW1hZ2UpIHtcclxuICAgIGNvbnN0IHsgc2NhbGUsIHgsIHkgfSA9IHRoaXMuem9vbTtcclxuICAgIGltYWdlLnN0eWxlLnRyYW5zaXRpb24gPSBhbmltYXRlZCAmJiAhcHJlZmVyc1JlZHVjZWRNb3Rpb24oKSA/IFpPT01fVFJBTlNJVElPTiA6ICdub25lJztcclxuICAgIGltYWdlLnN0eWxlLnRyYW5zbGF0ZSA9IGAke3h9cHggJHt5fXB4YDtcclxuICAgIGltYWdlLnN0eWxlLnNjYWxlID0gU3RyaW5nKHNjYWxlKTtcclxuICAgIHRoaXMuZGlhbG9nLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS16b29tZWQnLCBzY2FsZSA+IDEpO1xyXG4gICAgdGhpcy56b29tQnV0dG9uLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKHNjYWxlID4gMSkpO1xyXG4gIH1cclxuXHJcbiAgLyoqIElsIGJyb3dzZXIgc2NlZ2xpZSBkYWxsbyBzdGVzc28gc3Jjc2V0IGxhIHZlcnNpb25lIGFkYXR0YSBhbGwnaW5ncmFuZGltZW50byBtYXNzaW1vOyBxdWVsbGEgdmVjY2hpYSByZXN0YSBmaW5jaMOpIG5vbiBhcnJpdmEuICovXHJcbiAgc2hhcnBlbigpIHtcclxuICAgIGNvbnN0IGltYWdlID0gdGhpcy5pbWFnZTtcclxuICAgIGlmIChpbWFnZS5kYXRhc2V0LnNoYXJwICE9PSB1bmRlZmluZWQpIHJldHVybjtcclxuICAgIGltYWdlLmRhdGFzZXQuc2hhcnAgPSAnJztcclxuICAgIGltYWdlLnNpemVzID0gYCR7TWF0aC5jZWlsKGltYWdlLm9mZnNldFdpZHRoICogdGhpcy5tYXhTY2FsZSgpKX1weGA7XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEV2ZW50aSAqL1xyXG5cclxuICBvbkNhbmNlbCA9IChldmVudCkgPT4ge1xyXG4gICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcclxuICAgIHRoaXMuY2xvc2UoKTtcclxuICB9O1xyXG5cclxuICBvbkNsaWNrID0gKGV2ZW50KSA9PiB7XHJcbiAgICBjb25zdCBidXR0b24gPSBldmVudC50YXJnZXQuY2xvc2VzdCgnYnV0dG9uJyk7XHJcbiAgICBpZiAoYnV0dG9uKSB7XHJcbiAgICAgIGlmIChidXR0b24gPT09IHRoaXMuem9vbUJ1dHRvbikgdGhpcy50b2dnbGVab29tKCk7XHJcbiAgICAgIGVsc2UgaWYgKGJ1dHRvbi5tYXRjaGVzKCdbZGF0YS1saWdodGJveC1jbG9zZV0nKSkgdGhpcy5jbG9zZSgpO1xyXG4gICAgICBlbHNlIGlmIChidXR0b24gPT09IHRoaXMucHJldmlvdXNCdXR0b24pIHRoaXMuZ28oLTEpO1xyXG4gICAgICBlbHNlIGlmIChidXR0b24gPT09IHRoaXMubmV4dEJ1dHRvbikgdGhpcy5nbygxKTtcclxuICAgICAgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgaWYgKHRoaXMuZHJhZ2dlZCkge1xyXG4gICAgICB0aGlzLmRyYWdnZWQgPSBmYWxzZTtcclxuICAgICAgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgaWYgKGV2ZW50LnRhcmdldCA9PT0gdGhpcy5pbWFnZSkgdGhpcy50b2dnbGVab29tKHsgeDogZXZlbnQuY2xpZW50WCwgeTogZXZlbnQuY2xpZW50WSB9KTtcclxuICAgIGVsc2UgaWYgKHRoaXMuem9vbS5zY2FsZSA+IDEpIHRoaXMucmVzZXRab29tKHRoaXMuaW1hZ2UsIHRydWUpO1xyXG4gICAgZWxzZSBpZiAodGhpcy50cmFjay5jb250YWlucyhldmVudC50YXJnZXQpKSB0aGlzLmNsb3NlKCk7XHJcbiAgfTtcclxuXHJcbiAgb25LZXlkb3duID0gKGV2ZW50KSA9PiB7XHJcbiAgICBjb25zdCB6b29tZWQgPSB0aGlzLnpvb20uc2NhbGUgPiAxO1xyXG4gICAgc3dpdGNoIChldmVudC5rZXkpIHtcclxuICAgICAgY2FzZSAnQXJyb3dMZWZ0JzpcclxuICAgICAgICBpZiAoem9vbWVkKSB0aGlzLnBhbkJ5KFBBTl9TVEVQLCAwKTtcclxuICAgICAgICBlbHNlIHRoaXMuZ28oLTEpO1xyXG4gICAgICAgIGJyZWFrO1xyXG4gICAgICBjYXNlICdBcnJvd1JpZ2h0JzpcclxuICAgICAgICBpZiAoem9vbWVkKSB0aGlzLnBhbkJ5KC1QQU5fU1RFUCwgMCk7XHJcbiAgICAgICAgZWxzZSB0aGlzLmdvKDEpO1xyXG4gICAgICAgIGJyZWFrO1xyXG4gICAgICBjYXNlICdBcnJvd1VwJzpcclxuICAgICAgICBpZiAoem9vbWVkKSB0aGlzLnBhbkJ5KDAsIFBBTl9TVEVQKTtcclxuICAgICAgICBicmVhaztcclxuICAgICAgY2FzZSAnQXJyb3dEb3duJzpcclxuICAgICAgICBpZiAoem9vbWVkKSB0aGlzLnBhbkJ5KDAsIC1QQU5fU1RFUCk7XHJcbiAgICAgICAgYnJlYWs7XHJcbiAgICAgIGNhc2UgJysnOlxyXG4gICAgICBjYXNlICc9JzpcclxuICAgICAgICB0aGlzLnpvb21Ubyh0aGlzLnpvb20uc2NhbGUgKiBTQ0FMRV9TVEVQLCB1bmRlZmluZWQsIHRydWUpO1xyXG4gICAgICAgIGJyZWFrO1xyXG4gICAgICBjYXNlICctJzpcclxuICAgICAgICB0aGlzLnpvb21Ubyh0aGlzLnpvb20uc2NhbGUgLyBTQ0FMRV9TVEVQLCB1bmRlZmluZWQsIHRydWUpO1xyXG4gICAgICAgIGJyZWFrO1xyXG4gICAgICBkZWZhdWx0OlxyXG4gICAgICAgIHJldHVybjtcclxuICAgIH1cclxuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XHJcbiAgfTtcclxuXHJcbiAgb25Qb2ludGVyRG93biA9IChldmVudCkgPT4ge1xyXG4gICAgdGhpcy5kcmFnZ2VkID0gZmFsc2U7XHJcbiAgICBpZiAodGhpcy56b29tLnNjYWxlIDw9IDEgfHwgIWV2ZW50LmlzUHJpbWFyeSB8fCBldmVudC50YXJnZXQgIT09IHRoaXMuaW1hZ2UpIHJldHVybjtcclxuICAgIHRoaXMuZHJhZyA9IHsgaWQ6IGV2ZW50LnBvaW50ZXJJZCwgc3RhcnRYOiBldmVudC5jbGllbnRYLCBzdGFydFk6IGV2ZW50LmNsaWVudFksIHg6IHRoaXMuem9vbS54LCB5OiB0aGlzLnpvb20ueSB9O1xyXG4gICAgdGhpcy5pbWFnZS5zZXRQb2ludGVyQ2FwdHVyZShldmVudC5wb2ludGVySWQpO1xyXG4gIH07XHJcblxyXG4gIG9uUG9pbnRlck1vdmUgPSAoZXZlbnQpID0+IHtcclxuICAgIGNvbnN0IHsgZHJhZyB9ID0gdGhpcztcclxuICAgIGlmICghZHJhZyB8fCB0aGlzLnBpbmNoIHx8IGV2ZW50LnBvaW50ZXJJZCAhPT0gZHJhZy5pZCkgcmV0dXJuO1xyXG4gICAgY29uc3QgZHggPSBldmVudC5jbGllbnRYIC0gZHJhZy5zdGFydFg7XHJcbiAgICBjb25zdCBkeSA9IGV2ZW50LmNsaWVudFkgLSBkcmFnLnN0YXJ0WTtcclxuICAgIGlmICghdGhpcy5kcmFnZ2VkICYmIE1hdGguaHlwb3QoZHgsIGR5KSA8IERSQUdfVEhSRVNIT0xEKSByZXR1cm47XHJcbiAgICB0aGlzLmRyYWdnZWQgPSB0cnVlO1xyXG4gICAgdGhpcy56b29tID0gdGhpcy5ib3VuZGVkKHRoaXMuem9vbS5zY2FsZSwgZHJhZy54ICsgZHgsIGRyYWcueSArIGR5KTtcclxuICAgIHRoaXMuYXBwbHlab29tKCk7XHJcbiAgfTtcclxuXHJcbiAgb25Qb2ludGVyRW5kID0gKCkgPT4ge1xyXG4gICAgdGhpcy5kcmFnID0gbnVsbDtcclxuICB9O1xyXG5cclxuICBvblRvdWNoU3RhcnQgPSAoZXZlbnQpID0+IHtcclxuICAgIGlmIChldmVudC50b3VjaGVzLmxlbmd0aCAhPT0gMikgcmV0dXJuO1xyXG4gICAgY29uc3QgW2EsIGJdID0gZXZlbnQudG91Y2hlcztcclxuICAgIHRoaXMuZHJhZyA9IG51bGw7XHJcbiAgICB0aGlzLnBpbmNoID0geyBkaXN0YW5jZTogZGlzdGFuY2UoYSwgYiksIG1pZDogbWlkcG9pbnQoYSwgYiksIHNjYWxlOiB0aGlzLnpvb20uc2NhbGUsIHg6IHRoaXMuem9vbS54LCB5OiB0aGlzLnpvb20ueSB9O1xyXG4gIH07XHJcblxyXG4gIG9uVG91Y2hNb3ZlID0gKGV2ZW50KSA9PiB7XHJcbiAgICBjb25zdCB7IHBpbmNoIH0gPSB0aGlzO1xyXG4gICAgaWYgKCFwaW5jaCB8fCBldmVudC50b3VjaGVzLmxlbmd0aCAhPT0gMiB8fCAhZXZlbnQuY2FuY2VsYWJsZSkgcmV0dXJuO1xyXG4gICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcclxuICAgIGNvbnN0IFthLCBiXSA9IGV2ZW50LnRvdWNoZXM7XHJcbiAgICBjb25zdCBzY2FsZSA9IGNsYW1wKChwaW5jaC5zY2FsZSAqIGRpc3RhbmNlKGEsIGIpKSAvIHBpbmNoLmRpc3RhbmNlLCAxLCB0aGlzLm1heFNjYWxlKCkpO1xyXG4gICAgY29uc3QgbWlkID0gbWlkcG9pbnQoYSwgYik7XHJcbiAgICBjb25zdCBjZW50ZXIgPSB0aGlzLnN0YWdlQ2VudGVyKCk7XHJcbiAgICBjb25zdCByYXRpbyA9IHNjYWxlIC8gcGluY2guc2NhbGU7XHJcbiAgICB0aGlzLnpvb20gPSB0aGlzLmJvdW5kZWQoXHJcbiAgICAgIHNjYWxlLFxyXG4gICAgICBtaWQueCAtIGNlbnRlci54IC0gKHBpbmNoLm1pZC54IC0gY2VudGVyLnggLSBwaW5jaC54KSAqIHJhdGlvLFxyXG4gICAgICBtaWQueSAtIGNlbnRlci55IC0gKHBpbmNoLm1pZC55IC0gY2VudGVyLnkgLSBwaW5jaC55KSAqIHJhdGlvLFxyXG4gICAgKTtcclxuICAgIGlmIChzY2FsZSA+IDEpIHRoaXMuc2hhcnBlbigpO1xyXG4gICAgdGhpcy5hcHBseVpvb20oKTtcclxuICB9O1xyXG5cclxuICBvblRvdWNoRW5kID0gKGV2ZW50KSA9PiB7XHJcbiAgICBpZiAoIXRoaXMucGluY2ggfHwgZXZlbnQudG91Y2hlcy5sZW5ndGggPj0gMikgcmV0dXJuO1xyXG4gICAgdGhpcy5waW5jaCA9IG51bGw7XHJcbiAgICBpZiAodGhpcy56b29tLnNjYWxlIDwgTUlOX1BJTkNIX1NDQUxFKSB0aGlzLnJlc2V0Wm9vbSh0aGlzLmltYWdlLCB0cnVlKTtcclxuICB9O1xyXG5cclxuICBvbldoZWVsID0gKGV2ZW50KSA9PiB7XHJcbiAgICBpZiAoZXZlbnQuY3RybEtleSkge1xyXG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICB0aGlzLnpvb21Ubyh0aGlzLnpvb20uc2NhbGUgKiBNYXRoLmV4cCgtZXZlbnQuZGVsdGFZICogV0hFRUxfWk9PTV9TUEVFRCksIHsgeDogZXZlbnQuY2xpZW50WCwgeTogZXZlbnQuY2xpZW50WSB9KTtcclxuICAgIH0gZWxzZSBpZiAodGhpcy56b29tLnNjYWxlID4gMSkge1xyXG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICB0aGlzLnBhbkJ5KC1ldmVudC5kZWx0YVgsIC1ldmVudC5kZWx0YVkpO1xyXG4gICAgfVxyXG4gIH07XHJcblxyXG4gIC8qKiBMYSBmaW5lc3RyYSBjYW1iaWEgbGFyZ2hlenphIChyb3RhemlvbmUpOiBsZSBtaXN1cmUgZGVsbG8gem9vbSBub24gdmFsZ29ubyBwacO5LCBlIGxhIHNsaWRlIHZhIHJpYWxsaW5lYXRhLiAqL1xyXG4gIG9uUmVzaXplID0gKCkgPT4ge1xyXG4gICAgaWYgKHdpbmRvdy5pbm5lcldpZHRoID09PSB0aGlzLndpZHRoKSByZXR1cm47XHJcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XHJcbiAgICBpZiAoIXRoaXMuZGlhbG9nLm9wZW4pIHJldHVybjtcclxuICAgIHRoaXMucmVzZXRab29tKCk7XHJcbiAgICB0aGlzLnRyYWNrLnNjcm9sbFRvKHsgbGVmdDogdGhpcy5zbGlkZXNbdGhpcy5pbmRleF0ub2Zmc2V0TGVmdCwgYmVoYXZpb3I6ICdpbnN0YW50JyB9KTtcclxuICB9O1xyXG59XHJcbiJdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBc0JBLElBQU0sU0FBUztDQUFFLFVBQVU7Q0FBTSxNQUFNO0VBQUM7RUFBTTtFQUFHO0VBQU07Q0FBQztBQUFFO0FBQzFELElBQU0sT0FBTztDQUFFLFVBQVU7Q0FBTSxNQUFNO0FBQVU7QUFDL0MsSUFBTSxrQkFBa0I7QUFDeEIsSUFBTSxlQUFlO0FBQ3JCLElBQU0sZ0JBQWdCO0FBQ3RCLElBQU0sZ0JBQWdCO0FBQ3RCLElBQU0sYUFBYTtBQUNuQixJQUFNLG1CQUFtQjtBQUN6QixJQUFNLFdBQVc7QUFDakIsSUFBTSxpQkFBaUI7QUFDdkIsSUFBTSxrQkFBa0I7QUFFeEIsSUFBTSxTQUFTLE9BQU8sS0FBSyxRQUFRLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxLQUFLLEtBQUssQ0FBQztBQUNyRSxJQUFNLFlBQVksVUFBVTtDQUFFLEdBQUcsS0FBSyxPQUFPLEtBQUssUUFBUTtDQUFHLEdBQUcsS0FBSyxNQUFNLEtBQUssU0FBUztBQUFFO0FBQzNGLElBQU0sWUFBWSxHQUFHLE1BQU0sS0FBSyxNQUFNLEVBQUUsVUFBVSxFQUFFLFNBQVMsRUFBRSxVQUFVLEVBQUUsT0FBTztBQUNsRixJQUFNLFlBQVksR0FBRyxPQUFPO0NBQUUsSUFBSSxFQUFFLFVBQVUsRUFBRSxXQUFXO0NBQUcsSUFBSSxFQUFFLFVBQVUsRUFBRSxXQUFXO0FBQUU7QUFDN0YsSUFBTSxjQUFjLFNBQ2xCLEtBQUssUUFBUSxLQUFLLEtBQUssU0FBUyxLQUFLLEtBQUssUUFBUSxLQUFLLEtBQUssTUFBTSxPQUFPLGVBQWUsS0FBSyxPQUFPLE9BQU87O0FBRzdHLFNBQVMsS0FBSyxNQUFNLE1BQU07Q0FDeEIsTUFBTSxPQUFPLFNBQVMsSUFBSTtDQUMxQixNQUFNLEtBQUssU0FBUyxJQUFJO0NBQ3hCLE9BQU87RUFBRSxXQUFXLEdBQUcsR0FBRyxJQUFJLEtBQUssRUFBRSxLQUFLLEdBQUcsSUFBSSxLQUFLLEVBQUU7RUFBSyxPQUFPLEtBQUssUUFBUSxLQUFLO0NBQU07QUFDOUY7QUFFQSxJQUFhLGtCQUFiLE1BQTZCOztDQUUzQixZQUFZLE1BQU07RUFDaEIsS0FBSyxPQUFPO0VBQ1osS0FBSyxPQUFPLEtBQUssY0FBYyxpQ0FBaUMsQ0FBQyxDQUFDLFFBQVEsVUFBVSxJQUFJLENBQUM7RUFFekYsS0FBSyxTQUFTLEtBQUssY0FBYyxRQUFRO0VBQ3pDLEtBQUssV0FBVyxLQUFLLE9BQU8sY0FBYywwQkFBMEI7RUFDcEUsS0FBSyxRQUFRLEtBQUssT0FBTyxjQUFjLHVCQUF1QjtFQUM5RCxLQUFLLFdBQVcsTUFBTSxLQUFLLEtBQUssT0FBTyxpQkFBaUIsMEJBQTBCLENBQUM7RUFDbkYsS0FBSyxhQUFhLEtBQUssT0FBTyxjQUFjLHNCQUFzQjtFQUNsRSxLQUFLLGlCQUFpQixLQUFLLE9BQU8sY0FBYywwQkFBMEI7RUFDMUUsS0FBSyxhQUFhLEtBQUssT0FBTyxjQUFjLHNCQUFzQjtFQUNsRSxLQUFLLGFBQWEsS0FBSyxPQUFPLGNBQWMsdUJBQXVCO0VBQ25FLEtBQUssU0FBUyxNQUFNLEtBQUssS0FBSyxNQUFNLFFBQVE7RUFDNUMsS0FBSyxTQUFTLEtBQUssT0FBTyxLQUFLLFVBQVUsTUFBTSxjQUFjLEtBQUssQ0FBQztFQUVuRSxLQUFLLFFBQVE7RUFDYixLQUFLLE9BQU87R0FBRSxPQUFPO0dBQUcsR0FBRztHQUFHLEdBQUc7RUFBRTtFQUNuQyxLQUFLLFFBQVEsT0FBTztFQUVwQixLQUFLLFFBQVEsSUFBSSxnQkFBZ0I7RUFDakMsTUFBTSxFQUFFLFdBQVcsS0FBSztFQUN4QixLQUFLLE9BQU8saUJBQWlCLFNBQVMsS0FBSyxTQUFTLEVBQUUsT0FBTyxDQUFDO0VBQzlELEtBQUssT0FBTyxpQkFBaUIsV0FBVyxLQUFLLFdBQVcsRUFBRSxPQUFPLENBQUM7RUFFbEUsS0FBSyxPQUFPLGlCQUFpQixVQUFVLEtBQUssVUFBVSxFQUFFLE9BQU8sQ0FBQztFQUNoRSxLQUFLLE9BQU8saUJBQWlCLFNBQVMsS0FBSyxVQUFVLEVBQUUsT0FBTyxDQUFDO0VBQy9ELEtBQUssTUFBTSxpQkFBaUIsZUFBZSxLQUFLLGVBQWUsRUFBRSxPQUFPLENBQUM7RUFDekUsS0FBSyxNQUFNLGlCQUFpQixlQUFlLEtBQUssZUFBZSxFQUFFLE9BQU8sQ0FBQztFQUN6RSxLQUFLLE1BQU0saUJBQWlCLGFBQWEsS0FBSyxjQUFjLEVBQUUsT0FBTyxDQUFDO0VBQ3RFLEtBQUssTUFBTSxpQkFBaUIsaUJBQWlCLEtBQUssY0FBYyxFQUFFLE9BQU8sQ0FBQztFQUMxRSxLQUFLLE1BQU0saUJBQWlCLGNBQWMsS0FBSyxjQUFjO0dBQUU7R0FBUSxTQUFTO0VBQUssQ0FBQztFQUN0RixLQUFLLE1BQU0saUJBQWlCLGFBQWEsS0FBSyxhQUFhO0dBQUU7R0FBUSxTQUFTO0VBQU0sQ0FBQztFQUNyRixLQUFLLE1BQU0saUJBQWlCLFlBQVksS0FBSyxZQUFZO0dBQUU7R0FBUSxTQUFTO0VBQUssQ0FBQztFQUNsRixLQUFLLE1BQU0saUJBQWlCLGVBQWUsS0FBSyxZQUFZO0dBQUU7R0FBUSxTQUFTO0VBQUssQ0FBQztFQUNyRixLQUFLLE1BQU0saUJBQWlCLFNBQVMsS0FBSyxTQUFTO0dBQUU7R0FBUSxTQUFTO0VBQU0sQ0FBQztFQUM3RSxPQUFPLGlCQUFpQixVQUFVLEtBQUssVUFBVSxFQUFFLE9BQU8sQ0FBQztFQUUzRCxLQUFLLGdCQUFnQixrQkFBa0IsS0FBSyxRQUFRLFVBQVUsS0FBSyxTQUFTLEtBQUssQ0FBQztDQUNwRjtDQUVBLFVBQVU7RUFDUixLQUFLLE1BQU0sTUFBTTtFQUNqQixLQUFLLGNBQWMsV0FBVztFQUM5QixJQUFJLEtBQUssT0FBTyxNQUFNLEtBQUssT0FBTyxNQUFNO0VBQ3hDLEtBQUssV0FBVztFQUNoQixLQUFLLE9BQU8sT0FBTztDQUNyQjtDQUlBLElBQUksUUFBUTtFQUNWLE9BQU8sS0FBSyxPQUFPLEtBQUs7Q0FDMUI7O0NBR0EsU0FBUyxPQUFPO0VBQ2QsT0FBTyxLQUFLLFVBQVUsS0FBSyxDQUFDLEVBQUUsY0FBYyxjQUFjLEtBQUssS0FBSztDQUN0RTtDQUVBLFVBQVUsT0FBTztFQUNmLE9BQU8sS0FBSyxLQUFLLGNBQWMscUJBQXFCLE1BQU0sR0FBRztDQUMvRDtDQUVBLEtBQUssT0FBTztFQUNWLElBQUksS0FBSyxPQUFPLE1BQU07RUFDdEIsTUFBTSxTQUFTLEtBQUssU0FBUyxLQUFLO0VBQ2xDLE1BQU0sT0FBTyxRQUFRLHNCQUFzQjtFQUUzQyxLQUFLLE9BQU8sVUFBVTtFQUN0QixLQUFLLE1BQU0sU0FBUztHQUFFLE1BQU0sS0FBSyxPQUFPLE1BQU0sQ0FBQztHQUFZLFVBQVU7RUFBVSxDQUFDO0VBQ2hGLEtBQUssU0FBUyxLQUFLO0VBQ25CLEtBQUssYUFBYSxNQUFNO0VBRXhCLElBQUkscUJBQXFCLEdBQUc7RUFDNUIsWUFBUSxLQUFLLFVBQVUsRUFBRSxTQUFTLENBQUMsR0FBRyxDQUFDLEVBQUUsR0FBRyxJQUFJO0VBQ2hELEtBQUssU0FBUyxTQUFTLFlBQVlBLFlBQVEsU0FBUyxFQUFFLFNBQVMsQ0FBQyxHQUFHLENBQUMsRUFBRSxHQUFHO0dBQUUsR0FBRztHQUFNLE9BQU87RUFBSyxDQUFDLENBQUM7RUFFbEcsTUFBTSxRQUFRLEtBQUs7RUFDbkIsSUFBSSxDQUFDLFFBQVEsQ0FBQyxXQUFXLElBQUksR0FBRztHQUM5QixZQUFRLE9BQU87SUFBRSxTQUFTLENBQUMsR0FBRyxDQUFDO0lBQUcsT0FBTyxDQUFDLEtBQU0sQ0FBQztHQUFFLEdBQUcsSUFBSTtHQUMxRDtFQUNGO0VBQ0EsS0FBSyxXQUFXLE1BQU07RUFFdEIsTUFBTSxRQUFRLEtBREQsTUFBTSxzQkFDRyxHQUFHLElBQUk7RUFDN0IsWUFDRSxPQUNBO0dBQ0UsV0FBVyxDQUFDLE1BQU0sV0FBVyxTQUFTO0dBQ3RDLE9BQU8sQ0FBQyxNQUFNLE9BQU8sQ0FBQztHQUN0QixjQUFjLENBQUMsR0FBRyxLQUFLLFNBQVMsTUFBTSxJQUFJLE1BQU0sTUFBTSxLQUFLLEtBQUs7RUFDbEUsR0FDQSxNQUNGO0NBQ0Y7O0NBR0EsUUFBUTtFQUNOLElBQUksQ0FBQyxLQUFLLE9BQU8sTUFBTSxPQUFPLFFBQVEsUUFBUTtFQUM5QyxLQUFLLFlBQVksS0FBSyxhQUFhLENBQUMsQ0FDakMsWUFBWSxDQUFDLENBQUMsQ0FBQyxDQUNmLFdBQVcsS0FBSyxPQUFPLE1BQU0sQ0FBQztFQUNqQyxPQUFPLEtBQUs7Q0FDZDtDQUVBLE1BQU0sZUFBZTtFQUVuQixNQUFNLFNBQVMsS0FBSyxTQUFTLEtBQUssS0FBSztFQUN2QyxLQUFLLGNBQWMsTUFBTTtFQUN6QixJQUFJLHFCQUFxQixHQUFHO0VBRTVCLEtBQUssV0FBVztFQUVoQixNQUFNLFFBQVEsS0FBSztFQUNuQixNQUFNLFVBQVUsTUFBTSxzQkFBc0I7RUFDNUMsTUFBTSxjQUFjLENBQUMsQ0FBQyxTQUFTLGNBQWMsVUFBVSxPQUFPLENBQUM7RUFDL0QsS0FBSyxPQUFPO0dBQUUsT0FBTztHQUFHLEdBQUc7R0FBRyxHQUFHO0VBQUU7RUFDbkMsS0FBSyxVQUFVO0VBQ2YsTUFBTSxPQUFPLE1BQU0sc0JBQXNCO0VBRXpDLE1BQU0sYUFBYSxDQUNqQkEsWUFBUSxLQUFLLFVBQVUsRUFBRSxTQUFTLEVBQUUsR0FBRyxJQUFJLEdBQzNDLEdBQUcsS0FBSyxTQUFTLEtBQUssWUFBWUEsWUFBUSxTQUFTLEVBQUUsU0FBUyxFQUFFLEdBQUc7R0FBRSxHQUFHO0dBQU0sVUFBVTtFQUFLLENBQUMsQ0FBQyxDQUNqRztFQUNBLE1BQU0sS0FBSyxRQUFRLHNCQUFzQjtFQUN6QyxNQUFNLFFBQVEsS0FBSyxNQUFNLE9BQU87RUFFaEMsSUFBSSxNQUFNLFdBQVcsRUFBRSxHQUFHO0dBQ3hCLEtBQUssV0FBVyxNQUFNO0dBQ3RCLE1BQU0sTUFBTSxLQUFLLE1BQU0sRUFBRTtHQUN6QixXQUFXLEtBQ1RBLFlBQ0UsT0FDQTtJQUNFLFdBQVcsQ0FBQyxNQUFNLFdBQVcsSUFBSSxTQUFTO0lBQzFDLE9BQU8sQ0FBQyxNQUFNLE9BQU8sSUFBSSxLQUFLO0lBQzlCLGNBQWMsQ0FBQyxPQUFPLEdBQUcsS0FBSyxTQUFTLE1BQU0sSUFBSSxJQUFJLE1BQU0sR0FBRztHQUNoRSxHQUNBLE1BQ0YsQ0FDRjtFQUNGLE9BQ0UsV0FBVyxLQUFLQSxZQUFRLE9BQU87R0FBRSxTQUFTO0dBQUcsV0FBVyxDQUFDLE1BQU0sV0FBVyxNQUFNLFNBQVM7R0FBRyxPQUFPLENBQUMsTUFBTSxPQUFPLE1BQU0sUUFBUSxHQUFJO0VBQUUsR0FBRyxJQUFJLENBQUM7RUFFL0ksTUFBTSxRQUFRLElBQUksVUFBVTtDQUM5Qjs7Q0FHQSxpQkFBaUI7RUFDZixLQUFLLFVBQVU7RUFDZixLQUFLLE9BQU87R0FBRSxPQUFPO0dBQUcsR0FBRztHQUFHLEdBQUc7RUFBRTtFQUNuQyxLQUFLLE9BQU8sZ0JBQWdCLGFBQWE7RUFDekMsS0FBSyxXQUFXLGFBQWEsZ0JBQWdCLE9BQU87RUFDcEQsS0FBSyxNQUFNLFdBQVc7R0FBQyxLQUFLO0dBQVUsR0FBRyxLQUFLO0dBQVUsR0FBRyxLQUFLO0VBQU0sR0FBRztHQUN2RSxRQUFRLGNBQWMsQ0FBQyxDQUFDLFNBQVMsY0FBYyxVQUFVLE9BQU8sQ0FBQztHQUNqRSxRQUFRLE1BQU0sVUFBVTtFQUMxQjtFQUNBLEtBQUssTUFBTSxTQUFTLEtBQUssUUFDdkIsS0FBSyxNQUFNLFlBQVk7R0FBQztHQUFhO0dBQVM7R0FBYztHQUFnQjtHQUFtQjtFQUFnQixHQUM3RyxNQUFNLE1BQU0sWUFBWTtFQUc1QixLQUFLLFdBQVc7RUFDaEIsS0FBSyxVQUFVLEtBQUssS0FBSyxDQUFDLEVBQUUsTUFBTSxFQUFFLGVBQWUsS0FBSyxDQUFDO0NBQzNEOztDQUdBLGFBQWEsUUFBUTtFQUNuQixNQUFNLFFBQVEsS0FBSztFQUNuQixNQUFNLFVBQVU7RUFDaEIsSUFBSSxDQUFDLFVBQVUsTUFBTSxVQUFVO0VBQy9CLE1BQU0sTUFBTSxrQkFBa0IsUUFBUSxPQUFPLGNBQWMsT0FBTyxJQUFJO0VBQ3RFLE1BQU0sTUFBTSxpQkFBaUI7RUFDN0IsTUFBTSxpQkFDSixjQUNNO0dBQ0osTUFBTSxNQUFNLGtCQUFrQjtHQUM5QixNQUFNLE1BQU0saUJBQWlCO0VBQy9CLEdBQ0E7R0FBRSxNQUFNO0dBQU0sUUFBUSxLQUFLLE1BQU07RUFBTyxDQUMxQztDQUNGOztDQUdBLFdBQVcsUUFBUTtFQUNqQixLQUFLLFdBQVc7RUFDaEIsT0FBTyxNQUFNLGFBQWE7RUFDMUIsS0FBSyxlQUFlO0NBQ3RCO0NBRUEsYUFBYTtFQUNYLElBQUksS0FBSyxjQUFjLEtBQUssYUFBYSxNQUFNLGFBQWE7RUFDNUQsS0FBSyxlQUFlO0NBQ3RCO0NBRUEsU0FBUyxRQUFRO0VBQ2YsT0FBTyxXQUFXLGlCQUFpQixPQUFPLGFBQWEsQ0FBQyxDQUFDLG1CQUFtQixLQUFLO0NBQ25GOztDQUdBLGNBQWMsUUFBUTtFQUNwQixNQUFNLE9BQU8sUUFBUSxRQUFRLElBQUk7RUFDakMsTUFBTSxPQUFPLE1BQU07RUFDbkIsSUFBSSxDQUFDLE1BQU07RUFDWCxNQUFNLFNBQVMsU0FBUyxLQUFLLHNCQUFzQixDQUFDLENBQUMsQ0FBQyxJQUFJLFNBQVMsS0FBSyxzQkFBc0IsQ0FBQyxDQUFDLENBQUM7RUFJakcsS0FBSyxTQUFTO0dBQUUsTUFBTSxLQUFLLGFBQWE7R0FBUSxVQUFVO0VBQVUsQ0FBQztDQUN2RTtDQUlBLFNBQVMsT0FBTztFQUNkLElBQUksVUFBVSxLQUFLLE9BQU8sS0FBSyxVQUFVLEtBQUssS0FBSztFQUNuRCxLQUFLLFFBQVE7RUFDYixJQUFJLEtBQUssWUFBWSxLQUFLLFdBQVcsY0FBYyxPQUFPLFFBQVEsQ0FBQztFQUNuRSxLQUFLLGdCQUFnQixhQUFhLGlCQUFpQixPQUFPLFVBQVUsQ0FBQyxDQUFDO0VBQ3RFLEtBQUssWUFBWSxhQUFhLGlCQUFpQixPQUFPLFVBQVUsS0FBSyxPQUFPLFNBQVMsQ0FBQyxDQUFDO0VBRXZGLEtBQUssTUFBTSxhQUFhLENBQUMsS0FBSyxPQUFPLFFBQVEsSUFBSSxLQUFLLE9BQU8sUUFBUSxFQUFFLEdBQ3JFLElBQUksV0FBVyxVQUFVLFVBQVU7Q0FFdkM7O0NBR0EsR0FBRyxXQUFXO0VBQ1osTUFBTSxRQUFRLEtBQUssUUFBUTtFQUMzQixJQUFJLFFBQVEsS0FBSyxTQUFTLEtBQUssT0FBTyxRQUFRO0VBQzlDLEtBQUssVUFBVTtFQUNmLEtBQUssTUFBTSxTQUFTO0dBQUUsTUFBTSxLQUFLLE9BQU8sTUFBTSxDQUFDO0dBQVksVUFBVSxxQkFBcUIsSUFBSSxZQUFZO0VBQVMsQ0FBQztFQUNwSCxLQUFLLFNBQVMsS0FBSztDQUNyQjtDQUlBLFNBQVMsUUFBUSxLQUFLLE9BQU87RUFDM0IsT0FBTyxNQUFNLE9BQU8sTUFBTSxhQUFhLE9BQU8sQ0FBQyxJQUFJLE1BQU0sYUFBYSxlQUFlLGFBQWE7Q0FDcEc7O0NBR0EsY0FBYztFQUNaLE9BQU8sU0FBUyxLQUFLLE1BQU0sY0FBYyxzQkFBc0IsQ0FBQztDQUNsRTs7Q0FHQSxRQUFRLE9BQU8sR0FBRyxHQUFHO0VBQ25CLE1BQU0sUUFBUSxLQUFLO0VBQ25CLE1BQU0sUUFBUSxNQUFNO0VBQ3BCLE1BQU0sU0FBUyxLQUFLLElBQUksSUFBSSxNQUFNLGNBQWMsUUFBUSxNQUFNLGVBQWUsQ0FBQztFQUM5RSxNQUFNLFNBQVMsS0FBSyxJQUFJLElBQUksTUFBTSxlQUFlLFFBQVEsTUFBTSxnQkFBZ0IsQ0FBQztFQUNoRixPQUFPO0dBQUU7R0FBTyxHQUFHLE1BQU0sR0FBRyxDQUFDLFFBQVEsTUFBTTtHQUFHLEdBQUcsTUFBTSxHQUFHLENBQUMsUUFBUSxNQUFNO0VBQUU7Q0FDN0U7O0NBR0EsT0FBTyxPQUFPLFFBQVEsS0FBSyxZQUFZLEdBQUcsV0FBVyxPQUFPO0VBQzFELE1BQU0sT0FBTyxNQUFNLE9BQU8sR0FBRyxLQUFLLFNBQVMsQ0FBQztFQUM1QyxNQUFNLFNBQVMsS0FBSyxZQUFZO0VBQ2hDLE1BQU0sUUFBUSxPQUFPLEtBQUssS0FBSztFQUMvQixLQUFLLE9BQU8sS0FBSyxRQUNmLE1BQ0EsTUFBTSxJQUFJLE9BQU8sS0FBSyxNQUFNLElBQUksT0FBTyxJQUFJLEtBQUssS0FBSyxLQUFLLE9BQzFELE1BQU0sSUFBSSxPQUFPLEtBQUssTUFBTSxJQUFJLE9BQU8sSUFBSSxLQUFLLEtBQUssS0FBSyxLQUM1RDtFQUNBLElBQUksT0FBTyxHQUFHLEtBQUssUUFBUTtFQUMzQixLQUFLLFVBQVUsUUFBUTtDQUN6QjtDQUVBLE1BQU0sSUFBSSxJQUFJO0VBQ1osS0FBSyxPQUFPLEtBQUssUUFBUSxLQUFLLEtBQUssT0FBTyxLQUFLLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxJQUFJLEVBQUU7RUFDNUUsS0FBSyxVQUFVO0NBQ2pCO0NBRUEsVUFBVSxRQUFRLEtBQUssT0FBTyxXQUFXLE9BQU87RUFDOUMsSUFBSSxLQUFLLEtBQUssVUFBVSxHQUFHO0VBQzNCLEtBQUssT0FBTztHQUFFLE9BQU87R0FBRyxHQUFHO0dBQUcsR0FBRztFQUFFO0VBQ25DLEtBQUssVUFBVSxVQUFVLEtBQUs7Q0FDaEM7Q0FFQSxXQUFXLE9BQU87RUFDaEIsSUFBSSxLQUFLLEtBQUssUUFBUSxHQUFHLEtBQUssVUFBVSxLQUFLLE9BQU8sSUFBSTtPQUNuRCxLQUFLLE9BQU8sS0FBSyxJQUFJLGNBQWMsS0FBSyxTQUFTLENBQUMsR0FBRyxPQUFPLElBQUk7Q0FDdkU7Q0FFQSxVQUFVLFdBQVcsT0FBTyxRQUFRLEtBQUssT0FBTztFQUM5QyxNQUFNLEVBQUUsT0FBTyxHQUFHLE1BQU0sS0FBSztFQUM3QixNQUFNLE1BQU0sYUFBYSxZQUFZLENBQUMscUJBQXFCLElBQUksa0JBQWtCO0VBQ2pGLE1BQU0sTUFBTSxZQUFZLEdBQUcsRUFBRSxLQUFLLEVBQUU7RUFDcEMsTUFBTSxNQUFNLFFBQVEsT0FBTyxLQUFLO0VBQ2hDLEtBQUssT0FBTyxnQkFBZ0IsZUFBZSxRQUFRLENBQUM7RUFDcEQsS0FBSyxXQUFXLGFBQWEsZ0JBQWdCLE9BQU8sUUFBUSxDQUFDLENBQUM7Q0FDaEU7O0NBR0EsVUFBVTtFQUNSLE1BQU0sUUFBUSxLQUFLO0VBQ25CLElBQUksTUFBTSxRQUFRLFVBQVUsS0FBQSxHQUFXO0VBQ3ZDLE1BQU0sUUFBUSxRQUFRO0VBQ3RCLE1BQU0sUUFBUSxHQUFHLEtBQUssS0FBSyxNQUFNLGNBQWMsS0FBSyxTQUFTLENBQUMsRUFBRTtDQUNsRTtDQUlBLFlBQVksVUFBVTtFQUNwQixNQUFNLGVBQWU7RUFDckIsS0FBSyxNQUFNO0NBQ2I7Q0FFQSxXQUFXLFVBQVU7RUFDbkIsTUFBTSxTQUFTLE1BQU0sT0FBTyxRQUFRLFFBQVE7RUFDNUMsSUFBSSxRQUFRO0dBQ1YsSUFBSSxXQUFXLEtBQUssWUFBWSxLQUFLLFdBQVc7UUFDM0MsSUFBSSxPQUFPLFFBQVEsdUJBQXVCLEdBQUcsS0FBSyxNQUFNO1FBQ3hELElBQUksV0FBVyxLQUFLLGdCQUFnQixLQUFLLEdBQUcsRUFBRTtRQUM5QyxJQUFJLFdBQVcsS0FBSyxZQUFZLEtBQUssR0FBRyxDQUFDO0dBQzlDO0VBQ0Y7RUFDQSxJQUFJLEtBQUssU0FBUztHQUNoQixLQUFLLFVBQVU7R0FDZjtFQUNGO0VBQ0EsSUFBSSxNQUFNLFdBQVcsS0FBSyxPQUFPLEtBQUssV0FBVztHQUFFLEdBQUcsTUFBTTtHQUFTLEdBQUcsTUFBTTtFQUFRLENBQUM7T0FDbEYsSUFBSSxLQUFLLEtBQUssUUFBUSxHQUFHLEtBQUssVUFBVSxLQUFLLE9BQU8sSUFBSTtPQUN4RCxJQUFJLEtBQUssTUFBTSxTQUFTLE1BQU0sTUFBTSxHQUFHLEtBQUssTUFBTTtDQUN6RDtDQUVBLGFBQWEsVUFBVTtFQUNyQixNQUFNLFNBQVMsS0FBSyxLQUFLLFFBQVE7RUFDakMsUUFBUSxNQUFNLEtBQWQ7R0FDRSxLQUFLO0lBQ0gsSUFBSSxRQUFRLEtBQUssTUFBTSxVQUFVLENBQUM7U0FDN0IsS0FBSyxHQUFHLEVBQUU7SUFDZjtHQUNGLEtBQUs7SUFDSCxJQUFJLFFBQVEsS0FBSyxNQUFNLEtBQVcsQ0FBQztTQUM5QixLQUFLLEdBQUcsQ0FBQztJQUNkO0dBQ0YsS0FBSztJQUNILElBQUksUUFBUSxLQUFLLE1BQU0sR0FBRyxRQUFRO0lBQ2xDO0dBQ0YsS0FBSztJQUNILElBQUksUUFBUSxLQUFLLE1BQU0sR0FBRyxHQUFTO0lBQ25DO0dBQ0YsS0FBSztHQUNMLEtBQUs7SUFDSCxLQUFLLE9BQU8sS0FBSyxLQUFLLFFBQVEsWUFBWSxLQUFBLEdBQVcsSUFBSTtJQUN6RDtHQUNGLEtBQUs7SUFDSCxLQUFLLE9BQU8sS0FBSyxLQUFLLFFBQVEsWUFBWSxLQUFBLEdBQVcsSUFBSTtJQUN6RDtHQUNGLFNBQ0U7RUFDSjtFQUNBLE1BQU0sZUFBZTtDQUN2QjtDQUVBLGlCQUFpQixVQUFVO0VBQ3pCLEtBQUssVUFBVTtFQUNmLElBQUksS0FBSyxLQUFLLFNBQVMsS0FBSyxDQUFDLE1BQU0sYUFBYSxNQUFNLFdBQVcsS0FBSyxPQUFPO0VBQzdFLEtBQUssT0FBTztHQUFFLElBQUksTUFBTTtHQUFXLFFBQVEsTUFBTTtHQUFTLFFBQVEsTUFBTTtHQUFTLEdBQUcsS0FBSyxLQUFLO0dBQUcsR0FBRyxLQUFLLEtBQUs7RUFBRTtFQUNoSCxLQUFLLE1BQU0sa0JBQWtCLE1BQU0sU0FBUztDQUM5QztDQUVBLGlCQUFpQixVQUFVO0VBQ3pCLE1BQU0sRUFBRSxTQUFTO0VBQ2pCLElBQUksQ0FBQyxRQUFRLEtBQUssU0FBUyxNQUFNLGNBQWMsS0FBSyxJQUFJO0VBQ3hELE1BQU0sS0FBSyxNQUFNLFVBQVUsS0FBSztFQUNoQyxNQUFNLEtBQUssTUFBTSxVQUFVLEtBQUs7RUFDaEMsSUFBSSxDQUFDLEtBQUssV0FBVyxLQUFLLE1BQU0sSUFBSSxFQUFFLElBQUksZ0JBQWdCO0VBQzFELEtBQUssVUFBVTtFQUNmLEtBQUssT0FBTyxLQUFLLFFBQVEsS0FBSyxLQUFLLE9BQU8sS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEVBQUU7RUFDbEUsS0FBSyxVQUFVO0NBQ2pCO0NBRUEscUJBQXFCO0VBQ25CLEtBQUssT0FBTztDQUNkO0NBRUEsZ0JBQWdCLFVBQVU7RUFDeEIsSUFBSSxNQUFNLFFBQVEsV0FBVyxHQUFHO0VBQ2hDLE1BQU0sQ0FBQyxHQUFHLEtBQUssTUFBTTtFQUNyQixLQUFLLE9BQU87RUFDWixLQUFLLFFBQVE7R0FBRSxVQUFVLFNBQVMsR0FBRyxDQUFDO0dBQUcsS0FBSyxTQUFTLEdBQUcsQ0FBQztHQUFHLE9BQU8sS0FBSyxLQUFLO0dBQU8sR0FBRyxLQUFLLEtBQUs7R0FBRyxHQUFHLEtBQUssS0FBSztFQUFFO0NBQ3ZIO0NBRUEsZUFBZSxVQUFVO0VBQ3ZCLE1BQU0sRUFBRSxVQUFVO0VBQ2xCLElBQUksQ0FBQyxTQUFTLE1BQU0sUUFBUSxXQUFXLEtBQUssQ0FBQyxNQUFNLFlBQVk7RUFDL0QsTUFBTSxlQUFlO0VBQ3JCLE1BQU0sQ0FBQyxHQUFHLEtBQUssTUFBTTtFQUNyQixNQUFNLFFBQVEsTUFBTyxNQUFNLFFBQVEsU0FBUyxHQUFHLENBQUMsSUFBSyxNQUFNLFVBQVUsR0FBRyxLQUFLLFNBQVMsQ0FBQztFQUN2RixNQUFNLE1BQU0sU0FBUyxHQUFHLENBQUM7RUFDekIsTUFBTSxTQUFTLEtBQUssWUFBWTtFQUNoQyxNQUFNLFFBQVEsUUFBUSxNQUFNO0VBQzVCLEtBQUssT0FBTyxLQUFLLFFBQ2YsT0FDQSxJQUFJLElBQUksT0FBTyxLQUFLLE1BQU0sSUFBSSxJQUFJLE9BQU8sSUFBSSxNQUFNLEtBQUssT0FDeEQsSUFBSSxJQUFJLE9BQU8sS0FBSyxNQUFNLElBQUksSUFBSSxPQUFPLElBQUksTUFBTSxLQUFLLEtBQzFEO0VBQ0EsSUFBSSxRQUFRLEdBQUcsS0FBSyxRQUFRO0VBQzVCLEtBQUssVUFBVTtDQUNqQjtDQUVBLGNBQWMsVUFBVTtFQUN0QixJQUFJLENBQUMsS0FBSyxTQUFTLE1BQU0sUUFBUSxVQUFVLEdBQUc7RUFDOUMsS0FBSyxRQUFRO0VBQ2IsSUFBSSxLQUFLLEtBQUssUUFBUSxpQkFBaUIsS0FBSyxVQUFVLEtBQUssT0FBTyxJQUFJO0NBQ3hFO0NBRUEsV0FBVyxVQUFVO0VBQ25CLElBQUksTUFBTSxTQUFTO0dBQ2pCLE1BQU0sZUFBZTtHQUNyQixLQUFLLE9BQU8sS0FBSyxLQUFLLFFBQVEsS0FBSyxJQUFJLENBQUMsTUFBTSxTQUFTLGdCQUFnQixHQUFHO0lBQUUsR0FBRyxNQUFNO0lBQVMsR0FBRyxNQUFNO0dBQVEsQ0FBQztFQUNsSCxPQUFPLElBQUksS0FBSyxLQUFLLFFBQVEsR0FBRztHQUM5QixNQUFNLGVBQWU7R0FDckIsS0FBSyxNQUFNLENBQUMsTUFBTSxRQUFRLENBQUMsTUFBTSxNQUFNO0VBQ3pDO0NBQ0Y7O0NBR0EsaUJBQWlCO0VBQ2YsSUFBSSxPQUFPLGVBQWUsS0FBSyxPQUFPO0VBQ3RDLEtBQUssUUFBUSxPQUFPO0VBQ3BCLElBQUksQ0FBQyxLQUFLLE9BQU8sTUFBTTtFQUN2QixLQUFLLFVBQVU7RUFDZixLQUFLLE1BQU0sU0FBUztHQUFFLE1BQU0sS0FBSyxPQUFPLEtBQUssTUFBTSxDQUFDO0dBQVksVUFBVTtFQUFVLENBQUM7Q0FDdkY7QUFDRiJ9