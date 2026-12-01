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
		this.details = this.querySelector("[data-gallery-details]");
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
		this.revealDetails(item);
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
	/** Testi sotto la galleria: entrano solo quando cambia l'elemento, non al primo rendering. */
	revealDetails(item) {
		if (!this.details) return;
		const previous = this.detailsItem;
		this.detailsItem = item;
		if (!previous || previous === item || reducedMotion.matches) return;
		this.details.getAnimations().forEach((animation) => animation.cancel());
		this.details.animate([{
			opacity: 0,
			transform: "translateY(0.5rem)"
		}, {
			opacity: 1,
			transform: "none"
		}], {
			duration: 400,
			easing: "cubic-bezier(0.22, 1, 0.36, 1)"
		});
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


//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7OztBQWFBLElBQU0sZUFBZTtDQUNuQixnQ0FBWSxPQUFPO0NBQ25CLGdDQUFZLE9BQU87Q0FDbkIscUNBQWlCLE9BQU87Q0FDeEIsaUNBQWEsT0FBTztDQUNwQixrQ0FBYyxPQUFPO0NBQ3JCLGdDQUFZLE9BQU87Q0FDbkIsaUNBQWEsT0FBTztDQUNwQixrQ0FBYyxPQUFPO0FBQ3ZCO0FBRUEsSUFBTSxnQkFBZ0IsT0FBTyxXQUFXLGtDQUFrQztBQUUxRSxJQUFNLGFBQWE7QUFDbkIsSUFBTSxTQUFTO0NBQUUsV0FBVztDQUFLLFNBQVM7Q0FBSSxXQUFXO0NBQU8sV0FBVztBQUFLO0FBQ2hGLElBQU0sY0FBYztDQUFFLFdBQVc7Q0FBSyxTQUFTO0NBQUksV0FBVztBQUFNO0FBQ3BFLElBQU0saUJBQWlCO0FBQ3ZCLElBQU0sZUFBZTtBQUNyQixJQUFNLGdCQUFnQjtBQUN0QixJQUFNLFlBQVk7Q0FBRSxHQUFHO0NBQUcsR0FBRztDQUFHLEdBQUc7Q0FBRyxJQUFJO0NBQUcsSUFBSTtDQUFHLElBQUk7Q0FBRyxPQUFPO0NBQUcsU0FBUztBQUFFO0FBQ2hGLElBQU0sWUFBWTtBQUVsQixJQUFNLE9BQU8sTUFBTSxJQUFJLGFBQWEsUUFBUSxLQUFLLFFBQVE7QUFFekQsU0FBUyxRQUFRLE1BQU0sSUFBSSxVQUFVO0NBQ25DLE1BQU0sT0FBTyxDQUFDO0NBQ2QsS0FBSyxNQUFNLE9BQU8sV0FBVyxLQUFLLE9BQU8sSUFBSSxLQUFLLE1BQU0sR0FBRyxNQUFNLFFBQVE7Q0FDekUsT0FBTztBQUNUO0FBRUEsU0FBUyxVQUFVLFNBQVMsTUFBTTtDQUNoQyxRQUFRLE1BQU0sWUFDWixlQUFlLEtBQUssRUFBRSxNQUFNLEtBQUssRUFBRSxNQUFNLEtBQUssRUFBRSxjQUNyQyxLQUFLLEdBQUcsZUFBZSxLQUFLLEdBQUcsZUFBZSxLQUFLLEdBQUcsYUFBYSxLQUFLLE1BQU07Q0FDM0YsUUFBUSxNQUFNLFVBQVUsS0FBSztDQUM3QixRQUFRLE1BQU0sYUFBYSxLQUFLLFVBQVUsTUFBTyxXQUFXO0FBQzlEOztBQUdBLFNBQVMsVUFBVSxNQUFNO0NBQ3ZCLE1BQU0sUUFBUSxLQUFLLFVBQVUsSUFBSTtDQUNqQyxLQUFLLE1BQU0sYUFBYSxNQUFNLEtBQUssTUFBTSxVQUFVLEdBQ2pELElBQUksVUFBVSxLQUFLLFdBQVcsY0FBYyxHQUFHLE1BQU0sZ0JBQWdCLFVBQVUsSUFBSTtDQUVyRixNQUFNLGdCQUFnQixhQUFhO0NBQ25DLE1BQU0sYUFBYSxlQUFlLE1BQU07Q0FFeEMsTUFBTSxpQkFBaUIsY0FBYyxDQUFDLENBQUMsU0FBUyxVQUFVLE1BQU0sWUFBWSxHQUFHLE1BQU0sVUFBVSxDQUFDO0NBQ2hHLE1BQU0saUJBQWlCLE1BQU0sQ0FBQyxDQUFDLFNBQVMsU0FBUyxLQUFLLGdCQUFnQixJQUFJLENBQUM7Q0FDM0UsTUFBTSxpQkFBaUIsU0FBUyxDQUFDLENBQUMsU0FBUyxZQUFhLFFBQVEsV0FBVyxFQUFHO0NBRTlFLE1BQU0saUJBQWlCLE9BQU8sQ0FBQyxDQUFDLFNBQVMsVUFBVTtFQUNqRCxNQUFNLFdBQVc7RUFDakIsTUFBTSxnQkFBZ0IsTUFBTTtDQUM5QixDQUFDO0NBQ0QsTUFBTSxpQkFBaUIsT0FBTyxDQUFDLENBQUMsU0FBUyxVQUFVO0VBQ2pELE1BQU0sZ0JBQWdCLFVBQVU7RUFDaEMsTUFBTSxXQUFXO0NBQ25CLENBQUM7Q0FDRCxPQUFPO0FBQ1Q7QUFFQSxJQUFNLGtCQUFOLGNBQThCLFlBQVk7Q0FDeEMsb0JBQW9CO0VBQ2xCLEtBQUssUUFBUSxLQUFLLGNBQWMsc0JBQXNCO0VBQ3RELEtBQUssUUFBUSxLQUFLLGNBQWMsc0JBQXNCO0VBQ3RELEtBQUssUUFBUSxNQUFNLEtBQUssS0FBSyxpQkFBaUIscUJBQXFCLENBQUM7RUFDcEUsTUFBTSxlQUFlLEtBQUssY0FBYyx1QkFBdUI7RUFDL0QsSUFBSSxDQUFDLEtBQUssU0FBUyxDQUFDLEtBQUssU0FBUyxDQUFDLGdCQUFnQixLQUFLLE1BQU0sV0FBVyxHQUFHO0VBRTVFLEtBQUssU0FBUyxLQUFLLE1BQU0sYUFBYSxXQUFXO0VBQ2pELEtBQUssUUFBUSxJQUFJLGdCQUFnQjtFQUVqQyxNQUFNLEVBQUUsYUFBYSxzQkFBc0IsS0FBSztFQUNoRCxJQUFJLHFCQUFxQixzQkFBc0IsYUFBYTtHQUMxRCxLQUFLLFlBQVksT0FBTyxXQUFXLFVBQVU7R0FDN0MsS0FBSyxVQUFVLGlCQUFpQixnQkFBZ0IsS0FBSyxnQkFBZ0IsR0FBRyxFQUFFLFFBQVEsS0FBSyxNQUFNLE9BQU8sQ0FBQztFQUN2RztFQUNBLEtBQUssZ0JBQWdCO0NBQ3ZCOztDQUdBLGtCQUFrQjtFQUNoQixNQUFNLFNBQVMsS0FBSyxNQUFNO0VBQzFCLE1BQU0sU0FBUyxLQUFLLGFBQWEsQ0FBQyxLQUFLLFVBQVUsVUFBVSxLQUFLLE9BQU8sb0JBQW9CLEtBQUssT0FBTztFQUN2RyxNQUFNLE9BQU8sVUFBVSxlQUFlLFNBQVM7RUFDL0MsSUFBSSxTQUFTLEtBQUssaUJBQWlCO0VBQ25DLEtBQUssa0JBQWtCO0VBRXZCLGFBQWEsS0FBSyxDQUFDLENBQUMsQ0FBQyxNQUFNLEVBQUUsU0FBUyxrQkFBa0I7R0FFdEQsSUFBSSxPQUFPLFdBQVcsU0FBUyxLQUFLLGlCQUFpQjtHQUNyRCxNQUFNLFVBQVUsS0FBSyxPQUFPLFFBQVEsU0FBUyxDQUFDO0dBQzlDLElBQUksS0FBSyxhQUFhLEtBQUssa0JBQWtCLGFBQWEsT0FBTztRQUM1RCxLQUFLLEtBQUssYUFBYSxTQUFTLE1BQU07RUFDN0MsQ0FBQztDQUNIOztDQUdBLGtCQUFrQixhQUFhLFNBQVM7RUFDdEMsS0FBSyxFQUFFLEtBQUs7RUFDWixLQUFLLEVBQUUsS0FBSztFQUNaLEtBQUssVUFBVTtFQUNmLEtBQUssZ0JBQWdCLGVBQWU7RUFDcEMsSUFBSSxLQUFLLGdCQUFnQixNQUFNO0dBQzdCLEtBQUssU0FBUyxLQUFLLFlBQVksRUFBRSxnQkFBZ0IsYUFBYTtHQUM5RCxLQUFLLFNBQVMsU0FBUyxZQUFhLFFBQVEsUUFBUSxLQUFNO0dBQzFELEtBQUssZ0JBQWdCLFdBQVc7R0FDaEMsSUFBSSxLQUFLLGFBQWEsS0FBSyxZQUFZLFNBQVM7R0FDaEQsS0FBSyxTQUFTO0dBQ2QsS0FBSyxjQUFjO0dBQ25CLEtBQUssYUFBYSxLQUFLLENBQUM7R0FDeEIsS0FBSyxhQUFhO0VBQ3BCO0VBQ0EsS0FBSyxPQUFPLFNBQVMsVUFBVSxNQUFNLE9BQU8sQ0FBQztFQUM3QyxLQUFLLFNBQVMsQ0FBQztFQUNmLEtBQUssV0FBVyxLQUFLO0VBQ3JCLEtBQUssY0FBYztFQUNuQixLQUFLLFVBQVU7RUFDZixLQUFLLGNBQWM7RUFDbkIsS0FBSyxRQUFRO0NBQ2Y7Q0FFQSxLQUFLLGFBQWEsU0FBUyxRQUFRO0VBQ2pDLEtBQUssY0FBYztFQUNuQixLQUFLLFVBQVU7RUFDZixLQUFLLFdBQVcsS0FBSztFQUNyQixLQUFLLFNBQVMsQ0FBQztFQUNmLEtBQUssU0FBUyxLQUFLLE1BQU0sS0FBSyxTQUFTLEtBQUssY0FBYyxPQUFPLENBQUM7RUFDbEUsS0FBSyxPQUFPLFNBQVMsVUFBVSxVQUFVLE1BQU0sV0FBVyxNQUFNO0VBQ2hFLEtBQUssY0FBYztFQUNuQixLQUFLLGFBQWE7RUFDbEIsS0FBSyxjQUFjO0VBQ25CLEtBQUssU0FBUztFQUNkLEtBQUssU0FBUztFQUdkLEtBQUssY0FBYyxLQUFLLGNBQWMsNkJBQTZCO0VBQ25FLEtBQUssZ0JBQWdCLGNBQWMsT0FBTztFQUUxQyxLQUFLLGNBQWMsS0FBSyxjQUFjLHNCQUFzQjtFQUM1RCxLQUFLLFVBQVUsS0FBSyxjQUFjLHdCQUF3QjtFQUMxRCxLQUFLLFNBQVMsS0FBSyxjQUFjLHVCQUF1QjtFQUV4RCxLQUFLLFVBQVUsS0FBSyxjQUFjLHdCQUF3QjtFQUMxRCxLQUFLLFVBQVUsS0FBSyxjQUFjLHdCQUF3QjtFQUMxRCxLQUFLLE9BQU8sS0FBSyxjQUFjLHFCQUFxQjtFQUVwRCxLQUFLLElBQUksSUFBSSxZQUFZLEdBQUcsS0FBSyxhQUFhO0VBQzlDLEtBQUssSUFBSSxJQUFJLFlBQVksR0FBRyxLQUFLLGFBQWE7RUFDOUMsS0FBSyxlQUFlLElBQUksWUFBWSxHQUFHLEtBQUssYUFBYTtFQUV6RCxLQUFLLE1BQU0saUJBQWlCLGVBQWUsS0FBSyxlQUFlLEVBQUUsT0FBTyxDQUFDO0VBQ3pFLEtBQUssTUFBTSxpQkFBaUIsZUFBZSxLQUFLLGVBQWUsRUFBRSxPQUFPLENBQUM7RUFDekUsS0FBSyxNQUFNLGlCQUFpQixhQUFhLEtBQUssYUFBYSxFQUFFLE9BQU8sQ0FBQztFQUNyRSxLQUFLLE1BQU0saUJBQWlCLGlCQUFpQixLQUFLLGFBQWEsRUFBRSxPQUFPLENBQUM7RUFDekUsS0FBSyxNQUFNLGlCQUFpQixjQUFjLFVBQVUsTUFBTSxlQUFlLEdBQUcsRUFBRSxPQUFPLENBQUM7RUFFdEYsa0JBQWtCLEtBQUssYUFBYSxRQUFRLEtBQUssU0FBUyxLQUFLLEdBQUcsTUFBTTtFQUN4RSxLQUFLLE1BQU0saUJBQWlCLFNBQVMsS0FBSyxTQUFTO0dBQUUsU0FBUztHQUFPO0VBQU8sQ0FBQztFQUM3RSxLQUFLLGlCQUFpQixTQUFTLEtBQUssZ0JBQWdCO0dBQUUsU0FBUztHQUFNO0VBQU8sQ0FBQztFQUM3RSxLQUFLLGlCQUFpQixTQUFTLEtBQUssU0FBUyxFQUFFLE9BQU8sQ0FBQztFQUN2RCxLQUFLLGlCQUFpQixXQUFXLEtBQUssV0FBVyxFQUFFLE9BQU8sQ0FBQztFQUMzRCxLQUFLLGlCQUFpQixlQUFlLEtBQUssVUFBVSxFQUFFLE9BQU8sQ0FBQztFQUM5RCxLQUFLLGlCQUFpQixXQUFXLEtBQUssVUFBVSxFQUFFLE9BQU8sQ0FBQztFQUMxRCxTQUFTLGlCQUFpQix3QkFBd0IsS0FBSyxlQUFlLEVBQUUsT0FBTyxDQUFDO0VBSWhGLEtBQUssT0FBTztHQUFFLE9BQU87R0FBRyxRQUFRO0dBQUcsWUFBWTtHQUFHLGFBQWE7RUFBRTtFQUNqRSxLQUFLLGlCQUFpQixJQUFJLGVBQWUsS0FBSyxRQUFRO0VBQ3RELEtBQUssZUFBZSxRQUFRLEtBQUssS0FBSztFQUN0QyxLQUFLLGVBQWUsUUFBUSxLQUFLLE1BQU0sRUFBRTtFQUN6QyxLQUFLLHVCQUF1QixJQUFJLHNCQUFzQixDQUFDLFdBQVc7R0FDaEUsS0FBSyxTQUFTLE1BQU07R0FDcEIsS0FBSyxhQUFhO0VBQ3BCLENBQUM7RUFDRCxLQUFLLHFCQUFxQixRQUFRLElBQUk7Q0FDeEM7Q0FFQSx1QkFBdUI7RUFDckIsS0FBSyxPQUFPLE1BQU07RUFDbEI7R0FBQyxLQUFLO0dBQUcsS0FBSztHQUFHLEtBQUs7RUFBWSxDQUFDLENBQUMsU0FBUyxVQUFVLE9BQU8sS0FBSyxDQUFDO0VBQ3BFLEtBQUssZ0JBQWdCLFdBQVc7RUFDaEMsS0FBSyxzQkFBc0IsV0FBVztFQUN0QyxhQUFhLEtBQUssVUFBVTtFQUM1QixhQUFhLEtBQUssV0FBVztFQUM3QixLQUFLLFFBQVEsU0FBUyxVQUFVLE1BQU0sT0FBTyxDQUFDO0NBQ2hEOztDQUtBLFlBQVksWUFBWTtFQUN0QixLQUFLLE1BQU0sU0FBUyxTQUNsQixJQUFJLE1BQU0sV0FBVyxLQUFLLE9BQU87R0FDL0IsTUFBTSxNQUFNLE1BQU0saUJBQWlCO0dBQ25DLEtBQUssS0FBSyxhQUFhLE1BQU0sS0FBSyxNQUFNLElBQUksVUFBVSxJQUFJLEtBQUssTUFBTTtHQUNyRSxLQUFLLEtBQUssY0FBYyxNQUFNLEtBQUssTUFBTSxJQUFJLFNBQVMsSUFBSSxLQUFLLE1BQU07RUFDdkUsT0FBTztHQUNMLE1BQU0sTUFBTSxNQUFNLGdCQUFnQjtHQUNsQyxLQUFLLEtBQUssUUFBUSxNQUFNLEtBQUssTUFBTSxJQUFJLFVBQVUsSUFBSSxNQUFNLE9BQU87R0FDbEUsS0FBSyxLQUFLLFNBQVMsTUFBTSxLQUFLLE1BQU0sSUFBSSxTQUFTLElBQUksTUFBTSxPQUFPO0VBQ3BFO0VBRUYsS0FBSyxRQUFRO0NBQ2Y7Q0FFQSxVQUFVO0VBQ1IsTUFBTSxFQUFFLE9BQU8sUUFBUSxZQUFZLGdCQUFnQixLQUFLO0VBQ3hELElBQUksQ0FBQyxPQUFPO0VBRVosTUFBTSxNQUFNO0dBQ1YsT0FBTyxLQUFLLE1BQU07R0FDbEI7R0FDQTtHQUNBLEtBQUssS0FBSyxPQUFPO0dBQ2pCLE1BQU0sS0FBSyxPQUFPO0dBQ2xCLE1BQU0sS0FBSyxPQUFPO0dBQ2xCO0dBQ0E7R0FDQSxTQUFTLEtBQUs7RUFDaEI7RUFDQSxJQUFJLFNBQVMsS0FBSyxZQUFZLFVBQVUsR0FBRyxLQUFLLENBQUM7RUFDakQsS0FBSyxNQUFNO0VBRVgsS0FBSyxjQUFjO0VBQ25CLEtBQUssTUFBTSxNQUFNLGNBQWMsS0FBSyxZQUFZLFlBQVksR0FBRztFQUMvRCxLQUFLLFdBQVc7RUFFaEIsSUFBSSxDQUFDLEtBQUssYUFBYTtHQUNyQixLQUFLLGNBQWM7R0FDbkIsSUFBSSxVQUFVLEtBQUssWUFBWSxRQUFRLEdBQUc7R0FFMUMsSUFBSSxLQUFLLGFBQWEsR0FBRztJQUN2QixNQUFNLFNBQVMsS0FBSyxZQUFZLFNBQVMsS0FBSyxZQUFZLFNBQVMsR0FBRztJQUN0RSxVQUFVO0tBQUUsR0FBRyxPQUFPO0tBQUcsR0FBRyxPQUFPLEtBQUssUUFBUTtJQUFFO0dBQ3BEO0dBQ0EsS0FBSyxFQUFFLEtBQUssUUFBUSxDQUFDO0dBQ3JCLEtBQUssRUFBRSxLQUFLLFFBQVEsQ0FBQztHQUNyQixLQUFLLFNBQVMsS0FBSyxZQUFZLFFBQVEsU0FBUyxHQUFHLEdBQUcsS0FBSztHQUMzRCxLQUFLLE9BQU87R0FDWixLQUFLLGdCQUFnQixjQUFjLElBQUk7R0FFdkMsSUFBSSxLQUFLLHFCQUFxQixNQUFNLEtBQUssS0FBSyxLQUFLLGlCQUFpQjtHQUNwRSxLQUFLLG9CQUFvQjtHQUN6QjtFQUNGO0VBQ0EsS0FBSyxjQUFjO0NBQ3JCO0NBRUEsYUFBYTtFQUNYLE1BQU0sUUFBUSxLQUFLLElBQUksT0FBTztFQUM5QixNQUFNLFNBQVMsUUFBUSxNQUFNLFNBQVMsS0FBSyxNQUFNLFNBQVM7RUFDMUQsSUFBSSxXQUFXLEtBQUssT0FBTyxRQUFRO0VBRW5DLEtBQUssT0FBTyxTQUFTLFVBQVUsTUFBTSxPQUFPLENBQUM7RUFDN0MsS0FBSyxTQUFTLENBQUM7RUFDZixLQUFLLElBQUksVUFBVSxLQUFLLE1BQU0sUUFBUSxVQUFVLEtBQUssTUFBTSxTQUFTLFFBQVEsV0FBVztHQUNyRixNQUFNLFFBQVEsVUFBVSxLQUFLLE1BQU0sTUFBTSxRQUFRLENBQUMsS0FBSztHQUN2RCxLQUFLLE1BQU0sT0FBTyxLQUFLO0dBQ3ZCLEtBQUssT0FBTyxLQUFLLEtBQUs7RUFDeEI7RUFDQSxLQUFLLFdBQVcsQ0FBQyxHQUFHLEtBQUssT0FBTyxHQUFHLEtBQUssTUFBTTtDQUNoRDtDQUVBLHNCQUFzQjtFQUNwQixJQUFJLEtBQUssaUJBQWlCO0VBQzFCLEtBQUssa0JBQWtCO0VBQ3ZCLE1BQU0sT0FBTyxLQUFLLE1BQU07Q0FDMUI7Q0FFQSxlQUFlO0VBQ2IsS0FBSyxrQkFBa0I7RUFDdkIsTUFBTSxFQUFFLGFBQWEsUUFBUTtFQUM3QixJQUFJLENBQUMsS0FBSztFQUVWLE1BQU0sUUFBUSxLQUFLLE1BQU07RUFDekIsTUFBTSxXQUFXLEtBQUssYUFBYSxJQUFJO0VBQ3ZDLElBQUksT0FDRixLQUFLLGdCQUFnQixRQUFRLFdBQVcsSUFDcEM7R0FBRSxTQUFTLEtBQUs7R0FBYTtHQUFVLE9BQU8sS0FBSztFQUFVLElBQzdEO0VBRU4sSUFBSSxJQUFJLFFBQVEsS0FBSyxnQkFBZ0IsTUFBTSxLQUFLLGNBQWMsS0FBSyxnQkFBZ0I7RUFHbkYsTUFBTSxRQUFRO0dBQUUsSUFBSTtHQUFHLElBQUk7R0FBRyxJQUFJO0dBQUcsT0FBTztHQUFHLEdBQUcsWUFBWSxRQUFRLEdBQUc7RUFBRTtFQUMzRSxNQUFNLE9BQU8sSUFBSTtFQUNqQixLQUFLLE1BQU0sTUFBTSxZQUNmLGNBQWMsQ0FBQyxNQUFNLE1BQU0sY0FBYyxNQUFNLEtBQUssS0FBSyxlQUFlLE1BQU0sS0FBSyxLQUFLLGVBQzdFLE1BQU0sS0FBSyxLQUFLLGtCQUFrQixNQUFNLE1BQU07RUFFM0QsTUFBTSxRQUFRLEtBQUssU0FBUyxLQUFLLEdBQUcsYUFBYTtHQUFFLEdBQUc7R0FBVyxHQUFHLFlBQVksTUFBTSxTQUFTLE9BQU8sR0FBRztFQUFFLEVBQUU7RUFFN0csSUFBSSxJQUFJLE1BQU07R0FDWixJQUFJLE1BQU07R0FDVixNQUFNLFNBQVMsTUFBTSxZQUFZO0lBQy9CLElBQUksWUFBWSxJQUFJLEtBQUssU0FBUztJQUNsQyxNQUFNLEtBQUssSUFBSSxLQUFLLEtBQUssQ0FBQztJQUMxQixLQUFLLFdBQVcsSUFBSSxnQkFBZ0I7R0FDdEMsQ0FBQztHQUVELE1BQU0sSUFBSSxLQUFLLElBQUksTUFBTSxHQUFHLEtBQUssY0FBYyxDQUFDO0dBQ2hELE1BQU0sUUFBUSxLQUFLLGNBQWUsSUFBSSxLQUFLLFNBQVMsS0FBSyxjQUFjLEtBQU0sS0FBSyxjQUFjLElBQUksS0FBSztHQUN6RyxNQUFNLFNBQVM7SUFBRSxHQUFHO0lBQVc7SUFBRztHQUFNO0dBQ3hDLE1BQU0sSUFBSSxLQUFLLFdBQVcsUUFBUSxNQUFNLElBQUksS0FBSyxVQUFVLFFBQVEsUUFBUTtFQUM3RTtFQUVBLE1BQU0sU0FBUyxNQUFNLFlBQVksVUFBVSxLQUFLLFNBQVMsVUFBVSxJQUFJLENBQUM7Q0FDMUU7Q0FFQSxrQkFBa0I7RUFDaEIsT0FBTyxXQUFXLGlCQUFpQixLQUFLLEtBQUssQ0FBQyxDQUFDLFdBQVcsS0FBSztDQUNqRTtDQUVBLFFBQVE7RUFDTixPQUFPO0dBQUUsR0FBRyxLQUFLLEVBQUUsSUFBSTtHQUFHLEdBQUcsS0FBSyxFQUFFLElBQUk7RUFBRTtDQUM1Qzs7Ozs7Q0FNQSxjQUFjO0VBQ1osT0FBTztHQUFFLEdBQUcsS0FBSyxFQUFFLFVBQVU7R0FBRyxHQUFHLEtBQUssRUFBRSxVQUFVO0VBQUU7Q0FDeEQ7Q0FFQSxPQUFPLFNBQVM7RUFDZCxPQUFPLEtBQUssWUFBWSxPQUFPLFNBQVMsS0FBSyxHQUFHO0NBQ2xEO0NBSUEsVUFBVSxRQUFRO0VBQ2hCLE1BQU0sUUFBUSxDQUNaLENBQUMsS0FBSyxHQUFHLE9BQU8sQ0FBQyxHQUNqQixDQUFDLEtBQUssR0FBRyxPQUFPLEtBQUssS0FBSyxFQUFFLElBQUksQ0FBQyxDQUNuQztFQUNBLEtBQUssTUFBTSxDQUFDLE9BQU8sT0FBTyxPQUN4QixJQUFJLGNBQWMsU0FBUyxNQUFNLEtBQUssRUFBRTtPQUNuQyxNQUFNLFVBQVUsSUFBSSxNQUFNO0NBRW5DO0NBRUEsS0FBSyxPQUFPLFNBQVM7RUFDbkIsS0FBSyxTQUFTLEtBQUs7RUFDbkIsS0FBSyxVQUFVLEtBQUssWUFBWSxTQUFTLE9BQU8sS0FBSyxZQUFZLEdBQUcsS0FBSyxLQUFLLE9BQU8sQ0FBQztDQUN4RjtDQUVBLEtBQUssT0FBTztFQUNWLElBQUksQ0FBQyxLQUFLLE9BQU8sS0FBSyxRQUFRO0VBQzlCLE1BQU0sUUFBUSxlQUFlLEtBQUssYUFBYSxPQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssWUFBWSxNQUFNLEtBQUssR0FBRyxDQUFDO0VBQ3RHLE1BQU0sZ0JBQWdCLFNBQVMsZUFBZSxRQUFRLHdCQUF3QjtFQUM5RSxLQUFLLEtBQUssS0FBSztFQUVmLElBQUksaUJBQWlCLEtBQUssU0FBUyxhQUFhLEdBQUcsS0FBSyxVQUFVLEtBQUssQ0FBQyxFQUFFLE1BQU0sRUFBRSxlQUFlLEtBQUssQ0FBQztDQUN6RztDQUVBLE9BQU8sVUFBVTtFQUNmLE1BQU0sU0FBUyxLQUFLLFlBQVksUUFBUSxLQUFLLE1BQU0sR0FBRyxVQUFVLEtBQUssR0FBRztFQUN4RSxLQUFLLFNBQVMsS0FBSyxZQUFZLFFBQVEsUUFBUSxLQUFLLEdBQUcsQ0FBQztFQUN4RCxLQUFLLFVBQVUsTUFBTTtDQUN2QjtDQUVBLFVBQVUsT0FBTztFQUNmLE9BQU8sS0FBSyxNQUFNLE1BQU0sRUFBRSxjQUFjLHdCQUF3QjtDQUNsRTtDQUVBLFNBQVMsT0FBTyxXQUFXLE1BQU07RUFDL0IsS0FBSyxhQUFhO0VBRWxCLEtBQUssTUFBTSxTQUFTLE1BQU0sTUFBTTtHQUM5QixNQUFNLFNBQVMsTUFBTTtHQUNyQixLQUFLLGdCQUFnQixlQUFlLE1BQU07R0FDMUMsS0FBSyxpQkFBaUIsU0FBUyxDQUFDLENBQUMsU0FBUyxZQUFZO0lBQ3BELElBQUksUUFBUSxRQUFRLHdCQUF3QixHQUFHLFFBQVEsV0FBVyxTQUFTLElBQUk7U0FDMUUsSUFBSSxRQUFRLFFBQVEsZ0JBQWdCLFVBQVU7U0FDOUMsUUFBUSxXQUFXO0dBQzFCLENBQUM7RUFDSCxDQUFDO0VBQ0QsS0FBSyxhQUFhLFFBQVE7RUFDMUIsS0FBSyxhQUFhO0NBQ3BCO0NBRUEsYUFBYSxVQUFVO0VBQ3JCLE1BQU0sT0FBTyxLQUFLLE1BQU0sS0FBSztFQUM3QixNQUFNLFdBQVcsS0FBSyxRQUFRLGlCQUMzQixRQUFRLGFBQWEsS0FBSyxhQUFhLENBQUMsQ0FBQyxDQUN6QyxRQUFRLFdBQVcsS0FBSyxNQUFNLE1BQU07RUFDdkMsTUFBTSxVQUFVLEtBQUssUUFBUSxXQUFXO0VBRXhDLElBQUksS0FBSyxTQUFTLEtBQUssUUFBUSxjQUFjO0VBQzdDLEtBQUssY0FBYyxJQUFJO0VBQ3ZCLElBQUksS0FBSyxTQUFTO0dBQ2hCLEtBQUssUUFBUSxjQUFjO0dBQzNCLEtBQUssUUFBUSxTQUFTLENBQUM7RUFDekI7RUFDQSxJQUFJLEtBQUssTUFBTTtHQUNiLE1BQU0sT0FBTyxLQUFLLFFBQVE7R0FDMUIsS0FBSyxLQUFLLFNBQVMsQ0FBQztHQUNwQixJQUFJLE1BQU07SUFDUixLQUFLLEtBQUssT0FBTztJQUNqQixLQUFLLEtBQUssY0FBYyxLQUFLLFFBQVEsYUFBYSxLQUFLLEtBQUssUUFBUTtHQUN0RTtFQUNGO0VBRUEsSUFBSSxZQUFZLEtBQUssUUFBUTtHQUMzQixNQUFNLFFBQVEsS0FBSyxRQUFRLFNBQVM7R0FDcEMsYUFBYSxLQUFLLFdBQVc7R0FDN0IsS0FBSyxjQUFjLGlCQUFpQjtJQUNsQyxLQUFLLE9BQU8sY0FBYyxRQUFRLEdBQUcsU0FBUyxJQUFJLFVBQVU7R0FDOUQsR0FBRyxHQUFHO0VBQ1I7Q0FDRjs7Q0FHQSxjQUFjLE1BQU07RUFDbEIsSUFBSSxDQUFDLEtBQUssU0FBUztFQUNuQixNQUFNLFdBQVcsS0FBSztFQUN0QixLQUFLLGNBQWM7RUFDbkIsSUFBSSxDQUFDLFlBQVksYUFBYSxRQUFRLGNBQWMsU0FBUztFQUM3RCxLQUFLLFFBQVEsY0FBYyxDQUFDLENBQUMsU0FBUyxjQUFjLFVBQVUsT0FBTyxDQUFDO0VBQ3RFLEtBQUssUUFBUSxRQUNYLENBQ0U7R0FBRSxTQUFTO0dBQUcsV0FBVztFQUFxQixHQUM5QztHQUFFLFNBQVM7R0FBRyxXQUFXO0VBQU8sQ0FDbEMsR0FDQTtHQUFFLFVBQVU7R0FBSyxRQUFRO0VBQWlDLENBQzVEO0NBQ0Y7Q0FFQSxnQkFBZ0IsUUFBUTtFQUN0QixLQUFLLGVBQWU7RUFDcEIsS0FBSyxnQkFBZ0Isc0JBQXNCLE1BQU07RUFDakQsSUFBSSxLQUFLLGFBQ1AsS0FBSyxZQUFZLGFBQ2YsY0FDQSxTQUFTLEtBQUssWUFBWSxRQUFRLFlBQVksS0FBSyxZQUFZLFFBQVEsVUFDekU7Q0FFSjtDQUVBLGVBQWU7RUFDYixJQUFJLEtBQUssYUFBYSxLQUFLLFlBQVksU0FBUyxDQUFDLEtBQUssU0FBUyxLQUFLO0VBQ3BFLEtBQUssUUFBUSxTQUFTLE9BQU8sVUFBVTtHQUNyQyxJQUFJLENBQUMsT0FBTztHQUNaLE1BQU0sU0FBUyxLQUFLLFVBQVUsS0FBSyxPQUFPLEtBQUssV0FBVyxNQUFNO0dBQ2hFLE1BQU0sV0FBVztHQUNqQixJQUFJLEtBQUssVUFBVSxVQUFVLEtBQUssY0FBYyxDQUFDLEtBQUssY0FBYyxNQUFNLEtBQUssQ0FBQyxDQUFDLFlBQVksQ0FBQyxDQUFDO1FBQzFGLElBQUksQ0FBQyxRQUFRLE1BQU0sTUFBTTtFQUNoQyxDQUFDO0NBQ0g7Q0FJQSxLQUFLLFNBQVM7RUFDWixJQUFJLENBQUMsS0FBSyxPQUFPLFFBQVEsS0FBSyxRQUFRO0VBQ3RDLE1BQU0sRUFBRSxPQUFPLFFBQVEsWUFBWSxhQUFhLFNBQVMsS0FBSztFQUU5RCxLQUFLLGdCQUFnQixLQUFLLGdCQUFnQjtFQUMxQyxJQUFJLEtBQUssZ0JBQWdCLFFBQVEsS0FBSyxnQkFBZ0IsU0FBUyxLQUFLLGFBQWEsS0FBSyxDQUFDO0VBRXZGLEtBQUssWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssYUFBYSxJQUFJLFFBQVEsUUFBUSxjQUFjLElBQUksUUFBUSxNQUFNLENBQUM7RUFDekcsS0FBSyxjQUFjO0VBQ25CLEtBQUssU0FBUztFQUVkLE1BQU0sU0FBUyxLQUFLLFNBQVM7RUFDN0IsT0FBTyxnQkFBZ0IsZUFBZSxJQUFJO0VBRTFDLE9BQU8saUJBQWlCLEtBQUssQ0FBQyxDQUFDLFNBQVMsUUFBUyxJQUFJLFFBQVEsR0FBRyxLQUFLLEtBQUssUUFBUSxLQUFLLFNBQVMsRUFBRSxHQUFJO0VBQ3RHLEtBQUssU0FBUyxTQUFTLE9BQU8sTUFBTyxNQUFNLFFBQVEsTUFBTSxPQUFRO0VBQ2pFLEtBQUssZ0JBQWdCLGFBQWEsSUFBSTtFQUN0QyxJQUFJLEtBQUssYUFBYTtHQUNwQixLQUFLLFlBQVksU0FBUztHQUMxQixLQUFLLFlBQVksTUFBTSxFQUFFLGVBQWUsS0FBSyxDQUFDO0VBQ2hEO0VBQ0EsS0FBSyxhQUFhO0VBQ2xCLEtBQUssWUFBWSxDQUFDO0NBQ3BCO0NBRUEsUUFBUTtFQUNOLElBQUksQ0FBQyxLQUFLLFFBQVE7RUFDbEIsS0FBSyxTQUFTO0VBQ2QsS0FBSyxTQUFTLEtBQUssWUFBWSxFQUFFLGdCQUFnQixhQUFhO0VBQzlELEtBQUssU0FBUyxTQUFTLFlBQWEsUUFBUSxRQUFRLEtBQU07RUFDMUQsS0FBSyxnQkFBZ0IsV0FBVztFQUNoQyxJQUFJLEtBQUssYUFBYSxLQUFLLFlBQVksU0FBUztFQUNoRCxLQUFLLFVBQVUsS0FBSyxVQUFVLENBQUMsRUFBRSxNQUFNLEVBQUUsZUFBZSxLQUFLLENBQUM7RUFDOUQsS0FBSyxhQUFhO0VBQ2xCLEtBQUssWUFBWSxDQUFDLENBQUMsQ0FBQyxXQUFXO0dBQzdCLElBQUksS0FBSyxRQUFRO0dBQ2pCLEtBQUssY0FBYztHQUNuQixLQUFLLGNBQWM7RUFDckIsQ0FBQztDQUNIO0NBRUEsWUFBWSxJQUFJO0VBQ2QsSUFBSSxjQUFjLFNBQVM7R0FDekIsS0FBSyxhQUFhLEtBQUssRUFBRTtHQUN6QixPQUFPLFFBQVEsUUFBUTtFQUN6QjtFQUNBLE9BQU8sS0FBSyxhQUFhLFVBQVUsSUFBSSxXQUFXO0NBQ3BEO0NBSUEsaUJBQWlCLFVBQVU7RUFDekIsSUFBSSxLQUFLLFVBQVUsQ0FBQyxLQUFLLE9BQU8sTUFBTSxXQUFXLEtBQUssS0FBSyxNQUFNLFNBQVMsR0FBRztFQUM3RSxLQUFLLFVBQVU7R0FBRSxJQUFJLE1BQU07R0FBVyxHQUFHLE1BQU07R0FBUyxHQUFHLE1BQU07R0FBUyxPQUFPO0VBQU07Q0FDekY7Q0FFQSxpQkFBaUIsVUFBVTtFQUN6QixNQUFNLFVBQVUsS0FBSztFQUNyQixJQUFJLENBQUMsV0FBVyxNQUFNLGNBQWMsUUFBUSxJQUFJO0VBRWhELElBQUksQ0FBQyxRQUFRLE9BQU87R0FDbEIsSUFBSSxLQUFLLE1BQU0sTUFBTSxVQUFVLFFBQVEsR0FBRyxNQUFNLFVBQVUsUUFBUSxDQUFDLElBQUksZ0JBQWdCO0dBQ3ZGLFFBQVEsUUFBUTtHQUNoQixRQUFRLElBQUksTUFBTTtHQUNsQixRQUFRLElBQUksTUFBTTtHQUNsQixRQUFRLFFBQVEsS0FBSyxNQUFNO0dBQzNCLEtBQUssRUFBRSxLQUFLO0dBQ1osS0FBSyxFQUFFLEtBQUs7R0FDWixLQUFLLE1BQU0sa0JBQWtCLFFBQVEsRUFBRTtHQUN2QyxLQUFLLGdCQUFnQixpQkFBaUIsSUFBSTtFQUM1QztFQUVBLE1BQU0sT0FBTyxLQUFLLFlBQVksS0FBSyxRQUFRLE9BQU8sTUFBTSxVQUFVLFFBQVEsR0FBRyxNQUFNLFVBQVUsUUFBUSxHQUFHLEtBQUssR0FBRztFQUNoSCxLQUFLLEVBQUUsSUFBSSxLQUFLLENBQUM7RUFDakIsSUFBSSxLQUFLLE1BQU0sUUFBVyxLQUFLLEVBQUUsSUFBSSxLQUFLLENBQUM7Q0FDN0M7Q0FFQSxlQUFlLFVBQVU7RUFDdkIsTUFBTSxVQUFVLEtBQUs7RUFDckIsSUFBSSxDQUFDLFdBQVcsTUFBTSxjQUFjLFFBQVEsSUFBSTtFQUNoRCxLQUFLLFVBQVU7RUFDZixJQUFJLENBQUMsUUFBUSxPQUFPO0VBRXBCLEtBQUssZ0JBQWdCLGVBQWU7RUFFcEMsS0FBSyxnQkFBZ0I7RUFDckIsaUJBQWtCLEtBQUssZ0JBQWdCLE9BQVEsQ0FBQztFQUNoRCxNQUFNLFdBQVcsY0FBYyxVQUFVO0dBQUUsR0FBRztHQUFHLEdBQUc7RUFBRSxJQUFJO0dBQUUsR0FBRyxLQUFLLEVBQUUsWUFBWTtHQUFHLEdBQUcsS0FBSyxFQUFFLFlBQVk7RUFBRTtFQUM3RyxLQUFLLE9BQU8sUUFBUTtDQUN0Qjs7Q0FHQSxXQUFXLFVBQVU7RUFDbkIsSUFBSSxLQUFLLFVBQVUsQ0FBQyxLQUFLLE9BQU8sS0FBSyxJQUFJLE1BQU0sTUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLE1BQU0sR0FBRztFQUNsRixNQUFNLFFBQVEsTUFBTSxjQUFjLElBQUksTUFBTSxTQUFTLEtBQUssTUFBTTtFQUNoRSxNQUFNLFVBQVUsS0FBSyxNQUFNO0VBQzNCLE1BQU0sT0FBTyxLQUFLLFlBQVksS0FBSyxTQUFTLENBQUMsT0FBTyxHQUFHLEtBQUssR0FBRztFQUMvRCxJQUFJLEtBQUssTUFBTSxRQUFRLE1BQU0sS0FBSyxLQUFLLFFBQVEsT0FBTyxRQUFRLEdBQUc7RUFFakUsTUFBTSxlQUFlO0VBQ3JCLEtBQUssRUFBRSxLQUFLO0VBQ1osS0FBSyxFQUFFLEtBQUs7RUFDWixLQUFLLEVBQUUsSUFBSSxLQUFLLENBQUM7RUFDakIsSUFBSSxLQUFLLE1BQU0sUUFBVyxLQUFLLEVBQUUsSUFBSSxLQUFLLENBQUM7RUFDM0MsYUFBYSxLQUFLLFVBQVU7RUFDNUIsS0FBSyxhQUFhLGlCQUFpQixLQUFLLE9BQU87R0FBRSxHQUFHO0dBQUcsR0FBRztFQUFFLENBQUMsR0FBRyxZQUFZO0NBQzlFO0NBRUEsa0JBQWtCLFVBQVU7RUFDMUIsSUFBSSxDQUFDLEtBQUssZUFBZTtFQUN6QixNQUFNLGVBQWU7RUFDckIsTUFBTSxnQkFBZ0I7Q0FDeEI7Q0FFQSxXQUFXLFVBQVU7RUFDbkIsTUFBTSxTQUFTLE1BQU07RUFDckIsSUFBSSxPQUFPLFFBQVEsNkJBQTZCLEdBQUc7R0FDakQsS0FBSyxnQkFBZ0IsQ0FBQyxLQUFLLFlBQVk7R0FDdkMsT0FBTyxLQUFLLGFBQWE7RUFDM0I7RUFDQSxJQUFJLE9BQU8sUUFBUSxxQkFBcUIsR0FBRyxPQUFPLEtBQUssS0FBSyxFQUFFO0VBQzlELElBQUksT0FBTyxRQUFRLHFCQUFxQixHQUFHLE9BQU8sS0FBSyxLQUFLLENBQUM7RUFDN0QsSUFBSSxPQUFPLFFBQVEsc0JBQXNCLEdBQUcsT0FBTyxLQUFLLE1BQU07RUFDOUQsSUFBSSxDQUFDLEtBQUssS0FBSztFQUVmLE1BQU0sT0FBTyxPQUFPLFFBQVEscUJBQXFCO0VBQ2pELE1BQU0sVUFBVSxPQUFPLEtBQUssU0FBUyxRQUFRLElBQUksSUFBSTtFQUVyRCxJQUFJLEtBQUssUUFBUTtHQUVmLElBQUksS0FBSyxNQUFNLFNBQVMsTUFBTSxLQUFLLFlBQVksS0FBSyxhQUFhLEtBQUssTUFBTTtHQUM1RTtFQUNGO0VBQ0EsSUFBSSxVQUFVLEdBQUc7RUFFakIsTUFBTSxRQUFRLEtBQUssT0FBTyxPQUFPO0VBQ2pDLElBQUksVUFBVSxLQUFLLFlBQVk7R0FFN0IsTUFBTSxlQUFlO0dBQ3JCLEtBQUssS0FBSyxPQUFPLE9BQU87R0FDeEI7RUFDRjtFQUNBLE1BQU0sbUJBQW1CLE9BQU8sUUFBUSx1QkFBdUI7RUFDL0QsSUFBSSxrQkFBa0I7R0FFcEIsS0FBSyxXQUFXLEtBQUs7SUFDbkIsS0FBSyxpQkFBaUIsUUFBUTtJQUM5QixRQUFRLEtBQUssY0FBYyxtQkFBbUI7SUFDOUMsT0FBTyxpQkFBaUIsYUFBYSxZQUFZO0dBQ25ELENBQUM7R0FDRDtFQUNGO0VBQ0EsSUFBSSxLQUFLLE9BQU8sUUFBUSxPQUFPLFFBQVEsOEJBQThCLEdBQUc7R0FFdEUsTUFBTSxVQUFVLEtBQUssWUFBWSxlQUFlLE9BQU8sS0FBSyxNQUFNLEdBQUcsS0FBSyxHQUFHO0dBQzdFLEtBQUssS0FBSyxTQUFTLEtBQUssTUFBTSxTQUFTLFVBQVUsT0FBTztFQUMxRDtDQUNGO0NBRUEsYUFBYSxVQUFVO0VBQ3JCLElBQUksTUFBTSxRQUFRLFlBQVksS0FBSyxRQUFRO0dBQ3pDLE1BQU0sZUFBZTtHQUNyQixLQUFLLE1BQU07R0FDWDtFQUNGO0VBQ0EsSUFBSSxLQUFLLFVBQVUsQ0FBQyxLQUFLLE9BQU8sTUFBTSxVQUFVLE1BQU0sV0FBVyxNQUFNLFNBQVM7RUFFaEYsSUFBSSxNQUFNLE9BQU8sUUFBUSx5QkFBeUIsR0FBRztFQUdyRCxJQUFJLENBRFUsS0FBSyxZQUFZLE1BQU0sS0FBSyxHQUNqQyxNQUFNLE1BQU0sUUFBUSxVQUFVLE1BQU0sUUFBUSxRQUFRO0dBQzNELE1BQU0sZUFBZTtHQUNyQixLQUFLLE1BQU0sTUFBTSxRQUFRLFNBQVMsSUFBSSxLQUFLLElBQUksUUFBUSxLQUFLLEtBQUssVUFBVTtHQUMzRTtFQUNGO0VBQ0EsTUFBTSxRQUFRLEtBQUssWUFBWSxLQUFLLEtBQUssR0FBRyxDQUFDLENBQUMsTUFBTTtFQUNwRCxJQUFJLENBQUMsT0FBTztFQUNaLE1BQU0sZUFBZTtFQUNyQixLQUFLLEtBQUssS0FBSztDQUNqQjs7Q0FHQSxJQUFJLFlBQVk7RUFDZCxNQUFNLFVBQVUsS0FBSyxRQUFRLGFBQWEsU0FBUyxlQUFlLEtBQUssUUFBUSxTQUFTO0VBQ3hGLE9BQU8sV0FBVyxPQUFPLFFBQVEsU0FBUyxhQUFhLFVBQVU7Q0FDbkU7O0NBR0EsWUFBWSxVQUFVO0VBQ3BCLE1BQU0sVUFBVSxNQUFNLE9BQU8sVUFBVSx1QkFBdUI7RUFDOUQsSUFBSSxDQUFDLFdBQVcsS0FBSyxTQUFTLFNBQVMsQ0FBQyxLQUFLLEtBQUs7RUFDbEQsTUFBTSxVQUFVLEtBQUssU0FBUyxRQUFRLFFBQVEsUUFBUSxxQkFBcUIsQ0FBQztFQUM1RSxJQUFJLFdBQVcsS0FBSyxLQUFLLE9BQU8sT0FBTyxNQUFNLEtBQUssWUFBWSxLQUFLLFdBQVcsU0FBUyxRQUFRLFFBQVEsWUFBWTtDQUNySDtDQUVBLGlCQUFpQixVQUFVO0VBQ3pCLE1BQU0sUUFBUSxLQUFLLE1BQU0sV0FBVyxTQUFTLFNBQVMsTUFBTSxVQUFVLEtBQUssU0FBUyxNQUFNLE1BQU0sQ0FBQztFQUNqRyxJQUFJLFFBQVEsR0FBRztFQUNmLElBQUksQ0FBQyxLQUFLLEtBQUs7R0FDYixLQUFLLG9CQUFvQjtHQUN6QjtFQUNGO0VBQ0EsS0FBSyxNQUFNO0VBQ1gsS0FBSyxLQUFLLEtBQUs7Q0FDakI7QUFDRjtBQUVBLElBQUksQ0FBQyxlQUFlLElBQUksa0JBQWtCLEdBQ3hDLGVBQWUsT0FBTyxvQkFBb0IsZUFBZSIsIm5hbWVzIjpbXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvZW50cnlwb2ludHMvZ2FsbGVyeS5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcbiAqIEdhbGxlcmlhIGFuaW1hdGEgPGFuaW1hdGVkLWdhbGxlcnk+IChzZWN0aW9ucy9nYWxsZXJ5LmxpcXVpZCk6IGRpc3Bvc2l6aW9uaSAzRCBjb24gdHJhc2NpbmFtZW50byxcbiAqIG1vbGxlIGRpIE1vdGlvbiwgdGFzdGllcmEsIHRyYWNrcGFkIGUgYXBlcnR1cmEgZGVsbCdlbGVtZW50by4gVW5hIGRpc3Bvc2l6aW9uZSBwZXIgZW50cnlwb2ludFxuICogKGdhbGxlcnktPG5vbWU+LmpzKSwgaW1wb3J0YXRhIGluIG1vZG8gZGluYW1pY287IHNvdHRvIGkgNzUwcHggcHXDsiB2YWxlcm5lIHVuJ2FsdHJhLlxuICogU2VuemEgSlMgw6ggdW4gY2Fyb3NlbGxvIGNvbiBzY3JvbGwtc25hcDsgY29uIG1vdmltZW50byByaWRvdHRvIGdsaSBzcG9zdGFtZW50aSBzb25vIGltbWVkaWF0aS5cbiAqL1xuXG5pbXBvcnQgeyBmcmFtZSB9IGZyb20gJ21vdGlvbic7XG5pbXBvcnQgeyBub3JtYWxpemVJbmRleCB9IGZyb20gJ0Avc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcyc7XG5pbXBvcnQgeyBTcHJpbmdWYWx1ZSB9IGZyb20gJ0Avc2NyaXB0cy9zcHJpbmctdmFsdWUuanMnO1xuaW1wb3J0IHsgcHJldmVudFRvdWNoRmxpbmcgfSBmcm9tICdAL3NjcmlwdHMvdG91Y2gtZmxpbmcuanMnO1xuXG4vLyBQZXJjb3JzaSBsZXR0ZXJhbGk6IFZpdGUgcmlzb2x2ZSBnbGkgaW1wb3J0IGRpbmFtaWNpIHNvbG8gc2UgaWwgbm9tZSBkZWwgZmlsZSDDqCBzY3JpdHRvIHBlciBpbnRlcm9cbmNvbnN0IEFSUkFOR0VNRU5UUyA9IHtcbiAgbGlzdDogKCkgPT4gaW1wb3J0KCcuL2dhbGxlcnktbGlzdC5qcycpLFxuICBncmlkOiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1ncmlkLmpzJyksXG4gIGNvdmVyZmxvdzogKCkgPT4gaW1wb3J0KCcuL2dhbGxlcnktY292ZXJmbG93LmpzJyksXG4gIHN0YWNrOiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1zdGFjay5qcycpLFxuICBiYXJyZWw6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LWJhcnJlbC5qcycpLFxuICByaW5nOiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1yaW5nLmpzJyksXG4gIGhlbGl4OiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1oZWxpeC5qcycpLFxuICBzcGhlcmU6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LXNwaGVyZS5qcycpLFxufTtcblxuY29uc3QgcmVkdWNlZE1vdGlvbiA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKScpO1xuLy8gU290dG8gdmFsZSBcIkRpc3Bvc2l6aW9uZSBzdSBtb2JpbGVcIiAoYnJlYWtwb2ludCBtZCwgY29tZSBsJ2FsdGV6emEgZGVsbGEgc2NlbmEpXG5jb25zdCBXSURFX1FVRVJZID0gJyhtaW4td2lkdGg6IDc1MHB4KSc7XG5jb25zdCBTUFJJTkcgPSB7IHN0aWZmbmVzczogMjYwLCBkYW1waW5nOiAzNCwgcmVzdERlbHRhOiAwLjAwMSwgcmVzdFNwZWVkOiAwLjAxIH07XG5jb25zdCBPUEVOX1NQUklORyA9IHsgc3RpZmZuZXNzOiAzMjAsIGRhbXBpbmc6IDM2LCByZXN0RGVsdGE6IDAuMDAxIH07XG5jb25zdCBEUkFHX1RIUkVTSE9MRCA9IDY7IC8vIHB4IHByaW1hIGNoZSB1biBjbGljIGRpdmVudGkgdW4gdHJhc2NpbmFtZW50b1xuY29uc3QgV0hFRUxfU0VUVExFID0gMTQwOyAvLyBtcyBkb3BvIGwndWx0aW1vIGV2ZW50byB3aGVlbCBwcmltYSBkaSBhbGxpbmVhcmUgbCdlbGVtZW50byBwacO5IHZpY2lub1xuY29uc3QgRElNX1dIRU5fT1BFTiA9IDAuODU7IC8vIHF1YW50byBzaSBhdHRlbnVhbm8gZ2xpIGFsdHJpIGVsZW1lbnRpIG1lbnRyZSB1bm8gw6ggYXBlcnRvXG5jb25zdCBCQVNFX1BPU0UgPSB7IHg6IDAsIHk6IDAsIHo6IDAsIHJ4OiAwLCByeTogMCwgcno6IDAsIHNjYWxlOiAxLCBvcGFjaXR5OiAxIH07XG5jb25zdCBGT0NVU0FCTEUgPSAnYVtocmVmXSwgYnV0dG9uLCBpbnB1dCwgc2VsZWN0LCB0ZXh0YXJlYSc7XG5cbmNvbnN0IG1peCA9IChmcm9tLCB0bywgcHJvZ3Jlc3MpID0+IGZyb20gKyAodG8gLSBmcm9tKSAqIHByb2dyZXNzO1xuXG5mdW5jdGlvbiBtaXhQb3NlKGZyb20sIHRvLCBwcm9ncmVzcykge1xuICBjb25zdCBwb3NlID0ge307XG4gIGZvciAoY29uc3Qga2V5IGluIEJBU0VfUE9TRSkgcG9zZVtrZXldID0gbWl4KGZyb21ba2V5XSwgdG9ba2V5XSwgcHJvZ3Jlc3MpO1xuICByZXR1cm4gcG9zZTtcbn1cblxuZnVuY3Rpb24gYXBwbHlQb3NlKGVsZW1lbnQsIHBvc2UpIHtcbiAgZWxlbWVudC5zdHlsZS50cmFuc2Zvcm0gPVxuICAgIGB0cmFuc2xhdGUzZCgke3Bvc2UueH1weCwgJHtwb3NlLnl9cHgsICR7cG9zZS56fXB4KSBgICtcbiAgICBgcm90YXRlWSgke3Bvc2Uucnl9ZGVnKSByb3RhdGVYKCR7cG9zZS5yeH1kZWcpIHJvdGF0ZVooJHtwb3NlLnJ6fWRlZykgc2NhbGUoJHtwb3NlLnNjYWxlfSlgO1xuICBlbGVtZW50LnN0eWxlLm9wYWNpdHkgPSBwb3NlLm9wYWNpdHk7XG4gIGVsZW1lbnQuc3R5bGUudmlzaWJpbGl0eSA9IHBvc2Uub3BhY2l0eSA8IDAuMDEgPyAnaGlkZGVuJyA6ICcnO1xufVxuXG4vKiogQ29waWEgZGVjb3JhdGl2YSAoZ3JpZ2xpYSByaXBldHV0YSwgY2ljbG8pOiBjbGljY2FiaWxlIG1hIG5vbiByYWdnaXVuZ2liaWxlIGRhIHRhc3RpZXJhLiAqL1xuZnVuY3Rpb24gbWFrZUNsb25lKGl0ZW0pIHtcbiAgY29uc3QgY2xvbmUgPSBpdGVtLmNsb25lTm9kZSh0cnVlKTtcbiAgZm9yIChjb25zdCBhdHRyaWJ1dGUgb2YgQXJyYXkuZnJvbShjbG9uZS5hdHRyaWJ1dGVzKSkge1xuICAgIGlmIChhdHRyaWJ1dGUubmFtZS5zdGFydHNXaXRoKCdkYXRhLXNob3BpZnknKSkgY2xvbmUucmVtb3ZlQXR0cmlidXRlKGF0dHJpYnV0ZS5uYW1lKTtcbiAgfVxuICBjbG9uZS5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtYWN0aXZlJyk7XG4gIGNsb25lLnNldEF0dHJpYnV0ZSgnYXJpYS1oaWRkZW4nLCAndHJ1ZScpO1xuICAvLyBMbyBzdGFuZGFyZCBldmVudCBzaG9waWZ5OnByb2R1Y3Q6dmlldyB2YWxlIHBlciBsYSBjYXJkIG9yaWdpbmFsZSwgbm9uIHBlciBsZSBjb3BpZVxuICBjbG9uZS5xdWVyeVNlbGVjdG9yQWxsKCdzLXZpZXctZXZlbnQnKS5mb3JFYWNoKChldmVudCkgPT4gZXZlbnQucmVwbGFjZVdpdGgoLi4uZXZlbnQuY2hpbGROb2RlcykpO1xuICBjbG9uZS5xdWVyeVNlbGVjdG9yQWxsKCdbaWRdJykuZm9yRWFjaCgobm9kZSkgPT4gbm9kZS5yZW1vdmVBdHRyaWJ1dGUoJ2lkJykpO1xuICBjbG9uZS5xdWVyeVNlbGVjdG9yQWxsKEZPQ1VTQUJMRSkuZm9yRWFjaCgoY29udHJvbCkgPT4gKGNvbnRyb2wudGFiSW5kZXggPSAtMSkpO1xuICAvLyBDb2xvcmkgZGVsbGUgY2FyZCBwcm9kb3R0bzogbGUgY29waWUgbm9uIGRldm9ubyBjb25kaXZpZGVyZSBpbCBncnVwcG8gZGkgcmFkaW8gZGVsbCdvcmlnaW5hbGVcbiAgY2xvbmUucXVlcnlTZWxlY3RvckFsbCgnaW5wdXQnKS5mb3JFYWNoKChpbnB1dCkgPT4ge1xuICAgIGlucHV0LmRpc2FibGVkID0gdHJ1ZTtcbiAgICBpbnB1dC5yZW1vdmVBdHRyaWJ1dGUoJ25hbWUnKTtcbiAgfSk7XG4gIGNsb25lLnF1ZXJ5U2VsZWN0b3JBbGwoJ3ZpZGVvJykuZm9yRWFjaCgodmlkZW8pID0+IHtcbiAgICB2aWRlby5yZW1vdmVBdHRyaWJ1dGUoJ2F1dG9wbGF5Jyk7XG4gICAgdmlkZW8uY29udHJvbHMgPSBmYWxzZTtcbiAgfSk7XG4gIHJldHVybiBjbG9uZTtcbn1cblxuY2xhc3MgQW5pbWF0ZWRHYWxsZXJ5IGV4dGVuZHMgSFRNTEVsZW1lbnQge1xuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLnN0YWdlID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LXN0YWdlXScpO1xuICAgIHRoaXMucGxhbmUgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktcGxhbmVdJyk7XG4gICAgdGhpcy5pdGVtcyA9IEFycmF5LmZyb20odGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1nYWxsZXJ5LWl0ZW1dJykpO1xuICAgIGNvbnN0IGNvbmZpZ1NjcmlwdCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS1jb25maWddJyk7XG4gICAgaWYgKCF0aGlzLnN0YWdlIHx8ICF0aGlzLnBsYW5lIHx8ICFjb25maWdTY3JpcHQgfHwgdGhpcy5pdGVtcy5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIHRoaXMuY29uZmlnID0gSlNPTi5wYXJzZShjb25maWdTY3JpcHQudGV4dENvbnRlbnQpO1xuICAgIHRoaXMuYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG5cbiAgICBjb25zdCB7IGFycmFuZ2VtZW50LCBhcnJhbmdlbWVudE1vYmlsZSB9ID0gdGhpcy5jb25maWc7XG4gICAgaWYgKGFycmFuZ2VtZW50TW9iaWxlICYmIGFycmFuZ2VtZW50TW9iaWxlICE9PSBhcnJhbmdlbWVudCkge1xuICAgICAgdGhpcy53aWRlUXVlcnkgPSB3aW5kb3cubWF0Y2hNZWRpYShXSURFX1FVRVJZKTtcbiAgICAgIHRoaXMud2lkZVF1ZXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHRoaXMubG9hZEFycmFuZ2VtZW50KCksIHsgc2lnbmFsOiB0aGlzLmFib3J0LnNpZ25hbCB9KTtcbiAgICB9XG4gICAgdGhpcy5sb2FkQXJyYW5nZW1lbnQoKTtcbiAgfVxuXG4gIC8qKiBJbXBvcnRhIGxhIGRpc3Bvc2l6aW9uZSBkZWxsYSBsYXJnaGV6emEgYXR0dWFsZTsgYWxsYSBwcmltYSBhdnZpYSBsYSBnYWxsZXJpYSwgcG9pIGxhIHNvc3RpdHVpc2NlLiAqL1xuICBsb2FkQXJyYW5nZW1lbnQoKSB7XG4gICAgY29uc3Qgc2lnbmFsID0gdGhpcy5hYm9ydC5zaWduYWw7XG4gICAgY29uc3Qgd2FudGVkID0gdGhpcy53aWRlUXVlcnkgJiYgIXRoaXMud2lkZVF1ZXJ5Lm1hdGNoZXMgPyB0aGlzLmNvbmZpZy5hcnJhbmdlbWVudE1vYmlsZSA6IHRoaXMuY29uZmlnLmFycmFuZ2VtZW50O1xuICAgIGNvbnN0IG5hbWUgPSB3YW50ZWQgaW4gQVJSQU5HRU1FTlRTID8gd2FudGVkIDogJ2xpc3QnO1xuICAgIGlmIChuYW1lID09PSB0aGlzLmFycmFuZ2VtZW50TmFtZSkgcmV0dXJuO1xuICAgIHRoaXMuYXJyYW5nZW1lbnROYW1lID0gbmFtZTtcblxuICAgIEFSUkFOR0VNRU5UU1tuYW1lXSgpLnRoZW4oKHsgZGVmYXVsdDogYXJyYW5nZW1lbnQgfSkgPT4ge1xuICAgICAgLy8gU2VjdGlvbiByaW1vc3NhIG8gcmljYXJpY2F0YSBkYWwgdGhlbWUgZWRpdG9yLCBvIGxhcmdoZXp6YSBjYW1iaWF0YSBkaSBudW92bywgbmVsIGZyYXR0ZW1wb1xuICAgICAgaWYgKHNpZ25hbC5hYm9ydGVkIHx8IG5hbWUgIT09IHRoaXMuYXJyYW5nZW1lbnROYW1lKSByZXR1cm47XG4gICAgICBjb25zdCBvcHRpb25zID0gdGhpcy5jb25maWcub3B0aW9uc1tuYW1lXSA/PyB7fTtcbiAgICAgIGlmICh0aGlzLmFycmFuZ2VtZW50KSB0aGlzLnN3aXRjaEFycmFuZ2VtZW50KGFycmFuZ2VtZW50LCBvcHRpb25zKTtcbiAgICAgIGVsc2UgdGhpcy5pbml0KGFycmFuZ2VtZW50LCBvcHRpb25zLCBzaWduYWwpO1xuICAgIH0pO1xuICB9XG5cbiAgLyoqIEZpbmVzdHJhIGNoZSBhdHRyYXZlcnNhIGkgNzUwcHg6IHJpcGFydGUgZGFsbCdlbGVtZW50byBpbiBwcmltbyBwaWFubyBjb24gbGEgbnVvdmEgZGlzcG9zaXppb25lLiAqL1xuICBzd2l0Y2hBcnJhbmdlbWVudChhcnJhbmdlbWVudCwgb3B0aW9ucykge1xuICAgIHRoaXMudS5zdG9wKCk7XG4gICAgdGhpcy52LnN0b3AoKTtcbiAgICB0aGlzLnBvaW50ZXIgPSBudWxsO1xuICAgIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWRyYWdnaW5nJyk7XG4gICAgaWYgKHRoaXMub3BlbkVsZW1lbnQgIT09IG51bGwpIHtcbiAgICAgIHRoaXMuZWxlbWVudHNbdGhpcy5vcGVuRWxlbWVudF0/LnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1vcGVuZWQnKTtcbiAgICAgIHRoaXMuZWxlbWVudHMuZm9yRWFjaCgoZWxlbWVudCkgPT4gKGVsZW1lbnQuaW5lcnQgPSBmYWxzZSkpO1xuICAgICAgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtb3BlbicpO1xuICAgICAgaWYgKHRoaXMuY2xvc2VCdXR0b24pIHRoaXMuY2xvc2VCdXR0b24uaGlkZGVuID0gdHJ1ZTtcbiAgICAgIHRoaXMuaXNPcGVuID0gZmFsc2U7XG4gICAgICB0aGlzLm9wZW5FbGVtZW50ID0gbnVsbDtcbiAgICAgIHRoaXMub3BlblByb2dyZXNzLmp1bXAoMCk7XG4gICAgICB0aGlzLnVwZGF0ZVZpZGVvcygpO1xuICAgIH1cbiAgICB0aGlzLmNsb25lcy5mb3JFYWNoKChjbG9uZSkgPT4gY2xvbmUucmVtb3ZlKCkpO1xuICAgIHRoaXMuY2xvbmVzID0gW107XG4gICAgdGhpcy5lbGVtZW50cyA9IHRoaXMuaXRlbXM7XG4gICAgdGhpcy5hcnJhbmdlbWVudCA9IGFycmFuZ2VtZW50O1xuICAgIHRoaXMub3B0aW9ucyA9IG9wdGlvbnM7XG4gICAgdGhpcy5pbml0aWFsaXplZCA9IGZhbHNlO1xuICAgIHRoaXMubWVhc3VyZSgpO1xuICB9XG5cbiAgaW5pdChhcnJhbmdlbWVudCwgb3B0aW9ucywgc2lnbmFsKSB7XG4gICAgdGhpcy5hcnJhbmdlbWVudCA9IGFycmFuZ2VtZW50O1xuICAgIHRoaXMub3B0aW9ucyA9IG9wdGlvbnM7XG4gICAgdGhpcy5lbGVtZW50cyA9IHRoaXMuaXRlbXM7XG4gICAgdGhpcy5jbG9uZXMgPSBbXTtcbiAgICB0aGlzLnZpZGVvcyA9IHRoaXMuaXRlbXMubWFwKChpdGVtKSA9PiBpdGVtLnF1ZXJ5U2VsZWN0b3IoJ3ZpZGVvJykpO1xuICAgIHRoaXMudmlkZW9zLmZvckVhY2goKHZpZGVvKSA9PiB2aWRlbyAmJiAodmlkZW8uY29udHJvbHMgPSBmYWxzZSkpO1xuICAgIHRoaXMuaW5pdGlhbGl6ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmZvY3VzSW5kZXggPSAwO1xuICAgIHRoaXMub3BlbkVsZW1lbnQgPSBudWxsOyAvLyBpbmRpY2UgaW4gdGhpcy5lbGVtZW50cyBkZWxsJ2VsZW1lbnRvIGFwZXJ0byAobyBpbiBjaGl1c3VyYSlcbiAgICB0aGlzLmlzT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuaW5WaWV3ID0gZmFsc2U7XG5cbiAgICAvLyBQYXVzYSBkZWkgdmlkZW8gKFdDQUcgMi4yLjIpLCB1bmljYSBwZXIgbGEgZ2FsbGVyaWFcbiAgICB0aGlzLnZpZGVvVG9nZ2xlID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LXZpZGVvLXRvZ2dsZV0nKTtcbiAgICB0aGlzLnNldFZpZGVvc1BhdXNlZChyZWR1Y2VkTW90aW9uLm1hdGNoZXMpO1xuXG4gICAgdGhpcy5jbG9zZUJ1dHRvbiA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS1jbG9zZV0nKTtcbiAgICB0aGlzLmNvdW50ZXIgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktY291bnRlcl0nKTtcbiAgICB0aGlzLnN0YXR1cyA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS1zdGF0dXNdJyk7XG4gICAgLy8gU29sbyBjb24gaSB0ZXN0aSBzb3R0byBsYSBnYWxsZXJpYTogbW9zdHJhbm8gcXVlbGxpIGRlbGwnZWxlbWVudG8gaW4gcHJpbW8gcGlhbm9cbiAgICB0aGlzLmRldGFpbHMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktZGV0YWlsc10nKTtcbiAgICB0aGlzLmNhcHRpb24gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktY2FwdGlvbl0nKTtcbiAgICB0aGlzLmxpbmsgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktbGlua10nKTtcblxuICAgIHRoaXMudSA9IG5ldyBTcHJpbmdWYWx1ZSgwLCB0aGlzLnJlcXVlc3RSZW5kZXIpO1xuICAgIHRoaXMudiA9IG5ldyBTcHJpbmdWYWx1ZSgwLCB0aGlzLnJlcXVlc3RSZW5kZXIpO1xuICAgIHRoaXMub3BlblByb2dyZXNzID0gbmV3IFNwcmluZ1ZhbHVlKDAsIHRoaXMucmVxdWVzdFJlbmRlcik7XG5cbiAgICB0aGlzLnN0YWdlLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5vblBvaW50ZXJEb3duLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnN0YWdlLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgdGhpcy5vblBvaW50ZXJNb3ZlLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnN0YWdlLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHRoaXMub25Qb2ludGVyVXAsIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuc3RhZ2UuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIHRoaXMub25Qb2ludGVyVXAsIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuc3RhZ2UuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ3N0YXJ0JywgKGV2ZW50KSA9PiBldmVudC5wcmV2ZW50RGVmYXVsdCgpLCB7IHNpZ25hbCB9KTtcbiAgICAvLyBDaHJvbWUgQW5kcm9pZDogc2VuemEsIGlsIHByaW1vIHRvY2NvIHN1IHVuYSBjYXJkIGRvcG8gdW5vIHN3aXBlIHZlbG9jZSBub24gZGl2ZW50YSB1biBjbGljXG4gICAgcHJldmVudFRvdWNoRmxpbmcodGhpcy5zdGFnZSwgKCkgPT4gQm9vbGVhbih0aGlzLnBvaW50ZXI/Lm1vdmVkKSwgc2lnbmFsKTtcbiAgICB0aGlzLnN0YWdlLmFkZEV2ZW50TGlzdGVuZXIoJ3doZWVsJywgdGhpcy5vbldoZWVsLCB7IHBhc3NpdmU6IGZhbHNlLCBzaWduYWwgfSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25DbGlja0NhcHR1cmUsIHsgY2FwdHVyZTogdHJ1ZSwgc2lnbmFsIH0pO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2ssIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJvdmVyJywgdGhpcy5vbkludGVudCwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdmb2N1c2luJywgdGhpcy5vbkludGVudCwgeyBzaWduYWwgfSk7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignc2hvcGlmeTpibG9jazpzZWxlY3QnLCB0aGlzLm9uQmxvY2tTZWxlY3QsIHsgc2lnbmFsIH0pO1xuXG4gICAgLy8gTWlzdXJlIHNvbG8gZGFsbGUgZW50cnkgZGVsIFJlc2l6ZU9ic2VydmVyLCBtYWkgbGV0dGUgYWxsJ2F2dmlvIG7DqSBjb24gb2Zmc2V0V2lkdGg6IG5pZW50ZSBsYXlvdXRcbiAgICAvLyBmb3J6YXRvLiBJbCBwcmltbyBlbGVtZW50byBkw6AgbGEgbWlzdXJhIGRpIHR1dHRpLlxuICAgIHRoaXMuc2l6ZSA9IHsgd2lkdGg6IDAsIGhlaWdodDogMCwgc3RhZ2VXaWR0aDogMCwgc3RhZ2VIZWlnaHQ6IDAgfTtcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyID0gbmV3IFJlc2l6ZU9ic2VydmVyKHRoaXMub25SZXNpemUpO1xuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLnN0YWdlKTtcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyLm9ic2VydmUodGhpcy5pdGVtc1swXSk7XG4gICAgdGhpcy5pbnRlcnNlY3Rpb25PYnNlcnZlciA9IG5ldyBJbnRlcnNlY3Rpb25PYnNlcnZlcigoW2VudHJ5XSkgPT4ge1xuICAgICAgdGhpcy5pblZpZXcgPSBlbnRyeS5pc0ludGVyc2VjdGluZztcbiAgICAgIHRoaXMudXBkYXRlVmlkZW9zKCk7XG4gICAgfSk7XG4gICAgdGhpcy5pbnRlcnNlY3Rpb25PYnNlcnZlci5vYnNlcnZlKHRoaXMpO1xuICB9XG5cbiAgZGlzY29ubmVjdGVkQ2FsbGJhY2soKSB7XG4gICAgdGhpcy5hYm9ydD8uYWJvcnQoKTtcbiAgICBbdGhpcy51LCB0aGlzLnYsIHRoaXMub3BlblByb2dyZXNzXS5mb3JFYWNoKCh2YWx1ZSkgPT4gdmFsdWU/LnN0b3AoKSk7XG4gICAgdGhpcy5yZXNpemVPYnNlcnZlcj8uZGlzY29ubmVjdCgpO1xuICAgIHRoaXMuaW50ZXJzZWN0aW9uT2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcbiAgICBjbGVhclRpbWVvdXQodGhpcy53aGVlbFRpbWVyKTtcbiAgICBjbGVhclRpbWVvdXQodGhpcy5zdGF0dXNUaW1lcik7XG4gICAgdGhpcy5jbG9uZXM/LmZvckVhY2goKGNsb25lKSA9PiBjbG9uZS5yZW1vdmUoKSk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gTWlzdXJlIGUgcmVzYSAqL1xuXG4gIC8qKiBBcnJpdmFubyBzb2xvIGxlIGVudHJ5IGNhbWJpYXRlLiBBcnJvdG9uZGF0ZSBjb21lIG9mZnNldFdpZHRoL2NsaWVudFdpZHRoIChsYSBzY2VuYSBub24gaGEgYm9yZGkgbsOpIHBhZGRpbmcpLiAqL1xuICBvblJlc2l6ZSA9IChlbnRyaWVzKSA9PiB7XG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBlbnRyaWVzKSB7XG4gICAgICBpZiAoZW50cnkudGFyZ2V0ID09PSB0aGlzLnN0YWdlKSB7XG4gICAgICAgIGNvbnN0IGJveCA9IGVudHJ5LmNvbnRlbnRCb3hTaXplPy5bMF07XG4gICAgICAgIHRoaXMuc2l6ZS5zdGFnZVdpZHRoID0gYm94ID8gTWF0aC5yb3VuZChib3guaW5saW5lU2l6ZSkgOiB0aGlzLnN0YWdlLmNsaWVudFdpZHRoO1xuICAgICAgICB0aGlzLnNpemUuc3RhZ2VIZWlnaHQgPSBib3ggPyBNYXRoLnJvdW5kKGJveC5ibG9ja1NpemUpIDogdGhpcy5zdGFnZS5jbGllbnRIZWlnaHQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBib3ggPSBlbnRyeS5ib3JkZXJCb3hTaXplPy5bMF07XG4gICAgICAgIHRoaXMuc2l6ZS53aWR0aCA9IGJveCA/IE1hdGgucm91bmQoYm94LmlubGluZVNpemUpIDogZW50cnkudGFyZ2V0Lm9mZnNldFdpZHRoO1xuICAgICAgICB0aGlzLnNpemUuaGVpZ2h0ID0gYm94ID8gTWF0aC5yb3VuZChib3guYmxvY2tTaXplKSA6IGVudHJ5LnRhcmdldC5vZmZzZXRIZWlnaHQ7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMubWVhc3VyZSgpO1xuICB9O1xuXG4gIG1lYXN1cmUoKSB7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0LCBzdGFnZVdpZHRoLCBzdGFnZUhlaWdodCB9ID0gdGhpcy5zaXplO1xuICAgIGlmICghd2lkdGgpIHJldHVybjsgLy8gc2VjdGlvbiBuYXNjb3N0YTogcmlwcm92YSBpbCBSZXNpemVPYnNlcnZlciBxdWFuZG8gZGl2ZW50YSB2aXNpYmlsZVxuXG4gICAgY29uc3QgY3R4ID0ge1xuICAgICAgY291bnQ6IHRoaXMuaXRlbXMubGVuZ3RoLFxuICAgICAgd2lkdGgsXG4gICAgICBoZWlnaHQsXG4gICAgICBnYXA6IHRoaXMuY29uZmlnLmdhcCxcbiAgICAgIHJvb206IHRoaXMuY29uZmlnLnJvb20sXG4gICAgICBsb29wOiB0aGlzLmNvbmZpZy5sb29wLFxuICAgICAgc3RhZ2VXaWR0aCxcbiAgICAgIHN0YWdlSGVpZ2h0LFxuICAgICAgb3B0aW9uczogdGhpcy5vcHRpb25zLFxuICAgIH07XG4gICAgY3R4LmxheW91dCA9IHRoaXMuYXJyYW5nZW1lbnQucHJlcGFyZT8uKGN0eCkgPz8ge307XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgLy8gUHJvc3BldHRpdmEgcmlsZXR0YSBzb2xvIGFsbGEgcHJvc3NpbWEgYXBlcnR1cmE6IGdldENvbXB1dGVkU3R5bGUgZm9yemVyZWJiZSBpbCByaWNhbGNvbG8gZGVnbGkgc3RpbGlcbiAgICB0aGlzLnBlcnNwZWN0aXZlID0gbnVsbDtcbiAgICB0aGlzLnN0YWdlLnN0eWxlLnRvdWNoQWN0aW9uID0gdGhpcy5hcnJhbmdlbWVudC50b3VjaEFjdGlvbihjdHgpO1xuICAgIHRoaXMuc3luY0Nsb25lcygpO1xuXG4gICAgaWYgKCF0aGlzLmluaXRpYWxpemVkKSB7XG4gICAgICB0aGlzLmluaXRpYWxpemVkID0gdHJ1ZTtcbiAgICAgIGxldCBpbml0aWFsID0gdGhpcy5hcnJhbmdlbWVudC5pbml0aWFsKGN0eCk7XG4gICAgICAvLyBDYW1iaW8gZGkgZGlzcG9zaXppb25lOiByZXN0YSBpbiBwcmltbyBwaWFubyBsbyBzdGVzc28gZWxlbWVudG9cbiAgICAgIGlmICh0aGlzLmZvY3VzSW5kZXggPiAwKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuYXJyYW5nZW1lbnQuc3RhdGVGb3IodGhpcy5mb2N1c0luZGV4LCBpbml0aWFsLCBjdHgpO1xuICAgICAgICBpbml0aWFsID0geyB1OiB0YXJnZXQudSwgdjogdGFyZ2V0LnYgPz8gaW5pdGlhbC52IH07XG4gICAgICB9XG4gICAgICB0aGlzLnUuanVtcChpbml0aWFsLnUpO1xuICAgICAgdGhpcy52Lmp1bXAoaW5pdGlhbC52KTtcbiAgICAgIHRoaXMuc2V0Rm9jdXModGhpcy5hcnJhbmdlbWVudC5mb2N1c09mKGluaXRpYWwsIGN0eCksIGZhbHNlKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB0aGlzLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1yZWFkeScsIHRydWUpO1xuICAgICAgLy8gQmxvY2NvIHNlbGV6aW9uYXRvIG5lbCB0aGVtZSBlZGl0b3IgcHJpbWEgZGVsbGEgcHJpbWEgbWlzdXJhXG4gICAgICBpZiAodGhpcy5wZW5kaW5nQmxvY2tJbmRleCAhPSBudWxsKSB0aGlzLmdvVG8odGhpcy5wZW5kaW5nQmxvY2tJbmRleCk7XG4gICAgICB0aGlzLnBlbmRpbmdCbG9ja0luZGV4ID0gbnVsbDtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5yZXF1ZXN0UmVuZGVyKCk7XG4gIH1cblxuICBzeW5jQ2xvbmVzKCkge1xuICAgIGNvbnN0IGNlbGxzID0gdGhpcy5jdHgubGF5b3V0LmNlbGxzO1xuICAgIGNvbnN0IG5lZWRlZCA9IGNlbGxzID8gY2VsbHMubGVuZ3RoIC0gdGhpcy5pdGVtcy5sZW5ndGggOiAwO1xuICAgIGlmIChuZWVkZWQgPT09IHRoaXMuY2xvbmVzLmxlbmd0aCkgcmV0dXJuO1xuXG4gICAgdGhpcy5jbG9uZXMuZm9yRWFjaCgoY2xvbmUpID0+IGNsb25lLnJlbW92ZSgpKTtcbiAgICB0aGlzLmNsb25lcyA9IFtdO1xuICAgIGZvciAobGV0IGVsZW1lbnQgPSB0aGlzLml0ZW1zLmxlbmd0aDsgZWxlbWVudCA8IHRoaXMuaXRlbXMubGVuZ3RoICsgbmVlZGVkOyBlbGVtZW50KyspIHtcbiAgICAgIGNvbnN0IGNsb25lID0gbWFrZUNsb25lKHRoaXMuaXRlbXNbY2VsbHNbZWxlbWVudF0uaXRlbV0pO1xuICAgICAgdGhpcy5wbGFuZS5hcHBlbmQoY2xvbmUpO1xuICAgICAgdGhpcy5jbG9uZXMucHVzaChjbG9uZSk7XG4gICAgfVxuICAgIHRoaXMuZWxlbWVudHMgPSBbLi4udGhpcy5pdGVtcywgLi4udGhpcy5jbG9uZXNdO1xuICB9XG5cbiAgcmVxdWVzdFJlbmRlciA9ICgpID0+IHtcbiAgICBpZiAodGhpcy5yZW5kZXJTY2hlZHVsZWQpIHJldHVybjtcbiAgICB0aGlzLnJlbmRlclNjaGVkdWxlZCA9IHRydWU7XG4gICAgZnJhbWUucmVuZGVyKHRoaXMucmVuZGVyKTtcbiAgfTtcblxuICByZW5kZXIgPSAoKSA9PiB7XG4gICAgdGhpcy5yZW5kZXJTY2hlZHVsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB7IGFycmFuZ2VtZW50LCBjdHggfSA9IHRoaXM7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcblxuICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZSgpO1xuICAgIGNvbnN0IHByb2dyZXNzID0gdGhpcy5vcGVuUHJvZ3Jlc3MuZ2V0KCk7XG4gICAgY3R4Lm9wZW4gPVxuICAgICAgdGhpcy5vcGVuRWxlbWVudCAhPT0gbnVsbCAmJiBwcm9ncmVzcyA+IDBcbiAgICAgICAgPyB7IGVsZW1lbnQ6IHRoaXMub3BlbkVsZW1lbnQsIHByb2dyZXNzLCBzY2FsZTogdGhpcy5vcGVuU2NhbGUgfVxuICAgICAgICA6IG51bGw7XG4gICAgLy8gTGV0dHVyYSBwcmltYSBkZWxsZSBzY3JpdHR1cmUgZGkgcXVlc3RhIHJlc2FcbiAgICBpZiAoY3R4Lm9wZW4gJiYgdGhpcy5wZXJzcGVjdGl2ZSA9PT0gbnVsbCkgdGhpcy5wZXJzcGVjdGl2ZSA9IHRoaXMucmVhZFBlcnNwZWN0aXZlKCk7XG5cbiAgICAvLyBMYSByb3RhemlvbmUgZGVsbGEgY2FtZXJhIHNpIGFubnVsbGEgbWVudHJlIHVuIGVsZW1lbnRvIHNpIGFwcmVcbiAgICBjb25zdCBwbGFuZSA9IHsgcng6IDAsIHJ5OiAwLCByejogMCwgcGl2b3Q6IDAsIC4uLmFycmFuZ2VtZW50LnBsYW5lPy4oY3R4KSB9O1xuICAgIGNvbnN0IGtlZXAgPSAxIC0gcHJvZ3Jlc3M7XG4gICAgdGhpcy5wbGFuZS5zdHlsZS50cmFuc2Zvcm0gPVxuICAgICAgYHRyYW5zbGF0ZVooJHstcGxhbmUucGl2b3R9cHgpIHJvdGF0ZVgoJHtwbGFuZS5yeCAqIGtlZXB9ZGVnKSByb3RhdGVZKCR7cGxhbmUucnkgKiBrZWVwfWRlZykgYCArXG4gICAgICBgcm90YXRlWigke3BsYW5lLnJ6ICoga2VlcH1kZWcpIHRyYW5zbGF0ZVooJHtwbGFuZS5waXZvdH1weClgO1xuXG4gICAgY29uc3QgcG9zZXMgPSB0aGlzLmVsZW1lbnRzLm1hcCgoXywgZWxlbWVudCkgPT4gKHsgLi4uQkFTRV9QT1NFLCAuLi5hcnJhbmdlbWVudC5wbGFjZShlbGVtZW50LCBzdGF0ZSwgY3R4KSB9KSk7XG5cbiAgICBpZiAoY3R4Lm9wZW4pIHtcbiAgICAgIGxldCB0b3AgPSAwO1xuICAgICAgcG9zZXMuZm9yRWFjaCgocG9zZSwgZWxlbWVudCkgPT4ge1xuICAgICAgICBpZiAoZWxlbWVudCA9PT0gY3R4Lm9wZW4uZWxlbWVudCkgcmV0dXJuO1xuICAgICAgICB0b3AgPSBNYXRoLm1heCh0b3AsIHBvc2Uueik7XG4gICAgICAgIHBvc2Uub3BhY2l0eSAqPSAxIC0gRElNX1dIRU5fT1BFTiAqIHByb2dyZXNzO1xuICAgICAgfSk7XG4gICAgICAvLyBEYXZhbnRpIGEgdHV0dGkgZ2xpIGFsdHJpOyBsYSBzY2FsYSBjb21wZW5zYSBsJ2luZ3JhbmRpbWVudG8gcHJvc3BldHRpY28gZG92dXRvIGEgelxuICAgICAgY29uc3QgeiA9IE1hdGgubWluKHRvcCArIDEsIHRoaXMucGVyc3BlY3RpdmUgLyAyKTtcbiAgICAgIGNvbnN0IHNjYWxlID0gdGhpcy5wZXJzcGVjdGl2ZSA/IChjdHgub3Blbi5zY2FsZSAqICh0aGlzLnBlcnNwZWN0aXZlIC0geikpIC8gdGhpcy5wZXJzcGVjdGl2ZSA6IGN0eC5vcGVuLnNjYWxlO1xuICAgICAgY29uc3QgdGFyZ2V0ID0geyAuLi5CQVNFX1BPU0UsIHosIHNjYWxlIH07XG4gICAgICBwb3Nlc1tjdHgub3Blbi5lbGVtZW50XSA9IG1peFBvc2UocG9zZXNbY3R4Lm9wZW4uZWxlbWVudF0sIHRhcmdldCwgcHJvZ3Jlc3MpO1xuICAgIH1cblxuICAgIHBvc2VzLmZvckVhY2goKHBvc2UsIGVsZW1lbnQpID0+IGFwcGx5UG9zZSh0aGlzLmVsZW1lbnRzW2VsZW1lbnRdLCBwb3NlKSk7XG4gIH07XG5cbiAgcmVhZFBlcnNwZWN0aXZlKCkge1xuICAgIHJldHVybiBwYXJzZUZsb2F0KGdldENvbXB1dGVkU3R5bGUodGhpcy5zdGFnZSkucGVyc3BlY3RpdmUpIHx8IDA7XG4gIH1cblxuICBzdGF0ZSgpIHtcbiAgICByZXR1cm4geyB1OiB0aGlzLnUuZ2V0KCksIHY6IHRoaXMudi5nZXQoKSB9O1xuICB9XG5cbiAgLyoqXG4gICAqIERlc3RpbmF6aW9uZSBkZWxsZSBtb2xsZTogbGEgbmF2aWdhemlvbmUgcGFydGUgZGEgcXVpLCBub24gZGFsbGEgcG9zaXppb25lIGludGVybWVkaWEsIGNoZSBuZWxsYSBwaWxhXG4gICAqIGNvbiBjaWNsbyBwdcOyIGNhZGVyZSBvbHRyZSBpbCBwdW50byBkaSBnaXVuemlvbmUgZSBmYXJlIGlsIGdpcm8gbHVuZ28uIFBpw7kgY2xpYyByYXBpZGkgc2kgc29tbWFuby5cbiAgICovXG4gIHRhcmdldFN0YXRlKCkge1xuICAgIHJldHVybiB7IHU6IHRoaXMudS5nZXRUYXJnZXQoKSwgdjogdGhpcy52LmdldFRhcmdldCgpIH07XG4gIH1cblxuICBpdGVtT2YoZWxlbWVudCkge1xuICAgIHJldHVybiB0aGlzLmFycmFuZ2VtZW50Lml0ZW1PZihlbGVtZW50LCB0aGlzLmN0eCk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gTmF2aWdhemlvbmUgKi9cblxuICBhbmltYXRlVG8odGFyZ2V0KSB7XG4gICAgY29uc3QgcGFpcnMgPSBbXG4gICAgICBbdGhpcy51LCB0YXJnZXQudV0sXG4gICAgICBbdGhpcy52LCB0YXJnZXQudiA/PyB0aGlzLnYuZ2V0KCldLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBbdmFsdWUsIHRvXSBvZiBwYWlycykge1xuICAgICAgaWYgKHJlZHVjZWRNb3Rpb24ubWF0Y2hlcykgdmFsdWUuanVtcCh0byk7XG4gICAgICBlbHNlIHZhbHVlLmFuaW1hdGVUbyh0bywgU1BSSU5HKTtcbiAgICB9XG4gIH1cblxuICBnb1RvKGluZGV4LCBlbGVtZW50KSB7XG4gICAgdGhpcy5zZXRGb2N1cyhpbmRleCk7XG4gICAgdGhpcy5hbmltYXRlVG8odGhpcy5hcnJhbmdlbWVudC5zdGF0ZUZvcihpbmRleCwgdGhpcy50YXJnZXRTdGF0ZSgpLCB0aGlzLmN0eCwgZWxlbWVudCkpO1xuICB9XG5cbiAgc3RlcChkZWx0YSkge1xuICAgIGlmICghdGhpcy5jdHggfHwgdGhpcy5pc09wZW4pIHJldHVybjtcbiAgICBjb25zdCBpbmRleCA9IG5vcm1hbGl6ZUluZGV4KHRoaXMuZm9jdXNJbmRleCArIGRlbHRhLCB0aGlzLmN0eC5jb3VudCwgdGhpcy5hcnJhbmdlbWVudC5sb29wcyh0aGlzLmN0eCkpO1xuICAgIGNvbnN0IGtleWJvYXJkRm9jdXMgPSBkb2N1bWVudC5hY3RpdmVFbGVtZW50Py5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LWNvbnRyb2xdJyk7XG4gICAgdGhpcy5nb1RvKGluZGV4KTtcbiAgICAvLyBEYSB0YXN0aWVyYSBpbCBmb2N1cyBzZWd1ZSBsJ2VsZW1lbnRvIGluIHByaW1vIHBpYW5vXG4gICAgaWYgKGtleWJvYXJkRm9jdXMgJiYgdGhpcy5jb250YWlucyhrZXlib2FyZEZvY3VzKSkgdGhpcy5jb250cm9sT2YoaW5kZXgpPy5mb2N1cyh7IHByZXZlbnRTY3JvbGw6IHRydWUgfSk7XG4gIH1cblxuICBzZXR0bGUodmVsb2NpdHkpIHtcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmFycmFuZ2VtZW50LnJlbGVhc2UodGhpcy5zdGF0ZSgpLCB2ZWxvY2l0eSwgdGhpcy5jdHgpO1xuICAgIHRoaXMuc2V0Rm9jdXModGhpcy5hcnJhbmdlbWVudC5mb2N1c09mKHRhcmdldCwgdGhpcy5jdHgpKTtcbiAgICB0aGlzLmFuaW1hdGVUbyh0YXJnZXQpO1xuICB9XG5cbiAgY29udHJvbE9mKGluZGV4KSB7XG4gICAgcmV0dXJuIHRoaXMuaXRlbXNbaW5kZXhdPy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWNvbnRyb2xdJyk7XG4gIH1cblxuICBzZXRGb2N1cyhpbmRleCwgYW5ub3VuY2UgPSB0cnVlKSB7XG4gICAgdGhpcy5mb2N1c0luZGV4ID0gaW5kZXg7XG4gICAgLy8gRGEgdGFzdGllcmEgc2kgcmFnZ2l1bmdlIHNvbG8gbCdlbGVtZW50byBpbiBwcmltbyBwaWFub1xuICAgIHRoaXMuaXRlbXMuZm9yRWFjaCgoaXRlbSwgaSkgPT4ge1xuICAgICAgY29uc3QgYWN0aXZlID0gaSA9PT0gaW5kZXg7XG4gICAgICBpdGVtLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1hY3RpdmUnLCBhY3RpdmUpO1xuICAgICAgaXRlbS5xdWVyeVNlbGVjdG9yQWxsKEZPQ1VTQUJMRSkuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgICAgICBpZiAoZWxlbWVudC5tYXRjaGVzKCdbZGF0YS1nYWxsZXJ5LWNvbnRyb2xdJykpIGVsZW1lbnQudGFiSW5kZXggPSBhY3RpdmUgPyAwIDogLTE7XG4gICAgICAgIGVsc2UgaWYgKGFjdGl2ZSkgZWxlbWVudC5yZW1vdmVBdHRyaWJ1dGUoJ3RhYmluZGV4Jyk7XG4gICAgICAgIGVsc2UgZWxlbWVudC50YWJJbmRleCA9IC0xO1xuICAgICAgfSk7XG4gICAgfSk7XG4gICAgdGhpcy51cGRhdGVTdGF0dXMoYW5ub3VuY2UpO1xuICAgIHRoaXMudXBkYXRlVmlkZW9zKCk7XG4gIH1cblxuICB1cGRhdGVTdGF0dXMoYW5ub3VuY2UpIHtcbiAgICBjb25zdCBpdGVtID0gdGhpcy5pdGVtc1t0aGlzLmZvY3VzSW5kZXhdO1xuICAgIGNvbnN0IHBvc2l0aW9uID0gdGhpcy5kYXRhc2V0LnBvc2l0aW9uVGVtcGxhdGVcbiAgICAgIC5yZXBsYWNlKCdbY3VycmVudF0nLCB0aGlzLmZvY3VzSW5kZXggKyAxKVxuICAgICAgLnJlcGxhY2UoJ1t0b3RhbF0nLCB0aGlzLml0ZW1zLmxlbmd0aCk7XG4gICAgY29uc3QgY2FwdGlvbiA9IGl0ZW0uZGF0YXNldC5jYXB0aW9uID8/ICcnO1xuXG4gICAgaWYgKHRoaXMuY291bnRlcikgdGhpcy5jb3VudGVyLnRleHRDb250ZW50ID0gcG9zaXRpb247XG4gICAgdGhpcy5yZXZlYWxEZXRhaWxzKGl0ZW0pO1xuICAgIGlmICh0aGlzLmNhcHRpb24pIHtcbiAgICAgIHRoaXMuY2FwdGlvbi50ZXh0Q29udGVudCA9IGNhcHRpb247XG4gICAgICB0aGlzLmNhcHRpb24uaGlkZGVuID0gIWNhcHRpb247XG4gICAgfVxuICAgIGlmICh0aGlzLmxpbmspIHtcbiAgICAgIGNvbnN0IGhyZWYgPSBpdGVtLmRhdGFzZXQubGluaztcbiAgICAgIHRoaXMubGluay5oaWRkZW4gPSAhaHJlZjtcbiAgICAgIGlmIChocmVmKSB7XG4gICAgICAgIHRoaXMubGluay5ocmVmID0gaHJlZjtcbiAgICAgICAgdGhpcy5saW5rLnRleHRDb250ZW50ID0gaXRlbS5kYXRhc2V0LmxpbmtMYWJlbCB8fCB0aGlzLmxpbmsuZGF0YXNldC5kZWZhdWx0TGFiZWw7XG4gICAgICB9XG4gICAgfVxuICAgIC8vIEFubnVuY2lvIHNvbG8gcXVhbmRvIGxvIHNwb3N0YW1lbnRvIHNpIMOoIGZlcm1hdG9cbiAgICBpZiAoYW5ub3VuY2UgJiYgdGhpcy5zdGF0dXMpIHtcbiAgICAgIGNvbnN0IGxhYmVsID0gaXRlbS5kYXRhc2V0LmxhYmVsIHx8IGNhcHRpb247XG4gICAgICBjbGVhclRpbWVvdXQodGhpcy5zdGF0dXNUaW1lcik7XG4gICAgICB0aGlzLnN0YXR1c1RpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIHRoaXMuc3RhdHVzLnRleHRDb250ZW50ID0gbGFiZWwgPyBgJHtwb3NpdGlvbn06ICR7bGFiZWx9YCA6IHBvc2l0aW9uO1xuICAgICAgfSwgMzAwKTtcbiAgICB9XG4gIH1cblxuICAvKiogVGVzdGkgc290dG8gbGEgZ2FsbGVyaWE6IGVudHJhbm8gc29sbyBxdWFuZG8gY2FtYmlhIGwnZWxlbWVudG8sIG5vbiBhbCBwcmltbyByZW5kZXJpbmcuICovXG4gIHJldmVhbERldGFpbHMoaXRlbSkge1xuICAgIGlmICghdGhpcy5kZXRhaWxzKSByZXR1cm47XG4gICAgY29uc3QgcHJldmlvdXMgPSB0aGlzLmRldGFpbHNJdGVtO1xuICAgIHRoaXMuZGV0YWlsc0l0ZW0gPSBpdGVtO1xuICAgIGlmICghcHJldmlvdXMgfHwgcHJldmlvdXMgPT09IGl0ZW0gfHwgcmVkdWNlZE1vdGlvbi5tYXRjaGVzKSByZXR1cm47XG4gICAgdGhpcy5kZXRhaWxzLmdldEFuaW1hdGlvbnMoKS5mb3JFYWNoKChhbmltYXRpb24pID0+IGFuaW1hdGlvbi5jYW5jZWwoKSk7XG4gICAgdGhpcy5kZXRhaWxzLmFuaW1hdGUoXG4gICAgICBbXG4gICAgICAgIHsgb3BhY2l0eTogMCwgdHJhbnNmb3JtOiAndHJhbnNsYXRlWSgwLjVyZW0pJyB9LFxuICAgICAgICB7IG9wYWNpdHk6IDEsIHRyYW5zZm9ybTogJ25vbmUnIH0sXG4gICAgICBdLFxuICAgICAgeyBkdXJhdGlvbjogNDAwLCBlYXNpbmc6ICdjdWJpYy1iZXppZXIoMC4yMiwgMSwgMC4zNiwgMSknIH0sXG4gICAgKTtcbiAgfVxuXG4gIHNldFZpZGVvc1BhdXNlZChwYXVzZWQpIHtcbiAgICB0aGlzLnZpZGVvc1BhdXNlZCA9IHBhdXNlZDtcbiAgICB0aGlzLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS12aWRlb3MtcGF1c2VkJywgcGF1c2VkKTtcbiAgICBpZiAodGhpcy52aWRlb1RvZ2dsZSkge1xuICAgICAgdGhpcy52aWRlb1RvZ2dsZS5zZXRBdHRyaWJ1dGUoXG4gICAgICAgICdhcmlhLWxhYmVsJyxcbiAgICAgICAgcGF1c2VkID8gdGhpcy52aWRlb1RvZ2dsZS5kYXRhc2V0LmxhYmVsUGxheSA6IHRoaXMudmlkZW9Ub2dnbGUuZGF0YXNldC5sYWJlbFBhdXNlLFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGVWaWRlb3MoKSB7XG4gICAgaWYgKHRoaXMudmlkZW9Ub2dnbGUpIHRoaXMudmlkZW9Ub2dnbGUuaGlkZGVuID0gIXRoaXMudmlkZW9zPy5bdGhpcy5mb2N1c0luZGV4XTtcbiAgICB0aGlzLnZpZGVvcz8uZm9yRWFjaCgodmlkZW8sIGluZGV4KSA9PiB7XG4gICAgICBpZiAoIXZpZGVvKSByZXR1cm47XG4gICAgICBjb25zdCBvcGVuZWQgPSB0aGlzLmlzT3BlbiAmJiB0aGlzLml0ZW1PZih0aGlzLm9wZW5FbGVtZW50KSA9PT0gaW5kZXg7XG4gICAgICB2aWRlby5jb250cm9scyA9IG9wZW5lZDtcbiAgICAgIGlmICh0aGlzLmluVmlldyAmJiBpbmRleCA9PT0gdGhpcy5mb2N1c0luZGV4ICYmICF0aGlzLnZpZGVvc1BhdXNlZCkgdmlkZW8ucGxheSgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgIGVsc2UgaWYgKCFvcGVuZWQpIHZpZGVvLnBhdXNlKCk7XG4gICAgfSk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gQXBlcnR1cmEgZWxlbWVudG8gKi9cblxuICBvcGVuKGVsZW1lbnQpIHtcbiAgICBpZiAoIXRoaXMuY29uZmlnLm9wZW4gfHwgdGhpcy5pc09wZW4pIHJldHVybjtcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQsIHN0YWdlV2lkdGgsIHN0YWdlSGVpZ2h0LCByb29tIH0gPSB0aGlzLmN0eDtcbiAgICAvLyBMZXR0YSBwcmltYSBkaSBvZ25pIHNjcml0dHVyYSAoc3RpbGkgYW5jb3JhIHZhbGlkaSBkYWxsJ3VsdGltbyBmb3RvZ3JhbW1hKVxuICAgIHRoaXMucGVyc3BlY3RpdmUgPz89IHRoaXMucmVhZFBlcnNwZWN0aXZlKCk7XG4gICAgaWYgKHRoaXMub3BlbkVsZW1lbnQgIT09IG51bGwgJiYgdGhpcy5vcGVuRWxlbWVudCAhPT0gZWxlbWVudCkgdGhpcy5vcGVuUHJvZ3Jlc3MuanVtcCgwKTtcblxuICAgIHRoaXMub3BlblNjYWxlID0gTWF0aC5tYXgoMSwgTWF0aC5taW4oKHN0YWdlV2lkdGggLSAyICogcm9vbSkgLyB3aWR0aCwgKHN0YWdlSGVpZ2h0IC0gMiAqIHJvb20pIC8gaGVpZ2h0KSk7XG4gICAgdGhpcy5vcGVuRWxlbWVudCA9IGVsZW1lbnQ7XG4gICAgdGhpcy5pc09wZW4gPSB0cnVlO1xuXG4gICAgY29uc3Qgb3BlbmVkID0gdGhpcy5lbGVtZW50c1tlbGVtZW50XTtcbiAgICBvcGVuZWQudG9nZ2xlQXR0cmlidXRlKCdkYXRhLW9wZW5lZCcsIHRydWUpO1xuICAgIC8vIHNyY3NldCBzY2VnbGllIGxhIHZhcmlhbnRlIGFkYXR0YSBhbGxhIGRpbWVuc2lvbmUgaW5ncmFuZGl0YVxuICAgIG9wZW5lZC5xdWVyeVNlbGVjdG9yQWxsKCdpbWcnKS5mb3JFYWNoKChpbWcpID0+IChpbWcuc2l6ZXMgPSBgJHtNYXRoLmNlaWwod2lkdGggKiB0aGlzLm9wZW5TY2FsZSl9cHhgKSk7XG4gICAgdGhpcy5lbGVtZW50cy5mb3JFYWNoKChvdGhlciwgZSkgPT4gKG90aGVyLmluZXJ0ID0gZSAhPT0gZWxlbWVudCkpO1xuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLW9wZW4nLCB0cnVlKTtcbiAgICBpZiAodGhpcy5jbG9zZUJ1dHRvbikge1xuICAgICAgdGhpcy5jbG9zZUJ1dHRvbi5oaWRkZW4gPSBmYWxzZTtcbiAgICAgIHRoaXMuY2xvc2VCdXR0b24uZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVZpZGVvcygpO1xuICAgIHRoaXMuYW5pbWF0ZU9wZW4oMSk7XG4gIH1cblxuICBjbG9zZSgpIHtcbiAgICBpZiAoIXRoaXMuaXNPcGVuKSByZXR1cm47XG4gICAgdGhpcy5pc09wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmVsZW1lbnRzW3RoaXMub3BlbkVsZW1lbnRdPy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtb3BlbmVkJyk7XG4gICAgdGhpcy5lbGVtZW50cy5mb3JFYWNoKChlbGVtZW50KSA9PiAoZWxlbWVudC5pbmVydCA9IGZhbHNlKSk7XG4gICAgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtb3BlbicpO1xuICAgIGlmICh0aGlzLmNsb3NlQnV0dG9uKSB0aGlzLmNsb3NlQnV0dG9uLmhpZGRlbiA9IHRydWU7XG4gICAgdGhpcy5jb250cm9sT2YodGhpcy5mb2N1c0luZGV4KT8uZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xuICAgIHRoaXMudXBkYXRlVmlkZW9zKCk7XG4gICAgdGhpcy5hbmltYXRlT3BlbigwKS50aGVuKCgpID0+IHtcbiAgICAgIGlmICh0aGlzLmlzT3BlbikgcmV0dXJuO1xuICAgICAgdGhpcy5vcGVuRWxlbWVudCA9IG51bGw7XG4gICAgICB0aGlzLnJlcXVlc3RSZW5kZXIoKTtcbiAgICB9KTtcbiAgfVxuXG4gIGFuaW1hdGVPcGVuKHRvKSB7XG4gICAgaWYgKHJlZHVjZWRNb3Rpb24ubWF0Y2hlcykge1xuICAgICAgdGhpcy5vcGVuUHJvZ3Jlc3MuanVtcCh0byk7XG4gICAgICByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKCk7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLm9wZW5Qcm9ncmVzcy5hbmltYXRlVG8odG8sIE9QRU5fU1BSSU5HKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEV2ZW50aSAqL1xuXG4gIG9uUG9pbnRlckRvd24gPSAoZXZlbnQpID0+IHtcbiAgICBpZiAodGhpcy5pc09wZW4gfHwgIXRoaXMuY3R4IHx8IGV2ZW50LmJ1dHRvbiAhPT0gMCB8fCB0aGlzLml0ZW1zLmxlbmd0aCA8IDIpIHJldHVybjtcbiAgICB0aGlzLnBvaW50ZXIgPSB7IGlkOiBldmVudC5wb2ludGVySWQsIHg6IGV2ZW50LmNsaWVudFgsIHk6IGV2ZW50LmNsaWVudFksIG1vdmVkOiBmYWxzZSB9O1xuICB9O1xuXG4gIG9uUG9pbnRlck1vdmUgPSAoZXZlbnQpID0+IHtcbiAgICBjb25zdCBwb2ludGVyID0gdGhpcy5wb2ludGVyO1xuICAgIGlmICghcG9pbnRlciB8fCBldmVudC5wb2ludGVySWQgIT09IHBvaW50ZXIuaWQpIHJldHVybjtcblxuICAgIGlmICghcG9pbnRlci5tb3ZlZCkge1xuICAgICAgaWYgKE1hdGguaHlwb3QoZXZlbnQuY2xpZW50WCAtIHBvaW50ZXIueCwgZXZlbnQuY2xpZW50WSAtIHBvaW50ZXIueSkgPCBEUkFHX1RIUkVTSE9MRCkgcmV0dXJuO1xuICAgICAgcG9pbnRlci5tb3ZlZCA9IHRydWU7XG4gICAgICBwb2ludGVyLnggPSBldmVudC5jbGllbnRYO1xuICAgICAgcG9pbnRlci55ID0gZXZlbnQuY2xpZW50WTtcbiAgICAgIHBvaW50ZXIuc3RhcnQgPSB0aGlzLnN0YXRlKCk7XG4gICAgICB0aGlzLnUuc3RvcCgpO1xuICAgICAgdGhpcy52LnN0b3AoKTtcbiAgICAgIHRoaXMuc3RhZ2Uuc2V0UG9pbnRlckNhcHR1cmUocG9pbnRlci5pZCk7XG4gICAgICB0aGlzLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1kcmFnZ2luZycsIHRydWUpO1xuICAgIH1cblxuICAgIGNvbnN0IG5leHQgPSB0aGlzLmFycmFuZ2VtZW50LmRyYWcocG9pbnRlci5zdGFydCwgZXZlbnQuY2xpZW50WCAtIHBvaW50ZXIueCwgZXZlbnQuY2xpZW50WSAtIHBvaW50ZXIueSwgdGhpcy5jdHgpO1xuICAgIHRoaXMudS5zZXQobmV4dC51KTtcbiAgICBpZiAobmV4dC52ICE9PSB1bmRlZmluZWQpIHRoaXMudi5zZXQobmV4dC52KTtcbiAgfTtcblxuICBvblBvaW50ZXJVcCA9IChldmVudCkgPT4ge1xuICAgIGNvbnN0IHBvaW50ZXIgPSB0aGlzLnBvaW50ZXI7XG4gICAgaWYgKCFwb2ludGVyIHx8IGV2ZW50LnBvaW50ZXJJZCAhPT0gcG9pbnRlci5pZCkgcmV0dXJuO1xuICAgIHRoaXMucG9pbnRlciA9IG51bGw7XG4gICAgaWYgKCFwb2ludGVyLm1vdmVkKSByZXR1cm47XG5cbiAgICB0aGlzLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1kcmFnZ2luZycpO1xuICAgIC8vIElsIGNsaWMgY2hlIHNlZ3VlIGlsIHJpbGFzY2lvIG5vbiBkZXZlIGFwcmlyZSBuw6kgc2VndWlyZSBsaW5rXG4gICAgdGhpcy5zdXBwcmVzc0NsaWNrID0gdHJ1ZTtcbiAgICBzZXRUaW1lb3V0KCgpID0+ICh0aGlzLnN1cHByZXNzQ2xpY2sgPSBmYWxzZSksIDApO1xuICAgIGNvbnN0IHZlbG9jaXR5ID0gcmVkdWNlZE1vdGlvbi5tYXRjaGVzID8geyB1OiAwLCB2OiAwIH0gOiB7IHU6IHRoaXMudS5nZXRWZWxvY2l0eSgpLCB2OiB0aGlzLnYuZ2V0VmVsb2NpdHkoKSB9O1xuICAgIHRoaXMuc2V0dGxlKHZlbG9jaXR5KTtcbiAgfTtcblxuICAvKiogU29sbyBsbyBzY29ycmltZW50byBvcml6em9udGFsZSAodHJhY2twYWQsIHNoaWZ0ICsgcm90ZWxsYSk6IHF1ZWxsbyB2ZXJ0aWNhbGUgcmVzdGEgYWxsYSBwYWdpbmEuICovXG4gIG9uV2hlZWwgPSAoZXZlbnQpID0+IHtcbiAgICBpZiAodGhpcy5pc09wZW4gfHwgIXRoaXMuY3R4IHx8IE1hdGguYWJzKGV2ZW50LmRlbHRhWCkgPD0gTWF0aC5hYnMoZXZlbnQuZGVsdGFZKSkgcmV0dXJuO1xuICAgIGNvbnN0IGRlbHRhID0gZXZlbnQuZGVsdGFNb2RlID09PSAxID8gZXZlbnQuZGVsdGFYICogMTYgOiBldmVudC5kZWx0YVg7XG4gICAgY29uc3QgY3VycmVudCA9IHRoaXMuc3RhdGUoKTtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5hcnJhbmdlbWVudC5kcmFnKGN1cnJlbnQsIC1kZWx0YSwgMCwgdGhpcy5jdHgpO1xuICAgIGlmIChuZXh0LnUgPT09IGN1cnJlbnQudSAmJiAobmV4dC52ID8/IGN1cnJlbnQudikgPT09IGN1cnJlbnQudikgcmV0dXJuO1xuXG4gICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICB0aGlzLnUuc3RvcCgpO1xuICAgIHRoaXMudi5zdG9wKCk7XG4gICAgdGhpcy51LnNldChuZXh0LnUpO1xuICAgIGlmIChuZXh0LnYgIT09IHVuZGVmaW5lZCkgdGhpcy52LnNldChuZXh0LnYpO1xuICAgIGNsZWFyVGltZW91dCh0aGlzLndoZWVsVGltZXIpO1xuICAgIHRoaXMud2hlZWxUaW1lciA9IHNldFRpbWVvdXQoKCkgPT4gdGhpcy5zZXR0bGUoeyB1OiAwLCB2OiAwIH0pLCBXSEVFTF9TRVRUTEUpO1xuICB9O1xuXG4gIG9uQ2xpY2tDYXB0dXJlID0gKGV2ZW50KSA9PiB7XG4gICAgaWYgKCF0aGlzLnN1cHByZXNzQ2xpY2spIHJldHVybjtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIGV2ZW50LnN0b3BQcm9wYWdhdGlvbigpO1xuICB9O1xuXG4gIG9uQ2xpY2sgPSAoZXZlbnQpID0+IHtcbiAgICBjb25zdCB0YXJnZXQgPSBldmVudC50YXJnZXQ7XG4gICAgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LXZpZGVvLXRvZ2dsZV0nKSkge1xuICAgICAgdGhpcy5zZXRWaWRlb3NQYXVzZWQoIXRoaXMudmlkZW9zUGF1c2VkKTtcbiAgICAgIHJldHVybiB0aGlzLnVwZGF0ZVZpZGVvcygpO1xuICAgIH1cbiAgICBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktcHJldl0nKSkgcmV0dXJuIHRoaXMuc3RlcCgtMSk7XG4gICAgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LW5leHRdJykpIHJldHVybiB0aGlzLnN0ZXAoMSk7XG4gICAgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LWNsb3NlXScpKSByZXR1cm4gdGhpcy5jbG9zZSgpO1xuICAgIGlmICghdGhpcy5jdHgpIHJldHVybjtcblxuICAgIGNvbnN0IGl0ZW0gPSB0YXJnZXQuY2xvc2VzdCgnW2RhdGEtZ2FsbGVyeS1pdGVtXScpO1xuICAgIGNvbnN0IGVsZW1lbnQgPSBpdGVtID8gdGhpcy5lbGVtZW50cy5pbmRleE9mKGl0ZW0pIDogLTE7XG5cbiAgICBpZiAodGhpcy5pc09wZW4pIHtcbiAgICAgIC8vIENsaWMgc3VsbGEgc2NlbmEgZnVvcmkgZGFsbCdlbGVtZW50byBhcGVydG86IGNoaXVkZVxuICAgICAgaWYgKHRoaXMuc3RhZ2UuY29udGFpbnModGFyZ2V0KSAmJiBlbGVtZW50ICE9PSB0aGlzLm9wZW5FbGVtZW50KSB0aGlzLmNsb3NlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChlbGVtZW50IDwgMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgaW5kZXggPSB0aGlzLml0ZW1PZihlbGVtZW50KTtcbiAgICBpZiAoaW5kZXggIT09IHRoaXMuZm9jdXNJbmRleCkge1xuICAgICAgLy8gSWwgcHJpbW8gY2xpYyBzdSB1biBlbGVtZW50byBsYXRlcmFsZSBsbyBwb3J0YSBpbiBwcmltbyBwaWFubyAoYW5jaGUgc2Ugw6ggdW4gbGluaylcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmdvVG8oaW5kZXgsIGVsZW1lbnQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBxdWlja1ZpZXdUcmlnZ2VyID0gdGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLXF1aWNrLXZpZXctdXJsXScpO1xuICAgIGlmIChxdWlja1ZpZXdUcmlnZ2VyKSB7XG4gICAgICAvLyBBbnRlcHJpbWEgcmFwaWRhIGRhbGxhIGNhcmQgY2xpY2NhdGEgKGFuY2hlIHVuYSBjb3BpYSlcbiAgICAgIHRoaXMucXVpY2tWaWV3Py5zaG93KHtcbiAgICAgICAgdXJsOiBxdWlja1ZpZXdUcmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsLFxuICAgICAgICBvcmlnaW46IGl0ZW0ucXVlcnlTZWxlY3RvcignW2RhdGEtY2FyZC1tZWRpYV0nKSxcbiAgICAgICAgbGFiZWw6IHF1aWNrVmlld1RyaWdnZXIuZ2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJyksXG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuY29uZmlnLm9wZW4gJiYgdGFyZ2V0LmNsb3Nlc3QoJ2J1dHRvbltkYXRhLWdhbGxlcnktY29udHJvbF0nKSkge1xuICAgICAgLy8gTmVsbGEgZ3JpZ2xpYSByaXBldHV0YSBhcHJlIGxhIGNvcGlhIHBpw7kgdmljaW5hIGFsIGNlbnRybywgbm9uIHBlciBmb3J6YSBsJ29yaWdpbmFsZVxuICAgICAgY29uc3QgbmVhcmVzdCA9IHRoaXMuYXJyYW5nZW1lbnQubmVhcmVzdEVsZW1lbnQoaW5kZXgsIHRoaXMuc3RhdGUoKSwgdGhpcy5jdHgpO1xuICAgICAgdGhpcy5vcGVuKGl0ZW0gPT09IHRoaXMuaXRlbXNbaW5kZXhdID8gbmVhcmVzdCA6IGVsZW1lbnQpO1xuICAgIH1cbiAgfTtcblxuICBvbktleURvd24gPSAoZXZlbnQpID0+IHtcbiAgICBpZiAoZXZlbnQua2V5ID09PSAnRXNjYXBlJyAmJiB0aGlzLmlzT3Blbikge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuY2xvc2UoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuaXNPcGVuIHx8ICF0aGlzLmN0eCB8fCBldmVudC5hbHRLZXkgfHwgZXZlbnQuY3RybEtleSB8fCBldmVudC5tZXRhS2V5KSByZXR1cm47XG4gICAgLy8gRnJlY2NlIHN1aSBjYW1waSAoZXMuIGNvbG9yaSBkZWxsZSBjYXJkIHByb2RvdHRvKTogcmVzdGFubyBhbCBjYW1wb1xuICAgIGlmIChldmVudC50YXJnZXQuY2xvc2VzdCgnaW5wdXQsIHNlbGVjdCwgdGV4dGFyZWEnKSkgcmV0dXJuO1xuXG4gICAgY29uc3QgbG9vcHMgPSB0aGlzLmFycmFuZ2VtZW50Lmxvb3BzKHRoaXMuY3R4KTtcbiAgICBpZiAoIWxvb3BzICYmIChldmVudC5rZXkgPT09ICdIb21lJyB8fCBldmVudC5rZXkgPT09ICdFbmQnKSkge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuc3RlcCgoZXZlbnQua2V5ID09PSAnSG9tZScgPyAwIDogdGhpcy5jdHguY291bnQgLSAxKSAtIHRoaXMuZm9jdXNJbmRleCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGRlbHRhID0gdGhpcy5hcnJhbmdlbWVudC5rZXlzKHRoaXMuY3R4KVtldmVudC5rZXldO1xuICAgIGlmICghZGVsdGEpIHJldHVybjtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHRoaXMuc3RlcChkZWx0YSk7XG4gIH07XG5cbiAgLyoqIHF1aWNrLXZpZXcuanMgc2kgY2FyaWNhIGEgcGFydGU6IHB1w7Igbm9uIGVzc2VyZSBhbmNvcmEgZGVmaW5pdG8uICovXG4gIGdldCBxdWlja1ZpZXcoKSB7XG4gICAgY29uc3QgZWxlbWVudCA9IHRoaXMuZGF0YXNldC5xdWlja1ZpZXcgJiYgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQodGhpcy5kYXRhc2V0LnF1aWNrVmlldyk7XG4gICAgcmV0dXJuIGVsZW1lbnQgJiYgdHlwZW9mIGVsZW1lbnQuc2hvdyA9PT0gJ2Z1bmN0aW9uJyA/IGVsZW1lbnQgOiBudWxsO1xuICB9XG5cbiAgLyoqIFByZWZldGNoIGRlbGwnYW50ZXByaW1hIHJhcGlkYSBwZXIgbGEgY2FyZCBpbiBwcmltbyBwaWFuby4gKi9cbiAgb25JbnRlbnQgPSAoZXZlbnQpID0+IHtcbiAgICBjb25zdCB0cmlnZ2VyID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3Q/LignW2RhdGEtcXVpY2stdmlldy11cmxdJyk7XG4gICAgaWYgKCF0cmlnZ2VyIHx8IHRoaXMucG9pbnRlcj8ubW92ZWQgfHwgIXRoaXMuY3R4KSByZXR1cm47XG4gICAgY29uc3QgZWxlbWVudCA9IHRoaXMuZWxlbWVudHMuaW5kZXhPZih0cmlnZ2VyLmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktaXRlbV0nKSk7XG4gICAgaWYgKGVsZW1lbnQgPj0gMCAmJiB0aGlzLml0ZW1PZihlbGVtZW50KSA9PT0gdGhpcy5mb2N1c0luZGV4KSB0aGlzLnF1aWNrVmlldz8ucHJlZmV0Y2godHJpZ2dlci5kYXRhc2V0LnF1aWNrVmlld1VybCk7XG4gIH07XG5cbiAgb25CbG9ja1NlbGVjdCA9IChldmVudCkgPT4ge1xuICAgIGNvbnN0IGluZGV4ID0gdGhpcy5pdGVtcy5maW5kSW5kZXgoKGl0ZW0pID0+IGl0ZW0gPT09IGV2ZW50LnRhcmdldCB8fCBpdGVtLmNvbnRhaW5zKGV2ZW50LnRhcmdldCkpO1xuICAgIGlmIChpbmRleCA8IDApIHJldHVybjtcbiAgICBpZiAoIXRoaXMuY3R4KSB7XG4gICAgICB0aGlzLnBlbmRpbmdCbG9ja0luZGV4ID0gaW5kZXg7IC8vIGFwcGxpY2F0byBhbGxhIHByaW1hIG1pc3VyYSAoUmVzaXplT2JzZXJ2ZXIpXG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuY2xvc2UoKTtcbiAgICB0aGlzLmdvVG8oaW5kZXgpO1xuICB9O1xufVxuXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnYW5pbWF0ZWQtZ2FsbGVyeScpKSB7XG4gIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnYW5pbWF0ZWQtZ2FsbGVyeScsIEFuaW1hdGVkR2FsbGVyeSk7XG59XG4iXSwiZmlsZSI6ImdhbGxlcnkuRE5UNm5WWUguanMifQ==