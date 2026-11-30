const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./es.iJPt2S-F.js","./resolve-elements.BqurfTi0.js","./spring-value.DmmaT-iI.js","./spring.D11BzKLv.js","./linear.Dj-FxXQr.js"])))=>i.map(i=>d[i]);
import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as preventTouchFling } from "./touch-fling.DNVU-r70.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/entrypoints/ticker.js
/**
* Ticker — custom element <ticker-section> (sections/ticker.liquid): striscia di loghi o testi che scorre all'infinito.
* Codice originale del tema: dagli esempi "Ticker" di Motion+ si riprendono solo le idee, mai il codice.
*
* - Un'unica animazione WAAPI (motion/mini) del binario, lunga un gruppo di elementi, è la sorgente della posizione:
*   gira sul compositor, il trascinamento e il focus ne impostano il tempo, lo scroll le dà la sua timeline.
* - Copie del gruppo: quante bastano a coprire la striscia. Niente `inert`, che renderebbe non cliccabili i link
*   proprio dove passano sotto il mouse: `aria-hidden` e tabindex -1 li tolgono solo a tastiera e lettori di schermo.
* - La striscia a tutta larghezza si allinea alla pagina con il padding iniziale del binario: le copie prima del
*   gruppo originale coprono quel tratto, così l'originale si può sempre portare in vista.
* - Accessibilità: pulsante di pausa (WCAG 2.2.2), con il focus da tastiera la striscia si ferma e mostra l'elemento.
*   Con prefers-reduced-motion: reduce nessuna animazione né copia: resta la lista che scorre a mano, come senza JS.
* - Theme editor: selezionando un blocco la striscia si ferma e lo mostra.
* - Trascinamento col tocco: niente inerzia nativa fantasma dopo uno swipe veloce (frontend/scripts/touch-fling.js).
*/
var REDUCED_MOTION_QUERY = "(prefers-reduced-motion: no-preference)";
var FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
var SCROLL_OFFSET = ["start end", "end start"];
var HOVER_RATES = {
	slow: .25,
	pause: 0,
	none: 1
};
var RAMP_DURATION = 300;
var DRAG_THRESHOLD = 6;
var INERTIA = {
	time: .3,
	stiffness: 180,
	damping: 27
};
var CURSOR_SPRING = {
	stiffness: 600,
	damping: 45
};
/** Aspetto di un elemento in base alla distanza dal centro della striscia, t da -1 a 1. */
var EFFECTS = {
	focus: (t) => ({
		transform: `scale(${1 - .3 * Math.abs(t)})`,
		opacity: 1 - .65 * Math.abs(t)
	}),
	arc: (t, axis) => ({ transform: axis === "x" ? `translateY(${t * t * 32}px) rotate(${t * 10}deg)` : `translateX(${t * t * 32}px) rotate(${t * -10}deg)` }),
	tilt: (t, axis) => ({ transform: `perspective(800px) ${axis === "x" ? `rotateY(${t * -40}deg)` : `rotateX(${t * 40}deg)`}` })
};
var mod = (value, size) => (value % size + size) % size;
var TickerSection = class extends HTMLElement {
	connectedCallback() {
		this.viewport = this.querySelector("[data-ticker-viewport]");
		this.track = this.querySelector("[data-ticker-track]");
		this.group = this.querySelector("[data-ticker-group]");
		this.toggle = this.querySelector("[data-ticker-toggle]");
		this.cursor = this.querySelector("[data-ticker-cursor]");
		if (!this.viewport || !this.track || !this.group) return;
		const { axis, speed, direction, drive, hover, effect } = this.dataset;
		this.axis = axis === "y" ? "y" : "x";
		this.speed = Number(speed) || 60;
		this.reverse = direction === "reverse";
		this.drive = drive || "auto";
		this.hoverRate = HOVER_RATES[hover] ?? 1;
		this.effect = EFFECTS[effect];
		this.userPaused = false;
		this.hovered = false;
		this.focused = false;
		this.selected = false;
		this.dragging = false;
		this.inView = true;
		this.rate = 1;
		this.motionQuery = window.matchMedia(REDUCED_MOTION_QUERY);
		this.abort = new AbortController();
		const { signal } = this.abort;
		this.motionQuery.addEventListener("change", () => this.sync(), { signal });
		this.toggle?.addEventListener("click", () => {
			this.userPaused = !this.userPaused;
			this.toggleAttribute("data-paused", this.userPaused);
			this.toggle.setAttribute("aria-label", this.userPaused ? this.toggle.dataset.labelPlay : this.toggle.dataset.labelPause);
			this.update();
		}, { signal });
		document.addEventListener("shopify:block:select", (event) => this.onBlockSelect(event), { signal });
		document.addEventListener("shopify:block:deselect", (event) => {
			if (!this.contains(event.target)) return;
			this.selected = false;
			this.update();
		}, { signal });
		this.sync();
	}
	disconnectedCallback() {
		this.abort?.abort();
		this.stop();
	}
	sync() {
		if (this.motionQuery.matches) this.start();
		else this.stop();
	}
	start() {
		if (this.running) return;
		this.running = true;
		this.runAbort = new AbortController();
		this.viewport.removeAttribute("tabindex");
		this.viewport.scrollTo(0, 0);
		this.toggleAttribute("data-running", true);
		const { signal } = this.runAbort;
		this.viewport.addEventListener("pointerenter", (event) => this.onHover(event, true), { signal });
		this.viewport.addEventListener("pointerleave", (event) => this.onHover(event, false), { signal });
		this.viewport.addEventListener("focusin", (event) => this.onFocusIn(event), { signal });
		this.viewport.addEventListener("focusout", (event) => {
			if (this.viewport.contains(event.relatedTarget)) return;
			this.focused = false;
			this.update();
		}, { signal });
		this.resizeObserver = new ResizeObserver(() => this.layout());
		this.resizeObserver.observe(this.viewport);
		this.resizeObserver.observe(this.group);
		this.visibilityObserver = new IntersectionObserver(([entry]) => {
			this.inView = entry.isIntersecting;
			this.update();
		});
		this.visibilityObserver.observe(this.viewport);
		this.layout();
		if (this.drive === "drag" || this.cursor) this.setupPointerInteractions();
	}
	stop() {
		if (!this.running) {
			this.syncStaticFocus();
			return;
		}
		this.running = false;
		this.runAbort.abort();
		this.resizeObserver.disconnect();
		this.visibilityObserver.disconnect();
		this.stopClock();
		this.dragValue?.stop();
		cancelAnimationFrame(this.rampFrame);
		cancelAnimationFrame(this.effectFrame);
		this.effectFrame = null;
		this.heldClock = false;
		this.size = 0;
		this.clearEffect();
		this.track.querySelectorAll("[data-ticker-clone]").forEach((clone) => clone.remove());
		for (const name of [
			"data-running",
			"data-dragging",
			"data-cursor-active"
		]) this.removeAttribute(name);
		this.syncStaticFocus();
	}
	/** Senza animazione la lista scorre a mano: da tastiera serve poterla raggiungere se non contiene link. */
	syncStaticFocus() {
		const { viewport } = this;
		if ((viewport.scrollWidth > viewport.clientWidth + 1 || viewport.scrollHeight > viewport.clientHeight + 1) && !viewport.querySelector("a[href]")) viewport.tabIndex = 0;
		else viewport.removeAttribute("tabindex");
	}
	layout() {
		if (!this.running) return;
		const rect = this.group.getBoundingClientRect();
		const box = this.viewport.getBoundingClientRect();
		const size = this.axis === "x" ? rect.width : rect.height;
		const extent = this.axis === "x" ? box.width : box.height;
		const pad = this.axis === "x" ? parseFloat(getComputedStyle(this.track).paddingInlineStart) || 0 : 0;
		if (!size || size === this.size && extent === this.extent && pad === this.pad) return;
		const fraction = this.getFraction();
		this.stopClock();
		this.clearEffect();
		this.size = size;
		this.extent = extent;
		this.pad = pad;
		this.rtl = this.axis === "x" && getComputedStyle(this).direction === "rtl";
		this.sign = this.rtl ? 1 : -1;
		const before = pad > 0 ? Math.ceil(pad / size) : 0;
		const after = Math.max(1, Math.ceil((extent - pad) / size));
		this.setClones(before, after);
		this.origin = before * size;
		if (this.effect) this.measureItems();
		this.startClock(fraction);
		this.update();
	}
	setClones(before, after) {
		if (before === this.clonesBefore && after === this.clonesAfter && this.track.querySelector("[data-ticker-clone]")) return;
		this.track.querySelectorAll("[data-ticker-clone]").forEach((clone) => clone.remove());
		for (let i = 0; i < before; i += 1) this.group.before(this.makeClone());
		let last = this.group;
		for (let i = 0; i < after; i += 1) {
			const clone = this.makeClone();
			last.after(clone);
			last = clone;
		}
		this.clonesBefore = before;
		this.clonesAfter = after;
	}
	makeClone() {
		const clone = this.group.cloneNode(true);
		clone.removeAttribute("data-ticker-group");
		clone.setAttribute("data-ticker-clone", "");
		clone.setAttribute("aria-hidden", "true");
		clone.querySelectorAll("a").forEach((link) => link.setAttribute("tabindex", "-1"));
		clone.querySelectorAll("[data-shopify-editor-block]").forEach((item) => item.removeAttribute("data-shopify-editor-block"));
		clone.querySelectorAll("img").forEach((image) => image.loading = "eager");
		return clone;
	}
	translate(position) {
		const value = this.sign * position;
		return this.axis === "x" ? `translate3d(${value}px, 0, 0)` : `translate3d(0, ${value}px, 0)`;
	}
	/** Animazione del binario lungo un gruppo. `repeat` a parte, è la stessa in tutte le modalità. */
	createClock(repeat, duration) {
		const from = this.translate(this.origin);
		const to = this.translate(this.origin + this.size);
		this.controls = animateMini(this.track, { transform: this.reverse ? [to, from] : [from, to] }, {
			duration,
			ease: "linear",
			repeat
		});
		this.waapi = this.track.getAnimations().at(-1);
		this.duration = duration;
	}
	startClock(fraction = 0) {
		if (this.drive === "scroll" && !this.isHeld) {
			this.attachScroll(fraction);
			return;
		}
		this.createClock(Infinity, this.size / this.speed);
		this.controls.time = fraction * this.duration;
		this.rate = 1;
		this.rampTarget = null;
	}
	stopClock() {
		this.stopScroll?.();
		this.stopScroll = null;
		this.scrollToken = null;
		this.controls?.cancel();
		this.controls = null;
		this.waapi = null;
	}
	/**
	* Guidato dallo scroll: con la ViewTimeline nativa l'animazione ripete il giro quante volte serve, fuori dal main
	* thread. Dove manca, Motion aggiornerebbe un solo giro: la posizione si calcola dal progresso dello scroll.
	*/
	async attachScroll(fraction) {
		const token = this.scrollToken = {};
		const range = window.innerHeight + this.offsetHeight;
		const loops = Math.max(1, this.speed / 100 * range / this.size);
		if (!window.ViewTimeline) {
			this.createClock(Infinity, 1);
			this.controls.pause();
			this.controls.time = fraction;
		}
		const { scroll } = await __vitePreload(async () => {
			const { scroll } = await import("./es.iJPt2S-F.js").then((n) => n.t);
			return { scroll };
		}, __vite__mapDeps([0,1]), import.meta.url);
		if (token !== this.scrollToken || !this.running) return;
		const options = {
			target: this,
			offset: SCROLL_OFFSET
		};
		if (window.ViewTimeline) {
			this.createClock(loops - 1, 1);
			this.stopScroll = scroll(this.controls, options);
			if (this.effect) this.update();
		} else this.stopScroll = scroll((progress) => this.setFraction(mod(progress * loops, 1)), options);
	}
	/** Progresso nel giro corrente, da 0 a 1. Vale con qualsiasi timeline, a differenza del tempo. */
	getFraction() {
		return this.waapi?.effect?.getComputedTiming().progress ?? 0;
	}
	setFraction(fraction) {
		if (this.controls) this.controls.time = fraction * this.duration;
	}
	getPosition() {
		const fraction = this.getFraction();
		return this.origin + (this.reverse ? 1 - fraction : fraction) * this.size;
	}
	setPosition(position) {
		const fraction = mod(position - this.origin, this.size) / this.size;
		this.setFraction(this.reverse ? mod(1 - fraction, 1) : fraction);
		if (this.effect) this.applyEffect();
	}
	/** Con il focus da tastiera o un blocco selezionato la striscia resta ferma, anche se guidata dallo scroll. */
	get isHeld() {
		return this.focused || this.selected;
	}
	update() {
		if (!this.running || !this.controls) return;
		if (this.drive === "scroll") {
			if (this.isHeld !== Boolean(this.heldClock)) {
				this.heldClock = this.isHeld;
				const fraction = this.getFraction();
				this.stopClock();
				this.startClock(fraction);
				if (this.isHeld) this.controls.pause();
			}
		} else {
			if (this.inView && !this.userPaused && !this.isHeld && !this.dragging) this.controls.play();
			else this.controls.pause();
			this.rampTo(this.hovered ? this.hoverRate : 1);
		}
		this.runEffect();
	}
	rampTo(target) {
		if (target === this.rampTarget) return;
		this.rampTarget = target;
		cancelAnimationFrame(this.rampFrame);
		const from = this.rate;
		let start = null;
		const step = (now) => {
			if (!this.controls) return;
			start ??= now;
			const progress = Math.min((now - start) / RAMP_DURATION, 1);
			this.rate = from + (target - from) * (1 - (1 - progress) ** 3);
			this.controls.speed = this.rate;
			if (progress < 1) this.rampFrame = requestAnimationFrame(step);
		};
		this.rampFrame = requestAnimationFrame(step);
	}
	onHover(event, entering) {
		if (event.pointerType !== "mouse") return;
		this.hovered = entering;
		this.update();
	}
	onFocusIn(event) {
		if (!event.target.matches(":focus-visible")) return;
		this.focused = true;
		this.update();
		this.reveal(event.target);
	}
	onBlockSelect(event) {
		if (!this.contains(event.target)) return;
		this.selected = true;
		this.update();
		this.reveal(event.target);
	}
	/** Porta in vista un elemento del gruppo originale, l'unico focusabile. */
	reveal(element) {
		if (!this.running || !this.controls || !this.group.contains(element)) return;
		const rect = (element.closest("li") ?? element).getBoundingClientRect();
		const box = this.viewport.getBoundingClientRect();
		if (this.axis === "x" ? rect.left >= box.left && rect.right <= box.right : rect.top >= box.top && rect.bottom <= box.bottom) return;
		const group = this.group.getBoundingClientRect();
		let offset = rect.top - group.top;
		if (this.axis === "x") offset = this.rtl ? group.right - rect.right : rect.left - group.left;
		this.setPosition(this.origin + offset);
	}
	measureItems() {
		const box = this.viewport.getBoundingClientRect();
		this.items = Array.from(this.track.querySelectorAll("li"), (element) => {
			const rect = element.getBoundingClientRect();
			return {
				element,
				center: this.axis === "x" ? rect.left + rect.width / 2 - box.left : rect.top + rect.height / 2 - box.top
			};
		});
	}
	runEffect() {
		if (!this.effect || this.effectFrame || !this.inView) return;
		const step = () => {
			if (!this.running || !this.inView) {
				this.effectFrame = null;
				return;
			}
			this.applyEffect();
			this.effectFrame = requestAnimationFrame(step);
		};
		this.effectFrame = requestAnimationFrame(step);
	}
	applyEffect() {
		if (!this.items || !this.controls) return;
		const fraction = this.getFraction();
		if (fraction === this.lastFraction) return;
		this.lastFraction = fraction;
		const half = this.extent / 2;
		const offset = this.sign * this.getPosition();
		for (const { element, center } of this.items) {
			const distance = center + offset - half;
			if (Math.abs(distance) > half + this.size) continue;
			const { transform, opacity } = this.effect(Math.max(-1, Math.min(1, distance / half)), this.axis);
			element.style.transform = transform;
			if (opacity !== void 0) element.style.opacity = opacity;
		}
	}
	clearEffect() {
		this.lastFraction = null;
		this.track.querySelectorAll("li").forEach((element) => {
			element.style.removeProperty("transform");
			element.style.removeProperty("opacity");
		});
		this.items = null;
	}
	async setupPointerInteractions() {
		const { signal } = this.runAbort;
		const { SpringValue } = await __vitePreload(async () => {
			const { SpringValue } = await import("./spring-value.DmmaT-iI.js").then((n) => n.n);
			return { SpringValue };
		}, __vite__mapDeps([2,0,1,3,4]), import.meta.url);
		if (signal.aborted) return;
		if (this.drive === "drag") this.setupDrag(SpringValue, signal);
		if (this.cursor) this.setupCursor(SpringValue, signal);
	}
	setupDrag(SpringValue, signal) {
		const { viewport } = this;
		this.dragValue = new SpringValue(0, () => this.setPosition(this.dragValue.get()));
		let press = null;
		let moved = false;
		const finish = () => {
			if (press) return;
			this.dragging = false;
			this.removeAttribute("data-dragging");
			this.rate = 0;
			this.rampTarget = null;
			if (this.controls) this.controls.speed = 0;
			this.update();
		};
		viewport.addEventListener("pointerdown", (event) => {
			if (event.button !== 0) return;
			this.dragValue.stop();
			press = {
				id: event.pointerId,
				x: event.clientX,
				y: event.clientY,
				position: this.getPosition()
			};
			moved = false;
		}, { signal });
		viewport.addEventListener("pointermove", (event) => {
			if (!press || event.pointerId !== press.id) return;
			const delta = this.axis === "x" ? event.clientX - press.x : event.clientY - press.y;
			if (!moved) {
				if (Math.abs(delta) < DRAG_THRESHOLD) return;
				moved = true;
				this.dragging = true;
				this.toggleAttribute("data-dragging", true);
				viewport.setPointerCapture(event.pointerId);
				this.update();
			}
			this.dragValue.set(press.position + delta * this.sign);
		}, { signal });
		const release = (event) => {
			if (!press || event.pointerId !== press.id) return;
			press = null;
			if (!this.dragging) return;
			const value = this.dragValue.get();
			const target = moved ? value + this.dragValue.getVelocity() * INERTIA.time : value;
			this.dragValue.animateTo(target, {
				stiffness: INERTIA.stiffness,
				damping: INERTIA.damping
			}).then(finish);
		};
		viewport.addEventListener("pointerup", release, { signal });
		viewport.addEventListener("pointercancel", release, { signal });
		viewport.addEventListener("click", (event) => {
			if (!moved) return;
			moved = false;
			event.preventDefault();
			event.stopPropagation();
		}, {
			signal,
			capture: true
		});
		viewport.addEventListener("dragstart", (event) => event.preventDefault(), { signal });
		preventTouchFling(viewport, () => press !== null && moved, signal);
	}
	setupCursor(SpringValue, signal) {
		if (!window.matchMedia(FINE_POINTER_QUERY).matches) return;
		const { cursor, viewport } = this;
		const render = () => {
			cursor.style.transform = `translate3d(${x.get()}px, ${y.get()}px, 0)`;
		};
		const x = new SpringValue(0, render);
		const y = new SpringValue(0, render);
		signal.addEventListener("abort", () => {
			x.stop();
			y.stop();
			cursor.removeAttribute("data-visible");
		});
		viewport.addEventListener("pointerenter", (event) => {
			if (event.pointerType !== "mouse") return;
			x.jump(event.clientX);
			y.jump(event.clientY);
			cursor.toggleAttribute("data-visible", true);
			this.toggleAttribute("data-cursor-active", true);
		}, { signal });
		viewport.addEventListener("pointermove", (event) => {
			if (event.pointerType !== "mouse") return;
			x.animateTo(event.clientX, CURSOR_SPRING);
			y.animateTo(event.clientY, CURSOR_SPRING);
			cursor.toggleAttribute("data-link", Boolean(event.target.closest?.("a")));
		}, { signal });
		viewport.addEventListener("pointerleave", () => {
			cursor.removeAttribute("data-visible");
			cursor.removeAttribute("data-pressed");
			this.removeAttribute("data-cursor-active");
		}, { signal });
		viewport.addEventListener("pointerdown", () => cursor.toggleAttribute("data-pressed", true), { signal });
		viewport.addEventListener("pointerup", () => cursor.removeAttribute("data-pressed"), { signal });
	}
};
if (!customElements.get("ticker-section")) customElements.define("ticker-section", TickerSection);


//# sourceMappingURL=data:application/json;base64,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LGNBQWM7R0FDckMsS0FBSyxnQkFBZ0Isb0JBQW9CO0VBQzNDLEdBQUcsRUFBRSxPQUFPLENBQUM7RUFDYixTQUFTLGlCQUFpQixxQkFBcUIsT0FBTyxnQkFBZ0IsZ0JBQWdCLElBQUksR0FBRyxFQUFFLE9BQU8sQ0FBQztFQUN2RyxTQUFTLGlCQUFpQixtQkFBbUIsT0FBTyxnQkFBZ0IsY0FBYyxHQUFHLEVBQUUsT0FBTyxDQUFDO0NBQ2pHO0FBQ0Y7QUFFQSxJQUFJLENBQUMsZUFBZSxJQUFJLGdCQUFnQixHQUN0QyxlQUFlLE9BQU8sa0JBQWtCLGFBQWEiLCJuYW1lcyI6WyJhbmltYXRlIl0sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL3RpY2tlci5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcclxuICogVGlja2VyIOKAlCBjdXN0b20gZWxlbWVudCA8dGlja2VyLXNlY3Rpb24+IChzZWN0aW9ucy90aWNrZXIubGlxdWlkKTogc3RyaXNjaWEgZGkgbG9naGkgbyB0ZXN0aSBjaGUgc2NvcnJlIGFsbCdpbmZpbml0by5cclxuICogQ29kaWNlIG9yaWdpbmFsZSBkZWwgdGVtYTogZGFnbGkgZXNlbXBpIFwiVGlja2VyXCIgZGkgTW90aW9uKyBzaSByaXByZW5kb25vIHNvbG8gbGUgaWRlZSwgbWFpIGlsIGNvZGljZS5cclxuICpcclxuICogLSBVbid1bmljYSBhbmltYXppb25lIFdBQVBJIChtb3Rpb24vbWluaSkgZGVsIGJpbmFyaW8sIGx1bmdhIHVuIGdydXBwbyBkaSBlbGVtZW50aSwgw6ggbGEgc29yZ2VudGUgZGVsbGEgcG9zaXppb25lOlxyXG4gKiAgIGdpcmEgc3VsIGNvbXBvc2l0b3IsIGlsIHRyYXNjaW5hbWVudG8gZSBpbCBmb2N1cyBuZSBpbXBvc3Rhbm8gaWwgdGVtcG8sIGxvIHNjcm9sbCBsZSBkw6AgbGEgc3VhIHRpbWVsaW5lLlxyXG4gKiAtIENvcGllIGRlbCBncnVwcG86IHF1YW50ZSBiYXN0YW5vIGEgY29wcmlyZSBsYSBzdHJpc2NpYS4gTmllbnRlIGBpbmVydGAsIGNoZSByZW5kZXJlYmJlIG5vbiBjbGljY2FiaWxpIGkgbGlua1xyXG4gKiAgIHByb3ByaW8gZG92ZSBwYXNzYW5vIHNvdHRvIGlsIG1vdXNlOiBgYXJpYS1oaWRkZW5gIGUgdGFiaW5kZXggLTEgbGkgdG9sZ29ubyBzb2xvIGEgdGFzdGllcmEgZSBsZXR0b3JpIGRpIHNjaGVybW8uXHJcbiAqIC0gTGEgc3RyaXNjaWEgYSB0dXR0YSBsYXJnaGV6emEgc2kgYWxsaW5lYSBhbGxhIHBhZ2luYSBjb24gaWwgcGFkZGluZyBpbml6aWFsZSBkZWwgYmluYXJpbzogbGUgY29waWUgcHJpbWEgZGVsXHJcbiAqICAgZ3J1cHBvIG9yaWdpbmFsZSBjb3Byb25vIHF1ZWwgdHJhdHRvLCBjb3PDrCBsJ29yaWdpbmFsZSBzaSBwdcOyIHNlbXByZSBwb3J0YXJlIGluIHZpc3RhLlxyXG4gKiAtIEFjY2Vzc2liaWxpdMOgOiBwdWxzYW50ZSBkaSBwYXVzYSAoV0NBRyAyLjIuMiksIGNvbiBpbCBmb2N1cyBkYSB0YXN0aWVyYSBsYSBzdHJpc2NpYSBzaSBmZXJtYSBlIG1vc3RyYSBsJ2VsZW1lbnRvLlxyXG4gKiAgIENvbiBwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiByZWR1Y2UgbmVzc3VuYSBhbmltYXppb25lIG7DqSBjb3BpYTogcmVzdGEgbGEgbGlzdGEgY2hlIHNjb3JyZSBhIG1hbm8sIGNvbWUgc2VuemEgSlMuXHJcbiAqIC0gVGhlbWUgZWRpdG9yOiBzZWxlemlvbmFuZG8gdW4gYmxvY2NvIGxhIHN0cmlzY2lhIHNpIGZlcm1hIGUgbG8gbW9zdHJhLlxyXG4gKiAtIFRyYXNjaW5hbWVudG8gY29sIHRvY2NvOiBuaWVudGUgaW5lcnppYSBuYXRpdmEgZmFudGFzbWEgZG9wbyB1bm8gc3dpcGUgdmVsb2NlIChmcm9udGVuZC9zY3JpcHRzL3RvdWNoLWZsaW5nLmpzKS5cclxuICovXHJcblxyXG5pbXBvcnQgeyBhbmltYXRlIH0gZnJvbSAnbW90aW9uL21pbmknO1xyXG5pbXBvcnQgeyBwcmV2ZW50VG91Y2hGbGluZyB9IGZyb20gJ0Avc2NyaXB0cy90b3VjaC1mbGluZy5qcyc7XHJcblxyXG5jb25zdCBSRURVQ0VEX01PVElPTl9RVUVSWSA9ICcocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogbm8tcHJlZmVyZW5jZSknO1xyXG5jb25zdCBGSU5FX1BPSU5URVJfUVVFUlkgPSAnKGhvdmVyOiBob3ZlcikgYW5kIChwb2ludGVyOiBmaW5lKSc7XHJcbmNvbnN0IFNDUk9MTF9PRkZTRVQgPSBbJ3N0YXJ0IGVuZCcsICdlbmQgc3RhcnQnXTsgLy8gZGEgc2VjdGlvbiBjaGUgZW50cmEgZGFsIGJhc3NvIGEgc2VjdGlvbiB1c2NpdGEgaW4gYWx0b1xyXG5jb25zdCBIT1ZFUl9SQVRFUyA9IHsgc2xvdzogMC4yNSwgcGF1c2U6IDAsIG5vbmU6IDEgfTtcclxuY29uc3QgUkFNUF9EVVJBVElPTiA9IDMwMDsgLy8gbXMgcGVyIGNhbWJpYXJlIHZlbG9jaXTDoCBhbCBwYXNzYWdnaW8gZGVsIG1vdXNlIGUgZG9wbyBpbCB0cmFzY2luYW1lbnRvXHJcbmNvbnN0IERSQUdfVEhSRVNIT0xEID0gNjsgLy8gcHggcHJpbWEgY2hlIHVuIGNsaWMgZGl2ZW50aSB0cmFzY2luYW1lbnRvXHJcbmNvbnN0IElORVJUSUEgPSB7IHRpbWU6IDAuMywgc3RpZmZuZXNzOiAxODAsIGRhbXBpbmc6IDI3IH07XHJcbmNvbnN0IENVUlNPUl9TUFJJTkcgPSB7IHN0aWZmbmVzczogNjAwLCBkYW1waW5nOiA0NSB9O1xyXG5cclxuLyoqIEFzcGV0dG8gZGkgdW4gZWxlbWVudG8gaW4gYmFzZSBhbGxhIGRpc3RhbnphIGRhbCBjZW50cm8gZGVsbGEgc3RyaXNjaWEsIHQgZGEgLTEgYSAxLiAqL1xyXG5jb25zdCBFRkZFQ1RTID0ge1xyXG4gIGZvY3VzOiAodCkgPT4gKHsgdHJhbnNmb3JtOiBgc2NhbGUoJHsxIC0gMC4zICogTWF0aC5hYnModCl9KWAsIG9wYWNpdHk6IDEgLSAwLjY1ICogTWF0aC5hYnModCkgfSksXHJcbiAgYXJjOiAodCwgYXhpcykgPT4gKHtcclxuICAgIHRyYW5zZm9ybTpcclxuICAgICAgYXhpcyA9PT0gJ3gnXHJcbiAgICAgICAgPyBgdHJhbnNsYXRlWSgke3QgKiB0ICogMzJ9cHgpIHJvdGF0ZSgke3QgKiAxMH1kZWcpYFxyXG4gICAgICAgIDogYHRyYW5zbGF0ZVgoJHt0ICogdCAqIDMyfXB4KSByb3RhdGUoJHt0ICogLTEwfWRlZylgLFxyXG4gIH0pLFxyXG4gIHRpbHQ6ICh0LCBheGlzKSA9PiAoe1xyXG4gICAgdHJhbnNmb3JtOiBgcGVyc3BlY3RpdmUoODAwcHgpICR7YXhpcyA9PT0gJ3gnID8gYHJvdGF0ZVkoJHt0ICogLTQwfWRlZylgIDogYHJvdGF0ZVgoJHt0ICogNDB9ZGVnKWB9YCxcclxuICB9KSxcclxufTtcclxuXHJcbmNvbnN0IG1vZCA9ICh2YWx1ZSwgc2l6ZSkgPT4gKCh2YWx1ZSAlIHNpemUpICsgc2l6ZSkgJSBzaXplO1xyXG5cclxuY2xhc3MgVGlja2VyU2VjdGlvbiBleHRlbmRzIEhUTUxFbGVtZW50IHtcclxuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcclxuICAgIHRoaXMudmlld3BvcnQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRpY2tlci12aWV3cG9ydF0nKTtcclxuICAgIHRoaXMudHJhY2sgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRpY2tlci10cmFja10nKTtcclxuICAgIHRoaXMuZ3JvdXAgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRpY2tlci1ncm91cF0nKTtcclxuICAgIHRoaXMudG9nZ2xlID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS10aWNrZXItdG9nZ2xlXScpO1xyXG4gICAgdGhpcy5jdXJzb3IgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRpY2tlci1jdXJzb3JdJyk7XHJcbiAgICBpZiAoIXRoaXMudmlld3BvcnQgfHwgIXRoaXMudHJhY2sgfHwgIXRoaXMuZ3JvdXApIHJldHVybjtcclxuXHJcbiAgICBjb25zdCB7IGF4aXMsIHNwZWVkLCBkaXJlY3Rpb24sIGRyaXZlLCBob3ZlciwgZWZmZWN0IH0gPSB0aGlzLmRhdGFzZXQ7XHJcbiAgICB0aGlzLmF4aXMgPSBheGlzID09PSAneScgPyAneScgOiAneCc7XHJcbiAgICB0aGlzLnNwZWVkID0gTnVtYmVyKHNwZWVkKSB8fCA2MDtcclxuICAgIHRoaXMucmV2ZXJzZSA9IGRpcmVjdGlvbiA9PT0gJ3JldmVyc2UnO1xyXG4gICAgdGhpcy5kcml2ZSA9IGRyaXZlIHx8ICdhdXRvJztcclxuICAgIHRoaXMuaG92ZXJSYXRlID0gSE9WRVJfUkFURVNbaG92ZXJdID8/IDE7XHJcbiAgICB0aGlzLmVmZmVjdCA9IEVGRkVDVFNbZWZmZWN0XTtcclxuXHJcbiAgICB0aGlzLnVzZXJQYXVzZWQgPSBmYWxzZTtcclxuICAgIHRoaXMuaG92ZXJlZCA9IGZhbHNlO1xyXG4gICAgdGhpcy5mb2N1c2VkID0gZmFsc2U7XHJcbiAgICB0aGlzLnNlbGVjdGVkID0gZmFsc2U7XHJcbiAgICB0aGlzLmRyYWdnaW5nID0gZmFsc2U7XHJcbiAgICB0aGlzLmluVmlldyA9IHRydWU7XHJcbiAgICB0aGlzLnJhdGUgPSAxO1xyXG5cclxuICAgIHRoaXMubW90aW9uUXVlcnkgPSB3aW5kb3cubWF0Y2hNZWRpYShSRURVQ0VEX01PVElPTl9RVUVSWSk7XHJcbiAgICB0aGlzLmFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xyXG4gICAgY29uc3QgeyBzaWduYWwgfSA9IHRoaXMuYWJvcnQ7XHJcbiAgICB0aGlzLm1vdGlvblF1ZXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHRoaXMuc3luYygpLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMudG9nZ2xlPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcclxuICAgICAgdGhpcy51c2VyUGF1c2VkID0gIXRoaXMudXNlclBhdXNlZDtcclxuICAgICAgdGhpcy50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtcGF1c2VkJywgdGhpcy51c2VyUGF1c2VkKTtcclxuICAgICAgdGhpcy50b2dnbGUuc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgdGhpcy51c2VyUGF1c2VkID8gdGhpcy50b2dnbGUuZGF0YXNldC5sYWJlbFBsYXkgOiB0aGlzLnRvZ2dsZS5kYXRhc2V0LmxhYmVsUGF1c2UpO1xyXG4gICAgICB0aGlzLnVwZGF0ZSgpO1xyXG4gICAgfSwgeyBzaWduYWwgfSk7XHJcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdzaG9waWZ5OmJsb2NrOnNlbGVjdCcsIChldmVudCkgPT4gdGhpcy5vbkJsb2NrU2VsZWN0KGV2ZW50KSwgeyBzaWduYWwgfSk7XHJcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdzaG9waWZ5OmJsb2NrOmRlc2VsZWN0JywgKGV2ZW50KSA9PiB7XHJcbiAgICAgIGlmICghdGhpcy5jb250YWlucyhldmVudC50YXJnZXQpKSByZXR1cm47XHJcbiAgICAgIHRoaXMuc2VsZWN0ZWQgPSBmYWxzZTtcclxuICAgICAgdGhpcy51cGRhdGUoKTtcclxuICAgIH0sIHsgc2lnbmFsIH0pO1xyXG5cclxuICAgIHRoaXMuc3luYygpO1xyXG4gIH1cclxuXHJcbiAgZGlzY29ubmVjdGVkQ2FsbGJhY2soKSB7XHJcbiAgICB0aGlzLmFib3J0Py5hYm9ydCgpO1xyXG4gICAgdGhpcy5zdG9wKCk7XHJcbiAgfVxyXG5cclxuICBzeW5jKCkge1xyXG4gICAgaWYgKHRoaXMubW90aW9uUXVlcnkubWF0Y2hlcykgdGhpcy5zdGFydCgpO1xyXG4gICAgZWxzZSB0aGlzLnN0b3AoKTtcclxuICB9XHJcblxyXG4gIC8vIC0tLS0tLS0tLS0gQXZ2aW8gZSBhcnJlc3RvIC0tLS0tLS0tLS1cclxuXHJcbiAgc3RhcnQoKSB7XHJcbiAgICBpZiAodGhpcy5ydW5uaW5nKSByZXR1cm47XHJcbiAgICB0aGlzLnJ1bm5pbmcgPSB0cnVlO1xyXG4gICAgdGhpcy5ydW5BYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcclxuICAgIHRoaXMudmlld3BvcnQucmVtb3ZlQXR0cmlidXRlKCd0YWJpbmRleCcpO1xyXG4gICAgdGhpcy52aWV3cG9ydC5zY3JvbGxUbygwLCAwKTtcclxuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXJ1bm5pbmcnLCB0cnVlKTtcclxuXHJcbiAgICBjb25zdCB7IHNpZ25hbCB9ID0gdGhpcy5ydW5BYm9ydDtcclxuICAgIHRoaXMudmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKGV2ZW50KSA9PiB0aGlzLm9uSG92ZXIoZXZlbnQsIHRydWUpLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMudmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKGV2ZW50KSA9PiB0aGlzLm9uSG92ZXIoZXZlbnQsIGZhbHNlKSwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLnZpZXdwb3J0LmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzaW4nLCAoZXZlbnQpID0+IHRoaXMub25Gb2N1c0luKGV2ZW50KSwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLnZpZXdwb3J0LmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3Vzb3V0JywgKGV2ZW50KSA9PiB7XHJcbiAgICAgIGlmICh0aGlzLnZpZXdwb3J0LmNvbnRhaW5zKGV2ZW50LnJlbGF0ZWRUYXJnZXQpKSByZXR1cm47XHJcbiAgICAgIHRoaXMuZm9jdXNlZCA9IGZhbHNlO1xyXG4gICAgICB0aGlzLnVwZGF0ZSgpO1xyXG4gICAgfSwgeyBzaWduYWwgfSk7XHJcblxyXG4gICAgdGhpcy5yZXNpemVPYnNlcnZlciA9IG5ldyBSZXNpemVPYnNlcnZlcigoKSA9PiB0aGlzLmxheW91dCgpKTtcclxuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLnZpZXdwb3J0KTtcclxuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLmdyb3VwKTtcclxuICAgIHRoaXMudmlzaWJpbGl0eU9ic2VydmVyID0gbmV3IEludGVyc2VjdGlvbk9ic2VydmVyKChbZW50cnldKSA9PiB7XHJcbiAgICAgIHRoaXMuaW5WaWV3ID0gZW50cnkuaXNJbnRlcnNlY3Rpbmc7XHJcbiAgICAgIHRoaXMudXBkYXRlKCk7XHJcbiAgICB9KTtcclxuICAgIHRoaXMudmlzaWJpbGl0eU9ic2VydmVyLm9ic2VydmUodGhpcy52aWV3cG9ydCk7XHJcblxyXG4gICAgdGhpcy5sYXlvdXQoKTtcclxuICAgIGlmICh0aGlzLmRyaXZlID09PSAnZHJhZycgfHwgdGhpcy5jdXJzb3IpIHRoaXMuc2V0dXBQb2ludGVySW50ZXJhY3Rpb25zKCk7XHJcbiAgfVxyXG5cclxuICBzdG9wKCkge1xyXG4gICAgaWYgKCF0aGlzLnJ1bm5pbmcpIHtcclxuICAgICAgdGhpcy5zeW5jU3RhdGljRm9jdXMoKTtcclxuICAgICAgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgdGhpcy5ydW5uaW5nID0gZmFsc2U7XHJcbiAgICB0aGlzLnJ1bkFib3J0LmFib3J0KCk7XHJcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcclxuICAgIHRoaXMudmlzaWJpbGl0eU9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcclxuICAgIHRoaXMuc3RvcENsb2NrKCk7XHJcbiAgICB0aGlzLmRyYWdWYWx1ZT8uc3RvcCgpO1xyXG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYW1wRnJhbWUpO1xyXG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5lZmZlY3RGcmFtZSk7XHJcbiAgICB0aGlzLmVmZmVjdEZyYW1lID0gbnVsbDtcclxuICAgIHRoaXMuaGVsZENsb2NrID0gZmFsc2U7XHJcbiAgICB0aGlzLnNpemUgPSAwO1xyXG4gICAgdGhpcy5jbGVhckVmZmVjdCgpO1xyXG4gICAgdGhpcy50cmFjay5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS10aWNrZXItY2xvbmVdJykuZm9yRWFjaCgoY2xvbmUpID0+IGNsb25lLnJlbW92ZSgpKTtcclxuICAgIGZvciAoY29uc3QgbmFtZSBvZiBbJ2RhdGEtcnVubmluZycsICdkYXRhLWRyYWdnaW5nJywgJ2RhdGEtY3Vyc29yLWFjdGl2ZSddKSB0aGlzLnJlbW92ZUF0dHJpYnV0ZShuYW1lKTtcclxuICAgIHRoaXMuc3luY1N0YXRpY0ZvY3VzKCk7XHJcbiAgfVxyXG5cclxuICAvKiogU2VuemEgYW5pbWF6aW9uZSBsYSBsaXN0YSBzY29ycmUgYSBtYW5vOiBkYSB0YXN0aWVyYSBzZXJ2ZSBwb3RlcmxhIHJhZ2dpdW5nZXJlIHNlIG5vbiBjb250aWVuZSBsaW5rLiAqL1xyXG4gIHN5bmNTdGF0aWNGb2N1cygpIHtcclxuICAgIGNvbnN0IHsgdmlld3BvcnQgfSA9IHRoaXM7XHJcbiAgICBjb25zdCBzY3JvbGxhYmxlID0gdmlld3BvcnQuc2Nyb2xsV2lkdGggPiB2aWV3cG9ydC5jbGllbnRXaWR0aCArIDEgfHwgdmlld3BvcnQuc2Nyb2xsSGVpZ2h0ID4gdmlld3BvcnQuY2xpZW50SGVpZ2h0ICsgMTtcclxuICAgIGlmIChzY3JvbGxhYmxlICYmICF2aWV3cG9ydC5xdWVyeVNlbGVjdG9yKCdhW2hyZWZdJykpIHZpZXdwb3J0LnRhYkluZGV4ID0gMDtcclxuICAgIGVsc2Ugdmlld3BvcnQucmVtb3ZlQXR0cmlidXRlKCd0YWJpbmRleCcpO1xyXG4gIH1cclxuXHJcbiAgLy8gLS0tLS0tLS0tLSBNaXN1cmUgZSBjb3BpZSAtLS0tLS0tLS0tXHJcblxyXG4gIGxheW91dCgpIHtcclxuICAgIGlmICghdGhpcy5ydW5uaW5nKSByZXR1cm47XHJcbiAgICBjb25zdCByZWN0ID0gdGhpcy5ncm91cC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcclxuICAgIGNvbnN0IGJveCA9IHRoaXMudmlld3BvcnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XHJcbiAgICBjb25zdCBzaXplID0gdGhpcy5heGlzID09PSAneCcgPyByZWN0LndpZHRoIDogcmVjdC5oZWlnaHQ7XHJcbiAgICBjb25zdCBleHRlbnQgPSB0aGlzLmF4aXMgPT09ICd4JyA/IGJveC53aWR0aCA6IGJveC5oZWlnaHQ7XHJcbiAgICBjb25zdCBwYWQgPSB0aGlzLmF4aXMgPT09ICd4JyA/IHBhcnNlRmxvYXQoZ2V0Q29tcHV0ZWRTdHlsZSh0aGlzLnRyYWNrKS5wYWRkaW5nSW5saW5lU3RhcnQpIHx8IDAgOiAwO1xyXG4gICAgaWYgKCFzaXplIHx8IChzaXplID09PSB0aGlzLnNpemUgJiYgZXh0ZW50ID09PSB0aGlzLmV4dGVudCAmJiBwYWQgPT09IHRoaXMucGFkKSkgcmV0dXJuO1xyXG5cclxuICAgIGNvbnN0IGZyYWN0aW9uID0gdGhpcy5nZXRGcmFjdGlvbigpO1xyXG4gICAgdGhpcy5zdG9wQ2xvY2soKTtcclxuICAgIHRoaXMuY2xlYXJFZmZlY3QoKTtcclxuXHJcbiAgICB0aGlzLnNpemUgPSBzaXplO1xyXG4gICAgdGhpcy5leHRlbnQgPSBleHRlbnQ7XHJcbiAgICB0aGlzLnBhZCA9IHBhZDtcclxuICAgIHRoaXMucnRsID0gdGhpcy5heGlzID09PSAneCcgJiYgZ2V0Q29tcHV0ZWRTdHlsZSh0aGlzKS5kaXJlY3Rpb24gPT09ICdydGwnO1xyXG4gICAgdGhpcy5zaWduID0gdGhpcy5ydGwgPyAxIDogLTE7XHJcblxyXG4gICAgY29uc3QgYmVmb3JlID0gcGFkID4gMCA/IE1hdGguY2VpbChwYWQgLyBzaXplKSA6IDA7XHJcbiAgICBjb25zdCBhZnRlciA9IE1hdGgubWF4KDEsIE1hdGguY2VpbCgoZXh0ZW50IC0gcGFkKSAvIHNpemUpKTtcclxuICAgIHRoaXMuc2V0Q2xvbmVzKGJlZm9yZSwgYWZ0ZXIpO1xyXG4gICAgdGhpcy5vcmlnaW4gPSBiZWZvcmUgKiBzaXplOyAvLyBwb3NpemlvbmUgY29uIGlsIGdydXBwbyBvcmlnaW5hbGUgYWxsJ2luaXppbyBkZWxsYSBzdHJpc2NpYVxyXG5cclxuICAgIGlmICh0aGlzLmVmZmVjdCkgdGhpcy5tZWFzdXJlSXRlbXMoKTtcclxuICAgIHRoaXMuc3RhcnRDbG9jayhmcmFjdGlvbik7XHJcbiAgICB0aGlzLnVwZGF0ZSgpO1xyXG4gIH1cclxuXHJcbiAgc2V0Q2xvbmVzKGJlZm9yZSwgYWZ0ZXIpIHtcclxuICAgIGlmIChiZWZvcmUgPT09IHRoaXMuY2xvbmVzQmVmb3JlICYmIGFmdGVyID09PSB0aGlzLmNsb25lc0FmdGVyICYmIHRoaXMudHJhY2sucXVlcnlTZWxlY3RvcignW2RhdGEtdGlja2VyLWNsb25lXScpKSByZXR1cm47XHJcbiAgICB0aGlzLnRyYWNrLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXRpY2tlci1jbG9uZV0nKS5mb3JFYWNoKChjbG9uZSkgPT4gY2xvbmUucmVtb3ZlKCkpO1xyXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBiZWZvcmU7IGkgKz0gMSkgdGhpcy5ncm91cC5iZWZvcmUodGhpcy5tYWtlQ2xvbmUoKSk7XHJcbiAgICBsZXQgbGFzdCA9IHRoaXMuZ3JvdXA7XHJcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGFmdGVyOyBpICs9IDEpIHtcclxuICAgICAgY29uc3QgY2xvbmUgPSB0aGlzLm1ha2VDbG9uZSgpO1xyXG4gICAgICBsYXN0LmFmdGVyKGNsb25lKTtcclxuICAgICAgbGFzdCA9IGNsb25lO1xyXG4gICAgfVxyXG4gICAgdGhpcy5jbG9uZXNCZWZvcmUgPSBiZWZvcmU7XHJcbiAgICB0aGlzLmNsb25lc0FmdGVyID0gYWZ0ZXI7XHJcbiAgfVxyXG5cclxuICBtYWtlQ2xvbmUoKSB7XHJcbiAgICBjb25zdCBjbG9uZSA9IHRoaXMuZ3JvdXAuY2xvbmVOb2RlKHRydWUpO1xyXG4gICAgY2xvbmUucmVtb3ZlQXR0cmlidXRlKCdkYXRhLXRpY2tlci1ncm91cCcpO1xyXG4gICAgY2xvbmUuc2V0QXR0cmlidXRlKCdkYXRhLXRpY2tlci1jbG9uZScsICcnKTtcclxuICAgIGNsb25lLnNldEF0dHJpYnV0ZSgnYXJpYS1oaWRkZW4nLCAndHJ1ZScpO1xyXG4gICAgY2xvbmUucXVlcnlTZWxlY3RvckFsbCgnYScpLmZvckVhY2goKGxpbmspID0+IGxpbmsuc2V0QXR0cmlidXRlKCd0YWJpbmRleCcsICctMScpKTtcclxuICAgIGNsb25lLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXNob3BpZnktZWRpdG9yLWJsb2NrXScpLmZvckVhY2goKGl0ZW0pID0+IGl0ZW0ucmVtb3ZlQXR0cmlidXRlKCdkYXRhLXNob3BpZnktZWRpdG9yLWJsb2NrJykpO1xyXG4gICAgLy8gU3Rlc3NvIFVSTCBkZWxsJ29yaWdpbmFsZTogbmVzc3VuYSByaWNoaWVzdGEgaW4gcGnDuSwgZSBsJ2ltbWFnaW5lIMOoIGdpw6AgcHJvbnRhIHF1YW5kbyBlbnRyYSBpbiB2aXN0YVxyXG4gICAgY2xvbmUucXVlcnlTZWxlY3RvckFsbCgnaW1nJykuZm9yRWFjaCgoaW1hZ2UpID0+IChpbWFnZS5sb2FkaW5nID0gJ2VhZ2VyJykpO1xyXG4gICAgcmV0dXJuIGNsb25lO1xyXG4gIH1cclxuXHJcbiAgLy8gLS0tLS0tLS0tLSBQb3NpemlvbmUgLS0tLS0tLS0tLVxyXG5cclxuICB0cmFuc2xhdGUocG9zaXRpb24pIHtcclxuICAgIGNvbnN0IHZhbHVlID0gdGhpcy5zaWduICogcG9zaXRpb247XHJcbiAgICByZXR1cm4gdGhpcy5heGlzID09PSAneCcgPyBgdHJhbnNsYXRlM2QoJHt2YWx1ZX1weCwgMCwgMClgIDogYHRyYW5zbGF0ZTNkKDAsICR7dmFsdWV9cHgsIDApYDtcclxuICB9XHJcblxyXG4gIC8qKiBBbmltYXppb25lIGRlbCBiaW5hcmlvIGx1bmdvIHVuIGdydXBwby4gYHJlcGVhdGAgYSBwYXJ0ZSwgw6ggbGEgc3Rlc3NhIGluIHR1dHRlIGxlIG1vZGFsaXTDoC4gKi9cclxuICBjcmVhdGVDbG9jayhyZXBlYXQsIGR1cmF0aW9uKSB7XHJcbiAgICBjb25zdCBmcm9tID0gdGhpcy50cmFuc2xhdGUodGhpcy5vcmlnaW4pO1xyXG4gICAgY29uc3QgdG8gPSB0aGlzLnRyYW5zbGF0ZSh0aGlzLm9yaWdpbiArIHRoaXMuc2l6ZSk7XHJcbiAgICB0aGlzLmNvbnRyb2xzID0gYW5pbWF0ZShcclxuICAgICAgdGhpcy50cmFjayxcclxuICAgICAgeyB0cmFuc2Zvcm06IHRoaXMucmV2ZXJzZSA/IFt0bywgZnJvbV0gOiBbZnJvbSwgdG9dIH0sXHJcbiAgICAgIHsgZHVyYXRpb24sIGVhc2U6ICdsaW5lYXInLCByZXBlYXQgfSxcclxuICAgICk7XHJcbiAgICB0aGlzLndhYXBpID0gdGhpcy50cmFjay5nZXRBbmltYXRpb25zKCkuYXQoLTEpO1xyXG4gICAgdGhpcy5kdXJhdGlvbiA9IGR1cmF0aW9uO1xyXG4gIH1cclxuXHJcbiAgc3RhcnRDbG9jayhmcmFjdGlvbiA9IDApIHtcclxuICAgIGlmICh0aGlzLmRyaXZlID09PSAnc2Nyb2xsJyAmJiAhdGhpcy5pc0hlbGQpIHtcclxuICAgICAgdGhpcy5hdHRhY2hTY3JvbGwoZnJhY3Rpb24pO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcbiAgICB0aGlzLmNyZWF0ZUNsb2NrKEluZmluaXR5LCB0aGlzLnNpemUgLyB0aGlzLnNwZWVkKTtcclxuICAgIHRoaXMuY29udHJvbHMudGltZSA9IGZyYWN0aW9uICogdGhpcy5kdXJhdGlvbjtcclxuICAgIHRoaXMucmF0ZSA9IDE7XHJcbiAgICB0aGlzLnJhbXBUYXJnZXQgPSBudWxsO1xyXG4gIH1cclxuXHJcbiAgc3RvcENsb2NrKCkge1xyXG4gICAgdGhpcy5zdG9wU2Nyb2xsPy4oKTtcclxuICAgIHRoaXMuc3RvcFNjcm9sbCA9IG51bGw7XHJcbiAgICB0aGlzLnNjcm9sbFRva2VuID0gbnVsbDtcclxuICAgIHRoaXMuY29udHJvbHM/LmNhbmNlbCgpO1xyXG4gICAgdGhpcy5jb250cm9scyA9IG51bGw7XHJcbiAgICB0aGlzLndhYXBpID0gbnVsbDtcclxuICB9XHJcblxyXG4gIC8qKlxyXG4gICAqIEd1aWRhdG8gZGFsbG8gc2Nyb2xsOiBjb24gbGEgVmlld1RpbWVsaW5lIG5hdGl2YSBsJ2FuaW1hemlvbmUgcmlwZXRlIGlsIGdpcm8gcXVhbnRlIHZvbHRlIHNlcnZlLCBmdW9yaSBkYWwgbWFpblxyXG4gICAqIHRocmVhZC4gRG92ZSBtYW5jYSwgTW90aW9uIGFnZ2lvcm5lcmViYmUgdW4gc29sbyBnaXJvOiBsYSBwb3NpemlvbmUgc2kgY2FsY29sYSBkYWwgcHJvZ3Jlc3NvIGRlbGxvIHNjcm9sbC5cclxuICAgKi9cclxuICBhc3luYyBhdHRhY2hTY3JvbGwoZnJhY3Rpb24pIHtcclxuICAgIGNvbnN0IHRva2VuID0gKHRoaXMuc2Nyb2xsVG9rZW4gPSB7fSk7XHJcbiAgICBjb25zdCByYW5nZSA9IHdpbmRvdy5pbm5lckhlaWdodCArIHRoaXMub2Zmc2V0SGVpZ2h0O1xyXG4gICAgY29uc3QgbG9vcHMgPSBNYXRoLm1heCgxLCAoKHRoaXMuc3BlZWQgLyAxMDApICogcmFuZ2UpIC8gdGhpcy5zaXplKTtcclxuXHJcbiAgICBpZiAoIXdpbmRvdy5WaWV3VGltZWxpbmUpIHtcclxuICAgICAgdGhpcy5jcmVhdGVDbG9jayhJbmZpbml0eSwgMSk7XHJcbiAgICAgIHRoaXMuY29udHJvbHMucGF1c2UoKTtcclxuICAgICAgdGhpcy5jb250cm9scy50aW1lID0gZnJhY3Rpb247XHJcbiAgICB9XHJcbiAgICBjb25zdCB7IHNjcm9sbCB9ID0gYXdhaXQgaW1wb3J0KCdtb3Rpb24nKTtcclxuICAgIGlmICh0b2tlbiAhPT0gdGhpcy5zY3JvbGxUb2tlbiB8fCAhdGhpcy5ydW5uaW5nKSByZXR1cm47XHJcblxyXG4gICAgY29uc3Qgb3B0aW9ucyA9IHsgdGFyZ2V0OiB0aGlzLCBvZmZzZXQ6IFNDUk9MTF9PRkZTRVQgfTtcclxuICAgIGlmICh3aW5kb3cuVmlld1RpbWVsaW5lKSB7XHJcbiAgICAgIHRoaXMuY3JlYXRlQ2xvY2sobG9vcHMgLSAxLCAxKTtcclxuICAgICAgdGhpcy5zdG9wU2Nyb2xsID0gc2Nyb2xsKHRoaXMuY29udHJvbHMsIG9wdGlvbnMpO1xyXG4gICAgICBpZiAodGhpcy5lZmZlY3QpIHRoaXMudXBkYXRlKCk7XHJcbiAgICB9IGVsc2Uge1xyXG4gICAgICB0aGlzLnN0b3BTY3JvbGwgPSBzY3JvbGwoKHByb2dyZXNzKSA9PiB0aGlzLnNldEZyYWN0aW9uKG1vZChwcm9ncmVzcyAqIGxvb3BzLCAxKSksIG9wdGlvbnMpO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgLyoqIFByb2dyZXNzbyBuZWwgZ2lybyBjb3JyZW50ZSwgZGEgMCBhIDEuIFZhbGUgY29uIHF1YWxzaWFzaSB0aW1lbGluZSwgYSBkaWZmZXJlbnphIGRlbCB0ZW1wby4gKi9cclxuICBnZXRGcmFjdGlvbigpIHtcclxuICAgIHJldHVybiB0aGlzLndhYXBpPy5lZmZlY3Q/LmdldENvbXB1dGVkVGltaW5nKCkucHJvZ3Jlc3MgPz8gMDtcclxuICB9XHJcblxyXG4gIHNldEZyYWN0aW9uKGZyYWN0aW9uKSB7XHJcbiAgICBpZiAodGhpcy5jb250cm9scykgdGhpcy5jb250cm9scy50aW1lID0gZnJhY3Rpb24gKiB0aGlzLmR1cmF0aW9uO1xyXG4gIH1cclxuXHJcbiAgZ2V0UG9zaXRpb24oKSB7XHJcbiAgICBjb25zdCBmcmFjdGlvbiA9IHRoaXMuZ2V0RnJhY3Rpb24oKTtcclxuICAgIHJldHVybiB0aGlzLm9yaWdpbiArICh0aGlzLnJldmVyc2UgPyAxIC0gZnJhY3Rpb24gOiBmcmFjdGlvbikgKiB0aGlzLnNpemU7XHJcbiAgfVxyXG5cclxuICBzZXRQb3NpdGlvbihwb3NpdGlvbikge1xyXG4gICAgY29uc3QgZnJhY3Rpb24gPSBtb2QocG9zaXRpb24gLSB0aGlzLm9yaWdpbiwgdGhpcy5zaXplKSAvIHRoaXMuc2l6ZTtcclxuICAgIHRoaXMuc2V0RnJhY3Rpb24odGhpcy5yZXZlcnNlID8gbW9kKDEgLSBmcmFjdGlvbiwgMSkgOiBmcmFjdGlvbik7XHJcbiAgICBpZiAodGhpcy5lZmZlY3QpIHRoaXMuYXBwbHlFZmZlY3QoKTtcclxuICB9XHJcblxyXG4gIC8vIC0tLS0tLS0tLS0gU3RhdG8gLS0tLS0tLS0tLVxyXG5cclxuICAvKiogQ29uIGlsIGZvY3VzIGRhIHRhc3RpZXJhIG8gdW4gYmxvY2NvIHNlbGV6aW9uYXRvIGxhIHN0cmlzY2lhIHJlc3RhIGZlcm1hLCBhbmNoZSBzZSBndWlkYXRhIGRhbGxvIHNjcm9sbC4gKi9cclxuICBnZXQgaXNIZWxkKCkge1xyXG4gICAgcmV0dXJuIHRoaXMuZm9jdXNlZCB8fCB0aGlzLnNlbGVjdGVkO1xyXG4gIH1cclxuXHJcbiAgdXBkYXRlKCkge1xyXG4gICAgaWYgKCF0aGlzLnJ1bm5pbmcgfHwgIXRoaXMuY29udHJvbHMpIHJldHVybjtcclxuXHJcbiAgICBpZiAodGhpcy5kcml2ZSA9PT0gJ3Njcm9sbCcpIHtcclxuICAgICAgaWYgKHRoaXMuaXNIZWxkICE9PSBCb29sZWFuKHRoaXMuaGVsZENsb2NrKSkge1xyXG4gICAgICAgIHRoaXMuaGVsZENsb2NrID0gdGhpcy5pc0hlbGQ7XHJcbiAgICAgICAgY29uc3QgZnJhY3Rpb24gPSB0aGlzLmdldEZyYWN0aW9uKCk7XHJcbiAgICAgICAgdGhpcy5zdG9wQ2xvY2soKTtcclxuICAgICAgICB0aGlzLnN0YXJ0Q2xvY2soZnJhY3Rpb24pO1xyXG4gICAgICAgIGlmICh0aGlzLmlzSGVsZCkgdGhpcy5jb250cm9scy5wYXVzZSgpO1xyXG4gICAgICB9XHJcbiAgICB9IGVsc2Uge1xyXG4gICAgICBjb25zdCBtb3ZpbmcgPSB0aGlzLmluVmlldyAmJiAhdGhpcy51c2VyUGF1c2VkICYmICF0aGlzLmlzSGVsZCAmJiAhdGhpcy5kcmFnZ2luZztcclxuICAgICAgaWYgKG1vdmluZykgdGhpcy5jb250cm9scy5wbGF5KCk7XHJcbiAgICAgIGVsc2UgdGhpcy5jb250cm9scy5wYXVzZSgpO1xyXG4gICAgICB0aGlzLnJhbXBUbyh0aGlzLmhvdmVyZWQgPyB0aGlzLmhvdmVyUmF0ZSA6IDEpO1xyXG4gICAgfVxyXG5cclxuICAgIHRoaXMucnVuRWZmZWN0KCk7XHJcbiAgfVxyXG5cclxuICByYW1wVG8odGFyZ2V0KSB7XHJcbiAgICBpZiAodGFyZ2V0ID09PSB0aGlzLnJhbXBUYXJnZXQpIHJldHVybjtcclxuICAgIHRoaXMucmFtcFRhcmdldCA9IHRhcmdldDtcclxuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFtcEZyYW1lKTtcclxuICAgIGNvbnN0IGZyb20gPSB0aGlzLnJhdGU7XHJcbiAgICBsZXQgc3RhcnQgPSBudWxsO1xyXG4gICAgY29uc3Qgc3RlcCA9IChub3cpID0+IHtcclxuICAgICAgaWYgKCF0aGlzLmNvbnRyb2xzKSByZXR1cm47XHJcbiAgICAgIHN0YXJ0ID8/PSBub3c7XHJcbiAgICAgIGNvbnN0IHByb2dyZXNzID0gTWF0aC5taW4oKG5vdyAtIHN0YXJ0KSAvIFJBTVBfRFVSQVRJT04sIDEpO1xyXG4gICAgICB0aGlzLnJhdGUgPSBmcm9tICsgKHRhcmdldCAtIGZyb20pICogKDEgLSAoMSAtIHByb2dyZXNzKSAqKiAzKTtcclxuICAgICAgdGhpcy5jb250cm9scy5zcGVlZCA9IHRoaXMucmF0ZTtcclxuICAgICAgaWYgKHByb2dyZXNzIDwgMSkgdGhpcy5yYW1wRnJhbWUgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoc3RlcCk7XHJcbiAgICB9O1xyXG4gICAgdGhpcy5yYW1wRnJhbWUgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoc3RlcCk7XHJcbiAgfVxyXG5cclxuICBvbkhvdmVyKGV2ZW50LCBlbnRlcmluZykge1xyXG4gICAgaWYgKGV2ZW50LnBvaW50ZXJUeXBlICE9PSAnbW91c2UnKSByZXR1cm47XHJcbiAgICB0aGlzLmhvdmVyZWQgPSBlbnRlcmluZztcclxuICAgIHRoaXMudXBkYXRlKCk7XHJcbiAgfVxyXG5cclxuICBvbkZvY3VzSW4oZXZlbnQpIHtcclxuICAgIGlmICghZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJzpmb2N1cy12aXNpYmxlJykpIHJldHVybjtcclxuICAgIHRoaXMuZm9jdXNlZCA9IHRydWU7XHJcbiAgICB0aGlzLnVwZGF0ZSgpO1xyXG4gICAgdGhpcy5yZXZlYWwoZXZlbnQudGFyZ2V0KTtcclxuICB9XHJcblxyXG4gIG9uQmxvY2tTZWxlY3QoZXZlbnQpIHtcclxuICAgIGlmICghdGhpcy5jb250YWlucyhldmVudC50YXJnZXQpKSByZXR1cm47XHJcbiAgICB0aGlzLnNlbGVjdGVkID0gdHJ1ZTtcclxuICAgIHRoaXMudXBkYXRlKCk7XHJcbiAgICB0aGlzLnJldmVhbChldmVudC50YXJnZXQpO1xyXG4gIH1cclxuXHJcbiAgLyoqIFBvcnRhIGluIHZpc3RhIHVuIGVsZW1lbnRvIGRlbCBncnVwcG8gb3JpZ2luYWxlLCBsJ3VuaWNvIGZvY3VzYWJpbGUuICovXHJcbiAgcmV2ZWFsKGVsZW1lbnQpIHtcclxuICAgIGlmICghdGhpcy5ydW5uaW5nIHx8ICF0aGlzLmNvbnRyb2xzIHx8ICF0aGlzLmdyb3VwLmNvbnRhaW5zKGVsZW1lbnQpKSByZXR1cm47XHJcbiAgICBjb25zdCBpdGVtID0gZWxlbWVudC5jbG9zZXN0KCdsaScpID8/IGVsZW1lbnQ7XHJcbiAgICBjb25zdCByZWN0ID0gaXRlbS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcclxuICAgIGNvbnN0IGJveCA9IHRoaXMudmlld3BvcnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XHJcbiAgICBjb25zdCBpblZpZXcgPSB0aGlzLmF4aXMgPT09ICd4J1xyXG4gICAgICA/IHJlY3QubGVmdCA+PSBib3gubGVmdCAmJiByZWN0LnJpZ2h0IDw9IGJveC5yaWdodFxyXG4gICAgICA6IHJlY3QudG9wID49IGJveC50b3AgJiYgcmVjdC5ib3R0b20gPD0gYm94LmJvdHRvbTtcclxuICAgIGlmIChpblZpZXcpIHJldHVybjtcclxuXHJcbiAgICBjb25zdCBncm91cCA9IHRoaXMuZ3JvdXAuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XHJcbiAgICBsZXQgb2Zmc2V0ID0gcmVjdC50b3AgLSBncm91cC50b3A7XHJcbiAgICBpZiAodGhpcy5heGlzID09PSAneCcpIG9mZnNldCA9IHRoaXMucnRsID8gZ3JvdXAucmlnaHQgLSByZWN0LnJpZ2h0IDogcmVjdC5sZWZ0IC0gZ3JvdXAubGVmdDtcclxuICAgIHRoaXMuc2V0UG9zaXRpb24odGhpcy5vcmlnaW4gKyBvZmZzZXQpO1xyXG4gIH1cclxuXHJcbiAgLy8gLS0tLS0tLS0tLSBFZmZldHRvIGluIGJhc2UgYWxsYSBwb3NpemlvbmUgLS0tLS0tLS0tLVxyXG5cclxuICBtZWFzdXJlSXRlbXMoKSB7XHJcbiAgICBjb25zdCBib3ggPSB0aGlzLnZpZXdwb3J0LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xyXG4gICAgdGhpcy5pdGVtcyA9IEFycmF5LmZyb20odGhpcy50cmFjay5xdWVyeVNlbGVjdG9yQWxsKCdsaScpLCAoZWxlbWVudCkgPT4ge1xyXG4gICAgICBjb25zdCByZWN0ID0gZWxlbWVudC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcclxuICAgICAgY29uc3QgY2VudGVyID0gdGhpcy5heGlzID09PSAneCcgPyByZWN0LmxlZnQgKyByZWN0LndpZHRoIC8gMiAtIGJveC5sZWZ0IDogcmVjdC50b3AgKyByZWN0LmhlaWdodCAvIDIgLSBib3gudG9wO1xyXG4gICAgICByZXR1cm4geyBlbGVtZW50LCBjZW50ZXIgfTtcclxuICAgIH0pO1xyXG4gIH1cclxuXHJcbiAgcnVuRWZmZWN0KCkge1xyXG4gICAgaWYgKCF0aGlzLmVmZmVjdCB8fCB0aGlzLmVmZmVjdEZyYW1lIHx8ICF0aGlzLmluVmlldykgcmV0dXJuO1xyXG4gICAgY29uc3Qgc3RlcCA9ICgpID0+IHtcclxuICAgICAgaWYgKCF0aGlzLnJ1bm5pbmcgfHwgIXRoaXMuaW5WaWV3KSB7XHJcbiAgICAgICAgdGhpcy5lZmZlY3RGcmFtZSA9IG51bGw7XHJcbiAgICAgICAgcmV0dXJuO1xyXG4gICAgICB9XHJcbiAgICAgIHRoaXMuYXBwbHlFZmZlY3QoKTtcclxuICAgICAgdGhpcy5lZmZlY3RGcmFtZSA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShzdGVwKTtcclxuICAgIH07XHJcbiAgICB0aGlzLmVmZmVjdEZyYW1lID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHN0ZXApO1xyXG4gIH1cclxuXHJcbiAgYXBwbHlFZmZlY3QoKSB7XHJcbiAgICBpZiAoIXRoaXMuaXRlbXMgfHwgIXRoaXMuY29udHJvbHMpIHJldHVybjtcclxuICAgIGNvbnN0IGZyYWN0aW9uID0gdGhpcy5nZXRGcmFjdGlvbigpO1xyXG4gICAgaWYgKGZyYWN0aW9uID09PSB0aGlzLmxhc3RGcmFjdGlvbikgcmV0dXJuO1xyXG4gICAgdGhpcy5sYXN0RnJhY3Rpb24gPSBmcmFjdGlvbjtcclxuXHJcbiAgICBjb25zdCBoYWxmID0gdGhpcy5leHRlbnQgLyAyO1xyXG4gICAgY29uc3Qgb2Zmc2V0ID0gdGhpcy5zaWduICogdGhpcy5nZXRQb3NpdGlvbigpO1xyXG4gICAgZm9yIChjb25zdCB7IGVsZW1lbnQsIGNlbnRlciB9IG9mIHRoaXMuaXRlbXMpIHtcclxuICAgICAgY29uc3QgZGlzdGFuY2UgPSBjZW50ZXIgKyBvZmZzZXQgLSBoYWxmO1xyXG4gICAgICAvLyBGdW9yaSBkYWxsYSBzdHJpc2NpYSBuaWVudGUgc2NyaXR0dXJlIGludXRpbGlcclxuICAgICAgaWYgKE1hdGguYWJzKGRpc3RhbmNlKSA+IGhhbGYgKyB0aGlzLnNpemUpIGNvbnRpbnVlO1xyXG4gICAgICBjb25zdCB7IHRyYW5zZm9ybSwgb3BhY2l0eSB9ID0gdGhpcy5lZmZlY3QoTWF0aC5tYXgoLTEsIE1hdGgubWluKDEsIGRpc3RhbmNlIC8gaGFsZikpLCB0aGlzLmF4aXMpO1xyXG4gICAgICBlbGVtZW50LnN0eWxlLnRyYW5zZm9ybSA9IHRyYW5zZm9ybTtcclxuICAgICAgaWYgKG9wYWNpdHkgIT09IHVuZGVmaW5lZCkgZWxlbWVudC5zdHlsZS5vcGFjaXR5ID0gb3BhY2l0eTtcclxuICAgIH1cclxuICB9XHJcblxyXG4gIGNsZWFyRWZmZWN0KCkge1xyXG4gICAgdGhpcy5sYXN0RnJhY3Rpb24gPSBudWxsO1xyXG4gICAgdGhpcy50cmFjay5xdWVyeVNlbGVjdG9yQWxsKCdsaScpLmZvckVhY2goKGVsZW1lbnQpID0+IHtcclxuICAgICAgZWxlbWVudC5zdHlsZS5yZW1vdmVQcm9wZXJ0eSgndHJhbnNmb3JtJyk7XHJcbiAgICAgIGVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoJ29wYWNpdHknKTtcclxuICAgIH0pO1xyXG4gICAgdGhpcy5pdGVtcyA9IG51bGw7XHJcbiAgfVxyXG5cclxuICAvLyAtLS0tLS0tLS0tIFRyYXNjaW5hbWVudG8gZSBjdXJzb3JlIC0tLS0tLS0tLS1cclxuXHJcbiAgYXN5bmMgc2V0dXBQb2ludGVySW50ZXJhY3Rpb25zKCkge1xyXG4gICAgY29uc3QgeyBzaWduYWwgfSA9IHRoaXMucnVuQWJvcnQ7XHJcbiAgICBjb25zdCB7IFNwcmluZ1ZhbHVlIH0gPSBhd2FpdCBpbXBvcnQoJ0Avc2NyaXB0cy9zcHJpbmctdmFsdWUuanMnKTtcclxuICAgIGlmIChzaWduYWwuYWJvcnRlZCkgcmV0dXJuO1xyXG4gICAgaWYgKHRoaXMuZHJpdmUgPT09ICdkcmFnJykgdGhpcy5zZXR1cERyYWcoU3ByaW5nVmFsdWUsIHNpZ25hbCk7XHJcbiAgICBpZiAodGhpcy5jdXJzb3IpIHRoaXMuc2V0dXBDdXJzb3IoU3ByaW5nVmFsdWUsIHNpZ25hbCk7XHJcbiAgfVxyXG5cclxuICBzZXR1cERyYWcoU3ByaW5nVmFsdWUsIHNpZ25hbCkge1xyXG4gICAgY29uc3QgeyB2aWV3cG9ydCB9ID0gdGhpcztcclxuICAgIHRoaXMuZHJhZ1ZhbHVlID0gbmV3IFNwcmluZ1ZhbHVlKDAsICgpID0+IHRoaXMuc2V0UG9zaXRpb24odGhpcy5kcmFnVmFsdWUuZ2V0KCkpKTtcclxuICAgIGxldCBwcmVzcyA9IG51bGw7XHJcbiAgICBsZXQgbW92ZWQgPSBmYWxzZTtcclxuXHJcbiAgICBjb25zdCBmaW5pc2ggPSAoKSA9PiB7XHJcbiAgICAgIGlmIChwcmVzcykgcmV0dXJuO1xyXG4gICAgICB0aGlzLmRyYWdnaW5nID0gZmFsc2U7XHJcbiAgICAgIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWRyYWdnaW5nJyk7XHJcbiAgICAgIC8vIFJpcGFydGUgZGEgZmVybW8sIHNlbnphIHNjYXR0aVxyXG4gICAgICB0aGlzLnJhdGUgPSAwO1xyXG4gICAgICB0aGlzLnJhbXBUYXJnZXQgPSBudWxsO1xyXG4gICAgICBpZiAodGhpcy5jb250cm9scykgdGhpcy5jb250cm9scy5zcGVlZCA9IDA7XHJcbiAgICAgIHRoaXMudXBkYXRlKCk7XHJcbiAgICB9O1xyXG5cclxuICAgIHZpZXdwb3J0LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGV2ZW50KSA9PiB7XHJcbiAgICAgIGlmIChldmVudC5idXR0b24gIT09IDApIHJldHVybjtcclxuICAgICAgdGhpcy5kcmFnVmFsdWUuc3RvcCgpO1xyXG4gICAgICBwcmVzcyA9IHsgaWQ6IGV2ZW50LnBvaW50ZXJJZCwgeDogZXZlbnQuY2xpZW50WCwgeTogZXZlbnQuY2xpZW50WSwgcG9zaXRpb246IHRoaXMuZ2V0UG9zaXRpb24oKSB9O1xyXG4gICAgICBtb3ZlZCA9IGZhbHNlO1xyXG4gICAgfSwgeyBzaWduYWwgfSk7XHJcblxyXG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZXZlbnQpID0+IHtcclxuICAgICAgaWYgKCFwcmVzcyB8fCBldmVudC5wb2ludGVySWQgIT09IHByZXNzLmlkKSByZXR1cm47XHJcbiAgICAgIGNvbnN0IGRlbHRhID0gdGhpcy5heGlzID09PSAneCcgPyBldmVudC5jbGllbnRYIC0gcHJlc3MueCA6IGV2ZW50LmNsaWVudFkgLSBwcmVzcy55O1xyXG4gICAgICBpZiAoIW1vdmVkKSB7XHJcbiAgICAgICAgaWYgKE1hdGguYWJzKGRlbHRhKSA8IERSQUdfVEhSRVNIT0xEKSByZXR1cm47XHJcbiAgICAgICAgbW92ZWQgPSB0cnVlO1xyXG4gICAgICAgIHRoaXMuZHJhZ2dpbmcgPSB0cnVlO1xyXG4gICAgICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLWRyYWdnaW5nJywgdHJ1ZSk7XHJcbiAgICAgICAgdmlld3BvcnQuc2V0UG9pbnRlckNhcHR1cmUoZXZlbnQucG9pbnRlcklkKTtcclxuICAgICAgICB0aGlzLnVwZGF0ZSgpO1xyXG4gICAgICB9XHJcbiAgICAgIHRoaXMuZHJhZ1ZhbHVlLnNldChwcmVzcy5wb3NpdGlvbiArIGRlbHRhICogdGhpcy5zaWduKTtcclxuICAgIH0sIHsgc2lnbmFsIH0pO1xyXG5cclxuICAgIGNvbnN0IHJlbGVhc2UgPSAoZXZlbnQpID0+IHtcclxuICAgICAgaWYgKCFwcmVzcyB8fCBldmVudC5wb2ludGVySWQgIT09IHByZXNzLmlkKSByZXR1cm47XHJcbiAgICAgIHByZXNzID0gbnVsbDtcclxuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nKSByZXR1cm47XHJcbiAgICAgIGNvbnN0IHZhbHVlID0gdGhpcy5kcmFnVmFsdWUuZ2V0KCk7XHJcbiAgICAgIGNvbnN0IHRhcmdldCA9IG1vdmVkID8gdmFsdWUgKyB0aGlzLmRyYWdWYWx1ZS5nZXRWZWxvY2l0eSgpICogSU5FUlRJQS50aW1lIDogdmFsdWU7XHJcbiAgICAgIHRoaXMuZHJhZ1ZhbHVlXHJcbiAgICAgICAgLmFuaW1hdGVUbyh0YXJnZXQsIHsgc3RpZmZuZXNzOiBJTkVSVElBLnN0aWZmbmVzcywgZGFtcGluZzogSU5FUlRJQS5kYW1waW5nIH0pXHJcbiAgICAgICAgLnRoZW4oZmluaXNoKTtcclxuICAgIH07XHJcbiAgICB2aWV3cG9ydC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCByZWxlYXNlLCB7IHNpZ25hbCB9KTtcclxuICAgIHZpZXdwb3J0LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCByZWxlYXNlLCB7IHNpZ25hbCB9KTtcclxuXHJcbiAgICAvLyBVbiB0cmFzY2luYW1lbnRvIG5vbiBkZXZlIGFwcmlyZSBpbCBsaW5rIHN1IGN1aSBmaW5pc2NlLCBuw6kgaW5pemlhcmUgaWwgZHJhZyBuYXRpdm8gZGkgbGluayBlIGltbWFnaW5pXHJcbiAgICB2aWV3cG9ydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChldmVudCkgPT4ge1xyXG4gICAgICBpZiAoIW1vdmVkKSByZXR1cm47XHJcbiAgICAgIG1vdmVkID0gZmFsc2U7XHJcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgIGV2ZW50LnN0b3BQcm9wYWdhdGlvbigpO1xyXG4gICAgfSwgeyBzaWduYWwsIGNhcHR1cmU6IHRydWUgfSk7XHJcbiAgICB2aWV3cG9ydC5hZGRFdmVudExpc3RlbmVyKCdkcmFnc3RhcnQnLCAoZXZlbnQpID0+IGV2ZW50LnByZXZlbnREZWZhdWx0KCksIHsgc2lnbmFsIH0pO1xyXG4gICAgLy8gQ2hyb21lIEFuZHJvaWQ6IHNlbnphLCBpbCBwcmltbyB0b2NjbyBzdSB1biBsaW5rIGRvcG8gdW5vIHN3aXBlIHZlbG9jZSBub24gZGl2ZW50YSB1biBjbGljXHJcbiAgICBwcmV2ZW50VG91Y2hGbGluZyh2aWV3cG9ydCwgKCkgPT4gcHJlc3MgIT09IG51bGwgJiYgbW92ZWQsIHNpZ25hbCk7XHJcbiAgfVxyXG5cclxuICBzZXR1cEN1cnNvcihTcHJpbmdWYWx1ZSwgc2lnbmFsKSB7XHJcbiAgICBpZiAoIXdpbmRvdy5tYXRjaE1lZGlhKEZJTkVfUE9JTlRFUl9RVUVSWSkubWF0Y2hlcykgcmV0dXJuO1xyXG4gICAgY29uc3QgeyBjdXJzb3IsIHZpZXdwb3J0IH0gPSB0aGlzO1xyXG4gICAgY29uc3QgcmVuZGVyID0gKCkgPT4ge1xyXG4gICAgICBjdXJzb3Iuc3R5bGUudHJhbnNmb3JtID0gYHRyYW5zbGF0ZTNkKCR7eC5nZXQoKX1weCwgJHt5LmdldCgpfXB4LCAwKWA7XHJcbiAgICB9O1xyXG4gICAgY29uc3QgeCA9IG5ldyBTcHJpbmdWYWx1ZSgwLCByZW5kZXIpO1xyXG4gICAgY29uc3QgeSA9IG5ldyBTcHJpbmdWYWx1ZSgwLCByZW5kZXIpO1xyXG4gICAgc2lnbmFsLmFkZEV2ZW50TGlzdGVuZXIoJ2Fib3J0JywgKCkgPT4ge1xyXG4gICAgICB4LnN0b3AoKTtcclxuICAgICAgeS5zdG9wKCk7XHJcbiAgICAgIGN1cnNvci5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtdmlzaWJsZScpO1xyXG4gICAgfSk7XHJcblxyXG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKGV2ZW50KSA9PiB7XHJcbiAgICAgIGlmIChldmVudC5wb2ludGVyVHlwZSAhPT0gJ21vdXNlJykgcmV0dXJuO1xyXG4gICAgICB4Lmp1bXAoZXZlbnQuY2xpZW50WCk7XHJcbiAgICAgIHkuanVtcChldmVudC5jbGllbnRZKTtcclxuICAgICAgY3Vyc29yLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS12aXNpYmxlJywgdHJ1ZSk7XHJcbiAgICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLWN1cnNvci1hY3RpdmUnLCB0cnVlKTtcclxuICAgIH0sIHsgc2lnbmFsIH0pO1xyXG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZXZlbnQpID0+IHtcclxuICAgICAgaWYgKGV2ZW50LnBvaW50ZXJUeXBlICE9PSAnbW91c2UnKSByZXR1cm47XHJcbiAgICAgIHguYW5pbWF0ZVRvKGV2ZW50LmNsaWVudFgsIENVUlNPUl9TUFJJTkcpO1xyXG4gICAgICB5LmFuaW1hdGVUbyhldmVudC5jbGllbnRZLCBDVVJTT1JfU1BSSU5HKTtcclxuICAgICAgY3Vyc29yLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1saW5rJywgQm9vbGVhbihldmVudC50YXJnZXQuY2xvc2VzdD8uKCdhJykpKTtcclxuICAgIH0sIHsgc2lnbmFsIH0pO1xyXG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xyXG4gICAgICBjdXJzb3IucmVtb3ZlQXR0cmlidXRlKCdkYXRhLXZpc2libGUnKTtcclxuICAgICAgY3Vyc29yLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1wcmVzc2VkJyk7XHJcbiAgICAgIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWN1cnNvci1hY3RpdmUnKTtcclxuICAgIH0sIHsgc2lnbmFsIH0pO1xyXG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoKSA9PiBjdXJzb3IudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXByZXNzZWQnLCB0cnVlKSwgeyBzaWduYWwgfSk7XHJcbiAgICB2aWV3cG9ydC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoKSA9PiBjdXJzb3IucmVtb3ZlQXR0cmlidXRlKCdkYXRhLXByZXNzZWQnKSwgeyBzaWduYWwgfSk7XHJcbiAgfVxyXG59XHJcblxyXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgndGlja2VyLXNlY3Rpb24nKSkge1xyXG4gIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgndGlja2VyLXNlY3Rpb24nLCBUaWNrZXJTZWN0aW9uKTtcclxufVxyXG4iXSwiZmlsZSI6InRpY2tlci5CRjVTUGJlWS5qcyJ9