const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./gallery-list.BtJq4QMG.js","./gallery-arrangements.BF2y8_L8.js","./gallery-grid.BYgEGLms.js","./gallery-coverflow.Hf5lR-EY.js","./gallery-stack.8QLFBLL3.js","./gallery-barrel.CvFCPcWY.js","./gallery-ring.BD7C1o_U.js","./gallery-helix.Cfrle3Bf.js","./gallery-sphere.CE-XAp_x.js"])))=>i.map(i=>d[i]);
import { i as frame } from "./es.iJPt2S-F.js";
import { l as normalizeIndex } from "./gallery-arrangements.BF2y8_L8.js";
import { t as SpringValue } from "./spring-value.Tdq2mwzt.js";
import { t as preventTouchFling } from "./touch-fling.CBAwNcps.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/entrypoints/gallery.js
/**
* Galleria animata <animated-gallery> (sections/gallery.liquid): disposizioni 3D con trascinamento,
* molle di Motion, tastiera, trackpad e apertura dell'elemento. Una disposizione per entrypoint
* (gallery-<nome>.js), importata in modo dinamico; sotto i 750px può valerne un'altra.
* Senza JS è un carosello con scroll-snap; con movimento ridotto gli spostamenti sono immediati.
*/
var ARRANGEMENTS = {
	list: () => __vitePreload(() => import("./gallery-list.BtJq4QMG.js"), __vite__mapDeps([0,1]), import.meta.url),
	grid: () => __vitePreload(() => import("./gallery-grid.BYgEGLms.js"), __vite__mapDeps([2,1]), import.meta.url),
	coverflow: () => __vitePreload(() => import("./gallery-coverflow.Hf5lR-EY.js"), __vite__mapDeps([3,1]), import.meta.url),
	stack: () => __vitePreload(() => import("./gallery-stack.8QLFBLL3.js"), __vite__mapDeps([4,1]), import.meta.url),
	barrel: () => __vitePreload(() => import("./gallery-barrel.CvFCPcWY.js"), __vite__mapDeps([5,1]), import.meta.url),
	ring: () => __vitePreload(() => import("./gallery-ring.BD7C1o_U.js"), __vite__mapDeps([6,1]), import.meta.url),
	helix: () => __vitePreload(() => import("./gallery-helix.Cfrle3Bf.js"), __vite__mapDeps([7,1]), import.meta.url),
	sphere: () => __vitePreload(() => import("./gallery-sphere.CE-XAp_x.js"), __vite__mapDeps([8,1]), import.meta.url)
};
var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
var WIDE_QUERY = "(min-width: 750px)";
var SPRING = {
	stiffness: 260,
	damping: 34,
	restDelta: .001,
	restSpeed: .01
};
var OPEN_SPRING = {
	stiffness: 320,
	damping: 36,
	restDelta: .001
};
var DRAG_THRESHOLD = 6;
var WHEEL_SETTLE = 140;
var DIM_WHEN_OPEN = .85;
var BASE_POSE = {
	x: 0,
	y: 0,
	z: 0,
	rx: 0,
	ry: 0,
	rz: 0,
	scale: 1,
	opacity: 1
};
var FOCUSABLE = "a[href], button, input, select, textarea";
var mix = (from, to, progress) => from + (to - from) * progress;
function mixPose(from, to, progress) {
	const pose = {};
	for (const key in BASE_POSE) pose[key] = mix(from[key], to[key], progress);
	return pose;
}
function applyPose(element, pose) {
	element.style.transform = `translate3d(${pose.x}px, ${pose.y}px, ${pose.z}px) rotateY(${pose.ry}deg) rotateX(${pose.rx}deg) rotateZ(${pose.rz}deg) scale(${pose.scale})`;
	element.style.opacity = pose.opacity;
	element.style.visibility = pose.opacity < .01 ? "hidden" : "";
}
/** Copia decorativa (griglia ripetuta, ciclo): cliccabile ma non raggiungibile da tastiera. */
function makeClone(item) {
	const clone = item.cloneNode(true);
	for (const attribute of Array.from(clone.attributes)) if (attribute.name.startsWith("data-shopify")) clone.removeAttribute(attribute.name);
	clone.removeAttribute("data-active");
	clone.setAttribute("aria-hidden", "true");
	clone.querySelectorAll("s-view-event").forEach((event) => event.replaceWith(...event.childNodes));
	clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
	clone.querySelectorAll(FOCUSABLE).forEach((control) => control.tabIndex = -1);
	clone.querySelectorAll("input").forEach((input) => {
		input.disabled = true;
		input.removeAttribute("name");
	});
	clone.querySelectorAll("video").forEach((video) => {
		video.removeAttribute("autoplay");
		video.controls = false;
	});
	return clone;
}
var AnimatedGallery = class extends HTMLElement {
	connectedCallback() {
		this.stage = this.querySelector("[data-gallery-stage]");
		this.plane = this.querySelector("[data-gallery-plane]");
		this.items = Array.from(this.querySelectorAll("[data-gallery-item]"));
		const configScript = this.querySelector("[data-gallery-config]");
		if (!this.stage || !this.plane || !configScript || this.items.length === 0) return;
		this.config = JSON.parse(configScript.textContent);
		this.abort = new AbortController();
		const { arrangement, arrangementMobile } = this.config;
		if (arrangementMobile && arrangementMobile !== arrangement) {
			this.wideQuery = window.matchMedia(WIDE_QUERY);
			this.wideQuery.addEventListener("change", () => this.loadArrangement(), { signal: this.abort.signal });
		}
		this.loadArrangement();
	}
	/** Importa la disposizione della larghezza attuale; alla prima avvia la galleria, poi la sostituisce. */
	loadArrangement() {
		const signal = this.abort.signal;
		const wanted = this.wideQuery && !this.wideQuery.matches ? this.config.arrangementMobile : this.config.arrangement;
		const name = wanted in ARRANGEMENTS ? wanted : "list";
		if (name === this.arrangementName) return;
		this.arrangementName = name;
		ARRANGEMENTS[name]().then(({ default: arrangement }) => {
			if (signal.aborted || name !== this.arrangementName) return;
			const options = this.config.options[name] ?? {};
			if (this.arrangement) this.switchArrangement(arrangement, options);
			else this.init(arrangement, options, signal);
		});
	}
	/** Finestra che attraversa i 750px: riparte dall'elemento in primo piano con la nuova disposizione. */
	switchArrangement(arrangement, options) {
		this.u.stop();
		this.v.stop();
		this.pointer = null;
		this.removeAttribute("data-dragging");
		if (this.openElement !== null) {
			this.elements[this.openElement]?.removeAttribute("data-opened");
			this.elements.forEach((element) => element.inert = false);
			this.removeAttribute("data-open");
			if (this.closeButton) this.closeButton.hidden = true;
			this.isOpen = false;
			this.openElement = null;
			this.openProgress.jump(0);
			this.updateVideos();
		}
		this.clones.forEach((clone) => clone.remove());
		this.clones = [];
		this.elements = this.items;
		this.arrangement = arrangement;
		this.options = options;
		this.initialized = false;
		this.measure();
	}
	init(arrangement, options, signal) {
		this.arrangement = arrangement;
		this.options = options;
		this.elements = this.items;
		this.clones = [];
		this.videos = this.items.map((item) => item.querySelector("video"));
		this.videos.forEach((video) => video && (video.controls = false));
		this.initialized = false;
		this.focusIndex = 0;
		this.openElement = null;
		this.isOpen = false;
		this.inView = false;
		this.videoToggle = this.querySelector("[data-gallery-video-toggle]");
		this.setVideosPaused(reducedMotion.matches);
		this.closeButton = this.querySelector("[data-gallery-close]");
		this.counter = this.querySelector("[data-gallery-counter]");
		this.status = this.querySelector("[data-gallery-status]");
		this.caption = this.querySelector("[data-gallery-caption]");
		this.link = this.querySelector("[data-gallery-link]");
		this.u = new SpringValue(0, this.requestRender);
		this.v = new SpringValue(0, this.requestRender);
		this.openProgress = new SpringValue(0, this.requestRender);
		this.stage.addEventListener("pointerdown", this.onPointerDown, { signal });
		this.stage.addEventListener("pointermove", this.onPointerMove, { signal });
		this.stage.addEventListener("pointerup", this.onPointerUp, { signal });
		this.stage.addEventListener("pointercancel", this.onPointerUp, { signal });
		this.stage.addEventListener("dragstart", (event) => event.preventDefault(), { signal });
		preventTouchFling(this.stage, () => Boolean(this.pointer?.moved), signal);
		this.stage.addEventListener("wheel", this.onWheel, {
			passive: false,
			signal
		});
		this.addEventListener("click", this.onClickCapture, {
			capture: true,
			signal
		});
		this.addEventListener("click", this.onClick, { signal });
		this.addEventListener("keydown", this.onKeyDown, { signal });
		this.addEventListener("pointerover", this.onIntent, { signal });
		this.addEventListener("focusin", this.onIntent, { signal });
		document.addEventListener("shopify:block:select", this.onBlockSelect, { signal });
		this.size = {
			width: 0,
			height: 0,
			stageWidth: 0,
			stageHeight: 0
		};
		this.resizeObserver = new ResizeObserver(this.onResize);
		this.resizeObserver.observe(this.stage);
		this.resizeObserver.observe(this.items[0]);
		this.intersectionObserver = new IntersectionObserver(([entry]) => {
			this.inView = entry.isIntersecting;
			this.updateVideos();
		});
		this.intersectionObserver.observe(this);
	}
	disconnectedCallback() {
		this.abort?.abort();
		[
			this.u,
			this.v,
			this.openProgress
		].forEach((value) => value?.stop());
		this.resizeObserver?.disconnect();
		this.intersectionObserver?.disconnect();
		clearTimeout(this.wheelTimer);
		clearTimeout(this.statusTimer);
		this.clones?.forEach((clone) => clone.remove());
	}
	/** Arrivano solo le entry cambiate. Arrotondate come offsetWidth/clientWidth (la scena non ha bordi né padding). */
	onResize = (entries) => {
		for (const entry of entries) if (entry.target === this.stage) {
			const box = entry.contentBoxSize?.[0];
			this.size.stageWidth = box ? Math.round(box.inlineSize) : this.stage.clientWidth;
			this.size.stageHeight = box ? Math.round(box.blockSize) : this.stage.clientHeight;
		} else {
			const box = entry.borderBoxSize?.[0];
			this.size.width = box ? Math.round(box.inlineSize) : entry.target.offsetWidth;
			this.size.height = box ? Math.round(box.blockSize) : entry.target.offsetHeight;
		}
		this.measure();
	};
	measure() {
		const { width, height, stageWidth, stageHeight } = this.size;
		if (!width) return;
		const ctx = {
			count: this.items.length,
			width,
			height,
			gap: this.config.gap,
			room: this.config.room,
			loop: this.config.loop,
			stageWidth,
			stageHeight,
			options: this.options
		};
		ctx.layout = this.arrangement.prepare?.(ctx) ?? {};
		this.ctx = ctx;
		this.perspective = null;
		this.stage.style.touchAction = this.arrangement.touchAction(ctx);
		this.syncClones();
		if (!this.initialized) {
			this.initialized = true;
			let initial = this.arrangement.initial(ctx);
			if (this.focusIndex > 0) {
				const target = this.arrangement.stateFor(this.focusIndex, initial, ctx);
				initial = {
					u: target.u,
					v: target.v ?? initial.v
				};
			}
			this.u.jump(initial.u);
			this.v.jump(initial.v);
			this.setFocus(this.arrangement.focusOf(initial, ctx), false);
			this.render();
			this.toggleAttribute("data-ready", true);
			if (this.pendingBlockIndex != null) this.goTo(this.pendingBlockIndex);
			this.pendingBlockIndex = null;
			return;
		}
		this.requestRender();
	}
	syncClones() {
		const cells = this.ctx.layout.cells;
		const needed = cells ? cells.length - this.items.length : 0;
		if (needed === this.clones.length) return;
		this.clones.forEach((clone) => clone.remove());
		this.clones = [];
		for (let element = this.items.length; element < this.items.length + needed; element++) {
			const clone = makeClone(this.items[cells[element].item]);
			this.plane.append(clone);
			this.clones.push(clone);
		}
		this.elements = [...this.items, ...this.clones];
	}
	requestRender = () => {
		if (this.renderScheduled) return;
		this.renderScheduled = true;
		frame.render(this.render);
	};
	render = () => {
		this.renderScheduled = false;
		const { arrangement, ctx } = this;
		if (!ctx) return;
		const state = this.state();
		const progress = this.openProgress.get();
		ctx.open = this.openElement !== null && progress > 0 ? {
			element: this.openElement,
			progress,
			scale: this.openScale
		} : null;
		if (ctx.open && this.perspective === null) this.perspective = this.readPerspective();
		const plane = {
			rx: 0,
			ry: 0,
			rz: 0,
			pivot: 0,
			...arrangement.plane?.(ctx)
		};
		const keep = 1 - progress;
		this.plane.style.transform = `translateZ(${-plane.pivot}px) rotateX(${plane.rx * keep}deg) rotateY(${plane.ry * keep}deg) rotateZ(${plane.rz * keep}deg) translateZ(${plane.pivot}px)`;
		const poses = this.elements.map((_, element) => ({
			...BASE_POSE,
			...arrangement.place(element, state, ctx)
		}));
		if (ctx.open) {
			let top = 0;
			poses.forEach((pose, element) => {
				if (element === ctx.open.element) return;
				top = Math.max(top, pose.z);
				pose.opacity *= 1 - DIM_WHEN_OPEN * progress;
			});
			const z = Math.min(top + 1, this.perspective / 2);
			const scale = this.perspective ? ctx.open.scale * (this.perspective - z) / this.perspective : ctx.open.scale;
			const target = {
				...BASE_POSE,
				z,
				scale
			};
			poses[ctx.open.element] = mixPose(poses[ctx.open.element], target, progress);
		}
		poses.forEach((pose, element) => applyPose(this.elements[element], pose));
	};
	readPerspective() {
		return parseFloat(getComputedStyle(this.stage).perspective) || 0;
	}
	state() {
		return {
			u: this.u.get(),
			v: this.v.get()
		};
	}
	/**
	* Destinazione delle molle: la navigazione parte da qui, non dalla posizione intermedia, che nella pila
	* con ciclo può cadere oltre il punto di giunzione e fare il giro lungo. Più clic rapidi si sommano.
	*/
	targetState() {
		return {
			u: this.u.getTarget(),
			v: this.v.getTarget()
		};
	}
	itemOf(element) {
		return this.arrangement.itemOf(element, this.ctx);
	}
	animateTo(target) {
		const pairs = [[this.u, target.u], [this.v, target.v ?? this.v.get()]];
		for (const [value, to] of pairs) if (reducedMotion.matches) value.jump(to);
		else value.animateTo(to, SPRING);
	}
	goTo(index, element) {
		this.setFocus(index);
		this.animateTo(this.arrangement.stateFor(index, this.targetState(), this.ctx, element));
	}
	step(delta) {
		if (!this.ctx || this.isOpen) return;
		const index = normalizeIndex(this.focusIndex + delta, this.ctx.count, this.arrangement.loops(this.ctx));
		const keyboardFocus = document.activeElement?.closest("[data-gallery-control]");
		this.goTo(index);
		if (keyboardFocus && this.contains(keyboardFocus)) this.controlOf(index)?.focus({ preventScroll: true });
	}
	settle(velocity) {
		const target = this.arrangement.release(this.state(), velocity, this.ctx);
		this.setFocus(this.arrangement.focusOf(target, this.ctx));
		this.animateTo(target);
	}
	controlOf(index) {
		return this.items[index]?.querySelector("[data-gallery-control]");
	}
	setFocus(index, announce = true) {
		this.focusIndex = index;
		this.items.forEach((item, i) => {
			const active = i === index;
			item.toggleAttribute("data-active", active);
			item.querySelectorAll(FOCUSABLE).forEach((element) => {
				if (element.matches("[data-gallery-control]")) element.tabIndex = active ? 0 : -1;
				else if (active) element.removeAttribute("tabindex");
				else element.tabIndex = -1;
			});
		});
		this.updateStatus(announce);
		this.updateVideos();
	}
	updateStatus(announce) {
		const item = this.items[this.focusIndex];
		const position = this.dataset.positionTemplate.replace("[current]", this.focusIndex + 1).replace("[total]", this.items.length);
		const caption = item.dataset.caption ?? "";
		if (this.counter) this.counter.textContent = position;
		if (this.caption) {
			this.caption.textContent = caption;
			this.caption.hidden = !caption;
		}
		if (this.link) {
			const href = item.dataset.link;
			this.link.hidden = !href;
			if (href) {
				this.link.href = href;
				this.link.textContent = item.dataset.linkLabel || this.link.dataset.defaultLabel;
			}
		}
		if (announce && this.status) {
			const label = item.dataset.label || caption;
			clearTimeout(this.statusTimer);
			this.statusTimer = setTimeout(() => {
				this.status.textContent = label ? `${position}: ${label}` : position;
			}, 300);
		}
	}
	setVideosPaused(paused) {
		this.videosPaused = paused;
		this.toggleAttribute("data-videos-paused", paused);
		if (this.videoToggle) this.videoToggle.setAttribute("aria-label", paused ? this.videoToggle.dataset.labelPlay : this.videoToggle.dataset.labelPause);
	}
	updateVideos() {
		if (this.videoToggle) this.videoToggle.hidden = !this.videos?.[this.focusIndex];
		this.videos?.forEach((video, index) => {
			if (!video) return;
			const opened = this.isOpen && this.itemOf(this.openElement) === index;
			video.controls = opened;
			if (this.inView && index === this.focusIndex && !this.videosPaused) video.play().catch(() => {});
			else if (!opened) video.pause();
		});
	}
	open(element) {
		if (!this.config.open || this.isOpen) return;
		const { width, height, stageWidth, stageHeight, room } = this.ctx;
		this.perspective ??= this.readPerspective();
		if (this.openElement !== null && this.openElement !== element) this.openProgress.jump(0);
		this.openScale = Math.max(1, Math.min((stageWidth - 2 * room) / width, (stageHeight - 2 * room) / height));
		this.openElement = element;
		this.isOpen = true;
		const opened = this.elements[element];
		opened.toggleAttribute("data-opened", true);
		opened.querySelectorAll("img").forEach((img) => img.sizes = `${Math.ceil(width * this.openScale)}px`);
		this.elements.forEach((other, e) => other.inert = e !== element);
		this.toggleAttribute("data-open", true);
		if (this.closeButton) {
			this.closeButton.hidden = false;
			this.closeButton.focus({ preventScroll: true });
		}
		this.updateVideos();
		this.animateOpen(1);
	}
	close() {
		if (!this.isOpen) return;
		this.isOpen = false;
		this.elements[this.openElement]?.removeAttribute("data-opened");
		this.elements.forEach((element) => element.inert = false);
		this.removeAttribute("data-open");
		if (this.closeButton) this.closeButton.hidden = true;
		this.controlOf(this.focusIndex)?.focus({ preventScroll: true });
		this.updateVideos();
		this.animateOpen(0).then(() => {
			if (this.isOpen) return;
			this.openElement = null;
			this.requestRender();
		});
	}
	animateOpen(to) {
		if (reducedMotion.matches) {
			this.openProgress.jump(to);
			return Promise.resolve();
		}
		return this.openProgress.animateTo(to, OPEN_SPRING);
	}
	onPointerDown = (event) => {
		if (this.isOpen || !this.ctx || event.button !== 0 || this.items.length < 2) return;
		this.pointer = {
			id: event.pointerId,
			x: event.clientX,
			y: event.clientY,
			moved: false
		};
	};
	onPointerMove = (event) => {
		const pointer = this.pointer;
		if (!pointer || event.pointerId !== pointer.id) return;
		if (!pointer.moved) {
			if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < DRAG_THRESHOLD) return;
			pointer.moved = true;
			pointer.x = event.clientX;
			pointer.y = event.clientY;
			pointer.start = this.state();
			this.u.stop();
			this.v.stop();
			this.stage.setPointerCapture(pointer.id);
			this.toggleAttribute("data-dragging", true);
		}
		const next = this.arrangement.drag(pointer.start, event.clientX - pointer.x, event.clientY - pointer.y, this.ctx);
		this.u.set(next.u);
		if (next.v !== void 0) this.v.set(next.v);
	};
	onPointerUp = (event) => {
		const pointer = this.pointer;
		if (!pointer || event.pointerId !== pointer.id) return;
		this.pointer = null;
		if (!pointer.moved) return;
		this.removeAttribute("data-dragging");
		this.suppressClick = true;
		setTimeout(() => this.suppressClick = false, 0);
		const velocity = reducedMotion.matches ? {
			u: 0,
			v: 0
		} : {
			u: this.u.getVelocity(),
			v: this.v.getVelocity()
		};
		this.settle(velocity);
	};
	/** Solo lo scorrimento orizzontale (trackpad, shift + rotella): quello verticale resta alla pagina. */
	onWheel = (event) => {
		if (this.isOpen || !this.ctx || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
		const delta = event.deltaMode === 1 ? event.deltaX * 16 : event.deltaX;
		const current = this.state();
		const next = this.arrangement.drag(current, -delta, 0, this.ctx);
		if (next.u === current.u && (next.v ?? current.v) === current.v) return;
		event.preventDefault();
		this.u.stop();
		this.v.stop();
		this.u.set(next.u);
		if (next.v !== void 0) this.v.set(next.v);
		clearTimeout(this.wheelTimer);
		this.wheelTimer = setTimeout(() => this.settle({
			u: 0,
			v: 0
		}), WHEEL_SETTLE);
	};
	onClickCapture = (event) => {
		if (!this.suppressClick) return;
		event.preventDefault();
		event.stopPropagation();
	};
	onClick = (event) => {
		const target = event.target;
		if (target.closest("[data-gallery-video-toggle]")) {
			this.setVideosPaused(!this.videosPaused);
			return this.updateVideos();
		}
		if (target.closest("[data-gallery-prev]")) return this.step(-1);
		if (target.closest("[data-gallery-next]")) return this.step(1);
		if (target.closest("[data-gallery-close]")) return this.close();
		if (!this.ctx) return;
		const item = target.closest("[data-gallery-item]");
		const element = item ? this.elements.indexOf(item) : -1;
		if (this.isOpen) {
			if (this.stage.contains(target) && element !== this.openElement) this.close();
			return;
		}
		if (element < 0) return;
		const index = this.itemOf(element);
		if (index !== this.focusIndex) {
			event.preventDefault();
			this.goTo(index, element);
			return;
		}
		const quickViewTrigger = target.closest("[data-quick-view-url]");
		if (quickViewTrigger) {
			this.quickView?.show({
				url: quickViewTrigger.dataset.quickViewUrl,
				origin: item.querySelector("[data-card-media]"),
				label: quickViewTrigger.getAttribute("aria-label")
			});
			return;
		}
		if (this.config.open && target.closest("button[data-gallery-control]")) {
			const nearest = this.arrangement.nearestElement(index, this.state(), this.ctx);
			this.open(item === this.items[index] ? nearest : element);
		}
	};
	onKeyDown = (event) => {
		if (event.key === "Escape" && this.isOpen) {
			event.preventDefault();
			this.close();
			return;
		}
		if (this.isOpen || !this.ctx || event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.target.closest("input, select, textarea")) return;
		if (!this.arrangement.loops(this.ctx) && (event.key === "Home" || event.key === "End")) {
			event.preventDefault();
			this.step((event.key === "Home" ? 0 : this.ctx.count - 1) - this.focusIndex);
			return;
		}
		const delta = this.arrangement.keys(this.ctx)[event.key];
		if (!delta) return;
		event.preventDefault();
		this.step(delta);
	};
	/** quick-view.js si carica a parte: può non essere ancora definito. */
	get quickView() {
		const element = this.dataset.quickView && document.getElementById(this.dataset.quickView);
		return element && typeof element.show === "function" ? element : null;
	}
	/** Prefetch dell'anteprima rapida per la card in primo piano. */
	onIntent = (event) => {
		const trigger = event.target.closest?.("[data-quick-view-url]");
		if (!trigger || this.pointer?.moved || !this.ctx) return;
		const element = this.elements.indexOf(trigger.closest("[data-gallery-item]"));
		if (element >= 0 && this.itemOf(element) === this.focusIndex) this.quickView?.prefetch(trigger.dataset.quickViewUrl);
	};
	onBlockSelect = (event) => {
		const index = this.items.findIndex((item) => item === event.target || item.contains(event.target));
		if (index < 0) return;
		if (!this.ctx) {
			this.pendingBlockIndex = index;
			return;
		}
		this.close();
		this.goTo(index);
	};
};
if (!customElements.get("animated-gallery")) customElements.define("animated-gallery", AnimatedGallery);


//# sourceMappingURL=data:application/json;base64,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TUFBTSxlQUFlO0VBQ3JCLEtBQUssS0FBSyxLQUFLO0NBQ2pCOztDQUdBLElBQUksWUFBWTtFQUNkLE1BQU0sVUFBVSxLQUFLLFFBQVEsYUFBYSxTQUFTLGVBQWUsS0FBSyxRQUFRLFNBQVM7RUFDeEYsT0FBTyxXQUFXLE9BQU8sUUFBUSxTQUFTLGFBQWEsVUFBVTtDQUNuRTs7Q0FHQSxZQUFZLFVBQVU7RUFDcEIsTUFBTSxVQUFVLE1BQU0sT0FBTyxVQUFVLHVCQUF1QjtFQUM5RCxJQUFJLENBQUMsV0FBVyxLQUFLLFNBQVMsU0FBUyxDQUFDLEtBQUssS0FBSztFQUNsRCxNQUFNLFVBQVUsS0FBSyxTQUFTLFFBQVEsUUFBUSxRQUFRLHFCQUFxQixDQUFDO0VBQzVFLElBQUksV0FBVyxLQUFLLEtBQUssT0FBTyxPQUFPLE1BQU0sS0FBSyxZQUFZLEtBQUssV0FBVyxTQUFTLFFBQVEsUUFBUSxZQUFZO0NBQ3JIO0NBRUEsaUJBQWlCLFVBQVU7RUFDekIsTUFBTSxRQUFRLEtBQUssTUFBTSxXQUFXLFNBQVMsU0FBUyxNQUFNLFVBQVUsS0FBSyxTQUFTLE1BQU0sTUFBTSxDQUFDO0VBQ2pHLElBQUksUUFBUSxHQUFHO0VBQ2YsSUFBSSxDQUFDLEtBQUssS0FBSztHQUNiLEtBQUssb0JBQW9CO0dBQ3pCO0VBQ0Y7RUFDQSxLQUFLLE1BQU07RUFDWCxLQUFLLEtBQUssS0FBSztDQUNqQjtBQUNGO0FBRUEsSUFBSSxDQUFDLGVBQWUsSUFBSSxrQkFBa0IsR0FDeEMsZUFBZSxPQUFPLG9CQUFvQixlQUFlIiwibmFtZXMiOltdLCJpZ25vcmVMaXN0IjpbXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogR2FsbGVyaWEgYW5pbWF0YSA8YW5pbWF0ZWQtZ2FsbGVyeT4gKHNlY3Rpb25zL2dhbGxlcnkubGlxdWlkKTogZGlzcG9zaXppb25pIDNEIGNvbiB0cmFzY2luYW1lbnRvLFxuICogbW9sbGUgZGkgTW90aW9uLCB0YXN0aWVyYSwgdHJhY2twYWQgZSBhcGVydHVyYSBkZWxsJ2VsZW1lbnRvLiBVbmEgZGlzcG9zaXppb25lIHBlciBlbnRyeXBvaW50XG4gKiAoZ2FsbGVyeS08bm9tZT4uanMpLCBpbXBvcnRhdGEgaW4gbW9kbyBkaW5hbWljbzsgc290dG8gaSA3NTBweCBwdcOyIHZhbGVybmUgdW4nYWx0cmEuXG4gKiBTZW56YSBKUyDDqCB1biBjYXJvc2VsbG8gY29uIHNjcm9sbC1zbmFwOyBjb24gbW92aW1lbnRvIHJpZG90dG8gZ2xpIHNwb3N0YW1lbnRpIHNvbm8gaW1tZWRpYXRpLlxuICovXG5cbmltcG9ydCB7IGZyYW1lIH0gZnJvbSAnbW90aW9uJztcbmltcG9ydCB7IG5vcm1hbGl6ZUluZGV4IH0gZnJvbSAnQC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzJztcbmltcG9ydCB7IFNwcmluZ1ZhbHVlIH0gZnJvbSAnQC9zY3JpcHRzL3NwcmluZy12YWx1ZS5qcyc7XG5pbXBvcnQgeyBwcmV2ZW50VG91Y2hGbGluZyB9IGZyb20gJ0Avc2NyaXB0cy90b3VjaC1mbGluZy5qcyc7XG5cbi8vIFBlcmNvcnNpIGxldHRlcmFsaTogVml0ZSByaXNvbHZlIGdsaSBpbXBvcnQgZGluYW1pY2kgc29sbyBzZSBpbCBub21lIGRlbCBmaWxlIMOoIHNjcml0dG8gcGVyIGludGVyb1xuY29uc3QgQVJSQU5HRU1FTlRTID0ge1xuICBsaXN0OiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1saXN0LmpzJyksXG4gIGdyaWQ6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LWdyaWQuanMnKSxcbiAgY292ZXJmbG93OiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1jb3ZlcmZsb3cuanMnKSxcbiAgc3RhY2s6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LXN0YWNrLmpzJyksXG4gIGJhcnJlbDogKCkgPT4gaW1wb3J0KCcuL2dhbGxlcnktYmFycmVsLmpzJyksXG4gIHJpbmc6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LXJpbmcuanMnKSxcbiAgaGVsaXg6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LWhlbGl4LmpzJyksXG4gIHNwaGVyZTogKCkgPT4gaW1wb3J0KCcuL2dhbGxlcnktc3BoZXJlLmpzJyksXG59O1xuXG5jb25zdCByZWR1Y2VkTW90aW9uID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiByZWR1Y2UpJyk7XG4vLyBTb3R0byB2YWxlIFwiRGlzcG9zaXppb25lIHN1IG1vYmlsZVwiIChicmVha3BvaW50IG1kLCBjb21lIGwnYWx0ZXp6YSBkZWxsYSBzY2VuYSlcbmNvbnN0IFdJREVfUVVFUlkgPSAnKG1pbi13aWR0aDogNzUwcHgpJztcbmNvbnN0IFNQUklORyA9IHsgc3RpZmZuZXNzOiAyNjAsIGRhbXBpbmc6IDM0LCByZXN0RGVsdGE6IDAuMDAxLCByZXN0U3BlZWQ6IDAuMDEgfTtcbmNvbnN0IE9QRU5fU1BSSU5HID0geyBzdGlmZm5lc3M6IDMyMCwgZGFtcGluZzogMzYsIHJlc3REZWx0YTogMC4wMDEgfTtcbmNvbnN0IERSQUdfVEhSRVNIT0xEID0gNjsgLy8gcHggcHJpbWEgY2hlIHVuIGNsaWMgZGl2ZW50aSB1biB0cmFzY2luYW1lbnRvXG5jb25zdCBXSEVFTF9TRVRUTEUgPSAxNDA7IC8vIG1zIGRvcG8gbCd1bHRpbW8gZXZlbnRvIHdoZWVsIHByaW1hIGRpIGFsbGluZWFyZSBsJ2VsZW1lbnRvIHBpw7kgdmljaW5vXG5jb25zdCBESU1fV0hFTl9PUEVOID0gMC44NTsgLy8gcXVhbnRvIHNpIGF0dGVudWFubyBnbGkgYWx0cmkgZWxlbWVudGkgbWVudHJlIHVubyDDqCBhcGVydG9cbmNvbnN0IEJBU0VfUE9TRSA9IHsgeDogMCwgeTogMCwgejogMCwgcng6IDAsIHJ5OiAwLCByejogMCwgc2NhbGU6IDEsIG9wYWNpdHk6IDEgfTtcbmNvbnN0IEZPQ1VTQUJMRSA9ICdhW2hyZWZdLCBidXR0b24sIGlucHV0LCBzZWxlY3QsIHRleHRhcmVhJztcblxuY29uc3QgbWl4ID0gKGZyb20sIHRvLCBwcm9ncmVzcykgPT4gZnJvbSArICh0byAtIGZyb20pICogcHJvZ3Jlc3M7XG5cbmZ1bmN0aW9uIG1peFBvc2UoZnJvbSwgdG8sIHByb2dyZXNzKSB7XG4gIGNvbnN0IHBvc2UgPSB7fTtcbiAgZm9yIChjb25zdCBrZXkgaW4gQkFTRV9QT1NFKSBwb3NlW2tleV0gPSBtaXgoZnJvbVtrZXldLCB0b1trZXldLCBwcm9ncmVzcyk7XG4gIHJldHVybiBwb3NlO1xufVxuXG5mdW5jdGlvbiBhcHBseVBvc2UoZWxlbWVudCwgcG9zZSkge1xuICBlbGVtZW50LnN0eWxlLnRyYW5zZm9ybSA9XG4gICAgYHRyYW5zbGF0ZTNkKCR7cG9zZS54fXB4LCAke3Bvc2UueX1weCwgJHtwb3NlLnp9cHgpIGAgK1xuICAgIGByb3RhdGVZKCR7cG9zZS5yeX1kZWcpIHJvdGF0ZVgoJHtwb3NlLnJ4fWRlZykgcm90YXRlWigke3Bvc2Uucnp9ZGVnKSBzY2FsZSgke3Bvc2Uuc2NhbGV9KWA7XG4gIGVsZW1lbnQuc3R5bGUub3BhY2l0eSA9IHBvc2Uub3BhY2l0eTtcbiAgZWxlbWVudC5zdHlsZS52aXNpYmlsaXR5ID0gcG9zZS5vcGFjaXR5IDwgMC4wMSA/ICdoaWRkZW4nIDogJyc7XG59XG5cbi8qKiBDb3BpYSBkZWNvcmF0aXZhIChncmlnbGlhIHJpcGV0dXRhLCBjaWNsbyk6IGNsaWNjYWJpbGUgbWEgbm9uIHJhZ2dpdW5naWJpbGUgZGEgdGFzdGllcmEuICovXG5mdW5jdGlvbiBtYWtlQ2xvbmUoaXRlbSkge1xuICBjb25zdCBjbG9uZSA9IGl0ZW0uY2xvbmVOb2RlKHRydWUpO1xuICBmb3IgKGNvbnN0IGF0dHJpYnV0ZSBvZiBBcnJheS5mcm9tKGNsb25lLmF0dHJpYnV0ZXMpKSB7XG4gICAgaWYgKGF0dHJpYnV0ZS5uYW1lLnN0YXJ0c1dpdGgoJ2RhdGEtc2hvcGlmeScpKSBjbG9uZS5yZW1vdmVBdHRyaWJ1dGUoYXR0cmlidXRlLm5hbWUpO1xuICB9XG4gIGNsb25lLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1hY3RpdmUnKTtcbiAgY2xvbmUuc2V0QXR0cmlidXRlKCdhcmlhLWhpZGRlbicsICd0cnVlJyk7XG4gIC8vIExvIHN0YW5kYXJkIGV2ZW50IHNob3BpZnk6cHJvZHVjdDp2aWV3IHZhbGUgcGVyIGxhIGNhcmQgb3JpZ2luYWxlLCBub24gcGVyIGxlIGNvcGllXG4gIGNsb25lLnF1ZXJ5U2VsZWN0b3JBbGwoJ3Mtdmlldy1ldmVudCcpLmZvckVhY2goKGV2ZW50KSA9PiBldmVudC5yZXBsYWNlV2l0aCguLi5ldmVudC5jaGlsZE5vZGVzKSk7XG4gIGNsb25lLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tpZF0nKS5mb3JFYWNoKChub2RlKSA9PiBub2RlLnJlbW92ZUF0dHJpYnV0ZSgnaWQnKSk7XG4gIGNsb25lLnF1ZXJ5U2VsZWN0b3JBbGwoRk9DVVNBQkxFKS5mb3JFYWNoKChjb250cm9sKSA9PiAoY29udHJvbC50YWJJbmRleCA9IC0xKSk7XG4gIC8vIENvbG9yaSBkZWxsZSBjYXJkIHByb2RvdHRvOiBsZSBjb3BpZSBub24gZGV2b25vIGNvbmRpdmlkZXJlIGlsIGdydXBwbyBkaSByYWRpbyBkZWxsJ29yaWdpbmFsZVxuICBjbG9uZS5xdWVyeVNlbGVjdG9yQWxsKCdpbnB1dCcpLmZvckVhY2goKGlucHV0KSA9PiB7XG4gICAgaW5wdXQuZGlzYWJsZWQgPSB0cnVlO1xuICAgIGlucHV0LnJlbW92ZUF0dHJpYnV0ZSgnbmFtZScpO1xuICB9KTtcbiAgY2xvbmUucXVlcnlTZWxlY3RvckFsbCgndmlkZW8nKS5mb3JFYWNoKCh2aWRlbykgPT4ge1xuICAgIHZpZGVvLnJlbW92ZUF0dHJpYnV0ZSgnYXV0b3BsYXknKTtcbiAgICB2aWRlby5jb250cm9scyA9IGZhbHNlO1xuICB9KTtcbiAgcmV0dXJuIGNsb25lO1xufVxuXG5jbGFzcyBBbmltYXRlZEdhbGxlcnkgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuc3RhZ2UgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktc3RhZ2VdJyk7XG4gICAgdGhpcy5wbGFuZSA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS1wbGFuZV0nKTtcbiAgICB0aGlzLml0ZW1zID0gQXJyYXkuZnJvbSh0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWdhbGxlcnktaXRlbV0nKSk7XG4gICAgY29uc3QgY29uZmlnU2NyaXB0ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWNvbmZpZ10nKTtcbiAgICBpZiAoIXRoaXMuc3RhZ2UgfHwgIXRoaXMucGxhbmUgfHwgIWNvbmZpZ1NjcmlwdCB8fCB0aGlzLml0ZW1zLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgdGhpcy5jb25maWcgPSBKU09OLnBhcnNlKGNvbmZpZ1NjcmlwdC50ZXh0Q29udGVudCk7XG4gICAgdGhpcy5hYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcblxuICAgIGNvbnN0IHsgYXJyYW5nZW1lbnQsIGFycmFuZ2VtZW50TW9iaWxlIH0gPSB0aGlzLmNvbmZpZztcbiAgICBpZiAoYXJyYW5nZW1lbnRNb2JpbGUgJiYgYXJyYW5nZW1lbnRNb2JpbGUgIT09IGFycmFuZ2VtZW50KSB7XG4gICAgICB0aGlzLndpZGVRdWVyeSA9IHdpbmRvdy5tYXRjaE1lZGlhKFdJREVfUVVFUlkpO1xuICAgICAgdGhpcy53aWRlUXVlcnkuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gdGhpcy5sb2FkQXJyYW5nZW1lbnQoKSwgeyBzaWduYWw6IHRoaXMuYWJvcnQuc2lnbmFsIH0pO1xuICAgIH1cbiAgICB0aGlzLmxvYWRBcnJhbmdlbWVudCgpO1xuICB9XG5cbiAgLyoqIEltcG9ydGEgbGEgZGlzcG9zaXppb25lIGRlbGxhIGxhcmdoZXp6YSBhdHR1YWxlOyBhbGxhIHByaW1hIGF2dmlhIGxhIGdhbGxlcmlhLCBwb2kgbGEgc29zdGl0dWlzY2UuICovXG4gIGxvYWRBcnJhbmdlbWVudCgpIHtcbiAgICBjb25zdCBzaWduYWwgPSB0aGlzLmFib3J0LnNpZ25hbDtcbiAgICBjb25zdCB3YW50ZWQgPSB0aGlzLndpZGVRdWVyeSAmJiAhdGhpcy53aWRlUXVlcnkubWF0Y2hlcyA/IHRoaXMuY29uZmlnLmFycmFuZ2VtZW50TW9iaWxlIDogdGhpcy5jb25maWcuYXJyYW5nZW1lbnQ7XG4gICAgY29uc3QgbmFtZSA9IHdhbnRlZCBpbiBBUlJBTkdFTUVOVFMgPyB3YW50ZWQgOiAnbGlzdCc7XG4gICAgaWYgKG5hbWUgPT09IHRoaXMuYXJyYW5nZW1lbnROYW1lKSByZXR1cm47XG4gICAgdGhpcy5hcnJhbmdlbWVudE5hbWUgPSBuYW1lO1xuXG4gICAgQVJSQU5HRU1FTlRTW25hbWVdKCkudGhlbigoeyBkZWZhdWx0OiBhcnJhbmdlbWVudCB9KSA9PiB7XG4gICAgICAvLyBTZWN0aW9uIHJpbW9zc2EgbyByaWNhcmljYXRhIGRhbCB0aGVtZSBlZGl0b3IsIG8gbGFyZ2hlenphIGNhbWJpYXRhIGRpIG51b3ZvLCBuZWwgZnJhdHRlbXBvXG4gICAgICBpZiAoc2lnbmFsLmFib3J0ZWQgfHwgbmFtZSAhPT0gdGhpcy5hcnJhbmdlbWVudE5hbWUpIHJldHVybjtcbiAgICAgIGNvbnN0IG9wdGlvbnMgPSB0aGlzLmNvbmZpZy5vcHRpb25zW25hbWVdID8/IHt9O1xuICAgICAgaWYgKHRoaXMuYXJyYW5nZW1lbnQpIHRoaXMuc3dpdGNoQXJyYW5nZW1lbnQoYXJyYW5nZW1lbnQsIG9wdGlvbnMpO1xuICAgICAgZWxzZSB0aGlzLmluaXQoYXJyYW5nZW1lbnQsIG9wdGlvbnMsIHNpZ25hbCk7XG4gICAgfSk7XG4gIH1cblxuICAvKiogRmluZXN0cmEgY2hlIGF0dHJhdmVyc2EgaSA3NTBweDogcmlwYXJ0ZSBkYWxsJ2VsZW1lbnRvIGluIHByaW1vIHBpYW5vIGNvbiBsYSBudW92YSBkaXNwb3NpemlvbmUuICovXG4gIHN3aXRjaEFycmFuZ2VtZW50KGFycmFuZ2VtZW50LCBvcHRpb25zKSB7XG4gICAgdGhpcy51LnN0b3AoKTtcbiAgICB0aGlzLnYuc3RvcCgpO1xuICAgIHRoaXMucG9pbnRlciA9IG51bGw7XG4gICAgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtZHJhZ2dpbmcnKTtcbiAgICBpZiAodGhpcy5vcGVuRWxlbWVudCAhPT0gbnVsbCkge1xuICAgICAgdGhpcy5lbGVtZW50c1t0aGlzLm9wZW5FbGVtZW50XT8ucmVtb3ZlQXR0cmlidXRlKCdkYXRhLW9wZW5lZCcpO1xuICAgICAgdGhpcy5lbGVtZW50cy5mb3JFYWNoKChlbGVtZW50KSA9PiAoZWxlbWVudC5pbmVydCA9IGZhbHNlKSk7XG4gICAgICB0aGlzLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1vcGVuJyk7XG4gICAgICBpZiAodGhpcy5jbG9zZUJ1dHRvbikgdGhpcy5jbG9zZUJ1dHRvbi5oaWRkZW4gPSB0cnVlO1xuICAgICAgdGhpcy5pc09wZW4gPSBmYWxzZTtcbiAgICAgIHRoaXMub3BlbkVsZW1lbnQgPSBudWxsO1xuICAgICAgdGhpcy5vcGVuUHJvZ3Jlc3MuanVtcCgwKTtcbiAgICAgIHRoaXMudXBkYXRlVmlkZW9zKCk7XG4gICAgfVxuICAgIHRoaXMuY2xvbmVzLmZvckVhY2goKGNsb25lKSA9PiBjbG9uZS5yZW1vdmUoKSk7XG4gICAgdGhpcy5jbG9uZXMgPSBbXTtcbiAgICB0aGlzLmVsZW1lbnRzID0gdGhpcy5pdGVtcztcbiAgICB0aGlzLmFycmFuZ2VtZW50ID0gYXJyYW5nZW1lbnQ7XG4gICAgdGhpcy5vcHRpb25zID0gb3B0aW9ucztcbiAgICB0aGlzLmluaXRpYWxpemVkID0gZmFsc2U7XG4gICAgdGhpcy5tZWFzdXJlKCk7XG4gIH1cblxuICBpbml0KGFycmFuZ2VtZW50LCBvcHRpb25zLCBzaWduYWwpIHtcbiAgICB0aGlzLmFycmFuZ2VtZW50ID0gYXJyYW5nZW1lbnQ7XG4gICAgdGhpcy5vcHRpb25zID0gb3B0aW9ucztcbiAgICB0aGlzLmVsZW1lbnRzID0gdGhpcy5pdGVtcztcbiAgICB0aGlzLmNsb25lcyA9IFtdO1xuICAgIHRoaXMudmlkZW9zID0gdGhpcy5pdGVtcy5tYXAoKGl0ZW0pID0+IGl0ZW0ucXVlcnlTZWxlY3RvcigndmlkZW8nKSk7XG4gICAgdGhpcy52aWRlb3MuZm9yRWFjaCgodmlkZW8pID0+IHZpZGVvICYmICh2aWRlby5jb250cm9scyA9IGZhbHNlKSk7XG4gICAgdGhpcy5pbml0aWFsaXplZCA9IGZhbHNlO1xuICAgIHRoaXMuZm9jdXNJbmRleCA9IDA7XG4gICAgdGhpcy5vcGVuRWxlbWVudCA9IG51bGw7IC8vIGluZGljZSBpbiB0aGlzLmVsZW1lbnRzIGRlbGwnZWxlbWVudG8gYXBlcnRvIChvIGluIGNoaXVzdXJhKVxuICAgIHRoaXMuaXNPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5pblZpZXcgPSBmYWxzZTtcblxuICAgIC8vIFBhdXNhIGRlaSB2aWRlbyAoV0NBRyAyLjIuMiksIHVuaWNhIHBlciBsYSBnYWxsZXJpYVxuICAgIHRoaXMudmlkZW9Ub2dnbGUgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktdmlkZW8tdG9nZ2xlXScpO1xuICAgIHRoaXMuc2V0VmlkZW9zUGF1c2VkKHJlZHVjZWRNb3Rpb24ubWF0Y2hlcyk7XG5cbiAgICB0aGlzLmNsb3NlQnV0dG9uID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWNsb3NlXScpO1xuICAgIHRoaXMuY291bnRlciA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS1jb3VudGVyXScpO1xuICAgIHRoaXMuc3RhdHVzID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LXN0YXR1c10nKTtcbiAgICAvLyBTb2xvIGNvbiBpIHRlc3RpIHNvdHRvIGxhIGdhbGxlcmlhOiBtb3N0cmFubyBxdWVsbGkgZGVsbCdlbGVtZW50byBpbiBwcmltbyBwaWFub1xuICAgIHRoaXMuY2FwdGlvbiA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS1jYXB0aW9uXScpO1xuICAgIHRoaXMubGluayA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS1saW5rXScpO1xuXG4gICAgdGhpcy51ID0gbmV3IFNwcmluZ1ZhbHVlKDAsIHRoaXMucmVxdWVzdFJlbmRlcik7XG4gICAgdGhpcy52ID0gbmV3IFNwcmluZ1ZhbHVlKDAsIHRoaXMucmVxdWVzdFJlbmRlcik7XG4gICAgdGhpcy5vcGVuUHJvZ3Jlc3MgPSBuZXcgU3ByaW5nVmFsdWUoMCwgdGhpcy5yZXF1ZXN0UmVuZGVyKTtcblxuICAgIHRoaXMuc3RhZ2UuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLm9uUG9pbnRlckRvd24sIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuc3RhZ2UuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLm9uUG9pbnRlck1vdmUsIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuc3RhZ2UuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5vblBvaW50ZXJVcCwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5zdGFnZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgdGhpcy5vblBvaW50ZXJVcCwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5zdGFnZS5hZGRFdmVudExpc3RlbmVyKCdkcmFnc3RhcnQnLCAoZXZlbnQpID0+IGV2ZW50LnByZXZlbnREZWZhdWx0KCksIHsgc2lnbmFsIH0pO1xuICAgIC8vIENocm9tZSBBbmRyb2lkOiBzZW56YSwgaWwgcHJpbW8gdG9jY28gc3UgdW5hIGNhcmQgZG9wbyB1bm8gc3dpcGUgdmVsb2NlIG5vbiBkaXZlbnRhIHVuIGNsaWNcbiAgICBwcmV2ZW50VG91Y2hGbGluZyh0aGlzLnN0YWdlLCAoKSA9PiBCb29sZWFuKHRoaXMucG9pbnRlcj8ubW92ZWQpLCBzaWduYWwpO1xuICAgIHRoaXMuc3RhZ2UuYWRkRXZlbnRMaXN0ZW5lcignd2hlZWwnLCB0aGlzLm9uV2hlZWwsIHsgcGFzc2l2ZTogZmFsc2UsIHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrQ2FwdHVyZSwgeyBjYXB0dXJlOiB0cnVlLCBzaWduYWwgfSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25DbGljaywgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5vbktleURvd24sIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm92ZXInLCB0aGlzLm9uSW50ZW50LCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzaW4nLCB0aGlzLm9uSW50ZW50LCB7IHNpZ25hbCB9KTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdzaG9waWZ5OmJsb2NrOnNlbGVjdCcsIHRoaXMub25CbG9ja1NlbGVjdCwgeyBzaWduYWwgfSk7XG5cbiAgICAvLyBNaXN1cmUgc29sbyBkYWxsZSBlbnRyeSBkZWwgUmVzaXplT2JzZXJ2ZXIsIG1haSBsZXR0ZSBhbGwnYXZ2aW8gbsOpIGNvbiBvZmZzZXRXaWR0aDogbmllbnRlIGxheW91dFxuICAgIC8vIGZvcnphdG8uIElsIHByaW1vIGVsZW1lbnRvIGTDoCBsYSBtaXN1cmEgZGkgdHV0dGkuXG4gICAgdGhpcy5zaXplID0geyB3aWR0aDogMCwgaGVpZ2h0OiAwLCBzdGFnZVdpZHRoOiAwLCBzdGFnZUhlaWdodDogMCB9O1xuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIgPSBuZXcgUmVzaXplT2JzZXJ2ZXIodGhpcy5vblJlc2l6ZSk7XG4gICAgdGhpcy5yZXNpemVPYnNlcnZlci5vYnNlcnZlKHRoaXMuc3RhZ2UpO1xuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLml0ZW1zWzBdKTtcbiAgICB0aGlzLmludGVyc2VjdGlvbk9ic2VydmVyID0gbmV3IEludGVyc2VjdGlvbk9ic2VydmVyKChbZW50cnldKSA9PiB7XG4gICAgICB0aGlzLmluVmlldyA9IGVudHJ5LmlzSW50ZXJzZWN0aW5nO1xuICAgICAgdGhpcy51cGRhdGVWaWRlb3MoKTtcbiAgICB9KTtcbiAgICB0aGlzLmludGVyc2VjdGlvbk9ic2VydmVyLm9ic2VydmUodGhpcyk7XG4gIH1cblxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLmFib3J0Py5hYm9ydCgpO1xuICAgIFt0aGlzLnUsIHRoaXMudiwgdGhpcy5vcGVuUHJvZ3Jlc3NdLmZvckVhY2goKHZhbHVlKSA9PiB2YWx1ZT8uc3RvcCgpKTtcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyPy5kaXNjb25uZWN0KCk7XG4gICAgdGhpcy5pbnRlcnNlY3Rpb25PYnNlcnZlcj8uZGlzY29ubmVjdCgpO1xuICAgIGNsZWFyVGltZW91dCh0aGlzLndoZWVsVGltZXIpO1xuICAgIGNsZWFyVGltZW91dCh0aGlzLnN0YXR1c1RpbWVyKTtcbiAgICB0aGlzLmNsb25lcz8uZm9yRWFjaCgoY2xvbmUpID0+IGNsb25lLnJlbW92ZSgpKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBNaXN1cmUgZSByZXNhICovXG5cbiAgLyoqIEFycml2YW5vIHNvbG8gbGUgZW50cnkgY2FtYmlhdGUuIEFycm90b25kYXRlIGNvbWUgb2Zmc2V0V2lkdGgvY2xpZW50V2lkdGggKGxhIHNjZW5hIG5vbiBoYSBib3JkaSBuw6kgcGFkZGluZykuICovXG4gIG9uUmVzaXplID0gKGVudHJpZXMpID0+IHtcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIGVudHJpZXMpIHtcbiAgICAgIGlmIChlbnRyeS50YXJnZXQgPT09IHRoaXMuc3RhZ2UpIHtcbiAgICAgICAgY29uc3QgYm94ID0gZW50cnkuY29udGVudEJveFNpemU/LlswXTtcbiAgICAgICAgdGhpcy5zaXplLnN0YWdlV2lkdGggPSBib3ggPyBNYXRoLnJvdW5kKGJveC5pbmxpbmVTaXplKSA6IHRoaXMuc3RhZ2UuY2xpZW50V2lkdGg7XG4gICAgICAgIHRoaXMuc2l6ZS5zdGFnZUhlaWdodCA9IGJveCA/IE1hdGgucm91bmQoYm94LmJsb2NrU2l6ZSkgOiB0aGlzLnN0YWdlLmNsaWVudEhlaWdodDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGJveCA9IGVudHJ5LmJvcmRlckJveFNpemU/LlswXTtcbiAgICAgICAgdGhpcy5zaXplLndpZHRoID0gYm94ID8gTWF0aC5yb3VuZChib3guaW5saW5lU2l6ZSkgOiBlbnRyeS50YXJnZXQub2Zmc2V0V2lkdGg7XG4gICAgICAgIHRoaXMuc2l6ZS5oZWlnaHQgPSBib3ggPyBNYXRoLnJvdW5kKGJveC5ibG9ja1NpemUpIDogZW50cnkudGFyZ2V0Lm9mZnNldEhlaWdodDtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5tZWFzdXJlKCk7XG4gIH07XG5cbiAgbWVhc3VyZSgpIHtcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQsIHN0YWdlV2lkdGgsIHN0YWdlSGVpZ2h0IH0gPSB0aGlzLnNpemU7XG4gICAgaWYgKCF3aWR0aCkgcmV0dXJuOyAvLyBzZWN0aW9uIG5hc2Nvc3RhOiByaXByb3ZhIGlsIFJlc2l6ZU9ic2VydmVyIHF1YW5kbyBkaXZlbnRhIHZpc2liaWxlXG5cbiAgICBjb25zdCBjdHggPSB7XG4gICAgICBjb3VudDogdGhpcy5pdGVtcy5sZW5ndGgsXG4gICAgICB3aWR0aCxcbiAgICAgIGhlaWdodCxcbiAgICAgIGdhcDogdGhpcy5jb25maWcuZ2FwLFxuICAgICAgcm9vbTogdGhpcy5jb25maWcucm9vbSxcbiAgICAgIGxvb3A6IHRoaXMuY29uZmlnLmxvb3AsXG4gICAgICBzdGFnZVdpZHRoLFxuICAgICAgc3RhZ2VIZWlnaHQsXG4gICAgICBvcHRpb25zOiB0aGlzLm9wdGlvbnMsXG4gICAgfTtcbiAgICBjdHgubGF5b3V0ID0gdGhpcy5hcnJhbmdlbWVudC5wcmVwYXJlPy4oY3R4KSA/PyB7fTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICAvLyBQcm9zcGV0dGl2YSByaWxldHRhIHNvbG8gYWxsYSBwcm9zc2ltYSBhcGVydHVyYTogZ2V0Q29tcHV0ZWRTdHlsZSBmb3J6ZXJlYmJlIGlsIHJpY2FsY29sbyBkZWdsaSBzdGlsaVxuICAgIHRoaXMucGVyc3BlY3RpdmUgPSBudWxsO1xuICAgIHRoaXMuc3RhZ2Uuc3R5bGUudG91Y2hBY3Rpb24gPSB0aGlzLmFycmFuZ2VtZW50LnRvdWNoQWN0aW9uKGN0eCk7XG4gICAgdGhpcy5zeW5jQ2xvbmVzKCk7XG5cbiAgICBpZiAoIXRoaXMuaW5pdGlhbGl6ZWQpIHtcbiAgICAgIHRoaXMuaW5pdGlhbGl6ZWQgPSB0cnVlO1xuICAgICAgbGV0IGluaXRpYWwgPSB0aGlzLmFycmFuZ2VtZW50LmluaXRpYWwoY3R4KTtcbiAgICAgIC8vIENhbWJpbyBkaSBkaXNwb3NpemlvbmU6IHJlc3RhIGluIHByaW1vIHBpYW5vIGxvIHN0ZXNzbyBlbGVtZW50b1xuICAgICAgaWYgKHRoaXMuZm9jdXNJbmRleCA+IDApIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5hcnJhbmdlbWVudC5zdGF0ZUZvcih0aGlzLmZvY3VzSW5kZXgsIGluaXRpYWwsIGN0eCk7XG4gICAgICAgIGluaXRpYWwgPSB7IHU6IHRhcmdldC51LCB2OiB0YXJnZXQudiA/PyBpbml0aWFsLnYgfTtcbiAgICAgIH1cbiAgICAgIHRoaXMudS5qdW1wKGluaXRpYWwudSk7XG4gICAgICB0aGlzLnYuanVtcChpbml0aWFsLnYpO1xuICAgICAgdGhpcy5zZXRGb2N1cyh0aGlzLmFycmFuZ2VtZW50LmZvY3VzT2YoaW5pdGlhbCwgY3R4KSwgZmFsc2UpO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXJlYWR5JywgdHJ1ZSk7XG4gICAgICAvLyBCbG9jY28gc2VsZXppb25hdG8gbmVsIHRoZW1lIGVkaXRvciBwcmltYSBkZWxsYSBwcmltYSBtaXN1cmFcbiAgICAgIGlmICh0aGlzLnBlbmRpbmdCbG9ja0luZGV4ICE9IG51bGwpIHRoaXMuZ29Ubyh0aGlzLnBlbmRpbmdCbG9ja0luZGV4KTtcbiAgICAgIHRoaXMucGVuZGluZ0Jsb2NrSW5kZXggPSBudWxsO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnJlcXVlc3RSZW5kZXIoKTtcbiAgfVxuXG4gIHN5bmNDbG9uZXMoKSB7XG4gICAgY29uc3QgY2VsbHMgPSB0aGlzLmN0eC5sYXlvdXQuY2VsbHM7XG4gICAgY29uc3QgbmVlZGVkID0gY2VsbHMgPyBjZWxscy5sZW5ndGggLSB0aGlzLml0ZW1zLmxlbmd0aCA6IDA7XG4gICAgaWYgKG5lZWRlZCA9PT0gdGhpcy5jbG9uZXMubGVuZ3RoKSByZXR1cm47XG5cbiAgICB0aGlzLmNsb25lcy5mb3JFYWNoKChjbG9uZSkgPT4gY2xvbmUucmVtb3ZlKCkpO1xuICAgIHRoaXMuY2xvbmVzID0gW107XG4gICAgZm9yIChsZXQgZWxlbWVudCA9IHRoaXMuaXRlbXMubGVuZ3RoOyBlbGVtZW50IDwgdGhpcy5pdGVtcy5sZW5ndGggKyBuZWVkZWQ7IGVsZW1lbnQrKykge1xuICAgICAgY29uc3QgY2xvbmUgPSBtYWtlQ2xvbmUodGhpcy5pdGVtc1tjZWxsc1tlbGVtZW50XS5pdGVtXSk7XG4gICAgICB0aGlzLnBsYW5lLmFwcGVuZChjbG9uZSk7XG4gICAgICB0aGlzLmNsb25lcy5wdXNoKGNsb25lKTtcbiAgICB9XG4gICAgdGhpcy5lbGVtZW50cyA9IFsuLi50aGlzLml0ZW1zLCAuLi50aGlzLmNsb25lc107XG4gIH1cblxuICByZXF1ZXN0UmVuZGVyID0gKCkgPT4ge1xuICAgIGlmICh0aGlzLnJlbmRlclNjaGVkdWxlZCkgcmV0dXJuO1xuICAgIHRoaXMucmVuZGVyU2NoZWR1bGVkID0gdHJ1ZTtcbiAgICBmcmFtZS5yZW5kZXIodGhpcy5yZW5kZXIpO1xuICB9O1xuXG4gIHJlbmRlciA9ICgpID0+IHtcbiAgICB0aGlzLnJlbmRlclNjaGVkdWxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHsgYXJyYW5nZW1lbnQsIGN0eCB9ID0gdGhpcztcbiAgICBpZiAoIWN0eCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3RhdGUgPSB0aGlzLnN0YXRlKCk7XG4gICAgY29uc3QgcHJvZ3Jlc3MgPSB0aGlzLm9wZW5Qcm9ncmVzcy5nZXQoKTtcbiAgICBjdHgub3BlbiA9XG4gICAgICB0aGlzLm9wZW5FbGVtZW50ICE9PSBudWxsICYmIHByb2dyZXNzID4gMFxuICAgICAgICA/IHsgZWxlbWVudDogdGhpcy5vcGVuRWxlbWVudCwgcHJvZ3Jlc3MsIHNjYWxlOiB0aGlzLm9wZW5TY2FsZSB9XG4gICAgICAgIDogbnVsbDtcbiAgICAvLyBMZXR0dXJhIHByaW1hIGRlbGxlIHNjcml0dHVyZSBkaSBxdWVzdGEgcmVzYVxuICAgIGlmIChjdHgub3BlbiAmJiB0aGlzLnBlcnNwZWN0aXZlID09PSBudWxsKSB0aGlzLnBlcnNwZWN0aXZlID0gdGhpcy5yZWFkUGVyc3BlY3RpdmUoKTtcblxuICAgIC8vIExhIHJvdGF6aW9uZSBkZWxsYSBjYW1lcmEgc2kgYW5udWxsYSBtZW50cmUgdW4gZWxlbWVudG8gc2kgYXByZVxuICAgIGNvbnN0IHBsYW5lID0geyByeDogMCwgcnk6IDAsIHJ6OiAwLCBwaXZvdDogMCwgLi4uYXJyYW5nZW1lbnQucGxhbmU/LihjdHgpIH07XG4gICAgY29uc3Qga2VlcCA9IDEgLSBwcm9ncmVzcztcbiAgICB0aGlzLnBsYW5lLnN0eWxlLnRyYW5zZm9ybSA9XG4gICAgICBgdHJhbnNsYXRlWigkey1wbGFuZS5waXZvdH1weCkgcm90YXRlWCgke3BsYW5lLnJ4ICoga2VlcH1kZWcpIHJvdGF0ZVkoJHtwbGFuZS5yeSAqIGtlZXB9ZGVnKSBgICtcbiAgICAgIGByb3RhdGVaKCR7cGxhbmUucnogKiBrZWVwfWRlZykgdHJhbnNsYXRlWigke3BsYW5lLnBpdm90fXB4KWA7XG5cbiAgICBjb25zdCBwb3NlcyA9IHRoaXMuZWxlbWVudHMubWFwKChfLCBlbGVtZW50KSA9PiAoeyAuLi5CQVNFX1BPU0UsIC4uLmFycmFuZ2VtZW50LnBsYWNlKGVsZW1lbnQsIHN0YXRlLCBjdHgpIH0pKTtcblxuICAgIGlmIChjdHgub3Blbikge1xuICAgICAgbGV0IHRvcCA9IDA7XG4gICAgICBwb3Nlcy5mb3JFYWNoKChwb3NlLCBlbGVtZW50KSA9PiB7XG4gICAgICAgIGlmIChlbGVtZW50ID09PSBjdHgub3Blbi5lbGVtZW50KSByZXR1cm47XG4gICAgICAgIHRvcCA9IE1hdGgubWF4KHRvcCwgcG9zZS56KTtcbiAgICAgICAgcG9zZS5vcGFjaXR5ICo9IDEgLSBESU1fV0hFTl9PUEVOICogcHJvZ3Jlc3M7XG4gICAgICB9KTtcbiAgICAgIC8vIERhdmFudGkgYSB0dXR0aSBnbGkgYWx0cmk7IGxhIHNjYWxhIGNvbXBlbnNhIGwnaW5ncmFuZGltZW50byBwcm9zcGV0dGljbyBkb3Z1dG8gYSB6XG4gICAgICBjb25zdCB6ID0gTWF0aC5taW4odG9wICsgMSwgdGhpcy5wZXJzcGVjdGl2ZSAvIDIpO1xuICAgICAgY29uc3Qgc2NhbGUgPSB0aGlzLnBlcnNwZWN0aXZlID8gKGN0eC5vcGVuLnNjYWxlICogKHRoaXMucGVyc3BlY3RpdmUgLSB6KSkgLyB0aGlzLnBlcnNwZWN0aXZlIDogY3R4Lm9wZW4uc2NhbGU7XG4gICAgICBjb25zdCB0YXJnZXQgPSB7IC4uLkJBU0VfUE9TRSwgeiwgc2NhbGUgfTtcbiAgICAgIHBvc2VzW2N0eC5vcGVuLmVsZW1lbnRdID0gbWl4UG9zZShwb3Nlc1tjdHgub3Blbi5lbGVtZW50XSwgdGFyZ2V0LCBwcm9ncmVzcyk7XG4gICAgfVxuXG4gICAgcG9zZXMuZm9yRWFjaCgocG9zZSwgZWxlbWVudCkgPT4gYXBwbHlQb3NlKHRoaXMuZWxlbWVudHNbZWxlbWVudF0sIHBvc2UpKTtcbiAgfTtcblxuICByZWFkUGVyc3BlY3RpdmUoKSB7XG4gICAgcmV0dXJuIHBhcnNlRmxvYXQoZ2V0Q29tcHV0ZWRTdHlsZSh0aGlzLnN0YWdlKS5wZXJzcGVjdGl2ZSkgfHwgMDtcbiAgfVxuXG4gIHN0YXRlKCkge1xuICAgIHJldHVybiB7IHU6IHRoaXMudS5nZXQoKSwgdjogdGhpcy52LmdldCgpIH07XG4gIH1cblxuICAvKipcbiAgICogRGVzdGluYXppb25lIGRlbGxlIG1vbGxlOiBsYSBuYXZpZ2F6aW9uZSBwYXJ0ZSBkYSBxdWksIG5vbiBkYWxsYSBwb3NpemlvbmUgaW50ZXJtZWRpYSwgY2hlIG5lbGxhIHBpbGFcbiAgICogY29uIGNpY2xvIHB1w7IgY2FkZXJlIG9sdHJlIGlsIHB1bnRvIGRpIGdpdW56aW9uZSBlIGZhcmUgaWwgZ2lybyBsdW5nby4gUGnDuSBjbGljIHJhcGlkaSBzaSBzb21tYW5vLlxuICAgKi9cbiAgdGFyZ2V0U3RhdGUoKSB7XG4gICAgcmV0dXJuIHsgdTogdGhpcy51LmdldFRhcmdldCgpLCB2OiB0aGlzLnYuZ2V0VGFyZ2V0KCkgfTtcbiAgfVxuXG4gIGl0ZW1PZihlbGVtZW50KSB7XG4gICAgcmV0dXJuIHRoaXMuYXJyYW5nZW1lbnQuaXRlbU9mKGVsZW1lbnQsIHRoaXMuY3R4KTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBOYXZpZ2F6aW9uZSAqL1xuXG4gIGFuaW1hdGVUbyh0YXJnZXQpIHtcbiAgICBjb25zdCBwYWlycyA9IFtcbiAgICAgIFt0aGlzLnUsIHRhcmdldC51XSxcbiAgICAgIFt0aGlzLnYsIHRhcmdldC52ID8/IHRoaXMudi5nZXQoKV0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFt2YWx1ZSwgdG9dIG9mIHBhaXJzKSB7XG4gICAgICBpZiAocmVkdWNlZE1vdGlvbi5tYXRjaGVzKSB2YWx1ZS5qdW1wKHRvKTtcbiAgICAgIGVsc2UgdmFsdWUuYW5pbWF0ZVRvKHRvLCBTUFJJTkcpO1xuICAgIH1cbiAgfVxuXG4gIGdvVG8oaW5kZXgsIGVsZW1lbnQpIHtcbiAgICB0aGlzLnNldEZvY3VzKGluZGV4KTtcbiAgICB0aGlzLmFuaW1hdGVUbyh0aGlzLmFycmFuZ2VtZW50LnN0YXRlRm9yKGluZGV4LCB0aGlzLnRhcmdldFN0YXRlKCksIHRoaXMuY3R4LCBlbGVtZW50KSk7XG4gIH1cblxuICBzdGVwKGRlbHRhKSB7XG4gICAgaWYgKCF0aGlzLmN0eCB8fCB0aGlzLmlzT3BlbikgcmV0dXJuO1xuICAgIGNvbnN0IGluZGV4ID0gbm9ybWFsaXplSW5kZXgodGhpcy5mb2N1c0luZGV4ICsgZGVsdGEsIHRoaXMuY3R4LmNvdW50LCB0aGlzLmFycmFuZ2VtZW50Lmxvb3BzKHRoaXMuY3R4KSk7XG4gICAgY29uc3Qga2V5Ym9hcmRGb2N1cyA9IGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQ/LmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktY29udHJvbF0nKTtcbiAgICB0aGlzLmdvVG8oaW5kZXgpO1xuICAgIC8vIERhIHRhc3RpZXJhIGlsIGZvY3VzIHNlZ3VlIGwnZWxlbWVudG8gaW4gcHJpbW8gcGlhbm9cbiAgICBpZiAoa2V5Ym9hcmRGb2N1cyAmJiB0aGlzLmNvbnRhaW5zKGtleWJvYXJkRm9jdXMpKSB0aGlzLmNvbnRyb2xPZihpbmRleCk/LmZvY3VzKHsgcHJldmVudFNjcm9sbDogdHJ1ZSB9KTtcbiAgfVxuXG4gIHNldHRsZSh2ZWxvY2l0eSkge1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuYXJyYW5nZW1lbnQucmVsZWFzZSh0aGlzLnN0YXRlKCksIHZlbG9jaXR5LCB0aGlzLmN0eCk7XG4gICAgdGhpcy5zZXRGb2N1cyh0aGlzLmFycmFuZ2VtZW50LmZvY3VzT2YodGFyZ2V0LCB0aGlzLmN0eCkpO1xuICAgIHRoaXMuYW5pbWF0ZVRvKHRhcmdldCk7XG4gIH1cblxuICBjb250cm9sT2YoaW5kZXgpIHtcbiAgICByZXR1cm4gdGhpcy5pdGVtc1tpbmRleF0/LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktY29udHJvbF0nKTtcbiAgfVxuXG4gIHNldEZvY3VzKGluZGV4LCBhbm5vdW5jZSA9IHRydWUpIHtcbiAgICB0aGlzLmZvY3VzSW5kZXggPSBpbmRleDtcbiAgICAvLyBEYSB0YXN0aWVyYSBzaSByYWdnaXVuZ2Ugc29sbyBsJ2VsZW1lbnRvIGluIHByaW1vIHBpYW5vXG4gICAgdGhpcy5pdGVtcy5mb3JFYWNoKChpdGVtLCBpKSA9PiB7XG4gICAgICBjb25zdCBhY3RpdmUgPSBpID09PSBpbmRleDtcbiAgICAgIGl0ZW0udG9nZ2xlQXR0cmlidXRlKCdkYXRhLWFjdGl2ZScsIGFjdGl2ZSk7XG4gICAgICBpdGVtLnF1ZXJ5U2VsZWN0b3JBbGwoRk9DVVNBQkxFKS5mb3JFYWNoKChlbGVtZW50KSA9PiB7XG4gICAgICAgIGlmIChlbGVtZW50Lm1hdGNoZXMoJ1tkYXRhLWdhbGxlcnktY29udHJvbF0nKSkgZWxlbWVudC50YWJJbmRleCA9IGFjdGl2ZSA/IDAgOiAtMTtcbiAgICAgICAgZWxzZSBpZiAoYWN0aXZlKSBlbGVtZW50LnJlbW92ZUF0dHJpYnV0ZSgndGFiaW5kZXgnKTtcbiAgICAgICAgZWxzZSBlbGVtZW50LnRhYkluZGV4ID0gLTE7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgICB0aGlzLnVwZGF0ZVN0YXR1cyhhbm5vdW5jZSk7XG4gICAgdGhpcy51cGRhdGVWaWRlb3MoKTtcbiAgfVxuXG4gIHVwZGF0ZVN0YXR1cyhhbm5vdW5jZSkge1xuICAgIGNvbnN0IGl0ZW0gPSB0aGlzLml0ZW1zW3RoaXMuZm9jdXNJbmRleF07XG4gICAgY29uc3QgcG9zaXRpb24gPSB0aGlzLmRhdGFzZXQucG9zaXRpb25UZW1wbGF0ZVxuICAgICAgLnJlcGxhY2UoJ1tjdXJyZW50XScsIHRoaXMuZm9jdXNJbmRleCArIDEpXG4gICAgICAucmVwbGFjZSgnW3RvdGFsXScsIHRoaXMuaXRlbXMubGVuZ3RoKTtcbiAgICBjb25zdCBjYXB0aW9uID0gaXRlbS5kYXRhc2V0LmNhcHRpb24gPz8gJyc7XG5cbiAgICBpZiAodGhpcy5jb3VudGVyKSB0aGlzLmNvdW50ZXIudGV4dENvbnRlbnQgPSBwb3NpdGlvbjtcbiAgICBpZiAodGhpcy5jYXB0aW9uKSB7XG4gICAgICB0aGlzLmNhcHRpb24udGV4dENvbnRlbnQgPSBjYXB0aW9uO1xuICAgICAgdGhpcy5jYXB0aW9uLmhpZGRlbiA9ICFjYXB0aW9uO1xuICAgIH1cbiAgICBpZiAodGhpcy5saW5rKSB7XG4gICAgICBjb25zdCBocmVmID0gaXRlbS5kYXRhc2V0Lmxpbms7XG4gICAgICB0aGlzLmxpbmsuaGlkZGVuID0gIWhyZWY7XG4gICAgICBpZiAoaHJlZikge1xuICAgICAgICB0aGlzLmxpbmsuaHJlZiA9IGhyZWY7XG4gICAgICAgIHRoaXMubGluay50ZXh0Q29udGVudCA9IGl0ZW0uZGF0YXNldC5saW5rTGFiZWwgfHwgdGhpcy5saW5rLmRhdGFzZXQuZGVmYXVsdExhYmVsO1xuICAgICAgfVxuICAgIH1cbiAgICAvLyBBbm51bmNpbyBzb2xvIHF1YW5kbyBsbyBzcG9zdGFtZW50byBzaSDDqCBmZXJtYXRvXG4gICAgaWYgKGFubm91bmNlICYmIHRoaXMuc3RhdHVzKSB7XG4gICAgICBjb25zdCBsYWJlbCA9IGl0ZW0uZGF0YXNldC5sYWJlbCB8fCBjYXB0aW9uO1xuICAgICAgY2xlYXJUaW1lb3V0KHRoaXMuc3RhdHVzVGltZXIpO1xuICAgICAgdGhpcy5zdGF0dXNUaW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICB0aGlzLnN0YXR1cy50ZXh0Q29udGVudCA9IGxhYmVsID8gYCR7cG9zaXRpb259OiAke2xhYmVsfWAgOiBwb3NpdGlvbjtcbiAgICAgIH0sIDMwMCk7XG4gICAgfVxuICB9XG5cbiAgc2V0VmlkZW9zUGF1c2VkKHBhdXNlZCkge1xuICAgIHRoaXMudmlkZW9zUGF1c2VkID0gcGF1c2VkO1xuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXZpZGVvcy1wYXVzZWQnLCBwYXVzZWQpO1xuICAgIGlmICh0aGlzLnZpZGVvVG9nZ2xlKSB7XG4gICAgICB0aGlzLnZpZGVvVG9nZ2xlLnNldEF0dHJpYnV0ZShcbiAgICAgICAgJ2FyaWEtbGFiZWwnLFxuICAgICAgICBwYXVzZWQgPyB0aGlzLnZpZGVvVG9nZ2xlLmRhdGFzZXQubGFiZWxQbGF5IDogdGhpcy52aWRlb1RvZ2dsZS5kYXRhc2V0LmxhYmVsUGF1c2UsXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZVZpZGVvcygpIHtcbiAgICBpZiAodGhpcy52aWRlb1RvZ2dsZSkgdGhpcy52aWRlb1RvZ2dsZS5oaWRkZW4gPSAhdGhpcy52aWRlb3M/Llt0aGlzLmZvY3VzSW5kZXhdO1xuICAgIHRoaXMudmlkZW9zPy5mb3JFYWNoKCh2aWRlbywgaW5kZXgpID0+IHtcbiAgICAgIGlmICghdmlkZW8pIHJldHVybjtcbiAgICAgIGNvbnN0IG9wZW5lZCA9IHRoaXMuaXNPcGVuICYmIHRoaXMuaXRlbU9mKHRoaXMub3BlbkVsZW1lbnQpID09PSBpbmRleDtcbiAgICAgIHZpZGVvLmNvbnRyb2xzID0gb3BlbmVkO1xuICAgICAgaWYgKHRoaXMuaW5WaWV3ICYmIGluZGV4ID09PSB0aGlzLmZvY3VzSW5kZXggJiYgIXRoaXMudmlkZW9zUGF1c2VkKSB2aWRlby5wbGF5KCkuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgZWxzZSBpZiAoIW9wZW5lZCkgdmlkZW8ucGF1c2UoKTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBBcGVydHVyYSBlbGVtZW50byAqL1xuXG4gIG9wZW4oZWxlbWVudCkge1xuICAgIGlmICghdGhpcy5jb25maWcub3BlbiB8fCB0aGlzLmlzT3BlbikgcmV0dXJuO1xuICAgIGNvbnN0IHsgd2lkdGgsIGhlaWdodCwgc3RhZ2VXaWR0aCwgc3RhZ2VIZWlnaHQsIHJvb20gfSA9IHRoaXMuY3R4O1xuICAgIC8vIExldHRhIHByaW1hIGRpIG9nbmkgc2NyaXR0dXJhIChzdGlsaSBhbmNvcmEgdmFsaWRpIGRhbGwndWx0aW1vIGZvdG9ncmFtbWEpXG4gICAgdGhpcy5wZXJzcGVjdGl2ZSA/Pz0gdGhpcy5yZWFkUGVyc3BlY3RpdmUoKTtcbiAgICBpZiAodGhpcy5vcGVuRWxlbWVudCAhPT0gbnVsbCAmJiB0aGlzLm9wZW5FbGVtZW50ICE9PSBlbGVtZW50KSB0aGlzLm9wZW5Qcm9ncmVzcy5qdW1wKDApO1xuXG4gICAgdGhpcy5vcGVuU2NhbGUgPSBNYXRoLm1heCgxLCBNYXRoLm1pbigoc3RhZ2VXaWR0aCAtIDIgKiByb29tKSAvIHdpZHRoLCAoc3RhZ2VIZWlnaHQgLSAyICogcm9vbSkgLyBoZWlnaHQpKTtcbiAgICB0aGlzLm9wZW5FbGVtZW50ID0gZWxlbWVudDtcbiAgICB0aGlzLmlzT3BlbiA9IHRydWU7XG5cbiAgICBjb25zdCBvcGVuZWQgPSB0aGlzLmVsZW1lbnRzW2VsZW1lbnRdO1xuICAgIG9wZW5lZC50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtb3BlbmVkJywgdHJ1ZSk7XG4gICAgLy8gc3Jjc2V0IHNjZWdsaWUgbGEgdmFyaWFudGUgYWRhdHRhIGFsbGEgZGltZW5zaW9uZSBpbmdyYW5kaXRhXG4gICAgb3BlbmVkLnF1ZXJ5U2VsZWN0b3JBbGwoJ2ltZycpLmZvckVhY2goKGltZykgPT4gKGltZy5zaXplcyA9IGAke01hdGguY2VpbCh3aWR0aCAqIHRoaXMub3BlblNjYWxlKX1weGApKTtcbiAgICB0aGlzLmVsZW1lbnRzLmZvckVhY2goKG90aGVyLCBlKSA9PiAob3RoZXIuaW5lcnQgPSBlICE9PSBlbGVtZW50KSk7XG4gICAgdGhpcy50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtb3BlbicsIHRydWUpO1xuICAgIGlmICh0aGlzLmNsb3NlQnV0dG9uKSB7XG4gICAgICB0aGlzLmNsb3NlQnV0dG9uLmhpZGRlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5jbG9zZUJ1dHRvbi5mb2N1cyh7IHByZXZlbnRTY3JvbGw6IHRydWUgfSk7XG4gICAgfVxuICAgIHRoaXMudXBkYXRlVmlkZW9zKCk7XG4gICAgdGhpcy5hbmltYXRlT3BlbigxKTtcbiAgfVxuXG4gIGNsb3NlKCkge1xuICAgIGlmICghdGhpcy5pc09wZW4pIHJldHVybjtcbiAgICB0aGlzLmlzT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuZWxlbWVudHNbdGhpcy5vcGVuRWxlbWVudF0/LnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1vcGVuZWQnKTtcbiAgICB0aGlzLmVsZW1lbnRzLmZvckVhY2goKGVsZW1lbnQpID0+IChlbGVtZW50LmluZXJ0ID0gZmFsc2UpKTtcbiAgICB0aGlzLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1vcGVuJyk7XG4gICAgaWYgKHRoaXMuY2xvc2VCdXR0b24pIHRoaXMuY2xvc2VCdXR0b24uaGlkZGVuID0gdHJ1ZTtcbiAgICB0aGlzLmNvbnRyb2xPZih0aGlzLmZvY3VzSW5kZXgpPy5mb2N1cyh7IHByZXZlbnRTY3JvbGw6IHRydWUgfSk7XG4gICAgdGhpcy51cGRhdGVWaWRlb3MoKTtcbiAgICB0aGlzLmFuaW1hdGVPcGVuKDApLnRoZW4oKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNPcGVuKSByZXR1cm47XG4gICAgICB0aGlzLm9wZW5FbGVtZW50ID0gbnVsbDtcbiAgICAgIHRoaXMucmVxdWVzdFJlbmRlcigpO1xuICAgIH0pO1xuICB9XG5cbiAgYW5pbWF0ZU9wZW4odG8pIHtcbiAgICBpZiAocmVkdWNlZE1vdGlvbi5tYXRjaGVzKSB7XG4gICAgICB0aGlzLm9wZW5Qcm9ncmVzcy5qdW1wKHRvKTtcbiAgICAgIHJldHVybiBQcm9taXNlLnJlc29sdmUoKTtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMub3BlblByb2dyZXNzLmFuaW1hdGVUbyh0bywgT1BFTl9TUFJJTkcpO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gRXZlbnRpICovXG5cbiAgb25Qb2ludGVyRG93biA9IChldmVudCkgPT4ge1xuICAgIGlmICh0aGlzLmlzT3BlbiB8fCAhdGhpcy5jdHggfHwgZXZlbnQuYnV0dG9uICE9PSAwIHx8IHRoaXMuaXRlbXMubGVuZ3RoIDwgMikgcmV0dXJuO1xuICAgIHRoaXMucG9pbnRlciA9IHsgaWQ6IGV2ZW50LnBvaW50ZXJJZCwgeDogZXZlbnQuY2xpZW50WCwgeTogZXZlbnQuY2xpZW50WSwgbW92ZWQ6IGZhbHNlIH07XG4gIH07XG5cbiAgb25Qb2ludGVyTW92ZSA9IChldmVudCkgPT4ge1xuICAgIGNvbnN0IHBvaW50ZXIgPSB0aGlzLnBvaW50ZXI7XG4gICAgaWYgKCFwb2ludGVyIHx8IGV2ZW50LnBvaW50ZXJJZCAhPT0gcG9pbnRlci5pZCkgcmV0dXJuO1xuXG4gICAgaWYgKCFwb2ludGVyLm1vdmVkKSB7XG4gICAgICBpZiAoTWF0aC5oeXBvdChldmVudC5jbGllbnRYIC0gcG9pbnRlci54LCBldmVudC5jbGllbnRZIC0gcG9pbnRlci55KSA8IERSQUdfVEhSRVNIT0xEKSByZXR1cm47XG4gICAgICBwb2ludGVyLm1vdmVkID0gdHJ1ZTtcbiAgICAgIHBvaW50ZXIueCA9IGV2ZW50LmNsaWVudFg7XG4gICAgICBwb2ludGVyLnkgPSBldmVudC5jbGllbnRZO1xuICAgICAgcG9pbnRlci5zdGFydCA9IHRoaXMuc3RhdGUoKTtcbiAgICAgIHRoaXMudS5zdG9wKCk7XG4gICAgICB0aGlzLnYuc3RvcCgpO1xuICAgICAgdGhpcy5zdGFnZS5zZXRQb2ludGVyQ2FwdHVyZShwb2ludGVyLmlkKTtcbiAgICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLWRyYWdnaW5nJywgdHJ1ZSk7XG4gICAgfVxuXG4gICAgY29uc3QgbmV4dCA9IHRoaXMuYXJyYW5nZW1lbnQuZHJhZyhwb2ludGVyLnN0YXJ0LCBldmVudC5jbGllbnRYIC0gcG9pbnRlci54LCBldmVudC5jbGllbnRZIC0gcG9pbnRlci55LCB0aGlzLmN0eCk7XG4gICAgdGhpcy51LnNldChuZXh0LnUpO1xuICAgIGlmIChuZXh0LnYgIT09IHVuZGVmaW5lZCkgdGhpcy52LnNldChuZXh0LnYpO1xuICB9O1xuXG4gIG9uUG9pbnRlclVwID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgcG9pbnRlciA9IHRoaXMucG9pbnRlcjtcbiAgICBpZiAoIXBvaW50ZXIgfHwgZXZlbnQucG9pbnRlcklkICE9PSBwb2ludGVyLmlkKSByZXR1cm47XG4gICAgdGhpcy5wb2ludGVyID0gbnVsbDtcbiAgICBpZiAoIXBvaW50ZXIubW92ZWQpIHJldHVybjtcblxuICAgIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWRyYWdnaW5nJyk7XG4gICAgLy8gSWwgY2xpYyBjaGUgc2VndWUgaWwgcmlsYXNjaW8gbm9uIGRldmUgYXByaXJlIG7DqSBzZWd1aXJlIGxpbmtcbiAgICB0aGlzLnN1cHByZXNzQ2xpY2sgPSB0cnVlO1xuICAgIHNldFRpbWVvdXQoKCkgPT4gKHRoaXMuc3VwcHJlc3NDbGljayA9IGZhbHNlKSwgMCk7XG4gICAgY29uc3QgdmVsb2NpdHkgPSByZWR1Y2VkTW90aW9uLm1hdGNoZXMgPyB7IHU6IDAsIHY6IDAgfSA6IHsgdTogdGhpcy51LmdldFZlbG9jaXR5KCksIHY6IHRoaXMudi5nZXRWZWxvY2l0eSgpIH07XG4gICAgdGhpcy5zZXR0bGUodmVsb2NpdHkpO1xuICB9O1xuXG4gIC8qKiBTb2xvIGxvIHNjb3JyaW1lbnRvIG9yaXp6b250YWxlICh0cmFja3BhZCwgc2hpZnQgKyByb3RlbGxhKTogcXVlbGxvIHZlcnRpY2FsZSByZXN0YSBhbGxhIHBhZ2luYS4gKi9cbiAgb25XaGVlbCA9IChldmVudCkgPT4ge1xuICAgIGlmICh0aGlzLmlzT3BlbiB8fCAhdGhpcy5jdHggfHwgTWF0aC5hYnMoZXZlbnQuZGVsdGFYKSA8PSBNYXRoLmFicyhldmVudC5kZWx0YVkpKSByZXR1cm47XG4gICAgY29uc3QgZGVsdGEgPSBldmVudC5kZWx0YU1vZGUgPT09IDEgPyBldmVudC5kZWx0YVggKiAxNiA6IGV2ZW50LmRlbHRhWDtcbiAgICBjb25zdCBjdXJyZW50ID0gdGhpcy5zdGF0ZSgpO1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmFycmFuZ2VtZW50LmRyYWcoY3VycmVudCwgLWRlbHRhLCAwLCB0aGlzLmN0eCk7XG4gICAgaWYgKG5leHQudSA9PT0gY3VycmVudC51ICYmIChuZXh0LnYgPz8gY3VycmVudC52KSA9PT0gY3VycmVudC52KSByZXR1cm47XG5cbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHRoaXMudS5zdG9wKCk7XG4gICAgdGhpcy52LnN0b3AoKTtcbiAgICB0aGlzLnUuc2V0KG5leHQudSk7XG4gICAgaWYgKG5leHQudiAhPT0gdW5kZWZpbmVkKSB0aGlzLnYuc2V0KG5leHQudik7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMud2hlZWxUaW1lcik7XG4gICAgdGhpcy53aGVlbFRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB0aGlzLnNldHRsZSh7IHU6IDAsIHY6IDAgfSksIFdIRUVMX1NFVFRMRSk7XG4gIH07XG5cbiAgb25DbGlja0NhcHR1cmUgPSAoZXZlbnQpID0+IHtcbiAgICBpZiAoIXRoaXMuc3VwcHJlc3NDbGljaykgcmV0dXJuO1xuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgZXZlbnQuc3RvcFByb3BhZ2F0aW9uKCk7XG4gIH07XG5cbiAgb25DbGljayA9IChldmVudCkgPT4ge1xuICAgIGNvbnN0IHRhcmdldCA9IGV2ZW50LnRhcmdldDtcbiAgICBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktdmlkZW8tdG9nZ2xlXScpKSB7XG4gICAgICB0aGlzLnNldFZpZGVvc1BhdXNlZCghdGhpcy52aWRlb3NQYXVzZWQpO1xuICAgICAgcmV0dXJuIHRoaXMudXBkYXRlVmlkZW9zKCk7XG4gICAgfVxuICAgIGlmICh0YXJnZXQuY2xvc2VzdCgnW2RhdGEtZ2FsbGVyeS1wcmV2XScpKSByZXR1cm4gdGhpcy5zdGVwKC0xKTtcbiAgICBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktbmV4dF0nKSkgcmV0dXJuIHRoaXMuc3RlcCgxKTtcbiAgICBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktY2xvc2VdJykpIHJldHVybiB0aGlzLmNsb3NlKCk7XG4gICAgaWYgKCF0aGlzLmN0eCkgcmV0dXJuO1xuXG4gICAgY29uc3QgaXRlbSA9IHRhcmdldC5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LWl0ZW1dJyk7XG4gICAgY29uc3QgZWxlbWVudCA9IGl0ZW0gPyB0aGlzLmVsZW1lbnRzLmluZGV4T2YoaXRlbSkgOiAtMTtcblxuICAgIGlmICh0aGlzLmlzT3Blbikge1xuICAgICAgLy8gQ2xpYyBzdWxsYSBzY2VuYSBmdW9yaSBkYWxsJ2VsZW1lbnRvIGFwZXJ0bzogY2hpdWRlXG4gICAgICBpZiAodGhpcy5zdGFnZS5jb250YWlucyh0YXJnZXQpICYmIGVsZW1lbnQgIT09IHRoaXMub3BlbkVsZW1lbnQpIHRoaXMuY2xvc2UoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKGVsZW1lbnQgPCAwKSByZXR1cm47XG5cbiAgICBjb25zdCBpbmRleCA9IHRoaXMuaXRlbU9mKGVsZW1lbnQpO1xuICAgIGlmIChpbmRleCAhPT0gdGhpcy5mb2N1c0luZGV4KSB7XG4gICAgICAvLyBJbCBwcmltbyBjbGljIHN1IHVuIGVsZW1lbnRvIGxhdGVyYWxlIGxvIHBvcnRhIGluIHByaW1vIHBpYW5vIChhbmNoZSBzZSDDqCB1biBsaW5rKVxuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuZ29UbyhpbmRleCwgZWxlbWVudCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHF1aWNrVmlld1RyaWdnZXIgPSB0YXJnZXQuY2xvc2VzdCgnW2RhdGEtcXVpY2stdmlldy11cmxdJyk7XG4gICAgaWYgKHF1aWNrVmlld1RyaWdnZXIpIHtcbiAgICAgIC8vIEFudGVwcmltYSByYXBpZGEgZGFsbGEgY2FyZCBjbGljY2F0YSAoYW5jaGUgdW5hIGNvcGlhKVxuICAgICAgdGhpcy5xdWlja1ZpZXc/LnNob3coe1xuICAgICAgICB1cmw6IHF1aWNrVmlld1RyaWdnZXIuZGF0YXNldC5xdWlja1ZpZXdVcmwsXG4gICAgICAgIG9yaWdpbjogaXRlbS5xdWVyeVNlbGVjdG9yKCdbZGF0YS1jYXJkLW1lZGlhXScpLFxuICAgICAgICBsYWJlbDogcXVpY2tWaWV3VHJpZ2dlci5nZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnKSxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5jb25maWcub3BlbiAmJiB0YXJnZXQuY2xvc2VzdCgnYnV0dG9uW2RhdGEtZ2FsbGVyeS1jb250cm9sXScpKSB7XG4gICAgICAvLyBOZWxsYSBncmlnbGlhIHJpcGV0dXRhIGFwcmUgbGEgY29waWEgcGnDuSB2aWNpbmEgYWwgY2VudHJvLCBub24gcGVyIGZvcnphIGwnb3JpZ2luYWxlXG4gICAgICBjb25zdCBuZWFyZXN0ID0gdGhpcy5hcnJhbmdlbWVudC5uZWFyZXN0RWxlbWVudChpbmRleCwgdGhpcy5zdGF0ZSgpLCB0aGlzLmN0eCk7XG4gICAgICB0aGlzLm9wZW4oaXRlbSA9PT0gdGhpcy5pdGVtc1tpbmRleF0gPyBuZWFyZXN0IDogZWxlbWVudCk7XG4gICAgfVxuICB9O1xuXG4gIG9uS2V5RG93biA9IChldmVudCkgPT4ge1xuICAgIGlmIChldmVudC5rZXkgPT09ICdFc2NhcGUnICYmIHRoaXMuaXNPcGVuKSB7XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5jbG9zZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5pc09wZW4gfHwgIXRoaXMuY3R4IHx8IGV2ZW50LmFsdEtleSB8fCBldmVudC5jdHJsS2V5IHx8IGV2ZW50Lm1ldGFLZXkpIHJldHVybjtcbiAgICAvLyBGcmVjY2Ugc3VpIGNhbXBpIChlcy4gY29sb3JpIGRlbGxlIGNhcmQgcHJvZG90dG8pOiByZXN0YW5vIGFsIGNhbXBvXG4gICAgaWYgKGV2ZW50LnRhcmdldC5jbG9zZXN0KCdpbnB1dCwgc2VsZWN0LCB0ZXh0YXJlYScpKSByZXR1cm47XG5cbiAgICBjb25zdCBsb29wcyA9IHRoaXMuYXJyYW5nZW1lbnQubG9vcHModGhpcy5jdHgpO1xuICAgIGlmICghbG9vcHMgJiYgKGV2ZW50LmtleSA9PT0gJ0hvbWUnIHx8IGV2ZW50LmtleSA9PT0gJ0VuZCcpKSB7XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5zdGVwKChldmVudC5rZXkgPT09ICdIb21lJyA/IDAgOiB0aGlzLmN0eC5jb3VudCAtIDEpIC0gdGhpcy5mb2N1c0luZGV4KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgZGVsdGEgPSB0aGlzLmFycmFuZ2VtZW50LmtleXModGhpcy5jdHgpW2V2ZW50LmtleV07XG4gICAgaWYgKCFkZWx0YSkgcmV0dXJuO1xuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgdGhpcy5zdGVwKGRlbHRhKTtcbiAgfTtcblxuICAvKiogcXVpY2stdmlldy5qcyBzaSBjYXJpY2EgYSBwYXJ0ZTogcHXDsiBub24gZXNzZXJlIGFuY29yYSBkZWZpbml0by4gKi9cbiAgZ2V0IHF1aWNrVmlldygpIHtcbiAgICBjb25zdCBlbGVtZW50ID0gdGhpcy5kYXRhc2V0LnF1aWNrVmlldyAmJiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCh0aGlzLmRhdGFzZXQucXVpY2tWaWV3KTtcbiAgICByZXR1cm4gZWxlbWVudCAmJiB0eXBlb2YgZWxlbWVudC5zaG93ID09PSAnZnVuY3Rpb24nID8gZWxlbWVudCA6IG51bGw7XG4gIH1cblxuICAvKiogUHJlZmV0Y2ggZGVsbCdhbnRlcHJpbWEgcmFwaWRhIHBlciBsYSBjYXJkIGluIHByaW1vIHBpYW5vLiAqL1xuICBvbkludGVudCA9IChldmVudCkgPT4ge1xuICAgIGNvbnN0IHRyaWdnZXIgPSBldmVudC50YXJnZXQuY2xvc2VzdD8uKCdbZGF0YS1xdWljay12aWV3LXVybF0nKTtcbiAgICBpZiAoIXRyaWdnZXIgfHwgdGhpcy5wb2ludGVyPy5tb3ZlZCB8fCAhdGhpcy5jdHgpIHJldHVybjtcbiAgICBjb25zdCBlbGVtZW50ID0gdGhpcy5lbGVtZW50cy5pbmRleE9mKHRyaWdnZXIuY2xvc2VzdCgnW2RhdGEtZ2FsbGVyeS1pdGVtXScpKTtcbiAgICBpZiAoZWxlbWVudCA+PSAwICYmIHRoaXMuaXRlbU9mKGVsZW1lbnQpID09PSB0aGlzLmZvY3VzSW5kZXgpIHRoaXMucXVpY2tWaWV3Py5wcmVmZXRjaCh0cmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsKTtcbiAgfTtcblxuICBvbkJsb2NrU2VsZWN0ID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgaW5kZXggPSB0aGlzLml0ZW1zLmZpbmRJbmRleCgoaXRlbSkgPT4gaXRlbSA9PT0gZXZlbnQudGFyZ2V0IHx8IGl0ZW0uY29udGFpbnMoZXZlbnQudGFyZ2V0KSk7XG4gICAgaWYgKGluZGV4IDwgMCkgcmV0dXJuO1xuICAgIGlmICghdGhpcy5jdHgpIHtcbiAgICAgIHRoaXMucGVuZGluZ0Jsb2NrSW5kZXggPSBpbmRleDsgLy8gYXBwbGljYXRvIGFsbGEgcHJpbWEgbWlzdXJhIChSZXNpemVPYnNlcnZlcilcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5jbG9zZSgpO1xuICAgIHRoaXMuZ29UbyhpbmRleCk7XG4gIH07XG59XG5cbmlmICghY3VzdG9tRWxlbWVudHMuZ2V0KCdhbmltYXRlZC1nYWxsZXJ5JykpIHtcbiAgY3VzdG9tRWxlbWVudHMuZGVmaW5lKCdhbmltYXRlZC1nYWxsZXJ5JywgQW5pbWF0ZWRHYWxsZXJ5KTtcbn1cbiJdLCJmaWxlIjoiZ2FsbGVyeS5DSXZoUTZCWi5qcyJ9