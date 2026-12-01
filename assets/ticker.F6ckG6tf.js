const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./es.iJPt2S-F.js","./resolve-elements.BqurfTi0.js","./spring-value.Tdq2mwzt.js","./spring.D11BzKLv.js","./linear.Dj-FxXQr.js"])))=>i.map(i=>d[i]);
import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as preventTouchFling } from "./touch-fling.CBAwNcps.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/entrypoints/ticker.js
/**
* Ticker <ticker-section> (sections/ticker.liquid). Codice originale: da Motion+ solo le idee.
* Un'unica animazione WAAPI del binario è la sorgente della posizione (trascinamento, focus e scroll ne
* impostano il tempo). Copie con aria-hidden e tabindex -1, mai `inert`: renderebbe non cliccabili i link
* sotto il mouse. Pausa (WCAG 2.2.2); con movimento ridotto resta la lista che scorre a mano.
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
	/** Lista che scorre a mano: raggiungibile da tastiera se non contiene link. */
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
	/** `repeat` a parte, la stessa in tutte le modalità. */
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
	/** Senza ViewTimeline nativa Motion aggiornerebbe un solo giro: la posizione si calcola dal progresso. */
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
	/** Da 0 a 1; a differenza del tempo vale con qualsiasi timeline. */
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
	/** Focus da tastiera o blocco selezionato: ferma anche se guidata dallo scroll. */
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
			const { SpringValue } = await import("./spring-value.Tdq2mwzt.js").then((n) => n.n);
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


//# sourceMappingURL=data:application/json;base64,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QUFLLGdCQUFnQixvQkFBb0I7RUFDM0MsR0FBRyxFQUFFLE9BQU8sQ0FBQztFQUNiLFNBQVMsaUJBQWlCLHFCQUFxQixPQUFPLGdCQUFnQixnQkFBZ0IsSUFBSSxHQUFHLEVBQUUsT0FBTyxDQUFDO0VBQ3ZHLFNBQVMsaUJBQWlCLG1CQUFtQixPQUFPLGdCQUFnQixjQUFjLEdBQUcsRUFBRSxPQUFPLENBQUM7Q0FDakc7QUFDRjtBQUVBLElBQUksQ0FBQyxlQUFlLElBQUksZ0JBQWdCLEdBQ3RDLGVBQWUsT0FBTyxrQkFBa0IsYUFBYSIsIm5hbWVzIjpbImFuaW1hdGUiXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvZW50cnlwb2ludHMvdGlja2VyLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogVGlja2VyIDx0aWNrZXItc2VjdGlvbj4gKHNlY3Rpb25zL3RpY2tlci5saXF1aWQpLiBDb2RpY2Ugb3JpZ2luYWxlOiBkYSBNb3Rpb24rIHNvbG8gbGUgaWRlZS5cbiAqIFVuJ3VuaWNhIGFuaW1hemlvbmUgV0FBUEkgZGVsIGJpbmFyaW8gw6ggbGEgc29yZ2VudGUgZGVsbGEgcG9zaXppb25lICh0cmFzY2luYW1lbnRvLCBmb2N1cyBlIHNjcm9sbCBuZVxuICogaW1wb3N0YW5vIGlsIHRlbXBvKS4gQ29waWUgY29uIGFyaWEtaGlkZGVuIGUgdGFiaW5kZXggLTEsIG1haSBgaW5lcnRgOiByZW5kZXJlYmJlIG5vbiBjbGljY2FiaWxpIGkgbGlua1xuICogc290dG8gaWwgbW91c2UuIFBhdXNhIChXQ0FHIDIuMi4yKTsgY29uIG1vdmltZW50byByaWRvdHRvIHJlc3RhIGxhIGxpc3RhIGNoZSBzY29ycmUgYSBtYW5vLlxuICovXG5cbmltcG9ydCB7IGFuaW1hdGUgfSBmcm9tICdtb3Rpb24vbWluaSc7XG5pbXBvcnQgeyBwcmV2ZW50VG91Y2hGbGluZyB9IGZyb20gJ0Avc2NyaXB0cy90b3VjaC1mbGluZy5qcyc7XG5cbmNvbnN0IFJFRFVDRURfTU9USU9OX1FVRVJZID0gJyhwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiBuby1wcmVmZXJlbmNlKSc7XG5jb25zdCBGSU5FX1BPSU5URVJfUVVFUlkgPSAnKGhvdmVyOiBob3ZlcikgYW5kIChwb2ludGVyOiBmaW5lKSc7XG5jb25zdCBTQ1JPTExfT0ZGU0VUID0gWydzdGFydCBlbmQnLCAnZW5kIHN0YXJ0J107IC8vIGRhIHNlY3Rpb24gY2hlIGVudHJhIGRhbCBiYXNzbyBhIHNlY3Rpb24gdXNjaXRhIGluIGFsdG9cbmNvbnN0IEhPVkVSX1JBVEVTID0geyBzbG93OiAwLjI1LCBwYXVzZTogMCwgbm9uZTogMSB9O1xuY29uc3QgUkFNUF9EVVJBVElPTiA9IDMwMDsgLy8gbXMgcGVyIGNhbWJpYXJlIHZlbG9jaXTDoFxuY29uc3QgRFJBR19USFJFU0hPTEQgPSA2OyAvLyBweCBwcmltYSBjaGUgdW4gY2xpYyBkaXZlbnRpIHRyYXNjaW5hbWVudG9cbmNvbnN0IElORVJUSUEgPSB7IHRpbWU6IDAuMywgc3RpZmZuZXNzOiAxODAsIGRhbXBpbmc6IDI3IH07XG5jb25zdCBDVVJTT1JfU1BSSU5HID0geyBzdGlmZm5lc3M6IDYwMCwgZGFtcGluZzogNDUgfTtcblxuLyoqIEFzcGV0dG8gZGkgdW4gZWxlbWVudG8gaW4gYmFzZSBhbGxhIGRpc3RhbnphIGRhbCBjZW50cm8gZGVsbGEgc3RyaXNjaWEsIHQgZGEgLTEgYSAxLiAqL1xuY29uc3QgRUZGRUNUUyA9IHtcbiAgZm9jdXM6ICh0KSA9PiAoeyB0cmFuc2Zvcm06IGBzY2FsZSgkezEgLSAwLjMgKiBNYXRoLmFicyh0KX0pYCwgb3BhY2l0eTogMSAtIDAuNjUgKiBNYXRoLmFicyh0KSB9KSxcbiAgYXJjOiAodCwgYXhpcykgPT4gKHtcbiAgICB0cmFuc2Zvcm06XG4gICAgICBheGlzID09PSAneCdcbiAgICAgICAgPyBgdHJhbnNsYXRlWSgke3QgKiB0ICogMzJ9cHgpIHJvdGF0ZSgke3QgKiAxMH1kZWcpYFxuICAgICAgICA6IGB0cmFuc2xhdGVYKCR7dCAqIHQgKiAzMn1weCkgcm90YXRlKCR7dCAqIC0xMH1kZWcpYCxcbiAgfSksXG4gIHRpbHQ6ICh0LCBheGlzKSA9PiAoe1xuICAgIHRyYW5zZm9ybTogYHBlcnNwZWN0aXZlKDgwMHB4KSAke2F4aXMgPT09ICd4JyA/IGByb3RhdGVZKCR7dCAqIC00MH1kZWcpYCA6IGByb3RhdGVYKCR7dCAqIDQwfWRlZylgfWAsXG4gIH0pLFxufTtcblxuY29uc3QgbW9kID0gKHZhbHVlLCBzaXplKSA9PiAoKHZhbHVlICUgc2l6ZSkgKyBzaXplKSAlIHNpemU7XG5cbmNsYXNzIFRpY2tlclNlY3Rpb24gZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMudmlld3BvcnQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRpY2tlci12aWV3cG9ydF0nKTtcbiAgICB0aGlzLnRyYWNrID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS10aWNrZXItdHJhY2tdJyk7XG4gICAgdGhpcy5ncm91cCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtdGlja2VyLWdyb3VwXScpO1xuICAgIHRoaXMudG9nZ2xlID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS10aWNrZXItdG9nZ2xlXScpO1xuICAgIHRoaXMuY3Vyc29yID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS10aWNrZXItY3Vyc29yXScpO1xuICAgIGlmICghdGhpcy52aWV3cG9ydCB8fCAhdGhpcy50cmFjayB8fCAhdGhpcy5ncm91cCkgcmV0dXJuO1xuXG4gICAgY29uc3QgeyBheGlzLCBzcGVlZCwgZGlyZWN0aW9uLCBkcml2ZSwgaG92ZXIsIGVmZmVjdCB9ID0gdGhpcy5kYXRhc2V0O1xuICAgIHRoaXMuYXhpcyA9IGF4aXMgPT09ICd5JyA/ICd5JyA6ICd4JztcbiAgICB0aGlzLnNwZWVkID0gTnVtYmVyKHNwZWVkKSB8fCA2MDtcbiAgICB0aGlzLnJldmVyc2UgPSBkaXJlY3Rpb24gPT09ICdyZXZlcnNlJztcbiAgICB0aGlzLmRyaXZlID0gZHJpdmUgfHwgJ2F1dG8nO1xuICAgIHRoaXMuaG92ZXJSYXRlID0gSE9WRVJfUkFURVNbaG92ZXJdID8/IDE7XG4gICAgdGhpcy5lZmZlY3QgPSBFRkZFQ1RTW2VmZmVjdF07XG5cbiAgICB0aGlzLnVzZXJQYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmhvdmVyZWQgPSBmYWxzZTtcbiAgICB0aGlzLmZvY3VzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNlbGVjdGVkID0gZmFsc2U7XG4gICAgdGhpcy5kcmFnZ2luZyA9IGZhbHNlO1xuICAgIHRoaXMuaW5WaWV3ID0gdHJ1ZTtcbiAgICB0aGlzLnJhdGUgPSAxO1xuXG4gICAgdGhpcy5tb3Rpb25RdWVyeSA9IHdpbmRvdy5tYXRjaE1lZGlhKFJFRFVDRURfTU9USU9OX1FVRVJZKTtcbiAgICB0aGlzLmFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICAgIGNvbnN0IHsgc2lnbmFsIH0gPSB0aGlzLmFib3J0O1xuICAgIHRoaXMubW90aW9uUXVlcnkuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gdGhpcy5zeW5jKCksIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMudG9nZ2xlPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudXNlclBhdXNlZCA9ICF0aGlzLnVzZXJQYXVzZWQ7XG4gICAgICB0aGlzLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1wYXVzZWQnLCB0aGlzLnVzZXJQYXVzZWQpO1xuICAgICAgdGhpcy50b2dnbGUuc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgdGhpcy51c2VyUGF1c2VkID8gdGhpcy50b2dnbGUuZGF0YXNldC5sYWJlbFBsYXkgOiB0aGlzLnRvZ2dsZS5kYXRhc2V0LmxhYmVsUGF1c2UpO1xuICAgICAgdGhpcy51cGRhdGUoKTtcbiAgICB9LCB7IHNpZ25hbCB9KTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdzaG9waWZ5OmJsb2NrOnNlbGVjdCcsIChldmVudCkgPT4gdGhpcy5vbkJsb2NrU2VsZWN0KGV2ZW50KSwgeyBzaWduYWwgfSk7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignc2hvcGlmeTpibG9jazpkZXNlbGVjdCcsIChldmVudCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmNvbnRhaW5zKGV2ZW50LnRhcmdldCkpIHJldHVybjtcbiAgICAgIHRoaXMuc2VsZWN0ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMudXBkYXRlKCk7XG4gICAgfSwgeyBzaWduYWwgfSk7XG5cbiAgICB0aGlzLnN5bmMoKTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuYWJvcnQ/LmFib3J0KCk7XG4gICAgdGhpcy5zdG9wKCk7XG4gIH1cblxuICBzeW5jKCkge1xuICAgIGlmICh0aGlzLm1vdGlvblF1ZXJ5Lm1hdGNoZXMpIHRoaXMuc3RhcnQoKTtcbiAgICBlbHNlIHRoaXMuc3RvcCgpO1xuICB9XG5cbiAgLy8gLS0tLS0tLS0tLSBBdnZpbyBlIGFycmVzdG8gLS0tLS0tLS0tLVxuXG4gIHN0YXJ0KCkge1xuICAgIGlmICh0aGlzLnJ1bm5pbmcpIHJldHVybjtcbiAgICB0aGlzLnJ1bm5pbmcgPSB0cnVlO1xuICAgIHRoaXMucnVuQWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gICAgdGhpcy52aWV3cG9ydC5yZW1vdmVBdHRyaWJ1dGUoJ3RhYmluZGV4Jyk7XG4gICAgdGhpcy52aWV3cG9ydC5zY3JvbGxUbygwLCAwKTtcbiAgICB0aGlzLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1ydW5uaW5nJywgdHJ1ZSk7XG5cbiAgICBjb25zdCB7IHNpZ25hbCB9ID0gdGhpcy5ydW5BYm9ydDtcbiAgICB0aGlzLnZpZXdwb3J0LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsIChldmVudCkgPT4gdGhpcy5vbkhvdmVyKGV2ZW50LCB0cnVlKSwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy52aWV3cG9ydC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoZXZlbnQpID0+IHRoaXMub25Ib3ZlcihldmVudCwgZmFsc2UpLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnZpZXdwb3J0LmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzaW4nLCAoZXZlbnQpID0+IHRoaXMub25Gb2N1c0luKGV2ZW50KSwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy52aWV3cG9ydC5hZGRFdmVudExpc3RlbmVyKCdmb2N1c291dCcsIChldmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMudmlld3BvcnQuY29udGFpbnMoZXZlbnQucmVsYXRlZFRhcmdldCkpIHJldHVybjtcbiAgICAgIHRoaXMuZm9jdXNlZCA9IGZhbHNlO1xuICAgICAgdGhpcy51cGRhdGUoKTtcbiAgICB9LCB7IHNpZ25hbCB9KTtcblxuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIgPSBuZXcgUmVzaXplT2JzZXJ2ZXIoKCkgPT4gdGhpcy5sYXlvdXQoKSk7XG4gICAgdGhpcy5yZXNpemVPYnNlcnZlci5vYnNlcnZlKHRoaXMudmlld3BvcnQpO1xuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLmdyb3VwKTtcbiAgICB0aGlzLnZpc2liaWxpdHlPYnNlcnZlciA9IG5ldyBJbnRlcnNlY3Rpb25PYnNlcnZlcigoW2VudHJ5XSkgPT4ge1xuICAgICAgdGhpcy5pblZpZXcgPSBlbnRyeS5pc0ludGVyc2VjdGluZztcbiAgICAgIHRoaXMudXBkYXRlKCk7XG4gICAgfSk7XG4gICAgdGhpcy52aXNpYmlsaXR5T2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLnZpZXdwb3J0KTtcblxuICAgIHRoaXMubGF5b3V0KCk7XG4gICAgaWYgKHRoaXMuZHJpdmUgPT09ICdkcmFnJyB8fCB0aGlzLmN1cnNvcikgdGhpcy5zZXR1cFBvaW50ZXJJbnRlcmFjdGlvbnMoKTtcbiAgfVxuXG4gIHN0b3AoKSB7XG4gICAgaWYgKCF0aGlzLnJ1bm5pbmcpIHtcbiAgICAgIHRoaXMuc3luY1N0YXRpY0ZvY3VzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMucnVubmluZyA9IGZhbHNlO1xuICAgIHRoaXMucnVuQWJvcnQuYWJvcnQoKTtcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICB0aGlzLnZpc2liaWxpdHlPYnNlcnZlci5kaXNjb25uZWN0KCk7XG4gICAgdGhpcy5zdG9wQ2xvY2soKTtcbiAgICB0aGlzLmRyYWdWYWx1ZT8uc3RvcCgpO1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFtcEZyYW1lKTtcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLmVmZmVjdEZyYW1lKTtcbiAgICB0aGlzLmVmZmVjdEZyYW1lID0gbnVsbDtcbiAgICB0aGlzLmhlbGRDbG9jayA9IGZhbHNlO1xuICAgIHRoaXMuc2l6ZSA9IDA7XG4gICAgdGhpcy5jbGVhckVmZmVjdCgpO1xuICAgIHRoaXMudHJhY2sucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtdGlja2VyLWNsb25lXScpLmZvckVhY2goKGNsb25lKSA9PiBjbG9uZS5yZW1vdmUoKSk7XG4gICAgZm9yIChjb25zdCBuYW1lIG9mIFsnZGF0YS1ydW5uaW5nJywgJ2RhdGEtZHJhZ2dpbmcnLCAnZGF0YS1jdXJzb3ItYWN0aXZlJ10pIHRoaXMucmVtb3ZlQXR0cmlidXRlKG5hbWUpO1xuICAgIHRoaXMuc3luY1N0YXRpY0ZvY3VzKCk7XG4gIH1cblxuICAvKiogTGlzdGEgY2hlIHNjb3JyZSBhIG1hbm86IHJhZ2dpdW5naWJpbGUgZGEgdGFzdGllcmEgc2Ugbm9uIGNvbnRpZW5lIGxpbmsuICovXG4gIHN5bmNTdGF0aWNGb2N1cygpIHtcbiAgICBjb25zdCB7IHZpZXdwb3J0IH0gPSB0aGlzO1xuICAgIGNvbnN0IHNjcm9sbGFibGUgPSB2aWV3cG9ydC5zY3JvbGxXaWR0aCA+IHZpZXdwb3J0LmNsaWVudFdpZHRoICsgMSB8fCB2aWV3cG9ydC5zY3JvbGxIZWlnaHQgPiB2aWV3cG9ydC5jbGllbnRIZWlnaHQgKyAxO1xuICAgIGlmIChzY3JvbGxhYmxlICYmICF2aWV3cG9ydC5xdWVyeVNlbGVjdG9yKCdhW2hyZWZdJykpIHZpZXdwb3J0LnRhYkluZGV4ID0gMDtcbiAgICBlbHNlIHZpZXdwb3J0LnJlbW92ZUF0dHJpYnV0ZSgndGFiaW5kZXgnKTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0gTWlzdXJlIGUgY29waWUgLS0tLS0tLS0tLVxuXG4gIGxheW91dCgpIHtcbiAgICBpZiAoIXRoaXMucnVubmluZykgcmV0dXJuO1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmdyb3VwLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGJveCA9IHRoaXMudmlld3BvcnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3Qgc2l6ZSA9IHRoaXMuYXhpcyA9PT0gJ3gnID8gcmVjdC53aWR0aCA6IHJlY3QuaGVpZ2h0O1xuICAgIGNvbnN0IGV4dGVudCA9IHRoaXMuYXhpcyA9PT0gJ3gnID8gYm94LndpZHRoIDogYm94LmhlaWdodDtcbiAgICBjb25zdCBwYWQgPSB0aGlzLmF4aXMgPT09ICd4JyA/IHBhcnNlRmxvYXQoZ2V0Q29tcHV0ZWRTdHlsZSh0aGlzLnRyYWNrKS5wYWRkaW5nSW5saW5lU3RhcnQpIHx8IDAgOiAwO1xuICAgIGlmICghc2l6ZSB8fCAoc2l6ZSA9PT0gdGhpcy5zaXplICYmIGV4dGVudCA9PT0gdGhpcy5leHRlbnQgJiYgcGFkID09PSB0aGlzLnBhZCkpIHJldHVybjtcblxuICAgIGNvbnN0IGZyYWN0aW9uID0gdGhpcy5nZXRGcmFjdGlvbigpO1xuICAgIHRoaXMuc3RvcENsb2NrKCk7XG4gICAgdGhpcy5jbGVhckVmZmVjdCgpO1xuXG4gICAgdGhpcy5zaXplID0gc2l6ZTtcbiAgICB0aGlzLmV4dGVudCA9IGV4dGVudDtcbiAgICB0aGlzLnBhZCA9IHBhZDtcbiAgICB0aGlzLnJ0bCA9IHRoaXMuYXhpcyA9PT0gJ3gnICYmIGdldENvbXB1dGVkU3R5bGUodGhpcykuZGlyZWN0aW9uID09PSAncnRsJztcbiAgICB0aGlzLnNpZ24gPSB0aGlzLnJ0bCA/IDEgOiAtMTtcblxuICAgIC8vIENvcGllIHByaW1hIGRlbGwnb3JpZ2luYWxlIGEgY29wcmlyZSBpbCBwYWRkaW5nIGNoZSBhbGxpbmVhIGxhIHN0cmlzY2lhIGFsbGEgcGFnaW5hXG4gICAgY29uc3QgYmVmb3JlID0gcGFkID4gMCA/IE1hdGguY2VpbChwYWQgLyBzaXplKSA6IDA7XG4gICAgY29uc3QgYWZ0ZXIgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoKGV4dGVudCAtIHBhZCkgLyBzaXplKSk7XG4gICAgdGhpcy5zZXRDbG9uZXMoYmVmb3JlLCBhZnRlcik7XG4gICAgdGhpcy5vcmlnaW4gPSBiZWZvcmUgKiBzaXplOyAvLyBwb3NpemlvbmUgY29uIGlsIGdydXBwbyBvcmlnaW5hbGUgYWxsJ2luaXppbyBkZWxsYSBzdHJpc2NpYVxuXG4gICAgaWYgKHRoaXMuZWZmZWN0KSB0aGlzLm1lYXN1cmVJdGVtcygpO1xuICAgIHRoaXMuc3RhcnRDbG9jayhmcmFjdGlvbik7XG4gICAgdGhpcy51cGRhdGUoKTtcbiAgfVxuXG4gIHNldENsb25lcyhiZWZvcmUsIGFmdGVyKSB7XG4gICAgaWYgKGJlZm9yZSA9PT0gdGhpcy5jbG9uZXNCZWZvcmUgJiYgYWZ0ZXIgPT09IHRoaXMuY2xvbmVzQWZ0ZXIgJiYgdGhpcy50cmFjay5xdWVyeVNlbGVjdG9yKCdbZGF0YS10aWNrZXItY2xvbmVdJykpIHJldHVybjtcbiAgICB0aGlzLnRyYWNrLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXRpY2tlci1jbG9uZV0nKS5mb3JFYWNoKChjbG9uZSkgPT4gY2xvbmUucmVtb3ZlKCkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYmVmb3JlOyBpICs9IDEpIHRoaXMuZ3JvdXAuYmVmb3JlKHRoaXMubWFrZUNsb25lKCkpO1xuICAgIGxldCBsYXN0ID0gdGhpcy5ncm91cDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGFmdGVyOyBpICs9IDEpIHtcbiAgICAgIGNvbnN0IGNsb25lID0gdGhpcy5tYWtlQ2xvbmUoKTtcbiAgICAgIGxhc3QuYWZ0ZXIoY2xvbmUpO1xuICAgICAgbGFzdCA9IGNsb25lO1xuICAgIH1cbiAgICB0aGlzLmNsb25lc0JlZm9yZSA9IGJlZm9yZTtcbiAgICB0aGlzLmNsb25lc0FmdGVyID0gYWZ0ZXI7XG4gIH1cblxuICBtYWtlQ2xvbmUoKSB7XG4gICAgY29uc3QgY2xvbmUgPSB0aGlzLmdyb3VwLmNsb25lTm9kZSh0cnVlKTtcbiAgICBjbG9uZS5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtdGlja2VyLWdyb3VwJyk7XG4gICAgY2xvbmUuc2V0QXR0cmlidXRlKCdkYXRhLXRpY2tlci1jbG9uZScsICcnKTtcbiAgICBjbG9uZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtaGlkZGVuJywgJ3RydWUnKTtcbiAgICBjbG9uZS5xdWVyeVNlbGVjdG9yQWxsKCdhJykuZm9yRWFjaCgobGluaykgPT4gbGluay5zZXRBdHRyaWJ1dGUoJ3RhYmluZGV4JywgJy0xJykpO1xuICAgIGNsb25lLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXNob3BpZnktZWRpdG9yLWJsb2NrXScpLmZvckVhY2goKGl0ZW0pID0+IGl0ZW0ucmVtb3ZlQXR0cmlidXRlKCdkYXRhLXNob3BpZnktZWRpdG9yLWJsb2NrJykpO1xuICAgIC8vIFN0ZXNzbyBVUkwgZGVsbCdvcmlnaW5hbGU6IG5lc3N1bmEgcmljaGllc3RhIGluIHBpw7lcbiAgICBjbG9uZS5xdWVyeVNlbGVjdG9yQWxsKCdpbWcnKS5mb3JFYWNoKChpbWFnZSkgPT4gKGltYWdlLmxvYWRpbmcgPSAnZWFnZXInKSk7XG4gICAgcmV0dXJuIGNsb25lO1xuICB9XG5cbiAgLy8gLS0tLS0tLS0tLSBQb3NpemlvbmUgLS0tLS0tLS0tLVxuXG4gIHRyYW5zbGF0ZShwb3NpdGlvbikge1xuICAgIGNvbnN0IHZhbHVlID0gdGhpcy5zaWduICogcG9zaXRpb247XG4gICAgcmV0dXJuIHRoaXMuYXhpcyA9PT0gJ3gnID8gYHRyYW5zbGF0ZTNkKCR7dmFsdWV9cHgsIDAsIDApYCA6IGB0cmFuc2xhdGUzZCgwLCAke3ZhbHVlfXB4LCAwKWA7XG4gIH1cblxuICAvKiogYHJlcGVhdGAgYSBwYXJ0ZSwgbGEgc3Rlc3NhIGluIHR1dHRlIGxlIG1vZGFsaXTDoC4gKi9cbiAgY3JlYXRlQ2xvY2socmVwZWF0LCBkdXJhdGlvbikge1xuICAgIGNvbnN0IGZyb20gPSB0aGlzLnRyYW5zbGF0ZSh0aGlzLm9yaWdpbik7XG4gICAgY29uc3QgdG8gPSB0aGlzLnRyYW5zbGF0ZSh0aGlzLm9yaWdpbiArIHRoaXMuc2l6ZSk7XG4gICAgdGhpcy5jb250cm9scyA9IGFuaW1hdGUoXG4gICAgICB0aGlzLnRyYWNrLFxuICAgICAgeyB0cmFuc2Zvcm06IHRoaXMucmV2ZXJzZSA/IFt0bywgZnJvbV0gOiBbZnJvbSwgdG9dIH0sXG4gICAgICB7IGR1cmF0aW9uLCBlYXNlOiAnbGluZWFyJywgcmVwZWF0IH0sXG4gICAgKTtcbiAgICB0aGlzLndhYXBpID0gdGhpcy50cmFjay5nZXRBbmltYXRpb25zKCkuYXQoLTEpO1xuICAgIHRoaXMuZHVyYXRpb24gPSBkdXJhdGlvbjtcbiAgfVxuXG4gIHN0YXJ0Q2xvY2soZnJhY3Rpb24gPSAwKSB7XG4gICAgaWYgKHRoaXMuZHJpdmUgPT09ICdzY3JvbGwnICYmICF0aGlzLmlzSGVsZCkge1xuICAgICAgdGhpcy5hdHRhY2hTY3JvbGwoZnJhY3Rpb24pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmNyZWF0ZUNsb2NrKEluZmluaXR5LCB0aGlzLnNpemUgLyB0aGlzLnNwZWVkKTtcbiAgICB0aGlzLmNvbnRyb2xzLnRpbWUgPSBmcmFjdGlvbiAqIHRoaXMuZHVyYXRpb247XG4gICAgdGhpcy5yYXRlID0gMTtcbiAgICB0aGlzLnJhbXBUYXJnZXQgPSBudWxsO1xuICB9XG5cbiAgc3RvcENsb2NrKCkge1xuICAgIHRoaXMuc3RvcFNjcm9sbD8uKCk7XG4gICAgdGhpcy5zdG9wU2Nyb2xsID0gbnVsbDtcbiAgICB0aGlzLnNjcm9sbFRva2VuID0gbnVsbDtcbiAgICB0aGlzLmNvbnRyb2xzPy5jYW5jZWwoKTtcbiAgICB0aGlzLmNvbnRyb2xzID0gbnVsbDtcbiAgICB0aGlzLndhYXBpID0gbnVsbDtcbiAgfVxuXG4gIC8qKiBTZW56YSBWaWV3VGltZWxpbmUgbmF0aXZhIE1vdGlvbiBhZ2dpb3JuZXJlYmJlIHVuIHNvbG8gZ2lybzogbGEgcG9zaXppb25lIHNpIGNhbGNvbGEgZGFsIHByb2dyZXNzby4gKi9cbiAgYXN5bmMgYXR0YWNoU2Nyb2xsKGZyYWN0aW9uKSB7XG4gICAgY29uc3QgdG9rZW4gPSAodGhpcy5zY3JvbGxUb2tlbiA9IHt9KTtcbiAgICBjb25zdCByYW5nZSA9IHdpbmRvdy5pbm5lckhlaWdodCArIHRoaXMub2Zmc2V0SGVpZ2h0O1xuICAgIGNvbnN0IGxvb3BzID0gTWF0aC5tYXgoMSwgKCh0aGlzLnNwZWVkIC8gMTAwKSAqIHJhbmdlKSAvIHRoaXMuc2l6ZSk7XG5cbiAgICBpZiAoIXdpbmRvdy5WaWV3VGltZWxpbmUpIHtcbiAgICAgIHRoaXMuY3JlYXRlQ2xvY2soSW5maW5pdHksIDEpO1xuICAgICAgdGhpcy5jb250cm9scy5wYXVzZSgpO1xuICAgICAgdGhpcy5jb250cm9scy50aW1lID0gZnJhY3Rpb247XG4gICAgfVxuICAgIGNvbnN0IHsgc2Nyb2xsIH0gPSBhd2FpdCBpbXBvcnQoJ21vdGlvbicpO1xuICAgIGlmICh0b2tlbiAhPT0gdGhpcy5zY3JvbGxUb2tlbiB8fCAhdGhpcy5ydW5uaW5nKSByZXR1cm47XG5cbiAgICBjb25zdCBvcHRpb25zID0geyB0YXJnZXQ6IHRoaXMsIG9mZnNldDogU0NST0xMX09GRlNFVCB9O1xuICAgIGlmICh3aW5kb3cuVmlld1RpbWVsaW5lKSB7XG4gICAgICB0aGlzLmNyZWF0ZUNsb2NrKGxvb3BzIC0gMSwgMSk7XG4gICAgICB0aGlzLnN0b3BTY3JvbGwgPSBzY3JvbGwodGhpcy5jb250cm9scywgb3B0aW9ucyk7XG4gICAgICBpZiAodGhpcy5lZmZlY3QpIHRoaXMudXBkYXRlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RvcFNjcm9sbCA9IHNjcm9sbCgocHJvZ3Jlc3MpID0+IHRoaXMuc2V0RnJhY3Rpb24obW9kKHByb2dyZXNzICogbG9vcHMsIDEpKSwgb3B0aW9ucyk7XG4gICAgfVxuICB9XG5cbiAgLyoqIERhIDAgYSAxOyBhIGRpZmZlcmVuemEgZGVsIHRlbXBvIHZhbGUgY29uIHF1YWxzaWFzaSB0aW1lbGluZS4gKi9cbiAgZ2V0RnJhY3Rpb24oKSB7XG4gICAgcmV0dXJuIHRoaXMud2FhcGk/LmVmZmVjdD8uZ2V0Q29tcHV0ZWRUaW1pbmcoKS5wcm9ncmVzcyA/PyAwO1xuICB9XG5cbiAgc2V0RnJhY3Rpb24oZnJhY3Rpb24pIHtcbiAgICBpZiAodGhpcy5jb250cm9scykgdGhpcy5jb250cm9scy50aW1lID0gZnJhY3Rpb24gKiB0aGlzLmR1cmF0aW9uO1xuICB9XG5cbiAgZ2V0UG9zaXRpb24oKSB7XG4gICAgY29uc3QgZnJhY3Rpb24gPSB0aGlzLmdldEZyYWN0aW9uKCk7XG4gICAgcmV0dXJuIHRoaXMub3JpZ2luICsgKHRoaXMucmV2ZXJzZSA/IDEgLSBmcmFjdGlvbiA6IGZyYWN0aW9uKSAqIHRoaXMuc2l6ZTtcbiAgfVxuXG4gIHNldFBvc2l0aW9uKHBvc2l0aW9uKSB7XG4gICAgY29uc3QgZnJhY3Rpb24gPSBtb2QocG9zaXRpb24gLSB0aGlzLm9yaWdpbiwgdGhpcy5zaXplKSAvIHRoaXMuc2l6ZTtcbiAgICB0aGlzLnNldEZyYWN0aW9uKHRoaXMucmV2ZXJzZSA/IG1vZCgxIC0gZnJhY3Rpb24sIDEpIDogZnJhY3Rpb24pO1xuICAgIGlmICh0aGlzLmVmZmVjdCkgdGhpcy5hcHBseUVmZmVjdCgpO1xuICB9XG5cbiAgLy8gLS0tLS0tLS0tLSBTdGF0byAtLS0tLS0tLS0tXG5cbiAgLyoqIEZvY3VzIGRhIHRhc3RpZXJhIG8gYmxvY2NvIHNlbGV6aW9uYXRvOiBmZXJtYSBhbmNoZSBzZSBndWlkYXRhIGRhbGxvIHNjcm9sbC4gKi9cbiAgZ2V0IGlzSGVsZCgpIHtcbiAgICByZXR1cm4gdGhpcy5mb2N1c2VkIHx8IHRoaXMuc2VsZWN0ZWQ7XG4gIH1cblxuICB1cGRhdGUoKSB7XG4gICAgaWYgKCF0aGlzLnJ1bm5pbmcgfHwgIXRoaXMuY29udHJvbHMpIHJldHVybjtcblxuICAgIGlmICh0aGlzLmRyaXZlID09PSAnc2Nyb2xsJykge1xuICAgICAgaWYgKHRoaXMuaXNIZWxkICE9PSBCb29sZWFuKHRoaXMuaGVsZENsb2NrKSkge1xuICAgICAgICB0aGlzLmhlbGRDbG9jayA9IHRoaXMuaXNIZWxkO1xuICAgICAgICBjb25zdCBmcmFjdGlvbiA9IHRoaXMuZ2V0RnJhY3Rpb24oKTtcbiAgICAgICAgdGhpcy5zdG9wQ2xvY2soKTtcbiAgICAgICAgdGhpcy5zdGFydENsb2NrKGZyYWN0aW9uKTtcbiAgICAgICAgaWYgKHRoaXMuaXNIZWxkKSB0aGlzLmNvbnRyb2xzLnBhdXNlKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IG1vdmluZyA9IHRoaXMuaW5WaWV3ICYmICF0aGlzLnVzZXJQYXVzZWQgJiYgIXRoaXMuaXNIZWxkICYmICF0aGlzLmRyYWdnaW5nO1xuICAgICAgaWYgKG1vdmluZykgdGhpcy5jb250cm9scy5wbGF5KCk7XG4gICAgICBlbHNlIHRoaXMuY29udHJvbHMucGF1c2UoKTtcbiAgICAgIHRoaXMucmFtcFRvKHRoaXMuaG92ZXJlZCA/IHRoaXMuaG92ZXJSYXRlIDogMSk7XG4gICAgfVxuXG4gICAgdGhpcy5ydW5FZmZlY3QoKTtcbiAgfVxuXG4gIHJhbXBUbyh0YXJnZXQpIHtcbiAgICBpZiAodGFyZ2V0ID09PSB0aGlzLnJhbXBUYXJnZXQpIHJldHVybjtcbiAgICB0aGlzLnJhbXBUYXJnZXQgPSB0YXJnZXQ7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYW1wRnJhbWUpO1xuICAgIGNvbnN0IGZyb20gPSB0aGlzLnJhdGU7XG4gICAgbGV0IHN0YXJ0ID0gbnVsbDtcbiAgICBjb25zdCBzdGVwID0gKG5vdykgPT4ge1xuICAgICAgaWYgKCF0aGlzLmNvbnRyb2xzKSByZXR1cm47XG4gICAgICBzdGFydCA/Pz0gbm93O1xuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSBNYXRoLm1pbigobm93IC0gc3RhcnQpIC8gUkFNUF9EVVJBVElPTiwgMSk7XG4gICAgICB0aGlzLnJhdGUgPSBmcm9tICsgKHRhcmdldCAtIGZyb20pICogKDEgLSAoMSAtIHByb2dyZXNzKSAqKiAzKTtcbiAgICAgIHRoaXMuY29udHJvbHMuc3BlZWQgPSB0aGlzLnJhdGU7XG4gICAgICBpZiAocHJvZ3Jlc3MgPCAxKSB0aGlzLnJhbXBGcmFtZSA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShzdGVwKTtcbiAgICB9O1xuICAgIHRoaXMucmFtcEZyYW1lID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHN0ZXApO1xuICB9XG5cbiAgb25Ib3ZlcihldmVudCwgZW50ZXJpbmcpIHtcbiAgICBpZiAoZXZlbnQucG9pbnRlclR5cGUgIT09ICdtb3VzZScpIHJldHVybjtcbiAgICB0aGlzLmhvdmVyZWQgPSBlbnRlcmluZztcbiAgICB0aGlzLnVwZGF0ZSgpO1xuICB9XG5cbiAgb25Gb2N1c0luKGV2ZW50KSB7XG4gICAgaWYgKCFldmVudC50YXJnZXQubWF0Y2hlcygnOmZvY3VzLXZpc2libGUnKSkgcmV0dXJuO1xuICAgIHRoaXMuZm9jdXNlZCA9IHRydWU7XG4gICAgdGhpcy51cGRhdGUoKTtcbiAgICB0aGlzLnJldmVhbChldmVudC50YXJnZXQpO1xuICB9XG5cbiAgb25CbG9ja1NlbGVjdChldmVudCkge1xuICAgIGlmICghdGhpcy5jb250YWlucyhldmVudC50YXJnZXQpKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZCA9IHRydWU7XG4gICAgdGhpcy51cGRhdGUoKTtcbiAgICB0aGlzLnJldmVhbChldmVudC50YXJnZXQpO1xuICB9XG5cbiAgLyoqIFBvcnRhIGluIHZpc3RhIHVuIGVsZW1lbnRvIGRlbCBncnVwcG8gb3JpZ2luYWxlLCBsJ3VuaWNvIGZvY3VzYWJpbGUuICovXG4gIHJldmVhbChlbGVtZW50KSB7XG4gICAgaWYgKCF0aGlzLnJ1bm5pbmcgfHwgIXRoaXMuY29udHJvbHMgfHwgIXRoaXMuZ3JvdXAuY29udGFpbnMoZWxlbWVudCkpIHJldHVybjtcbiAgICBjb25zdCBpdGVtID0gZWxlbWVudC5jbG9zZXN0KCdsaScpID8/IGVsZW1lbnQ7XG4gICAgY29uc3QgcmVjdCA9IGl0ZW0uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgYm94ID0gdGhpcy52aWV3cG9ydC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBpblZpZXcgPSB0aGlzLmF4aXMgPT09ICd4J1xuICAgICAgPyByZWN0LmxlZnQgPj0gYm94LmxlZnQgJiYgcmVjdC5yaWdodCA8PSBib3gucmlnaHRcbiAgICAgIDogcmVjdC50b3AgPj0gYm94LnRvcCAmJiByZWN0LmJvdHRvbSA8PSBib3guYm90dG9tO1xuICAgIGlmIChpblZpZXcpIHJldHVybjtcblxuICAgIGNvbnN0IGdyb3VwID0gdGhpcy5ncm91cC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBsZXQgb2Zmc2V0ID0gcmVjdC50b3AgLSBncm91cC50b3A7XG4gICAgaWYgKHRoaXMuYXhpcyA9PT0gJ3gnKSBvZmZzZXQgPSB0aGlzLnJ0bCA/IGdyb3VwLnJpZ2h0IC0gcmVjdC5yaWdodCA6IHJlY3QubGVmdCAtIGdyb3VwLmxlZnQ7XG4gICAgdGhpcy5zZXRQb3NpdGlvbih0aGlzLm9yaWdpbiArIG9mZnNldCk7XG4gIH1cblxuICAvLyAtLS0tLS0tLS0tIEVmZmV0dG8gaW4gYmFzZSBhbGxhIHBvc2l6aW9uZSAtLS0tLS0tLS0tXG5cbiAgbWVhc3VyZUl0ZW1zKCkge1xuICAgIGNvbnN0IGJveCA9IHRoaXMudmlld3BvcnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy5pdGVtcyA9IEFycmF5LmZyb20odGhpcy50cmFjay5xdWVyeVNlbGVjdG9yQWxsKCdsaScpLCAoZWxlbWVudCkgPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IGVsZW1lbnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBjZW50ZXIgPSB0aGlzLmF4aXMgPT09ICd4JyA/IHJlY3QubGVmdCArIHJlY3Qud2lkdGggLyAyIC0gYm94LmxlZnQgOiByZWN0LnRvcCArIHJlY3QuaGVpZ2h0IC8gMiAtIGJveC50b3A7XG4gICAgICByZXR1cm4geyBlbGVtZW50LCBjZW50ZXIgfTtcbiAgICB9KTtcbiAgfVxuXG4gIHJ1bkVmZmVjdCgpIHtcbiAgICBpZiAoIXRoaXMuZWZmZWN0IHx8IHRoaXMuZWZmZWN0RnJhbWUgfHwgIXRoaXMuaW5WaWV3KSByZXR1cm47XG4gICAgY29uc3Qgc3RlcCA9ICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5ydW5uaW5nIHx8ICF0aGlzLmluVmlldykge1xuICAgICAgICB0aGlzLmVmZmVjdEZyYW1lID0gbnVsbDtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGhpcy5hcHBseUVmZmVjdCgpO1xuICAgICAgdGhpcy5lZmZlY3RGcmFtZSA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShzdGVwKTtcbiAgICB9O1xuICAgIHRoaXMuZWZmZWN0RnJhbWUgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoc3RlcCk7XG4gIH1cblxuICBhcHBseUVmZmVjdCgpIHtcbiAgICBpZiAoIXRoaXMuaXRlbXMgfHwgIXRoaXMuY29udHJvbHMpIHJldHVybjtcbiAgICBjb25zdCBmcmFjdGlvbiA9IHRoaXMuZ2V0RnJhY3Rpb24oKTtcbiAgICBpZiAoZnJhY3Rpb24gPT09IHRoaXMubGFzdEZyYWN0aW9uKSByZXR1cm47XG4gICAgdGhpcy5sYXN0RnJhY3Rpb24gPSBmcmFjdGlvbjtcblxuICAgIGNvbnN0IGhhbGYgPSB0aGlzLmV4dGVudCAvIDI7XG4gICAgY29uc3Qgb2Zmc2V0ID0gdGhpcy5zaWduICogdGhpcy5nZXRQb3NpdGlvbigpO1xuICAgIGZvciAoY29uc3QgeyBlbGVtZW50LCBjZW50ZXIgfSBvZiB0aGlzLml0ZW1zKSB7XG4gICAgICBjb25zdCBkaXN0YW5jZSA9IGNlbnRlciArIG9mZnNldCAtIGhhbGY7XG4gICAgICBpZiAoTWF0aC5hYnMoZGlzdGFuY2UpID4gaGFsZiArIHRoaXMuc2l6ZSkgY29udGludWU7XG4gICAgICBjb25zdCB7IHRyYW5zZm9ybSwgb3BhY2l0eSB9ID0gdGhpcy5lZmZlY3QoTWF0aC5tYXgoLTEsIE1hdGgubWluKDEsIGRpc3RhbmNlIC8gaGFsZikpLCB0aGlzLmF4aXMpO1xuICAgICAgZWxlbWVudC5zdHlsZS50cmFuc2Zvcm0gPSB0cmFuc2Zvcm07XG4gICAgICBpZiAob3BhY2l0eSAhPT0gdW5kZWZpbmVkKSBlbGVtZW50LnN0eWxlLm9wYWNpdHkgPSBvcGFjaXR5O1xuICAgIH1cbiAgfVxuXG4gIGNsZWFyRWZmZWN0KCkge1xuICAgIHRoaXMubGFzdEZyYWN0aW9uID0gbnVsbDtcbiAgICB0aGlzLnRyYWNrLnF1ZXJ5U2VsZWN0b3JBbGwoJ2xpJykuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgICAgZWxlbWVudC5zdHlsZS5yZW1vdmVQcm9wZXJ0eSgndHJhbnNmb3JtJyk7XG4gICAgICBlbGVtZW50LnN0eWxlLnJlbW92ZVByb3BlcnR5KCdvcGFjaXR5Jyk7XG4gICAgfSk7XG4gICAgdGhpcy5pdGVtcyA9IG51bGw7XG4gIH1cblxuICAvLyAtLS0tLS0tLS0tIFRyYXNjaW5hbWVudG8gZSBjdXJzb3JlIC0tLS0tLS0tLS1cblxuICBhc3luYyBzZXR1cFBvaW50ZXJJbnRlcmFjdGlvbnMoKSB7XG4gICAgY29uc3QgeyBzaWduYWwgfSA9IHRoaXMucnVuQWJvcnQ7XG4gICAgY29uc3QgeyBTcHJpbmdWYWx1ZSB9ID0gYXdhaXQgaW1wb3J0KCdAL3NjcmlwdHMvc3ByaW5nLXZhbHVlLmpzJyk7XG4gICAgaWYgKHNpZ25hbC5hYm9ydGVkKSByZXR1cm47XG4gICAgaWYgKHRoaXMuZHJpdmUgPT09ICdkcmFnJykgdGhpcy5zZXR1cERyYWcoU3ByaW5nVmFsdWUsIHNpZ25hbCk7XG4gICAgaWYgKHRoaXMuY3Vyc29yKSB0aGlzLnNldHVwQ3Vyc29yKFNwcmluZ1ZhbHVlLCBzaWduYWwpO1xuICB9XG5cbiAgc2V0dXBEcmFnKFNwcmluZ1ZhbHVlLCBzaWduYWwpIHtcbiAgICBjb25zdCB7IHZpZXdwb3J0IH0gPSB0aGlzO1xuICAgIHRoaXMuZHJhZ1ZhbHVlID0gbmV3IFNwcmluZ1ZhbHVlKDAsICgpID0+IHRoaXMuc2V0UG9zaXRpb24odGhpcy5kcmFnVmFsdWUuZ2V0KCkpKTtcbiAgICBsZXQgcHJlc3MgPSBudWxsO1xuICAgIGxldCBtb3ZlZCA9IGZhbHNlO1xuXG4gICAgY29uc3QgZmluaXNoID0gKCkgPT4ge1xuICAgICAgaWYgKHByZXNzKSByZXR1cm47XG4gICAgICB0aGlzLmRyYWdnaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1kcmFnZ2luZycpO1xuICAgICAgLy8gUmlwYXJ0ZSBkYSBmZXJtbywgc2VuemEgc2NhdHRpXG4gICAgICB0aGlzLnJhdGUgPSAwO1xuICAgICAgdGhpcy5yYW1wVGFyZ2V0ID0gbnVsbDtcbiAgICAgIGlmICh0aGlzLmNvbnRyb2xzKSB0aGlzLmNvbnRyb2xzLnNwZWVkID0gMDtcbiAgICAgIHRoaXMudXBkYXRlKCk7XG4gICAgfTtcblxuICAgIHZpZXdwb3J0LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGV2ZW50KSA9PiB7XG4gICAgICBpZiAoZXZlbnQuYnV0dG9uICE9PSAwKSByZXR1cm47XG4gICAgICB0aGlzLmRyYWdWYWx1ZS5zdG9wKCk7XG4gICAgICBwcmVzcyA9IHsgaWQ6IGV2ZW50LnBvaW50ZXJJZCwgeDogZXZlbnQuY2xpZW50WCwgeTogZXZlbnQuY2xpZW50WSwgcG9zaXRpb246IHRoaXMuZ2V0UG9zaXRpb24oKSB9O1xuICAgICAgbW92ZWQgPSBmYWxzZTtcbiAgICB9LCB7IHNpZ25hbCB9KTtcblxuICAgIHZpZXdwb3J0LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGV2ZW50KSA9PiB7XG4gICAgICBpZiAoIXByZXNzIHx8IGV2ZW50LnBvaW50ZXJJZCAhPT0gcHJlc3MuaWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGRlbHRhID0gdGhpcy5heGlzID09PSAneCcgPyBldmVudC5jbGllbnRYIC0gcHJlc3MueCA6IGV2ZW50LmNsaWVudFkgLSBwcmVzcy55O1xuICAgICAgaWYgKCFtb3ZlZCkge1xuICAgICAgICBpZiAoTWF0aC5hYnMoZGVsdGEpIDwgRFJBR19USFJFU0hPTEQpIHJldHVybjtcbiAgICAgICAgbW92ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmRyYWdnaW5nID0gdHJ1ZTtcbiAgICAgICAgdGhpcy50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtZHJhZ2dpbmcnLCB0cnVlKTtcbiAgICAgICAgdmlld3BvcnQuc2V0UG9pbnRlckNhcHR1cmUoZXZlbnQucG9pbnRlcklkKTtcbiAgICAgICAgdGhpcy51cGRhdGUoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZHJhZ1ZhbHVlLnNldChwcmVzcy5wb3NpdGlvbiArIGRlbHRhICogdGhpcy5zaWduKTtcbiAgICB9LCB7IHNpZ25hbCB9KTtcblxuICAgIGNvbnN0IHJlbGVhc2UgPSAoZXZlbnQpID0+IHtcbiAgICAgIGlmICghcHJlc3MgfHwgZXZlbnQucG9pbnRlcklkICE9PSBwcmVzcy5pZCkgcmV0dXJuO1xuICAgICAgcHJlc3MgPSBudWxsO1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nKSByZXR1cm47XG4gICAgICBjb25zdCB2YWx1ZSA9IHRoaXMuZHJhZ1ZhbHVlLmdldCgpO1xuICAgICAgY29uc3QgdGFyZ2V0ID0gbW92ZWQgPyB2YWx1ZSArIHRoaXMuZHJhZ1ZhbHVlLmdldFZlbG9jaXR5KCkgKiBJTkVSVElBLnRpbWUgOiB2YWx1ZTtcbiAgICAgIHRoaXMuZHJhZ1ZhbHVlXG4gICAgICAgIC5hbmltYXRlVG8odGFyZ2V0LCB7IHN0aWZmbmVzczogSU5FUlRJQS5zdGlmZm5lc3MsIGRhbXBpbmc6IElORVJUSUEuZGFtcGluZyB9KVxuICAgICAgICAudGhlbihmaW5pc2gpO1xuICAgIH07XG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgcmVsZWFzZSwgeyBzaWduYWwgfSk7XG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIHJlbGVhc2UsIHsgc2lnbmFsIH0pO1xuXG4gICAgLy8gVW4gdHJhc2NpbmFtZW50byBub24gYXByZSBpbCBsaW5rIHN1IGN1aSBmaW5pc2NlXG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZXZlbnQpID0+IHtcbiAgICAgIGlmICghbW92ZWQpIHJldHVybjtcbiAgICAgIG1vdmVkID0gZmFsc2U7XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgZXZlbnQuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgfSwgeyBzaWduYWwsIGNhcHR1cmU6IHRydWUgfSk7XG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ3N0YXJ0JywgKGV2ZW50KSA9PiBldmVudC5wcmV2ZW50RGVmYXVsdCgpLCB7IHNpZ25hbCB9KTtcbiAgICAvLyBDaHJvbWUgQW5kcm9pZDogc2VuemEsIGlsIHByaW1vIHRvY2NvIHN1IHVuIGxpbmsgZG9wbyB1bm8gc3dpcGUgdmVsb2NlIG5vbiBkaXZlbnRhIHVuIGNsaWNcbiAgICBwcmV2ZW50VG91Y2hGbGluZyh2aWV3cG9ydCwgKCkgPT4gcHJlc3MgIT09IG51bGwgJiYgbW92ZWQsIHNpZ25hbCk7XG4gIH1cblxuICBzZXR1cEN1cnNvcihTcHJpbmdWYWx1ZSwgc2lnbmFsKSB7XG4gICAgaWYgKCF3aW5kb3cubWF0Y2hNZWRpYShGSU5FX1BPSU5URVJfUVVFUlkpLm1hdGNoZXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN1cnNvciwgdmlld3BvcnQgfSA9IHRoaXM7XG4gICAgY29uc3QgcmVuZGVyID0gKCkgPT4ge1xuICAgICAgY3Vyc29yLnN0eWxlLnRyYW5zZm9ybSA9IGB0cmFuc2xhdGUzZCgke3guZ2V0KCl9cHgsICR7eS5nZXQoKX1weCwgMClgO1xuICAgIH07XG4gICAgY29uc3QgeCA9IG5ldyBTcHJpbmdWYWx1ZSgwLCByZW5kZXIpO1xuICAgIGNvbnN0IHkgPSBuZXcgU3ByaW5nVmFsdWUoMCwgcmVuZGVyKTtcbiAgICBzaWduYWwuYWRkRXZlbnRMaXN0ZW5lcignYWJvcnQnLCAoKSA9PiB7XG4gICAgICB4LnN0b3AoKTtcbiAgICAgIHkuc3RvcCgpO1xuICAgICAgY3Vyc29yLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS12aXNpYmxlJyk7XG4gICAgfSk7XG5cbiAgICB2aWV3cG9ydC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZW50ZXInLCAoZXZlbnQpID0+IHtcbiAgICAgIGlmIChldmVudC5wb2ludGVyVHlwZSAhPT0gJ21vdXNlJykgcmV0dXJuO1xuICAgICAgeC5qdW1wKGV2ZW50LmNsaWVudFgpO1xuICAgICAgeS5qdW1wKGV2ZW50LmNsaWVudFkpO1xuICAgICAgY3Vyc29yLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS12aXNpYmxlJywgdHJ1ZSk7XG4gICAgICB0aGlzLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1jdXJzb3ItYWN0aXZlJywgdHJ1ZSk7XG4gICAgfSwgeyBzaWduYWwgfSk7XG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZXZlbnQpID0+IHtcbiAgICAgIGlmIChldmVudC5wb2ludGVyVHlwZSAhPT0gJ21vdXNlJykgcmV0dXJuO1xuICAgICAgeC5hbmltYXRlVG8oZXZlbnQuY2xpZW50WCwgQ1VSU09SX1NQUklORyk7XG4gICAgICB5LmFuaW1hdGVUbyhldmVudC5jbGllbnRZLCBDVVJTT1JfU1BSSU5HKTtcbiAgICAgIGN1cnNvci50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtbGluaycsIEJvb2xlYW4oZXZlbnQudGFyZ2V0LmNsb3Nlc3Q/LignYScpKSk7XG4gICAgfSwgeyBzaWduYWwgfSk7XG4gICAgdmlld3BvcnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xuICAgICAgY3Vyc29yLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS12aXNpYmxlJyk7XG4gICAgICBjdXJzb3IucmVtb3ZlQXR0cmlidXRlKCdkYXRhLXByZXNzZWQnKTtcbiAgICAgIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWN1cnNvci1hY3RpdmUnKTtcbiAgICB9LCB7IHNpZ25hbCB9KTtcbiAgICB2aWV3cG9ydC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsICgpID0+IGN1cnNvci50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtcHJlc3NlZCcsIHRydWUpLCB7IHNpZ25hbCB9KTtcbiAgICB2aWV3cG9ydC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoKSA9PiBjdXJzb3IucmVtb3ZlQXR0cmlidXRlKCdkYXRhLXByZXNzZWQnKSwgeyBzaWduYWwgfSk7XG4gIH1cbn1cblxuaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ3RpY2tlci1zZWN0aW9uJykpIHtcbiAgY3VzdG9tRWxlbWVudHMuZGVmaW5lKCd0aWNrZXItc2VjdGlvbicsIFRpY2tlclNlY3Rpb24pO1xufVxuIl0sImZpbGUiOiJ0aWNrZXIuRjZja0c2dGYuanMifQ==