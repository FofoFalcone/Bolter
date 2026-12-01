import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as spring } from "./spring.D11BzKLv.js";
import { t as prefersReducedMotion } from "./reduced-motion.C2u-BlND.js";
import "./product-page.Df4zFMJl.js";
// frontend/entrypoints/quick-view.js
/**
* Anteprima rapida del prodotto: <quick-view> (snippets/quick-view.liquid). show({ url, origin, label }) apre il
* <dialog> e carica sections/quick-view.liquid con la Section Rendering API; dentro, <product-page> come nella
* pagina prodotto. Effetto "warp": idea dell'esempio Motion+ "Warp overlay", codice originale (non copiarne).
* Molle di Motion eseguite con WAAPI (motion/mini + spring): nessun motore di animazione JS nel bundle.
*/
var SECTION_ID = "quick-view";
var OPEN_SPRING = {
	type: spring,
	visualDuration: .5,
	bounce: 0
};
var CLOSE_TWEEN = {
	duration: .42,
	ease: [
		.4,
		0,
		.2,
		1
	]
};
var WARP_TIMING = {
	duration: .6,
	times: [
		0,
		.35,
		1
	],
	ease: "easeOut"
};
var PERSPECTIVE = 1200;
var BASE_TILT = 10;
var DIRECTION_TILT = 22;
var DIRECTION_SKEW = 8;
var PANEL_IMAGE_CLASS = "absolute inset-x-0 top-4 mx-auto h-[calc(100%-1rem)] w-auto max-w-full rounded-lg object-contain md:inset-0 md:size-full md:rounded-none md:object-cover";
var cache = /* @__PURE__ */ new Map();
document.addEventListener("cart:sections-rendered", () => cache.clear());
var clamp = (value, min, max) => Math.min(max, Math.max(min, value));
var centerOf = (rect) => ({
	x: rect.left + rect.width / 2,
	y: rect.top + rect.height / 2
});
/** Una richiesta per URL; ritentata se fallisce. */
function load(url) {
	let request = cache.get(url);
	if (!request) {
		const sectionUrl = new URL(url, window.location.origin);
		sectionUrl.searchParams.set("section_id", SECTION_ID);
		request = fetch(sectionUrl).then((response) => {
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return response.text();
		});
		request.catch(() => cache.delete(url));
		cache.set(url, request);
	}
	return request;
}
var isOnScreen = (rect) => rect.width > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
/** Transform per `amount` 0 (piatto) … 1: stesse funzioni a ogni valore, così il browser le interpola. */
function warp(from, to) {
	const a = centerOf(from);
	const b = centerOf(to);
	const nx = clamp((b.x - a.x) / window.innerWidth, -1, 1);
	const ny = clamp((b.y - a.y) / window.innerHeight, -1, 1);
	const rx = BASE_TILT - ny * DIRECTION_TILT;
	const ry = nx * DIRECTION_TILT;
	const kx = -nx * DIRECTION_SKEW;
	const ky = -ny * DIRECTION_SKEW / 2;
	return (amount) => `perspective(${PERSPECTIVE}px) rotateX(${rx * amount}deg) rotateY(${ry * amount}deg) skew(${kx * amount}deg, ${ky * amount}deg)`;
}
function flip(rect, target) {
	const a = centerOf(rect);
	const b = centerOf(target);
	return {
		translate: `${b.x - a.x}px ${b.y - a.y}px`,
		scale: `${target.width / rect.width} ${target.height / rect.height}`
	};
}
/** Arrotonda solo gli angoli di `inner` che coincidono con quelli di `outer`. */
function cornerRadii(inner, outer, radius) {
	const near = (a, b) => Math.abs(a - b) < 1;
	const corner = (x, y) => near(inner[x], outer[x]) && near(inner[y], outer[y]) ? radius : "0px";
	return `${corner("left", "top")} ${corner("right", "top")} ${corner("right", "bottom")} ${corner("left", "bottom")}`;
}
function copyImage(image, className) {
	const copy = new Image();
	copy.src = image.currentSrc || image.src;
	copy.width = image.naturalWidth;
	copy.height = image.naturalHeight;
	copy.alt = "";
	copy.className = className;
	return copy;
}
var rectFrame = (rect) => ({
	width: `${rect.width}px`,
	height: `${rect.height}px`,
	translate: `${rect.left}px ${rect.top}px`
});
var QuickView = class extends HTMLElement {
	connectedCallback() {
		this.dialog = this.querySelector("dialog");
		this.backdrop = this.querySelector("[data-quick-view-backdrop]");
		this.panel = this.querySelector("[data-quick-view-panel]");
		this.content = this.querySelector("[data-quick-view-content]");
		this.skeleton = this.querySelector("template[data-quick-view-skeleton]");
		if (!this.dialog || !this.panel || !this.content || !this.skeleton) return;
		this.abort = new AbortController();
		const signal = this.abort.signal;
		this.addEventListener("click", this.onClick, { signal });
		for (const type of [
			"pointerover",
			"pointerdown",
			"focusin"
		]) this.addEventListener(type, this.onDetailsIntent, { signal });
		this.dialog.addEventListener("cancel", this.onCancel, { signal });
		this.dialog.addEventListener("close", this.cleanup, { signal });
	}
	disconnectedCallback() {
		this.abort?.abort();
		if (this.dialog?.open) this.dialog.close();
		this.cleanup();
	}
	prefetch(url) {
		load(url).catch(() => {});
	}
	/**
	* @param {object} options
	* @param {string} options.url
	* @param {HTMLElement} [options.origin]  riquadro della card da cui parte l'animazione (con la sua <img>)
	* @param {string} [options.label]    nome accessibile del dialog finché il contenuto non è caricato
	*/
	show({ url, origin = null, label = "" }) {
		if (!this.dialog || this.dialog.open) return;
		const request = this.request = Symbol(url);
		this.origin = origin;
		this.dialog.removeAttribute("aria-labelledby");
		this.dialog.setAttribute("aria-label", label);
		this.content.replaceChildren(this.skeleton.content.cloneNode(true));
		const originImage = origin?.querySelector("img");
		const media = this.content.querySelector("[data-quick-view-media]");
		if (originImage && media) media.append(copyImage(originImage, PANEL_IMAGE_CLASS));
		this.dialog.showModal();
		this.panelRect = this.panel.getBoundingClientRect();
		if (!prefersReducedMotion()) this.animateOpen(originImage, media);
		load(url).then((html) => request === this.request && this.render(html)).catch(() => request === this.request && this.renderError(url));
	}
	close() {
		if (!this.dialog?.open) return Promise.resolve();
		this.closing ??= this.animateClose().catch(() => {}).then(() => this.dialog.close());
		return this.closing;
	}
	/** Chiamata da <product-page>: col carrello a cassetto l'anteprima lascia il posto. */
	afterAddToCart() {
		return document.querySelector("cart-drawer") ? this.close() : Promise.resolve();
	}
	render(html) {
		if (!this.dialog.open || this.closing) return;
		const root = new DOMParser().parseFromString(html, "text/html").querySelector("[data-quick-view-root]");
		if (!root) throw new Error("[quick-view] contenuto non trovato");
		const placeholder = this.content.querySelector("[data-quick-view-media] img");
		const media = root.querySelector("[data-quick-view-media]");
		if (placeholder && media) media.prepend(placeholder);
		this.content.replaceChildren(root);
		const title = this.content.querySelector("[data-quick-view-title]");
		if (title) {
			title.id ||= `${this.id}-title`;
			this.dialog.removeAttribute("aria-label");
			this.dialog.setAttribute("aria-labelledby", title.id);
		}
		const info = this.content.querySelector("product-page > :last-child");
		if (info && !prefersReducedMotion()) animateMini(info, { opacity: [0, 1] }, { duration: .25 });
	}
	renderError(url) {
		if (!this.dialog.open || this.closing) return;
		const box = document.createElement("div");
		box.className = "flex size-full flex-col items-center justify-center gap-4 p-8 text-center";
		const message = document.createElement("p");
		message.className = "text-body text-foreground";
		message.setAttribute("role", "alert");
		message.textContent = this.dataset.error;
		const link = document.createElement("a");
		link.className = "button button-primary";
		link.href = url;
		link.textContent = this.dataset.viewProduct;
		box.append(message, link);
		this.content.replaceChildren(box);
	}
	animateOpen(originImage, media) {
		const from = this.origin?.getBoundingClientRect();
		animateMini(this.backdrop, { opacity: [0, 1] }, { duration: .3 });
		if (!from || !isOnScreen(from)) {
			animateMini(this.panel, {
				opacity: [0, 1],
				scale: [.96, 1]
			}, {
				duration: .25,
				ease: "easeOut"
			});
			return;
		}
		const landing = media && this.mediaFrame(media);
		const bend = warp(from, this.panelRect);
		const start = flip(this.panelRect, from);
		const panelOpening = animateMini(this.panel, {
			translate: [start.translate, "0px 0px"],
			scale: [start.scale, "1 1"],
			transform: [bend(1), bend(0)]
		}, OPEN_SPRING);
		animateMini(this.panel, { opacity: [0, 1] }, { duration: .2 });
		animateMini(this.content, { opacity: [0, 1] }, {
			duration: .25,
			delay: .2
		});
		if (!originImage || !media) return;
		const ghost = this.createGhost(originImage, from, getComputedStyle(this.origin).borderRadius);
		ghost.querySelector("img").decode().catch(() => {}).then(() => this.dialog.open && !this.closing && this.origin && (this.origin.style.visibility = "hidden"));
		const flight = animateMini(ghost, {
			...this.frames(from, landing.rect),
			borderRadius: landing.radius
		}, OPEN_SPRING);
		animateMini(ghost, { transform: [
			bend(0),
			bend(1),
			bend(0)
		] }, WARP_TIMING);
		Promise.all([flight, panelOpening]).then(() => ghost === this.ghost && animateMini(ghost, { opacity: [1, 0] }, {
			duration: .15,
			ease: "easeOut"
		})).catch(() => {}).then(() => ghost === this.ghost && this.removeGhost());
	}
	async animateClose() {
		if (prefersReducedMotion()) return;
		this.removeGhost();
		if (this.panel.getAnimations().length === 0) this.panelRect = this.panel.getBoundingClientRect();
		const to = this.origin?.isConnected ? this.origin.getBoundingClientRect() : null;
		const animations = [animateMini(this.backdrop, { opacity: 0 }, { duration: .3 }), animateMini(this.content, { opacity: 0 }, { duration: .12 })];
		if (!to || !isOnScreen(to)) {
			animations.push(animateMini(this.panel, {
				opacity: 0,
				scale: .96
			}, {
				duration: .2,
				ease: "easeIn"
			}));
			await Promise.all(animations);
			return;
		}
		const bend = warp(this.panelRect, to);
		const end = flip(this.panelRect, to);
		animations.push(animateMini(this.panel, {
			translate: end.translate,
			scale: end.scale,
			transform: [bend(0), bend(1)]
		}, CLOSE_TWEEN), animateMini(this.panel, { opacity: 0 }, {
			duration: .2,
			delay: .12
		}));
		const media = this.content.querySelector("[data-quick-view-media]");
		const image = media?.querySelector("img:last-of-type");
		const start = image?.complete ? this.mediaFrame(media) : null;
		if (start && start.rect.top >= this.panelRect.top - 1) {
			const ghost = this.createGhost(image, start.rect, start.radius);
			animations.push(animateMini(ghost, {
				...this.frames(start.rect, to),
				borderRadius: getComputedStyle(this.origin).borderRadius
			}, CLOSE_TWEEN), animateMini(ghost, { transform: [
				bend(0),
				bend(1),
				bend(0)
			] }, {
				...WARP_TIMING,
				duration: CLOSE_TWEEN.duration
			}));
		}
		await Promise.all(animations);
	}
	mediaFrame(media) {
		const image = media.querySelector("img:last-of-type");
		const rect = (image ?? media).getBoundingClientRect();
		const radius = image ? getComputedStyle(image).borderTopLeftRadius : "0px";
		if (radius !== "0px") return {
			rect,
			radius
		};
		return {
			rect,
			radius: cornerRadii(rect, this.panelRect, getComputedStyle(this.panel).borderTopLeftRadius)
		};
	}
	frames(from, to) {
		const a = rectFrame(from);
		const b = rectFrame(to);
		return {
			width: [a.width, b.width],
			height: [a.height, b.height],
			translate: [a.translate, b.translate]
		};
	}
	createGhost(image, rect, radius) {
		this.removeGhost();
		const ghost = document.createElement("div");
		ghost.setAttribute("aria-hidden", "true");
		ghost.className = "pointer-events-none fixed top-0 left-0 z-10 overflow-hidden bg-surface shadow-500";
		Object.assign(ghost.style, rectFrame(rect), { borderRadius: radius });
		ghost.append(copyImage(image, "size-full object-cover"));
		this.dialog.append(ghost);
		this.ghost = ghost;
		return ghost;
	}
	removeGhost() {
		this.ghost?.remove();
		this.ghost = null;
	}
	onClick = (event) => {
		if (event.target.closest("[data-quick-view-close], [data-quick-view-backdrop]")) this.close();
	};
	onCancel = (event) => {
		event.preventDefault();
		this.close();
	};
	/** Precarica l'immagine della pagina prodotto per la transizione tra pagine; il template si consuma. */
	onDetailsIntent = (event) => {
		const template = (event.target.closest?.("[data-product-part=\"details-link\"]"))?.querySelector("template[data-quick-view-preload]");
		if (template && event.target.closest("a")) template.replaceWith(template.content);
	};
	/** Anche per la chiusura del browser senza animazione. */
	cleanup = () => {
		this.request = null;
		this.closing = null;
		this.removeGhost();
		if (this.origin) this.origin.style.visibility = "";
		this.origin = null;
		for (const element of [
			this.panel,
			this.content,
			this.backdrop
		]) {
			element?.getAnimations().forEach((animation) => animation.cancel());
			element?.removeAttribute("style");
		}
		this.content?.replaceChildren();
	};
};
if (!customElements.get("quick-view")) customElements.define("quick-view", QuickView);

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicXVpY2stdmlldy5CUVZvYmF3OS5qcyIsIm5hbWVzIjpbImFuaW1hdGUiXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9xdWljay12aWV3LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogQW50ZXByaW1hIHJhcGlkYSBkZWwgcHJvZG90dG86IDxxdWljay12aWV3PiAoc25pcHBldHMvcXVpY2stdmlldy5saXF1aWQpLiBzaG93KHsgdXJsLCBvcmlnaW4sIGxhYmVsIH0pIGFwcmUgaWxcbiAqIDxkaWFsb2c+IGUgY2FyaWNhIHNlY3Rpb25zL3F1aWNrLXZpZXcubGlxdWlkIGNvbiBsYSBTZWN0aW9uIFJlbmRlcmluZyBBUEk7IGRlbnRybywgPHByb2R1Y3QtcGFnZT4gY29tZSBuZWxsYVxuICogcGFnaW5hIHByb2RvdHRvLiBFZmZldHRvIFwid2FycFwiOiBpZGVhIGRlbGwnZXNlbXBpbyBNb3Rpb24rIFwiV2FycCBvdmVybGF5XCIsIGNvZGljZSBvcmlnaW5hbGUgKG5vbiBjb3BpYXJuZSkuXG4gKiBNb2xsZSBkaSBNb3Rpb24gZXNlZ3VpdGUgY29uIFdBQVBJIChtb3Rpb24vbWluaSArIHNwcmluZyk6IG5lc3N1biBtb3RvcmUgZGkgYW5pbWF6aW9uZSBKUyBuZWwgYnVuZGxlLlxuICovXG5cbmltcG9ydCB7IGFuaW1hdGUgfSBmcm9tICdtb3Rpb24vbWluaSc7XG5pbXBvcnQgeyBzcHJpbmcgfSBmcm9tICdtb3Rpb24nO1xuaW1wb3J0IHsgcHJlZmVyc1JlZHVjZWRNb3Rpb24gfSBmcm9tICdAL3NjcmlwdHMvcmVkdWNlZC1tb3Rpb24uanMnO1xuaW1wb3J0ICdAL3NjcmlwdHMvcHJvZHVjdC1wYWdlLmpzJztcblxuY29uc3QgU0VDVElPTl9JRCA9ICdxdWljay12aWV3Jztcbi8vIGJvdW5jZTogMDogaWwgcGFubmVsbG8gY2FtYmlhIG1vbHRvIGRpIG1pc3VyYSwgYW5jaGUgdW4gcGljY29sbyByaW1iYWx6byBsbyBmYXJlYmJlIGNyZXNjZXJlIG9sdHJlIGUgcG9pIHRvcm5hcmVcbmNvbnN0IE9QRU5fU1BSSU5HID0geyB0eXBlOiBzcHJpbmcsIHZpc3VhbER1cmF0aW9uOiAwLjUsIGJvdW5jZTogMCB9O1xuY29uc3QgQ0xPU0VfVFdFRU4gPSB7IGR1cmF0aW9uOiAwLjQyLCBlYXNlOiBbMC40LCAwLCAwLjIsIDFdIH07XG5jb25zdCBXQVJQX1RJTUlORyA9IHsgZHVyYXRpb246IDAuNiwgdGltZXM6IFswLCAwLjM1LCAxXSwgZWFzZTogJ2Vhc2VPdXQnIH07XG5jb25zdCBQRVJTUEVDVElWRSA9IDEyMDA7XG5jb25zdCBCQVNFX1RJTFQgPSAxMDtcbmNvbnN0IERJUkVDVElPTl9USUxUID0gMjI7XG5jb25zdCBESVJFQ1RJT05fU0tFVyA9IDg7XG4vLyBVZ3VhbGUgYWxsJ2ltbWFnaW5lIGRpIHNlY3Rpb25zL3F1aWNrLXZpZXcubGlxdWlkXG5jb25zdCBQQU5FTF9JTUFHRV9DTEFTUyA9XG4gICdhYnNvbHV0ZSBpbnNldC14LTAgdG9wLTQgbXgtYXV0byBoLVtjYWxjKDEwMCUtMXJlbSldIHctYXV0byBtYXgtdy1mdWxsIHJvdW5kZWQtbGcgb2JqZWN0LWNvbnRhaW4gbWQ6aW5zZXQtMCBtZDpzaXplLWZ1bGwgbWQ6cm91bmRlZC1ub25lIG1kOm9iamVjdC1jb3Zlcic7XG5cbmNvbnN0IGNhY2hlID0gbmV3IE1hcCgpO1xuLy8gSWwgY29udGVudXRvIGRpcGVuZGUgZGFsIGNhcnJlbGxvIChxdWFudGl0w6AgbWFzc2ltYSwgdW5pdMOgIGdpw6AgbmVsIGNhcnJlbGxvKTogZG9wbyBvZ25pIG1vZGlmaWNhIGxhIGNhY2hlIG5vbiB2YWxlXG5kb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjYXJ0OnNlY3Rpb25zLXJlbmRlcmVkJywgKCkgPT4gY2FjaGUuY2xlYXIoKSk7XG5jb25zdCBjbGFtcCA9ICh2YWx1ZSwgbWluLCBtYXgpID0+IE1hdGgubWluKG1heCwgTWF0aC5tYXgobWluLCB2YWx1ZSkpO1xuY29uc3QgY2VudGVyT2YgPSAocmVjdCkgPT4gKHsgeDogcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAvIDIsIHk6IHJlY3QudG9wICsgcmVjdC5oZWlnaHQgLyAyIH0pO1xuXG4vKiogVW5hIHJpY2hpZXN0YSBwZXIgVVJMOyByaXRlbnRhdGEgc2UgZmFsbGlzY2UuICovXG5mdW5jdGlvbiBsb2FkKHVybCkge1xuICBsZXQgcmVxdWVzdCA9IGNhY2hlLmdldCh1cmwpO1xuICBpZiAoIXJlcXVlc3QpIHtcbiAgICBjb25zdCBzZWN0aW9uVXJsID0gbmV3IFVSTCh1cmwsIHdpbmRvdy5sb2NhdGlvbi5vcmlnaW4pO1xuICAgIHNlY3Rpb25Vcmwuc2VhcmNoUGFyYW1zLnNldCgnc2VjdGlvbl9pZCcsIFNFQ1RJT05fSUQpO1xuICAgIHJlcXVlc3QgPSBmZXRjaChzZWN0aW9uVXJsKS50aGVuKChyZXNwb25zZSkgPT4ge1xuICAgICAgaWYgKCFyZXNwb25zZS5vaykgdGhyb3cgbmV3IEVycm9yKGBIVFRQICR7cmVzcG9uc2Uuc3RhdHVzfWApO1xuICAgICAgcmV0dXJuIHJlc3BvbnNlLnRleHQoKTtcbiAgICB9KTtcbiAgICByZXF1ZXN0LmNhdGNoKCgpID0+IGNhY2hlLmRlbGV0ZSh1cmwpKTtcbiAgICBjYWNoZS5zZXQodXJsLCByZXF1ZXN0KTtcbiAgfVxuICByZXR1cm4gcmVxdWVzdDtcbn1cblxuY29uc3QgaXNPblNjcmVlbiA9IChyZWN0KSA9PlxuICByZWN0LndpZHRoID4gMCAmJiByZWN0LmJvdHRvbSA+IDAgJiYgcmVjdC5yaWdodCA+IDAgJiYgcmVjdC50b3AgPCB3aW5kb3cuaW5uZXJIZWlnaHQgJiYgcmVjdC5sZWZ0IDwgd2luZG93LmlubmVyV2lkdGg7XG5cbi8qKiBUcmFuc2Zvcm0gcGVyIGBhbW91bnRgIDAgKHBpYXR0bykg4oCmIDE6IHN0ZXNzZSBmdW56aW9uaSBhIG9nbmkgdmFsb3JlLCBjb3PDrCBpbCBicm93c2VyIGxlIGludGVycG9sYS4gKi9cbmZ1bmN0aW9uIHdhcnAoZnJvbSwgdG8pIHtcbiAgY29uc3QgYSA9IGNlbnRlck9mKGZyb20pO1xuICBjb25zdCBiID0gY2VudGVyT2YodG8pO1xuICBjb25zdCBueCA9IGNsYW1wKChiLnggLSBhLngpIC8gd2luZG93LmlubmVyV2lkdGgsIC0xLCAxKTtcbiAgY29uc3QgbnkgPSBjbGFtcCgoYi55IC0gYS55KSAvIHdpbmRvdy5pbm5lckhlaWdodCwgLTEsIDEpO1xuICBjb25zdCByeCA9IEJBU0VfVElMVCAtIG55ICogRElSRUNUSU9OX1RJTFQ7XG4gIGNvbnN0IHJ5ID0gbnggKiBESVJFQ1RJT05fVElMVDtcbiAgY29uc3Qga3ggPSAtbnggKiBESVJFQ1RJT05fU0tFVztcbiAgY29uc3Qga3kgPSAoLW55ICogRElSRUNUSU9OX1NLRVcpIC8gMjtcbiAgcmV0dXJuIChhbW91bnQpID0+XG4gICAgYHBlcnNwZWN0aXZlKCR7UEVSU1BFQ1RJVkV9cHgpIHJvdGF0ZVgoJHtyeCAqIGFtb3VudH1kZWcpIHJvdGF0ZVkoJHtyeSAqIGFtb3VudH1kZWcpIGAgK1xuICAgIGBza2V3KCR7a3ggKiBhbW91bnR9ZGVnLCAke2t5ICogYW1vdW50fWRlZylgO1xufVxuXG5mdW5jdGlvbiBmbGlwKHJlY3QsIHRhcmdldCkge1xuICBjb25zdCBhID0gY2VudGVyT2YocmVjdCk7XG4gIGNvbnN0IGIgPSBjZW50ZXJPZih0YXJnZXQpO1xuICByZXR1cm4geyB0cmFuc2xhdGU6IGAke2IueCAtIGEueH1weCAke2IueSAtIGEueX1weGAsIHNjYWxlOiBgJHt0YXJnZXQud2lkdGggLyByZWN0LndpZHRofSAke3RhcmdldC5oZWlnaHQgLyByZWN0LmhlaWdodH1gIH07XG59XG5cbi8qKiBBcnJvdG9uZGEgc29sbyBnbGkgYW5nb2xpIGRpIGBpbm5lcmAgY2hlIGNvaW5jaWRvbm8gY29uIHF1ZWxsaSBkaSBgb3V0ZXJgLiAqL1xuZnVuY3Rpb24gY29ybmVyUmFkaWkoaW5uZXIsIG91dGVyLCByYWRpdXMpIHtcbiAgY29uc3QgbmVhciA9IChhLCBiKSA9PiBNYXRoLmFicyhhIC0gYikgPCAxO1xuICBjb25zdCBjb3JuZXIgPSAoeCwgeSkgPT4gKG5lYXIoaW5uZXJbeF0sIG91dGVyW3hdKSAmJiBuZWFyKGlubmVyW3ldLCBvdXRlclt5XSkgPyByYWRpdXMgOiAnMHB4Jyk7XG4gIHJldHVybiBgJHtjb3JuZXIoJ2xlZnQnLCAndG9wJyl9ICR7Y29ybmVyKCdyaWdodCcsICd0b3AnKX0gJHtjb3JuZXIoJ3JpZ2h0JywgJ2JvdHRvbScpfSAke2Nvcm5lcignbGVmdCcsICdib3R0b20nKX1gO1xufVxuXG5mdW5jdGlvbiBjb3B5SW1hZ2UoaW1hZ2UsIGNsYXNzTmFtZSkge1xuICBjb25zdCBjb3B5ID0gbmV3IEltYWdlKCk7XG4gIGNvcHkuc3JjID0gaW1hZ2UuY3VycmVudFNyYyB8fCBpbWFnZS5zcmM7XG4gIC8vIFByb3Bvcnppb25pIG5vdGUgZGEgc3ViaXRvOiBzZXJ2b25vIHBlciBjYWxjb2xhcmUgZG92ZSBhdHRlcnJhIGlsIHZvbG9cbiAgY29weS53aWR0aCA9IGltYWdlLm5hdHVyYWxXaWR0aDtcbiAgY29weS5oZWlnaHQgPSBpbWFnZS5uYXR1cmFsSGVpZ2h0O1xuICBjb3B5LmFsdCA9ICcnO1xuICBjb3B5LmNsYXNzTmFtZSA9IGNsYXNzTmFtZTtcbiAgcmV0dXJuIGNvcHk7XG59XG5cbmNvbnN0IHJlY3RGcmFtZSA9IChyZWN0KSA9PiAoe1xuICB3aWR0aDogYCR7cmVjdC53aWR0aH1weGAsXG4gIGhlaWdodDogYCR7cmVjdC5oZWlnaHR9cHhgLFxuICB0cmFuc2xhdGU6IGAke3JlY3QubGVmdH1weCAke3JlY3QudG9wfXB4YCxcbn0pO1xuXG5jbGFzcyBRdWlja1ZpZXcgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuZGlhbG9nID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdkaWFsb2cnKTtcbiAgICB0aGlzLmJhY2tkcm9wID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1xdWljay12aWV3LWJhY2tkcm9wXScpO1xuICAgIHRoaXMucGFuZWwgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1aWNrLXZpZXctcGFuZWxdJyk7XG4gICAgdGhpcy5jb250ZW50ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1xdWljay12aWV3LWNvbnRlbnRdJyk7XG4gICAgdGhpcy5za2VsZXRvbiA9IHRoaXMucXVlcnlTZWxlY3RvcigndGVtcGxhdGVbZGF0YS1xdWljay12aWV3LXNrZWxldG9uXScpO1xuICAgIGlmICghdGhpcy5kaWFsb2cgfHwgIXRoaXMucGFuZWwgfHwgIXRoaXMuY29udGVudCB8fCAhdGhpcy5za2VsZXRvbikgcmV0dXJuO1xuXG4gICAgdGhpcy5hYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgICBjb25zdCBzaWduYWwgPSB0aGlzLmFib3J0LnNpZ25hbDtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrLCB7IHNpZ25hbCB9KTtcbiAgICAvLyBwb2ludGVyZG93biBjb3ByZSBpbCB0b2NjbywgY2hlIG5vbiBoYSB1biBwYXNzYWdnaW8gZGVsIHB1bnRhdG9yZVxuICAgIGZvciAoY29uc3QgdHlwZSBvZiBbJ3BvaW50ZXJvdmVyJywgJ3BvaW50ZXJkb3duJywgJ2ZvY3VzaW4nXSkgdGhpcy5hZGRFdmVudExpc3RlbmVyKHR5cGUsIHRoaXMub25EZXRhaWxzSW50ZW50LCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmRpYWxvZy5hZGRFdmVudExpc3RlbmVyKCdjYW5jZWwnLCB0aGlzLm9uQ2FuY2VsLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmRpYWxvZy5hZGRFdmVudExpc3RlbmVyKCdjbG9zZScsIHRoaXMuY2xlYW51cCwgeyBzaWduYWwgfSk7XG4gIH1cblxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLmFib3J0Py5hYm9ydCgpO1xuICAgIGlmICh0aGlzLmRpYWxvZz8ub3BlbikgdGhpcy5kaWFsb2cuY2xvc2UoKTtcbiAgICB0aGlzLmNsZWFudXAoKTtcbiAgfVxuXG4gIHByZWZldGNoKHVybCkge1xuICAgIGxvYWQodXJsKS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICAvKipcbiAgICogQHBhcmFtIHtvYmplY3R9IG9wdGlvbnNcbiAgICogQHBhcmFtIHtzdHJpbmd9IG9wdGlvbnMudXJsXG4gICAqIEBwYXJhbSB7SFRNTEVsZW1lbnR9IFtvcHRpb25zLm9yaWdpbl0gIHJpcXVhZHJvIGRlbGxhIGNhcmQgZGEgY3VpIHBhcnRlIGwnYW5pbWF6aW9uZSAoY29uIGxhIHN1YSA8aW1nPilcbiAgICogQHBhcmFtIHtzdHJpbmd9IFtvcHRpb25zLmxhYmVsXSAgICBub21lIGFjY2Vzc2liaWxlIGRlbCBkaWFsb2cgZmluY2jDqSBpbCBjb250ZW51dG8gbm9uIMOoIGNhcmljYXRvXG4gICAqL1xuICBzaG93KHsgdXJsLCBvcmlnaW4gPSBudWxsLCBsYWJlbCA9ICcnIH0pIHtcbiAgICBpZiAoIXRoaXMuZGlhbG9nIHx8IHRoaXMuZGlhbG9nLm9wZW4pIHJldHVybjtcbiAgICBjb25zdCByZXF1ZXN0ID0gKHRoaXMucmVxdWVzdCA9IFN5bWJvbCh1cmwpKTtcbiAgICB0aGlzLm9yaWdpbiA9IG9yaWdpbjtcblxuICAgIHRoaXMuZGlhbG9nLnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1sYWJlbGxlZGJ5Jyk7XG4gICAgdGhpcy5kaWFsb2cuc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgbGFiZWwpO1xuICAgIHRoaXMuY29udGVudC5yZXBsYWNlQ2hpbGRyZW4odGhpcy5za2VsZXRvbi5jb250ZW50LmNsb25lTm9kZSh0cnVlKSk7XG4gICAgY29uc3Qgb3JpZ2luSW1hZ2UgPSBvcmlnaW4/LnF1ZXJ5U2VsZWN0b3IoJ2ltZycpO1xuICAgIGNvbnN0IG1lZGlhID0gdGhpcy5jb250ZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1aWNrLXZpZXctbWVkaWFdJyk7XG4gICAgaWYgKG9yaWdpbkltYWdlICYmIG1lZGlhKSBtZWRpYS5hcHBlbmQoY29weUltYWdlKG9yaWdpbkltYWdlLCBQQU5FTF9JTUFHRV9DTEFTUykpO1xuXG4gICAgdGhpcy5kaWFsb2cuc2hvd01vZGFsKCk7XG4gICAgLy8gSWwgZGlhbG9nIMOoIGxhcmdvIDEwMHZ3OiBsYSBtaXN1cmEgcmVzdGEgdmFsaWRhIHF1YW5kbyBsYSBiYXJyYSBkaSBzY29ycmltZW50byBzcGFyaXNjZSBxdWFsY2hlIGZvdG9ncmFtbWEgZG9wb1xuICAgIHRoaXMucGFuZWxSZWN0ID0gdGhpcy5wYW5lbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBpZiAoIXByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHRoaXMuYW5pbWF0ZU9wZW4ob3JpZ2luSW1hZ2UsIG1lZGlhKTtcblxuICAgIGxvYWQodXJsKVxuICAgICAgLnRoZW4oKGh0bWwpID0+IHJlcXVlc3QgPT09IHRoaXMucmVxdWVzdCAmJiB0aGlzLnJlbmRlcihodG1sKSlcbiAgICAgIC5jYXRjaCgoKSA9PiByZXF1ZXN0ID09PSB0aGlzLnJlcXVlc3QgJiYgdGhpcy5yZW5kZXJFcnJvcih1cmwpKTtcbiAgfVxuXG4gIGNsb3NlKCkge1xuICAgIGlmICghdGhpcy5kaWFsb2c/Lm9wZW4pIHJldHVybiBQcm9taXNlLnJlc29sdmUoKTtcbiAgICB0aGlzLmNsb3NpbmcgPz89IHRoaXMuYW5pbWF0ZUNsb3NlKClcbiAgICAgIC5jYXRjaCgoKSA9PiB7fSlcbiAgICAgIC50aGVuKCgpID0+IHRoaXMuZGlhbG9nLmNsb3NlKCkpO1xuICAgIHJldHVybiB0aGlzLmNsb3Npbmc7XG4gIH1cblxuICAvKiogQ2hpYW1hdGEgZGEgPHByb2R1Y3QtcGFnZT46IGNvbCBjYXJyZWxsbyBhIGNhc3NldHRvIGwnYW50ZXByaW1hIGxhc2NpYSBpbCBwb3N0by4gKi9cbiAgYWZ0ZXJBZGRUb0NhcnQoKSB7XG4gICAgcmV0dXJuIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJ2NhcnQtZHJhd2VyJykgPyB0aGlzLmNsb3NlKCkgOiBQcm9taXNlLnJlc29sdmUoKTtcbiAgfVxuXG4gIHJlbmRlcihodG1sKSB7XG4gICAgaWYgKCF0aGlzLmRpYWxvZy5vcGVuIHx8IHRoaXMuY2xvc2luZykgcmV0dXJuO1xuICAgIGNvbnN0IHJvb3QgPSBuZXcgRE9NUGFyc2VyKCkucGFyc2VGcm9tU3RyaW5nKGh0bWwsICd0ZXh0L2h0bWwnKS5xdWVyeVNlbGVjdG9yKCdbZGF0YS1xdWljay12aWV3LXJvb3RdJyk7XG4gICAgaWYgKCFyb290KSB0aHJvdyBuZXcgRXJyb3IoJ1txdWljay12aWV3XSBjb250ZW51dG8gbm9uIHRyb3ZhdG8nKTtcblxuICAgIC8vIEwnaW1tYWdpbmUgZGVsbGEgY2FyZCByZXN0YSBzb3R0byBxdWVsbGEgZGVsIHByb2RvdHRvIGZpbmNow6kgcXVlc3RhIG5vbiDDqCBjYXJpY2F0YVxuICAgIGNvbnN0IHBsYWNlaG9sZGVyID0gdGhpcy5jb250ZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1aWNrLXZpZXctbWVkaWFdIGltZycpO1xuICAgIGNvbnN0IG1lZGlhID0gcm9vdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1xdWljay12aWV3LW1lZGlhXScpO1xuICAgIGlmIChwbGFjZWhvbGRlciAmJiBtZWRpYSkgbWVkaWEucHJlcGVuZChwbGFjZWhvbGRlcik7XG5cbiAgICB0aGlzLmNvbnRlbnQucmVwbGFjZUNoaWxkcmVuKHJvb3QpO1xuXG4gICAgY29uc3QgdGl0bGUgPSB0aGlzLmNvbnRlbnQucXVlcnlTZWxlY3RvcignW2RhdGEtcXVpY2stdmlldy10aXRsZV0nKTtcbiAgICBpZiAodGl0bGUpIHtcbiAgICAgIHRpdGxlLmlkIHx8PSBgJHt0aGlzLmlkfS10aXRsZWA7XG4gICAgICB0aGlzLmRpYWxvZy5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnKTtcbiAgICAgIHRoaXMuZGlhbG9nLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbGxlZGJ5JywgdGl0bGUuaWQpO1xuICAgIH1cbiAgICBjb25zdCBpbmZvID0gdGhpcy5jb250ZW50LnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtcGFnZSA+IDpsYXN0LWNoaWxkJyk7XG4gICAgaWYgKGluZm8gJiYgIXByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIGFuaW1hdGUoaW5mbywgeyBvcGFjaXR5OiBbMCwgMV0gfSwgeyBkdXJhdGlvbjogMC4yNSB9KTtcbiAgfVxuXG4gIHJlbmRlckVycm9yKHVybCkge1xuICAgIGlmICghdGhpcy5kaWFsb2cub3BlbiB8fCB0aGlzLmNsb3NpbmcpIHJldHVybjtcbiAgICBjb25zdCBib3ggPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBib3guY2xhc3NOYW1lID0gJ2ZsZXggc2l6ZS1mdWxsIGZsZXgtY29sIGl0ZW1zLWNlbnRlciBqdXN0aWZ5LWNlbnRlciBnYXAtNCBwLTggdGV4dC1jZW50ZXInO1xuICAgIGNvbnN0IG1lc3NhZ2UgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgbWVzc2FnZS5jbGFzc05hbWUgPSAndGV4dC1ib2R5IHRleHQtZm9yZWdyb3VuZCc7XG4gICAgbWVzc2FnZS5zZXRBdHRyaWJ1dGUoJ3JvbGUnLCAnYWxlcnQnKTtcbiAgICBtZXNzYWdlLnRleHRDb250ZW50ID0gdGhpcy5kYXRhc2V0LmVycm9yO1xuICAgIGNvbnN0IGxpbmsgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdhJyk7XG4gICAgbGluay5jbGFzc05hbWUgPSAnYnV0dG9uIGJ1dHRvbi1wcmltYXJ5JztcbiAgICBsaW5rLmhyZWYgPSB1cmw7XG4gICAgbGluay50ZXh0Q29udGVudCA9IHRoaXMuZGF0YXNldC52aWV3UHJvZHVjdDtcbiAgICBib3guYXBwZW5kKG1lc3NhZ2UsIGxpbmspO1xuICAgIHRoaXMuY29udGVudC5yZXBsYWNlQ2hpbGRyZW4oYm94KTtcbiAgfVxuXG4gIGFuaW1hdGVPcGVuKG9yaWdpbkltYWdlLCBtZWRpYSkge1xuICAgIGNvbnN0IGZyb20gPSB0aGlzLm9yaWdpbj8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgYW5pbWF0ZSh0aGlzLmJhY2tkcm9wLCB7IG9wYWNpdHk6IFswLCAxXSB9LCB7IGR1cmF0aW9uOiAwLjMgfSk7XG5cbiAgICBpZiAoIWZyb20gfHwgIWlzT25TY3JlZW4oZnJvbSkpIHtcbiAgICAgIGFuaW1hdGUodGhpcy5wYW5lbCwgeyBvcGFjaXR5OiBbMCwgMV0sIHNjYWxlOiBbMC45NiwgMV0gfSwgeyBkdXJhdGlvbjogMC4yNSwgZWFzZTogJ2Vhc2VPdXQnIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIE1pc3VyYXRvIHByaW1hIGRpIGFuaW1hcmUgaWwgcGFubmVsbG86IGRvcG8sIGxlIHN1ZSB0cmFzZm9ybWF6aW9uaSBmYWxzZXJlYmJlcm8gbGEgbWlzdXJhXG4gICAgY29uc3QgbGFuZGluZyA9IG1lZGlhICYmIHRoaXMubWVkaWFGcmFtZShtZWRpYSk7XG4gICAgY29uc3QgYmVuZCA9IHdhcnAoZnJvbSwgdGhpcy5wYW5lbFJlY3QpO1xuICAgIGNvbnN0IHN0YXJ0ID0gZmxpcCh0aGlzLnBhbmVsUmVjdCwgZnJvbSk7XG4gICAgY29uc3QgcGFuZWxPcGVuaW5nID0gYW5pbWF0ZShcbiAgICAgIHRoaXMucGFuZWwsXG4gICAgICB7IHRyYW5zbGF0ZTogW3N0YXJ0LnRyYW5zbGF0ZSwgJzBweCAwcHgnXSwgc2NhbGU6IFtzdGFydC5zY2FsZSwgJzEgMSddLCB0cmFuc2Zvcm06IFtiZW5kKDEpLCBiZW5kKDApXSB9LFxuICAgICAgT1BFTl9TUFJJTkcsXG4gICAgKTtcbiAgICBhbmltYXRlKHRoaXMucGFuZWwsIHsgb3BhY2l0eTogWzAsIDFdIH0sIHsgZHVyYXRpb246IDAuMiB9KTtcbiAgICBhbmltYXRlKHRoaXMuY29udGVudCwgeyBvcGFjaXR5OiBbMCwgMV0gfSwgeyBkdXJhdGlvbjogMC4yNSwgZGVsYXk6IDAuMiB9KTtcblxuICAgIGlmICghb3JpZ2luSW1hZ2UgfHwgIW1lZGlhKSByZXR1cm47XG4gICAgY29uc3QgZ2hvc3QgPSB0aGlzLmNyZWF0ZUdob3N0KG9yaWdpbkltYWdlLCBmcm9tLCBnZXRDb21wdXRlZFN0eWxlKHRoaXMub3JpZ2luKS5ib3JkZXJSYWRpdXMpO1xuICAgIC8vIExhIGNhcmQgc2kgbmFzY29uZGUgc29sbyBxdWFuZG8gbGEgY29waWEgaW4gdm9sbyDDqCBwcm9udGFcbiAgICBnaG9zdFxuICAgICAgLnF1ZXJ5U2VsZWN0b3IoJ2ltZycpXG4gICAgICAuZGVjb2RlKClcbiAgICAgIC5jYXRjaCgoKSA9PiB7fSlcbiAgICAgIC50aGVuKCgpID0+IHRoaXMuZGlhbG9nLm9wZW4gJiYgIXRoaXMuY2xvc2luZyAmJiB0aGlzLm9yaWdpbiAmJiAodGhpcy5vcmlnaW4uc3R5bGUudmlzaWJpbGl0eSA9ICdoaWRkZW4nKSk7XG5cbiAgICBjb25zdCBmbGlnaHQgPSBhbmltYXRlKGdob3N0LCB7IC4uLnRoaXMuZnJhbWVzKGZyb20sIGxhbmRpbmcucmVjdCksIGJvcmRlclJhZGl1czogbGFuZGluZy5yYWRpdXMgfSwgT1BFTl9TUFJJTkcpO1xuICAgIGFuaW1hdGUoZ2hvc3QsIHsgdHJhbnNmb3JtOiBbYmVuZCgwKSwgYmVuZCgxKSwgYmVuZCgwKV0gfSwgV0FSUF9USU1JTkcpO1xuICAgIC8vIERpc3NvbHZlbnphIGEgcGFubmVsbG8gZmVybW86IGxlIGR1ZSBpbW1hZ2luaSBwb3Nzb25vIG5vbiBjb2luY2lkZXJlIGFsIHBpeGVsIChyaXRhZ2xpbyBkaXZlcnNvKVxuICAgIFByb21pc2UuYWxsKFtmbGlnaHQsIHBhbmVsT3BlbmluZ10pXG4gICAgICAudGhlbigoKSA9PiBnaG9zdCA9PT0gdGhpcy5naG9zdCAmJiBhbmltYXRlKGdob3N0LCB7IG9wYWNpdHk6IFsxLCAwXSB9LCB7IGR1cmF0aW9uOiAwLjE1LCBlYXNlOiAnZWFzZU91dCcgfSkpXG4gICAgICAuY2F0Y2goKCkgPT4ge30pXG4gICAgICAudGhlbigoKSA9PiBnaG9zdCA9PT0gdGhpcy5naG9zdCAmJiB0aGlzLnJlbW92ZUdob3N0KCkpO1xuICB9XG5cbiAgYXN5bmMgYW5pbWF0ZUNsb3NlKCkge1xuICAgIGlmIChwcmVmZXJzUmVkdWNlZE1vdGlvbigpKSByZXR1cm47XG4gICAgdGhpcy5yZW1vdmVHaG9zdCgpO1xuXG4gICAgLy8gUmlsZXR0byBzb2xvIHNlbnphIGFuaW1hemlvbmkgaW4gY29yc286IHNlcnZlIGlsIHJldHRhbmdvbG8gc2VuemEgdHJhc2Zvcm1hemlvbmlcbiAgICBpZiAodGhpcy5wYW5lbC5nZXRBbmltYXRpb25zKCkubGVuZ3RoID09PSAwKSB0aGlzLnBhbmVsUmVjdCA9IHRoaXMucGFuZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgdG8gPSB0aGlzLm9yaWdpbj8uaXNDb25uZWN0ZWQgPyB0aGlzLm9yaWdpbi5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKSA6IG51bGw7XG4gICAgY29uc3QgYW5pbWF0aW9ucyA9IFtcbiAgICAgIGFuaW1hdGUodGhpcy5iYWNrZHJvcCwgeyBvcGFjaXR5OiAwIH0sIHsgZHVyYXRpb246IDAuMyB9KSxcbiAgICAgIGFuaW1hdGUodGhpcy5jb250ZW50LCB7IG9wYWNpdHk6IDAgfSwgeyBkdXJhdGlvbjogMC4xMiB9KSxcbiAgICBdO1xuXG4gICAgaWYgKCF0byB8fCAhaXNPblNjcmVlbih0bykpIHtcbiAgICAgIGFuaW1hdGlvbnMucHVzaChhbmltYXRlKHRoaXMucGFuZWwsIHsgb3BhY2l0eTogMCwgc2NhbGU6IDAuOTYgfSwgeyBkdXJhdGlvbjogMC4yLCBlYXNlOiAnZWFzZUluJyB9KSk7XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChhbmltYXRpb25zKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBiZW5kID0gd2FycCh0aGlzLnBhbmVsUmVjdCwgdG8pO1xuICAgIGNvbnN0IGVuZCA9IGZsaXAodGhpcy5wYW5lbFJlY3QsIHRvKTtcbiAgICBhbmltYXRpb25zLnB1c2goXG4gICAgICBhbmltYXRlKHRoaXMucGFuZWwsIHsgdHJhbnNsYXRlOiBlbmQudHJhbnNsYXRlLCBzY2FsZTogZW5kLnNjYWxlLCB0cmFuc2Zvcm06IFtiZW5kKDApLCBiZW5kKDEpXSB9LCBDTE9TRV9UV0VFTiksXG4gICAgICBhbmltYXRlKHRoaXMucGFuZWwsIHsgb3BhY2l0eTogMCB9LCB7IGR1cmF0aW9uOiAwLjIsIGRlbGF5OiAwLjEyIH0pLFxuICAgICk7XG5cbiAgICAvLyBUb3JuYSBsJ2ltbWFnaW5lIGF0dHVhbGU6IGxhIHZhcmlhbnRlIHNjZWx0YSBwdcOyIGF2ZXJsYSBjYW1iaWF0YVxuICAgIGNvbnN0IG1lZGlhID0gdGhpcy5jb250ZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1aWNrLXZpZXctbWVkaWFdJyk7XG4gICAgY29uc3QgaW1hZ2UgPSBtZWRpYT8ucXVlcnlTZWxlY3RvcignaW1nOmxhc3Qtb2YtdHlwZScpO1xuICAgIGNvbnN0IHN0YXJ0ID0gaW1hZ2U/LmNvbXBsZXRlID8gdGhpcy5tZWRpYUZyYW1lKG1lZGlhKSA6IG51bGw7XG4gICAgLy8gU3UgbW9iaWxlIGlsIHBhbm5lbGxvIHNjb3JyZTogY29uIGwnaW1tYWdpbmUgZ2nDoCB1c2NpdGEgaW4gYWx0byBsYSBjb3BpYSBwYXJ0aXJlYmJlIGRhIGZ1b3JpIGRhbCBwYW5uZWxsb1xuICAgIGlmIChzdGFydCAmJiBzdGFydC5yZWN0LnRvcCA+PSB0aGlzLnBhbmVsUmVjdC50b3AgLSAxKSB7XG4gICAgICBjb25zdCBnaG9zdCA9IHRoaXMuY3JlYXRlR2hvc3QoaW1hZ2UsIHN0YXJ0LnJlY3QsIHN0YXJ0LnJhZGl1cyk7XG4gICAgICBhbmltYXRpb25zLnB1c2goXG4gICAgICAgIGFuaW1hdGUoZ2hvc3QsIHsgLi4udGhpcy5mcmFtZXMoc3RhcnQucmVjdCwgdG8pLCBib3JkZXJSYWRpdXM6IGdldENvbXB1dGVkU3R5bGUodGhpcy5vcmlnaW4pLmJvcmRlclJhZGl1cyB9LCBDTE9TRV9UV0VFTiksXG4gICAgICAgIGFuaW1hdGUoZ2hvc3QsIHsgdHJhbnNmb3JtOiBbYmVuZCgwKSwgYmVuZCgxKSwgYmVuZCgwKV0gfSwgeyAuLi5XQVJQX1RJTUlORywgZHVyYXRpb246IENMT1NFX1RXRUVOLmR1cmF0aW9uIH0pLFxuICAgICAgKTtcbiAgICB9XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoYW5pbWF0aW9ucyk7XG4gIH1cblxuICBtZWRpYUZyYW1lKG1lZGlhKSB7XG4gICAgY29uc3QgaW1hZ2UgPSBtZWRpYS5xdWVyeVNlbGVjdG9yKCdpbWc6bGFzdC1vZi10eXBlJyk7XG4gICAgY29uc3QgcmVjdCA9IChpbWFnZSA/PyBtZWRpYSkuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcmFkaXVzID0gaW1hZ2UgPyBnZXRDb21wdXRlZFN0eWxlKGltYWdlKS5ib3JkZXJUb3BMZWZ0UmFkaXVzIDogJzBweCc7XG4gICAgaWYgKHJhZGl1cyAhPT0gJzBweCcpIHJldHVybiB7IHJlY3QsIHJhZGl1cyB9O1xuICAgIHJldHVybiB7IHJlY3QsIHJhZGl1czogY29ybmVyUmFkaWkocmVjdCwgdGhpcy5wYW5lbFJlY3QsIGdldENvbXB1dGVkU3R5bGUodGhpcy5wYW5lbCkuYm9yZGVyVG9wTGVmdFJhZGl1cykgfTtcbiAgfVxuXG4gIGZyYW1lcyhmcm9tLCB0bykge1xuICAgIGNvbnN0IGEgPSByZWN0RnJhbWUoZnJvbSk7XG4gICAgY29uc3QgYiA9IHJlY3RGcmFtZSh0byk7XG4gICAgcmV0dXJuIHsgd2lkdGg6IFthLndpZHRoLCBiLndpZHRoXSwgaGVpZ2h0OiBbYS5oZWlnaHQsIGIuaGVpZ2h0XSwgdHJhbnNsYXRlOiBbYS50cmFuc2xhdGUsIGIudHJhbnNsYXRlXSB9O1xuICB9XG5cbiAgY3JlYXRlR2hvc3QoaW1hZ2UsIHJlY3QsIHJhZGl1cykge1xuICAgIHRoaXMucmVtb3ZlR2hvc3QoKTtcbiAgICBjb25zdCBnaG9zdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGdob3N0LnNldEF0dHJpYnV0ZSgnYXJpYS1oaWRkZW4nLCAndHJ1ZScpO1xuICAgIGdob3N0LmNsYXNzTmFtZSA9ICdwb2ludGVyLWV2ZW50cy1ub25lIGZpeGVkIHRvcC0wIGxlZnQtMCB6LTEwIG92ZXJmbG93LWhpZGRlbiBiZy1zdXJmYWNlIHNoYWRvdy01MDAnO1xuICAgIE9iamVjdC5hc3NpZ24oZ2hvc3Quc3R5bGUsIHJlY3RGcmFtZShyZWN0KSwgeyBib3JkZXJSYWRpdXM6IHJhZGl1cyB9KTtcbiAgICBnaG9zdC5hcHBlbmQoY29weUltYWdlKGltYWdlLCAnc2l6ZS1mdWxsIG9iamVjdC1jb3ZlcicpKTtcbiAgICB0aGlzLmRpYWxvZy5hcHBlbmQoZ2hvc3QpO1xuICAgIHRoaXMuZ2hvc3QgPSBnaG9zdDtcbiAgICByZXR1cm4gZ2hvc3Q7XG4gIH1cblxuICByZW1vdmVHaG9zdCgpIHtcbiAgICB0aGlzLmdob3N0Py5yZW1vdmUoKTtcbiAgICB0aGlzLmdob3N0ID0gbnVsbDtcbiAgfVxuXG4gIG9uQ2xpY2sgPSAoZXZlbnQpID0+IHtcbiAgICBpZiAoZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLXF1aWNrLXZpZXctY2xvc2VdLCBbZGF0YS1xdWljay12aWV3LWJhY2tkcm9wXScpKSB0aGlzLmNsb3NlKCk7XG4gIH07XG5cbiAgb25DYW5jZWwgPSAoZXZlbnQpID0+IHtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHRoaXMuY2xvc2UoKTtcbiAgfTtcblxuICAvKiogUHJlY2FyaWNhIGwnaW1tYWdpbmUgZGVsbGEgcGFnaW5hIHByb2RvdHRvIHBlciBsYSB0cmFuc2l6aW9uZSB0cmEgcGFnaW5lOyBpbCB0ZW1wbGF0ZSBzaSBjb25zdW1hLiAqL1xuICBvbkRldGFpbHNJbnRlbnQgPSAoZXZlbnQpID0+IHtcbiAgICBjb25zdCBwYXJ0ID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3Q/LignW2RhdGEtcHJvZHVjdC1wYXJ0PVwiZGV0YWlscy1saW5rXCJdJyk7XG4gICAgY29uc3QgdGVtcGxhdGUgPSBwYXJ0Py5xdWVyeVNlbGVjdG9yKCd0ZW1wbGF0ZVtkYXRhLXF1aWNrLXZpZXctcHJlbG9hZF0nKTtcbiAgICBpZiAodGVtcGxhdGUgJiYgZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ2EnKSkgdGVtcGxhdGUucmVwbGFjZVdpdGgodGVtcGxhdGUuY29udGVudCk7XG4gIH07XG5cbiAgLyoqIEFuY2hlIHBlciBsYSBjaGl1c3VyYSBkZWwgYnJvd3NlciBzZW56YSBhbmltYXppb25lLiAqL1xuICBjbGVhbnVwID0gKCkgPT4ge1xuICAgIHRoaXMucmVxdWVzdCA9IG51bGw7XG4gICAgdGhpcy5jbG9zaW5nID0gbnVsbDtcbiAgICB0aGlzLnJlbW92ZUdob3N0KCk7XG4gICAgaWYgKHRoaXMub3JpZ2luKSB0aGlzLm9yaWdpbi5zdHlsZS52aXNpYmlsaXR5ID0gJyc7XG4gICAgdGhpcy5vcmlnaW4gPSBudWxsO1xuICAgIGZvciAoY29uc3QgZWxlbWVudCBvZiBbdGhpcy5wYW5lbCwgdGhpcy5jb250ZW50LCB0aGlzLmJhY2tkcm9wXSkge1xuICAgICAgZWxlbWVudD8uZ2V0QW5pbWF0aW9ucygpLmZvckVhY2goKGFuaW1hdGlvbikgPT4gYW5pbWF0aW9uLmNhbmNlbCgpKTtcbiAgICAgIGVsZW1lbnQ/LnJlbW92ZUF0dHJpYnV0ZSgnc3R5bGUnKTtcbiAgICB9XG4gICAgdGhpcy5jb250ZW50Py5yZXBsYWNlQ2hpbGRyZW4oKTtcbiAgfTtcbn1cblxuaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ3F1aWNrLXZpZXcnKSkge1xuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ3F1aWNrLXZpZXcnLCBRdWlja1ZpZXcpO1xufVxuIl0sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7OztBQVlBLElBQU0sYUFBYTtBQUVuQixJQUFNLGNBQWM7Q0FBRSxNQUFNO0NBQVEsZ0JBQWdCO0NBQUssUUFBUTtBQUFFO0FBQ25FLElBQU0sY0FBYztDQUFFLFVBQVU7Q0FBTSxNQUFNO0VBQUM7RUFBSztFQUFHO0VBQUs7Q0FBQztBQUFFO0FBQzdELElBQU0sY0FBYztDQUFFLFVBQVU7Q0FBSyxPQUFPO0VBQUM7RUFBRztFQUFNO0NBQUM7Q0FBRyxNQUFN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