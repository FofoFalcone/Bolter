const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./gallery-list.B9YKSvAD.js","./gallery-arrangements.BKY-yqzq.js","./gallery-grid.C6CWA_77.js","./gallery-coverflow.BQiiRD6J.js","./gallery-stack.Bi2d91YL.js","./gallery-barrel.Do0lXAxR.js","./gallery-ring.B1Wh7tVe.js","./gallery-helix.zmt0Lpdw.js","./gallery-sphere.BIo_ZRhv.js"])))=>i.map(i=>d[i]);
import { i as frame } from "./es.iJPt2S-F.js";
import { l as normalizeIndex } from "./gallery-arrangements.BKY-yqzq.js";
import { t as SpringValue } from "./spring-value.DmmaT-iI.js";
import { t as preventTouchFling } from "./touch-fling.DNVU-r70.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/entrypoints/gallery.js
/**
* Galleria animata — custom element <animated-gallery> (sections/gallery.liquid).
*
* Otto disposizioni 3D con trascinamento e inerzia, frecce, tastiera, scorrimento orizzontale del
* trackpad e apertura dell'elemento dentro la galleria. Le molle usano la fisica di Motion
* (frontend/scripts/spring-value.js): si interrompono afferrando di nuovo la galleria e partono con
* la velocità del trascinamento.
*
* Disposizioni: un entrypoint ciascuna (frontend/entrypoints/gallery-<nome>.js, base comune in
* frontend/scripts/gallery-arrangements.js), importato qui in modo dinamico. La section stampa anche il
* vite-tag della disposizione scelta, così il file si scarica insieme a questo e l'import non aggiunge
* richieste; nel theme editor, se cambia la disposizione, l'import lo scarica al momento.
* Con una disposizione diversa sotto i 750px (config.arrangementMobile) si usa quella della larghezza
* attuale e si passa all'altra quando la finestra attraversa il breakpoint (switchArrangement).
* Finché la disposizione non è pronta resta visibile solo il primo elemento (gallery.css, data-ready).
*
* - Senza JS: carosello nativo con scroll-snap (markup della section).
* - prefers-reduced-motion: stesse disposizioni, ma ogni spostamento è immediato (niente molle
*   né inerzia) e i video non partono da soli.
* - Griglia ripetuta: le celle oltre la prima copia sono cloni degli elementi (aria-hidden,
*   fuori dall'ordine di tabulazione), ricreati quando cambia la dimensione della scena.
* - Theme editor: la selezione di un blocco porta in primo piano l'elemento corrispondente.
* - Swipe col tocco: niente inerzia nativa fantasma che "mangia" il tocco successivo (frontend/scripts/touch-fling.js).
* - Card prodotto: il clic sulla card in primo piano apre l'anteprima rapida (<quick-view> della section,
*   frontend/entrypoints/quick-view.js) partendo dalla card; il contenuto viene richiesto in anticipo
*   quando il puntatore o il focus arrivano sulla card in primo piano.
*
* Caricato dalla section con {% render 'vite-tag', entry: 'gallery.js' %}.
*/
var ARRANGEMENTS = {
	list: () => __vitePreload(() => import("./gallery-list.B9YKSvAD.js"), __vite__mapDeps([0,1]), import.meta.url),
	grid: () => __vitePreload(() => import("./gallery-grid.C6CWA_77.js"), __vite__mapDeps([2,1]), import.meta.url),
	coverflow: () => __vitePreload(() => import("./gallery-coverflow.BQiiRD6J.js"), __vite__mapDeps([3,1]), import.meta.url),
	stack: () => __vitePreload(() => import("./gallery-stack.Bi2d91YL.js"), __vite__mapDeps([4,1]), import.meta.url),
	barrel: () => __vitePreload(() => import("./gallery-barrel.Do0lXAxR.js"), __vite__mapDeps([5,1]), import.meta.url),
	ring: () => __vitePreload(() => import("./gallery-ring.B1Wh7tVe.js"), __vite__mapDeps([6,1]), import.meta.url),
	helix: () => __vitePreload(() => import("./gallery-helix.zmt0Lpdw.js"), __vite__mapDeps([7,1]), import.meta.url),
	sphere: () => __vitePreload(() => import("./gallery-sphere.BIo_ZRhv.js"), __vite__mapDeps([8,1]), import.meta.url)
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
/**
* Copia di un elemento (griglia ripetuta, lista e coverflow con ciclo): decorativa, cliccabile ma non
* raggiungibile da tastiera. Nelle disposizioni lineari l'originale è sempre la card più vicina al centro.
*/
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
	/**
	* Cambio di disposizione (finestra che attraversa i 750px): chiude l'elemento aperto, interrompe molle e
	* trascinamento, toglie le copie della disposizione precedente e riparte dall'elemento in primo piano.
	*/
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
	/**
	* Dimensioni dalle entry del ResizeObserver (arrivano solo quelle cambiate: le altre restano in this.size).
	* Arrotondate come offsetWidth (primo elemento, bordo compreso) e clientWidth (scena: senza bordi né padding,
	* overflow-clip senza barra di scorrimento, quindi coincide con il content box). Ripiego sulle proprietà
	* del DOM solo nei browser senza borderBoxSize/contentBoxSize.
	*/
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
	/** Aggiorna il contesto dalle misure di elementi e scena; alla prima misura valida imposta lo stato iniziale. */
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
	/** Distanza della camera (perspective calcolata della scena, in px). */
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
	* Stato a fine movimento (destinazione delle molle in corso). La navigazione parte da qui e non dalla
	* posizione intermedia: a fine molla lo stato è ancora a un soffio dalla destinazione, e nella pila con
	* ciclo l'elemento precedente sta proprio sul punto di giunzione (wrapStart -1). Partendo dalla posizione
	* intermedia "precedente" poteva risultare dall'altro lato e fare il giro lungo; così inoltre più clic
	* rapidi si sommano invece di ripartire da metà animazione.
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
	/** Allinea l'elemento più vicino dopo trascinamento o scorrimento, proseguendo con l'inerzia. */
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
	/** <quick-view> della section, quando definito (quick-view.js si carica a parte). */
	get quickView() {
		const element = this.dataset.quickView && document.getElementById(this.dataset.quickView);
		return element && typeof element.show === "function" ? element : null;
	}
	/** Puntatore o focus sulla card prodotto in primo piano: il contenuto dell'anteprima parte in anticipo. */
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


//# sourceMappingURL=data:application/json;base64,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Q0FBQyxDQUFDLE1BQU07RUFDcEQsSUFBSSxDQUFDLE9BQU87RUFDWixNQUFNLGVBQWU7RUFDckIsS0FBSyxLQUFLLEtBQUs7Q0FDakI7O0NBR0EsSUFBSSxZQUFZO0VBQ2QsTUFBTSxVQUFVLEtBQUssUUFBUSxhQUFhLFNBQVMsZUFBZSxLQUFLLFFBQVEsU0FBUztFQUN4RixPQUFPLFdBQVcsT0FBTyxRQUFRLFNBQVMsYUFBYSxVQUFVO0NBQ25FOztDQUdBLFlBQVksVUFBVTtFQUNwQixNQUFNLFVBQVUsTUFBTSxPQUFPLFVBQVUsdUJBQXVCO0VBQzlELElBQUksQ0FBQyxXQUFXLEtBQUssU0FBUyxTQUFTLENBQUMsS0FBSyxLQUFLO0VBQ2xELE1BQU0sVUFBVSxLQUFLLFNBQVMsUUFBUSxRQUFRLFFBQVEscUJBQXFCLENBQUM7RUFDNUUsSUFBSSxXQUFXLEtBQUssS0FBSyxPQUFPLE9BQU8sTUFBTSxLQUFLLFlBQVksS0FBSyxXQUFXLFNBQVMsUUFBUSxRQUFRLFlBQVk7Q0FDckg7Q0FFQSxpQkFBaUIsVUFBVTtFQUN6QixNQUFNLFFBQVEsS0FBSyxNQUFNLFdBQVcsU0FBUyxTQUFTLE1BQU0sVUFBVSxLQUFLLFNBQVMsTUFBTSxNQUFNLENBQUM7RUFDakcsSUFBSSxRQUFRLEdBQUc7RUFDZixJQUFJLENBQUMsS0FBSyxLQUFLO0dBQ2IsS0FBSyxvQkFBb0I7R0FDekI7RUFDRjtFQUNBLEtBQUssTUFBTTtFQUNYLEtBQUssS0FBSyxLQUFLO0NBQ2pCO0FBQ0Y7QUFFQSxJQUFJLENBQUMsZUFBZSxJQUFJLGtCQUFrQixHQUN4QyxlQUFlLE9BQU8sb0JBQW9CLGVBQWUiLCJuYW1lcyI6W10sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL2dhbGxlcnkuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXHJcbiAqIEdhbGxlcmlhIGFuaW1hdGEg4oCUIGN1c3RvbSBlbGVtZW50IDxhbmltYXRlZC1nYWxsZXJ5PiAoc2VjdGlvbnMvZ2FsbGVyeS5saXF1aWQpLlxyXG4gKlxyXG4gKiBPdHRvIGRpc3Bvc2l6aW9uaSAzRCBjb24gdHJhc2NpbmFtZW50byBlIGluZXJ6aWEsIGZyZWNjZSwgdGFzdGllcmEsIHNjb3JyaW1lbnRvIG9yaXp6b250YWxlIGRlbFxyXG4gKiB0cmFja3BhZCBlIGFwZXJ0dXJhIGRlbGwnZWxlbWVudG8gZGVudHJvIGxhIGdhbGxlcmlhLiBMZSBtb2xsZSB1c2FubyBsYSBmaXNpY2EgZGkgTW90aW9uXHJcbiAqIChmcm9udGVuZC9zY3JpcHRzL3NwcmluZy12YWx1ZS5qcyk6IHNpIGludGVycm9tcG9ubyBhZmZlcnJhbmRvIGRpIG51b3ZvIGxhIGdhbGxlcmlhIGUgcGFydG9ubyBjb25cclxuICogbGEgdmVsb2NpdMOgIGRlbCB0cmFzY2luYW1lbnRvLlxyXG4gKlxyXG4gKiBEaXNwb3Npemlvbmk6IHVuIGVudHJ5cG9pbnQgY2lhc2N1bmEgKGZyb250ZW5kL2VudHJ5cG9pbnRzL2dhbGxlcnktPG5vbWU+LmpzLCBiYXNlIGNvbXVuZSBpblxyXG4gKiBmcm9udGVuZC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzKSwgaW1wb3J0YXRvIHF1aSBpbiBtb2RvIGRpbmFtaWNvLiBMYSBzZWN0aW9uIHN0YW1wYSBhbmNoZSBpbFxyXG4gKiB2aXRlLXRhZyBkZWxsYSBkaXNwb3NpemlvbmUgc2NlbHRhLCBjb3PDrCBpbCBmaWxlIHNpIHNjYXJpY2EgaW5zaWVtZSBhIHF1ZXN0byBlIGwnaW1wb3J0IG5vbiBhZ2dpdW5nZVxyXG4gKiByaWNoaWVzdGU7IG5lbCB0aGVtZSBlZGl0b3IsIHNlIGNhbWJpYSBsYSBkaXNwb3NpemlvbmUsIGwnaW1wb3J0IGxvIHNjYXJpY2EgYWwgbW9tZW50by5cclxuICogQ29uIHVuYSBkaXNwb3NpemlvbmUgZGl2ZXJzYSBzb3R0byBpIDc1MHB4IChjb25maWcuYXJyYW5nZW1lbnRNb2JpbGUpIHNpIHVzYSBxdWVsbGEgZGVsbGEgbGFyZ2hlenphXHJcbiAqIGF0dHVhbGUgZSBzaSBwYXNzYSBhbGwnYWx0cmEgcXVhbmRvIGxhIGZpbmVzdHJhIGF0dHJhdmVyc2EgaWwgYnJlYWtwb2ludCAoc3dpdGNoQXJyYW5nZW1lbnQpLlxyXG4gKiBGaW5jaMOpIGxhIGRpc3Bvc2l6aW9uZSBub24gw6ggcHJvbnRhIHJlc3RhIHZpc2liaWxlIHNvbG8gaWwgcHJpbW8gZWxlbWVudG8gKGdhbGxlcnkuY3NzLCBkYXRhLXJlYWR5KS5cclxuICpcclxuICogLSBTZW56YSBKUzogY2Fyb3NlbGxvIG5hdGl2byBjb24gc2Nyb2xsLXNuYXAgKG1hcmt1cCBkZWxsYSBzZWN0aW9uKS5cclxuICogLSBwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiBzdGVzc2UgZGlzcG9zaXppb25pLCBtYSBvZ25pIHNwb3N0YW1lbnRvIMOoIGltbWVkaWF0byAobmllbnRlIG1vbGxlXHJcbiAqICAgbsOpIGluZXJ6aWEpIGUgaSB2aWRlbyBub24gcGFydG9ubyBkYSBzb2xpLlxyXG4gKiAtIEdyaWdsaWEgcmlwZXR1dGE6IGxlIGNlbGxlIG9sdHJlIGxhIHByaW1hIGNvcGlhIHNvbm8gY2xvbmkgZGVnbGkgZWxlbWVudGkgKGFyaWEtaGlkZGVuLFxyXG4gKiAgIGZ1b3JpIGRhbGwnb3JkaW5lIGRpIHRhYnVsYXppb25lKSwgcmljcmVhdGkgcXVhbmRvIGNhbWJpYSBsYSBkaW1lbnNpb25lIGRlbGxhIHNjZW5hLlxyXG4gKiAtIFRoZW1lIGVkaXRvcjogbGEgc2VsZXppb25lIGRpIHVuIGJsb2NjbyBwb3J0YSBpbiBwcmltbyBwaWFubyBsJ2VsZW1lbnRvIGNvcnJpc3BvbmRlbnRlLlxyXG4gKiAtIFN3aXBlIGNvbCB0b2NjbzogbmllbnRlIGluZXJ6aWEgbmF0aXZhIGZhbnRhc21hIGNoZSBcIm1hbmdpYVwiIGlsIHRvY2NvIHN1Y2Nlc3Npdm8gKGZyb250ZW5kL3NjcmlwdHMvdG91Y2gtZmxpbmcuanMpLlxyXG4gKiAtIENhcmQgcHJvZG90dG86IGlsIGNsaWMgc3VsbGEgY2FyZCBpbiBwcmltbyBwaWFubyBhcHJlIGwnYW50ZXByaW1hIHJhcGlkYSAoPHF1aWNrLXZpZXc+IGRlbGxhIHNlY3Rpb24sXHJcbiAqICAgZnJvbnRlbmQvZW50cnlwb2ludHMvcXVpY2stdmlldy5qcykgcGFydGVuZG8gZGFsbGEgY2FyZDsgaWwgY29udGVudXRvIHZpZW5lIHJpY2hpZXN0byBpbiBhbnRpY2lwb1xyXG4gKiAgIHF1YW5kbyBpbCBwdW50YXRvcmUgbyBpbCBmb2N1cyBhcnJpdmFubyBzdWxsYSBjYXJkIGluIHByaW1vIHBpYW5vLlxyXG4gKlxyXG4gKiBDYXJpY2F0byBkYWxsYSBzZWN0aW9uIGNvbiB7JSByZW5kZXIgJ3ZpdGUtdGFnJywgZW50cnk6ICdnYWxsZXJ5LmpzJyAlfS5cclxuICovXHJcblxyXG5pbXBvcnQgeyBmcmFtZSB9IGZyb20gJ21vdGlvbic7XHJcbmltcG9ydCB7IG5vcm1hbGl6ZUluZGV4IH0gZnJvbSAnQC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzJztcclxuaW1wb3J0IHsgU3ByaW5nVmFsdWUgfSBmcm9tICdAL3NjcmlwdHMvc3ByaW5nLXZhbHVlLmpzJztcclxuaW1wb3J0IHsgcHJldmVudFRvdWNoRmxpbmcgfSBmcm9tICdAL3NjcmlwdHMvdG91Y2gtZmxpbmcuanMnO1xyXG5cclxuLy8gUGVyY29yc2kgbGV0dGVyYWxpOiBWaXRlIHJpc29sdmUgZ2xpIGltcG9ydCBkaW5hbWljaSBzb2xvIHNlIGlsIG5vbWUgZGVsIGZpbGUgw6ggc2NyaXR0byBwZXIgaW50ZXJvXHJcbmNvbnN0IEFSUkFOR0VNRU5UUyA9IHtcclxuICBsaXN0OiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1saXN0LmpzJyksXHJcbiAgZ3JpZDogKCkgPT4gaW1wb3J0KCcuL2dhbGxlcnktZ3JpZC5qcycpLFxyXG4gIGNvdmVyZmxvdzogKCkgPT4gaW1wb3J0KCcuL2dhbGxlcnktY292ZXJmbG93LmpzJyksXHJcbiAgc3RhY2s6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LXN0YWNrLmpzJyksXHJcbiAgYmFycmVsOiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1iYXJyZWwuanMnKSxcclxuICByaW5nOiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1yaW5nLmpzJyksXHJcbiAgaGVsaXg6ICgpID0+IGltcG9ydCgnLi9nYWxsZXJ5LWhlbGl4LmpzJyksXHJcbiAgc3BoZXJlOiAoKSA9PiBpbXBvcnQoJy4vZ2FsbGVyeS1zcGhlcmUuanMnKSxcclxufTtcclxuXHJcbmNvbnN0IHJlZHVjZWRNb3Rpb24gPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHByZWZlcnMtcmVkdWNlZC1tb3Rpb246IHJlZHVjZSknKTtcclxuLy8gRGEgcXVpIGluIHN1IHZhbGUgXCJEaXNwb3NpemlvbmVcIiwgc290dG8gXCJEaXNwb3NpemlvbmUgc3UgbW9iaWxlXCIgKGJyZWFrcG9pbnQgbWQgZGVsIHRlbWEsIGNvbWUgbCdhbHRlenphIGRlbGxhIHNjZW5hKVxyXG5jb25zdCBXSURFX1FVRVJZID0gJyhtaW4td2lkdGg6IDc1MHB4KSc7XHJcbmNvbnN0IFNQUklORyA9IHsgc3RpZmZuZXNzOiAyNjAsIGRhbXBpbmc6IDM0LCByZXN0RGVsdGE6IDAuMDAxLCByZXN0U3BlZWQ6IDAuMDEgfTtcclxuY29uc3QgT1BFTl9TUFJJTkcgPSB7IHN0aWZmbmVzczogMzIwLCBkYW1waW5nOiAzNiwgcmVzdERlbHRhOiAwLjAwMSB9O1xyXG5jb25zdCBEUkFHX1RIUkVTSE9MRCA9IDY7IC8vIHB4IHByaW1hIGNoZSB1biBjbGljIGRpdmVudGkgdW4gdHJhc2NpbmFtZW50b1xyXG5jb25zdCBXSEVFTF9TRVRUTEUgPSAxNDA7IC8vIG1zIGRvcG8gbCd1bHRpbW8gZXZlbnRvIHdoZWVsIHByaW1hIGRpIGFsbGluZWFyZSBsJ2VsZW1lbnRvIHBpw7kgdmljaW5vXHJcbmNvbnN0IERJTV9XSEVOX09QRU4gPSAwLjg1OyAvLyBxdWFudG8gc2kgYXR0ZW51YW5vIGdsaSBhbHRyaSBlbGVtZW50aSBtZW50cmUgdW5vIMOoIGFwZXJ0b1xyXG5jb25zdCBCQVNFX1BPU0UgPSB7IHg6IDAsIHk6IDAsIHo6IDAsIHJ4OiAwLCByeTogMCwgcno6IDAsIHNjYWxlOiAxLCBvcGFjaXR5OiAxIH07XHJcbmNvbnN0IEZPQ1VTQUJMRSA9ICdhW2hyZWZdLCBidXR0b24sIGlucHV0LCBzZWxlY3QsIHRleHRhcmVhJztcclxuXHJcbmNvbnN0IG1peCA9IChmcm9tLCB0bywgcHJvZ3Jlc3MpID0+IGZyb20gKyAodG8gLSBmcm9tKSAqIHByb2dyZXNzO1xyXG5cclxuZnVuY3Rpb24gbWl4UG9zZShmcm9tLCB0bywgcHJvZ3Jlc3MpIHtcclxuICBjb25zdCBwb3NlID0ge307XHJcbiAgZm9yIChjb25zdCBrZXkgaW4gQkFTRV9QT1NFKSBwb3NlW2tleV0gPSBtaXgoZnJvbVtrZXldLCB0b1trZXldLCBwcm9ncmVzcyk7XHJcbiAgcmV0dXJuIHBvc2U7XHJcbn1cclxuXHJcbmZ1bmN0aW9uIGFwcGx5UG9zZShlbGVtZW50LCBwb3NlKSB7XHJcbiAgZWxlbWVudC5zdHlsZS50cmFuc2Zvcm0gPVxyXG4gICAgYHRyYW5zbGF0ZTNkKCR7cG9zZS54fXB4LCAke3Bvc2UueX1weCwgJHtwb3NlLnp9cHgpIGAgK1xyXG4gICAgYHJvdGF0ZVkoJHtwb3NlLnJ5fWRlZykgcm90YXRlWCgke3Bvc2Uucnh9ZGVnKSByb3RhdGVaKCR7cG9zZS5yen1kZWcpIHNjYWxlKCR7cG9zZS5zY2FsZX0pYDtcclxuICBlbGVtZW50LnN0eWxlLm9wYWNpdHkgPSBwb3NlLm9wYWNpdHk7XHJcbiAgZWxlbWVudC5zdHlsZS52aXNpYmlsaXR5ID0gcG9zZS5vcGFjaXR5IDwgMC4wMSA/ICdoaWRkZW4nIDogJyc7XHJcbn1cclxuXHJcbi8qKlxyXG4gKiBDb3BpYSBkaSB1biBlbGVtZW50byAoZ3JpZ2xpYSByaXBldHV0YSwgbGlzdGEgZSBjb3ZlcmZsb3cgY29uIGNpY2xvKTogZGVjb3JhdGl2YSwgY2xpY2NhYmlsZSBtYSBub25cclxuICogcmFnZ2l1bmdpYmlsZSBkYSB0YXN0aWVyYS4gTmVsbGUgZGlzcG9zaXppb25pIGxpbmVhcmkgbCdvcmlnaW5hbGUgw6ggc2VtcHJlIGxhIGNhcmQgcGnDuSB2aWNpbmEgYWwgY2VudHJvLlxyXG4gKi9cclxuZnVuY3Rpb24gbWFrZUNsb25lKGl0ZW0pIHtcclxuICBjb25zdCBjbG9uZSA9IGl0ZW0uY2xvbmVOb2RlKHRydWUpO1xyXG4gIGZvciAoY29uc3QgYXR0cmlidXRlIG9mIEFycmF5LmZyb20oY2xvbmUuYXR0cmlidXRlcykpIHtcclxuICAgIGlmIChhdHRyaWJ1dGUubmFtZS5zdGFydHNXaXRoKCdkYXRhLXNob3BpZnknKSkgY2xvbmUucmVtb3ZlQXR0cmlidXRlKGF0dHJpYnV0ZS5uYW1lKTtcclxuICB9XHJcbiAgY2xvbmUucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWFjdGl2ZScpO1xyXG4gIGNsb25lLnNldEF0dHJpYnV0ZSgnYXJpYS1oaWRkZW4nLCAndHJ1ZScpO1xyXG4gIC8vIExvIHN0YW5kYXJkIGV2ZW50IHNob3BpZnk6cHJvZHVjdDp2aWV3IHZhbGUgcGVyIGxhIGNhcmQgb3JpZ2luYWxlLCBub24gcGVyIGxlIGNvcGllXHJcbiAgY2xvbmUucXVlcnlTZWxlY3RvckFsbCgncy12aWV3LWV2ZW50JykuZm9yRWFjaCgoZXZlbnQpID0+IGV2ZW50LnJlcGxhY2VXaXRoKC4uLmV2ZW50LmNoaWxkTm9kZXMpKTtcclxuICBjbG9uZS5xdWVyeVNlbGVjdG9yQWxsKCdbaWRdJykuZm9yRWFjaCgobm9kZSkgPT4gbm9kZS5yZW1vdmVBdHRyaWJ1dGUoJ2lkJykpO1xyXG4gIGNsb25lLnF1ZXJ5U2VsZWN0b3JBbGwoRk9DVVNBQkxFKS5mb3JFYWNoKChjb250cm9sKSA9PiAoY29udHJvbC50YWJJbmRleCA9IC0xKSk7XHJcbiAgLy8gQ29sb3JpIGRlbGxlIGNhcmQgcHJvZG90dG86IGxlIGNvcGllIG5vbiBkZXZvbm8gY29uZGl2aWRlcmUgaWwgZ3J1cHBvIGRpIHJhZGlvIGRlbGwnb3JpZ2luYWxlXHJcbiAgY2xvbmUucXVlcnlTZWxlY3RvckFsbCgnaW5wdXQnKS5mb3JFYWNoKChpbnB1dCkgPT4ge1xyXG4gICAgaW5wdXQuZGlzYWJsZWQgPSB0cnVlO1xyXG4gICAgaW5wdXQucmVtb3ZlQXR0cmlidXRlKCduYW1lJyk7XHJcbiAgfSk7XHJcbiAgY2xvbmUucXVlcnlTZWxlY3RvckFsbCgndmlkZW8nKS5mb3JFYWNoKCh2aWRlbykgPT4ge1xyXG4gICAgdmlkZW8ucmVtb3ZlQXR0cmlidXRlKCdhdXRvcGxheScpO1xyXG4gICAgdmlkZW8uY29udHJvbHMgPSBmYWxzZTtcclxuICB9KTtcclxuICByZXR1cm4gY2xvbmU7XHJcbn1cclxuXHJcbmNsYXNzIEFuaW1hdGVkR2FsbGVyeSBleHRlbmRzIEhUTUxFbGVtZW50IHtcclxuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcclxuICAgIHRoaXMuc3RhZ2UgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktc3RhZ2VdJyk7XHJcbiAgICB0aGlzLnBsYW5lID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LXBsYW5lXScpO1xyXG4gICAgdGhpcy5pdGVtcyA9IEFycmF5LmZyb20odGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1nYWxsZXJ5LWl0ZW1dJykpO1xyXG4gICAgY29uc3QgY29uZmlnU2NyaXB0ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWNvbmZpZ10nKTtcclxuICAgIGlmICghdGhpcy5zdGFnZSB8fCAhdGhpcy5wbGFuZSB8fCAhY29uZmlnU2NyaXB0IHx8IHRoaXMuaXRlbXMubGVuZ3RoID09PSAwKSByZXR1cm47XHJcblxyXG4gICAgdGhpcy5jb25maWcgPSBKU09OLnBhcnNlKGNvbmZpZ1NjcmlwdC50ZXh0Q29udGVudCk7XHJcbiAgICB0aGlzLmFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xyXG5cclxuICAgIC8vIERpc3Bvc2l6aW9uZSBkaXZlcnNhIHNvdHRvIGkgNzUwcHg6IHNpIGNhbWJpYSBhbCB2b2xvIHF1YW5kbyBsYSBmaW5lc3RyYSBhdHRyYXZlcnNhIHF1ZWxsYSBsYXJnaGV6emFcclxuICAgIGNvbnN0IHsgYXJyYW5nZW1lbnQsIGFycmFuZ2VtZW50TW9iaWxlIH0gPSB0aGlzLmNvbmZpZztcclxuICAgIGlmIChhcnJhbmdlbWVudE1vYmlsZSAmJiBhcnJhbmdlbWVudE1vYmlsZSAhPT0gYXJyYW5nZW1lbnQpIHtcclxuICAgICAgdGhpcy53aWRlUXVlcnkgPSB3aW5kb3cubWF0Y2hNZWRpYShXSURFX1FVRVJZKTtcclxuICAgICAgdGhpcy53aWRlUXVlcnkuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gdGhpcy5sb2FkQXJyYW5nZW1lbnQoKSwgeyBzaWduYWw6IHRoaXMuYWJvcnQuc2lnbmFsIH0pO1xyXG4gICAgfVxyXG4gICAgdGhpcy5sb2FkQXJyYW5nZW1lbnQoKTtcclxuICB9XHJcblxyXG4gIC8qKiBJbXBvcnRhIGxhIGRpc3Bvc2l6aW9uZSBkZWxsYSBsYXJnaGV6emEgYXR0dWFsZTsgYWxsYSBwcmltYSBhdnZpYSBsYSBnYWxsZXJpYSwgcG9pIGxhIHNvc3RpdHVpc2NlLiAqL1xyXG4gIGxvYWRBcnJhbmdlbWVudCgpIHtcclxuICAgIGNvbnN0IHNpZ25hbCA9IHRoaXMuYWJvcnQuc2lnbmFsO1xyXG4gICAgY29uc3Qgd2FudGVkID0gdGhpcy53aWRlUXVlcnkgJiYgIXRoaXMud2lkZVF1ZXJ5Lm1hdGNoZXMgPyB0aGlzLmNvbmZpZy5hcnJhbmdlbWVudE1vYmlsZSA6IHRoaXMuY29uZmlnLmFycmFuZ2VtZW50O1xyXG4gICAgY29uc3QgbmFtZSA9IHdhbnRlZCBpbiBBUlJBTkdFTUVOVFMgPyB3YW50ZWQgOiAnbGlzdCc7XHJcbiAgICBpZiAobmFtZSA9PT0gdGhpcy5hcnJhbmdlbWVudE5hbWUpIHJldHVybjtcclxuICAgIHRoaXMuYXJyYW5nZW1lbnROYW1lID0gbmFtZTtcclxuXHJcbiAgICBBUlJBTkdFTUVOVFNbbmFtZV0oKS50aGVuKCh7IGRlZmF1bHQ6IGFycmFuZ2VtZW50IH0pID0+IHtcclxuICAgICAgLy8gU2VjdGlvbiByaW1vc3NhIG8gcmljYXJpY2F0YSBkYWwgdGhlbWUgZWRpdG9yLCBvIGxhcmdoZXp6YSBjYW1iaWF0YSBkaSBudW92bywgbmVsIGZyYXR0ZW1wb1xyXG4gICAgICBpZiAoc2lnbmFsLmFib3J0ZWQgfHwgbmFtZSAhPT0gdGhpcy5hcnJhbmdlbWVudE5hbWUpIHJldHVybjtcclxuICAgICAgY29uc3Qgb3B0aW9ucyA9IHRoaXMuY29uZmlnLm9wdGlvbnNbbmFtZV0gPz8ge307XHJcbiAgICAgIGlmICh0aGlzLmFycmFuZ2VtZW50KSB0aGlzLnN3aXRjaEFycmFuZ2VtZW50KGFycmFuZ2VtZW50LCBvcHRpb25zKTtcclxuICAgICAgZWxzZSB0aGlzLmluaXQoYXJyYW5nZW1lbnQsIG9wdGlvbnMsIHNpZ25hbCk7XHJcbiAgICB9KTtcclxuICB9XHJcblxyXG4gIC8qKlxyXG4gICAqIENhbWJpbyBkaSBkaXNwb3NpemlvbmUgKGZpbmVzdHJhIGNoZSBhdHRyYXZlcnNhIGkgNzUwcHgpOiBjaGl1ZGUgbCdlbGVtZW50byBhcGVydG8sIGludGVycm9tcGUgbW9sbGUgZVxyXG4gICAqIHRyYXNjaW5hbWVudG8sIHRvZ2xpZSBsZSBjb3BpZSBkZWxsYSBkaXNwb3NpemlvbmUgcHJlY2VkZW50ZSBlIHJpcGFydGUgZGFsbCdlbGVtZW50byBpbiBwcmltbyBwaWFuby5cclxuICAgKi9cclxuICBzd2l0Y2hBcnJhbmdlbWVudChhcnJhbmdlbWVudCwgb3B0aW9ucykge1xyXG4gICAgdGhpcy51LnN0b3AoKTtcclxuICAgIHRoaXMudi5zdG9wKCk7XHJcbiAgICB0aGlzLnBvaW50ZXIgPSBudWxsO1xyXG4gICAgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtZHJhZ2dpbmcnKTtcclxuICAgIGlmICh0aGlzLm9wZW5FbGVtZW50ICE9PSBudWxsKSB7XHJcbiAgICAgIHRoaXMuZWxlbWVudHNbdGhpcy5vcGVuRWxlbWVudF0/LnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1vcGVuZWQnKTtcclxuICAgICAgdGhpcy5lbGVtZW50cy5mb3JFYWNoKChlbGVtZW50KSA9PiAoZWxlbWVudC5pbmVydCA9IGZhbHNlKSk7XHJcbiAgICAgIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdkYXRhLW9wZW4nKTtcclxuICAgICAgaWYgKHRoaXMuY2xvc2VCdXR0b24pIHRoaXMuY2xvc2VCdXR0b24uaGlkZGVuID0gdHJ1ZTtcclxuICAgICAgdGhpcy5pc09wZW4gPSBmYWxzZTtcclxuICAgICAgdGhpcy5vcGVuRWxlbWVudCA9IG51bGw7XHJcbiAgICAgIHRoaXMub3BlblByb2dyZXNzLmp1bXAoMCk7XHJcbiAgICAgIHRoaXMudXBkYXRlVmlkZW9zKCk7XHJcbiAgICB9XHJcbiAgICB0aGlzLmNsb25lcy5mb3JFYWNoKChjbG9uZSkgPT4gY2xvbmUucmVtb3ZlKCkpO1xyXG4gICAgdGhpcy5jbG9uZXMgPSBbXTtcclxuICAgIHRoaXMuZWxlbWVudHMgPSB0aGlzLml0ZW1zO1xyXG4gICAgdGhpcy5hcnJhbmdlbWVudCA9IGFycmFuZ2VtZW50O1xyXG4gICAgdGhpcy5vcHRpb25zID0gb3B0aW9ucztcclxuICAgIHRoaXMuaW5pdGlhbGl6ZWQgPSBmYWxzZTtcclxuICAgIHRoaXMubWVhc3VyZSgpO1xyXG4gIH1cclxuXHJcbiAgaW5pdChhcnJhbmdlbWVudCwgb3B0aW9ucywgc2lnbmFsKSB7XHJcbiAgICB0aGlzLmFycmFuZ2VtZW50ID0gYXJyYW5nZW1lbnQ7XHJcbiAgICB0aGlzLm9wdGlvbnMgPSBvcHRpb25zO1xyXG4gICAgdGhpcy5lbGVtZW50cyA9IHRoaXMuaXRlbXM7XHJcbiAgICB0aGlzLmNsb25lcyA9IFtdO1xyXG4gICAgdGhpcy52aWRlb3MgPSB0aGlzLml0ZW1zLm1hcCgoaXRlbSkgPT4gaXRlbS5xdWVyeVNlbGVjdG9yKCd2aWRlbycpKTtcclxuICAgIHRoaXMudmlkZW9zLmZvckVhY2goKHZpZGVvKSA9PiB2aWRlbyAmJiAodmlkZW8uY29udHJvbHMgPSBmYWxzZSkpO1xyXG4gICAgdGhpcy5pbml0aWFsaXplZCA9IGZhbHNlO1xyXG4gICAgdGhpcy5mb2N1c0luZGV4ID0gMDtcclxuICAgIHRoaXMub3BlbkVsZW1lbnQgPSBudWxsOyAvLyBpbmRpY2UgaW4gdGhpcy5lbGVtZW50cyBkZWxsJ2VsZW1lbnRvIGFwZXJ0byAobyBpbiBjaGl1c3VyYSlcclxuICAgIHRoaXMuaXNPcGVuID0gZmFsc2U7XHJcbiAgICB0aGlzLmluVmlldyA9IGZhbHNlO1xyXG5cclxuICAgIC8vIFBhdXNhIGRlaSB2aWRlbyAoV0NBRyAyLjIuMik6IHNjZWx0YSBkZWxsJ3V0ZW50ZSB2YWxpZGEgcGVyIHR1dHRhIGxhIGdhbGxlcmlhOyBjb24gbW92aW1lbnRvIHJpZG90dG8gaW4gcGF1c2FcclxuICAgIHRoaXMudmlkZW9Ub2dnbGUgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktdmlkZW8tdG9nZ2xlXScpO1xyXG4gICAgdGhpcy5zZXRWaWRlb3NQYXVzZWQocmVkdWNlZE1vdGlvbi5tYXRjaGVzKTtcclxuXHJcbiAgICB0aGlzLmNsb3NlQnV0dG9uID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWNsb3NlXScpO1xyXG4gICAgdGhpcy5jb3VudGVyID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWNvdW50ZXJdJyk7XHJcbiAgICB0aGlzLnN0YXR1cyA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS1zdGF0dXNdJyk7XHJcbiAgICB0aGlzLmNhcHRpb24gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWdhbGxlcnktY2FwdGlvbl0nKTtcclxuICAgIHRoaXMubGluayA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZ2FsbGVyeS1saW5rXScpO1xyXG5cclxuICAgIHRoaXMudSA9IG5ldyBTcHJpbmdWYWx1ZSgwLCB0aGlzLnJlcXVlc3RSZW5kZXIpO1xyXG4gICAgdGhpcy52ID0gbmV3IFNwcmluZ1ZhbHVlKDAsIHRoaXMucmVxdWVzdFJlbmRlcik7XHJcbiAgICB0aGlzLm9wZW5Qcm9ncmVzcyA9IG5ldyBTcHJpbmdWYWx1ZSgwLCB0aGlzLnJlcXVlc3RSZW5kZXIpO1xyXG5cclxuICAgIHRoaXMuc3RhZ2UuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLm9uUG9pbnRlckRvd24sIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy5zdGFnZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMub25Qb2ludGVyTW92ZSwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLnN0YWdlLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHRoaXMub25Qb2ludGVyVXAsIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy5zdGFnZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgdGhpcy5vblBvaW50ZXJVcCwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLnN0YWdlLmFkZEV2ZW50TGlzdGVuZXIoJ2RyYWdzdGFydCcsIChldmVudCkgPT4gZXZlbnQucHJldmVudERlZmF1bHQoKSwgeyBzaWduYWwgfSk7XHJcbiAgICAvLyBDaHJvbWUgQW5kcm9pZDogc2VuemEsIGlsIHByaW1vIHRvY2NvIHN1IHVuYSBjYXJkIGRvcG8gdW5vIHN3aXBlIHZlbG9jZSBub24gZGl2ZW50YSB1biBjbGljXHJcbiAgICBwcmV2ZW50VG91Y2hGbGluZyh0aGlzLnN0YWdlLCAoKSA9PiBCb29sZWFuKHRoaXMucG9pbnRlcj8ubW92ZWQpLCBzaWduYWwpO1xyXG4gICAgdGhpcy5zdGFnZS5hZGRFdmVudExpc3RlbmVyKCd3aGVlbCcsIHRoaXMub25XaGVlbCwgeyBwYXNzaXZlOiBmYWxzZSwgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25DbGlja0NhcHR1cmUsIHsgY2FwdHVyZTogdHJ1ZSwgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25DbGljaywgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93biwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJvdmVyJywgdGhpcy5vbkludGVudCwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzaW4nLCB0aGlzLm9uSW50ZW50LCB7IHNpZ25hbCB9KTtcclxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Nob3BpZnk6YmxvY2s6c2VsZWN0JywgdGhpcy5vbkJsb2NrU2VsZWN0LCB7IHNpZ25hbCB9KTtcclxuXHJcbiAgICAvLyBNaXN1cmUgZGFsIFJlc2l6ZU9ic2VydmVyLCBtYWkgbGV0dGUgYWxsJ2F2dmlvOiBsYSBwcmltYSBub3RpZmljYSBhcnJpdmEgZG9wbyBpbCBwcmltbyBsYXlvdXQgZSBwcmltYVxyXG4gICAgLy8gZGVsIGRpc2Vnbm8gKGxhIGdhbGxlcmlhIGNvbXBhcmUgZ2nDoCBkaXNwb3N0YSwgY29tZSBjb24gdW5hIG1pc3VyYSBpbW1lZGlhdGEpLCBlIGxlIGRpbWVuc2lvbmkgdmVuZ29ub1xyXG4gICAgLy8gZGFsbGUgZW50cnksIG5vbiBkYSBvZmZzZXRXaWR0aC9jbGllbnRXaWR0aDogbmllbnRlIGxheW91dCBmb3J6YXRvIG5lbW1lbm8gc2UgdW4gYWx0cm8gb2JzZXJ2ZXIgZGVsbGFcclxuICAgIC8vIHBhZ2luYSBoYSBhcHBlbmEgc2NyaXR0byBzdGlsaSAoZXMuIC0taGVhZGVyLWhlaWdodCBkaSBoZWFkZXIuanMpLiBTaSBvc3NlcnZhIGFuY2hlIGlsIHByaW1vIGVsZW1lbnRvLFxyXG4gICAgLy8gbGEgY3VpIG1pc3VyYSBkw6AgbGFyZ2hlenphIGUgYWx0ZXp6YSBkaSB0dXR0aS5cclxuICAgIHRoaXMuc2l6ZSA9IHsgd2lkdGg6IDAsIGhlaWdodDogMCwgc3RhZ2VXaWR0aDogMCwgc3RhZ2VIZWlnaHQ6IDAgfTtcclxuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIgPSBuZXcgUmVzaXplT2JzZXJ2ZXIodGhpcy5vblJlc2l6ZSk7XHJcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyLm9ic2VydmUodGhpcy5zdGFnZSk7XHJcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyLm9ic2VydmUodGhpcy5pdGVtc1swXSk7XHJcbiAgICB0aGlzLmludGVyc2VjdGlvbk9ic2VydmVyID0gbmV3IEludGVyc2VjdGlvbk9ic2VydmVyKChbZW50cnldKSA9PiB7XHJcbiAgICAgIHRoaXMuaW5WaWV3ID0gZW50cnkuaXNJbnRlcnNlY3Rpbmc7XHJcbiAgICAgIHRoaXMudXBkYXRlVmlkZW9zKCk7XHJcbiAgICB9KTtcclxuICAgIHRoaXMuaW50ZXJzZWN0aW9uT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzKTtcclxuICB9XHJcblxyXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xyXG4gICAgdGhpcy5hYm9ydD8uYWJvcnQoKTtcclxuICAgIFt0aGlzLnUsIHRoaXMudiwgdGhpcy5vcGVuUHJvZ3Jlc3NdLmZvckVhY2goKHZhbHVlKSA9PiB2YWx1ZT8uc3RvcCgpKTtcclxuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcclxuICAgIHRoaXMuaW50ZXJzZWN0aW9uT2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcclxuICAgIGNsZWFyVGltZW91dCh0aGlzLndoZWVsVGltZXIpO1xyXG4gICAgY2xlYXJUaW1lb3V0KHRoaXMuc3RhdHVzVGltZXIpO1xyXG4gICAgdGhpcy5jbG9uZXM/LmZvckVhY2goKGNsb25lKSA9PiBjbG9uZS5yZW1vdmUoKSk7XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gTWlzdXJlIGUgcmVzYSAqL1xyXG5cclxuICAvKipcclxuICAgKiBEaW1lbnNpb25pIGRhbGxlIGVudHJ5IGRlbCBSZXNpemVPYnNlcnZlciAoYXJyaXZhbm8gc29sbyBxdWVsbGUgY2FtYmlhdGU6IGxlIGFsdHJlIHJlc3Rhbm8gaW4gdGhpcy5zaXplKS5cclxuICAgKiBBcnJvdG9uZGF0ZSBjb21lIG9mZnNldFdpZHRoIChwcmltbyBlbGVtZW50bywgYm9yZG8gY29tcHJlc28pIGUgY2xpZW50V2lkdGggKHNjZW5hOiBzZW56YSBib3JkaSBuw6kgcGFkZGluZyxcclxuICAgKiBvdmVyZmxvdy1jbGlwIHNlbnphIGJhcnJhIGRpIHNjb3JyaW1lbnRvLCBxdWluZGkgY29pbmNpZGUgY29uIGlsIGNvbnRlbnQgYm94KS4gUmlwaWVnbyBzdWxsZSBwcm9wcmlldMOgXHJcbiAgICogZGVsIERPTSBzb2xvIG5laSBicm93c2VyIHNlbnphIGJvcmRlckJveFNpemUvY29udGVudEJveFNpemUuXHJcbiAgICovXHJcbiAgb25SZXNpemUgPSAoZW50cmllcykgPT4ge1xyXG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBlbnRyaWVzKSB7XHJcbiAgICAgIGlmIChlbnRyeS50YXJnZXQgPT09IHRoaXMuc3RhZ2UpIHtcclxuICAgICAgICBjb25zdCBib3ggPSBlbnRyeS5jb250ZW50Qm94U2l6ZT8uWzBdO1xyXG4gICAgICAgIHRoaXMuc2l6ZS5zdGFnZVdpZHRoID0gYm94ID8gTWF0aC5yb3VuZChib3guaW5saW5lU2l6ZSkgOiB0aGlzLnN0YWdlLmNsaWVudFdpZHRoO1xyXG4gICAgICAgIHRoaXMuc2l6ZS5zdGFnZUhlaWdodCA9IGJveCA/IE1hdGgucm91bmQoYm94LmJsb2NrU2l6ZSkgOiB0aGlzLnN0YWdlLmNsaWVudEhlaWdodDtcclxuICAgICAgfSBlbHNlIHtcclxuICAgICAgICBjb25zdCBib3ggPSBlbnRyeS5ib3JkZXJCb3hTaXplPy5bMF07XHJcbiAgICAgICAgdGhpcy5zaXplLndpZHRoID0gYm94ID8gTWF0aC5yb3VuZChib3guaW5saW5lU2l6ZSkgOiBlbnRyeS50YXJnZXQub2Zmc2V0V2lkdGg7XHJcbiAgICAgICAgdGhpcy5zaXplLmhlaWdodCA9IGJveCA/IE1hdGgucm91bmQoYm94LmJsb2NrU2l6ZSkgOiBlbnRyeS50YXJnZXQub2Zmc2V0SGVpZ2h0O1xyXG4gICAgICB9XHJcbiAgICB9XHJcbiAgICB0aGlzLm1lYXN1cmUoKTtcclxuICB9O1xyXG5cclxuICAvKiogQWdnaW9ybmEgaWwgY29udGVzdG8gZGFsbGUgbWlzdXJlIGRpIGVsZW1lbnRpIGUgc2NlbmE7IGFsbGEgcHJpbWEgbWlzdXJhIHZhbGlkYSBpbXBvc3RhIGxvIHN0YXRvIGluaXppYWxlLiAqL1xyXG4gIG1lYXN1cmUoKSB7XHJcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQsIHN0YWdlV2lkdGgsIHN0YWdlSGVpZ2h0IH0gPSB0aGlzLnNpemU7XHJcbiAgICBpZiAoIXdpZHRoKSByZXR1cm47IC8vIHNlY3Rpb24gbmFzY29zdGE6IHJpcHJvdmEgaWwgUmVzaXplT2JzZXJ2ZXIgcXVhbmRvIGRpdmVudGEgdmlzaWJpbGVcclxuXHJcbiAgICBjb25zdCBjdHggPSB7XHJcbiAgICAgIGNvdW50OiB0aGlzLml0ZW1zLmxlbmd0aCxcclxuICAgICAgd2lkdGgsXHJcbiAgICAgIGhlaWdodCxcclxuICAgICAgZ2FwOiB0aGlzLmNvbmZpZy5nYXAsXHJcbiAgICAgIHJvb206IHRoaXMuY29uZmlnLnJvb20sXHJcbiAgICAgIGxvb3A6IHRoaXMuY29uZmlnLmxvb3AsXHJcbiAgICAgIHN0YWdlV2lkdGgsXHJcbiAgICAgIHN0YWdlSGVpZ2h0LFxyXG4gICAgICBvcHRpb25zOiB0aGlzLm9wdGlvbnMsXHJcbiAgICB9O1xyXG4gICAgY3R4LmxheW91dCA9IHRoaXMuYXJyYW5nZW1lbnQucHJlcGFyZT8uKGN0eCkgPz8ge307XHJcbiAgICB0aGlzLmN0eCA9IGN0eDtcclxuICAgIC8vIExhIHByb3NwZXR0aXZhIChDU1M6IGRpcGVuZGUgZGFsbGEgbGFyZ2hlenphIGRlbGwnZWxlbWVudG8pIHNlcnZlIHNvbG8gY29uIHVuIGVsZW1lbnRvIGFwZXJ0bzpcclxuICAgIC8vIHNpIHJpbGVnZ2UgYWxsYSBwcm9zc2ltYSBhcGVydHVyYSwgbm9uIGEgb2duaSBtaXN1cmEgKGdldENvbXB1dGVkU3R5bGUgZm9yemVyZWJiZSBpbCByaWNhbGNvbG8gZGVnbGkgc3RpbGkpXHJcbiAgICB0aGlzLnBlcnNwZWN0aXZlID0gbnVsbDtcclxuICAgIHRoaXMuc3RhZ2Uuc3R5bGUudG91Y2hBY3Rpb24gPSB0aGlzLmFycmFuZ2VtZW50LnRvdWNoQWN0aW9uKGN0eCk7XHJcbiAgICB0aGlzLnN5bmNDbG9uZXMoKTtcclxuXHJcbiAgICBpZiAoIXRoaXMuaW5pdGlhbGl6ZWQpIHtcclxuICAgICAgdGhpcy5pbml0aWFsaXplZCA9IHRydWU7XHJcbiAgICAgIGxldCBpbml0aWFsID0gdGhpcy5hcnJhbmdlbWVudC5pbml0aWFsKGN0eCk7XHJcbiAgICAgIC8vIENhbWJpbyBkaSBkaXNwb3NpemlvbmU6IHJlc3RhIGluIHByaW1vIHBpYW5vIGxvIHN0ZXNzbyBlbGVtZW50b1xyXG4gICAgICBpZiAodGhpcy5mb2N1c0luZGV4ID4gMCkge1xyXG4gICAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuYXJyYW5nZW1lbnQuc3RhdGVGb3IodGhpcy5mb2N1c0luZGV4LCBpbml0aWFsLCBjdHgpO1xyXG4gICAgICAgIGluaXRpYWwgPSB7IHU6IHRhcmdldC51LCB2OiB0YXJnZXQudiA/PyBpbml0aWFsLnYgfTtcclxuICAgICAgfVxyXG4gICAgICB0aGlzLnUuanVtcChpbml0aWFsLnUpO1xyXG4gICAgICB0aGlzLnYuanVtcChpbml0aWFsLnYpO1xyXG4gICAgICB0aGlzLnNldEZvY3VzKHRoaXMuYXJyYW5nZW1lbnQuZm9jdXNPZihpbml0aWFsLCBjdHgpLCBmYWxzZSk7XHJcbiAgICAgIHRoaXMucmVuZGVyKCk7XHJcbiAgICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXJlYWR5JywgdHJ1ZSk7XHJcbiAgICAgIC8vIEJsb2NjbyBzZWxlemlvbmF0byBuZWwgdGhlbWUgZWRpdG9yIHByaW1hIGRlbGxhIHByaW1hIG1pc3VyYVxyXG4gICAgICBpZiAodGhpcy5wZW5kaW5nQmxvY2tJbmRleCAhPSBudWxsKSB0aGlzLmdvVG8odGhpcy5wZW5kaW5nQmxvY2tJbmRleCk7XHJcbiAgICAgIHRoaXMucGVuZGluZ0Jsb2NrSW5kZXggPSBudWxsO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcbiAgICB0aGlzLnJlcXVlc3RSZW5kZXIoKTtcclxuICB9XHJcblxyXG4gIHN5bmNDbG9uZXMoKSB7XHJcbiAgICBjb25zdCBjZWxscyA9IHRoaXMuY3R4LmxheW91dC5jZWxscztcclxuICAgIGNvbnN0IG5lZWRlZCA9IGNlbGxzID8gY2VsbHMubGVuZ3RoIC0gdGhpcy5pdGVtcy5sZW5ndGggOiAwO1xyXG4gICAgaWYgKG5lZWRlZCA9PT0gdGhpcy5jbG9uZXMubGVuZ3RoKSByZXR1cm47XHJcblxyXG4gICAgdGhpcy5jbG9uZXMuZm9yRWFjaCgoY2xvbmUpID0+IGNsb25lLnJlbW92ZSgpKTtcclxuICAgIHRoaXMuY2xvbmVzID0gW107XHJcbiAgICBmb3IgKGxldCBlbGVtZW50ID0gdGhpcy5pdGVtcy5sZW5ndGg7IGVsZW1lbnQgPCB0aGlzLml0ZW1zLmxlbmd0aCArIG5lZWRlZDsgZWxlbWVudCsrKSB7XHJcbiAgICAgIGNvbnN0IGNsb25lID0gbWFrZUNsb25lKHRoaXMuaXRlbXNbY2VsbHNbZWxlbWVudF0uaXRlbV0pO1xyXG4gICAgICB0aGlzLnBsYW5lLmFwcGVuZChjbG9uZSk7XHJcbiAgICAgIHRoaXMuY2xvbmVzLnB1c2goY2xvbmUpO1xyXG4gICAgfVxyXG4gICAgdGhpcy5lbGVtZW50cyA9IFsuLi50aGlzLml0ZW1zLCAuLi50aGlzLmNsb25lc107XHJcbiAgfVxyXG5cclxuICByZXF1ZXN0UmVuZGVyID0gKCkgPT4ge1xyXG4gICAgaWYgKHRoaXMucmVuZGVyU2NoZWR1bGVkKSByZXR1cm47XHJcbiAgICB0aGlzLnJlbmRlclNjaGVkdWxlZCA9IHRydWU7XHJcbiAgICBmcmFtZS5yZW5kZXIodGhpcy5yZW5kZXIpO1xyXG4gIH07XHJcblxyXG4gIHJlbmRlciA9ICgpID0+IHtcclxuICAgIHRoaXMucmVuZGVyU2NoZWR1bGVkID0gZmFsc2U7XHJcbiAgICBjb25zdCB7IGFycmFuZ2VtZW50LCBjdHggfSA9IHRoaXM7XHJcbiAgICBpZiAoIWN0eCkgcmV0dXJuO1xyXG5cclxuICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZSgpO1xyXG4gICAgY29uc3QgcHJvZ3Jlc3MgPSB0aGlzLm9wZW5Qcm9ncmVzcy5nZXQoKTtcclxuICAgIGN0eC5vcGVuID1cclxuICAgICAgdGhpcy5vcGVuRWxlbWVudCAhPT0gbnVsbCAmJiBwcm9ncmVzcyA+IDBcclxuICAgICAgICA/IHsgZWxlbWVudDogdGhpcy5vcGVuRWxlbWVudCwgcHJvZ3Jlc3MsIHNjYWxlOiB0aGlzLm9wZW5TY2FsZSB9XHJcbiAgICAgICAgOiBudWxsO1xyXG4gICAgLy8gU29sbyBzZSBsYSBzY2VuYSDDqCBjYW1iaWF0YSBkaSBtaXN1cmEgY29uIHVuIGVsZW1lbnRvIGFwZXJ0bzogbGV0dHVyYSBwcmltYSBkZWxsZSBzY3JpdHR1cmUgZGkgcXVlc3RhIHJlc2FcclxuICAgIGlmIChjdHgub3BlbiAmJiB0aGlzLnBlcnNwZWN0aXZlID09PSBudWxsKSB0aGlzLnBlcnNwZWN0aXZlID0gdGhpcy5yZWFkUGVyc3BlY3RpdmUoKTtcclxuXHJcbiAgICAvLyBSb3RhemlvbmUgZGVsbGEgc2NlbmEgKGNhbWVyYSk6IHNpIGFubnVsbGEgbWVudHJlIHVuIGVsZW1lbnRvIHNpIGFwcmUsIGNvc8OsIHJlc3RhIGZyb250YWxlXHJcbiAgICBjb25zdCBwbGFuZSA9IHsgcng6IDAsIHJ5OiAwLCByejogMCwgcGl2b3Q6IDAsIC4uLmFycmFuZ2VtZW50LnBsYW5lPy4oY3R4KSB9O1xyXG4gICAgY29uc3Qga2VlcCA9IDEgLSBwcm9ncmVzcztcclxuICAgIHRoaXMucGxhbmUuc3R5bGUudHJhbnNmb3JtID1cclxuICAgICAgYHRyYW5zbGF0ZVooJHstcGxhbmUucGl2b3R9cHgpIHJvdGF0ZVgoJHtwbGFuZS5yeCAqIGtlZXB9ZGVnKSByb3RhdGVZKCR7cGxhbmUucnkgKiBrZWVwfWRlZykgYCArXHJcbiAgICAgIGByb3RhdGVaKCR7cGxhbmUucnogKiBrZWVwfWRlZykgdHJhbnNsYXRlWigke3BsYW5lLnBpdm90fXB4KWA7XHJcblxyXG4gICAgY29uc3QgcG9zZXMgPSB0aGlzLmVsZW1lbnRzLm1hcCgoXywgZWxlbWVudCkgPT4gKHsgLi4uQkFTRV9QT1NFLCAuLi5hcnJhbmdlbWVudC5wbGFjZShlbGVtZW50LCBzdGF0ZSwgY3R4KSB9KSk7XHJcblxyXG4gICAgaWYgKGN0eC5vcGVuKSB7XHJcbiAgICAgIGxldCB0b3AgPSAwO1xyXG4gICAgICBwb3Nlcy5mb3JFYWNoKChwb3NlLCBlbGVtZW50KSA9PiB7XHJcbiAgICAgICAgaWYgKGVsZW1lbnQgPT09IGN0eC5vcGVuLmVsZW1lbnQpIHJldHVybjtcclxuICAgICAgICB0b3AgPSBNYXRoLm1heCh0b3AsIHBvc2Uueik7XHJcbiAgICAgICAgcG9zZS5vcGFjaXR5ICo9IDEgLSBESU1fV0hFTl9PUEVOICogcHJvZ3Jlc3M7XHJcbiAgICAgIH0pO1xyXG4gICAgICAvLyBEYXZhbnRpIGEgdHV0dGkgZ2xpIGFsdHJpOyBsYSBzY2FsYSBjb21wZW5zYSBsJ2luZ3JhbmRpbWVudG8gcHJvc3BldHRpY28gZG92dXRvIGEgelxyXG4gICAgICBjb25zdCB6ID0gTWF0aC5taW4odG9wICsgMSwgdGhpcy5wZXJzcGVjdGl2ZSAvIDIpO1xyXG4gICAgICBjb25zdCBzY2FsZSA9IHRoaXMucGVyc3BlY3RpdmUgPyAoY3R4Lm9wZW4uc2NhbGUgKiAodGhpcy5wZXJzcGVjdGl2ZSAtIHopKSAvIHRoaXMucGVyc3BlY3RpdmUgOiBjdHgub3Blbi5zY2FsZTtcclxuICAgICAgY29uc3QgdGFyZ2V0ID0geyAuLi5CQVNFX1BPU0UsIHosIHNjYWxlIH07XHJcbiAgICAgIHBvc2VzW2N0eC5vcGVuLmVsZW1lbnRdID0gbWl4UG9zZShwb3Nlc1tjdHgub3Blbi5lbGVtZW50XSwgdGFyZ2V0LCBwcm9ncmVzcyk7XHJcbiAgICB9XHJcblxyXG4gICAgcG9zZXMuZm9yRWFjaCgocG9zZSwgZWxlbWVudCkgPT4gYXBwbHlQb3NlKHRoaXMuZWxlbWVudHNbZWxlbWVudF0sIHBvc2UpKTtcclxuICB9O1xyXG5cclxuICAvKiogRGlzdGFuemEgZGVsbGEgY2FtZXJhIChwZXJzcGVjdGl2ZSBjYWxjb2xhdGEgZGVsbGEgc2NlbmEsIGluIHB4KS4gKi9cclxuICByZWFkUGVyc3BlY3RpdmUoKSB7XHJcbiAgICByZXR1cm4gcGFyc2VGbG9hdChnZXRDb21wdXRlZFN0eWxlKHRoaXMuc3RhZ2UpLnBlcnNwZWN0aXZlKSB8fCAwO1xyXG4gIH1cclxuXHJcbiAgc3RhdGUoKSB7XHJcbiAgICByZXR1cm4geyB1OiB0aGlzLnUuZ2V0KCksIHY6IHRoaXMudi5nZXQoKSB9O1xyXG4gIH1cclxuXHJcbiAgLyoqXHJcbiAgICogU3RhdG8gYSBmaW5lIG1vdmltZW50byAoZGVzdGluYXppb25lIGRlbGxlIG1vbGxlIGluIGNvcnNvKS4gTGEgbmF2aWdhemlvbmUgcGFydGUgZGEgcXVpIGUgbm9uIGRhbGxhXHJcbiAgICogcG9zaXppb25lIGludGVybWVkaWE6IGEgZmluZSBtb2xsYSBsbyBzdGF0byDDqCBhbmNvcmEgYSB1biBzb2ZmaW8gZGFsbGEgZGVzdGluYXppb25lLCBlIG5lbGxhIHBpbGEgY29uXHJcbiAgICogY2ljbG8gbCdlbGVtZW50byBwcmVjZWRlbnRlIHN0YSBwcm9wcmlvIHN1bCBwdW50byBkaSBnaXVuemlvbmUgKHdyYXBTdGFydCAtMSkuIFBhcnRlbmRvIGRhbGxhIHBvc2l6aW9uZVxyXG4gICAqIGludGVybWVkaWEgXCJwcmVjZWRlbnRlXCIgcG90ZXZhIHJpc3VsdGFyZSBkYWxsJ2FsdHJvIGxhdG8gZSBmYXJlIGlsIGdpcm8gbHVuZ287IGNvc8OsIGlub2x0cmUgcGnDuSBjbGljXHJcbiAgICogcmFwaWRpIHNpIHNvbW1hbm8gaW52ZWNlIGRpIHJpcGFydGlyZSBkYSBtZXTDoCBhbmltYXppb25lLlxyXG4gICAqL1xyXG4gIHRhcmdldFN0YXRlKCkge1xyXG4gICAgcmV0dXJuIHsgdTogdGhpcy51LmdldFRhcmdldCgpLCB2OiB0aGlzLnYuZ2V0VGFyZ2V0KCkgfTtcclxuICB9XHJcblxyXG4gIGl0ZW1PZihlbGVtZW50KSB7XHJcbiAgICByZXR1cm4gdGhpcy5hcnJhbmdlbWVudC5pdGVtT2YoZWxlbWVudCwgdGhpcy5jdHgpO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIE5hdmlnYXppb25lICovXHJcblxyXG4gIGFuaW1hdGVUbyh0YXJnZXQpIHtcclxuICAgIGNvbnN0IHBhaXJzID0gW1xyXG4gICAgICBbdGhpcy51LCB0YXJnZXQudV0sXHJcbiAgICAgIFt0aGlzLnYsIHRhcmdldC52ID8/IHRoaXMudi5nZXQoKV0sXHJcbiAgICBdO1xyXG4gICAgZm9yIChjb25zdCBbdmFsdWUsIHRvXSBvZiBwYWlycykge1xyXG4gICAgICBpZiAocmVkdWNlZE1vdGlvbi5tYXRjaGVzKSB2YWx1ZS5qdW1wKHRvKTtcclxuICAgICAgZWxzZSB2YWx1ZS5hbmltYXRlVG8odG8sIFNQUklORyk7XHJcbiAgICB9XHJcbiAgfVxyXG5cclxuICBnb1RvKGluZGV4LCBlbGVtZW50KSB7XHJcbiAgICB0aGlzLnNldEZvY3VzKGluZGV4KTtcclxuICAgIHRoaXMuYW5pbWF0ZVRvKHRoaXMuYXJyYW5nZW1lbnQuc3RhdGVGb3IoaW5kZXgsIHRoaXMudGFyZ2V0U3RhdGUoKSwgdGhpcy5jdHgsIGVsZW1lbnQpKTtcclxuICB9XHJcblxyXG4gIHN0ZXAoZGVsdGEpIHtcclxuICAgIGlmICghdGhpcy5jdHggfHwgdGhpcy5pc09wZW4pIHJldHVybjtcclxuICAgIGNvbnN0IGluZGV4ID0gbm9ybWFsaXplSW5kZXgodGhpcy5mb2N1c0luZGV4ICsgZGVsdGEsIHRoaXMuY3R4LmNvdW50LCB0aGlzLmFycmFuZ2VtZW50Lmxvb3BzKHRoaXMuY3R4KSk7XHJcbiAgICBjb25zdCBrZXlib2FyZEZvY3VzID0gZG9jdW1lbnQuYWN0aXZlRWxlbWVudD8uY2xvc2VzdCgnW2RhdGEtZ2FsbGVyeS1jb250cm9sXScpO1xyXG4gICAgdGhpcy5nb1RvKGluZGV4KTtcclxuICAgIC8vIE5hdmlnYXppb25lIGRhIHRhc3RpZXJhIHN1IHVuIGVsZW1lbnRvOiBpbCBmb2N1cyBzZWd1ZSBsJ2VsZW1lbnRvIGluIHByaW1vIHBpYW5vXHJcbiAgICBpZiAoa2V5Ym9hcmRGb2N1cyAmJiB0aGlzLmNvbnRhaW5zKGtleWJvYXJkRm9jdXMpKSB0aGlzLmNvbnRyb2xPZihpbmRleCk/LmZvY3VzKHsgcHJldmVudFNjcm9sbDogdHJ1ZSB9KTtcclxuICB9XHJcblxyXG4gIC8qKiBBbGxpbmVhIGwnZWxlbWVudG8gcGnDuSB2aWNpbm8gZG9wbyB0cmFzY2luYW1lbnRvIG8gc2NvcnJpbWVudG8sIHByb3NlZ3VlbmRvIGNvbiBsJ2luZXJ6aWEuICovXHJcbiAgc2V0dGxlKHZlbG9jaXR5KSB7XHJcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmFycmFuZ2VtZW50LnJlbGVhc2UodGhpcy5zdGF0ZSgpLCB2ZWxvY2l0eSwgdGhpcy5jdHgpO1xyXG4gICAgdGhpcy5zZXRGb2N1cyh0aGlzLmFycmFuZ2VtZW50LmZvY3VzT2YodGFyZ2V0LCB0aGlzLmN0eCkpO1xyXG4gICAgdGhpcy5hbmltYXRlVG8odGFyZ2V0KTtcclxuICB9XHJcblxyXG4gIGNvbnRyb2xPZihpbmRleCkge1xyXG4gICAgcmV0dXJuIHRoaXMuaXRlbXNbaW5kZXhdPy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1nYWxsZXJ5LWNvbnRyb2xdJyk7XHJcbiAgfVxyXG5cclxuICBzZXRGb2N1cyhpbmRleCwgYW5ub3VuY2UgPSB0cnVlKSB7XHJcbiAgICB0aGlzLmZvY3VzSW5kZXggPSBpbmRleDtcclxuICAgIC8vIERhIHRhc3RpZXJhIHNpIHJhZ2dpdW5nZSBzb2xvIGwnZWxlbWVudG8gaW4gcHJpbW8gcGlhbm86IGlsIHN1byBjb250cm9sbG8gcHJpbmNpcGFsZSBlLCBuZWxsZVxyXG4gICAgLy8gY2FyZCBwcm9kb3R0bywgYW5jaGUgbGluayBkZWwgdGl0b2xvIGUgY29sb3JpIChjaGUgdG9ybmFubyBhbCBsb3JvIG9yZGluZSBuYXR1cmFsZSlcclxuICAgIHRoaXMuaXRlbXMuZm9yRWFjaCgoaXRlbSwgaSkgPT4ge1xyXG4gICAgICBjb25zdCBhY3RpdmUgPSBpID09PSBpbmRleDtcclxuICAgICAgaXRlbS50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtYWN0aXZlJywgYWN0aXZlKTtcclxuICAgICAgaXRlbS5xdWVyeVNlbGVjdG9yQWxsKEZPQ1VTQUJMRSkuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xyXG4gICAgICAgIGlmIChlbGVtZW50Lm1hdGNoZXMoJ1tkYXRhLWdhbGxlcnktY29udHJvbF0nKSkgZWxlbWVudC50YWJJbmRleCA9IGFjdGl2ZSA/IDAgOiAtMTtcclxuICAgICAgICBlbHNlIGlmIChhY3RpdmUpIGVsZW1lbnQucmVtb3ZlQXR0cmlidXRlKCd0YWJpbmRleCcpO1xyXG4gICAgICAgIGVsc2UgZWxlbWVudC50YWJJbmRleCA9IC0xO1xyXG4gICAgICB9KTtcclxuICAgIH0pO1xyXG4gICAgdGhpcy51cGRhdGVTdGF0dXMoYW5ub3VuY2UpO1xyXG4gICAgdGhpcy51cGRhdGVWaWRlb3MoKTtcclxuICB9XHJcblxyXG4gIHVwZGF0ZVN0YXR1cyhhbm5vdW5jZSkge1xyXG4gICAgY29uc3QgaXRlbSA9IHRoaXMuaXRlbXNbdGhpcy5mb2N1c0luZGV4XTtcclxuICAgIGNvbnN0IHBvc2l0aW9uID0gdGhpcy5kYXRhc2V0LnBvc2l0aW9uVGVtcGxhdGVcclxuICAgICAgLnJlcGxhY2UoJ1tjdXJyZW50XScsIHRoaXMuZm9jdXNJbmRleCArIDEpXHJcbiAgICAgIC5yZXBsYWNlKCdbdG90YWxdJywgdGhpcy5pdGVtcy5sZW5ndGgpO1xyXG4gICAgY29uc3QgY2FwdGlvbiA9IGl0ZW0uZGF0YXNldC5jYXB0aW9uID8/ICcnO1xyXG5cclxuICAgIGlmICh0aGlzLmNvdW50ZXIpIHRoaXMuY291bnRlci50ZXh0Q29udGVudCA9IHBvc2l0aW9uO1xyXG4gICAgaWYgKHRoaXMuY2FwdGlvbikge1xyXG4gICAgICB0aGlzLmNhcHRpb24udGV4dENvbnRlbnQgPSBjYXB0aW9uO1xyXG4gICAgICB0aGlzLmNhcHRpb24uaGlkZGVuID0gIWNhcHRpb247XHJcbiAgICB9XHJcbiAgICBpZiAodGhpcy5saW5rKSB7XHJcbiAgICAgIGNvbnN0IGhyZWYgPSBpdGVtLmRhdGFzZXQubGluaztcclxuICAgICAgdGhpcy5saW5rLmhpZGRlbiA9ICFocmVmO1xyXG4gICAgICBpZiAoaHJlZikge1xyXG4gICAgICAgIHRoaXMubGluay5ocmVmID0gaHJlZjtcclxuICAgICAgICB0aGlzLmxpbmsudGV4dENvbnRlbnQgPSBpdGVtLmRhdGFzZXQubGlua0xhYmVsIHx8IHRoaXMubGluay5kYXRhc2V0LmRlZmF1bHRMYWJlbDtcclxuICAgICAgfVxyXG4gICAgfVxyXG4gICAgLy8gQW5udW5jaW8gcGVyIGkgbGV0dG9yaSBkaSBzY2hlcm1vIHNvbG8gcXVhbmRvIGxvIHNwb3N0YW1lbnRvIHNpIMOoIGZlcm1hdG9cclxuICAgIC8vIChkYXRhLWxhYmVsOiBkaWRhc2NhbGlhLCB0ZXN0byBhbHRlcm5hdGl2byBvIG5vbWUgZGVsIHByb2RvdHRvKVxyXG4gICAgaWYgKGFubm91bmNlICYmIHRoaXMuc3RhdHVzKSB7XHJcbiAgICAgIGNvbnN0IGxhYmVsID0gaXRlbS5kYXRhc2V0LmxhYmVsIHx8IGNhcHRpb247XHJcbiAgICAgIGNsZWFyVGltZW91dCh0aGlzLnN0YXR1c1RpbWVyKTtcclxuICAgICAgdGhpcy5zdGF0dXNUaW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xyXG4gICAgICAgIHRoaXMuc3RhdHVzLnRleHRDb250ZW50ID0gbGFiZWwgPyBgJHtwb3NpdGlvbn06ICR7bGFiZWx9YCA6IHBvc2l0aW9uO1xyXG4gICAgICB9LCAzMDApO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgc2V0VmlkZW9zUGF1c2VkKHBhdXNlZCkge1xyXG4gICAgdGhpcy52aWRlb3NQYXVzZWQgPSBwYXVzZWQ7XHJcbiAgICB0aGlzLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS12aWRlb3MtcGF1c2VkJywgcGF1c2VkKTtcclxuICAgIGlmICh0aGlzLnZpZGVvVG9nZ2xlKSB7XHJcbiAgICAgIHRoaXMudmlkZW9Ub2dnbGUuc2V0QXR0cmlidXRlKFxyXG4gICAgICAgICdhcmlhLWxhYmVsJyxcclxuICAgICAgICBwYXVzZWQgPyB0aGlzLnZpZGVvVG9nZ2xlLmRhdGFzZXQubGFiZWxQbGF5IDogdGhpcy52aWRlb1RvZ2dsZS5kYXRhc2V0LmxhYmVsUGF1c2UsXHJcbiAgICAgICk7XHJcbiAgICB9XHJcbiAgfVxyXG5cclxuICB1cGRhdGVWaWRlb3MoKSB7XHJcbiAgICAvLyBJbCBwdWxzYW50ZSBwYXVzYS9yaXByb2R1emlvbmUgY29tcGFyZSBxdWFuZG8gbCdlbGVtZW50byBpbiBwcmltbyBwaWFubyDDqCB1biB2aWRlb1xyXG4gICAgaWYgKHRoaXMudmlkZW9Ub2dnbGUpIHRoaXMudmlkZW9Ub2dnbGUuaGlkZGVuID0gIXRoaXMudmlkZW9zPy5bdGhpcy5mb2N1c0luZGV4XTtcclxuICAgIHRoaXMudmlkZW9zPy5mb3JFYWNoKCh2aWRlbywgaW5kZXgpID0+IHtcclxuICAgICAgaWYgKCF2aWRlbykgcmV0dXJuO1xyXG4gICAgICBjb25zdCBvcGVuZWQgPSB0aGlzLmlzT3BlbiAmJiB0aGlzLml0ZW1PZih0aGlzLm9wZW5FbGVtZW50KSA9PT0gaW5kZXg7XHJcbiAgICAgIHZpZGVvLmNvbnRyb2xzID0gb3BlbmVkO1xyXG4gICAgICBpZiAodGhpcy5pblZpZXcgJiYgaW5kZXggPT09IHRoaXMuZm9jdXNJbmRleCAmJiAhdGhpcy52aWRlb3NQYXVzZWQpIHZpZGVvLnBsYXkoKS5jYXRjaCgoKSA9PiB7fSk7XHJcbiAgICAgIGVsc2UgaWYgKCFvcGVuZWQpIHZpZGVvLnBhdXNlKCk7XHJcbiAgICB9KTtcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBBcGVydHVyYSBlbGVtZW50byAqL1xyXG5cclxuICBvcGVuKGVsZW1lbnQpIHtcclxuICAgIGlmICghdGhpcy5jb25maWcub3BlbiB8fCB0aGlzLmlzT3BlbikgcmV0dXJuO1xyXG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0LCBzdGFnZVdpZHRoLCBzdGFnZUhlaWdodCwgcm9vbSB9ID0gdGhpcy5jdHg7XHJcbiAgICAvLyBMZXR0YSBxdWksIHByaW1hIGRpIG9nbmkgc2NyaXR0dXJhIGRlbGwnYXBlcnR1cmEgKHN0aWxpIGFuY29yYSB2YWxpZGkgZGFsbCd1bHRpbW8gZm90b2dyYW1tYSlcclxuICAgIHRoaXMucGVyc3BlY3RpdmUgPz89IHRoaXMucmVhZFBlcnNwZWN0aXZlKCk7XHJcbiAgICBpZiAodGhpcy5vcGVuRWxlbWVudCAhPT0gbnVsbCAmJiB0aGlzLm9wZW5FbGVtZW50ICE9PSBlbGVtZW50KSB0aGlzLm9wZW5Qcm9ncmVzcy5qdW1wKDApO1xyXG5cclxuICAgIHRoaXMub3BlblNjYWxlID0gTWF0aC5tYXgoMSwgTWF0aC5taW4oKHN0YWdlV2lkdGggLSAyICogcm9vbSkgLyB3aWR0aCwgKHN0YWdlSGVpZ2h0IC0gMiAqIHJvb20pIC8gaGVpZ2h0KSk7XHJcbiAgICB0aGlzLm9wZW5FbGVtZW50ID0gZWxlbWVudDtcclxuICAgIHRoaXMuaXNPcGVuID0gdHJ1ZTtcclxuXHJcbiAgICBjb25zdCBvcGVuZWQgPSB0aGlzLmVsZW1lbnRzW2VsZW1lbnRdO1xyXG4gICAgb3BlbmVkLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1vcGVuZWQnLCB0cnVlKTtcclxuICAgIC8vIEltbWFnaW5lIGFiYmFzdGFuemEgZGVmaW5pdGEgYWxsYSBkaW1lbnNpb25lIGluZ3JhbmRpdGEgKHNyY3NldCBzY2VnbGllIGxhIHZhcmlhbnRlIHBpw7kgZ3JhbmRlKVxyXG4gICAgb3BlbmVkLnF1ZXJ5U2VsZWN0b3JBbGwoJ2ltZycpLmZvckVhY2goKGltZykgPT4gKGltZy5zaXplcyA9IGAke01hdGguY2VpbCh3aWR0aCAqIHRoaXMub3BlblNjYWxlKX1weGApKTtcclxuICAgIHRoaXMuZWxlbWVudHMuZm9yRWFjaCgob3RoZXIsIGUpID0+IChvdGhlci5pbmVydCA9IGUgIT09IGVsZW1lbnQpKTtcclxuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLW9wZW4nLCB0cnVlKTtcclxuICAgIGlmICh0aGlzLmNsb3NlQnV0dG9uKSB7XHJcbiAgICAgIHRoaXMuY2xvc2VCdXR0b24uaGlkZGVuID0gZmFsc2U7XHJcbiAgICAgIHRoaXMuY2xvc2VCdXR0b24uZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xyXG4gICAgfVxyXG4gICAgdGhpcy51cGRhdGVWaWRlb3MoKTtcclxuICAgIHRoaXMuYW5pbWF0ZU9wZW4oMSk7XHJcbiAgfVxyXG5cclxuICBjbG9zZSgpIHtcclxuICAgIGlmICghdGhpcy5pc09wZW4pIHJldHVybjtcclxuICAgIHRoaXMuaXNPcGVuID0gZmFsc2U7XHJcbiAgICB0aGlzLmVsZW1lbnRzW3RoaXMub3BlbkVsZW1lbnRdPy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtb3BlbmVkJyk7XHJcbiAgICB0aGlzLmVsZW1lbnRzLmZvckVhY2goKGVsZW1lbnQpID0+IChlbGVtZW50LmluZXJ0ID0gZmFsc2UpKTtcclxuICAgIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdkYXRhLW9wZW4nKTtcclxuICAgIGlmICh0aGlzLmNsb3NlQnV0dG9uKSB0aGlzLmNsb3NlQnV0dG9uLmhpZGRlbiA9IHRydWU7XHJcbiAgICB0aGlzLmNvbnRyb2xPZih0aGlzLmZvY3VzSW5kZXgpPy5mb2N1cyh7IHByZXZlbnRTY3JvbGw6IHRydWUgfSk7XHJcbiAgICB0aGlzLnVwZGF0ZVZpZGVvcygpO1xyXG4gICAgdGhpcy5hbmltYXRlT3BlbigwKS50aGVuKCgpID0+IHtcclxuICAgICAgaWYgKHRoaXMuaXNPcGVuKSByZXR1cm47XHJcbiAgICAgIHRoaXMub3BlbkVsZW1lbnQgPSBudWxsO1xyXG4gICAgICB0aGlzLnJlcXVlc3RSZW5kZXIoKTtcclxuICAgIH0pO1xyXG4gIH1cclxuXHJcbiAgYW5pbWF0ZU9wZW4odG8pIHtcclxuICAgIGlmIChyZWR1Y2VkTW90aW9uLm1hdGNoZXMpIHtcclxuICAgICAgdGhpcy5vcGVuUHJvZ3Jlc3MuanVtcCh0byk7XHJcbiAgICAgIHJldHVybiBQcm9taXNlLnJlc29sdmUoKTtcclxuICAgIH1cclxuICAgIHJldHVybiB0aGlzLm9wZW5Qcm9ncmVzcy5hbmltYXRlVG8odG8sIE9QRU5fU1BSSU5HKTtcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEV2ZW50aSAqL1xyXG5cclxuICBvblBvaW50ZXJEb3duID0gKGV2ZW50KSA9PiB7XHJcbiAgICBpZiAodGhpcy5pc09wZW4gfHwgIXRoaXMuY3R4IHx8IGV2ZW50LmJ1dHRvbiAhPT0gMCB8fCB0aGlzLml0ZW1zLmxlbmd0aCA8IDIpIHJldHVybjtcclxuICAgIHRoaXMucG9pbnRlciA9IHsgaWQ6IGV2ZW50LnBvaW50ZXJJZCwgeDogZXZlbnQuY2xpZW50WCwgeTogZXZlbnQuY2xpZW50WSwgbW92ZWQ6IGZhbHNlIH07XHJcbiAgfTtcclxuXHJcbiAgb25Qb2ludGVyTW92ZSA9IChldmVudCkgPT4ge1xyXG4gICAgY29uc3QgcG9pbnRlciA9IHRoaXMucG9pbnRlcjtcclxuICAgIGlmICghcG9pbnRlciB8fCBldmVudC5wb2ludGVySWQgIT09IHBvaW50ZXIuaWQpIHJldHVybjtcclxuXHJcbiAgICBpZiAoIXBvaW50ZXIubW92ZWQpIHtcclxuICAgICAgaWYgKE1hdGguaHlwb3QoZXZlbnQuY2xpZW50WCAtIHBvaW50ZXIueCwgZXZlbnQuY2xpZW50WSAtIHBvaW50ZXIueSkgPCBEUkFHX1RIUkVTSE9MRCkgcmV0dXJuO1xyXG4gICAgICAvLyBJbml6aW8gZGVsIHRyYXNjaW5hbWVudG86IGZlcm1hIGxlIG1vbGxlIGUgcmlwYXJ0ZSBkYWxsYSBwb3NpemlvbmUgYXR0dWFsZVxyXG4gICAgICBwb2ludGVyLm1vdmVkID0gdHJ1ZTtcclxuICAgICAgcG9pbnRlci54ID0gZXZlbnQuY2xpZW50WDtcclxuICAgICAgcG9pbnRlci55ID0gZXZlbnQuY2xpZW50WTtcclxuICAgICAgcG9pbnRlci5zdGFydCA9IHRoaXMuc3RhdGUoKTtcclxuICAgICAgdGhpcy51LnN0b3AoKTtcclxuICAgICAgdGhpcy52LnN0b3AoKTtcclxuICAgICAgdGhpcy5zdGFnZS5zZXRQb2ludGVyQ2FwdHVyZShwb2ludGVyLmlkKTtcclxuICAgICAgdGhpcy50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtZHJhZ2dpbmcnLCB0cnVlKTtcclxuICAgIH1cclxuXHJcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5hcnJhbmdlbWVudC5kcmFnKHBvaW50ZXIuc3RhcnQsIGV2ZW50LmNsaWVudFggLSBwb2ludGVyLngsIGV2ZW50LmNsaWVudFkgLSBwb2ludGVyLnksIHRoaXMuY3R4KTtcclxuICAgIHRoaXMudS5zZXQobmV4dC51KTtcclxuICAgIGlmIChuZXh0LnYgIT09IHVuZGVmaW5lZCkgdGhpcy52LnNldChuZXh0LnYpO1xyXG4gIH07XHJcblxyXG4gIG9uUG9pbnRlclVwID0gKGV2ZW50KSA9PiB7XHJcbiAgICBjb25zdCBwb2ludGVyID0gdGhpcy5wb2ludGVyO1xyXG4gICAgaWYgKCFwb2ludGVyIHx8IGV2ZW50LnBvaW50ZXJJZCAhPT0gcG9pbnRlci5pZCkgcmV0dXJuO1xyXG4gICAgdGhpcy5wb2ludGVyID0gbnVsbDtcclxuICAgIGlmICghcG9pbnRlci5tb3ZlZCkgcmV0dXJuO1xyXG5cclxuICAgIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWRyYWdnaW5nJyk7XHJcbiAgICAvLyBJbCBjbGljIGNoZSBzZWd1ZSBpbCByaWxhc2NpbyBub24gZGV2ZSBhcHJpcmUgbsOpIHNlZ3VpcmUgbGlua1xyXG4gICAgdGhpcy5zdXBwcmVzc0NsaWNrID0gdHJ1ZTtcclxuICAgIHNldFRpbWVvdXQoKCkgPT4gKHRoaXMuc3VwcHJlc3NDbGljayA9IGZhbHNlKSwgMCk7XHJcbiAgICBjb25zdCB2ZWxvY2l0eSA9IHJlZHVjZWRNb3Rpb24ubWF0Y2hlcyA/IHsgdTogMCwgdjogMCB9IDogeyB1OiB0aGlzLnUuZ2V0VmVsb2NpdHkoKSwgdjogdGhpcy52LmdldFZlbG9jaXR5KCkgfTtcclxuICAgIHRoaXMuc2V0dGxlKHZlbG9jaXR5KTtcclxuICB9O1xyXG5cclxuICAvKiogU29sbyBsbyBzY29ycmltZW50byBvcml6em9udGFsZSAodHJhY2twYWQsIHNoaWZ0ICsgcm90ZWxsYSk6IHF1ZWxsbyB2ZXJ0aWNhbGUgcmVzdGEgYWxsYSBwYWdpbmEuICovXHJcbiAgb25XaGVlbCA9IChldmVudCkgPT4ge1xyXG4gICAgaWYgKHRoaXMuaXNPcGVuIHx8ICF0aGlzLmN0eCB8fCBNYXRoLmFicyhldmVudC5kZWx0YVgpIDw9IE1hdGguYWJzKGV2ZW50LmRlbHRhWSkpIHJldHVybjtcclxuICAgIGNvbnN0IGRlbHRhID0gZXZlbnQuZGVsdGFNb2RlID09PSAxID8gZXZlbnQuZGVsdGFYICogMTYgOiBldmVudC5kZWx0YVg7XHJcbiAgICBjb25zdCBjdXJyZW50ID0gdGhpcy5zdGF0ZSgpO1xyXG4gICAgY29uc3QgbmV4dCA9IHRoaXMuYXJyYW5nZW1lbnQuZHJhZyhjdXJyZW50LCAtZGVsdGEsIDAsIHRoaXMuY3R4KTtcclxuICAgIGlmIChuZXh0LnUgPT09IGN1cnJlbnQudSAmJiAobmV4dC52ID8/IGN1cnJlbnQudikgPT09IGN1cnJlbnQudikgcmV0dXJuO1xyXG5cclxuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICB0aGlzLnUuc3RvcCgpO1xyXG4gICAgdGhpcy52LnN0b3AoKTtcclxuICAgIHRoaXMudS5zZXQobmV4dC51KTtcclxuICAgIGlmIChuZXh0LnYgIT09IHVuZGVmaW5lZCkgdGhpcy52LnNldChuZXh0LnYpO1xyXG4gICAgY2xlYXJUaW1lb3V0KHRoaXMud2hlZWxUaW1lcik7XHJcbiAgICB0aGlzLndoZWVsVGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHRoaXMuc2V0dGxlKHsgdTogMCwgdjogMCB9KSwgV0hFRUxfU0VUVExFKTtcclxuICB9O1xyXG5cclxuICBvbkNsaWNrQ2FwdHVyZSA9IChldmVudCkgPT4ge1xyXG4gICAgaWYgKCF0aGlzLnN1cHByZXNzQ2xpY2spIHJldHVybjtcclxuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICBldmVudC5zdG9wUHJvcGFnYXRpb24oKTtcclxuICB9O1xyXG5cclxuICBvbkNsaWNrID0gKGV2ZW50KSA9PiB7XHJcbiAgICBjb25zdCB0YXJnZXQgPSBldmVudC50YXJnZXQ7XHJcbiAgICBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktdmlkZW8tdG9nZ2xlXScpKSB7XHJcbiAgICAgIHRoaXMuc2V0VmlkZW9zUGF1c2VkKCF0aGlzLnZpZGVvc1BhdXNlZCk7XHJcbiAgICAgIHJldHVybiB0aGlzLnVwZGF0ZVZpZGVvcygpO1xyXG4gICAgfVxyXG4gICAgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LXByZXZdJykpIHJldHVybiB0aGlzLnN0ZXAoLTEpO1xyXG4gICAgaWYgKHRhcmdldC5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LW5leHRdJykpIHJldHVybiB0aGlzLnN0ZXAoMSk7XHJcbiAgICBpZiAodGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktY2xvc2VdJykpIHJldHVybiB0aGlzLmNsb3NlKCk7XHJcbiAgICBpZiAoIXRoaXMuY3R4KSByZXR1cm47XHJcblxyXG4gICAgY29uc3QgaXRlbSA9IHRhcmdldC5jbG9zZXN0KCdbZGF0YS1nYWxsZXJ5LWl0ZW1dJyk7XHJcbiAgICBjb25zdCBlbGVtZW50ID0gaXRlbSA/IHRoaXMuZWxlbWVudHMuaW5kZXhPZihpdGVtKSA6IC0xO1xyXG5cclxuICAgIGlmICh0aGlzLmlzT3Blbikge1xyXG4gICAgICAvLyBDbGljIHN1bGxhIHNjZW5hIGZ1b3JpIGRhbGwnZWxlbWVudG8gYXBlcnRvOiBjaGl1ZGVcclxuICAgICAgaWYgKHRoaXMuc3RhZ2UuY29udGFpbnModGFyZ2V0KSAmJiBlbGVtZW50ICE9PSB0aGlzLm9wZW5FbGVtZW50KSB0aGlzLmNsb3NlKCk7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuICAgIGlmIChlbGVtZW50IDwgMCkgcmV0dXJuO1xyXG5cclxuICAgIGNvbnN0IGluZGV4ID0gdGhpcy5pdGVtT2YoZWxlbWVudCk7XHJcbiAgICBpZiAoaW5kZXggIT09IHRoaXMuZm9jdXNJbmRleCkge1xyXG4gICAgICAvLyBJbCBwcmltbyBjbGljIHN1IHVuIGVsZW1lbnRvIGxhdGVyYWxlIGxvIHBvcnRhIGluIHByaW1vIHBpYW5vIChhbmNoZSBzZSDDqCB1biBsaW5rKVxyXG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICB0aGlzLmdvVG8oaW5kZXgsIGVsZW1lbnQpO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcbiAgICBjb25zdCBxdWlja1ZpZXdUcmlnZ2VyID0gdGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLXF1aWNrLXZpZXctdXJsXScpO1xyXG4gICAgaWYgKHF1aWNrVmlld1RyaWdnZXIpIHtcclxuICAgICAgLy8gQ2FyZCBwcm9kb3R0bzogYW50ZXByaW1hIHJhcGlkYSBjaGUgcGFydGUgZGFsbGEgY2FyZCBjbGljY2F0YSAoYW5jaGUgdW5hIGNvcGlhIGRlbGxhIGdyaWdsaWEpXHJcbiAgICAgIHRoaXMucXVpY2tWaWV3Py5zaG93KHtcclxuICAgICAgICB1cmw6IHF1aWNrVmlld1RyaWdnZXIuZGF0YXNldC5xdWlja1ZpZXdVcmwsXHJcbiAgICAgICAgb3JpZ2luOiBpdGVtLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcmQtbWVkaWFdJyksXHJcbiAgICAgICAgbGFiZWw6IHF1aWNrVmlld1RyaWdnZXIuZ2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJyksXHJcbiAgICAgIH0pO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcbiAgICBpZiAodGhpcy5jb25maWcub3BlbiAmJiB0YXJnZXQuY2xvc2VzdCgnYnV0dG9uW2RhdGEtZ2FsbGVyeS1jb250cm9sXScpKSB7XHJcbiAgICAgIC8vIE5lbGxhIGdyaWdsaWEgcmlwZXR1dGEgYXByZSBsYSBjb3BpYSBwacO5IHZpY2luYSBhbCBjZW50cm8sIG5vbiBwZXIgZm9yemEgbCdvcmlnaW5hbGVcclxuICAgICAgY29uc3QgbmVhcmVzdCA9IHRoaXMuYXJyYW5nZW1lbnQubmVhcmVzdEVsZW1lbnQoaW5kZXgsIHRoaXMuc3RhdGUoKSwgdGhpcy5jdHgpO1xyXG4gICAgICB0aGlzLm9wZW4oaXRlbSA9PT0gdGhpcy5pdGVtc1tpbmRleF0gPyBuZWFyZXN0IDogZWxlbWVudCk7XHJcbiAgICB9XHJcbiAgfTtcclxuXHJcbiAgb25LZXlEb3duID0gKGV2ZW50KSA9PiB7XHJcbiAgICBpZiAoZXZlbnQua2V5ID09PSAnRXNjYXBlJyAmJiB0aGlzLmlzT3Blbikge1xyXG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICB0aGlzLmNsb3NlKCk7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuICAgIGlmICh0aGlzLmlzT3BlbiB8fCAhdGhpcy5jdHggfHwgZXZlbnQuYWx0S2V5IHx8IGV2ZW50LmN0cmxLZXkgfHwgZXZlbnQubWV0YUtleSkgcmV0dXJuO1xyXG4gICAgLy8gRnJlY2NlIHN1aSBjYW1waSAoZXMuIGNvbG9yaSBkZWxsZSBjYXJkIHByb2RvdHRvKTogcmVzdGFubyBhbCBjYW1wb1xyXG4gICAgaWYgKGV2ZW50LnRhcmdldC5jbG9zZXN0KCdpbnB1dCwgc2VsZWN0LCB0ZXh0YXJlYScpKSByZXR1cm47XHJcblxyXG4gICAgY29uc3QgbG9vcHMgPSB0aGlzLmFycmFuZ2VtZW50Lmxvb3BzKHRoaXMuY3R4KTtcclxuICAgIGlmICghbG9vcHMgJiYgKGV2ZW50LmtleSA9PT0gJ0hvbWUnIHx8IGV2ZW50LmtleSA9PT0gJ0VuZCcpKSB7XHJcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgIHRoaXMuc3RlcCgoZXZlbnQua2V5ID09PSAnSG9tZScgPyAwIDogdGhpcy5jdHguY291bnQgLSAxKSAtIHRoaXMuZm9jdXNJbmRleCk7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuICAgIGNvbnN0IGRlbHRhID0gdGhpcy5hcnJhbmdlbWVudC5rZXlzKHRoaXMuY3R4KVtldmVudC5rZXldO1xyXG4gICAgaWYgKCFkZWx0YSkgcmV0dXJuO1xyXG4gICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcclxuICAgIHRoaXMuc3RlcChkZWx0YSk7XHJcbiAgfTtcclxuXHJcbiAgLyoqIDxxdWljay12aWV3PiBkZWxsYSBzZWN0aW9uLCBxdWFuZG8gZGVmaW5pdG8gKHF1aWNrLXZpZXcuanMgc2kgY2FyaWNhIGEgcGFydGUpLiAqL1xyXG4gIGdldCBxdWlja1ZpZXcoKSB7XHJcbiAgICBjb25zdCBlbGVtZW50ID0gdGhpcy5kYXRhc2V0LnF1aWNrVmlldyAmJiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCh0aGlzLmRhdGFzZXQucXVpY2tWaWV3KTtcclxuICAgIHJldHVybiBlbGVtZW50ICYmIHR5cGVvZiBlbGVtZW50LnNob3cgPT09ICdmdW5jdGlvbicgPyBlbGVtZW50IDogbnVsbDtcclxuICB9XHJcblxyXG4gIC8qKiBQdW50YXRvcmUgbyBmb2N1cyBzdWxsYSBjYXJkIHByb2RvdHRvIGluIHByaW1vIHBpYW5vOiBpbCBjb250ZW51dG8gZGVsbCdhbnRlcHJpbWEgcGFydGUgaW4gYW50aWNpcG8uICovXHJcbiAgb25JbnRlbnQgPSAoZXZlbnQpID0+IHtcclxuICAgIGNvbnN0IHRyaWdnZXIgPSBldmVudC50YXJnZXQuY2xvc2VzdD8uKCdbZGF0YS1xdWljay12aWV3LXVybF0nKTtcclxuICAgIGlmICghdHJpZ2dlciB8fCB0aGlzLnBvaW50ZXI/Lm1vdmVkIHx8ICF0aGlzLmN0eCkgcmV0dXJuO1xyXG4gICAgY29uc3QgZWxlbWVudCA9IHRoaXMuZWxlbWVudHMuaW5kZXhPZih0cmlnZ2VyLmNsb3Nlc3QoJ1tkYXRhLWdhbGxlcnktaXRlbV0nKSk7XHJcbiAgICBpZiAoZWxlbWVudCA+PSAwICYmIHRoaXMuaXRlbU9mKGVsZW1lbnQpID09PSB0aGlzLmZvY3VzSW5kZXgpIHRoaXMucXVpY2tWaWV3Py5wcmVmZXRjaCh0cmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsKTtcclxuICB9O1xyXG5cclxuICBvbkJsb2NrU2VsZWN0ID0gKGV2ZW50KSA9PiB7XHJcbiAgICBjb25zdCBpbmRleCA9IHRoaXMuaXRlbXMuZmluZEluZGV4KChpdGVtKSA9PiBpdGVtID09PSBldmVudC50YXJnZXQgfHwgaXRlbS5jb250YWlucyhldmVudC50YXJnZXQpKTtcclxuICAgIGlmIChpbmRleCA8IDApIHJldHVybjtcclxuICAgIGlmICghdGhpcy5jdHgpIHtcclxuICAgICAgdGhpcy5wZW5kaW5nQmxvY2tJbmRleCA9IGluZGV4OyAvLyBhcHBsaWNhdG8gYWxsYSBwcmltYSBtaXN1cmEgKFJlc2l6ZU9ic2VydmVyKVxyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcbiAgICB0aGlzLmNsb3NlKCk7XHJcbiAgICB0aGlzLmdvVG8oaW5kZXgpO1xyXG4gIH07XHJcbn1cclxuXHJcbmlmICghY3VzdG9tRWxlbWVudHMuZ2V0KCdhbmltYXRlZC1nYWxsZXJ5JykpIHtcclxuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ2FuaW1hdGVkLWdhbGxlcnknLCBBbmltYXRlZEdhbGxlcnkpO1xyXG59XHJcbiJdLCJmaWxlIjoiZ2FsbGVyeS5EZlIwNS04QS5qcyJ9