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
var MAX_ZOOM = 2;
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
/** zoom = --gallery-zoom degli elementi: ingrandisce anche le traslazioni del transform, che vanno divise. */
function applyPose(element, pose, zoom) {
	element.style.transform = `translate3d(${pose.x / zoom}px, ${pose.y / zoom}px, ${pose.z / zoom}px) rotateY(${pose.ry}deg) rotateX(${pose.rx}deg) rotateZ(${pose.rz}deg) scale(${pose.scale / zoom})`;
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
		this.openScale = 1;
		this.zoom = 1;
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
		const { room } = ctx;
		this.openScale = Math.max(1, Math.min((stageWidth - 2 * room) / width, (stageHeight - 2 * room) / height));
		const zoom = this.config.open ? Math.min(MAX_ZOOM, this.openScale) : 1;
		const zoomChanged = zoom !== this.zoom;
		if (zoomChanged) {
			this.zoom = zoom;
			this.style.setProperty("--gallery-zoom", zoom);
		}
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
		if (zoomChanged) this.render();
		else this.requestRender();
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
		poses.forEach((pose, element) => applyPose(this.elements[element], pose, this.zoom));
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
		this.perspective ??= this.readPerspective();
		if (this.openElement !== null && this.openElement !== element) this.openProgress.jump(0);
		this.openElement = element;
		this.isOpen = true;
		const opened = this.elements[element];
		const imageSizes = [...opened.querySelectorAll("img")].map((img) => {
			const ratio = img.getAttribute("width") / img.getAttribute("height") || img.naturalWidth / img.naturalHeight || 0;
			return Math.ceil(this.openScale * Math.max(img.offsetWidth, img.offsetHeight * ratio));
		});
		opened.querySelectorAll("img").forEach((img, index) => {
			if (imageSizes[index] > 0) img.sizes = `${imageSizes[index]}px`;
		});
		opened.toggleAttribute("data-opened", true);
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


//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7OztBQWFBLElBQU0sZUFBZTtDQUNuQixnQ0FBWSxPQUFPO0NBQ25CLGdDQUFZLE9BQU87Q0FDbkIscUNBQWlCLE9BQU87Q0FDeEIsaUNBQWEsT0FBTztDQUNwQixrQ0FBYyxPQUFPO0NBQ3JCLGdDQUFZLE9BQU87Q0FDbkIsaUNBQWEsT0FBTztDQUNwQixrQ0FBYyxPQUFPO0FBQ3ZCO0FBRUEsSUFBTSxnQkFBZ0IsT0FBTyxXQUFXLGtDQUFrQztBQUUxRSxJQUFNLGFBQWE7QUFDbkIsSUFBTSxTQUFTO0NBQUUsV0FBVztDQUFLLFNBQVM7Q0FBSSxXQUFXO0NBQU8sV0FBVztBQUFLO0FBQ2hGLElBQU0sY0FBYztDQUFFLFdBQVc7Q0FBSyxTQUFTO0NBQUksV0FBVztBQUFNO0FBQ3BFLElBQU0saUJBQWlCO0FBQ3ZCLElBQU0sZUFBZTtBQUNyQixJQUFNLGdCQUFnQjtBQUt0QixJQUFNLFdBQVc7QUFDakIsSUFBTSxZQUFZO0NBQUUsR0FBRztDQUFHLEdBQUc7Q0FBRyxHQUFHO0NBQUcsSUFBSTtDQUFHLElBQUk7Q0FBRyxJQUFJO0NBQUcsT0FBTztDQUFHLFNBQVM7QUFBRTtBQUNoRixJQUFNLFlBQVk7QUFFbEIsSUFBTSxPQUFPLE1BQU0sSUFBSSxhQUFhLFFBQVEsS0FBSyxRQUFRO0FBRXpELFNBQVMsUUFBUSxNQUFNLElBQUksVUFBVTtDQUNuQyxNQUFNLE9BQU8sQ0FBQztDQUNkLEtBQUssTUFBTSxPQUFPLFdBQVcsS0FBSyxPQUFPLElBQUksS0FBSyxNQUFNLEdBQUcsTUFBTSxRQUFRO0NBQ3pFLE9BQU87QUFDVDs7QUFHQSxTQUFTLFVBQVUsU0FBUyxNQUFNLE1BQU07Q0FDdEMsUUFBUSxNQUFNLFlBQ1osZUFBZSxLQUFLLElBQUksS0FBSyxNQUFNLEtBQUssSUFBSSxLQUFLLE1BQU0sS0FBSyxJQUFJLEtBQUssY0FDMUQsS0FBSyxHQUFHLGVBQWUsS0FBSyxHQUFHLGVBQWUsS0FBSyxHQUFHLGFBQWEsS0FBSyxRQUFRLEtBQUs7Q0FDbEcsUUFBUSxNQUFNLFVBQVUsS0FBSztDQUM3QixRQUFRLE1BQU0sYUFBYSxLQUFLLFVBQVUsTUFBTyxXQUFXO0FBQzlEOztBQUdBLFNBQVMsVUFBVSxNQUFNO0NBQ3ZCLE1BQU0sUUFBUSxLQUFLLFVBQVUsSUFBSTtDQUNqQyxLQUFLLE1BQU0sYUFBYSxNQUFNLEtBQUssTUFBTSxVQUFVLEdBQ2pELElBQUksVUFBVSxLQUFLLFdBQVcsY0FBYyxHQUFHLE1BQU0sZ0JBQWdCLFVBQVUsSUFBSTtDQUVyRixNQUFNLGdCQUFnQixhQUFhO0NBQ25DLE1BQU0sYUFBYSxlQUFlLE1BQU07Q0FFeEMsTUFBTSxpQkFBaUIsY0FBYyxDQUFDLENBQUMsU0FBUyxVQUFVLE1BQU0sWUFBWSxHQUFHLE1BQU0sVUFBVSxDQUFDO0NBQ2hHLE1BQU0saUJBQWlCLE1BQU0sQ0FBQyxDQUFDLFNBQVMsU0FBUyxLQUFLLGdCQUFnQixJQUFJLENBQUM7Q0FDM0UsTUFBTSxpQkFBaUIsU0FBUyxDQUFDLENBQUMsU0FBUyxZQUFhLFFBQVEsV0FBVyxFQUFHO0NBRTlFLE1BQU0saUJBQWlCLE9BQU8sQ0FBQyxDQUFDLFNBQVMsVUFBVTtFQUNqRCxNQUFNLFdBQVc7RUFDakIsTUFBTSxnQkFBZ0IsTUFBTTtDQUM5QixDQUFDO0NBQ0QsTUFBTSxpQkFBaUIsT0FBTyxDQUFDLENBQUMsU0FBUyxVQUFVO0VBQ2pELE1BQU0sZ0JBQWdCLFVBQVU7RUFDaEMsTUFBTSxXQUFXO0NBQ25CLENBQUM7Q0FDRCxPQUFPO0FBQ1Q7QUFFQSxJQUFNLGtCQUFOLGNBQThCLFlBQVk7Q0FDeEMsb0JBQW9CO0VBQ2xCLEtBQUssUUFBUSxLQUFLLGNBQWMsc0JBQXNCO0VBQ3RELEtBQUssUUFBUSxLQUFLLGNBQWMsc0JBQXNCO0VBQ3RELEtBQUssUUFBUSxNQUFNLEtBQUssS0FBSyxpQkFBaUIscUJBQXFCLENBQUM7RUFDcEUsTUFBTSxlQUFlLEtBQUssY0FBYyx1QkFBdUI7RUFDL0QsSUFBSSxDQUFDLEtBQUssU0FBUyxDQUFDLEtBQUssU0FBUyxDQUFDLGdCQUFnQixLQUFLLE1BQU0sV0FBVyxHQUFHO0VBRTVFLEtBQUssU0FBUyxLQUFLLE1BQU0sYUFBYSxXQUFXO0VBQ2pELEtBQUssUUFBUSxJQUFJLGdCQUFnQjtFQUVqQyxNQUFNLEVBQUUsYUFBYSxzQkFBc0IsS0FBSztFQUNoRCxJQUFJLHFCQUFxQixzQkFBc0IsYUFBYTtHQUMxRCxLQUFLLFlBQVksT0FBTyxXQUFXLFVBQVU7R0FDN0MsS0FBSyxVQUFVLGlCQUFpQixnQkFBZ0IsS0FBSyxnQkFBZ0IsR0FBRyxFQUFFLFFBQVEsS0FBSyxNQUFNLE9BQU8sQ0FBQztFQUN2RztFQUNBLEtBQUssZ0JBQWdCO0NBQ3ZCOztDQUdBLGtCQUFrQjtFQUNoQixNQUFNLFNBQVMsS0FBSyxNQUFNO0VBQzFCLE1BQU0sU0FBUyxLQUFLLGFBQWEsQ0FBQyxLQUFLLFVBQVUsVUFBVSxLQUFLLE9BQU8sb0JBQW9CLEtBQUssT0FBTztFQUN2RyxNQUFNLE9BQU8sVUFBVSxlQUFlLFNBQVM7RUFDL0MsSUFBSSxTQUFTLEtBQUssaUJBQWlCO0VBQ25DLEtBQUssa0JBQWtCO0VBRXZCLGFBQWEsS0FBSyxDQUFDLENBQUMsQ0FBQyxNQUFNLEVBQUUsU0FBUyxrQkFBa0I7R0FFdEQsSUFBSSxPQUFPLFdBQVcsU0FBUyxLQUFLLGlCQUFpQjtHQUNyRCxNQUFNLFVBQVUsS0FBSyxPQUFPLFFBQVEsU0FBUyxDQUFDO0dBQzlDLElBQUksS0FBSyxhQUFhLEtBQUssa0JBQWtCLGFBQWEsT0FBTztRQUM1RCxLQUFLLEtBQUssYUFBYSxTQUFTLE1BQU07RUFDN0MsQ0FBQztDQUNIOztDQUdBLGtCQUFrQixhQUFhLFNBQVM7RUFDdEMsS0FBSyxFQUFFLEtBQUs7RUFDWixLQUFLLEVBQUUsS0FBSztFQUNaLEtBQUssVUFBVTtFQUNmLEtBQUssZ0JBQWdCLGVBQWU7RUFDcEMsSUFBSSxLQUFLLGdCQUFnQixNQUFNO0dBQzdCLEtBQUssU0FBUyxLQUFLLFlBQVksRUFBRSxnQkFBZ0IsYUFBYTtHQUM5RCxLQUFLLFNBQVMsU0FBUyxZQUFhLFFBQVEsUUFBUSxLQUFNO0dBQzFELEtBQUssZ0JBQWdCLFdBQVc7R0FDaEMsSUFBSSxLQUFLLGFBQWEsS0FBSyxZQUFZLFNBQVM7R0FDaEQsS0FBSyxTQUFTO0dBQ2QsS0FBSyxjQUFjO0dBQ25CLEtBQUssYUFBYSxLQUFLLENBQUM7R0FDeEIsS0FBSyxhQUFhO0VBQ3BCO0VBQ0EsS0FBSyxPQUFPLFNBQVMsVUFBVSxNQUFNLE9BQU8sQ0FBQztFQUM3QyxLQUFLLFNBQVMsQ0FBQztFQUNmLEtBQUssV0FBVyxLQUFLO0VBQ3JCLEtBQUssY0FBYztFQUNuQixLQUFLLFVBQVU7RUFDZixLQUFLLGNBQWM7RUFDbkIsS0FBSyxRQUFRO0NBQ2Y7Q0FFQSxLQUFLLGFBQWEsU0FBUyxRQUFRO0VBQ2pDLEtBQUssY0FBYztFQUNuQixLQUFLLFVBQVU7RUFDZixLQUFLLFdBQVcsS0FBSztFQUNyQixLQUFLLFNBQVMsQ0FBQztFQUNmLEtBQUssU0FBUyxLQUFLLE1BQU0sS0FBSyxTQUFTLEtBQUssY0FBYyxPQUFPLENBQUM7RUFDbEUsS0FBSyxPQUFPLFNBQVMsVUFBVSxVQUFVLE1BQU0sV0FBVyxNQUFNO0VBQ2hFLEtBQUssY0FBYztFQUNuQixLQUFLLGFBQWE7RUFDbEIsS0FBSyxjQUFjO0VBQ25CLEtBQUssU0FBUztFQUNkLEtBQUssWUFBWTtFQUNqQixLQUFLLE9BQU87RUFDWixLQUFLLFNBQVM7RUFHZCxLQUFLLGNBQWMsS0FBSyxjQUFjLDZCQUE2QjtFQUNuRSxLQUFLLGdCQUFnQixjQUFjLE9BQU87RUFFMUMsS0FBSyxjQUFjLEtBQUssY0FBYyxzQkFBc0I7RUFDNUQsS0FBSyxVQUFVLEtBQUssY0FBYyx3QkFBd0I7RUFDMUQsS0FBSyxTQUFTLEtBQUssY0FBYyx1QkFBdUI7RUFFeEQsS0FBSyxVQUFVLEtBQUssY0FBYyx3QkFBd0I7RUFDMUQsS0FBSyxVQUFVLEtBQUssY0FBYyx3QkFBd0I7RUFDMUQsS0FBSyxPQUFPLEtBQUssY0FBYyxxQkFBcUI7RUFFcEQsS0FBSyxJQUFJLElBQUksWUFBWSxHQUFHLEtBQUssYUFBYTtFQUM5QyxLQUFLLElBQUksSUFBSSxZQUFZLEdBQUcsS0FBSyxhQUFhO0VBQzlDLEtBQUssZUFBZSxJQUFJLFlBQVksR0FBRyxLQUFLLGFBQWE7RUFFekQsS0FBSyxNQUFNLGlCQUFpQixlQUFlLEtBQUssZUFBZSxFQUFFLE9BQU8sQ0FBQztFQUN6RSxLQUFLLE1BQU0saUJBQWlCLGVBQWUsS0FBSyxlQUFlLEVBQUUsT0FBTyxDQUFDO0VBQ3pFLEtBQUssTUFBTSxpQkFBaUIsYUFBYSxLQUFLLGFBQWEsRUFBRSxPQUFPLENBQUM7RUFDckUsS0FBSyxNQUFNLGlCQUFpQixpQkFBaUIsS0FBSyxhQUFhLEVBQUUsT0FBTyxDQUFDO0VBQ3pFLEtBQUssTUFBTSxpQkFBaUIsY0FBYyxVQUFVLE1BQU0sZUFBZSxHQUFHLEVBQUUsT0FBTyxDQUFDO0VBRXRGLGtCQUFrQixLQUFLLGFBQWEsUUFBUSxLQUFLLFNBQVMsS0FBSyxHQUFHLE1BQU07RUFDeEUsS0FBSyxNQUFNLGlCQUFpQixTQUFTLEtBQUssU0FBUztHQUFFLFNBQVM7R0FBTztFQUFPLENBQUM7RUFDN0UsS0FBSyxpQkFBaUIsU0FBUyxLQUFLLGdCQUFnQjtHQUFFLFNBQVM7R0FBTTtFQUFPLENBQUM7RUFDN0UsS0FBSyxpQkFBaUIsU0FBUyxLQUFLLFNBQVMsRUFBRSxPQUFPLENBQUM7RUFDdkQsS0FBSyxpQkFBaUIsV0FBVyxLQUFLLFdBQVcsRUFBRSxPQUFPLENBQUM7RUFDM0QsS0FBSyxpQkFBaUIsZUFBZSxLQUFLLFVBQVUsRUFBRSxPQUFPLENBQUM7RUFDOUQsS0FBSyxpQkFBaUIsV0FBVyxLQUFLLFVBQVUsRUFBRSxPQUFPLENBQUM7RUFDMUQsU0FBUyxpQkFBaUIsd0JBQXdCLEtBQUssZUFBZSxFQUFFLE9BQU8sQ0FBQztFQUloRixLQUFLLE9BQU87R0FBRSxPQUFPO0dBQUcsUUFBUTtHQUFHLFlBQVk7R0FBRyxhQUFhO0VBQUU7RUFDakUsS0FBSyxpQkFBaUIsSUFBSSxlQUFlLEtBQUssUUFBUTtFQUN0RCxLQUFLLGVBQWUsUUFBUSxLQUFLLEtBQUs7RUFDdEMsS0FBSyxlQUFlLFFBQVEsS0FBSyxNQUFNLEVBQUU7RUFDekMsS0FBSyx1QkFBdUIsSUFBSSxzQkFBc0IsQ0FBQyxXQUFXO0dBQ2hFLEtBQUssU0FBUyxNQUFNO0dBQ3BCLEtBQUssYUFBYTtFQUNwQixDQUFDO0VBQ0QsS0FBSyxxQkFBcUIsUUFBUSxJQUFJO0NBQ3hDO0NBRUEsdUJBQXVCO0VBQ3JCLEtBQUssT0FBTyxNQUFNO0VBQ2xCO0dBQUMsS0FBSztHQUFHLEtBQUs7R0FBRyxLQUFLO0VBQVksQ0FBQyxDQUFDLFNBQVMsVUFBVSxPQUFPLEtBQUssQ0FBQztFQUNwRSxLQUFLLGdCQUFnQixXQUFXO0VBQ2hDLEtBQUssc0JBQXNCLFdBQVc7RUFDdEMsYUFBYSxLQUFLLFVBQVU7RUFDNUIsYUFBYSxLQUFLLFdBQVc7RUFDN0IsS0FBSyxRQUFRLFNBQVMsVUFBVSxNQUFNLE9BQU8sQ0FBQztDQUNoRDs7Q0FLQSxZQUFZLFlBQVk7RUFDdEIsS0FBSyxNQUFNLFNBQVMsU0FDbEIsSUFBSSxNQUFNLFdBQVcsS0FBSyxPQUFPO0dBQy9CLE1BQU0sTUFBTSxNQUFNLGlCQUFpQjtHQUNuQyxLQUFLLEtBQUssYUFBYSxNQUFNLEtBQUssTUFBTSxJQUFJLFVBQVUsSUFBSSxLQUFLLE1BQU07R0FDckUsS0FBSyxLQUFLLGNBQWMsTUFBTSxLQUFLLE1BQU0sSUFBSSxTQUFTLElBQUksS0FBSyxNQUFNO0VBQ3ZFLE9BQU87R0FDTCxNQUFNLE1BQU0sTUFBTSxnQkFBZ0I7R0FDbEMsS0FBSyxLQUFLLFFBQVEsTUFBTSxLQUFLLE1BQU0sSUFBSSxVQUFVLElBQUksTUFBTSxPQUFPO0dBQ2xFLEtBQUssS0FBSyxTQUFTLE1BQU0sS0FBSyxNQUFNLElBQUksU0FBUyxJQUFJLE1BQU0sT0FBTztFQUNwRTtFQUVGLEtBQUssUUFBUTtDQUNmO0NBRUEsVUFBVTtFQUNSLE1BQU0sRUFBRSxPQUFPLFFBQVEsWUFBWSxnQkFBZ0IsS0FBSztFQUN4RCxJQUFJLENBQUMsT0FBTztFQUVaLE1BQU0sTUFBTTtHQUNWLE9BQU8sS0FBSyxNQUFNO0dBQ2xCO0dBQ0E7R0FDQSxLQUFLLEtBQUssT0FBTztHQUNqQixNQUFNLEtBQUssT0FBTztHQUNsQixNQUFNLEtBQUssT0FBTztHQUNsQjtHQUNBO0dBQ0EsU0FBUyxLQUFLO0VBQ2hCO0VBQ0EsSUFBSSxTQUFTLEtBQUssWUFBWSxVQUFVLEdBQUcsS0FBSyxDQUFDO0VBQ2pELEtBQUssTUFBTTtFQUVYLE1BQU0sRUFBRSxTQUFTO0VBQ2pCLEtBQUssWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssYUFBYSxJQUFJLFFBQVEsUUFBUSxjQUFjLElBQUksUUFBUSxNQUFNLENBQUM7RUFDekcsTUFBTSxPQUFPLEtBQUssT0FBTyxPQUFPLEtBQUssSUFBSSxVQUFVLEtBQUssU0FBUyxJQUFJO0VBQ3JFLE1BQU0sY0FBYyxTQUFTLEtBQUs7RUFDbEMsSUFBSSxhQUFhO0dBQ2YsS0FBSyxPQUFPO0dBQ1osS0FBSyxNQUFNLFlBQVksa0JBQWtCLElBQUk7RUFDL0M7RUFFQSxLQUFLLGNBQWM7RUFDbkIsS0FBSyxNQUFNLE1BQU0sY0FBYyxLQUFLLFlBQVksWUFBWSxHQUFHO0VBQy9ELEtBQUssV0FBVztFQUVoQixJQUFJLENBQUMsS0FBSyxhQUFhO0dBQ3JCLEtBQUssY0FBYztHQUNuQixJQUFJLFVBQVUsS0FBSyxZQUFZLFFBQVEsR0FBRztHQUUxQyxJQUFJLEtBQUssYUFBYSxHQUFHO0lBQ3ZCLE1BQU0sU0FBUyxLQUFLLFlBQVksU0FBUyxLQUFLLFlBQVksU0FBUyxHQUFHO0lBQ3RFLFVBQVU7S0FBRSxHQUFHLE9BQU87S0FBRyxHQUFHLE9BQU8sS0FBSyxRQUFRO0lBQUU7R0FDcEQ7R0FDQSxLQUFLLEVBQUUsS0FBSyxRQUFRLENBQUM7R0FDckIsS0FBSyxFQUFFLEtBQUssUUFBUSxDQUFDO0dBQ3JCLEtBQUssU0FBUyxLQUFLLFlBQVksUUFBUSxTQUFTLEdBQUcsR0FBRyxLQUFLO0dBQzNELEtBQUssT0FBTztHQUNaLEtBQUssZ0JBQWdCLGNBQWMsSUFBSTtHQUV2QyxJQUFJLEtBQUsscUJBQXFCLE1BQU0sS0FBSyxLQUFLLEtBQUssaUJBQWlCO0dBQ3BFLEtBQUssb0JBQW9CO0dBQ3pCO0VBQ0Y7RUFFQSxJQUFJLGFBQWEsS0FBSyxPQUFPO09BQ3hCLEtBQUssY0FBYztDQUMxQjtDQUVBLGFBQWE7RUFDWCxNQUFNLFFBQVEsS0FBSyxJQUFJLE9BQU87RUFDOUIsTUFBTSxTQUFTLFFBQVEsTUFBTSxTQUFTLEtBQUssTUFBTSxTQUFTO0VBQzFELElBQUksV0FBVyxLQUFLLE9BQU8sUUFBUTtFQUVuQyxLQUFLLE9BQU8sU0FBUyxVQUFVLE1BQU0sT0FBTyxDQUFDO0VBQzdDLEtBQUssU0FBUyxDQUFDO0VBQ2YsS0FBSyxJQUFJLFVBQVUsS0FBSyxNQUFNLFFBQVEsVUFBVSxLQUFLLE1BQU0sU0FBUyxRQUFRLFdBQVc7R0FDckYsTUFBTSxRQUFRLFVBQVUsS0FBSyxNQUFNLE1BQU0sUUFBUSxDQUFDLEtBQUs7R0FDdkQsS0FBSyxNQUFNLE9BQU8sS0FBSztHQUN2QixLQUFLLE9BQU8sS0FBSyxLQUFLO0VBQ3hCO0VBQ0EsS0FBSyxXQUFXLENBQUMsR0FBRyxLQUFLLE9BQU8sR0FBRyxLQUFLLE1BQU07Q0FDaEQ7Q0FFQSxzQkFBc0I7RUFDcEIsSUFBSSxLQUFLLGlCQUFpQjtFQUMxQixLQUFLLGtCQUFrQjtFQUN2QixNQUFNLE9BQU8sS0FBSyxNQUFNO0NBQzFCO0NBRUEsZUFBZTtFQUNiLEtBQUssa0JBQWtCO0VBQ3ZCLE1BQU0sRUFBRSxhQUFhLFFBQVE7RUFDN0IsSUFBSSxDQUFDLEtBQUs7RUFFVixNQUFNLFFBQVEsS0FBSyxNQUFNO0VBQ3pCLE1BQU0sV0FBVyxLQUFLLGFBQWEsSUFBSTtFQUN2QyxJQUFJLE9BQ0YsS0FBSyxnQkFBZ0IsUUFBUSxXQUFXLElBQ3BDO0dBQUUsU0FBUyxLQUFLO0dBQWE7R0FBVSxPQUFPLEtBQUs7RUFBVSxJQUM3RDtFQUVOLElBQUksSUFBSSxRQUFRLEtBQUssZ0JBQWdCLE1BQU0sS0FBSyxjQUFjLEtBQUssZ0JBQWdCO0VBR25GLE1BQU0sUUFBUTtHQUFFLElBQUk7R0FBRyxJQUFJO0dBQUcsSUFBSTtHQUFHLE9BQU87R0FBRyxHQUFHLFlBQVksUUFBUSxHQUFHO0VBQUU7RUFDM0UsTUFBTSxPQUFPLElBQUk7RUFDakIsS0FBSyxNQUFNLE1BQU0sWUFDZixjQUFjLENBQUMsTUFBTSxNQUFNLGNBQWMsTUFBTSxLQUFLLEtBQUssZUFBZSxNQUFNLEtBQUssS0FBSyxlQUM3RSxNQUFNLEtBQUssS0FBSyxrQkFBa0IsTUFBTSxNQUFNO0VBRTNELE1BQU0sUUFBUSxLQUFLLFNBQVMsS0FBSyxHQUFHLGFBQWE7R0FBRSxHQUFHO0dBQVcsR0FBRyxZQUFZLE1BQU0sU0FBUyxPQUFPLEdBQUc7RUFBRSxFQUFFO0VBRTdHLElBQUksSUFBSSxNQUFNO0dBQ1osSUFBSSxNQUFNO0dBQ1YsTUFBTSxTQUFTLE1BQU0sWUFBWTtJQUMvQixJQUFJLFlBQVksSUFBSSxLQUFLLFNBQVM7SUFDbEMsTUFBTSxLQUFLLElBQUksS0FBSyxLQUFLLENBQUM7SUFDMUIsS0FBSyxXQUFXLElBQUksZ0JBQWdCO0dBQ3RDLENBQUM7R0FFRCxNQUFNLElBQUksS0FBSyxJQUFJLE1BQU0sR0FBRyxLQUFLLGNBQWMsQ0FBQztHQUNoRCxNQUFNLFFBQVEsS0FBSyxjQUFlLElBQUksS0FBSyxTQUFTLEtBQUssY0FBYyxLQUFNLEtBQUssY0FBYyxJQUFJLEtBQUs7R0FDekcsTUFBTSxTQUFTO0lBQUUsR0FBRztJQUFXO0lBQUc7R0FBTTtHQUN4QyxNQUFNLElBQUksS0FBSyxXQUFXLFFBQVEsTUFBTSxJQUFJLEtBQUssVUFBVSxRQUFRLFFBQVE7RUFDN0U7RUFFQSxNQUFNLFNBQVMsTUFBTSxZQUFZLFVBQVUsS0FBSyxTQUFTLFVBQVUsTUFBTSxLQUFLLElBQUksQ0FBQztDQUNyRjtDQUVBLGtCQUFrQjtFQUNoQixPQUFPLFdBQVcsaUJBQWlCLEtBQUssS0FBSyxDQUFDLENBQUMsV0FBVyxLQUFLO0NBQ2pFO0NBRUEsUUFBUTtFQUNOLE9BQU87R0FBRSxHQUFHLEtBQUssRUFBRSxJQUFJO0dBQUcsR0FBRyxLQUFLLEVBQUUsSUFBSTtFQUFFO0NBQzVDOzs7OztDQU1BLGNBQWM7RUFDWixPQUFPO0dBQUUsR0FBRyxLQUFLLEVBQUUsVUFBVTtHQUFHLEdBQUcsS0FBSyxFQUFFLFVBQVU7RUFBRTtDQUN4RDtDQUVBLE9BQU8sU0FBUztFQUNkLE9BQU8sS0FBSyxZQUFZLE9BQU8sU0FBUyxLQUFLLEdBQUc7Q0FDbEQ7Q0FJQSxVQUFVLFFBQVE7RUFDaEIsTUFBTSxRQUFRLENBQ1osQ0FBQyxLQUFLLEdBQUcsT0FBTyxDQUFDLEdBQ2pCLENBQUMsS0FBSyxHQUFHLE9BQU8sS0FBSyxLQUFLLEVBQUUsSUFBSSxDQUFDLENBQ25DO0VBQ0EsS0FBSyxNQUFNLENBQUMsT0FBTyxPQUFPLE9BQ3hCLElBQUksY0FBYyxTQUFTLE1BQU0sS0FBSyxFQUFFO09BQ25DLE1BQU0sVUFBVSxJQUFJLE1BQU07Q0FFbkM7Q0FFQSxLQUFLLE9BQU8sU0FBUztFQUNuQixLQUFLLFNBQVMsS0FBSztFQUNuQixLQUFLLFVBQVUsS0FBSyxZQUFZLFNBQVMsT0FBTyxLQUFLLFlBQVksR0FBRyxLQUFLLEtBQUssT0FBTyxDQUFDO0NBQ3hGO0NBRUEsS0FBSyxPQUFPO0VBQ1YsSUFBSSxDQUFDLEtBQUssT0FBTyxLQUFLLFFBQVE7RUFDOUIsTUFBTSxRQUFRLGVBQWUsS0FBSyxhQUFhLE9BQU8sS0FBSyxJQUFJLE9BQU8sS0FBSyxZQUFZLE1BQU0sS0FBSyxHQUFHLENBQUM7RUFDdEcsTUFBTSxnQkFBZ0IsU0FBUyxlQUFlLFFBQVEsd0JBQXdCO0VBQzlFLEtBQUssS0FBSyxLQUFLO0VBRWYsSUFBSSxpQkFBaUIsS0FBSyxTQUFTLGFBQWEsR0FBRyxLQUFLLFVBQVUsS0FBSyxDQUFDLEVBQUUsTUFBTSxFQUFFLGVBQWUsS0FBSyxDQUFDO0NBQ3pHO0NBRUEsT0FBTyxVQUFVO0VBQ2YsTUFBTSxTQUFTLEtBQUssWUFBWSxRQUFRLEtBQUssTUFBTSxHQUFHLFVBQVUsS0FBSyxHQUFHO0VBQ3hFLEtBQUssU0FBUyxLQUFLLFlBQVksUUFBUSxRQUFRLEtBQUssR0FBRyxDQUFDO0VBQ3hELEtBQUssVUFBVSxNQUFNO0NBQ3ZCO0NBRUEsVUFBVSxPQUFPO0VBQ2YsT0FBTyxLQUFLLE1BQU0sTUFBTSxFQUFFLGNBQWMsd0JBQXdCO0NBQ2xFO0NBRUEsU0FBUyxPQUFPLFdBQVcsTUFBTTtFQUMvQixLQUFLLGFBQWE7RUFFbEIsS0FBSyxNQUFNLFNBQVMsTUFBTSxNQUFNO0dBQzlCLE1BQU0sU0FBUyxNQUFNO0dBQ3JCLEtBQUssZ0JBQWdCLGVBQWUsTUFBTTtHQUMxQyxLQUFLLGlCQUFpQixTQUFTLENBQUMsQ0FBQyxTQUFTLFlBQVk7SUFDcEQsSUFBSSxRQUFRLFFBQVEsd0JBQXdCLEdBQUcsUUFBUSxXQUFXLFNBQVMsSUFBSTtTQUMxRSxJQUFJLFFBQVEsUUFBUSxnQkFBZ0IsVUFBVTtTQUM5QyxRQUFRLFdBQVc7R0FDMUIsQ0FBQztFQUNILENBQUM7RUFDRCxLQUFLLGFBQWEsUUFBUTtFQUMxQixLQUFLLGFBQWE7Q0FDcEI7Q0FFQSxhQUFhLFVBQVU7RUFDckIsTUFBTSxPQUFPLEtBQUssTUFBTSxLQUFLO0VBQzdCLE1BQU0sV0FBVyxLQUFLLFFBQVEsaUJBQzNCLFFBQVEsYUFBYSxLQUFLLGFBQWEsQ0FBQyxDQUFDLENBQ3pDLFFBQVEsV0FBVyxLQUFLLE1BQU0sTUFBTTtFQUN2QyxNQUFNLFVBQVUsS0FBSyxRQUFRLFdBQVc7RUFFeEMsSUFBSSxLQUFLLFNBQVMsS0FBSyxRQUFRLGNBQWM7RUFDN0MsS0FBSyxjQUFjLElBQUk7RUFDdkIsSUFBSSxLQUFLLFNBQVM7R0FDaEIsS0FBSyxRQUFRLGNBQWM7R0FDM0IsS0FBSyxRQUFRLFNBQVMsQ0FBQztFQUN6QjtFQUNBLElBQUksS0FBSyxNQUFNO0dBQ2IsTUFBTSxPQUFPLEtBQUssUUFBUTtHQUMxQixLQUFLLEtBQUssU0FBUyxDQUFDO0dBQ3BCLElBQUksTUFBTTtJQUNSLEtBQUssS0FBSyxPQUFPO0lBQ2pCLEtBQUssS0FBSyxjQUFjLEtBQUssUUFBUSxhQUFhLEtBQUssS0FBSyxRQUFRO0dBQ3RFO0VBQ0Y7RUFFQSxJQUFJLFlBQVksS0FBSyxRQUFRO0dBQzNCLE1BQU0sUUFBUSxLQUFLLFFBQVEsU0FBUztHQUNwQyxhQUFhLEtBQUssV0FBVztHQUM3QixLQUFLLGNBQWMsaUJBQWlCO0lBQ2xDLEtBQUssT0FBTyxjQUFjLFFBQVEsR0FBRyxTQUFTLElBQUksVUFBVTtHQUM5RCxHQUFHLEdBQUc7RUFDUjtDQUNGOztDQUdBLGNBQWMsTUFBTTtFQUNsQixJQUFJLENBQUMsS0FBSyxTQUFTO0VBQ25CLE1BQU0sV0FBVyxLQUFLO0VBQ3RCLEtBQUssY0FBYztFQUNuQixJQUFJLENBQUMsWUFBWSxhQUFhLFFBQVEsY0FBYyxTQUFTO0VBQzdELEtBQUssUUFBUSxjQUFjLENBQUMsQ0FBQyxTQUFTLGNBQWMsVUFBVSxPQUFPLENBQUM7RUFDdEUsS0FBSyxRQUFRLFFBQ1gsQ0FDRTtHQUFFLFNBQVM7R0FBRyxXQUFXO0VBQXFCLEdBQzlDO0dBQUUsU0FBUztHQUFHLFdBQVc7RUFBTyxDQUNsQyxHQUNBO0dBQUUsVUFBVTtHQUFLLFFBQVE7RUFBaUMsQ0FDNUQ7Q0FDRjtDQUVBLGdCQUFnQixRQUFRO0VBQ3RCLEtBQUssZUFBZTtFQUNwQixLQUFLLGdCQUFnQixzQkFBc0IsTUFBTTtFQUNqRCxJQUFJLEtBQUssYUFDUCxLQUFLLFlBQVksYUFDZixjQUNBLFNBQVMsS0FBSyxZQUFZLFFBQVEsWUFBWSxLQUFLLFlBQVksUUFBUSxVQUN6RTtDQUVKO0NBRUEsZUFBZTtFQUNiLElBQUksS0FBSyxhQUFhLEtBQUssWUFBWSxTQUFTLENBQUMsS0FBSyxTQUFTLEtBQUs7RUFDcEUsS0FBSyxRQUFRLFNBQVMsT0FBTyxVQUFVO0dBQ3JDLElBQUksQ0FBQyxPQUFPO0dBQ1osTUFBTSxTQUFTLEtBQUssVUFBVSxLQUFLLE9BQU8sS0FBSyxXQUFXLE1BQU07R0FDaEUsTUFBTSxXQUFXO0dBQ2pCLElBQUksS0FBSyxVQUFVLFVBQVUsS0FBSyxjQUFjLENBQUMsS0FBSyxjQUFjLE1BQU0sS0FBSyxDQUFDLENBQUMsWUFBWSxDQUFDLENBQUM7UUFDMUYsSUFBSSxDQUFDLFFBQVEsTUFBTSxNQUFNO0VBQ2hDLENBQUM7Q0FDSDtDQUlBLEtBQUssU0FBUztFQUNaLElBQUksQ0FBQyxLQUFLLE9BQU8sUUFBUSxLQUFLLFFBQVE7RUFFdEMsS0FBSyxnQkFBZ0IsS0FBSyxnQkFBZ0I7RUFDMUMsSUFBSSxLQUFLLGdCQUFnQixRQUFRLEtBQUssZ0JBQWdCLFNBQVMsS0FBSyxhQUFhLEtBQUssQ0FBQztFQUV2RixLQUFLLGNBQWM7RUFDbkIsS0FBSyxTQUFTO0VBRWQsTUFBTSxTQUFTLEtBQUssU0FBUztFQUc3QixNQUFNLGFBQWEsQ0FBQyxHQUFHLE9BQU8saUJBQWlCLEtBQUssQ0FBQyxDQUFDLENBQUMsS0FBSyxRQUFRO0dBQ2xFLE1BQU0sUUFBUSxJQUFJLGFBQWEsT0FBTyxJQUFJLElBQUksYUFBYSxRQUFRLEtBQUssSUFBSSxlQUFlLElBQUksaUJBQWlCO0dBQ2hILE9BQU8sS0FBSyxLQUFLLEtBQUssWUFBWSxLQUFLLElBQUksSUFBSSxhQUFhLElBQUksZUFBZSxLQUFLLENBQUM7RUFDdkYsQ0FBQztFQUNELE9BQU8saUJBQWlCLEtBQUssQ0FBQyxDQUFDLFNBQVMsS0FBSyxVQUFVO0dBQ3JELElBQUksV0FBVyxTQUFTLEdBQUcsSUFBSSxRQUFRLEdBQUcsV0FBVyxPQUFPO0VBQzlELENBQUM7RUFDRCxPQUFPLGdCQUFnQixlQUFlLElBQUk7RUFDMUMsS0FBSyxTQUFTLFNBQVMsT0FBTyxNQUFPLE1BQU0sUUFBUSxNQUFNLE9BQVE7RUFDakUsS0FBSyxnQkFBZ0IsYUFBYSxJQUFJO0VBQ3RDLElBQUksS0FBSyxhQUFhO0dBQ3BCLEtBQUssWUFBWSxTQUFTO0dBQzFCLEtBQUssWUFBWSxNQUFNLEVBQUUsZUFBZSxLQUFLLENBQUM7RUFDaEQ7RUFDQSxLQUFLLGFBQWE7RUFDbEIsS0FBSyxZQUFZLENBQUM7Q0FDcEI7Q0FFQSxRQUFRO0VBQ04sSUFBSSxDQUFDLEtBQUssUUFBUTtFQUNsQixLQUFLLFNBQVM7RUFDZCxLQUFLLFNBQVMsS0FBSyxZQUFZLEVBQUUsZ0JBQWdCLGFBQWE7RUFDOUQsS0FBSyxTQUFTLFNBQVMsWUFBYSxRQUFRLFFBQVEsS0FBTTtFQUMxRCxLQUFLLGdCQUFnQixXQUFXO0VBQ2hDLElBQUksS0FBSyxhQUFhLEtBQUssWUFBWSxTQUFTO0VBQ2hELEtBQUssVUFBVSxLQUFLLFVBQVUsQ0FBQyxFQUFFLE1BQU0sRUFBRSxlQUFlLEtBQUssQ0FBQztFQUM5RCxLQUFLLGFBQWE7RUFDbEIsS0FBSyxZQUFZLENBQUMsQ0FBQyxDQUFDLFdBQVc7R0FDN0IsSUFBSSxLQUFLLFFBQVE7R0FDakIsS0FBSyxjQUFjO0dBQ25CLEtBQUssY0FBYztFQUNyQixDQUFDO0NBQ0g7Q0FFQSxZQUFZLElBQUk7RUFDZCxJQUFJLGNBQWMsU0FBUztHQUN6QixLQUFLLGFBQWEsS0FBSyxFQUFFO0dBQ3pCLE9BQU8sUUFBUSxRQUFRO0VBQ3pCO0VBQ0EsT0FBTyxLQUFLLGFBQWEsVUFBVSxJQUFJLFdBQVc7Q0FDcEQ7Q0FJQSxpQkFBaUIsVUFBVTtFQUN6QixJQUFJLEtBQUssVUFBVSxDQUFDLEtBQUssT0FBTyxNQUFNLFdBQVcsS0FBSyxLQUFLLE1BQU0sU0FBUyxHQUFHO0VBQzdFLEtBQUssVUFBVTtHQUFFLElBQUksTUFBTTtHQUFXLEdBQUcsTUFBTTtHQUFTLEdBQUcsTUFBTTtHQUFTLE9BQU87RUFBTTtDQUN6RjtDQUVBLGlCQUFpQixVQUFVO0VBQ3pCLE1BQU0sVUFBVSxLQUFLO0VBQ3JCLElBQUksQ0FBQyxXQUFXLE1BQU0sY0FBYyxRQUFRLElBQUk7RUFFaEQsSUFBSSxDQUFDLFFBQVEsT0FBTztHQUNsQixJQUFJLEtBQUssTUFBTSxNQUFNLFVBQVUsUUFBUSxHQUFHLE1BQU0sVUFBVSxRQUFRLENBQUMsSUFBSSxnQkFBZ0I7R0FDdkYsUUFBUSxRQUFRO0dBQ2hCLFFBQVEsSUFBSSxNQUFNO0dBQ2xCLFFBQVEsSUFBSSxNQUFNO0dBQ2xCLFFBQVEsUUFBUSxLQUFLLE1BQU07R0FDM0IsS0FBSyxFQUFFLEtBQUs7R0FDWixLQUFLLEVBQUUsS0FBSztHQUNaLEtBQUssTUFBTSxrQkFBa0IsUUFBUSxFQUFFO0dBQ3ZDLEtBQUssZ0JBQWdCLGlCQUFpQixJQUFJO0VBQzVDO0VBRUEsTUFBTSxPQUFPLEtBQUssWUFBWSxLQUFLLFFBQVEsT0FBTyxNQUFNLFVBQVUsUUFBUSxHQUFHLE1BQU0sVUFBVSxRQUFRLEdBQUcsS0FBSyxHQUFHO0VBQ2hILEtBQUssRUFBRSxJQUFJLEtBQUssQ0FBQztFQUNqQixJQUFJLEtBQUssTUFBTSxRQUFXLEtBQUssRUFBRSxJQUFJLEtBQUssQ0FBQztDQUM3QztDQUVBLGVBQWUsVUFBVTtFQUN2QixNQUFNLFVBQVUsS0FBSztFQUNyQixJQUFJLENBQUMsV0FBVyxNQUFNLGNBQWMsUUFBUSxJQUFJO0VBQ2hELEtBQUssVUFBVTtFQUNmLElBQUksQ0FBQyxRQUFRLE9BQU87RUFFcEIsS0FBSyxnQkFBZ0IsZUFBZTtFQUVwQyxLQUFLLGdCQUFnQjtFQUNyQixpQkFBa0IsS0FBSyxnQkFBZ0IsT0FBUSxDQUFDO0VBQ2hELE1BQU0sV0FBVyxjQUFjLFVBQVU7R0FBRSxHQUFHO0dBQUcsR0FBRztFQUFFLElBQUk7R0FBRSxHQUFHLEtBQUssRUFBRSxZQUFZO0dBQUcsR0FBRyxLQUFLLEVBQUUsWUFBWTtFQUFFO0VBQzdHLEtBQUssT0FBTyxRQUFRO0NBQ3RCOztDQUdBLFdBQVcsVUFBVTtFQUNuQixJQUFJLEtBQUssVUFBVSxDQUFDLEtBQUssT0FBTyxLQUFLLElBQUksTUFBTSxNQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sTUFBTSxHQUFHO0VBQ2xGLE1BQU0sUUFBUSxNQUFNLGNBQWMsSUFBSSxNQUFNLFNBQVMsS0FBSyxNQUFNO0VBQ2hFLE1BQU0sVUFBVSxLQUFLLE1BQU07RUFDM0IsTUFBTSxPQUFPLEtBQUssWUFBWSxLQUFLLFNBQVMsQ0FBQyxPQUFPLEdBQUcsS0FBSyxHQUFHO0VBQy9ELElBQUksS0FBSyxNQUFNLFFBQVEsTUFBTSxLQUFLLEtBQUssUUFBUSxPQUFPLFFBQVEsR0FBRztFQUVqRSxNQUFNLGVBQWU7RUFDckIsS0FBSyxFQUFFLEtBQUs7RUFDWixLQUFLLEVBQUUsS0FBSztFQUNaLEtBQUssRUFBRSxJQUFJLEtBQUssQ0FBQztFQUNqQixJQUFJLEtBQUssTUFBTSxRQUFXLEtBQUssRUFBRSxJQUFJLEtBQUssQ0FBQztFQUMzQyxhQUFhLEtBQUssVUFBVTtFQUM1QixLQUFLLGFBQWEsaUJBQWlCLEtBQUssT0FBTztHQUFFLEdBQUc7R0FBRyxHQUFHO0VBQUUsQ0FBQyxHQUFHLFlBQVk7Q0FDOUU7Q0FFQSxrQkFBa0IsVUFBVTtFQUMxQixJQUFJLENBQUMsS0FBSyxlQUFlO0VBQ3pCLE1BQU0sZUFBZTtFQUNyQixNQUFNLGdCQUFnQjtDQUN4QjtDQUVBLFdBQVcsVUFBVTtFQUNuQixNQUFNLFNBQVMsTUFBTTtFQUNyQixJQUFJLE9BQU8sUUFBUSw2QkFBNkIsR0FBRztHQUNqRCxLQUFLLGdCQUFnQixDQUFDLEtBQUssWUFBWTtHQUN2QyxPQUFPLEtBQUssYUFBYTtFQUMzQjtFQUNBLElBQUksT0FBTyxRQUFRLHFCQUFxQixHQUFHLE9BQU8sS0FBSyxLQUFLLEVBQUU7RUFDOUQsSUFBSSxPQUFPLFFBQVEscUJBQXFCLEdBQUcsT0FBTyxLQUFLLEtBQUssQ0FBQztFQUM3RCxJQUFJLE9BQU8sUUFBUSxzQkFBc0IsR0FBRyxPQUFPLEtBQUssTUFBTTtFQUM5RCxJQUFJLENBQUMsS0FBSyxLQUFLO0VBRWYsTUFBTSxPQUFPLE9BQU8sUUFBUSxxQkFBcUI7RUFDakQsTUFBTSxVQUFVLE9BQU8sS0FBSyxTQUFTLFFBQVEsSUFBSSxJQUFJO0VBRXJELElBQUksS0FBSyxRQUFRO0dBRWYsSUFBSSxLQUFLLE1BQU0sU0FBUyxNQUFNLEtBQUssWUFBWSxLQUFLLGFBQWEsS0FBSyxNQUFNO0dBQzVFO0VBQ0Y7RUFDQSxJQUFJLFVBQVUsR0FBRztFQUVqQixNQUFNLFFBQVEsS0FBSyxPQUFPLE9BQU87RUFDakMsSUFBSSxVQUFVLEtBQUssWUFBWTtHQUU3QixNQUFNLGVBQWU7R0FDckIsS0FBSyxLQUFLLE9BQU8sT0FBTztHQUN4QjtFQUNGO0VBQ0EsTUFBTSxtQkFBbUIsT0FBTyxRQUFRLHVCQUF1QjtFQUMvRCxJQUFJLGtCQUFrQjtHQUVwQixLQUFLLFdBQVcsS0FBSztJQUNuQixLQUFLLGlCQUFpQixRQUFRO0lBQzlCLFFBQVEsS0FBSyxjQUFjLG1CQUFtQjtJQUM5QyxPQUFPLGlCQUFpQixhQUFhLFlBQVk7R0FDbkQsQ0FBQztHQUNEO0VBQ0Y7RUFDQSxJQUFJLEtBQUssT0FBTyxRQUFRLE9BQU8sUUFBUSw4QkFBOEIsR0FBRztHQUV0RSxNQUFNLFVBQVUsS0FBSyxZQUFZLGVBQWUsT0FBTyxLQUFLLE1BQU0sR0FBRyxLQUFLLEdBQUc7R0FDN0UsS0FBSyxLQUFLLFNBQVMsS0FBSyxNQUFNLFNBQVMsVUFBVSxPQUFPO0VBQzFEO0NBQ0Y7Q0FFQSxhQUFhLFVBQVU7RUFDckIsSUFBSSxNQUFNLFFBQVEsWUFBWSxLQUFLLFFBQVE7R0FDekMsTUFBTSxlQUFlO0dBQ3JCLEtBQUssTUFBTTtHQUNYO0VBQ0Y7RUFDQSxJQUFJLEtBQUssVUFBVSxDQUFDLEtBQUssT0FBTyxNQUFNLFVBQVUsTUFBTSxXQUFXLE1BQU0sU0FBUztFQUVoRixJQUFJLE1BQU0sT0FBTyxRQUFRLHlCQUF5QixHQUFHO0VBR3JELElBQUksQ0FEVSxLQUFLLFlBQVksTUFBTSxLQUFLLEdBQ2pDLE1BQU0sTUFBTSxRQUFRLFVBQVUsTUFBTSxRQUFRLFFBQVE7R0FDM0QsTUFBTSxlQUFlO0dBQ3JCLEtBQUssTUFBTSxNQUFNLFFBQVEsU0FBUyxJQUFJLEtBQUssSUFBSSxRQUFRLEtBQUssS0FBSyxVQUFVO0dBQzNFO0VBQ0Y7RUFDQSxNQUFNLFFBQVEsS0FBSyxZQUFZLEtBQUssS0FBSyxHQUFHLENBQUMsQ0FBQyxNQUFNO0VBQ3BELElBQUksQ0FBQyxPQUFPO0VBQ1osTUFBTSxlQUFlO0VBQ3JCLEtBQUssS0FBSyxLQUFLO0NBQ2pCOztDQUdBLElBQUksWUFBWTtFQUNkLE1BQU0sVUFBVSxLQUFLLFFBQVEsYUFBYSxTQUFTLGVBQWUsS0FBSyxRQUFRLFNBQVM7RUFDeEYsT0FBTyxXQUFXLE9BQU8sUUFBUSxTQUFTLGFBQWEsVUFBVTtDQUNuRTs7Q0FHQSxZQUFZLFVBQVU7RUFDcEIsTUFBTSxVQUFVLE1BQU0sT0FBTyxVQUFVLHVCQUF1QjtFQUM5RCxJQUFJLENBQUMsV0FBVyxLQUFLLFNBQVMsU0FBUyxDQUFDLEtBQUssS0FBSztFQUNsRCxNQUFNLFVBQVUsS0FBSyxTQUFTLFFBQVEsUUFBUSxRQUFRLHFCQUFxQixDQUFDO0VBQzVFLElBQUksV0FBVyxLQUFLLEtBQUssT0FBTyxPQUFPLE1BQU0sS0FBSyxZQUFZLEtBQUssV0FBVyxTQUFTLFFBQVEsUUFBUSxZQUFZO0NBQ3JIO0NBRUEsaUJBQWlCLFVBQVU7RUFDekIsTUFBTSxRQUFRLEtBQUssTUFBTSxXQUFXLFNBQVMsU0FBUyxNQUFNLFVBQVUsS0FBSyxTQUFTLE1BQU0sTUFBTSxDQUFDO0VBQ2pHLElBQUksUUFBUSxHQUFHO0VBQ2YsSUFBSSxDQUFDLEtBQUssS0FBSztHQUNiLEtBQUssb0JBQW9CO0dBQ3pCO0VBQ0Y7RUFDQSxLQUFLLE1BQU07RUFDWCxLQUFLLEtBQUssS0FBSztDQUNqQjtBQUNGO0FBRUEsSUFBSSxDQUFDLGVBQWUsSUFBSSxrQkFBa0IsR0FDeEMsZUFBZSxPQUFPLG9CQUFvQixlQUFlIiwibmFtZXMiOltdLCJpZ25vcmVMaXN0IjpbXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogR2FsbGVyaWEgYW5pbWF0YSA8YW5pbWF0ZWQtZ2FsbGVyeT4gKHNlY3Rpb25zL2dhbGxlcnkubGlxdWlkKTogZGlzcG9zaXppb25pIDNEIGNvbiB0cmFzY2luYW1lbnRvLFxuICogbW9sbGUgZGkgTW90aW9uLCB0YXN0aWVyYSwgdHJhY2twYWQgZSBhcGVydHVyYSBkZWxsJ2VsZW1lbnRvLiBVbmEgZGlzcG9zaXppb25lIHBlciBlbnRyeXBvaW50XG4gKiAoZ2FsbGVyeS08bm9tZT4uanMpLCBpbXBvcnRhdGEgaW4gbW9kbyBkaW5hbWljbzsgc290dG8gaSA3NTBweCBwdcOyIHZhbGVybmUgdW4nYWx0cmEuXG4gKiBTZW56YSBKUyDDqCB1biBjYXJvc2VsbG8gY29uIHNjcm9sbC1zbmFwOyBjb24gbW92aW1lbnRvIHJpZG90dG8gZ2xpIHNwb3N0YW1lbnRpIHNvbm8gaW1tZWRpYXRpLlxuICovXG5cbmltcG9ydCB7IGZyYW1lIH0gZnJvbSAnbW90aW9uJztcbmltcG9ydCB7IG5vcm1hbGl6ZUluZGV4IH0gZnJvbSAnQC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzJztcbmltcG9ydCB7IFNwcmluZ1ZhbHVlIH0gZnJvbSAnQC9zY3JpcHRzL3NwcmluZy12YWx1ZS5qcyc7XG5pbXBvcnQgeyBwcmV2ZW50VG91Y2hGbGluZyB9IGZyb20gJ0Avc2NyaXB0cy90b3VjaC1mbGluZy5qcyc7XG5cbi8vIFBlcmNvcnNpIGxldHRlcmFsaTogVml0ZSByaXNvbHZlIGdsaSBpbXBvcnQgZGluYW1pY2kgc29sbyBzZSBpbCBub21lIGRlbCBmaWxlIMOoIHNjcml0dG8gcGVyIGludGVyb1xuY29uc3QgQVJSQU5HRU1FTlRTID0ge1xuICBsaXN0OiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1saXN0LmpzJyksXG4gIGdyaWQ6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LWdyaWQuanMnKSxcbiAgY292ZXJmbG93OiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1jb3ZlcmZsb3cuanMnKSxcbiAgc3RhY2s6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LXN0YWNrLmpzJyksXG4gIGJhcnJlbDogKCkgPT4gaW1wb3J0KCcuL2dhbGxlcnktYmFycmVsLmpzJyksXG4gIHJpbmc6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LXJpbmcuanMnKSxcbiAgaGVsaXg6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LWhlbGl4LmpzJyksXG4gIHNwaGVyZTogKCkgPT4gaW1wb3J0KCcuL2dhbGxlcnktc3BoZXJlLmpzJyksXG59O1xuXG5jb25zdCByZWR1Y2VkTW90aW9uID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiByZWR1Y2UpJyk7XG4vLyBTb3R0byB2YWxlIFwiRGlzcG9zaXppb25lIHN1IG1vYmlsZVwiIChicmVha3BvaW50IG1kLCBjb21lIGwnYWx0ZXp6YSBkZWxsYSBzY2VuYSlcbmNvbnN0IFdJREVfUVVFUlkgPSAnKG1pbi13aWR0aDogNzUwcHgpJztcbmNvbnN0IFNQUklORyA9IHsgc3RpZmZuZXNzOiAyNjAsIGRhbXBpbmc6IDM0LCByZXN0RGVsdGE6IDAuMDAxLCByZXN0U3BlZWQ6IDAuMDEgfTtcbmNvbnN0IE9QRU5fU1BSSU5HID0geyBzdGlmZm5lc3M6IDMyMCwgZGFtcGluZzogMzYsIHJlc3REZWx0YTogMC4wMDEgfTtcbmNvbnN0IERSQUdfVEhSRVNIT0xEID0gNjsgLy8gcHggcHJpbWEgY2hlIHVuIGNsaWMgZGl2ZW50aSB1biB0cmFzY2luYW1lbnRvXG5jb25zdCBXSEVFTF9TRVRUTEUgPSAxNDA7IC8vIG1zIGRvcG8gbCd1bHRpbW8gZXZlbnRvIHdoZWVsIHByaW1hIGRpIGFsbGluZWFyZSBsJ2VsZW1lbnRvIHBpw7kgdmljaW5vXG5jb25zdCBESU1fV0hFTl9PUEVOID0gMC44NTsgLy8gcXVhbnRvIHNpIGF0dGVudWFubyBnbGkgYWx0cmkgZWxlbWVudGkgbWVudHJlIHVubyDDqCBhcGVydG9cbi8vIENvbiB3aWxsLWNoYW5nZTogdHJhbnNmb3JtIENocm9tZSBkaXNlZ25hIGwnZWxlbWVudG8gYWxsYSBtaXN1cmEgZGVsIGxheW91dCBlIG5vbiBsbyByaWRpc2VnbmEgcXVhbmRvIGxhIHNjYWxhXG4vLyBjYW1iaWEgKHRvZ2xpZXJsbyBhbGwnYXBlcnR1cmEgZmFjZXZhIHBlcmRlcmUgZmx1aWRpdMOgKTogZ2xpIGVsZW1lbnRpIHNvbm8gaW1wYWdpbmF0aSBnacOgIGFsbGEgbWlzdXJhIGFwZXJ0YVxuLy8gKHpvb20pIGUgcmltcGljY2lvbGl0aSBkYWwgdHJhbnNmb3JtLCBjb3PDrCBxdWVsbG8gYXBlcnRvIGFycml2YSBhIHNjYWxhIDEgbml0aWRvLiBJbCBsaW1pdGUgdGllbmUgYSBiYWRhIGxhXG4vLyBtZW1vcmlhIGRlbGxhIHNjaGVkYSB2aWRlbyAocGl4ZWwgw5cgem9vbcKyKS5cbmNvbnN0IE1BWF9aT09NID0gMjtcbmNvbnN0IEJBU0VfUE9TRSA9IHsgeDogMCwgeTogMCwgejogMCwgcng6IDAsIHJ5OiAwLCByejogMCwgc2NhbGU6IDEsIG9wYWNpdHk6IDEgfTtcbmNvbnN0IEZPQ1VTQUJMRSA9ICdhW2hyZWZdLCBidXR0b24sIGlucHV0LCBzZWxlY3QsIHRleHRhcmVhJztcblxuY29uc3QgbWl4ID0gKGZyb20sIHRvLCBwcm9ncmVzcykgPT4gZnJvbSArICh0byAtIGZyb20pICogcHJvZ3Jlc3M7XG5cbmZ1bmN0aW9uIG1peFBvc2UoZnJvbSwgdG8sIHByb2dyZXNzKSB7XG4gIGNvbnN0IHBvc2UgPSB7fTtcbiAgZm9yIChjb25zdCBrZXkgaW4gQkFTRV9QT1NFKSBwb3NlW2tleV0gPSBtaXgoZnJvbVtrZXldLCB0b1trZXldLCBwcm9ncmVzcyk7XG4gIHJldHVybiBwb3NlO1xufVxuXG4vKiogem9vbSA9IC0tZ2FsbGVyeS16b29tIGRlZ2xpIGVsZW1lbnRpOiBpbmdyYW5kaXNjZSBhbmNoZSBsZSB0cmFzbGF6aW9uaSBkZWwgdHJhbnNmb3JtLCBjaGUgdmFubm8gZGl2aXNlLiAqL1xuZnVuY3Rpb24gYXBwbHlQb3NlKGVsZW1lbnQsIHBvc2UsIHpvb20pIHtcbiAgZWxlbWVudC5zdHlsZS50cmFuc2Zvcm0gPVxuICAgIGB0cmFuc2xhdGUzZCgke3Bvc2UueCAvIHpvb219cHgsICR7cG9zZS55IC8gem9vbX1weCwgJHtwb3NlLnogLyB6b29tfXB4KSBgICtcbiAgICBgcm90YXRlWSgke3Bvc2Uucnl9ZGVnKSByb3RhdGVYKCR7cG9zZS5yeH1kZWcpIHJvdGF0ZVooJHtwb3NlLnJ6fWRlZykgc2NhbGUoJHtwb3NlLnNjYWxlIC8gem9vbX0pYDtcbiAgZWxlbWVudC5zdHlsZS5vcGFjaXR5ID0gcG9zZS5vcGFjaXR5O1xuICBlbGVtZW50LnN0eWxlLnZpc2liaWxpdHkgPSBwb3NlLm9wYWNpdHkgPCAwLjAxID8gJ2hpZGRlbicgOiAnJztcbn1cblxuLyoqIENvcGlhIGRlY29yYXRpdmEgKGdyaWdsaWEgcmlwZXR1dGEsIGNpY2xvKTogY2xpY2NhYmlsZSBtYSBub24gcmFnZ2l1bmdpYmlsZSBkYSB0YXN0aWVyYS4gKi9cbmZ1bmN0aW9uIG1ha2VDbG9uZShpdGVtKSB7XG4gIGNvbnN0IGNsb25lID0gaXRlbS5jbG9uZU5vZGUodHJ1ZSk7XG4gIGZvciAoY29uc3QgYXR0cmlidXRlIG9mIEFycmF5LmZyb20oY2xvbmUuYXR0cmlidXRlcykpIHtcbiAgICBpZiAoYXR0cmlidXRlLm5hbWUuc3RhcnRzV2l0aCgnZGF0YS1zaG9waWZ5JykpIGNsb25lLnJlbW92ZUF0dHJpYnV0ZShhdHRyaWJ1dGUubmFtZSk7XG4gIH1cbiAgY2xvbmUucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWFjdGl2ZScpO1xuICBjbG9uZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtaGlkZGVuJywgJ3RydWUnKTtcbiAgLy8gTG8gc3RhbmRhcmQgZXZlbnQgc2hvcGlmeTpwcm9kdWN0OnZpZXcgdmFsZSBwZXIgbGEgY2FyZCBvcmlnaW5hbGUsIG5vbiBwZXIgbGUgY29waWVcbiAgY2xvbmUucXVlcnlTZWxlY3RvckFsbCgncy12aWV3LWV2ZW50JykuZm9yRWFjaCgoZXZlbnQpID0+IGV2ZW50LnJlcGxhY2VXaXRoKC4uLmV2ZW50LmNoaWxkTm9kZXMpKTtcbiAgY2xvbmUucXVlcnlTZWxlY3RvckFsbCgnW2lkXScpLmZvckVhY2goKG5vZGUpID0+IG5vZGUucmVtb3ZlQXR0cmlidXRlKCdpZCcpKTtcbiAgY2xvbmUucXVlcnlTZWxlY3RvckFsbChGT0NVU0FCTEUpLmZvckVhY2goKGNvbnRyb2wpID0+IChjb250cm9sLnRhYkluZGV4ID0gLTEpKTtcbiAgLy8gQ29sb3JpIGRlbGxlIGNhcmQgcHJvZG90dG86IGxlIGNvcGllIG5vbiBkZXZvbm8gY29uZGl2aWRlcmUgaWwgZ3J1cHBvIGRpIHJhZGlvIGRlbGwnb3JpZ2luYWxlXG4gIGNsb25lLnF1ZXJ5U2VsZWN0b3JBbGwoJ2lucHV0JykuZm9yRWFjaCgoaW5wdXQpID0+IHtcbiAgICBpbnB1dC5kaXNhYmxlZCA9IHRydWU7XG4gICAgaW5wdXQucmVtb3ZlQXR0cmlidXRlKCduYW1lJyk7XG4gIH0pO1xuICBjbG9uZS5xdWVyeVNlbGVjdG9yQWxsKCd2aWRlbycpLmZvckVhY2goKHZpZGVvKSA9PiB7XG4gICAgdmlkZW8ucmVtb3ZlQXR0cmlidXRlKCdhdXRvcGxheScpO1xuICAgIHZpZGVvLmNvbnRyb2xzID0gZmFsc2U7XG4gIH0pO1xuICByZXR1cm4gY2xvbmU7XG59XG5cbmNsYXNzIEFuaW1hdGVkR2FsbGVyeSBleHRlbmRzIEhUTUxFbGVtZW50IHtcbiAgY29ubmVjdGVkQ2FsbGJhY2soKSB7XG4gICAgdGhpcy5zdGFnZSA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS1zdGFnZV0nKTtcbiAgICB0aGlzLnBsYW5lID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LXBsYW5lXScpO1xuICAgIHRoaXMuaXRlbXMgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtZ2FsbGVyeS1pdGVtXScpKTtcbiAgICBjb25zdCBjb25maWdTY3JpcHQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktY29uZmlnXScpO1xuICAgIGlmICghdGhpcy5zdGFnZSB8fCAhdGhpcy5wbGFuZSB8fCAhY29uZmlnU2NyaXB0IHx8IHRoaXMuaXRlbXMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgICB0aGlzLmNvbmZpZyA9IEpTT04ucGFyc2UoY29uZmlnU2NyaXB0LnRleHRDb250ZW50KTtcbiAgICB0aGlzLmFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuXG4gICAgY29uc3QgeyBhcnJhbmdlbWVudCwgYXJyYW5nZW1lbnRNb2JpbGUgfSA9IHRoaXMuY29uZmlnO1xuICAgIGlmIChhcnJhbmdlbWVudE1vYmlsZSAmJiBhcnJhbmdlbWVudE1vYmlsZSAhPT0gYXJyYW5nZW1lbnQpIHtcbiAgICAgIHRoaXMud2lkZVF1ZXJ5ID0gd2luZG93Lm1hdGNoTWVkaWEoV0lERV9RVUVSWSk7XG4gICAgICB0aGlzLndpZGVRdWVyeS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB0aGlzLmxvYWRBcnJhbmdlbWVudCgpLCB7IHNpZ25hbDogdGhpcy5hYm9ydC5zaWduYWwgfSk7XG4gICAgfVxuICAgIHRoaXMubG9hZEFycmFuZ2VtZW50KCk7XG4gIH1cblxuICAvKiogSW1wb3J0YSBsYSBkaXNwb3NpemlvbmUgZGVsbGEgbGFyZ2hlenphIGF0dHVhbGU7IGFsbGEgcHJpbWEgYXZ2aWEgbGEgZ2FsbGVyaWEsIHBvaSBsYSBzb3N0aXR1aXNjZS4gKi9cbiAgbG9hZEFycmFuZ2VtZW50KCkge1xuICAgIGNvbnN0IHNpZ25hbCA9IHRoaXMuYWJvcnQuc2lnbmFsO1xuICAgIGNvbnN0IHdhbnRlZCA9IHRoaXMud2lkZVF1ZXJ5ICYmICF0aGlzLndpZGVRdWVyeS5tYXRjaGVzID8gdGhpcy5jb25maWcuYXJyYW5nZW1lbnRNb2JpbGUgOiB0aGlzLmNvbmZpZy5hcnJhbmdlbWVudDtcbiAgICBjb25zdCBuYW1lID0gd2FudGVkIGluIEFSUkFOR0VNRU5UUyA/IHdhbnRlZCA6ICdsaXN0JztcbiAgICBpZiAobmFtZSA9PT0gdGhpcy5hcnJhbmdlbWVudE5hbWUpIHJldHVybjtcbiAgICB0aGlzLmFycmFuZ2VtZW50TmFtZSA9IG5hbWU7XG5cbiAgICBBUlJBTkdFTUVOVFNbbmFtZV0oKS50aGVuKCh7IGRlZmF1bHQ6IGFycmFuZ2VtZW50IH0pID0+IHtcbiAgICAgIC8vIFNlY3Rpb24gcmltb3NzYSBvIHJpY2FyaWNhdGEgZGFsIHRoZW1lIGVkaXRvciwgbyBsYXJnaGV6emEgY2FtYmlhdGEgZGkgbnVvdm8sIG5lbCBmcmF0dGVtcG9cbiAgICAgIGlmIChzaWduYWwuYWJvcnRlZCB8fCBuYW1lICE9PSB0aGlzLmFycmFuZ2VtZW50TmFtZSkgcmV0dXJuO1xuICAgICAgY29uc3Qgb3B0aW9ucyA9IHRoaXMuY29uZmlnLm9wdGlvbnNbbmFtZV0gPz8ge307XG4gICAgICBpZiAodGhpcy5hcnJhbmdlbWVudCkgdGhpcy5zd2l0Y2hBcnJhbmdlbWVudChhcnJhbmdlbWVudCwgb3B0aW9ucyk7XG4gICAgICBlbHNlIHRoaXMuaW5pdChhcnJhbmdlbWVudCwgb3B0aW9ucywgc2lnbmFsKTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qKiBGaW5lc3RyYSBjaGUgYXR0cmF2ZXJzYSBpIDc1MHB4OiByaXBhcnRlIGRhbGwnZWxlbWVudG8gaW4gcHJpbW8gcGlhbm8gY29uIGxhIG51b3ZhIGRpc3Bvc2l6aW9uZS4gKi9cbiAgc3dpdGNoQXJyYW5nZW1lbnQoYXJyYW5nZW1lbnQsIG9wdGlvbnMpIHtcbiAgICB0aGlzLnUuc3RvcCgpO1xuICAgIHRoaXMudi5zdG9wKCk7XG4gICAgdGhpcy5wb2ludGVyID0gbnVsbDtcbiAgICB0aGlzLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1kcmFnZ2luZycpO1xuICAgIGlmICh0aGlzLm9wZW5FbGVtZW50ICE9PSBudWxsKSB7XG4gICAgICB0aGlzLmVsZW1lbnRzW3RoaXMub3BlbkVsZW1lbnRdPy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtb3BlbmVkJyk7XG4gICAgICB0aGlzLmVsZW1lbnRzLmZvckVhY2goKGVsZW1lbnQpID0+IChlbGVtZW50LmluZXJ0ID0gZmFsc2UpKTtcbiAgICAgIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdkYXRhLW9wZW4nKTtcbiAgICAgIGlmICh0aGlzLmNsb3NlQnV0dG9uKSB0aGlzLmNsb3NlQnV0dG9uLmhpZGRlbiA9IHRydWU7XG4gICAgICB0aGlzLmlzT3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5vcGVuRWxlbWVudCA9IG51bGw7XG4gICAgICB0aGlzLm9wZW5Qcm9ncmVzcy5qdW1wKDApO1xuICAgICAgdGhpcy51cGRhdGVWaWRlb3MoKTtcbiAgICB9XG4gICAgdGhpcy5jbG9uZXMuZm9yRWFjaCgoY2xvbmUpID0+IGNsb25lLnJlbW92ZSgpKTtcbiAgICB0aGlzLmNsb25lcyA9IFtdO1xuICAgIHRoaXMuZWxlbWVudHMgPSB0aGlzLml0ZW1zO1xuICAgIHRoaXMuYXJyYW5nZW1lbnQgPSBhcnJhbmdlbWVudDtcbiAgICB0aGlzLm9wdGlvbnMgPSBvcHRpb25zO1xuICAgIHRoaXMuaW5pdGlhbGl6ZWQgPSBmYWxzZTtcbiAgICB0aGlzLm1lYXN1cmUoKTtcbiAgfVxuXG4gIGluaXQoYXJyYW5nZW1lbnQsIG9wdGlvbnMsIHNpZ25hbCkge1xuICAgIHRoaXMuYXJyYW5nZW1lbnQgPSBhcnJhbmdlbWVudDtcbiAgICB0aGlzLm9wdGlvbnMgPSBvcHRpb25zO1xuICAgIHRoaXMuZWxlbWVudHMgPSB0aGlzLml0ZW1zO1xuICAgIHRoaXMuY2xvbmVzID0gW107XG4gICAgdGhpcy52aWRlb3MgPSB0aGlzLml0ZW1zLm1hcCgoaXRlbSkgPT4gaXRlbS5xdWVyeVNlbGVjdG9yKCd2aWRlbycpKTtcbiAgICB0aGlzLnZpZGVvcy5mb3JFYWNoKCh2aWRlbykgPT4gdmlkZW8gJiYgKHZpZGVvLmNvbnRyb2xzID0gZmFsc2UpKTtcbiAgICB0aGlzLmluaXRpYWxpemVkID0gZmFsc2U7XG4gICAgdGhpcy5mb2N1c0luZGV4ID0gMDtcbiAgICB0aGlzLm9wZW5FbGVtZW50ID0gbnVsbDsgLy8gaW5kaWNlIGluIHRoaXMuZWxlbWVudHMgZGVsbCdlbGVtZW50byBhcGVydG8gKG8gaW4gY2hpdXN1cmEpXG4gICAgdGhpcy5pc09wZW4gPSBmYWxzZTtcbiAgICB0aGlzLm9wZW5TY2FsZSA9IDE7XG4gICAgdGhpcy56b29tID0gMTtcbiAgICB0aGlzLmluVmlldyA9IGZhbHNlO1xuXG4gICAgLy8gUGF1c2EgZGVpIHZpZGVvIChXQ0FHIDIuMi4yKSwgdW5pY2EgcGVyIGxhIGdhbGxlcmlhXG4gICAgdGhpcy52aWRlb1RvZ2dsZSA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS12aWRlby10b2dnbGVdJyk7XG4gICAgdGhpcy5zZXRWaWRlb3NQYXVzZWQocmVkdWNlZE1vdGlvbi5tYXRjaGVzKTtcblxuICAgIHRoaXMuY2xvc2VCdXR0b24gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktY2xvc2VdJyk7XG4gICAgdGhpcy5jb3VudGVyID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWNvdW50ZXJdJyk7XG4gICAgdGhpcy5zdGF0dXMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktc3RhdHVzXScpO1xuICAgIC8vIFNvbG8gY29uIGkgdGVzdGkgc290dG8gbGEgZ2FsbGVyaWE6IG1vc3RyYW5vIHF1ZWxsaSBkZWxsJ2VsZW1lbnRvIGluIHByaW1vIHBpYW5vXG4gICAgdGhpcy5kZXRhaWxzID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWRldGFpbHNdJyk7XG4gICAgdGhpcy5jYXB0aW9uID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWNhcHRpb25dJyk7XG4gICAgdGhpcy5saW5rID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWxpbmtdJyk7XG5cbiAgICB0aGlzLnUgPSBuZXcgU3ByaW5nVmFsdWUoMCwgdGhpcy5yZXF1ZXN0UmVuZGVyKTtcbiAgICB0aGlzLnYgPSBuZXcgU3ByaW5nVmFsdWUoMCwgdGhpcy5yZXF1ZXN0UmVuZGVyKTtcbiAgICB0aGlzLm9wZW5Qcm9ncmVzcyA9IG5ldyBTcHJpbmdWYWx1ZSgwLCB0aGlzLnJlcXVlc3RSZW5kZXIpO1xuXG4gICAgdGhpcy5zdGFnZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHRoaXMub25Qb2ludGVyRG93biwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5zdGFnZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMub25Qb2ludGVyTW92ZSwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5zdGFnZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCB0aGlzLm9uUG9pbnRlclVwLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnN0YWdlLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCB0aGlzLm9uUG9pbnRlclVwLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnN0YWdlLmFkZEV2ZW50TGlzdGVuZXIoJ2RyYWdzdGFydCcsIChldmVudCkgPT4gZXZlbnQucHJldmVudERlZmF1bHQoKSwgeyBzaWduYWwgfSk7XG4gICAgLy8gQ2hyb21lIEFuZHJvaWQ6IHNlbnphLCBpbCBwcmltbyB0b2NjbyBzdSB1bmEgY2FyZCBkb3BvIHVubyBzd2lwZSB2ZWxvY2Ugbm9uIGRpdmVudGEgdW4gY2xpY1xuICAgIHByZXZlbnRUb3VjaEZsaW5nKHRoaXMuc3RhZ2UsICgpID0+IEJvb2xlYW4odGhpcy5wb2ludGVyPy5tb3ZlZCksIHNpZ25hbCk7XG4gICAgdGhpcy5zdGFnZS5hZGRFdmVudExpc3RlbmVyKCd3aGVlbCcsIHRoaXMub25XaGVlbCwgeyBwYXNzaXZlOiBmYWxzZSwgc2lnbmFsIH0pO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2tDYXB0dXJlLCB7IGNhcHR1cmU6IHRydWUsIHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93biwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyb3ZlcicsIHRoaXMub25JbnRlbnQsIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignZm9jdXNpbicsIHRoaXMub25JbnRlbnQsIHsgc2lnbmFsIH0pO1xuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Nob3BpZnk6YmxvY2s6c2VsZWN0JywgdGhpcy5vbkJsb2NrU2VsZWN0LCB7IHNpZ25hbCB9KTtcblxuICAgIC8vIE1pc3VyZSBzb2xvIGRhbGxlIGVudHJ5IGRlbCBSZXNpemVPYnNlcnZlciwgbWFpIGxldHRlIGFsbCdhdnZpbyBuw6kgY29uIG9mZnNldFdpZHRoOiBuaWVudGUgbGF5b3V0XG4gICAgLy8gZm9yemF0by4gSWwgcHJpbW8gZWxlbWVudG8gZMOgIGxhIG1pc3VyYSBkaSB0dXR0aS5cbiAgICB0aGlzLnNpemUgPSB7IHdpZHRoOiAwLCBoZWlnaHQ6IDAsIHN0YWdlV2lkdGg6IDAsIHN0YWdlSGVpZ2h0OiAwIH07XG4gICAgdGhpcy5yZXNpemVPYnNlcnZlciA9IG5ldyBSZXNpemVPYnNlcnZlcih0aGlzLm9uUmVzaXplKTtcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyLm9ic2VydmUodGhpcy5zdGFnZSk7XG4gICAgdGhpcy5yZXNpemVPYnNlcnZlci5vYnNlcnZlKHRoaXMuaXRlbXNbMF0pO1xuICAgIHRoaXMuaW50ZXJzZWN0aW9uT2JzZXJ2ZXIgPSBuZXcgSW50ZXJzZWN0aW9uT2JzZXJ2ZXIoKFtlbnRyeV0pID0+IHtcbiAgICAgIHRoaXMuaW5WaWV3ID0gZW50cnkuaXNJbnRlcnNlY3Rpbmc7XG4gICAgICB0aGlzLnVwZGF0ZVZpZGVvcygpO1xuICAgIH0pO1xuICAgIHRoaXMuaW50ZXJzZWN0aW9uT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzKTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuYWJvcnQ/LmFib3J0KCk7XG4gICAgW3RoaXMudSwgdGhpcy52LCB0aGlzLm9wZW5Qcm9ncmVzc10uZm9yRWFjaCgodmFsdWUpID0+IHZhbHVlPy5zdG9wKCkpO1xuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcbiAgICB0aGlzLmludGVyc2VjdGlvbk9ic2VydmVyPy5kaXNjb25uZWN0KCk7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMud2hlZWxUaW1lcik7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMuc3RhdHVzVGltZXIpO1xuICAgIHRoaXMuY2xvbmVzPy5mb3JFYWNoKChjbG9uZSkgPT4gY2xvbmUucmVtb3ZlKCkpO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIE1pc3VyZSBlIHJlc2EgKi9cblxuICAvKiogQXJyaXZhbm8gc29sbyBsZSBlbnRyeSBjYW1iaWF0ZS4gQXJyb3RvbmRhdGUgY29tZSBvZmZzZXRXaWR0aC9jbGllbnRXaWR0aCAobGEgc2NlbmEgbm9uIGhhIGJvcmRpIG7DqSBwYWRkaW5nKS4gKi9cbiAgb25SZXNpemUgPSAoZW50cmllcykgPT4ge1xuICAgIGZvciAoY29uc3QgZW50cnkgb2YgZW50cmllcykge1xuICAgICAgaWYgKGVudHJ5LnRhcmdldCA9PT0gdGhpcy5zdGFnZSkge1xuICAgICAgICBjb25zdCBib3ggPSBlbnRyeS5jb250ZW50Qm94U2l6ZT8uWzBdO1xuICAgICAgICB0aGlzLnNpemUuc3RhZ2VXaWR0aCA9IGJveCA/IE1hdGgucm91bmQoYm94LmlubGluZVNpemUpIDogdGhpcy5zdGFnZS5jbGllbnRXaWR0aDtcbiAgICAgICAgdGhpcy5zaXplLnN0YWdlSGVpZ2h0ID0gYm94ID8gTWF0aC5yb3VuZChib3guYmxvY2tTaXplKSA6IHRoaXMuc3RhZ2UuY2xpZW50SGVpZ2h0O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgYm94ID0gZW50cnkuYm9yZGVyQm94U2l6ZT8uWzBdO1xuICAgICAgICB0aGlzLnNpemUud2lkdGggPSBib3ggPyBNYXRoLnJvdW5kKGJveC5pbmxpbmVTaXplKSA6IGVudHJ5LnRhcmdldC5vZmZzZXRXaWR0aDtcbiAgICAgICAgdGhpcy5zaXplLmhlaWdodCA9IGJveCA/IE1hdGgucm91bmQoYm94LmJsb2NrU2l6ZSkgOiBlbnRyeS50YXJnZXQub2Zmc2V0SGVpZ2h0O1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLm1lYXN1cmUoKTtcbiAgfTtcblxuICBtZWFzdXJlKCkge1xuICAgIGNvbnN0IHsgd2lkdGgsIGhlaWdodCwgc3RhZ2VXaWR0aCwgc3RhZ2VIZWlnaHQgfSA9IHRoaXMuc2l6ZTtcbiAgICBpZiAoIXdpZHRoKSByZXR1cm47IC8vIHNlY3Rpb24gbmFzY29zdGE6IHJpcHJvdmEgaWwgUmVzaXplT2JzZXJ2ZXIgcXVhbmRvIGRpdmVudGEgdmlzaWJpbGVcblxuICAgIGNvbnN0IGN0eCA9IHtcbiAgICAgIGNvdW50OiB0aGlzLml0ZW1zLmxlbmd0aCxcbiAgICAgIHdpZHRoLFxuICAgICAgaGVpZ2h0LFxuICAgICAgZ2FwOiB0aGlzLmNvbmZpZy5nYXAsXG4gICAgICByb29tOiB0aGlzLmNvbmZpZy5yb29tLFxuICAgICAgbG9vcDogdGhpcy5jb25maWcubG9vcCxcbiAgICAgIHN0YWdlV2lkdGgsXG4gICAgICBzdGFnZUhlaWdodCxcbiAgICAgIG9wdGlvbnM6IHRoaXMub3B0aW9ucyxcbiAgICB9O1xuICAgIGN0eC5sYXlvdXQgPSB0aGlzLmFycmFuZ2VtZW50LnByZXBhcmU/LihjdHgpID8/IHt9O1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgY29uc3QgeyByb29tIH0gPSBjdHg7XG4gICAgdGhpcy5vcGVuU2NhbGUgPSBNYXRoLm1heCgxLCBNYXRoLm1pbigoc3RhZ2VXaWR0aCAtIDIgKiByb29tKSAvIHdpZHRoLCAoc3RhZ2VIZWlnaHQgLSAyICogcm9vbSkgLyBoZWlnaHQpKTtcbiAgICBjb25zdCB6b29tID0gdGhpcy5jb25maWcub3BlbiA/IE1hdGgubWluKE1BWF9aT09NLCB0aGlzLm9wZW5TY2FsZSkgOiAxO1xuICAgIGNvbnN0IHpvb21DaGFuZ2VkID0gem9vbSAhPT0gdGhpcy56b29tO1xuICAgIGlmICh6b29tQ2hhbmdlZCkge1xuICAgICAgdGhpcy56b29tID0gem9vbTtcbiAgICAgIHRoaXMuc3R5bGUuc2V0UHJvcGVydHkoJy0tZ2FsbGVyeS16b29tJywgem9vbSk7XG4gICAgfVxuICAgIC8vIFByb3NwZXR0aXZhIHJpbGV0dGEgc29sbyBhbGxhIHByb3NzaW1hIGFwZXJ0dXJhOiBnZXRDb21wdXRlZFN0eWxlIGZvcnplcmViYmUgaWwgcmljYWxjb2xvIGRlZ2xpIHN0aWxpXG4gICAgdGhpcy5wZXJzcGVjdGl2ZSA9IG51bGw7XG4gICAgdGhpcy5zdGFnZS5zdHlsZS50b3VjaEFjdGlvbiA9IHRoaXMuYXJyYW5nZW1lbnQudG91Y2hBY3Rpb24oY3R4KTtcbiAgICB0aGlzLnN5bmNDbG9uZXMoKTtcblxuICAgIGlmICghdGhpcy5pbml0aWFsaXplZCkge1xuICAgICAgdGhpcy5pbml0aWFsaXplZCA9IHRydWU7XG4gICAgICBsZXQgaW5pdGlhbCA9IHRoaXMuYXJyYW5nZW1lbnQuaW5pdGlhbChjdHgpO1xuICAgICAgLy8gQ2FtYmlvIGRpIGRpc3Bvc2l6aW9uZTogcmVzdGEgaW4gcHJpbW8gcGlhbm8gbG8gc3Rlc3NvIGVsZW1lbnRvXG4gICAgICBpZiAodGhpcy5mb2N1c0luZGV4ID4gMCkge1xuICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmFycmFuZ2VtZW50LnN0YXRlRm9yKHRoaXMuZm9jdXNJbmRleCwgaW5pdGlhbCwgY3R4KTtcbiAgICAgICAgaW5pdGlhbCA9IHsgdTogdGFyZ2V0LnUsIHY6IHRhcmdldC52ID8/IGluaXRpYWwudiB9O1xuICAgICAgfVxuICAgICAgdGhpcy51Lmp1bXAoaW5pdGlhbC51KTtcbiAgICAgIHRoaXMudi5qdW1wKGluaXRpYWwudik7XG4gICAgICB0aGlzLnNldEZvY3VzKHRoaXMuYXJyYW5nZW1lbnQuZm9jdXNPZihpbml0aWFsLCBjdHgpLCBmYWxzZSk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgdGhpcy50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtcmVhZHknLCB0cnVlKTtcbiAgICAgIC8vIEJsb2NjbyBzZWxlemlvbmF0byBuZWwgdGhlbWUgZWRpdG9yIHByaW1hIGRlbGxhIHByaW1hIG1pc3VyYVxuICAgICAgaWYgKHRoaXMucGVuZGluZ0Jsb2NrSW5kZXggIT0gbnVsbCkgdGhpcy5nb1RvKHRoaXMucGVuZGluZ0Jsb2NrSW5kZXgpO1xuICAgICAgdGhpcy5wZW5kaW5nQmxvY2tJbmRleCA9IG51bGw7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIC8vIFpvb20gZSBwb3NlIG5lbGxvIHN0ZXNzbyBmb3RvZ3JhbW1hOiBsbyB6b29tIG51b3ZvIGNvbiBsZSBwb3NlIHZlY2NoaWUgc3Bvc3RlcmViYmUgZ2xpIGVsZW1lbnRpIHBlciB1biBpc3RhbnRlXG4gICAgaWYgKHpvb21DaGFuZ2VkKSB0aGlzLnJlbmRlcigpO1xuICAgIGVsc2UgdGhpcy5yZXF1ZXN0UmVuZGVyKCk7XG4gIH1cblxuICBzeW5jQ2xvbmVzKCkge1xuICAgIGNvbnN0IGNlbGxzID0gdGhpcy5jdHgubGF5b3V0LmNlbGxzO1xuICAgIGNvbnN0IG5lZWRlZCA9IGNlbGxzID8gY2VsbHMubGVuZ3RoIC0gdGhpcy5pdGVtcy5sZW5ndGggOiAwO1xuICAgIGlmIChuZWVkZWQgPT09IHRoaXMuY2xvbmVzLmxlbmd0aCkgcmV0dXJuO1xuXG4gICAgdGhpcy5jbG9uZXMuZm9yRWFjaCgoY2xvbmUpID0+IGNsb25lLnJlbW92ZSgpKTtcbiAgICB0aGlzLmNsb25lcyA9IFtdO1xuICAgIGZvciAobGV0IGVsZW1lbnQgPSB0aGlzLml0ZW1zLmxlbmd0aDsgZWxlbWVudCA8IHRoaXMuaXRlbXMubGVuZ3RoICsgbmVlZGVkOyBlbGVtZW50KyspIHtcbiAgICAgIGNvbnN0IGNsb25lID0gbWFrZUNsb25lKHRoaXMuaXRlbXNbY2VsbHNbZWxlbWVudF0uaXRlbV0pO1xuICAgICAgdGhpcy5wbGFuZS5hcHBlbmQoY2xvbmUpO1xuICAgICAgdGhpcy5jbG9uZXMucHVzaChjbG9uZSk7XG4gICAgfVxuICAgIHRoaXMuZWxlbWVudHMgPSBbLi4udGhpcy5pdGVtcywgLi4udGhpcy5jbG9uZXNdO1xuICB9XG5cbiAgcmVxdWVzdFJlbmRlciA9ICgpID0+IHtcbiAgICBpZiAodGhpcy5yZW5kZXJTY2hlZHVsZWQpIHJldHVybjtcbiAgICB0aGlzLnJlbmRlclNjaGVkdWxlZCA9IHRydWU7XG4gICAgZnJhbWUucmVuZGVyKHRoaXMucmVuZGVyKTtcbiAgfTtcblxuICByZW5kZXIgPSAoKSA9PiB7XG4gICAgdGhpcy5yZW5kZXJTY2hlZHVsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB7IGFycmFuZ2VtZW50LCBjdHggfSA9IHRoaXM7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcblxuICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZSgpO1xuICAgIGNvbnN0IHByb2dyZXNzID0gdGhpcy5vcGVuUHJvZ3Jlc3MuZ2V0KCk7XG4gICAgY3R4Lm9wZW4gPVxuICAgICAgdGhpcy5vcGVuRWxlbWVudCAhPT0gbnVsbCAmJiBwcm9ncmVzcyA+IDBcbiAgICAgICAgPyB7IGVsZW1lbnQ6IHRoaXMub3BlbkVsZW1lbnQsIHByb2dyZXNzLCBzY2FsZTogdGhpcy5vcGVuU2NhbGUgfVxuICAgICAgICA6IG51bGw7XG4gICAgLy8gTGV0dHVyYSBwcmltYSBkZWxsZSBzY3JpdHR1cmUgZGkgcXVlc3RhIHJlc2FcbiAgICBpZiAoY3R4Lm9wZW4gJiYgdGhpcy5wZXJzcGVjdGl2ZSA9PT0gbnVsbCkgdGhpcy5wZXJzcGVjdGl2ZSA9IHRoaXMucmVhZFBlcnNwZWN0aXZlKCk7XG5cbiAgICAvLyBMYSByb3RhemlvbmUgZGVsbGEgY2FtZXJhIHNpIGFubnVsbGEgbWVudHJlIHVuIGVsZW1lbnRvIHNpIGFwcmVcbiAgICBjb25zdCBwbGFuZSA9IHsgcng6IDAsIHJ5OiAwLCByejogMCwgcGl2b3Q6IDAsIC4uLmFycmFuZ2VtZW50LnBsYW5lPy4oY3R4KSB9O1xuICAgIGNvbnN0IGtlZXAgPSAxIC0gcHJvZ3Jlc3M7XG4gICAgdGhpcy5wbGFuZS5zdHlsZS50cmFuc2Zvcm0gPVxuICAgICAgYHRyYW5zbGF0ZVooJHstcGxhbmUucGl2b3R9cHgpIHJvdGF0ZVgoJHtwbGFuZS5yeCAqIGtlZXB9ZGVnKSByb3RhdGVZKCR7cGxhbmUucnkgKiBrZWVwfWRlZykgYCArXG4gICAgICBgcm90YXRlWigke3BsYW5lLnJ6ICoga2VlcH1kZWcpIHRyYW5zbGF0ZVooJHtwbGFuZS5waXZvdH1weClgO1xuXG4gICAgY29uc3QgcG9zZXMgPSB0aGlzLmVsZW1lbnRzLm1hcCgoXywgZWxlbWVudCkgPT4gKHsgLi4uQkFTRV9QT1NFLCAuLi5hcnJhbmdlbWVudC5wbGFjZShlbGVtZW50LCBzdGF0ZSwgY3R4KSB9KSk7XG5cbiAgICBpZiAoY3R4Lm9wZW4pIHtcbiAgICAgIGxldCB0b3AgPSAwO1xuICAgICAgcG9zZXMuZm9yRWFjaCgocG9zZSwgZWxlbWVudCkgPT4ge1xuICAgICAgICBpZiAoZWxlbWVudCA9PT0gY3R4Lm9wZW4uZWxlbWVudCkgcmV0dXJuO1xuICAgICAgICB0b3AgPSBNYXRoLm1heCh0b3AsIHBvc2Uueik7XG4gICAgICAgIHBvc2Uub3BhY2l0eSAqPSAxIC0gRElNX1dIRU5fT1BFTiAqIHByb2dyZXNzO1xuICAgICAgfSk7XG4gICAgICAvLyBEYXZhbnRpIGEgdHV0dGkgZ2xpIGFsdHJpOyBsYSBzY2FsYSBjb21wZW5zYSBsJ2luZ3JhbmRpbWVudG8gcHJvc3BldHRpY28gZG92dXRvIGEgelxuICAgICAgY29uc3QgeiA9IE1hdGgubWluKHRvcCArIDEsIHRoaXMucGVyc3BlY3RpdmUgLyAyKTtcbiAgICAgIGNvbnN0IHNjYWxlID0gdGhpcy5wZXJzcGVjdGl2ZSA/IChjdHgub3Blbi5zY2FsZSAqICh0aGlzLnBlcnNwZWN0aXZlIC0geikpIC8gdGhpcy5wZXJzcGVjdGl2ZSA6IGN0eC5vcGVuLnNjYWxlO1xuICAgICAgY29uc3QgdGFyZ2V0ID0geyAuLi5CQVNFX1BPU0UsIHosIHNjYWxlIH07XG4gICAgICBwb3Nlc1tjdHgub3Blbi5lbGVtZW50XSA9IG1peFBvc2UocG9zZXNbY3R4Lm9wZW4uZWxlbWVudF0sIHRhcmdldCwgcHJvZ3Jlc3MpO1xuICAgIH1cblxuICAgIHBvc2VzLmZvckVhY2goKHBvc2UsIGVsZW1lbnQpID0+IGFwcGx5UG9zZSh0aGlzLmVsZW1lbnRzW2VsZW1lbnRdLCBwb3NlLCB0aGlzLnpvb20pKTtcbiAgfTtcblxuICByZWFkUGVyc3BlY3RpdmUoKSB7XG4gICAgcmV0dXJuIHBhcnNlRmxvYXQoZ2V0Q29tcHV0ZWRTdHlsZSh0aGlzLnN0YWdlKS5wZXJzcGVjdGl2ZSkgfHwgMDtcbiAgfVxuXG4gIHN0YXRlKCkge1xuICAgIHJldHVybiB7IHU6IHRoaXMudS5nZXQoKSwgdjogdGhpcy52LmdldCgpIH07XG4gIH1cblxuICAvKipcbiAgICogRGVzdGluYXppb25lIGRlbGxlIG1vbGxlOiBsYSBuYXZpZ2F6aW9uZSBwYXJ0ZSBkYSBxdWksIG5vbiBkYWxsYSBwb3NpemlvbmUgaW50ZXJtZWRpYSwgY2hlIG5lbGxhIHBpbGFcbiAgICogY29uIGNpY2xvIHB1w7IgY2FkZXJlIG9sdHJlIGlsIHB1bnRvIGRpIGdpdW56aW9uZSBlIGZhcmUgaWwgZ2lybyBsdW5nby4gUGnDuSBjbGljIHJhcGlkaSBzaSBzb21tYW5vLlxuICAgKi9cbiAgdGFyZ2V0U3RhdGUoKSB7XG4gICAgcmV0dXJuIHsgdTogdGhpcy51LmdldFRhcmdldCgpLCB2OiB0aGlzLnYuZ2V0VGFyZ2V0KCkgfTtcbiAgfVxuXG4gIGl0ZW1PZihlbGVtZW50KSB7XG4gICAgcmV0dXJuIHRoaXMuYXJyYW5nZW1lbnQuaXRlbU9mKGVsZW1lbnQsIHRoaXMuY3R4KTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBOYXZpZ2F6aW9uZSAqL1xuXG4gIGFuaW1hdGVUbyh0YXJnZXQpIHtcbiAgICBjb25zdCBwYWlycyA9IFtcbiAgICAgIFt0aGlzLnUsIHRhcmdldC51XSxcbiAgICAgIFt0aGlzLnYsIHRhcmdldC52ID8/IHRoaXMudi5nZXQoKV0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFt2YWx1ZSwgdG9dIG9mIHBhaXJzKSB7XG4gICAgICBpZiAocmVkdWNlZE1vdGlvbi5tYXRjaGVzKSB2YWx1ZS5qdW1wKHRvKTtcbiAgICAgIGVsc2UgdmFsdWUuYW5pbWF0ZVRvKHRvLCBTUFJJTkcpO1xuICAgIH1cbiAgfVxuXG4gIGdvVG8oaW5kZXgsIGVsZW1lbnQpIHtcbiAgICB0aGlzLnNldEZvY3VzKGluZGV4KTtcbiAgICB0aGlzLmFuaW1hdGVUbyh0aGlzLmFycmFuZ2VtZW50LnN0YXRlRm9yKGluZGV4LCB0aGlzLnRhcmdldFN0YXRlKCksIHRoaXMuY3R4LCBlbGVtZW50KSk7XG4gIH1cblxuICBzdGVwKGRlbHRhKSB7XG4gICAgaWYgKCF0aGlzLmN0eCB8fCB0aGlzLmlzT3BlbikgcmV0dXJuO1xuICAgIGNvbnN0IGluZGV4ID0gbm9ybWFsaXplSW5kZXgodGhpcy5mb2N1c0luZGV4ICsgZGVsdGEsIHRoaXMuY3R4LmNvdW50LCB0aGlzLmFycmFuZ2VtZW50Lmxvb3BzKHRoaXMuY3R4KSk7XG4gICAgY29uc3Qga2V5Ym9hcmRGb2N1cyA9IGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQ/LmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktY29udHJvbF0nKTtcbiAgICB0aGlzLmdvVG8oaW5kZXgpO1xuICAgIC8vIERhIHRhc3RpZXJhIGlsIGZvY3VzIHNlZ3VlIGwnZWxlbWVudG8gaW4gcHJpbW8gcGlhbm9cbiAgICBpZiAoa2V5Ym9hcmRGb2N1cyAmJiB0aGlzLmNvbnRhaW5zKGtleWJvYXJkRm9jdXMpKSB0aGlzLmNvbnRyb2xPZihpbmRleCk/LmZvY3VzKHsgcHJldmVudFNjcm9sbDogdHJ1ZSB9KTtcbiAgfVxuXG4gIHNldHRsZSh2ZWxvY2l0eSkge1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuYXJyYW5nZW1lbnQucmVsZWFzZSh0aGlzLnN0YXRlKCksIHZlbG9jaXR5LCB0aGlzLmN0eCk7XG4gICAgdGhpcy5zZXRGb2N1cyh0aGlzLmFycmFuZ2VtZW50LmZvY3VzT2YodGFyZ2V0LCB0aGlzLmN0eCkpO1xuICAgIHRoaXMuYW5pbWF0ZVRvKHRhcmdldCk7XG4gIH1cblxuICBjb250cm9sT2YoaW5kZXgpIHtcbiAgICByZXR1cm4gdGhpcy5pdGVtc1tpbmRleF0/LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktY29udHJvbF0nKTtcbiAgfVxuXG4gIHNldEZvY3VzKGluZGV4LCBhbm5vdW5jZSA9IHRydWUpIHtcbiAgICB0aGlzLmZvY3VzSW5kZXggPSBpbmRleDtcbiAgICAvLyBEYSB0YXN0aWVyYSBzaSByYWdnaXVuZ2Ugc29sbyBsJ2VsZW1lbnRvIGluIHByaW1vIHBpYW5vXG4gICAgdGhpcy5pdGVtcy5mb3JFYWNoKChpdGVtLCBpKSA9PiB7XG4gICAgICBjb25zdCBhY3RpdmUgPSBpID09PSBpbmRleDtcbiAgICAgIGl0ZW0udG9nZ2xlQXR0cmlidXRlKCdkYXRhLWFjdGl2ZScsIGFjdGl2ZSk7XG4gICAgICBpdGVtLnF1ZXJ5U2VsZWN0b3JBbGwoRk9DVVNBQkxFKS5mb3JFYWNoKChlbGVtZW50KSA9PiB7XG4gICAgICAgIGlmIChlbGVtZW50Lm1hdGNoZXMoJ1tkYXRhLWdhbGxlcnktY29udHJvbF0nKSkgZWxlbWVudC50YWJJbmRleCA9IGFjdGl2ZSA/IDAgOiAtMTtcbiAgICAgICAgZWxzZSBpZiAoYWN0aXZlKSBlbGVtZW50LnJlbW92ZUF0dHJpYnV0ZSgndGFiaW5kZXgnKTtcbiAgICAgICAgZWxzZSBlbGVtZW50LnRhYkluZGV4ID0gLTE7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgICB0aGlzLnVwZGF0ZVN0YXR1cyhhbm5vdW5jZSk7XG4gICAgdGhpcy51cGRhdGVWaWRlb3MoKTtcbiAgfVxuXG4gIHVwZGF0ZVN0YXR1cyhhbm5vdW5jZSkge1xuICAgIGNvbnN0IGl0ZW0gPSB0aGlzLml0ZW1zW3RoaXMuZm9jdXNJbmRleF07XG4gICAgY29uc3QgcG9zaXRpb24gPSB0aGlzLmRhdGFzZXQucG9zaXRpb25UZW1wbGF0ZVxuICAgICAgLnJlcGxhY2UoJ1tjdXJyZW50XScsIHRoaXMuZm9jdXNJbmRleCArIDEpXG4gICAgICAucmVwbGFjZSgnW3RvdGFsXScsIHRoaXMuaXRlbXMubGVuZ3RoKTtcbiAgICBjb25zdCBjYXB0aW9uID0gaXRlbS5kYXRhc2V0LmNhcHRpb24gPz8gJyc7XG5cbiAgICBpZiAodGhpcy5jb3VudGVyKSB0aGlzLmNvdW50ZXIudGV4dENvbnRlbnQgPSBwb3NpdGlvbjtcbiAgICB0aGlzLnJldmVhbERldGFpbHMoaXRlbSk7XG4gICAgaWYgKHRoaXMuY2FwdGlvbikge1xuICAgICAgdGhpcy5jYXB0aW9uLnRleHRDb250ZW50ID0gY2FwdGlvbjtcbiAgICAgIHRoaXMuY2FwdGlvbi5oaWRkZW4gPSAhY2FwdGlvbjtcbiAgICB9XG4gICAgaWYgKHRoaXMubGluaykge1xuICAgICAgY29uc3QgaHJlZiA9IGl0ZW0uZGF0YXNldC5saW5rO1xuICAgICAgdGhpcy5saW5rLmhpZGRlbiA9ICFocmVmO1xuICAgICAgaWYgKGhyZWYpIHtcbiAgICAgICAgdGhpcy5saW5rLmhyZWYgPSBocmVmO1xuICAgICAgICB0aGlzLmxpbmsudGV4dENvbnRlbnQgPSBpdGVtLmRhdGFzZXQubGlua0xhYmVsIHx8IHRoaXMubGluay5kYXRhc2V0LmRlZmF1bHRMYWJlbDtcbiAgICAgIH1cbiAgICB9XG4gICAgLy8gQW5udW5jaW8gc29sbyBxdWFuZG8gbG8gc3Bvc3RhbWVudG8gc2kgw6ggZmVybWF0b1xuICAgIGlmIChhbm5vdW5jZSAmJiB0aGlzLnN0YXR1cykge1xuICAgICAgY29uc3QgbGFiZWwgPSBpdGVtLmRhdGFzZXQubGFiZWwgfHwgY2FwdGlvbjtcbiAgICAgIGNsZWFyVGltZW91dCh0aGlzLnN0YXR1c1RpbWVyKTtcbiAgICAgIHRoaXMuc3RhdHVzVGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdGhpcy5zdGF0dXMudGV4dENvbnRlbnQgPSBsYWJlbCA/IGAke3Bvc2l0aW9ufTogJHtsYWJlbH1gIDogcG9zaXRpb247XG4gICAgICB9LCAzMDApO1xuICAgIH1cbiAgfVxuXG4gIC8qKiBUZXN0aSBzb3R0byBsYSBnYWxsZXJpYTogZW50cmFubyBzb2xvIHF1YW5kbyBjYW1iaWEgbCdlbGVtZW50bywgbm9uIGFsIHByaW1vIHJlbmRlcmluZy4gKi9cbiAgcmV2ZWFsRGV0YWlscyhpdGVtKSB7XG4gICAgaWYgKCF0aGlzLmRldGFpbHMpIHJldHVybjtcbiAgICBjb25zdCBwcmV2aW91cyA9IHRoaXMuZGV0YWlsc0l0ZW07XG4gICAgdGhpcy5kZXRhaWxzSXRlbSA9IGl0ZW07XG4gICAgaWYgKCFwcmV2aW91cyB8fCBwcmV2aW91cyA9PT0gaXRlbSB8fCByZWR1Y2VkTW90aW9uLm1hdGNoZXMpIHJldHVybjtcbiAgICB0aGlzLmRldGFpbHMuZ2V0QW5pbWF0aW9ucygpLmZvckVhY2goKGFuaW1hdGlvbikgPT4gYW5pbWF0aW9uLmNhbmNlbCgpKTtcbiAgICB0aGlzLmRldGFpbHMuYW5pbWF0ZShcbiAgICAgIFtcbiAgICAgICAgeyBvcGFjaXR5OiAwLCB0cmFuc2Zvcm06ICd0cmFuc2xhdGVZKDAuNXJlbSknIH0sXG4gICAgICAgIHsgb3BhY2l0eTogMSwgdHJhbnNmb3JtOiAnbm9uZScgfSxcbiAgICAgIF0sXG4gICAgICB7IGR1cmF0aW9uOiA0MDAsIGVhc2luZzogJ2N1YmljLWJlemllcigwLjIyLCAxLCAwLjM2LCAxKScgfSxcbiAgICApO1xuICB9XG5cbiAgc2V0VmlkZW9zUGF1c2VkKHBhdXNlZCkge1xuICAgIHRoaXMudmlkZW9zUGF1c2VkID0gcGF1c2VkO1xuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXZpZGVvcy1wYXVzZWQnLCBwYXVzZWQpO1xuICAgIGlmICh0aGlzLnZpZGVvVG9nZ2xlKSB7XG4gICAgICB0aGlzLnZpZGVvVG9nZ2xlLnNldEF0dHJpYnV0ZShcbiAgICAgICAgJ2FyaWEtbGFiZWwnLFxuICAgICAgICBwYXVzZWQgPyB0aGlzLnZpZGVvVG9nZ2xlLmRhdGFzZXQubGFiZWxQbGF5IDogdGhpcy52aWRlb1RvZ2dsZS5kYXRhc2V0LmxhYmVsUGF1c2UsXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZVZpZGVvcygpIHtcbiAgICBpZiAodGhpcy52aWRlb1RvZ2dsZSkgdGhpcy52aWRlb1RvZ2dsZS5oaWRkZW4gPSAhdGhpcy52aWRlb3M/Llt0aGlzLmZvY3VzSW5kZXhdO1xuICAgIHRoaXMudmlkZW9zPy5mb3JFYWNoKCh2aWRlbywgaW5kZXgpID0+IHtcbiAgICAgIGlmICghdmlkZW8pIHJldHVybjtcbiAgICAgIGNvbnN0IG9wZW5lZCA9IHRoaXMuaXNPcGVuICYmIHRoaXMuaXRlbU9mKHRoaXMub3BlbkVsZW1lbnQpID09PSBpbmRleDtcbiAgICAgIHZpZGVvLmNvbnRyb2xzID0gb3BlbmVkO1xuICAgICAgaWYgKHRoaXMuaW5WaWV3ICYmIGluZGV4ID09PSB0aGlzLmZvY3VzSW5kZXggJiYgIXRoaXMudmlkZW9zUGF1c2VkKSB2aWRlby5wbGF5KCkuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgZWxzZSBpZiAoIW9wZW5lZCkgdmlkZW8ucGF1c2UoKTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBBcGVydHVyYSBlbGVtZW50byAqL1xuXG4gIG9wZW4oZWxlbWVudCkge1xuICAgIGlmICghdGhpcy5jb25maWcub3BlbiB8fCB0aGlzLmlzT3BlbikgcmV0dXJuO1xuICAgIC8vIExldHRhIHByaW1hIGRpIG9nbmkgc2NyaXR0dXJhIChzdGlsaSBhbmNvcmEgdmFsaWRpIGRhbGwndWx0aW1vIGZvdG9ncmFtbWEpXG4gICAgdGhpcy5wZXJzcGVjdGl2ZSA/Pz0gdGhpcy5yZWFkUGVyc3BlY3RpdmUoKTtcbiAgICBpZiAodGhpcy5vcGVuRWxlbWVudCAhPT0gbnVsbCAmJiB0aGlzLm9wZW5FbGVtZW50ICE9PSBlbGVtZW50KSB0aGlzLm9wZW5Qcm9ncmVzcy5qdW1wKDApO1xuXG4gICAgdGhpcy5vcGVuRWxlbWVudCA9IGVsZW1lbnQ7XG4gICAgdGhpcy5pc09wZW4gPSB0cnVlO1xuXG4gICAgY29uc3Qgb3BlbmVkID0gdGhpcy5lbGVtZW50c1tlbGVtZW50XTtcbiAgICAvLyBzcmNzZXQgc2NlZ2xpZSBsYSB2YXJpYW50ZSBhZGF0dGEgYWxsYSBkaW1lbnNpb25lIGluZ3JhbmRpdGEuIENvbiBvYmplY3QtY292ZXIgdW4naW1tYWdpbmUgcGnDuSB2ZXJ0aWNhbGUgZGVsXG4gICAgLy8gcmlxdWFkcm8gZXNjZSBwacO5IGxhcmdhIGRlbCByaXF1YWRybzogbGEgbGFyZ2hlenphIGRlbGxhIGNhcmQgbm9uIGJhc3RhLlxuICAgIGNvbnN0IGltYWdlU2l6ZXMgPSBbLi4ub3BlbmVkLnF1ZXJ5U2VsZWN0b3JBbGwoJ2ltZycpXS5tYXAoKGltZykgPT4ge1xuICAgICAgY29uc3QgcmF0aW8gPSBpbWcuZ2V0QXR0cmlidXRlKCd3aWR0aCcpIC8gaW1nLmdldEF0dHJpYnV0ZSgnaGVpZ2h0JykgfHwgaW1nLm5hdHVyYWxXaWR0aCAvIGltZy5uYXR1cmFsSGVpZ2h0IHx8IDA7XG4gICAgICByZXR1cm4gTWF0aC5jZWlsKHRoaXMub3BlblNjYWxlICogTWF0aC5tYXgoaW1nLm9mZnNldFdpZHRoLCBpbWcub2Zmc2V0SGVpZ2h0ICogcmF0aW8pKTtcbiAgICB9KTtcbiAgICBvcGVuZWQucXVlcnlTZWxlY3RvckFsbCgnaW1nJykuZm9yRWFjaCgoaW1nLCBpbmRleCkgPT4ge1xuICAgICAgaWYgKGltYWdlU2l6ZXNbaW5kZXhdID4gMCkgaW1nLnNpemVzID0gYCR7aW1hZ2VTaXplc1tpbmRleF19cHhgOyAvLyAwID0gaW1tYWdpbmUgbm9uIHZpc3VhbGl6emF0YVxuICAgIH0pO1xuICAgIG9wZW5lZC50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtb3BlbmVkJywgdHJ1ZSk7XG4gICAgdGhpcy5lbGVtZW50cy5mb3JFYWNoKChvdGhlciwgZSkgPT4gKG90aGVyLmluZXJ0ID0gZSAhPT0gZWxlbWVudCkpO1xuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLW9wZW4nLCB0cnVlKTtcbiAgICBpZiAodGhpcy5jbG9zZUJ1dHRvbikge1xuICAgICAgdGhpcy5jbG9zZUJ1dHRvbi5oaWRkZW4gPSBmYWxzZTtcbiAgICAgIHRoaXMuY2xvc2VCdXR0b24uZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVZpZGVvcygpO1xuICAgIHRoaXMuYW5pbWF0ZU9wZW4oMSk7XG4gIH1cblxuICBjbG9zZSgpIHtcbiAgICBpZiAoIXRoaXMuaXNPcGVuKSByZXR1cm47XG4gICAgdGhpcy5pc09wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmVsZW1lbnRzW3RoaXMub3BlbkVsZW1lbnRdPy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtb3BlbmVkJyk7XG4gICAgdGhpcy5lbGVtZW50cy5mb3JFYWNoKChlbGVtZW50KSA9PiAoZWxlbWVudC5pbmVydCA9IGZhbHNlKSk7XG4gICAgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtb3BlbicpO1xuICAgIGlmICh0aGlzLmNsb3NlQnV0dG9uKSB0aGlzLmNsb3NlQnV0dG9uLmhpZGRlbiA9IHRydWU7XG4gICAgdGhpcy5jb250cm9sT2YodGhpcy5mb2N1c0luZGV4KT8uZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xuICAgIHRoaXMudXBkYXRlVmlkZW9zKCk7XG4gICAgdGhpcy5hbmltYXRlT3BlbigwKS50aGVuKCgpID0+IHtcbiAgICAgIGlmICh0aGlzLmlzT3BlbikgcmV0dXJuO1xuICAgICAgdGhpcy5vcGVuRWxlbWVudCA9IG51bGw7XG4gICAgICB0aGlzLnJlcXVlc3RSZW5kZXIoKTtcbiAgICB9KTtcbiAgfVxuXG4gIGFuaW1hdGVPcGVuKHRvKSB7XG4gICAgaWYgKHJlZHVjZWRNb3Rpb24ubWF0Y2hlcykge1xuICAgICAgdGhpcy5vcGVuUHJvZ3Jlc3MuanVtcCh0byk7XG4gICAgICByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKCk7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLm9wZW5Qcm9ncmVzcy5hbmltYXRlVG8odG8sIE9QRU5fU1BSSU5HKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEV2ZW50aSAqL1xuXG4gIG9uUG9pbnRlckRvd24gPSAoZXZlbnQpID0+IHtcbiAgICBpZiAodGhpcy5pc09wZW4gfHwgIXRoaXMuY3R4IHx8IGV2ZW50LmJ1dHRvbiAhPT0gMCB8fCB0aGlzLml0ZW1zLmxlbmd0aCA8IDIpIHJldHVybjtcbiAgICB0aGlzLnBvaW50ZXIgPSB7IGlkOiBldmVudC5wb2ludGVySWQsIHg6IGV2ZW50LmNsaWVudFgsIHk6IGV2ZW50LmNsaWVudFksIG1vdmVkOiBmYWxzZSB9O1xuICB9O1xuXG4gIG9uUG9pbnRlck1vdmUgPSAoZXZlbnQpID0+IHtcbiAgICBjb25zdCBwb2ludGVyID0gdGhpcy5wb2ludGVyO1xuICAgIGlmICghcG9pbnRlciB8fCBldmVudC5wb2ludGVySWQgIT09IHBvaW50ZXIuaWQpIHJldHVybjtcblxuICAgIGlmICghcG9pbnRlci5tb3ZlZCkge1xuICAgICAgaWYgKE1hdGguaHlwb3QoZXZlbnQuY2xpZW50WCAtIHBvaW50ZXIueCwgZXZlbnQuY2xpZW50WSAtIHBvaW50ZXIueSkgPCBEUkFHX1RIUkVTSE9MRCkgcmV0dXJuO1xuICAgICAgcG9pbnRlci5tb3ZlZCA9IHRydWU7XG4gICAgICBwb2ludGVyLnggPSBldmVudC5jbGllbnRYO1xuICAgICAgcG9pbnRlci55ID0gZXZlbnQuY2xpZW50WTtcbiAgICAgIHBvaW50ZXIuc3RhcnQgPSB0aGlzLnN0YXRlKCk7XG4gICAgICB0aGlzLnUuc3RvcCgpO1xuICAgICAgdGhpcy52LnN0b3AoKTtcbiAgICAgIHRoaXMuc3RhZ2Uuc2V0UG9pbnRlckNhcHR1cmUocG9pbnRlci5pZCk7XG4gICAgICB0aGlzLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1kcmFnZ2luZycsIHRydWUpO1xuICAgIH1cblxuICAgIGNvbnN0IG5leHQgPSB0aGlzLmFycmFuZ2VtZW50LmRyYWcocG9pbnRlci5zdGFydCwgZXZlbnQuY2xpZW50WCAtIHBvaW50ZXIueCwgZXZlbnQuY2xpZW50WSAtIHBvaW50ZXIueSwgdGhpcy5jdHgpO1xuICAgIHRoaXMudS5zZXQobmV4dC51KTtcbiAgICBpZiAobmV4dC52ICE9PSB1bmRlZmluZWQpIHRoaXMudi5zZXQobmV4dC52KTtcbiAgfTtcblxuICBvblBvaW50ZXJVcCA9IChldmVudCkgPT4ge1xuICAgIGNvbnN0IHBvaW50ZXIgPSB0aGlzLnBvaW50ZXI7XG4gICAgaWYgKCFwb2ludGVyIHx8IGV2ZW50LnBvaW50ZXJJZCAhPT0gcG9pbnRlci5pZCkgcmV0dXJuO1xuICAgIHRoaXMucG9pbnRlciA9IG51bGw7XG4gICAgaWYgKCFwb2ludGVyLm1vdmVkKSByZXR1cm47XG5cbiAgICB0aGlzLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1kcmFnZ2luZycpO1xuICAgIC8vIElsIGNsaWMgY2hlIHNlZ3VlIGlsIHJpbGFzY2lvIG5vbiBkZXZlIGFwcmlyZSBuw6kgc2VndWlyZSBsaW5rXG4gICAgdGhpcy5zdXBwcmVzc0NsaWNrID0gdHJ1ZTtcbiAgICBzZXRUaW1lb3V0KCgpID0+ICh0aGlzLnN1cHByZXNzQ2xpY2sgPSBmYWxzZSksIDApO1xuICAgIGNvbnN0IHZlbG9jaXR5ID0gcmVkdWNlZE1vdGlvbi5tYXRjaGVzID8geyB1OiAwLCB2OiAwIH0gOiB7IHU6IHRoaXMudS5nZXRWZWxvY2l0eSgpLCB2OiB0aGlzLnYuZ2V0VmVsb2NpdHkoKSB9O1xuICAgIHRoaXMuc2V0dGxlKHZlbG9jaXR5KTtcbiAgfTtcblxuICAvKiogU29sbyBsbyBzY29ycmltZW50byBvcml6em9udGFsZSAodHJhY2twYWQsIHNoaWZ0ICsgcm90ZWxsYSk6IHF1ZWxsbyB2ZXJ0aWNhbGUgcmVzdGEgYWxsYSBwYWdpbmEuICovXG4gIG9uV2hlZWwgPSAoZXZlbnQpID0+IHtcbiAgICBpZiAodGhpcy5pc09wZW4gfHwgIXRoaXMuY3R4IHx8IE1hdGguYWJzKGV2ZW50LmRlbHRhWCkgPD0gTWF0aC5hYnMoZXZlbnQuZGVsdGFZKSkgcmV0dXJuO1xuICAgIGNvbnN0IGRlbHRhID0gZXZlbnQuZGVsdGFNb2RlID09PSAxID8gZXZlbnQuZGVsdGFYICogMTYgOiBldmVudC5kZWx0YVg7XG4gICAgY29uc3QgY3VycmVudCA9IHRoaXMuc3RhdGUoKTtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5hcnJhbmdlbWVudC5kcmFnKGN1cnJlbnQsIC1kZWx0YSwgMCwgdGhpcy5jdHgpO1xuICAgIGlmIChuZXh0LnUgPT09IGN1cnJlbnQudSAmJiAobmV4dC52ID8/IGN1cnJlbnQudikgPT09IGN1cnJlbnQudikgcmV0dXJuO1xuXG4gICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICB0aGlzLnUuc3RvcCgpO1xuICAgIHRoaXMudi5zdG9wKCk7XG4gICAgdGhpcy51LnNldChuZXh0LnUpO1xuICAgIGlmIChuZXh0LnYgIT09IHVuZGVmaW5lZCkgdGhpcy52LnNldChuZXh0LnYpO1xuICAgIGNsZWFyVGltZW91dCh0aGlzLndoZWVsVGltZXIpO1xuICAgIHRoaXMud2hlZWxUaW1lciA9IHNldFRpbWVvdXQoKCkgPT4gdGhpcy5zZXR0bGUoeyB1OiAwLCB2OiAwIH0pLCBXSEVFTF9TRVRUTEUpO1xuICB9O1xuXG4gIG9uQ2xpY2tDYXB0dXJlID0gKGV2ZW50KSA9PiB7XG4gICAgaWYgKCF0aGlzLnN1cHByZXNzQ2xpY2spIHJldHVybjtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIGV2ZW50LnN0b3BQcm9wYWdhdGlvbigpO1xuICB9O1xuXG4gIG9uQ2xpY2sgPSAoZXZlbnQpID0+IHtcbiAgICBjb25zdCB0YXJnZXQgPSBldmVudC50YXJnZXQ7XG4gICAgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LXZpZGVvLXRvZ2dsZV0nKSkge1xuICAgICAgdGhpcy5zZXRWaWRlb3NQYXVzZWQoIXRoaXMudmlkZW9zUGF1c2VkKTtcbiAgICAgIHJldHVybiB0aGlzLnVwZGF0ZVZpZGVvcygpO1xuICAgIH1cbiAgICBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktcHJldl0nKSkgcmV0dXJuIHRoaXMuc3RlcCgtMSk7XG4gICAgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LW5leHRdJykpIHJldHVybiB0aGlzLnN0ZXAoMSk7XG4gICAgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LWNsb3NlXScpKSByZXR1cm4gdGhpcy5jbG9zZSgpO1xuICAgIGlmICghdGhpcy5jdHgpIHJldHVybjtcblxuICAgIGNvbnN0IGl0ZW0gPSB0YXJnZXQuY2xvc2VzdCgnW2RhdGEtZ2FsbGVyeS1pdGVtXScpO1xuICAgIGNvbnN0IGVsZW1lbnQgPSBpdGVtID8gdGhpcy5lbGVtZW50cy5pbmRleE9mKGl0ZW0pIDogLTE7XG5cbiAgICBpZiAodGhpcy5pc09wZW4pIHtcbiAgICAgIC8vIENsaWMgc3VsbGEgc2NlbmEgZnVvcmkgZGFsbCdlbGVtZW50byBhcGVydG86IGNoaXVkZVxuICAgICAgaWYgKHRoaXMuc3RhZ2UuY29udGFpbnModGFyZ2V0KSAmJiBlbGVtZW50ICE9PSB0aGlzLm9wZW5FbGVtZW50KSB0aGlzLmNsb3NlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChlbGVtZW50IDwgMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgaW5kZXggPSB0aGlzLml0ZW1PZihlbGVtZW50KTtcbiAgICBpZiAoaW5kZXggIT09IHRoaXMuZm9jdXNJbmRleCkge1xuICAgICAgLy8gSWwgcHJpbW8gY2xpYyBzdSB1biBlbGVtZW50byBsYXRlcmFsZSBsbyBwb3J0YSBpbiBwcmltbyBwaWFubyAoYW5jaGUgc2Ugw6ggdW4gbGluaylcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmdvVG8oaW5kZXgsIGVsZW1lbnQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBxdWlja1ZpZXdUcmlnZ2VyID0gdGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLXF1aWNrLXZpZXctdXJsXScpO1xuICAgIGlmIChxdWlja1ZpZXdUcmlnZ2VyKSB7XG4gICAgICAvLyBBbnRlcHJpbWEgcmFwaWRhIGRhbGxhIGNhcmQgY2xpY2NhdGEgKGFuY2hlIHVuYSBjb3BpYSlcbiAgICAgIHRoaXMucXVpY2tWaWV3Py5zaG93KHtcbiAgICAgICAgdXJsOiBxdWlja1ZpZXdUcmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsLFxuICAgICAgICBvcmlnaW46IGl0ZW0ucXVlcnlTZWxlY3RvcignW2RhdGEtY2FyZC1tZWRpYV0nKSxcbiAgICAgICAgbGFiZWw6IHF1aWNrVmlld1RyaWdnZXIuZ2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJyksXG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuY29uZmlnLm9wZW4gJiYgdGFyZ2V0LmNsb3Nlc3QoJ2J1dHRvbltkYXRhLWdhbGxlcnktY29udHJvbF0nKSkge1xuICAgICAgLy8gTmVsbGEgZ3JpZ2xpYSByaXBldHV0YSBhcHJlIGxhIGNvcGlhIHBpw7kgdmljaW5hIGFsIGNlbnRybywgbm9uIHBlciBmb3J6YSBsJ29yaWdpbmFsZVxuICAgICAgY29uc3QgbmVhcmVzdCA9IHRoaXMuYXJyYW5nZW1lbnQubmVhcmVzdEVsZW1lbnQoaW5kZXgsIHRoaXMuc3RhdGUoKSwgdGhpcy5jdHgpO1xuICAgICAgdGhpcy5vcGVuKGl0ZW0gPT09IHRoaXMuaXRlbXNbaW5kZXhdID8gbmVhcmVzdCA6IGVsZW1lbnQpO1xuICAgIH1cbiAgfTtcblxuICBvbktleURvd24gPSAoZXZlbnQpID0+IHtcbiAgICBpZiAoZXZlbnQua2V5ID09PSAnRXNjYXBlJyAmJiB0aGlzLmlzT3Blbikge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuY2xvc2UoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuaXNPcGVuIHx8ICF0aGlzLmN0eCB8fCBldmVudC5hbHRLZXkgfHwgZXZlbnQuY3RybEtleSB8fCBldmVudC5tZXRhS2V5KSByZXR1cm47XG4gICAgLy8gRnJlY2NlIHN1aSBjYW1waSAoZXMuIGNvbG9yaSBkZWxsZSBjYXJkIHByb2RvdHRvKTogcmVzdGFubyBhbCBjYW1wb1xuICAgIGlmIChldmVudC50YXJnZXQuY2xvc2VzdCgnaW5wdXQsIHNlbGVjdCwgdGV4dGFyZWEnKSkgcmV0dXJuO1xuXG4gICAgY29uc3QgbG9vcHMgPSB0aGlzLmFycmFuZ2VtZW50Lmxvb3BzKHRoaXMuY3R4KTtcbiAgICBpZiAoIWxvb3BzICYmIChldmVudC5rZXkgPT09ICdIb21lJyB8fCBldmVudC5rZXkgPT09ICdFbmQnKSkge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuc3RlcCgoZXZlbnQua2V5ID09PSAnSG9tZScgPyAwIDogdGhpcy5jdHguY291bnQgLSAxKSAtIHRoaXMuZm9jdXNJbmRleCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGRlbHRhID0gdGhpcy5hcnJhbmdlbWVudC5rZXlzKHRoaXMuY3R4KVtldmVudC5rZXldO1xuICAgIGlmICghZGVsdGEpIHJldHVybjtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHRoaXMuc3RlcChkZWx0YSk7XG4gIH07XG5cbiAgLyoqIHF1aWNrLXZpZXcuanMgc2kgY2FyaWNhIGEgcGFydGU6IHB1w7Igbm9uIGVzc2VyZSBhbmNvcmEgZGVmaW5pdG8uICovXG4gIGdldCBxdWlja1ZpZXcoKSB7XG4gICAgY29uc3QgZWxlbWVudCA9IHRoaXMuZGF0YXNldC5xdWlja1ZpZXcgJiYgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQodGhpcy5kYXRhc2V0LnF1aWNrVmlldyk7XG4gICAgcmV0dXJuIGVsZW1lbnQgJiYgdHlwZW9mIGVsZW1lbnQuc2hvdyA9PT0gJ2Z1bmN0aW9uJyA/IGVsZW1lbnQgOiBudWxsO1xuICB9XG5cbiAgLyoqIFByZWZldGNoIGRlbGwnYW50ZXByaW1hIHJhcGlkYSBwZXIgbGEgY2FyZCBpbiBwcmltbyBwaWFuby4gKi9cbiAgb25JbnRlbnQgPSAoZXZlbnQpID0+IHtcbiAgICBjb25zdCB0cmlnZ2VyID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3Q/LignW2RhdGEtcXVpY2stdmlldy11cmxdJyk7XG4gICAgaWYgKCF0cmlnZ2VyIHx8IHRoaXMucG9pbnRlcj8ubW92ZWQgfHwgIXRoaXMuY3R4KSByZXR1cm47XG4gICAgY29uc3QgZWxlbWVudCA9IHRoaXMuZWxlbWVudHMuaW5kZXhPZih0cmlnZ2VyLmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktaXRlbV0nKSk7XG4gICAgaWYgKGVsZW1lbnQgPj0gMCAmJiB0aGlzLml0ZW1PZihlbGVtZW50KSA9PT0gdGhpcy5mb2N1c0luZGV4KSB0aGlzLnF1aWNrVmlldz8ucHJlZmV0Y2godHJpZ2dlci5kYXRhc2V0LnF1aWNrVmlld1VybCk7XG4gIH07XG5cbiAgb25CbG9ja1NlbGVjdCA9IChldmVudCkgPT4ge1xuICAgIGNvbnN0IGluZGV4ID0gdGhpcy5pdGVtcy5maW5kSW5kZXgoKGl0ZW0pID0+IGl0ZW0gPT09IGV2ZW50LnRhcmdldCB8fCBpdGVtLmNvbnRhaW5zKGV2ZW50LnRhcmdldCkpO1xuICAgIGlmIChpbmRleCA8IDApIHJldHVybjtcbiAgICBpZiAoIXRoaXMuY3R4KSB7XG4gICAgICB0aGlzLnBlbmRpbmdCbG9ja0luZGV4ID0gaW5kZXg7IC8vIGFwcGxpY2F0byBhbGxhIHByaW1hIG1pc3VyYSAoUmVzaXplT2JzZXJ2ZXIpXG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuY2xvc2UoKTtcbiAgICB0aGlzLmdvVG8oaW5kZXgpO1xuICB9O1xufVxuXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnYW5pbWF0ZWQtZ2FsbGVyeScpKSB7XG4gIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnYW5pbWF0ZWQtZ2FsbGVyeScsIEFuaW1hdGVkR2FsbGVyeSk7XG59XG4iXSwiZmlsZSI6ImdhbGxlcnkuNXFDd2wtbzIuanMifQ==