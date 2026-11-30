import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as spring } from "./spring.D11BzKLv.js";
import { t as prefersReducedMotion } from "./reduced-motion.RMkcpHt6.js";
import "./product-page.C6vjDETX.js";
// frontend/entrypoints/quick-view.js
/**
* Anteprima rapida del prodotto — custom element <quick-view> (snippets/quick-view.liquid).
*
* show({ url, origin, label }) apre il <dialog> con showModal() e carica il contenuto con la Section
* Rendering API (/products/<handle>?section_id=quick-view → sections/quick-view.liquid); nel frattempo
* si vede lo scheletro con l'immagine della card. Dentro, <product-page> (frontend/scripts/product-page.js)
* gestisce varianti, quantità e aggiunta al carrello come nella pagina prodotto.
*
* Effetto "warp": reinterpretazione originale dell'idea dell'esempio Motion+ "Warp overlay"
* (https://motion.dev/examples/react-warp-overlay), di cui non si usa il codice.
* - L'immagine della card (`origin`) si stacca e vola fino al riquadro media del pannello, piegandosi
*   in prospettiva nella direzione del movimento e raddrizzandosi all'arrivo.
* - Il pannello si espande dalla card con la stessa molla, deformato e inclinato, e si distende.
* - Le informazioni compaiono quando il pannello è quasi in posizione; lo sfondo si scurisce.
* - In chiusura il percorso inverso, verso la card se è ancora visibile (altrimenti dissolvenza).
* Molle di Motion eseguite con WAAPI (motion/mini + spring): nessun motore di animazione JS nel bundle.
* prefers-reduced-motion: apertura e chiusura immediate.
*
* I contenuti restano in cache per URL finché il carrello non cambia (cart:sections-rendered, frontend/scripts/cart-api.js);
* prefetch(url) li richiede in anticipo (es. passando sul trigger).
* Sul link alla pagina prodotto: l'immagine principale di quella pagina parte all'intenzione di cliccare, così
* l'immagine condivisa delle transizioni tra pagine arriva già pronta (snippets/page-transitions.liquid).
* Caricato da snippets/quick-view.liquid con {% render 'vite-tag', entry: 'quick-view.js' %}.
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
/** HTML della section quick-view per il prodotto `url` (una richiesta per URL; ritentata se fallisce). */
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
/**
* Piega per uno spostamento da `from` a `to` (rettangoli): inclinazione di base più rotazione e skew
* nella direzione del movimento. Restituisce il transform per `amount` 0 (piatto) … 1 (piega massima);
* le funzioni sono sempre le stesse, così il browser le interpola.
*/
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
/** translate + scale che portano il rettangolo `rect` (senza trasformazioni) sul rettangolo `target`. */
function flip(rect, target) {
	const a = centerOf(rect);
	const b = centerOf(target);
	return {
		translate: `${b.x - a.x}px ${b.y - a.y}px`,
		scale: `${target.width / rect.width} ${target.height / rect.height}`
	};
}
/** Raggi del riquadro `inner` dentro `outer`: arrotondati solo gli angoli che coincidono con quelli del contenitore. */
function cornerRadii(inner, outer, radius) {
	const near = (a, b) => Math.abs(a - b) < 1;
	const corner = (x, y) => near(inner[x], outer[x]) && near(inner[y], outer[y]) ? radius : "0px";
	return `${corner("left", "top")} ${corner("right", "top")} ${corner("right", "bottom")} ${corner("left", "bottom")}`;
}
/** Immagine decorativa con la stessa sorgente già caricata di `image`. */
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
	/** Richiede in anticipo il contenuto (es. puntatore sopra il trigger). */
	prefetch(url) {
		load(url).catch(() => {});
	}
	/**
	* Apre l'anteprima del prodotto `url`.
	* @param {object} options
	* @param {string} options.url        URL del prodotto (product.url)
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
	/** Chiusura animata; la promise si risolve a dialog chiuso. */
	close() {
		if (!this.dialog?.open) return Promise.resolve();
		this.closing ??= this.animateClose().catch(() => {}).then(() => this.dialog.close());
		return this.closing;
	}
	/** Chiamata da <product-page> dopo l'aggiunta al carrello: col carrello a cassetto l'anteprima lascia il posto. */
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
	/** Riquadro e raggi dell'immagine nel pannello: la tessera sotto i 750px, tutto il riquadro media da 750px. */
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
	/** Posizione e dimensioni dell'immagine in volo, da `from` a `to`. */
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
	/** Scarica l'immagine principale della pagina prodotto (una volta sola per variante: il template viene consumato). */
	onDetailsIntent = (event) => {
		const template = (event.target.closest?.("[data-product-part=\"details-link\"]"))?.querySelector("template[data-quick-view-preload]");
		if (template && event.target.closest("a")) template.replaceWith(template.content);
	};
	/** Dialog chiuso (anche dal browser senza animazione): stato iniziale, card di nuovo visibile. */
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicXVpY2stdmlldy55WHIxS3FFYi5qcyIsIm5hbWVzIjpbImFuaW1hdGUiXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9xdWljay12aWV3LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxyXG4gKiBBbnRlcHJpbWEgcmFwaWRhIGRlbCBwcm9kb3R0byDigJQgY3VzdG9tIGVsZW1lbnQgPHF1aWNrLXZpZXc+IChzbmlwcGV0cy9xdWljay12aWV3LmxpcXVpZCkuXHJcbiAqXHJcbiAqIHNob3coeyB1cmwsIG9yaWdpbiwgbGFiZWwgfSkgYXByZSBpbCA8ZGlhbG9nPiBjb24gc2hvd01vZGFsKCkgZSBjYXJpY2EgaWwgY29udGVudXRvIGNvbiBsYSBTZWN0aW9uXHJcbiAqIFJlbmRlcmluZyBBUEkgKC9wcm9kdWN0cy88aGFuZGxlPj9zZWN0aW9uX2lkPXF1aWNrLXZpZXcg4oaSIHNlY3Rpb25zL3F1aWNrLXZpZXcubGlxdWlkKTsgbmVsIGZyYXR0ZW1wb1xyXG4gKiBzaSB2ZWRlIGxvIHNjaGVsZXRybyBjb24gbCdpbW1hZ2luZSBkZWxsYSBjYXJkLiBEZW50cm8sIDxwcm9kdWN0LXBhZ2U+IChmcm9udGVuZC9zY3JpcHRzL3Byb2R1Y3QtcGFnZS5qcylcclxuICogZ2VzdGlzY2UgdmFyaWFudGksIHF1YW50aXTDoCBlIGFnZ2l1bnRhIGFsIGNhcnJlbGxvIGNvbWUgbmVsbGEgcGFnaW5hIHByb2RvdHRvLlxyXG4gKlxyXG4gKiBFZmZldHRvIFwid2FycFwiOiByZWludGVycHJldGF6aW9uZSBvcmlnaW5hbGUgZGVsbCdpZGVhIGRlbGwnZXNlbXBpbyBNb3Rpb24rIFwiV2FycCBvdmVybGF5XCJcclxuICogKGh0dHBzOi8vbW90aW9uLmRldi9leGFtcGxlcy9yZWFjdC13YXJwLW92ZXJsYXkpLCBkaSBjdWkgbm9uIHNpIHVzYSBpbCBjb2RpY2UuXHJcbiAqIC0gTCdpbW1hZ2luZSBkZWxsYSBjYXJkIChgb3JpZ2luYCkgc2kgc3RhY2NhIGUgdm9sYSBmaW5vIGFsIHJpcXVhZHJvIG1lZGlhIGRlbCBwYW5uZWxsbywgcGllZ2FuZG9zaVxyXG4gKiAgIGluIHByb3NwZXR0aXZhIG5lbGxhIGRpcmV6aW9uZSBkZWwgbW92aW1lbnRvIGUgcmFkZHJpenphbmRvc2kgYWxsJ2Fycml2by5cclxuICogLSBJbCBwYW5uZWxsbyBzaSBlc3BhbmRlIGRhbGxhIGNhcmQgY29uIGxhIHN0ZXNzYSBtb2xsYSwgZGVmb3JtYXRvIGUgaW5jbGluYXRvLCBlIHNpIGRpc3RlbmRlLlxyXG4gKiAtIExlIGluZm9ybWF6aW9uaSBjb21wYWlvbm8gcXVhbmRvIGlsIHBhbm5lbGxvIMOoIHF1YXNpIGluIHBvc2l6aW9uZTsgbG8gc2ZvbmRvIHNpIHNjdXJpc2NlLlxyXG4gKiAtIEluIGNoaXVzdXJhIGlsIHBlcmNvcnNvIGludmVyc28sIHZlcnNvIGxhIGNhcmQgc2Ugw6ggYW5jb3JhIHZpc2liaWxlIChhbHRyaW1lbnRpIGRpc3NvbHZlbnphKS5cclxuICogTW9sbGUgZGkgTW90aW9uIGVzZWd1aXRlIGNvbiBXQUFQSSAobW90aW9uL21pbmkgKyBzcHJpbmcpOiBuZXNzdW4gbW90b3JlIGRpIGFuaW1hemlvbmUgSlMgbmVsIGJ1bmRsZS5cclxuICogcHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogYXBlcnR1cmEgZSBjaGl1c3VyYSBpbW1lZGlhdGUuXHJcbiAqXHJcbiAqIEkgY29udGVudXRpIHJlc3Rhbm8gaW4gY2FjaGUgcGVyIFVSTCBmaW5jaMOpIGlsIGNhcnJlbGxvIG5vbiBjYW1iaWEgKGNhcnQ6c2VjdGlvbnMtcmVuZGVyZWQsIGZyb250ZW5kL3NjcmlwdHMvY2FydC1hcGkuanMpO1xyXG4gKiBwcmVmZXRjaCh1cmwpIGxpIHJpY2hpZWRlIGluIGFudGljaXBvIChlcy4gcGFzc2FuZG8gc3VsIHRyaWdnZXIpLlxyXG4gKiBTdWwgbGluayBhbGxhIHBhZ2luYSBwcm9kb3R0bzogbCdpbW1hZ2luZSBwcmluY2lwYWxlIGRpIHF1ZWxsYSBwYWdpbmEgcGFydGUgYWxsJ2ludGVuemlvbmUgZGkgY2xpY2NhcmUsIGNvc8OsXHJcbiAqIGwnaW1tYWdpbmUgY29uZGl2aXNhIGRlbGxlIHRyYW5zaXppb25pIHRyYSBwYWdpbmUgYXJyaXZhIGdpw6AgcHJvbnRhIChzbmlwcGV0cy9wYWdlLXRyYW5zaXRpb25zLmxpcXVpZCkuXHJcbiAqIENhcmljYXRvIGRhIHNuaXBwZXRzL3F1aWNrLXZpZXcubGlxdWlkIGNvbiB7JSByZW5kZXIgJ3ZpdGUtdGFnJywgZW50cnk6ICdxdWljay12aWV3LmpzJyAlfS5cclxuICovXHJcblxyXG5pbXBvcnQgeyBhbmltYXRlIH0gZnJvbSAnbW90aW9uL21pbmknO1xyXG5pbXBvcnQgeyBzcHJpbmcgfSBmcm9tICdtb3Rpb24nO1xyXG5pbXBvcnQgeyBwcmVmZXJzUmVkdWNlZE1vdGlvbiB9IGZyb20gJ0Avc2NyaXB0cy9yZWR1Y2VkLW1vdGlvbi5qcyc7XHJcbmltcG9ydCAnQC9zY3JpcHRzL3Byb2R1Y3QtcGFnZS5qcyc7XHJcblxyXG5jb25zdCBTRUNUSU9OX0lEID0gJ3F1aWNrLXZpZXcnO1xyXG4vLyBNb2xsYSBzZW56YSByaW1iYWx6byAoc21vcnphbWVudG8gY3JpdGljbyk6IGlsIHBhbm5lbGxvIHBhc3NhIGRhbGxhIGNhcmQgYSBxdWFzaSB0dXR0byBsbyBzY2hlcm1vLCBlIGFuY2hlIHVuXHJcbi8vIHJpbWJhbHpvIGRlbCAxOCUgbG8gZmFjZXZhIGNyZXNjZXJlIG9sdHJlIGxhIG1pc3VyYSBmaW5hbGUgKH42cHgpIGUgcG9pIHJpbXBpY2Npb2xpcmUsIGNvbWUgdW5vIHNjYXR0b1xyXG5jb25zdCBPUEVOX1NQUklORyA9IHsgdHlwZTogc3ByaW5nLCB2aXN1YWxEdXJhdGlvbjogMC41LCBib3VuY2U6IDAgfTtcclxuY29uc3QgQ0xPU0VfVFdFRU4gPSB7IGR1cmF0aW9uOiAwLjQyLCBlYXNlOiBbMC40LCAwLCAwLjIsIDFdIH07XHJcbmNvbnN0IFdBUlBfVElNSU5HID0geyBkdXJhdGlvbjogMC42LCB0aW1lczogWzAsIDAuMzUsIDFdLCBlYXNlOiAnZWFzZU91dCcgfTtcclxuY29uc3QgUEVSU1BFQ1RJVkUgPSAxMjAwOyAvLyBweDogZGlzdGFuemEgZGVsbGEgY2FtZXJhIHBlciBsYSBwaWVnYVxyXG5jb25zdCBCQVNFX1RJTFQgPSAxMDsgLy8gZ3JhZGk6IGluIHZvbG8gaWwgcGFubmVsbG8gw6ggc2VtcHJlIHVuIHBvJyBpbmNsaW5hdG8sIGNvbWUgdW4gZm9nbGlvIHNvbGxldmF0b1xyXG5jb25zdCBESVJFQ1RJT05fVElMVCA9IDIyOyAvLyBncmFkaSBtYXNzaW1pIGRpIGluY2xpbmF6aW9uZSBuZWxsYSBkaXJlemlvbmUgZGVsIG1vdmltZW50b1xyXG5jb25zdCBESVJFQ1RJT05fU0tFVyA9IDg7IC8vIGdyYWRpIG1hc3NpbWkgZGkgaW5jbGluYXppb25lIGxhdGVyYWxlIChza2V3KVxyXG4vLyBJbW1hZ2luZSBuZWwgcGFubmVsbG8gKGNvbWUgaW4gc2VjdGlvbnMvcXVpY2stdmlldy5saXF1aWQpOiB0ZXNzZXJhIGludGVyYSBzb3R0byBpIDc1MHB4LCBhIHR1dHRvIHJpcXVhZHJvIGRhIDc1MHB4XHJcbmNvbnN0IFBBTkVMX0lNQUdFX0NMQVNTID1cclxuICAnYWJzb2x1dGUgaW5zZXQteC0wIHRvcC00IG14LWF1dG8gaC1bY2FsYygxMDAlLTFyZW0pXSB3LWF1dG8gbWF4LXctZnVsbCByb3VuZGVkLWxnIG9iamVjdC1jb250YWluIG1kOmluc2V0LTAgbWQ6c2l6ZS1mdWxsIG1kOnJvdW5kZWQtbm9uZSBtZDpvYmplY3QtY292ZXInO1xyXG5cclxuY29uc3QgY2FjaGUgPSBuZXcgTWFwKCk7XHJcbi8vIElsIGNvbnRlbnV0byBkaXBlbmRlIGRhbCBjYXJyZWxsbyAocXVhbnRpdMOgIG1hc3NpbWEgZSB1bml0w6AgZ2nDoCBuZWwgY2FycmVsbG8sIHNuaXBwZXRzL3Byb2R1Y3QtcXVhbnRpdHkubGlxdWlkOyBcIk1hc3NpbW9cclxuLy8gbmVsIGNhcnJlbGxvXCIgc3VsIHB1bHNhbnRlKTogZG9wbyBvZ25pIG1vZGlmaWNhLCBkZWwgdGVtYSBvIGRpIHVuJ2FwcCwgbGEgY29waWEgaW4gY2FjaGUgbm9uIHZhbGUgcGnDuVxyXG5kb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjYXJ0OnNlY3Rpb25zLXJlbmRlcmVkJywgKCkgPT4gY2FjaGUuY2xlYXIoKSk7XHJcbmNvbnN0IGNsYW1wID0gKHZhbHVlLCBtaW4sIG1heCkgPT4gTWF0aC5taW4obWF4LCBNYXRoLm1heChtaW4sIHZhbHVlKSk7XHJcbmNvbnN0IGNlbnRlck9mID0gKHJlY3QpID0+ICh7IHg6IHJlY3QubGVmdCArIHJlY3Qud2lkdGggLyAyLCB5OiByZWN0LnRvcCArIHJlY3QuaGVpZ2h0IC8gMiB9KTtcclxuXHJcbi8qKiBIVE1MIGRlbGxhIHNlY3Rpb24gcXVpY2stdmlldyBwZXIgaWwgcHJvZG90dG8gYHVybGAgKHVuYSByaWNoaWVzdGEgcGVyIFVSTDsgcml0ZW50YXRhIHNlIGZhbGxpc2NlKS4gKi9cclxuZnVuY3Rpb24gbG9hZCh1cmwpIHtcclxuICBsZXQgcmVxdWVzdCA9IGNhY2hlLmdldCh1cmwpO1xyXG4gIGlmICghcmVxdWVzdCkge1xyXG4gICAgY29uc3Qgc2VjdGlvblVybCA9IG5ldyBVUkwodXJsLCB3aW5kb3cubG9jYXRpb24ub3JpZ2luKTtcclxuICAgIHNlY3Rpb25Vcmwuc2VhcmNoUGFyYW1zLnNldCgnc2VjdGlvbl9pZCcsIFNFQ1RJT05fSUQpO1xyXG4gICAgcmVxdWVzdCA9IGZldGNoKHNlY3Rpb25VcmwpLnRoZW4oKHJlc3BvbnNlKSA9PiB7XHJcbiAgICAgIGlmICghcmVzcG9uc2Uub2spIHRocm93IG5ldyBFcnJvcihgSFRUUCAke3Jlc3BvbnNlLnN0YXR1c31gKTtcclxuICAgICAgcmV0dXJuIHJlc3BvbnNlLnRleHQoKTtcclxuICAgIH0pO1xyXG4gICAgcmVxdWVzdC5jYXRjaCgoKSA9PiBjYWNoZS5kZWxldGUodXJsKSk7XHJcbiAgICBjYWNoZS5zZXQodXJsLCByZXF1ZXN0KTtcclxuICB9XHJcbiAgcmV0dXJuIHJlcXVlc3Q7XHJcbn1cclxuXHJcbmNvbnN0IGlzT25TY3JlZW4gPSAocmVjdCkgPT5cclxuICByZWN0LndpZHRoID4gMCAmJiByZWN0LmJvdHRvbSA+IDAgJiYgcmVjdC5yaWdodCA+IDAgJiYgcmVjdC50b3AgPCB3aW5kb3cuaW5uZXJIZWlnaHQgJiYgcmVjdC5sZWZ0IDwgd2luZG93LmlubmVyV2lkdGg7XHJcblxyXG4vKipcclxuICogUGllZ2EgcGVyIHVubyBzcG9zdGFtZW50byBkYSBgZnJvbWAgYSBgdG9gIChyZXR0YW5nb2xpKTogaW5jbGluYXppb25lIGRpIGJhc2UgcGnDuSByb3RhemlvbmUgZSBza2V3XHJcbiAqIG5lbGxhIGRpcmV6aW9uZSBkZWwgbW92aW1lbnRvLiBSZXN0aXR1aXNjZSBpbCB0cmFuc2Zvcm0gcGVyIGBhbW91bnRgIDAgKHBpYXR0bykg4oCmIDEgKHBpZWdhIG1hc3NpbWEpO1xyXG4gKiBsZSBmdW56aW9uaSBzb25vIHNlbXByZSBsZSBzdGVzc2UsIGNvc8OsIGlsIGJyb3dzZXIgbGUgaW50ZXJwb2xhLlxyXG4gKi9cclxuZnVuY3Rpb24gd2FycChmcm9tLCB0bykge1xyXG4gIGNvbnN0IGEgPSBjZW50ZXJPZihmcm9tKTtcclxuICBjb25zdCBiID0gY2VudGVyT2YodG8pO1xyXG4gIGNvbnN0IG54ID0gY2xhbXAoKGIueCAtIGEueCkgLyB3aW5kb3cuaW5uZXJXaWR0aCwgLTEsIDEpO1xyXG4gIGNvbnN0IG55ID0gY2xhbXAoKGIueSAtIGEueSkgLyB3aW5kb3cuaW5uZXJIZWlnaHQsIC0xLCAxKTtcclxuICBjb25zdCByeCA9IEJBU0VfVElMVCAtIG55ICogRElSRUNUSU9OX1RJTFQ7XHJcbiAgY29uc3QgcnkgPSBueCAqIERJUkVDVElPTl9USUxUO1xyXG4gIGNvbnN0IGt4ID0gLW54ICogRElSRUNUSU9OX1NLRVc7XHJcbiAgY29uc3Qga3kgPSAoLW55ICogRElSRUNUSU9OX1NLRVcpIC8gMjtcclxuICByZXR1cm4gKGFtb3VudCkgPT5cclxuICAgIGBwZXJzcGVjdGl2ZSgke1BFUlNQRUNUSVZFfXB4KSByb3RhdGVYKCR7cnggKiBhbW91bnR9ZGVnKSByb3RhdGVZKCR7cnkgKiBhbW91bnR9ZGVnKSBgICtcclxuICAgIGBza2V3KCR7a3ggKiBhbW91bnR9ZGVnLCAke2t5ICogYW1vdW50fWRlZylgO1xyXG59XHJcblxyXG4vKiogdHJhbnNsYXRlICsgc2NhbGUgY2hlIHBvcnRhbm8gaWwgcmV0dGFuZ29sbyBgcmVjdGAgKHNlbnphIHRyYXNmb3JtYXppb25pKSBzdWwgcmV0dGFuZ29sbyBgdGFyZ2V0YC4gKi9cclxuZnVuY3Rpb24gZmxpcChyZWN0LCB0YXJnZXQpIHtcclxuICBjb25zdCBhID0gY2VudGVyT2YocmVjdCk7XHJcbiAgY29uc3QgYiA9IGNlbnRlck9mKHRhcmdldCk7XHJcbiAgcmV0dXJuIHsgdHJhbnNsYXRlOiBgJHtiLnggLSBhLnh9cHggJHtiLnkgLSBhLnl9cHhgLCBzY2FsZTogYCR7dGFyZ2V0LndpZHRoIC8gcmVjdC53aWR0aH0gJHt0YXJnZXQuaGVpZ2h0IC8gcmVjdC5oZWlnaHR9YCB9O1xyXG59XHJcblxyXG4vKiogUmFnZ2kgZGVsIHJpcXVhZHJvIGBpbm5lcmAgZGVudHJvIGBvdXRlcmA6IGFycm90b25kYXRpIHNvbG8gZ2xpIGFuZ29saSBjaGUgY29pbmNpZG9ubyBjb24gcXVlbGxpIGRlbCBjb250ZW5pdG9yZS4gKi9cclxuZnVuY3Rpb24gY29ybmVyUmFkaWkoaW5uZXIsIG91dGVyLCByYWRpdXMpIHtcclxuICBjb25zdCBuZWFyID0gKGEsIGIpID0+IE1hdGguYWJzKGEgLSBiKSA8IDE7XHJcbiAgY29uc3QgY29ybmVyID0gKHgsIHkpID0+IChuZWFyKGlubmVyW3hdLCBvdXRlclt4XSkgJiYgbmVhcihpbm5lclt5XSwgb3V0ZXJbeV0pID8gcmFkaXVzIDogJzBweCcpO1xyXG4gIHJldHVybiBgJHtjb3JuZXIoJ2xlZnQnLCAndG9wJyl9ICR7Y29ybmVyKCdyaWdodCcsICd0b3AnKX0gJHtjb3JuZXIoJ3JpZ2h0JywgJ2JvdHRvbScpfSAke2Nvcm5lcignbGVmdCcsICdib3R0b20nKX1gO1xyXG59XHJcblxyXG4vKiogSW1tYWdpbmUgZGVjb3JhdGl2YSBjb24gbGEgc3Rlc3NhIHNvcmdlbnRlIGdpw6AgY2FyaWNhdGEgZGkgYGltYWdlYC4gKi9cclxuZnVuY3Rpb24gY29weUltYWdlKGltYWdlLCBjbGFzc05hbWUpIHtcclxuICBjb25zdCBjb3B5ID0gbmV3IEltYWdlKCk7XHJcbiAgY29weS5zcmMgPSBpbWFnZS5jdXJyZW50U3JjIHx8IGltYWdlLnNyYztcclxuICAvLyBQcm9wb3J6aW9uaSBub3RlIGRhIHN1Yml0bzogbGEgdGVzc2VyYSBoYSBnacOgIGxhIHN1YSBtaXN1cmEgcXVhbmRvIHNpIGNhbGNvbGEgZG92ZSBmYXIgYXR0ZXJyYXJlIGlsIHZvbG9cclxuICBjb3B5LndpZHRoID0gaW1hZ2UubmF0dXJhbFdpZHRoO1xyXG4gIGNvcHkuaGVpZ2h0ID0gaW1hZ2UubmF0dXJhbEhlaWdodDtcclxuICBjb3B5LmFsdCA9ICcnO1xyXG4gIGNvcHkuY2xhc3NOYW1lID0gY2xhc3NOYW1lO1xyXG4gIHJldHVybiBjb3B5O1xyXG59XHJcblxyXG5jb25zdCByZWN0RnJhbWUgPSAocmVjdCkgPT4gKHtcclxuICB3aWR0aDogYCR7cmVjdC53aWR0aH1weGAsXHJcbiAgaGVpZ2h0OiBgJHtyZWN0LmhlaWdodH1weGAsXHJcbiAgdHJhbnNsYXRlOiBgJHtyZWN0LmxlZnR9cHggJHtyZWN0LnRvcH1weGAsXHJcbn0pO1xyXG5cclxuY2xhc3MgUXVpY2tWaWV3IGV4dGVuZHMgSFRNTEVsZW1lbnQge1xyXG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xyXG4gICAgdGhpcy5kaWFsb2cgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ2RpYWxvZycpO1xyXG4gICAgdGhpcy5iYWNrZHJvcCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtcXVpY2stdmlldy1iYWNrZHJvcF0nKTtcclxuICAgIHRoaXMucGFuZWwgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1aWNrLXZpZXctcGFuZWxdJyk7XHJcbiAgICB0aGlzLmNvbnRlbnQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1aWNrLXZpZXctY29udGVudF0nKTtcclxuICAgIHRoaXMuc2tlbGV0b24gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ3RlbXBsYXRlW2RhdGEtcXVpY2stdmlldy1za2VsZXRvbl0nKTtcclxuICAgIGlmICghdGhpcy5kaWFsb2cgfHwgIXRoaXMucGFuZWwgfHwgIXRoaXMuY29udGVudCB8fCAhdGhpcy5za2VsZXRvbikgcmV0dXJuO1xyXG5cclxuICAgIHRoaXMuYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XHJcbiAgICBjb25zdCBzaWduYWwgPSB0aGlzLmFib3J0LnNpZ25hbDtcclxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2ssIHsgc2lnbmFsIH0pO1xyXG4gICAgLy8gSW50ZW56aW9uZSBkaSBhcHJpcmUgbGEgcGFnaW5hIHByb2RvdHRvOiBwb2ludGVyZG93biBjb3ByZSBpbCB0b2NjbywgY2hlIG5vbiBoYSB1biBwYXNzYWdnaW8gZGVsIHB1bnRhdG9yZVxyXG4gICAgZm9yIChjb25zdCB0eXBlIG9mIFsncG9pbnRlcm92ZXInLCAncG9pbnRlcmRvd24nLCAnZm9jdXNpbiddKSB0aGlzLmFkZEV2ZW50TGlzdGVuZXIodHlwZSwgdGhpcy5vbkRldGFpbHNJbnRlbnQsIHsgc2lnbmFsIH0pO1xyXG4gICAgLy8gRXNjOiBjaGl1c3VyYSBhbmltYXRhIGludmVjZSBkaSBxdWVsbGEgaW1tZWRpYXRhIGRlbCBicm93c2VyXHJcbiAgICB0aGlzLmRpYWxvZy5hZGRFdmVudExpc3RlbmVyKCdjYW5jZWwnLCB0aGlzLm9uQ2FuY2VsLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMuZGlhbG9nLmFkZEV2ZW50TGlzdGVuZXIoJ2Nsb3NlJywgdGhpcy5jbGVhbnVwLCB7IHNpZ25hbCB9KTtcclxuICB9XHJcblxyXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xyXG4gICAgdGhpcy5hYm9ydD8uYWJvcnQoKTtcclxuICAgIGlmICh0aGlzLmRpYWxvZz8ub3BlbikgdGhpcy5kaWFsb2cuY2xvc2UoKTtcclxuICAgIHRoaXMuY2xlYW51cCgpO1xyXG4gIH1cclxuXHJcbiAgLyoqIFJpY2hpZWRlIGluIGFudGljaXBvIGlsIGNvbnRlbnV0byAoZXMuIHB1bnRhdG9yZSBzb3ByYSBpbCB0cmlnZ2VyKS4gKi9cclxuICBwcmVmZXRjaCh1cmwpIHtcclxuICAgIGxvYWQodXJsKS5jYXRjaCgoKSA9PiB7fSk7XHJcbiAgfVxyXG5cclxuICAvKipcclxuICAgKiBBcHJlIGwnYW50ZXByaW1hIGRlbCBwcm9kb3R0byBgdXJsYC5cclxuICAgKiBAcGFyYW0ge29iamVjdH0gb3B0aW9uc1xyXG4gICAqIEBwYXJhbSB7c3RyaW5nfSBvcHRpb25zLnVybCAgICAgICAgVVJMIGRlbCBwcm9kb3R0byAocHJvZHVjdC51cmwpXHJcbiAgICogQHBhcmFtIHtIVE1MRWxlbWVudH0gW29wdGlvbnMub3JpZ2luXSAgcmlxdWFkcm8gZGVsbGEgY2FyZCBkYSBjdWkgcGFydGUgbCdhbmltYXppb25lIChjb24gbGEgc3VhIDxpbWc+KVxyXG4gICAqIEBwYXJhbSB7c3RyaW5nfSBbb3B0aW9ucy5sYWJlbF0gICAgbm9tZSBhY2Nlc3NpYmlsZSBkZWwgZGlhbG9nIGZpbmNow6kgaWwgY29udGVudXRvIG5vbiDDqCBjYXJpY2F0b1xyXG4gICAqL1xyXG4gIHNob3coeyB1cmwsIG9yaWdpbiA9IG51bGwsIGxhYmVsID0gJycgfSkge1xyXG4gICAgaWYgKCF0aGlzLmRpYWxvZyB8fCB0aGlzLmRpYWxvZy5vcGVuKSByZXR1cm47XHJcbiAgICBjb25zdCByZXF1ZXN0ID0gKHRoaXMucmVxdWVzdCA9IFN5bWJvbCh1cmwpKTtcclxuICAgIHRoaXMub3JpZ2luID0gb3JpZ2luO1xyXG5cclxuICAgIHRoaXMuZGlhbG9nLnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1sYWJlbGxlZGJ5Jyk7XHJcbiAgICB0aGlzLmRpYWxvZy5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBsYWJlbCk7XHJcbiAgICB0aGlzLmNvbnRlbnQucmVwbGFjZUNoaWxkcmVuKHRoaXMuc2tlbGV0b24uY29udGVudC5jbG9uZU5vZGUodHJ1ZSkpO1xyXG4gICAgY29uc3Qgb3JpZ2luSW1hZ2UgPSBvcmlnaW4/LnF1ZXJ5U2VsZWN0b3IoJ2ltZycpO1xyXG4gICAgY29uc3QgbWVkaWEgPSB0aGlzLmNvbnRlbnQucXVlcnlTZWxlY3RvcignW2RhdGEtcXVpY2stdmlldy1tZWRpYV0nKTtcclxuICAgIGlmIChvcmlnaW5JbWFnZSAmJiBtZWRpYSkgbWVkaWEuYXBwZW5kKGNvcHlJbWFnZShvcmlnaW5JbWFnZSwgUEFORUxfSU1BR0VfQ0xBU1MpKTtcclxuXHJcbiAgICB0aGlzLmRpYWxvZy5zaG93TW9kYWwoKTtcclxuICAgIC8vIElsIGRpYWxvZyDDqCBsYXJnbyAxMDB2dzogbGEgcG9zaXppb25lIGRlbCBwYW5uZWxsbyBub24gY2FtYmlhIHF1YW5kbywgcXVhbGNoZSBmb3RvZ3JhbW1hIGRvcG8gKExlbmlzLCB2ZWRpXHJcbiAgICAvLyBmcm9udGVuZC9zdHlsZXMvc2Nyb2xsLWxvY2suY3NzKSwgbGEgYmFycmEgc3BhcmlzY2VcclxuICAgIHRoaXMucGFuZWxSZWN0ID0gdGhpcy5wYW5lbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcclxuICAgIGlmICghcHJlZmVyc1JlZHVjZWRNb3Rpb24oKSkgdGhpcy5hbmltYXRlT3BlbihvcmlnaW5JbWFnZSwgbWVkaWEpO1xyXG5cclxuICAgIGxvYWQodXJsKVxyXG4gICAgICAudGhlbigoaHRtbCkgPT4gcmVxdWVzdCA9PT0gdGhpcy5yZXF1ZXN0ICYmIHRoaXMucmVuZGVyKGh0bWwpKVxyXG4gICAgICAuY2F0Y2goKCkgPT4gcmVxdWVzdCA9PT0gdGhpcy5yZXF1ZXN0ICYmIHRoaXMucmVuZGVyRXJyb3IodXJsKSk7XHJcbiAgfVxyXG5cclxuICAvKiogQ2hpdXN1cmEgYW5pbWF0YTsgbGEgcHJvbWlzZSBzaSByaXNvbHZlIGEgZGlhbG9nIGNoaXVzby4gKi9cclxuICBjbG9zZSgpIHtcclxuICAgIGlmICghdGhpcy5kaWFsb2c/Lm9wZW4pIHJldHVybiBQcm9taXNlLnJlc29sdmUoKTtcclxuICAgIHRoaXMuY2xvc2luZyA/Pz0gdGhpcy5hbmltYXRlQ2xvc2UoKVxyXG4gICAgICAuY2F0Y2goKCkgPT4ge30pXHJcbiAgICAgIC50aGVuKCgpID0+IHRoaXMuZGlhbG9nLmNsb3NlKCkpO1xyXG4gICAgcmV0dXJuIHRoaXMuY2xvc2luZztcclxuICB9XHJcblxyXG4gIC8qKiBDaGlhbWF0YSBkYSA8cHJvZHVjdC1wYWdlPiBkb3BvIGwnYWdnaXVudGEgYWwgY2FycmVsbG86IGNvbCBjYXJyZWxsbyBhIGNhc3NldHRvIGwnYW50ZXByaW1hIGxhc2NpYSBpbCBwb3N0by4gKi9cclxuICBhZnRlckFkZFRvQ2FydCgpIHtcclxuICAgIHJldHVybiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCdjYXJ0LWRyYXdlcicpID8gdGhpcy5jbG9zZSgpIDogUHJvbWlzZS5yZXNvbHZlKCk7XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gQ29udGVudXRvICovXHJcblxyXG4gIHJlbmRlcihodG1sKSB7XHJcbiAgICBpZiAoIXRoaXMuZGlhbG9nLm9wZW4gfHwgdGhpcy5jbG9zaW5nKSByZXR1cm47XHJcbiAgICBjb25zdCByb290ID0gbmV3IERPTVBhcnNlcigpLnBhcnNlRnJvbVN0cmluZyhodG1sLCAndGV4dC9odG1sJykucXVlcnlTZWxlY3RvcignW2RhdGEtcXVpY2stdmlldy1yb290XScpO1xyXG4gICAgaWYgKCFyb290KSB0aHJvdyBuZXcgRXJyb3IoJ1txdWljay12aWV3XSBjb250ZW51dG8gbm9uIHRyb3ZhdG8nKTtcclxuXHJcbiAgICAvLyBMJ2ltbWFnaW5lIGRlbGxhIGNhcmQgcmVzdGEgc290dG8gcXVlbGxhIGRlbCBwcm9kb3R0byBmaW5jaMOpIHF1ZXN0YSBub24gw6ggY2FyaWNhdGFcclxuICAgIGNvbnN0IHBsYWNlaG9sZGVyID0gdGhpcy5jb250ZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1aWNrLXZpZXctbWVkaWFdIGltZycpO1xyXG4gICAgY29uc3QgbWVkaWEgPSByb290LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1aWNrLXZpZXctbWVkaWFdJyk7XHJcbiAgICBpZiAocGxhY2Vob2xkZXIgJiYgbWVkaWEpIG1lZGlhLnByZXBlbmQocGxhY2Vob2xkZXIpO1xyXG5cclxuICAgIHRoaXMuY29udGVudC5yZXBsYWNlQ2hpbGRyZW4ocm9vdCk7XHJcblxyXG4gICAgY29uc3QgdGl0bGUgPSB0aGlzLmNvbnRlbnQucXVlcnlTZWxlY3RvcignW2RhdGEtcXVpY2stdmlldy10aXRsZV0nKTtcclxuICAgIGlmICh0aXRsZSkge1xyXG4gICAgICB0aXRsZS5pZCB8fD0gYCR7dGhpcy5pZH0tdGl0bGVgO1xyXG4gICAgICB0aGlzLmRpYWxvZy5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnKTtcclxuICAgICAgdGhpcy5kaWFsb2cuc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsbGVkYnknLCB0aXRsZS5pZCk7XHJcbiAgICB9XHJcbiAgICBjb25zdCBpbmZvID0gdGhpcy5jb250ZW50LnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtcGFnZSA+IDpsYXN0LWNoaWxkJyk7XHJcbiAgICBpZiAoaW5mbyAmJiAhcHJlZmVyc1JlZHVjZWRNb3Rpb24oKSkgYW5pbWF0ZShpbmZvLCB7IG9wYWNpdHk6IFswLCAxXSB9LCB7IGR1cmF0aW9uOiAwLjI1IH0pO1xyXG4gIH1cclxuXHJcbiAgcmVuZGVyRXJyb3IodXJsKSB7XHJcbiAgICBpZiAoIXRoaXMuZGlhbG9nLm9wZW4gfHwgdGhpcy5jbG9zaW5nKSByZXR1cm47XHJcbiAgICBjb25zdCBib3ggPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcclxuICAgIGJveC5jbGFzc05hbWUgPSAnZmxleCBzaXplLWZ1bGwgZmxleC1jb2wgaXRlbXMtY2VudGVyIGp1c3RpZnktY2VudGVyIGdhcC00IHAtOCB0ZXh0LWNlbnRlcic7XHJcbiAgICBjb25zdCBtZXNzYWdlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgncCcpO1xyXG4gICAgbWVzc2FnZS5jbGFzc05hbWUgPSAndGV4dC1ib2R5IHRleHQtZm9yZWdyb3VuZCc7XHJcbiAgICBtZXNzYWdlLnNldEF0dHJpYnV0ZSgncm9sZScsICdhbGVydCcpO1xyXG4gICAgbWVzc2FnZS50ZXh0Q29udGVudCA9IHRoaXMuZGF0YXNldC5lcnJvcjtcclxuICAgIGNvbnN0IGxpbmsgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdhJyk7XHJcbiAgICBsaW5rLmNsYXNzTmFtZSA9ICdidXR0b24gYnV0dG9uLXByaW1hcnknO1xyXG4gICAgbGluay5ocmVmID0gdXJsO1xyXG4gICAgbGluay50ZXh0Q29udGVudCA9IHRoaXMuZGF0YXNldC52aWV3UHJvZHVjdDtcclxuICAgIGJveC5hcHBlbmQobWVzc2FnZSwgbGluayk7XHJcbiAgICB0aGlzLmNvbnRlbnQucmVwbGFjZUNoaWxkcmVuKGJveCk7XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gQW5pbWF6aW9uaSAqL1xyXG5cclxuICBhbmltYXRlT3BlbihvcmlnaW5JbWFnZSwgbWVkaWEpIHtcclxuICAgIGNvbnN0IGZyb20gPSB0aGlzLm9yaWdpbj8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XHJcbiAgICBhbmltYXRlKHRoaXMuYmFja2Ryb3AsIHsgb3BhY2l0eTogWzAsIDFdIH0sIHsgZHVyYXRpb246IDAuMyB9KTtcclxuXHJcbiAgICBpZiAoIWZyb20gfHwgIWlzT25TY3JlZW4oZnJvbSkpIHtcclxuICAgICAgYW5pbWF0ZSh0aGlzLnBhbmVsLCB7IG9wYWNpdHk6IFswLCAxXSwgc2NhbGU6IFswLjk2LCAxXSB9LCB7IGR1cmF0aW9uOiAwLjI1LCBlYXNlOiAnZWFzZU91dCcgfSk7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuXHJcbiAgICAvLyBBcnJpdm8gZGVsbCdpbW1hZ2luZSBtaXN1cmF0byBwcmltYSBkaSBhbmltYXJlIGlsIHBhbm5lbGxvOiBkb3BvLCBsZSBzdWUgdHJhc2Zvcm1hemlvbmkgZmFsc2VyZWJiZXJvIGxhIG1pc3VyYVxyXG4gICAgY29uc3QgbGFuZGluZyA9IG1lZGlhICYmIHRoaXMubWVkaWFGcmFtZShtZWRpYSk7XHJcbiAgICBjb25zdCBiZW5kID0gd2FycChmcm9tLCB0aGlzLnBhbmVsUmVjdCk7XHJcbiAgICBjb25zdCBzdGFydCA9IGZsaXAodGhpcy5wYW5lbFJlY3QsIGZyb20pO1xyXG4gICAgLy8gSWwgcGFubmVsbG8gbmFzY2UgZGFsbGEgY2FyZDogZGVmb3JtYXRvIGUgcGllZ2F0bywgc2kgZGlzdGVuZGUgY29uIGxhIG1vbGxhXHJcbiAgICBjb25zdCBwYW5lbE9wZW5pbmcgPSBhbmltYXRlKFxyXG4gICAgICB0aGlzLnBhbmVsLFxyXG4gICAgICB7IHRyYW5zbGF0ZTogW3N0YXJ0LnRyYW5zbGF0ZSwgJzBweCAwcHgnXSwgc2NhbGU6IFtzdGFydC5zY2FsZSwgJzEgMSddLCB0cmFuc2Zvcm06IFtiZW5kKDEpLCBiZW5kKDApXSB9LFxyXG4gICAgICBPUEVOX1NQUklORyxcclxuICAgICk7XHJcbiAgICBhbmltYXRlKHRoaXMucGFuZWwsIHsgb3BhY2l0eTogWzAsIDFdIH0sIHsgZHVyYXRpb246IDAuMiB9KTtcclxuICAgIGFuaW1hdGUodGhpcy5jb250ZW50LCB7IG9wYWNpdHk6IFswLCAxXSB9LCB7IGR1cmF0aW9uOiAwLjI1LCBkZWxheTogMC4yIH0pO1xyXG5cclxuICAgIGlmICghb3JpZ2luSW1hZ2UgfHwgIW1lZGlhKSByZXR1cm47XHJcbiAgICBjb25zdCBnaG9zdCA9IHRoaXMuY3JlYXRlR2hvc3Qob3JpZ2luSW1hZ2UsIGZyb20sIGdldENvbXB1dGVkU3R5bGUodGhpcy5vcmlnaW4pLmJvcmRlclJhZGl1cyk7XHJcbiAgICAvLyBMYSBjYXJkIFwic2kgc3RhY2NhXCI6IG5hc2Nvc3RhIChmaW5jaMOpIGwnYW50ZXByaW1hIMOoIGFwZXJ0YSkgYXBwZW5hIGxhIGNvcGlhIGluIHZvbG8gw6ggcHJvbnRhXHJcbiAgICBnaG9zdFxyXG4gICAgICAucXVlcnlTZWxlY3RvcignaW1nJylcclxuICAgICAgLmRlY29kZSgpXHJcbiAgICAgIC5jYXRjaCgoKSA9PiB7fSlcclxuICAgICAgLnRoZW4oKCkgPT4gdGhpcy5kaWFsb2cub3BlbiAmJiAhdGhpcy5jbG9zaW5nICYmIHRoaXMub3JpZ2luICYmICh0aGlzLm9yaWdpbi5zdHlsZS52aXNpYmlsaXR5ID0gJ2hpZGRlbicpKTtcclxuXHJcbiAgICBjb25zdCBmbGlnaHQgPSBhbmltYXRlKGdob3N0LCB7IC4uLnRoaXMuZnJhbWVzKGZyb20sIGxhbmRpbmcucmVjdCksIGJvcmRlclJhZGl1czogbGFuZGluZy5yYWRpdXMgfSwgT1BFTl9TUFJJTkcpO1xyXG4gICAgYW5pbWF0ZShnaG9zdCwgeyB0cmFuc2Zvcm06IFtiZW5kKDApLCBiZW5kKDEpLCBiZW5kKDApXSB9LCBXQVJQX1RJTUlORyk7XHJcbiAgICAvLyBMYSBjb3BpYSBsYXNjaWEgaWwgcG9zdG8gYWxsJ2ltbWFnaW5lIHZlcmEgYSBwYW5uZWxsbyBmZXJtbyBlIHNmdW1hbmRvOiBuZXNzdW5vIHNjYXR0byBhbmNoZSBzZSBsZSBkdWVcclxuICAgIC8vIGltbWFnaW5pIG5vbiBjb2luY2lkb25vIGFsIHBpeGVsIChlcy4gcml0YWdsaW8gb2JqZWN0LWNvdmVyIGRpdmVyc28gdHJhIGNhcmQgZSBhbnRlcHJpbWEpXHJcbiAgICBQcm9taXNlLmFsbChbZmxpZ2h0LCBwYW5lbE9wZW5pbmddKVxyXG4gICAgICAudGhlbigoKSA9PiBnaG9zdCA9PT0gdGhpcy5naG9zdCAmJiBhbmltYXRlKGdob3N0LCB7IG9wYWNpdHk6IFsxLCAwXSB9LCB7IGR1cmF0aW9uOiAwLjE1LCBlYXNlOiAnZWFzZU91dCcgfSkpXHJcbiAgICAgIC5jYXRjaCgoKSA9PiB7fSlcclxuICAgICAgLnRoZW4oKCkgPT4gZ2hvc3QgPT09IHRoaXMuZ2hvc3QgJiYgdGhpcy5yZW1vdmVHaG9zdCgpKTtcclxuICB9XHJcblxyXG4gIGFzeW5jIGFuaW1hdGVDbG9zZSgpIHtcclxuICAgIGlmIChwcmVmZXJzUmVkdWNlZE1vdGlvbigpKSByZXR1cm47XHJcbiAgICB0aGlzLnJlbW92ZUdob3N0KCk7XHJcblxyXG4gICAgLy8gUmV0dGFuZ29sbyBkZWwgcGFubmVsbG8gc2VuemEgdHJhc2Zvcm1hemlvbmkgKHJpbGV0dG8gc2UgbmVsIGZyYXR0ZW1wbyDDqCBjYW1iaWF0YSBsYSBmaW5lc3RyYSlcclxuICAgIGlmICh0aGlzLnBhbmVsLmdldEFuaW1hdGlvbnMoKS5sZW5ndGggPT09IDApIHRoaXMucGFuZWxSZWN0ID0gdGhpcy5wYW5lbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcclxuICAgIGNvbnN0IHRvID0gdGhpcy5vcmlnaW4/LmlzQ29ubmVjdGVkID8gdGhpcy5vcmlnaW4uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkgOiBudWxsO1xyXG4gICAgY29uc3QgYW5pbWF0aW9ucyA9IFtcclxuICAgICAgYW5pbWF0ZSh0aGlzLmJhY2tkcm9wLCB7IG9wYWNpdHk6IDAgfSwgeyBkdXJhdGlvbjogMC4zIH0pLFxyXG4gICAgICBhbmltYXRlKHRoaXMuY29udGVudCwgeyBvcGFjaXR5OiAwIH0sIHsgZHVyYXRpb246IDAuMTIgfSksXHJcbiAgICBdO1xyXG5cclxuICAgIGlmICghdG8gfHwgIWlzT25TY3JlZW4odG8pKSB7XHJcbiAgICAgIGFuaW1hdGlvbnMucHVzaChhbmltYXRlKHRoaXMucGFuZWwsIHsgb3BhY2l0eTogMCwgc2NhbGU6IDAuOTYgfSwgeyBkdXJhdGlvbjogMC4yLCBlYXNlOiAnZWFzZUluJyB9KSk7XHJcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKGFuaW1hdGlvbnMpO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcblxyXG4gICAgY29uc3QgYmVuZCA9IHdhcnAodGhpcy5wYW5lbFJlY3QsIHRvKTtcclxuICAgIGNvbnN0IGVuZCA9IGZsaXAodGhpcy5wYW5lbFJlY3QsIHRvKTtcclxuICAgIGFuaW1hdGlvbnMucHVzaChcclxuICAgICAgYW5pbWF0ZSh0aGlzLnBhbmVsLCB7IHRyYW5zbGF0ZTogZW5kLnRyYW5zbGF0ZSwgc2NhbGU6IGVuZC5zY2FsZSwgdHJhbnNmb3JtOiBbYmVuZCgwKSwgYmVuZCgxKV0gfSwgQ0xPU0VfVFdFRU4pLFxyXG4gICAgICBhbmltYXRlKHRoaXMucGFuZWwsIHsgb3BhY2l0eTogMCB9LCB7IGR1cmF0aW9uOiAwLjIsIGRlbGF5OiAwLjEyIH0pLFxyXG4gICAgKTtcclxuXHJcbiAgICAvLyBMJ2ltbWFnaW5lIGRlbCBwcm9kb3R0byB0b3JuYSBuZWxsYSBjYXJkIChsYSB2YXJpYW50ZSBzY2VsdGEgcHXDsiBhdmVybGEgY2FtYmlhdGEpXHJcbiAgICBjb25zdCBtZWRpYSA9IHRoaXMuY29udGVudC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1xdWljay12aWV3LW1lZGlhXScpO1xyXG4gICAgY29uc3QgaW1hZ2UgPSBtZWRpYT8ucXVlcnlTZWxlY3RvcignaW1nOmxhc3Qtb2YtdHlwZScpO1xyXG4gICAgY29uc3Qgc3RhcnQgPSBpbWFnZT8uY29tcGxldGUgPyB0aGlzLm1lZGlhRnJhbWUobWVkaWEpIDogbnVsbDtcclxuICAgIC8vIFN1IG1vYmlsZSBpbCBwYW5uZWxsbyBzY29ycmU6IGNvbiBsJ2ltbWFnaW5lIGdpw6AgdXNjaXRhIGluIGFsdG8gbGEgY29waWEgcGFydGlyZWJiZSBkYSBmdW9yaSBkYWwgcGFubmVsbG9cclxuICAgIGlmIChzdGFydCAmJiBzdGFydC5yZWN0LnRvcCA+PSB0aGlzLnBhbmVsUmVjdC50b3AgLSAxKSB7XHJcbiAgICAgIGNvbnN0IGdob3N0ID0gdGhpcy5jcmVhdGVHaG9zdChpbWFnZSwgc3RhcnQucmVjdCwgc3RhcnQucmFkaXVzKTtcclxuICAgICAgYW5pbWF0aW9ucy5wdXNoKFxyXG4gICAgICAgIGFuaW1hdGUoZ2hvc3QsIHsgLi4udGhpcy5mcmFtZXMoc3RhcnQucmVjdCwgdG8pLCBib3JkZXJSYWRpdXM6IGdldENvbXB1dGVkU3R5bGUodGhpcy5vcmlnaW4pLmJvcmRlclJhZGl1cyB9LCBDTE9TRV9UV0VFTiksXHJcbiAgICAgICAgYW5pbWF0ZShnaG9zdCwgeyB0cmFuc2Zvcm06IFtiZW5kKDApLCBiZW5kKDEpLCBiZW5kKDApXSB9LCB7IC4uLldBUlBfVElNSU5HLCBkdXJhdGlvbjogQ0xPU0VfVFdFRU4uZHVyYXRpb24gfSksXHJcbiAgICAgICk7XHJcbiAgICB9XHJcbiAgICBhd2FpdCBQcm9taXNlLmFsbChhbmltYXRpb25zKTtcclxuICB9XHJcblxyXG4gIC8qKiBSaXF1YWRybyBlIHJhZ2dpIGRlbGwnaW1tYWdpbmUgbmVsIHBhbm5lbGxvOiBsYSB0ZXNzZXJhIHNvdHRvIGkgNzUwcHgsIHR1dHRvIGlsIHJpcXVhZHJvIG1lZGlhIGRhIDc1MHB4LiAqL1xyXG4gIG1lZGlhRnJhbWUobWVkaWEpIHtcclxuICAgIGNvbnN0IGltYWdlID0gbWVkaWEucXVlcnlTZWxlY3RvcignaW1nOmxhc3Qtb2YtdHlwZScpO1xyXG4gICAgY29uc3QgcmVjdCA9IChpbWFnZSA/PyBtZWRpYSkuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XHJcbiAgICBjb25zdCByYWRpdXMgPSBpbWFnZSA/IGdldENvbXB1dGVkU3R5bGUoaW1hZ2UpLmJvcmRlclRvcExlZnRSYWRpdXMgOiAnMHB4JztcclxuICAgIGlmIChyYWRpdXMgIT09ICcwcHgnKSByZXR1cm4geyByZWN0LCByYWRpdXMgfTtcclxuICAgIHJldHVybiB7IHJlY3QsIHJhZGl1czogY29ybmVyUmFkaWkocmVjdCwgdGhpcy5wYW5lbFJlY3QsIGdldENvbXB1dGVkU3R5bGUodGhpcy5wYW5lbCkuYm9yZGVyVG9wTGVmdFJhZGl1cykgfTtcclxuICB9XHJcblxyXG4gIC8qKiBQb3NpemlvbmUgZSBkaW1lbnNpb25pIGRlbGwnaW1tYWdpbmUgaW4gdm9sbywgZGEgYGZyb21gIGEgYHRvYC4gKi9cclxuICBmcmFtZXMoZnJvbSwgdG8pIHtcclxuICAgIGNvbnN0IGEgPSByZWN0RnJhbWUoZnJvbSk7XHJcbiAgICBjb25zdCBiID0gcmVjdEZyYW1lKHRvKTtcclxuICAgIHJldHVybiB7IHdpZHRoOiBbYS53aWR0aCwgYi53aWR0aF0sIGhlaWdodDogW2EuaGVpZ2h0LCBiLmhlaWdodF0sIHRyYW5zbGF0ZTogW2EudHJhbnNsYXRlLCBiLnRyYW5zbGF0ZV0gfTtcclxuICB9XHJcblxyXG4gIGNyZWF0ZUdob3N0KGltYWdlLCByZWN0LCByYWRpdXMpIHtcclxuICAgIHRoaXMucmVtb3ZlR2hvc3QoKTtcclxuICAgIGNvbnN0IGdob3N0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XHJcbiAgICBnaG9zdC5zZXRBdHRyaWJ1dGUoJ2FyaWEtaGlkZGVuJywgJ3RydWUnKTtcclxuICAgIGdob3N0LmNsYXNzTmFtZSA9ICdwb2ludGVyLWV2ZW50cy1ub25lIGZpeGVkIHRvcC0wIGxlZnQtMCB6LTEwIG92ZXJmbG93LWhpZGRlbiBiZy1zdXJmYWNlIHNoYWRvdy01MDAnO1xyXG4gICAgT2JqZWN0LmFzc2lnbihnaG9zdC5zdHlsZSwgcmVjdEZyYW1lKHJlY3QpLCB7IGJvcmRlclJhZGl1czogcmFkaXVzIH0pO1xyXG4gICAgZ2hvc3QuYXBwZW5kKGNvcHlJbWFnZShpbWFnZSwgJ3NpemUtZnVsbCBvYmplY3QtY292ZXInKSk7XHJcbiAgICB0aGlzLmRpYWxvZy5hcHBlbmQoZ2hvc3QpO1xyXG4gICAgdGhpcy5naG9zdCA9IGdob3N0O1xyXG4gICAgcmV0dXJuIGdob3N0O1xyXG4gIH1cclxuXHJcbiAgcmVtb3ZlR2hvc3QoKSB7XHJcbiAgICB0aGlzLmdob3N0Py5yZW1vdmUoKTtcclxuICAgIHRoaXMuZ2hvc3QgPSBudWxsO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gRXZlbnRpICovXHJcblxyXG4gIG9uQ2xpY2sgPSAoZXZlbnQpID0+IHtcclxuICAgIGlmIChldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtcXVpY2stdmlldy1jbG9zZV0sIFtkYXRhLXF1aWNrLXZpZXctYmFja2Ryb3BdJykpIHRoaXMuY2xvc2UoKTtcclxuICB9O1xyXG5cclxuICBvbkNhbmNlbCA9IChldmVudCkgPT4ge1xyXG4gICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcclxuICAgIHRoaXMuY2xvc2UoKTtcclxuICB9O1xyXG5cclxuICAvKiogU2NhcmljYSBsJ2ltbWFnaW5lIHByaW5jaXBhbGUgZGVsbGEgcGFnaW5hIHByb2RvdHRvICh1bmEgdm9sdGEgc29sYSBwZXIgdmFyaWFudGU6IGlsIHRlbXBsYXRlIHZpZW5lIGNvbnN1bWF0bykuICovXHJcbiAgb25EZXRhaWxzSW50ZW50ID0gKGV2ZW50KSA9PiB7XHJcbiAgICBjb25zdCBwYXJ0ID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3Q/LignW2RhdGEtcHJvZHVjdC1wYXJ0PVwiZGV0YWlscy1saW5rXCJdJyk7XHJcbiAgICBjb25zdCB0ZW1wbGF0ZSA9IHBhcnQ/LnF1ZXJ5U2VsZWN0b3IoJ3RlbXBsYXRlW2RhdGEtcXVpY2stdmlldy1wcmVsb2FkXScpO1xyXG4gICAgaWYgKHRlbXBsYXRlICYmIGV2ZW50LnRhcmdldC5jbG9zZXN0KCdhJykpIHRlbXBsYXRlLnJlcGxhY2VXaXRoKHRlbXBsYXRlLmNvbnRlbnQpO1xyXG4gIH07XHJcblxyXG4gIC8qKiBEaWFsb2cgY2hpdXNvIChhbmNoZSBkYWwgYnJvd3NlciBzZW56YSBhbmltYXppb25lKTogc3RhdG8gaW5pemlhbGUsIGNhcmQgZGkgbnVvdm8gdmlzaWJpbGUuICovXHJcbiAgY2xlYW51cCA9ICgpID0+IHtcclxuICAgIHRoaXMucmVxdWVzdCA9IG51bGw7XHJcbiAgICB0aGlzLmNsb3NpbmcgPSBudWxsO1xyXG4gICAgdGhpcy5yZW1vdmVHaG9zdCgpO1xyXG4gICAgaWYgKHRoaXMub3JpZ2luKSB0aGlzLm9yaWdpbi5zdHlsZS52aXNpYmlsaXR5ID0gJyc7XHJcbiAgICB0aGlzLm9yaWdpbiA9IG51bGw7XHJcbiAgICBmb3IgKGNvbnN0IGVsZW1lbnQgb2YgW3RoaXMucGFuZWwsIHRoaXMuY29udGVudCwgdGhpcy5iYWNrZHJvcF0pIHtcclxuICAgICAgZWxlbWVudD8uZ2V0QW5pbWF0aW9ucygpLmZvckVhY2goKGFuaW1hdGlvbikgPT4gYW5pbWF0aW9uLmNhbmNlbCgpKTtcclxuICAgICAgZWxlbWVudD8ucmVtb3ZlQXR0cmlidXRlKCdzdHlsZScpO1xyXG4gICAgfVxyXG4gICAgdGhpcy5jb250ZW50Py5yZXBsYWNlQ2hpbGRyZW4oKTtcclxuICB9O1xyXG59XHJcblxyXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgncXVpY2stdmlldycpKSB7XHJcbiAgY3VzdG9tRWxlbWVudHMuZGVmaW5lKCdxdWljay12aWV3JywgUXVpY2tWaWV3KTtcclxufVxyXG4iXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBOEJBLElBQU0sYUFBYTtBQUduQixJQUFNLGNBQWM7Q0FBRSxNQUFNO0NBQVEsZ0JBQWdCO0NBQUssUUFBUTtBQUFFO0FBQ25FLElBQU0sY0FBYztDQUFFLFVBQVU7Q0FBTSxNQUFNO0VBQUM7RUFBSztFQUFHO0VBQUs7Q0FBQztBQUFFO0FBQzdELElBQU0sY0FBYztDQUFFLFVBQVU7Q0FBSyxPQUFPO0VBQUM7RUFBRztFQUFNO0NBQUM7Q0FBRyxNQUFNO0FBQVU7QUFDMUUsSUFBTSxjQUFjO0FBQ3BCLElBQU0sWUFBWTtBQUNsQixJQUFNLGlCQUFpQjtBQUN2QixJQUFNLGlCQUFpQjtBQUV2QixJQUFNLG9CQUNKO0FBRUYsSUFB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