/*! Lenis (c) 2024 darkroom.engineering, MIT License */
import { i as frame, r as cancelFrame } from "./es.iJPt2S-F.js";
// node_modules/lenis/dist/lenis.mjs
var version = "1.3.27";
/**
* Clamp a value between a minimum and maximum value
*
* @param min Minimum value
* @param input Value to clamp
* @param max Maximum value
* @returns Clamped value
*/
function clamp(min, input, max) {
	return Math.max(min, Math.min(input, max));
}
/**
*  Linearly interpolate between two values using an amount (0 <= t <= 1)
*
* @param x First value
* @param y Second value
* @param t Amount to interpolate (0 <= t <= 1)
* @returns Interpolated value
*/
function lerp(x, y, t) {
	return (1 - t) * x + t * y;
}
/**
* Damp a value over time using a damping factor
* {@link http://www.rorydriscoll.com/2016/03/07/frame-rate-independent-damping-using-lerp/}
*
* @param x Initial value
* @param y Target value
* @param lambda Damping factor
* @param dt Time elapsed since the last update
* @returns Damped value
*/
function damp(x, y, lambda, deltaTime) {
	return lerp(x, y, 1 - Math.exp(-lambda * deltaTime));
}
/**
* Calculate the modulo of the dividend and divisor while keeping the result within the same sign as the divisor
* {@link https://anguscroll.com/just/just-modulo}
*
* @param n Dividend
* @param d Divisor
* @returns Modulo
*/
function modulo(n, d) {
	return (n % d + d) % d;
}
/**
* Animate class to handle value animations with lerping or easing
*
* @example
* const animate = new Animate()
* animate.fromTo(0, 100, { duration: 1, easing: (t) => t })
* animate.advance(0.5) // 50
*/
var Animate = class {
	isRunning = false;
	value = 0;
	from = 0;
	to = 0;
	currentTime = 0;
	lerp;
	duration;
	easing;
	onUpdate;
	/**
	* Advance the animation by the given delta time
	*
	* @param deltaTime - The time in seconds to advance the animation
	*/
	advance(deltaTime) {
		if (!this.isRunning) return;
		let completed = false;
		if (this.duration && this.easing) {
			this.currentTime += deltaTime;
			const linearProgress = clamp(0, this.currentTime / this.duration, 1);
			completed = linearProgress >= 1;
			const easedProgress = completed ? 1 : this.easing(linearProgress);
			this.value = this.from + (this.to - this.from) * easedProgress;
		} else if (this.lerp) {
			this.value = damp(this.value, this.to, this.lerp * 60, deltaTime);
			if (Math.round(this.value) === Math.round(this.to)) {
				this.value = this.to;
				completed = true;
			}
		} else {
			this.value = this.to;
			completed = true;
		}
		if (completed) this.stop();
		this.onUpdate?.(this.value, completed);
	}
	/** Stop the animation */
	stop() {
		this.isRunning = false;
	}
	/**
	* Set up the animation from a starting value to an ending value
	* with optional parameters for lerping, duration, easing, and onUpdate callback
	*
	* @param from - The starting value
	* @param to - The ending value
	* @param options - Options for the animation
	*/
	fromTo(from, to, { lerp, duration, easing, onStart, onUpdate }) {
		this.from = this.value = from;
		this.to = to;
		this.lerp = lerp;
		this.duration = duration;
		this.easing = easing;
		this.currentTime = 0;
		this.isRunning = true;
		onStart?.();
		this.onUpdate = onUpdate;
	}
};
function debounce(callback, delay) {
	let timer;
	return function(...args) {
		clearTimeout(timer);
		timer = setTimeout(() => {
			timer = void 0;
			callback.apply(this, args);
		}, delay);
	};
}
/**
* Dimensions class to handle the size of the content and wrapper
*
* @example
* const dimensions = new Dimensions(wrapper, content)
* dimensions.on('resize', (e) => {
*   console.log(e.width, e.height)
* })
*/
var Dimensions = class {
	width = 0;
	height = 0;
	scrollHeight = 0;
	scrollWidth = 0;
	debouncedResize;
	wrapperResizeObserver;
	contentResizeObserver;
	constructor(wrapper, content, { autoResize = true, debounce: debounceValue = 250 } = {}) {
		this.wrapper = wrapper;
		this.content = content;
		if (autoResize) {
			this.debouncedResize = debounce(this.resize, debounceValue);
			if (this.wrapper instanceof Window) window.addEventListener("resize", this.debouncedResize);
			else {
				this.wrapperResizeObserver = new ResizeObserver(this.debouncedResize);
				this.wrapperResizeObserver.observe(this.wrapper);
			}
			this.contentResizeObserver = new ResizeObserver(this.debouncedResize);
			this.contentResizeObserver.observe(this.content);
		}
		this.resize();
	}
	destroy() {
		this.wrapperResizeObserver?.disconnect();
		this.contentResizeObserver?.disconnect();
		if (this.wrapper === window && this.debouncedResize) window.removeEventListener("resize", this.debouncedResize);
	}
	resize = () => {
		this.onWrapperResize();
		this.onContentResize();
	};
	onWrapperResize = () => {
		if (this.wrapper instanceof Window) {
			this.width = window.innerWidth;
			this.height = window.innerHeight;
		} else {
			this.width = this.wrapper.clientWidth;
			this.height = this.wrapper.clientHeight;
		}
	};
	onContentResize = () => {
		if (this.wrapper instanceof Window) {
			this.scrollHeight = this.content.scrollHeight;
			this.scrollWidth = this.content.scrollWidth;
		} else {
			this.scrollHeight = this.wrapper.scrollHeight;
			this.scrollWidth = this.wrapper.scrollWidth;
		}
	};
	get limit() {
		return {
			x: this.scrollWidth - this.width,
			y: this.scrollHeight - this.height
		};
	}
};
/**
* Emitter class to handle events
* @example
* const emitter = new Emitter()
* emitter.on('event', (data) => {
*   console.log(data)
* })
* emitter.emit('event', 'data')
*/
var Emitter = class {
	events = {};
	/**
	* Emit an event with the given data
	* @param event Event name
	* @param args Data to pass to the event handlers
	*/
	emit(event, ...args) {
		const callbacks = this.events[event] || [];
		for (let i = 0, length = callbacks.length; i < length; i++) callbacks[i]?.(...args);
	}
	/**
	* Add a callback to the event
	* @param event Event name
	* @param cb Callback function
	* @returns Unsubscribe function
	*/
	on(event, cb) {
		if (this.events[event]) this.events[event].push(cb);
		else this.events[event] = [cb];
		return () => {
			this.events[event] = this.events[event]?.filter((i) => cb !== i);
		};
	}
	/**
	* Remove a callback from the event
	* @param event Event name
	* @param callback Callback function
	*/
	off(event, callback) {
		this.events[event] = this.events[event]?.filter((i) => callback !== i);
	}
	/**
	* Remove all event listeners and clean up
	*/
	destroy() {
		this.events = {};
	}
};
var LINE_HEIGHT = 100 / 6;
var listenerOptions = { passive: false };
function getDeltaMultiplier(deltaMode, size) {
	if (deltaMode === 1) return LINE_HEIGHT;
	if (deltaMode === 2) return size;
	return 1;
}
var VirtualScroll = class {
	touchStart = {
		x: 0,
		y: 0
	};
	lastDelta = {
		x: 0,
		y: 0
	};
	window = {
		width: 0,
		height: 0
	};
	emitter = new Emitter();
	constructor(element, options = {
		wheelMultiplier: 1,
		touchMultiplier: 1
	}) {
		this.element = element;
		this.options = options;
		window.addEventListener("resize", this.onWindowResize);
		this.onWindowResize();
		this.element.addEventListener("wheel", this.onWheel, listenerOptions);
		this.element.addEventListener("touchstart", this.onTouchStart, listenerOptions);
		this.element.addEventListener("touchmove", this.onTouchMove, listenerOptions);
		this.element.addEventListener("touchend", this.onTouchEnd, listenerOptions);
	}
	/**
	* Add an event listener for the given event and callback
	*
	* @param event Event name
	* @param callback Callback function
	*/
	on(event, callback) {
		return this.emitter.on(event, callback);
	}
	/** Remove all event listeners and clean up */
	destroy() {
		this.emitter.destroy();
		window.removeEventListener("resize", this.onWindowResize);
		this.element.removeEventListener("wheel", this.onWheel, listenerOptions);
		this.element.removeEventListener("touchstart", this.onTouchStart, listenerOptions);
		this.element.removeEventListener("touchmove", this.onTouchMove, listenerOptions);
		this.element.removeEventListener("touchend", this.onTouchEnd, listenerOptions);
	}
	/**
	* Event handler for 'touchstart' event
	*
	* @param event Touch event
	*/
	onTouchStart = (event) => {
		const { clientX, clientY } = event.targetTouches ? event.targetTouches[0] : event;
		this.touchStart.x = clientX;
		this.touchStart.y = clientY;
		this.lastDelta = {
			x: 0,
			y: 0
		};
		this.emitter.emit("scroll", {
			deltaX: 0,
			deltaY: 0,
			event
		});
	};
	/** Event handler for 'touchmove' event */
	onTouchMove = (event) => {
		const { clientX, clientY } = event.targetTouches ? event.targetTouches[0] : event;
		const deltaX = -(clientX - this.touchStart.x) * this.options.touchMultiplier;
		const deltaY = -(clientY - this.touchStart.y) * this.options.touchMultiplier;
		this.touchStart.x = clientX;
		this.touchStart.y = clientY;
		this.lastDelta = {
			x: deltaX,
			y: deltaY
		};
		this.emitter.emit("scroll", {
			deltaX,
			deltaY,
			event
		});
	};
	onTouchEnd = (event) => {
		this.emitter.emit("scroll", {
			deltaX: this.lastDelta.x,
			deltaY: this.lastDelta.y,
			event
		});
	};
	/** Event handler for 'wheel' event */
	onWheel = (event) => {
		let { deltaX, deltaY, deltaMode } = event;
		const multiplierX = getDeltaMultiplier(deltaMode, this.window.width);
		const multiplierY = getDeltaMultiplier(deltaMode, this.window.height);
		deltaX *= multiplierX;
		deltaY *= multiplierY;
		deltaX *= this.options.wheelMultiplier;
		deltaY *= this.options.wheelMultiplier;
		this.emitter.emit("scroll", {
			deltaX,
			deltaY,
			event
		});
	};
	onWindowResize = () => {
		this.window = {
			width: window.innerWidth,
			height: window.innerHeight
		};
	};
};
var defaultEasing = (t) => Math.min(1, 1.001 - 2 ** (-10 * t));
var Lenis = class {
	_isScrolling = false;
	_isStopped = false;
	_isLocked = false;
	_preventNextNativeScrollEvent = false;
	_resetVelocityTimeout = null;
	_rafId = null;
	_isDraggingSelection = false;
	reducedMotionMediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
	/**
	* Whether or not the user is touching the screen
	*/
	isTouching;
	/**
	* Whether or not the device is running iOS
	*/
	isIos;
	/**
	* The time in ms since the lenis instance was created
	*/
	time = 0;
	/**
	* User data that will be forwarded through the scroll event
	*
	* @example
	* lenis.scrollTo(100, {
	*   userData: {
	*     foo: 'bar'
	*   }
	* })
	*/
	userData = {};
	/**
	* The last velocity of the scroll
	*/
	lastVelocity = 0;
	/**
	* The current velocity of the scroll
	*/
	velocity = 0;
	/**
	* The direction of the scroll
	*/
	direction = 0;
	/**
	* The options passed to the lenis instance
	*/
	options;
	/**
	* The target scroll value
	*/
	targetScroll;
	/**
	* The animated scroll value
	*/
	animatedScroll;
	animate = new Animate();
	emitter = new Emitter();
	dimensions;
	virtualScroll;
	constructor({ wrapper = window, content = document.documentElement, eventsTarget = wrapper, smoothWheel = true, syncTouch = false, syncTouchLerp = .075, touchInertiaExponent = 1.7, duration, easing, lerp = .1, infinite = false, orientation = "vertical", gestureOrientation = orientation === "horizontal" ? "both" : "vertical", touchMultiplier = 1, wheelMultiplier = 1, autoResize = true, prevent, virtualScroll, overscroll = true, autoRaf = false, anchors = false, autoToggle = false, allowNestedScroll = false, __experimental__naiveDimensions = false, naiveDimensions = __experimental__naiveDimensions, stopInertiaOnNavigate = false, respectReducedMotion = true } = {}) {
		window.lenisVersion = version;
		if (!window.lenis) window.lenis = {};
		window.lenis.version = version;
		if (orientation === "horizontal") window.lenis.horizontal = true;
		if (syncTouch === true) window.lenis.touch = true;
		this.isIos = /(iPad|iPhone|iPod)/g.test(navigator.userAgent);
		if (!wrapper || wrapper === document.documentElement) wrapper = window;
		if (typeof duration === "number" && typeof easing !== "function") easing = defaultEasing;
		else if (typeof easing === "function" && typeof duration !== "number") duration = 1;
		this.options = {
			wrapper,
			content,
			eventsTarget,
			smoothWheel,
			syncTouch,
			syncTouchLerp,
			touchInertiaExponent,
			duration,
			easing,
			lerp,
			infinite,
			gestureOrientation,
			orientation,
			touchMultiplier,
			wheelMultiplier,
			autoResize,
			prevent,
			virtualScroll,
			overscroll,
			autoRaf,
			anchors,
			autoToggle,
			allowNestedScroll,
			naiveDimensions,
			stopInertiaOnNavigate,
			respectReducedMotion
		};
		this.dimensions = new Dimensions(wrapper, content, { autoResize });
		this.updateClassName();
		this.targetScroll = this.animatedScroll = this.actualScroll;
		this.options.wrapper.addEventListener("scroll", this.onNativeScroll);
		this.options.wrapper.addEventListener("scrollend", this.onScrollEnd, { capture: true });
		if (this.options.anchors || this.options.stopInertiaOnNavigate) this.options.wrapper.addEventListener("click", this.onClick);
		this.options.wrapper.addEventListener("pointerdown", this.onPointerDown);
		this.virtualScroll = new VirtualScroll(eventsTarget, {
			touchMultiplier,
			wheelMultiplier
		});
		this.virtualScroll.on("scroll", this.onVirtualScroll);
		if (this.options.autoToggle) {
			this.checkOverflow();
			this.rootElement.addEventListener("transitionend", this.onTransitionEnd);
		}
		if (this.options.autoRaf) this._rafId = requestAnimationFrame(this.raf);
	}
	/**
	* Destroy the lenis instance, remove all event listeners and clean up the class name
	*/
	destroy() {
		this.emitter.destroy();
		if (this._resetVelocityTimeout !== null) {
			clearTimeout(this._resetVelocityTimeout);
			this._resetVelocityTimeout = null;
		}
		this.options.wrapper.removeEventListener("scroll", this.onNativeScroll);
		this.options.wrapper.removeEventListener("scrollend", this.onScrollEnd, { capture: true });
		this.options.wrapper.removeEventListener("pointerdown", this.onPointerDown);
		if (this.options.anchors || this.options.stopInertiaOnNavigate) this.options.wrapper.removeEventListener("click", this.onClick);
		this.virtualScroll.destroy();
		this.dimensions.destroy();
		this.cleanUpClassName();
		if (this._rafId) cancelAnimationFrame(this._rafId);
	}
	on(event, callback) {
		return this.emitter.on(event, callback);
	}
	off(event, callback) {
		return this.emitter.off(event, callback);
	}
	onScrollEnd = (e) => {
		if (!(e instanceof CustomEvent)) {
			if (this.isScrolling === "smooth" || this.isScrolling === false) e.stopPropagation();
		}
	};
	dispatchScrollendEvent = () => {
		this.options.wrapper.dispatchEvent(new CustomEvent("scrollend", {
			bubbles: this.options.wrapper === window,
			detail: { lenisScrollEnd: true }
		}));
	};
	get overflow() {
		const property = this.isHorizontal ? "overflow-x" : "overflow-y";
		return getComputedStyle(this.rootElement)[property];
	}
	checkOverflow() {
		if (["hidden", "clip"].includes(this.overflow)) this.internalStop();
		else this.internalStart();
	}
	onTransitionEnd = (event) => {
		if (event.propertyName?.includes("overflow") && event.target === this.rootElement) this.checkOverflow();
	};
	setScroll(scroll) {
		if (this.isHorizontal) this.options.wrapper.scrollTo({
			left: scroll,
			behavior: "instant"
		});
		else this.options.wrapper.scrollTo({
			top: scroll,
			behavior: "instant"
		});
	}
	onClick = (event) => {
		const linkElementsUrls = event.composedPath().filter((node) => node instanceof HTMLAnchorElement && node.href).map((element) => new URL(element.href));
		const currentUrl = new URL(window.location.href);
		if (this.options.anchors) {
			const anchorElementUrl = linkElementsUrls.find((targetUrl) => currentUrl.host === targetUrl.host && currentUrl.pathname === targetUrl.pathname && targetUrl.hash);
			if (anchorElementUrl) {
				const options = typeof this.options.anchors === "object" && this.options.anchors ? this.options.anchors : void 0;
				const target = decodeURIComponent(anchorElementUrl.hash);
				this.scrollTo(target, options);
				return;
			}
		}
		if (this.options.stopInertiaOnNavigate) {
			if (linkElementsUrls.some((targetUrl) => currentUrl.host === targetUrl.host && currentUrl.pathname !== targetUrl.pathname)) {
				this.reset();
				return;
			}
		}
	};
	onPointerDown = (event) => {
		if (event.button === 1) this.reset();
	};
	isTouchOnSelectionHandle(event) {
		const selection = window.getSelection();
		if (!selection || selection.isCollapsed || selection.rangeCount === 0) return false;
		const touch = event.targetTouches[0] ?? event.changedTouches[0];
		if (!touch) return false;
		const rects = selection.getRangeAt(0).getClientRects();
		if (rects.length === 0) return false;
		const first = rects[0];
		const last = rects[rects.length - 1];
		const HANDLE_RADIUS = 40;
		const nearStart = Math.hypot(touch.clientX - first.left, touch.clientY - first.top) <= HANDLE_RADIUS;
		const nearEnd = Math.hypot(touch.clientX - last.right, touch.clientY - last.bottom) <= HANDLE_RADIUS;
		return nearStart || nearEnd;
	}
	onVirtualScroll = (data) => {
		if (typeof this.options.virtualScroll === "function" && this.options.virtualScroll(data) === false) return;
		const { deltaX, deltaY, event } = data;
		this.emitter.emit("virtual-scroll", {
			deltaX,
			deltaY,
			event
		});
		if (event.ctrlKey) return;
		if (event.lenisStopPropagation) return;
		const isTouch = event.type.includes("touch");
		const isWheel = event.type.includes("wheel");
		if (isTouch && this.isIos) {
			if (event.type === "touchstart") this._isDraggingSelection = this.isTouchOnSelectionHandle(event);
			if (this._isDraggingSelection) {
				if (event.type === "touchend") this._isDraggingSelection = false;
				return;
			}
		}
		this.isTouching = event.type === "touchstart" || event.type === "touchmove";
		const isClickOrTap = deltaX === 0 && deltaY === 0;
		if (this.options.syncTouch && isTouch && event.type === "touchstart" && isClickOrTap && !this.isStopped && !this.isLocked) {
			this.reset();
			return;
		}
		const isUnknownGesture = this.options.gestureOrientation === "vertical" && deltaY === 0 || this.options.gestureOrientation === "horizontal" && deltaX === 0;
		if (isClickOrTap || isUnknownGesture) return;
		let composedPath = event.composedPath();
		composedPath = composedPath.slice(0, composedPath.indexOf(this.rootElement));
		const prevent = this.options.prevent;
		const gestureOrientation = Math.abs(deltaX) >= Math.abs(deltaY) ? "horizontal" : "vertical";
		if (composedPath.find((node) => node instanceof HTMLElement && (typeof prevent === "function" && prevent?.(node) || node.hasAttribute?.("data-lenis-prevent") || gestureOrientation === "vertical" && node.hasAttribute?.("data-lenis-prevent-vertical") || gestureOrientation === "horizontal" && node.hasAttribute?.("data-lenis-prevent-horizontal") || isTouch && node.hasAttribute?.("data-lenis-prevent-touch") || isWheel && node.hasAttribute?.("data-lenis-prevent-wheel") || this.options.allowNestedScroll && this.hasNestedScroll(node, {
			deltaX,
			deltaY
		})))) return;
		if (this.isStopped || this.isLocked) {
			if (event.cancelable) event.preventDefault();
			return;
		}
		if (!(this.options.syncTouch && isTouch || this.options.smoothWheel && isWheel)) {
			this.isScrolling = "native";
			this.animate.stop();
			event.lenisStopPropagation = true;
			return;
		}
		let delta = deltaY;
		if (this.options.gestureOrientation === "both") delta = Math.abs(deltaY) > Math.abs(deltaX) ? deltaY : deltaX;
		else if (this.options.gestureOrientation === "horizontal") delta = deltaX;
		if (!this.options.overscroll || this.options.infinite || this.options.wrapper !== window && this.limit > 0 && (this.animatedScroll > 0 && this.animatedScroll < this.limit || this.animatedScroll === 0 && deltaY > 0 || this.animatedScroll === this.limit && deltaY < 0)) event.lenisStopPropagation = true;
		if (event.cancelable) event.preventDefault();
		const isSyncTouch = isTouch && this.options.syncTouch;
		const hasTouchInertia = isTouch && event.type === "touchend";
		if (hasTouchInertia) delta = Math.sign(delta) * Math.abs(this.velocity) ** this.options.touchInertiaExponent;
		this.scrollTo(this.targetScroll + delta, {
			programmatic: false,
			...isSyncTouch ? { lerp: hasTouchInertia ? this.options.syncTouchLerp : 1 } : {
				lerp: this.options.lerp,
				duration: this.options.duration,
				easing: this.options.easing
			}
		});
	};
	/**
	* Force lenis to recalculate the dimensions
	*/
	resize() {
		this.dimensions.resize();
		this.animatedScroll = this.targetScroll = this.actualScroll;
		this.emit();
	}
	emit() {
		this.emitter.emit("scroll", this);
	}
	onNativeScroll = () => {
		if (this._resetVelocityTimeout !== null) {
			clearTimeout(this._resetVelocityTimeout);
			this._resetVelocityTimeout = null;
		}
		if (this._preventNextNativeScrollEvent) {
			this._preventNextNativeScrollEvent = false;
			return;
		}
		if (this.isScrolling === false || this.isScrolling === "native") {
			const lastScroll = this.animatedScroll;
			this.animatedScroll = this.targetScroll = this.actualScroll;
			this.lastVelocity = this.velocity;
			this.velocity = this.animatedScroll - lastScroll;
			this.direction = Math.sign(this.animatedScroll - lastScroll);
			if (!this.isStopped) this.isScrolling = "native";
			this.emit();
			if (this.velocity !== 0) this._resetVelocityTimeout = setTimeout(() => {
				this.lastVelocity = this.velocity;
				this.velocity = 0;
				this.isScrolling = false;
				this.emit();
			}, 400);
		}
	};
	reset() {
		this.isLocked = false;
		this.isScrolling = false;
		this.animatedScroll = this.targetScroll = this.actualScroll;
		this.lastVelocity = this.velocity = 0;
		this.animate.stop();
	}
	/**
	* Start lenis scroll after it has been stopped
	*/
	start() {
		if (!this.isStopped) return;
		if (this.options.autoToggle) {
			this.rootElement.style.removeProperty("overflow");
			return;
		}
		this.internalStart();
	}
	internalStart() {
		if (!this.isStopped) return;
		this.reset();
		this.isStopped = false;
		this.emit();
	}
	/**
	* Stop lenis scroll
	*/
	stop() {
		if (this.isStopped) return;
		if (this.options.autoToggle) {
			this.rootElement.style.setProperty("overflow", "clip");
			return;
		}
		this.internalStop();
	}
	internalStop() {
		if (this.isStopped) return;
		this.reset();
		this.isStopped = true;
		this.emit();
	}
	/**
	* RequestAnimationFrame for lenis
	*
	* @param time The time in ms from an external clock like `requestAnimationFrame` or Tempus
	*/
	raf = (time) => {
		const deltaTime = time - (this.time || time);
		this.time = time;
		this.animate.advance(deltaTime * .001);
		if (this.options.autoRaf) this._rafId = requestAnimationFrame(this.raf);
	};
	/**
	* Scroll to a target value
	*
	* @param target The target value to scroll to
	* @param options The options for the scroll
	*
	* @example
	* lenis.scrollTo(100, {
	*   offset: 100,
	*   duration: 1,
	*   easing: (t) => 1 - Math.cos((t * Math.PI) / 2),
	*   lerp: 0.1,
	*   onStart: () => {
	*     console.log('onStart')
	*   },
	*   onComplete: () => {
	*     console.log('onComplete')
	*   },
	* })
	*/
	scrollTo(_target, { offset = 0, immediate = false, lock = false, programmatic = true, lerp = programmatic ? this.options.lerp : void 0, duration = programmatic ? this.options.duration : void 0, easing = programmatic ? this.options.easing : void 0, onStart, onComplete, force = false, userData } = {}) {
		if (this.prefersReducedMotion) if (programmatic) immediate = true;
		else {
			lerp = 1;
			duration = void 0;
			easing = void 0;
		}
		if ((this.isStopped || this.isLocked) && !force) return;
		let target = _target;
		let adjustedOffset = offset;
		if (typeof target === "string" && [
			"top",
			"left",
			"start",
			"#"
		].includes(target)) target = 0;
		else if (typeof target === "string" && [
			"bottom",
			"right",
			"end"
		].includes(target)) target = this.limit;
		else {
			let node = null;
			if (typeof target === "string") {
				node = target.startsWith("#") ? document.getElementById(target.slice(1)) : document.querySelector(target);
				if (!node) if (target === "#top") target = 0;
				else console.warn("Lenis: Target not found", target);
			} else if (target instanceof Element) node = target;
			if (node) {
				if (this.options.wrapper !== window) {
					const wrapperRect = this.rootElement.getBoundingClientRect();
					adjustedOffset -= this.isHorizontal ? wrapperRect.left : wrapperRect.top;
				}
				const rect = node.getBoundingClientRect();
				const targetStyle = getComputedStyle(node);
				const scrollMargin = this.isHorizontal ? Number.parseFloat(targetStyle.scrollMarginLeft) : Number.parseFloat(targetStyle.scrollMarginTop);
				const containerStyle = getComputedStyle(this.rootElement);
				const scrollPadding = this.isHorizontal ? Number.parseFloat(containerStyle.scrollPaddingLeft) : Number.parseFloat(containerStyle.scrollPaddingTop);
				target = (this.isHorizontal ? rect.left : rect.top) + this.animatedScroll - (Number.isNaN(scrollMargin) ? 0 : scrollMargin) - (Number.isNaN(scrollPadding) ? 0 : scrollPadding);
			}
		}
		if (typeof target !== "number") return;
		target += adjustedOffset;
		if (this.options.infinite) {
			if (programmatic) {
				this.targetScroll = this.animatedScroll = this.scroll;
				const distance = target - this.animatedScroll;
				if (distance > this.limit / 2) target -= this.limit;
				else if (distance < -this.limit / 2) target += this.limit;
			}
		} else target = clamp(0, target, this.limit);
		if (target === this.targetScroll) {
			onStart?.(this);
			onComplete?.(this);
			return;
		}
		this.userData = userData ?? {};
		if (immediate) {
			this.animatedScroll = this.targetScroll = target;
			this.setScroll(this.scroll);
			this.reset();
			this.preventNextNativeScrollEvent();
			this.emit();
			onComplete?.(this);
			this.userData = {};
			requestAnimationFrame(() => {
				this.dispatchScrollendEvent();
			});
			return;
		}
		if (!programmatic) this.targetScroll = target;
		if (typeof duration === "number" && typeof easing !== "function") easing = defaultEasing;
		else if (typeof easing === "function" && typeof duration !== "number") duration = 1;
		this.animate.fromTo(this.animatedScroll, target, {
			duration,
			easing,
			lerp,
			onStart: () => {
				if (lock) this.isLocked = true;
				this.isScrolling = "smooth";
				onStart?.(this);
			},
			onUpdate: (value, completed) => {
				this.isScrolling = "smooth";
				this.lastVelocity = this.velocity;
				this.velocity = value - this.animatedScroll;
				this.direction = Math.sign(this.velocity);
				this.animatedScroll = value;
				this.setScroll(this.scroll);
				if (programmatic) this.targetScroll = value;
				if (!completed) this.emit();
				if (completed) {
					this.reset();
					this.emit();
					onComplete?.(this);
					this.userData = {};
					requestAnimationFrame(() => {
						this.dispatchScrollendEvent();
					});
					this.preventNextNativeScrollEvent();
				}
			}
		});
	}
	preventNextNativeScrollEvent() {
		this._preventNextNativeScrollEvent = true;
		requestAnimationFrame(() => {
			this._preventNextNativeScrollEvent = false;
		});
	}
	hasNestedScroll(node, { deltaX, deltaY }) {
		const time = Date.now();
		if (!node._lenis) node._lenis = {};
		const cache = node._lenis;
		let hasOverflowX;
		let hasOverflowY;
		let isScrollableX;
		let isScrollableY;
		let hasOverscrollBehaviorX;
		let hasOverscrollBehaviorY;
		let scrollWidth;
		let scrollHeight;
		let clientWidth;
		let clientHeight;
		if (time - (cache.time ?? 0) > 2e3) {
			cache.time = Date.now();
			const computedStyle = window.getComputedStyle(node);
			cache.computedStyle = computedStyle;
			hasOverflowX = [
				"auto",
				"overlay",
				"scroll"
			].includes(computedStyle.overflowX);
			hasOverflowY = [
				"auto",
				"overlay",
				"scroll"
			].includes(computedStyle.overflowY);
			hasOverscrollBehaviorX = ["auto"].includes(computedStyle.overscrollBehaviorX);
			hasOverscrollBehaviorY = ["auto"].includes(computedStyle.overscrollBehaviorY);
			cache.hasOverflowX = hasOverflowX;
			cache.hasOverflowY = hasOverflowY;
			if (!(hasOverflowX || hasOverflowY)) return false;
			scrollWidth = node.scrollWidth;
			scrollHeight = node.scrollHeight;
			clientWidth = node.clientWidth;
			clientHeight = node.clientHeight;
			isScrollableX = scrollWidth > clientWidth;
			isScrollableY = scrollHeight > clientHeight;
			cache.isScrollableX = isScrollableX;
			cache.isScrollableY = isScrollableY;
			cache.scrollWidth = scrollWidth;
			cache.scrollHeight = scrollHeight;
			cache.clientWidth = clientWidth;
			cache.clientHeight = clientHeight;
			cache.hasOverscrollBehaviorX = hasOverscrollBehaviorX;
			cache.hasOverscrollBehaviorY = hasOverscrollBehaviorY;
		} else {
			isScrollableX = cache.isScrollableX;
			isScrollableY = cache.isScrollableY;
			hasOverflowX = cache.hasOverflowX;
			hasOverflowY = cache.hasOverflowY;
			scrollWidth = cache.scrollWidth;
			scrollHeight = cache.scrollHeight;
			clientWidth = cache.clientWidth;
			clientHeight = cache.clientHeight;
			hasOverscrollBehaviorX = cache.hasOverscrollBehaviorX;
			hasOverscrollBehaviorY = cache.hasOverscrollBehaviorY;
		}
		if (!(hasOverflowX && isScrollableX || hasOverflowY && isScrollableY)) return false;
		const orientation = Math.abs(deltaX) >= Math.abs(deltaY) ? "horizontal" : "vertical";
		let scroll;
		let maxScroll;
		let delta;
		let hasOverflow;
		let isScrollable;
		let hasOverscrollBehavior;
		if (orientation === "horizontal") {
			scroll = Math.round(node.scrollLeft);
			maxScroll = scrollWidth - clientWidth;
			delta = deltaX;
			hasOverflow = hasOverflowX;
			isScrollable = isScrollableX;
			hasOverscrollBehavior = hasOverscrollBehaviorX;
		} else if (orientation === "vertical") {
			scroll = Math.round(node.scrollTop);
			maxScroll = scrollHeight - clientHeight;
			delta = deltaY;
			hasOverflow = hasOverflowY;
			isScrollable = isScrollableY;
			hasOverscrollBehavior = hasOverscrollBehaviorY;
		} else return false;
		if (!hasOverscrollBehavior && (scroll >= maxScroll || scroll <= 0)) return true;
		return (delta > 0 ? scroll < maxScroll : scroll > 0) && hasOverflow && isScrollable;
	}
	/**
	* The root element on which lenis is instanced
	*/
	get rootElement() {
		return this.options.wrapper === window ? document.documentElement : this.options.wrapper;
	}
	/**
	* The limit which is the maximum scroll value
	*/
	get limit() {
		if (this.options.naiveDimensions) {
			if (this.isHorizontal) return this.rootElement.scrollWidth - this.rootElement.clientWidth;
			return this.rootElement.scrollHeight - this.rootElement.clientHeight;
		}
		return this.dimensions.limit[this.isHorizontal ? "x" : "y"];
	}
	/**
	* Whether or not the scroll is horizontal
	*/
	get isHorizontal() {
		return this.options.orientation === "horizontal";
	}
	/**
	* The actual scroll value
	*/
	get actualScroll() {
		const wrapper = this.options.wrapper;
		return this.isHorizontal ? wrapper.scrollX ?? wrapper.scrollLeft : wrapper.scrollY ?? wrapper.scrollTop;
	}
	/**
	* The current scroll value
	*/
	get scroll() {
		return this.options.infinite ? modulo(this.animatedScroll, this.limit) : this.animatedScroll;
	}
	/**
	* The progress of the scroll relative to the limit
	*/
	get progress() {
		return this.limit === 0 ? 1 : this.scroll / this.limit;
	}
	/**
	* Current scroll state
	*/
	get isScrolling() {
		return this._isScrolling;
	}
	set isScrolling(value) {
		if (this._isScrolling !== value) {
			this._isScrolling = value;
			this.updateClassName();
		}
	}
	/**
	* Check if lenis is stopped
	*/
	get isStopped() {
		return this._isStopped;
	}
	set isStopped(value) {
		if (this._isStopped !== value) {
			this._isStopped = value;
			this.updateClassName();
		}
	}
	/**
	* Check if lenis is locked
	*/
	get isLocked() {
		return this._isLocked;
	}
	set isLocked(value) {
		if (this._isLocked !== value) {
			this._isLocked = value;
			this.updateClassName();
		}
	}
	/**
	* Check if lenis is smooth scrolling
	*/
	get isSmooth() {
		return this.isScrolling === "smooth";
	}
	/**
	* Whether the user prefers reduced motion and lenis is honoring it (see `respectReducedMotion` option)
	*/
	get prefersReducedMotion() {
		return this.options.respectReducedMotion && this.reducedMotionMediaQuery.matches;
	}
	/**
	* The class name applied to the wrapper element
	*/
	get className() {
		let className = "lenis";
		if (this.options.autoToggle) className += " lenis-autoToggle";
		if (this.isStopped) className += " lenis-stopped";
		if (this.isLocked) className += " lenis-locked";
		if (this.isScrolling) className += " lenis-scrolling";
		if (this.isScrolling === "smooth") className += " lenis-smooth";
		return className;
	}
	updateClassName() {
		this.cleanUpClassName();
		this.className.split(" ").forEach((className) => {
			this.rootElement.classList.add(className);
		});
	}
	cleanUpClassName() {
		for (const className of Array.from(this.rootElement.classList)) if (className === "lenis" || className.startsWith("lenis-")) this.rootElement.classList.remove(className);
	}
};
// frontend/scripts/smooth-scroll.js
/**
* Scorrimento morbido della pagina con Lenis (https://lenis.darkroom.engineering), come nell'esempio
* Motion "Lenis smooth scroll" (https://motion.dev/examples/js-lenis-smooth-scroll): Lenis è guidato dal
* frame loop di Motion (step "setup"), così le animazioni legate allo scroll del tema (scroll() di Motion:
* parallax, galleria orizzontale, testo rivelato) leggono la posizione aggiornata nello stesso frame.
*
* Lenis anima la posizione di scroll nativa della finestra: eventi scroll, position: sticky, IntersectionObserver
* e scroll-snap continuano a funzionare. Solo la rotella e il trackpad vengono smussati: tastiera, barra di
* scorrimento e touch restano nativi.
*
* - autoToggle: si ferma da solo quando la pagina ha overflow: hidden (carrello a cassetto, anteprima rapida,
*   menu mobile) e riparte alla chiusura;
* - allowNestedScroll: i contenitori scorrevoli interni (lista del cassetto, informazioni dell'anteprima rapida,
*   pannello del menu) scorrono in modo nativo. Per escluderne altri: attributo data-lenis-prevent;
* - prevent: niente scorrimento morbido dentro i <dialog>;
* - anchors: false, i link interni (es. "Vai al contenuto") restano nativi e spostano anche il focus;
* - si spegne se l'utente attiva "riduci movimento" mentre la pagina è aperta.
*
* Caricato da frontend/entrypoints/theme.js (import dinamico) solo se attivo nelle impostazioni del tema
* (<html data-smooth-scroll>), con puntatore preciso (mouse/trackpad) e senza riduzione del movimento.
* CSS consigliato da Lenis: frontend/entrypoints/theme.css (@import 'lenis/dist/lenis.css').
*/
/** Intensità (impostazioni del tema) → lerp di Lenis: più basso = scorrimento più lungo e morbido. */
var LERP = {
	light: .16,
	medium: .1,
	strong: .06
};
/**
* Classi che Lenis mette su <html> alla creazione con queste opzioni (getter `className` di Lenis: "lenis" e, con
* autoToggle, "lenis-autoToggle"). Se una versione nuova di Lenis le cambia non si rompe nulla: le scrive lui, e
* torna solo il layout forzato descritto in initSmoothScroll.
*/
var LENIS_CLASSES = ["lenis", "lenis-autoToggle"];
var lenis = null;
var pending = false;
var resizeObserver = null;
var resizeQueued = false;
var skipFirstResize = true;
var step = ({ timestamp }) => lenis?.raf(timestamp);
/** Misure di Lenis (finestra e altezza della pagina) rifatte nella fase di lettura del frame di Motion. */
var measure = () => {
	resizeQueued = false;
	lenis?.dimensions.resize();
};
var queueResize = () => {
	if (resizeQueued) return;
	resizeQueued = true;
	frame.read(measure);
};
/**
* Sostituisce l'autoResize di Lenis (resize della finestra + ResizeObserver su <html>, poi un setTimeout di 250ms
* che misura innerWidth/innerHeight e scrollHeight): quel timer girava durante il caricamento, quando il layout è
* spesso da rifare, e lo forzava. Qui le stesse misure (dimensions.resize(), come faceva Lenis) arrivano al più una
* volta per fotogramma nella fase read, prima delle scritture delle animazioni. La prima notifica del
* ResizeObserver, che arriva sempre all'osservazione, si salta: Lenis ha appena misurato nel costruttore.
*/
function observeResize() {
	skipFirstResize = true;
	resizeObserver = new ResizeObserver(() => {
		if (skipFirstResize) {
			skipFirstResize = false;
			return;
		}
		queueResize();
	});
	resizeObserver.observe(document.documentElement);
	window.addEventListener("resize", queueResize);
}
function unobserveResize() {
	resizeObserver?.disconnect();
	resizeObserver = null;
	window.removeEventListener("resize", queueResize);
	if (resizeQueued) cancelFrame(measure);
	resizeQueued = false;
}
/**
* Layout: il costruttore di Lenis misura la finestra e la pagina (innerWidth/innerHeight, scrollHeight), toglie e
* rimette le sue classi su <html>, poi legge window.scrollY e l'overflow di <html>. Creato subito dopo l'import,
* durante il caricamento, la prima misura forzava il layout e la lettura dello scroll lo forzava di nuovo, con gli
* stili cambiati dalle classi.
* Qui le classi si scrivono subito e Lenis nasce nella fase read del frame di Motion del fotogramma successivo:
* il browser ha già calcolato stili e layout con le classi, quindi la prima misura di solito non ha nulla da
* rifare (non è garantito: un task o un requestAnimationFrame precedente può aver cambiato la pagina, ma il layout
* andrebbe rifatto comunque in quel fotogramma, e qui succede una volta sola, prima delle scritture delle
* animazioni). Lenis toglie e rimette comunque le classi (cleanUpClassName in updateClassName), e la lettura di
* scrollY che segue ricalcola gli stili di <html> e <body>: con le classi già presenti i valori calcolati non
* cambiano, quindi resta un ricalcolo piccolo, senza layout. Lo scorrimento morbido parte un fotogramma dopo.
*/
function initSmoothScroll(intensity) {
	if (lenis || pending) return;
	pending = true;
	document.documentElement.classList.add(...LENIS_CLASSES);
	frame.postRender(() => {
		frame.read(() => {
			if (!pending) return;
			pending = false;
			lenis = new Lenis({
				autoRaf: false,
				autoResize: false,
				lerp: LERP[intensity] ?? LERP.medium,
				autoToggle: true,
				allowNestedScroll: true,
				anchors: false,
				stopInertiaOnNavigate: true,
				prevent: (node) => node.nodeName === "DIALOG"
			});
			observeResize();
			frame.setup(step, true);
		});
	});
	window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (event) => event.matches && destroySmoothScroll(), { once: true });
}
function destroySmoothScroll() {
	if (pending) {
		pending = false;
		document.documentElement.classList.remove(...LENIS_CLASSES);
	}
	cancelFrame(step);
	unobserveResize();
	lenis?.destroy();
	lenis = null;
}
export { initSmoothScroll };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic21vb3RoLXNjcm9sbC5WYjVYakZSWS5qcyIsIm5hbWVzIjpbXSwic291cmNlcyI6WyIuLi9ub2RlX21vZHVsZXMvbGVuaXMvZGlzdC9sZW5pcy5tanMiLCIuLi9mcm9udGVuZC9zY3JpcHRzL3Ntb290aC1zY3JvbGwuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8jcmVnaW9uIHBhY2thZ2UuanNvblxudmFyIHZlcnNpb24gPSBcIjEuMy4yN1wiO1xuLy8jZW5kcmVnaW9uXG4vLyNyZWdpb24gcGFja2FnZXMvY29yZS9zcmMvbWF0aHMudHNcbi8qKlxuKiBDbGFtcCBhIHZhbHVlIGJldHdlZW4gYSBtaW5pbXVtIGFuZCBtYXhpbXVtIHZhbHVlXG4qXG4qIEBwYXJhbSBtaW4gTWluaW11bSB2YWx1ZVxuKiBAcGFyYW0gaW5wdXQgVmFsdWUgdG8gY2xhbXBcbiogQHBhcmFtIG1heCBNYXhpbXVtIHZhbHVlXG4qIEByZXR1cm5zIENsYW1wZWQgdmFsdWVcbiovXG5mdW5jdGlvbiBjbGFtcChtaW4sIGlucHV0LCBtYXgpIHtcblx0cmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4oaW5wdXQsIG1heCkpO1xufVxuLyoqXG4qICBMaW5lYXJseSBpbnRlcnBvbGF0ZSBiZXR3ZWVuIHR3byB2YWx1ZXMgdXNpbmcgYW4gYW1vdW50ICgwIDw9IHQgPD0gMSlcbipcbiogQHBhcmFtIHggRmlyc3QgdmFsdWVcbiogQHBhcmFtIHkgU2Vjb25kIHZhbHVlXG4qIEBwYXJhbSB0IEFtb3VudCB0byBpbnRlcnBvbGF0ZSAoMCA8PSB0IDw9IDEpXG4qIEByZXR1cm5zIEludGVycG9sYXRlZCB2YWx1ZVxuKi9cbmZ1bmN0aW9uIGxlcnAoeCwgeSwgdCkge1xuXHRyZXR1cm4gKDEgLSB0KSAqIHggKyB0ICogeTtcbn1cbi8qKlxuKiBEYW1wIGEgdmFsdWUgb3ZlciB0aW1lIHVzaW5nIGEgZGFtcGluZyBmYWN0b3Jcbioge0BsaW5rIGh0dHA6Ly93d3cucm9yeWRyaXNjb2xsLmNvbS8yMDE2LzAzLzA3L2ZyYW1lLXJhdGUtaW5kZXBlbmRlbnQtZGFtcGluZy11c2luZy1sZXJwL31cbipcbiogQHBhcmFtIHggSW5pdGlhbCB2YWx1ZVxuKiBAcGFyYW0geSBUYXJnZXQgdmFsdWVcbiogQHBhcmFtIGxhbWJkYSBEYW1waW5nIGZhY3RvclxuKiBAcGFyYW0gZHQgVGltZSBlbGFwc2VkIHNpbmNlIHRoZSBsYXN0IHVwZGF0ZVxuKiBAcmV0dXJucyBEYW1wZWQgdmFsdWVcbiovXG5mdW5jdGlvbiBkYW1wKHgsIHksIGxhbWJkYSwgZGVsdGFUaW1lKSB7XG5cdHJldHVybiBsZXJwKHgsIHksIDEgLSBNYXRoLmV4cCgtbGFtYmRhICogZGVsdGFUaW1lKSk7XG59XG4vKipcbiogQ2FsY3VsYXRlIHRoZSBtb2R1bG8gb2YgdGhlIGRpdmlkZW5kIGFuZCBkaXZpc29yIHdoaWxlIGtlZXBpbmcgdGhlIHJlc3VsdCB3aXRoaW4gdGhlIHNhbWUgc2lnbiBhcyB0aGUgZGl2aXNvclxuKiB7QGxpbmsgaHR0cHM6Ly9hbmd1c2Nyb2xsLmNvbS9qdXN0L2p1c3QtbW9kdWxvfVxuKlxuKiBAcGFyYW0gbiBEaXZpZGVuZFxuKiBAcGFyYW0gZCBEaXZpc29yXG4qIEByZXR1cm5zIE1vZHVsb1xuKi9cbmZ1bmN0aW9uIG1vZHVsbyhuLCBkKSB7XG5cdHJldHVybiAobiAlIGQgKyBkKSAlIGQ7XG59XG4vLyNlbmRyZWdpb25cbi8vI3JlZ2lvbiBwYWNrYWdlcy9jb3JlL3NyYy9hbmltYXRlLnRzXG4vKipcbiogQW5pbWF0ZSBjbGFzcyB0byBoYW5kbGUgdmFsdWUgYW5pbWF0aW9ucyB3aXRoIGxlcnBpbmcgb3IgZWFzaW5nXG4qXG4qIEBleGFtcGxlXG4qIGNvbnN0IGFuaW1hdGUgPSBuZXcgQW5pbWF0ZSgpXG4qIGFuaW1hdGUuZnJvbVRvKDAsIDEwMCwgeyBkdXJhdGlvbjogMSwgZWFzaW5nOiAodCkgPT4gdCB9KVxuKiBhbmltYXRlLmFkdmFuY2UoMC41KSAvLyA1MFxuKi9cbnZhciBBbmltYXRlID0gY2xhc3Mge1xuXHRpc1J1bm5pbmcgPSBmYWxzZTtcblx0dmFsdWUgPSAwO1xuXHRmcm9tID0gMDtcblx0dG8gPSAwO1xuXHRjdXJyZW50VGltZSA9IDA7XG5cdGxlcnA7XG5cdGR1cmF0aW9uO1xuXHRlYXNpbmc7XG5cdG9uVXBkYXRlO1xuXHQvKipcblx0KiBBZHZhbmNlIHRoZSBhbmltYXRpb24gYnkgdGhlIGdpdmVuIGRlbHRhIHRpbWVcblx0KlxuXHQqIEBwYXJhbSBkZWx0YVRpbWUgLSBUaGUgdGltZSBpbiBzZWNvbmRzIHRvIGFkdmFuY2UgdGhlIGFuaW1hdGlvblxuXHQqL1xuXHRhZHZhbmNlKGRlbHRhVGltZSkge1xuXHRcdGlmICghdGhpcy5pc1J1bm5pbmcpIHJldHVybjtcblx0XHRsZXQgY29tcGxldGVkID0gZmFsc2U7XG5cdFx0aWYgKHRoaXMuZHVyYXRpb24gJiYgdGhpcy5lYXNpbmcpIHtcblx0XHRcdHRoaXMuY3VycmVudFRpbWUgKz0gZGVsdGFUaW1lO1xuXHRcdFx0Y29uc3QgbGluZWFyUHJvZ3Jlc3MgPSBjbGFtcCgwLCB0aGlzLmN1cnJlbnRUaW1lIC8gdGhpcy5kdXJhdGlvbiwgMSk7XG5cdFx0XHRjb21wbGV0ZWQgPSBsaW5lYXJQcm9ncmVzcyA+PSAxO1xuXHRcdFx0Y29uc3QgZWFzZWRQcm9ncmVzcyA9IGNvbXBsZXRlZCA/IDEgOiB0aGlzLmVhc2luZyhsaW5lYXJQcm9ncmVzcyk7XG5cdFx0XHR0aGlzLnZhbHVlID0gdGhpcy5mcm9tICsgKHRoaXMudG8gLSB0aGlzLmZyb20pICogZWFzZWRQcm9ncmVzcztcblx0XHR9IGVsc2UgaWYgKHRoaXMubGVycCkge1xuXHRcdFx0dGhpcy52YWx1ZSA9IGRhbXAodGhpcy52YWx1ZSwgdGhpcy50bywgdGhpcy5sZXJwICogNjAsIGRlbHRhVGltZSk7XG5cdFx0XHRpZiAoTWF0aC5yb3VuZCh0aGlzLnZhbHVlKSA9PT0gTWF0aC5yb3VuZCh0aGlzLnRvKSkge1xuXHRcdFx0XHR0aGlzLnZhbHVlID0gdGhpcy50bztcblx0XHRcdFx0Y29tcGxldGVkID0gdHJ1ZTtcblx0XHRcdH1cblx0XHR9IGVsc2Uge1xuXHRcdFx0dGhpcy52YWx1ZSA9IHRoaXMudG87XG5cdFx0XHRjb21wbGV0ZWQgPSB0cnVlO1xuXHRcdH1cblx0XHRpZiAoY29tcGxldGVkKSB0aGlzLnN0b3AoKTtcblx0XHR0aGlzLm9uVXBkYXRlPy4odGhpcy52YWx1ZSwgY29tcGxldGVkKTtcblx0fVxuXHQvKiogU3RvcCB0aGUgYW5pbWF0aW9uICovXG5cdHN0b3AoKSB7XG5cdFx0dGhpcy5pc1J1bm5pbmcgPSBmYWxzZTtcblx0fVxuXHQvKipcblx0KiBTZXQgdXAgdGhlIGFuaW1hdGlvbiBmcm9tIGEgc3RhcnRpbmcgdmFsdWUgdG8gYW4gZW5kaW5nIHZhbHVlXG5cdCogd2l0aCBvcHRpb25hbCBwYXJhbWV0ZXJzIGZvciBsZXJwaW5nLCBkdXJhdGlvbiwgZWFzaW5nLCBhbmQgb25VcGRhdGUgY2FsbGJhY2tcblx0KlxuXHQqIEBwYXJhbSBmcm9tIC0gVGhlIHN0YXJ0aW5nIHZhbHVlXG5cdCogQHBhcmFtIHRvIC0gVGhlIGVuZGluZyB2YWx1ZVxuXHQqIEBwYXJhbSBvcHRpb25zIC0gT3B0aW9ucyBmb3IgdGhlIGFuaW1hdGlvblxuXHQqL1xuXHRmcm9tVG8oZnJvbSwgdG8sIHsgbGVycCwgZHVyYXRpb24sIGVhc2luZywgb25TdGFydCwgb25VcGRhdGUgfSkge1xuXHRcdHRoaXMuZnJvbSA9IHRoaXMudmFsdWUgPSBmcm9tO1xuXHRcdHRoaXMudG8gPSB0bztcblx0XHR0aGlzLmxlcnAgPSBsZXJwO1xuXHRcdHRoaXMuZHVyYXRpb24gPSBkdXJhdGlvbjtcblx0XHR0aGlzLmVhc2luZyA9IGVhc2luZztcblx0XHR0aGlzLmN1cnJlbnRUaW1lID0gMDtcblx0XHR0aGlzLmlzUnVubmluZyA9IHRydWU7XG5cdFx0b25TdGFydD8uKCk7XG5cdFx0dGhpcy5vblVwZGF0ZSA9IG9uVXBkYXRlO1xuXHR9XG59O1xuLy8jZW5kcmVnaW9uXG4vLyNyZWdpb24gcGFja2FnZXMvY29yZS9zcmMvZGVib3VuY2UudHNcbmZ1bmN0aW9uIGRlYm91bmNlKGNhbGxiYWNrLCBkZWxheSkge1xuXHRsZXQgdGltZXI7XG5cdHJldHVybiBmdW5jdGlvbiguLi5hcmdzKSB7XG5cdFx0Y2xlYXJUaW1lb3V0KHRpbWVyKTtcblx0XHR0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuXHRcdFx0dGltZXIgPSB2b2lkIDA7XG5cdFx0XHRjYWxsYmFjay5hcHBseSh0aGlzLCBhcmdzKTtcblx0XHR9LCBkZWxheSk7XG5cdH07XG59XG4vLyNlbmRyZWdpb25cbi8vI3JlZ2lvbiBwYWNrYWdlcy9jb3JlL3NyYy9kaW1lbnNpb25zLnRzXG4vKipcbiogRGltZW5zaW9ucyBjbGFzcyB0byBoYW5kbGUgdGhlIHNpemUgb2YgdGhlIGNvbnRlbnQgYW5kIHdyYXBwZXJcbipcbiogQGV4YW1wbGVcbiogY29uc3QgZGltZW5zaW9ucyA9IG5ldyBEaW1lbnNpb25zKHdyYXBwZXIsIGNvbnRlbnQpXG4qIGRpbWVuc2lvbnMub24oJ3Jlc2l6ZScsIChlKSA9PiB7XG4qICAgY29uc29sZS5sb2coZS53aWR0aCwgZS5oZWlnaHQpXG4qIH0pXG4qL1xudmFyIERpbWVuc2lvbnMgPSBjbGFzcyB7XG5cdHdpZHRoID0gMDtcblx0aGVpZ2h0ID0gMDtcblx0c2Nyb2xsSGVpZ2h0ID0gMDtcblx0c2Nyb2xsV2lkdGggPSAwO1xuXHRkZWJvdW5jZWRSZXNpemU7XG5cdHdyYXBwZXJSZXNpemVPYnNlcnZlcjtcblx0Y29udGVudFJlc2l6ZU9ic2VydmVyO1xuXHRjb25zdHJ1Y3Rvcih3cmFwcGVyLCBjb250ZW50LCB7IGF1dG9SZXNpemUgPSB0cnVlLCBkZWJvdW5jZTogZGVib3VuY2VWYWx1ZSA9IDI1MCB9ID0ge30pIHtcblx0XHR0aGlzLndyYXBwZXIgPSB3cmFwcGVyO1xuXHRcdHRoaXMuY29udGVudCA9IGNvbnRlbnQ7XG5cdFx0aWYgKGF1dG9SZXNpemUpIHtcblx0XHRcdHRoaXMuZGVib3VuY2VkUmVzaXplID0gZGVib3VuY2UodGhpcy5yZXNpemUsIGRlYm91bmNlVmFsdWUpO1xuXHRcdFx0aWYgKHRoaXMud3JhcHBlciBpbnN0YW5jZW9mIFdpbmRvdykgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoXCJyZXNpemVcIiwgdGhpcy5kZWJvdW5jZWRSZXNpemUpO1xuXHRcdFx0ZWxzZSB7XG5cdFx0XHRcdHRoaXMud3JhcHBlclJlc2l6ZU9ic2VydmVyID0gbmV3IFJlc2l6ZU9ic2VydmVyKHRoaXMuZGVib3VuY2VkUmVzaXplKTtcblx0XHRcdFx0dGhpcy53cmFwcGVyUmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLndyYXBwZXIpO1xuXHRcdFx0fVxuXHRcdFx0dGhpcy5jb250ZW50UmVzaXplT2JzZXJ2ZXIgPSBuZXcgUmVzaXplT2JzZXJ2ZXIodGhpcy5kZWJvdW5jZWRSZXNpemUpO1xuXHRcdFx0dGhpcy5jb250ZW50UmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLmNvbnRlbnQpO1xuXHRcdH1cblx0XHR0aGlzLnJlc2l6ZSgpO1xuXHR9XG5cdGRlc3Ryb3koKSB7XG5cdFx0dGhpcy53cmFwcGVyUmVzaXplT2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcblx0XHR0aGlzLmNvbnRlbnRSZXNpemVPYnNlcnZlcj8uZGlzY29ubmVjdCgpO1xuXHRcdGlmICh0aGlzLndyYXBwZXIgPT09IHdpbmRvdyAmJiB0aGlzLmRlYm91bmNlZFJlc2l6ZSkgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJyZXNpemVcIiwgdGhpcy5kZWJvdW5jZWRSZXNpemUpO1xuXHR9XG5cdHJlc2l6ZSA9ICgpID0+IHtcblx0XHR0aGlzLm9uV3JhcHBlclJlc2l6ZSgpO1xuXHRcdHRoaXMub25Db250ZW50UmVzaXplKCk7XG5cdH07XG5cdG9uV3JhcHBlclJlc2l6ZSA9ICgpID0+IHtcblx0XHRpZiAodGhpcy53cmFwcGVyIGluc3RhbmNlb2YgV2luZG93KSB7XG5cdFx0XHR0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG5cdFx0XHR0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodDtcblx0XHR9IGVsc2Uge1xuXHRcdFx0dGhpcy53aWR0aCA9IHRoaXMud3JhcHBlci5jbGllbnRXaWR0aDtcblx0XHRcdHRoaXMuaGVpZ2h0ID0gdGhpcy53cmFwcGVyLmNsaWVudEhlaWdodDtcblx0XHR9XG5cdH07XG5cdG9uQ29udGVudFJlc2l6ZSA9ICgpID0+IHtcblx0XHRpZiAodGhpcy53cmFwcGVyIGluc3RhbmNlb2YgV2luZG93KSB7XG5cdFx0XHR0aGlzLnNjcm9sbEhlaWdodCA9IHRoaXMuY29udGVudC5zY3JvbGxIZWlnaHQ7XG5cdFx0XHR0aGlzLnNjcm9sbFdpZHRoID0gdGhpcy5jb250ZW50LnNjcm9sbFdpZHRoO1xuXHRcdH0gZWxzZSB7XG5cdFx0XHR0aGlzLnNjcm9sbEhlaWdodCA9IHRoaXMud3JhcHBlci5zY3JvbGxIZWlnaHQ7XG5cdFx0XHR0aGlzLnNjcm9sbFdpZHRoID0gdGhpcy53cmFwcGVyLnNjcm9sbFdpZHRoO1xuXHRcdH1cblx0fTtcblx0Z2V0IGxpbWl0KCkge1xuXHRcdHJldHVybiB7XG5cdFx0XHR4OiB0aGlzLnNjcm9sbFdpZHRoIC0gdGhpcy53aWR0aCxcblx0XHRcdHk6IHRoaXMuc2Nyb2xsSGVpZ2h0IC0gdGhpcy5oZWlnaHRcblx0XHR9O1xuXHR9XG59O1xuLy8jZW5kcmVnaW9uXG4vLyNyZWdpb24gcGFja2FnZXMvY29yZS9zcmMvZW1pdHRlci50c1xuLyoqXG4qIEVtaXR0ZXIgY2xhc3MgdG8gaGFuZGxlIGV2ZW50c1xuKiBAZXhhbXBsZVxuKiBjb25zdCBlbWl0dGVyID0gbmV3IEVtaXR0ZXIoKVxuKiBlbWl0dGVyLm9uKCdldmVudCcsIChkYXRhKSA9PiB7XG4qICAgY29uc29sZS5sb2coZGF0YSlcbiogfSlcbiogZW1pdHRlci5lbWl0KCdldmVudCcsICdkYXRhJylcbiovXG52YXIgRW1pdHRlciA9IGNsYXNzIHtcblx0ZXZlbnRzID0ge307XG5cdC8qKlxuXHQqIEVtaXQgYW4gZXZlbnQgd2l0aCB0aGUgZ2l2ZW4gZGF0YVxuXHQqIEBwYXJhbSBldmVudCBFdmVudCBuYW1lXG5cdCogQHBhcmFtIGFyZ3MgRGF0YSB0byBwYXNzIHRvIHRoZSBldmVudCBoYW5kbGVyc1xuXHQqL1xuXHRlbWl0KGV2ZW50LCAuLi5hcmdzKSB7XG5cdFx0Y29uc3QgY2FsbGJhY2tzID0gdGhpcy5ldmVudHNbZXZlbnRdIHx8IFtdO1xuXHRcdGZvciAobGV0IGkgPSAwLCBsZW5ndGggPSBjYWxsYmFja3MubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIGNhbGxiYWNrc1tpXT8uKC4uLmFyZ3MpO1xuXHR9XG5cdC8qKlxuXHQqIEFkZCBhIGNhbGxiYWNrIHRvIHRoZSBldmVudFxuXHQqIEBwYXJhbSBldmVudCBFdmVudCBuYW1lXG5cdCogQHBhcmFtIGNiIENhbGxiYWNrIGZ1bmN0aW9uXG5cdCogQHJldHVybnMgVW5zdWJzY3JpYmUgZnVuY3Rpb25cblx0Ki9cblx0b24oZXZlbnQsIGNiKSB7XG5cdFx0aWYgKHRoaXMuZXZlbnRzW2V2ZW50XSkgdGhpcy5ldmVudHNbZXZlbnRdLnB1c2goY2IpO1xuXHRcdGVsc2UgdGhpcy5ldmVudHNbZXZlbnRdID0gW2NiXTtcblx0XHRyZXR1cm4gKCkgPT4ge1xuXHRcdFx0dGhpcy5ldmVudHNbZXZlbnRdID0gdGhpcy5ldmVudHNbZXZlbnRdPy5maWx0ZXIoKGkpID0+IGNiICE9PSBpKTtcblx0XHR9O1xuXHR9XG5cdC8qKlxuXHQqIFJlbW92ZSBhIGNhbGxiYWNrIGZyb20gdGhlIGV2ZW50XG5cdCogQHBhcmFtIGV2ZW50IEV2ZW50IG5hbWVcblx0KiBAcGFyYW0gY2FsbGJhY2sgQ2FsbGJhY2sgZnVuY3Rpb25cblx0Ki9cblx0b2ZmKGV2ZW50LCBjYWxsYmFjaykge1xuXHRcdHRoaXMuZXZlbnRzW2V2ZW50XSA9IHRoaXMuZXZlbnRzW2V2ZW50XT8uZmlsdGVyKChpKSA9PiBjYWxsYmFjayAhPT0gaSk7XG5cdH1cblx0LyoqXG5cdCogUmVtb3ZlIGFsbCBldmVudCBsaXN0ZW5lcnMgYW5kIGNsZWFuIHVwXG5cdCovXG5cdGRlc3Ryb3koKSB7XG5cdFx0dGhpcy5ldmVudHMgPSB7fTtcblx0fVxufTtcbi8vI2VuZHJlZ2lvblxuLy8jcmVnaW9uIHBhY2thZ2VzL2NvcmUvc3JjL3ZpcnR1YWwtc2Nyb2xsLnRzXG5jb25zdCBMSU5FX0hFSUdIVCA9IDEwMCAvIDY7XG5jb25zdCBsaXN0ZW5lck9wdGlvbnMgPSB7IHBhc3NpdmU6IGZhbHNlIH07XG5mdW5jdGlvbiBnZXREZWx0YU11bHRpcGxpZXIoZGVsdGFNb2RlLCBzaXplKSB7XG5cdGlmIChkZWx0YU1vZGUgPT09IDEpIHJldHVybiBMSU5FX0hFSUdIVDtcblx0aWYgKGRlbHRhTW9kZSA9PT0gMikgcmV0dXJuIHNpemU7XG5cdHJldHVybiAxO1xufVxudmFyIFZpcnR1YWxTY3JvbGwgPSBjbGFzcyB7XG5cdHRvdWNoU3RhcnQgPSB7XG5cdFx0eDogMCxcblx0XHR5OiAwXG5cdH07XG5cdGxhc3REZWx0YSA9IHtcblx0XHR4OiAwLFxuXHRcdHk6IDBcblx0fTtcblx0d2luZG93ID0ge1xuXHRcdHdpZHRoOiAwLFxuXHRcdGhlaWdodDogMFxuXHR9O1xuXHRlbWl0dGVyID0gbmV3IEVtaXR0ZXIoKTtcblx0Y29uc3RydWN0b3IoZWxlbWVudCwgb3B0aW9ucyA9IHtcblx0XHR3aGVlbE11bHRpcGxpZXI6IDEsXG5cdFx0dG91Y2hNdWx0aXBsaWVyOiAxXG5cdH0pIHtcblx0XHR0aGlzLmVsZW1lbnQgPSBlbGVtZW50O1xuXHRcdHRoaXMub3B0aW9ucyA9IG9wdGlvbnM7XG5cdFx0d2luZG93LmFkZEV2ZW50TGlzdGVuZXIoXCJyZXNpemVcIiwgdGhpcy5vbldpbmRvd1Jlc2l6ZSk7XG5cdFx0dGhpcy5vbldpbmRvd1Jlc2l6ZSgpO1xuXHRcdHRoaXMuZWxlbWVudC5hZGRFdmVudExpc3RlbmVyKFwid2hlZWxcIiwgdGhpcy5vbldoZWVsLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHRcdHRoaXMuZWxlbWVudC5hZGRFdmVudExpc3RlbmVyKFwidG91Y2hzdGFydFwiLCB0aGlzLm9uVG91Y2hTdGFydCwgbGlzdGVuZXJPcHRpb25zKTtcblx0XHR0aGlzLmVsZW1lbnQuYWRkRXZlbnRMaXN0ZW5lcihcInRvdWNobW92ZVwiLCB0aGlzLm9uVG91Y2hNb3ZlLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHRcdHRoaXMuZWxlbWVudC5hZGRFdmVudExpc3RlbmVyKFwidG91Y2hlbmRcIiwgdGhpcy5vblRvdWNoRW5kLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHR9XG5cdC8qKlxuXHQqIEFkZCBhbiBldmVudCBsaXN0ZW5lciBmb3IgdGhlIGdpdmVuIGV2ZW50IGFuZCBjYWxsYmFja1xuXHQqXG5cdCogQHBhcmFtIGV2ZW50IEV2ZW50IG5hbWVcblx0KiBAcGFyYW0gY2FsbGJhY2sgQ2FsbGJhY2sgZnVuY3Rpb25cblx0Ki9cblx0b24oZXZlbnQsIGNhbGxiYWNrKSB7XG5cdFx0cmV0dXJuIHRoaXMuZW1pdHRlci5vbihldmVudCwgY2FsbGJhY2spO1xuXHR9XG5cdC8qKiBSZW1vdmUgYWxsIGV2ZW50IGxpc3RlbmVycyBhbmQgY2xlYW4gdXAgKi9cblx0ZGVzdHJveSgpIHtcblx0XHR0aGlzLmVtaXR0ZXIuZGVzdHJveSgpO1xuXHRcdHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKFwicmVzaXplXCIsIHRoaXMub25XaW5kb3dSZXNpemUpO1xuXHRcdHRoaXMuZWxlbWVudC5yZW1vdmVFdmVudExpc3RlbmVyKFwid2hlZWxcIiwgdGhpcy5vbldoZWVsLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHRcdHRoaXMuZWxlbWVudC5yZW1vdmVFdmVudExpc3RlbmVyKFwidG91Y2hzdGFydFwiLCB0aGlzLm9uVG91Y2hTdGFydCwgbGlzdGVuZXJPcHRpb25zKTtcblx0XHR0aGlzLmVsZW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInRvdWNobW92ZVwiLCB0aGlzLm9uVG91Y2hNb3ZlLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHRcdHRoaXMuZWxlbWVudC5yZW1vdmVFdmVudExpc3RlbmVyKFwidG91Y2hlbmRcIiwgdGhpcy5vblRvdWNoRW5kLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHR9XG5cdC8qKlxuXHQqIEV2ZW50IGhhbmRsZXIgZm9yICd0b3VjaHN0YXJ0JyBldmVudFxuXHQqXG5cdCogQHBhcmFtIGV2ZW50IFRvdWNoIGV2ZW50XG5cdCovXG5cdG9uVG91Y2hTdGFydCA9IChldmVudCkgPT4ge1xuXHRcdGNvbnN0IHsgY2xpZW50WCwgY2xpZW50WSB9ID0gZXZlbnQudGFyZ2V0VG91Y2hlcyA/IGV2ZW50LnRhcmdldFRvdWNoZXNbMF0gOiBldmVudDtcblx0XHR0aGlzLnRvdWNoU3RhcnQueCA9IGNsaWVudFg7XG5cdFx0dGhpcy50b3VjaFN0YXJ0LnkgPSBjbGllbnRZO1xuXHRcdHRoaXMubGFzdERlbHRhID0ge1xuXHRcdFx0eDogMCxcblx0XHRcdHk6IDBcblx0XHR9O1xuXHRcdHRoaXMuZW1pdHRlci5lbWl0KFwic2Nyb2xsXCIsIHtcblx0XHRcdGRlbHRhWDogMCxcblx0XHRcdGRlbHRhWTogMCxcblx0XHRcdGV2ZW50XG5cdFx0fSk7XG5cdH07XG5cdC8qKiBFdmVudCBoYW5kbGVyIGZvciAndG91Y2htb3ZlJyBldmVudCAqL1xuXHRvblRvdWNoTW92ZSA9IChldmVudCkgPT4ge1xuXHRcdGNvbnN0IHsgY2xpZW50WCwgY2xpZW50WSB9ID0gZXZlbnQudGFyZ2V0VG91Y2hlcyA/IGV2ZW50LnRhcmdldFRvdWNoZXNbMF0gOiBldmVudDtcblx0XHRjb25zdCBkZWx0YVggPSAtKGNsaWVudFggLSB0aGlzLnRvdWNoU3RhcnQueCkgKiB0aGlzLm9wdGlvbnMudG91Y2hNdWx0aXBsaWVyO1xuXHRcdGNvbnN0IGRlbHRhWSA9IC0oY2xpZW50WSAtIHRoaXMudG91Y2hTdGFydC55KSAqIHRoaXMub3B0aW9ucy50b3VjaE11bHRpcGxpZXI7XG5cdFx0dGhpcy50b3VjaFN0YXJ0LnggPSBjbGllbnRYO1xuXHRcdHRoaXMudG91Y2hTdGFydC55ID0gY2xpZW50WTtcblx0XHR0aGlzLmxhc3REZWx0YSA9IHtcblx0XHRcdHg6IGRlbHRhWCxcblx0XHRcdHk6IGRlbHRhWVxuXHRcdH07XG5cdFx0dGhpcy5lbWl0dGVyLmVtaXQoXCJzY3JvbGxcIiwge1xuXHRcdFx0ZGVsdGFYLFxuXHRcdFx0ZGVsdGFZLFxuXHRcdFx0ZXZlbnRcblx0XHR9KTtcblx0fTtcblx0b25Ub3VjaEVuZCA9IChldmVudCkgPT4ge1xuXHRcdHRoaXMuZW1pdHRlci5lbWl0KFwic2Nyb2xsXCIsIHtcblx0XHRcdGRlbHRhWDogdGhpcy5sYXN0RGVsdGEueCxcblx0XHRcdGRlbHRhWTogdGhpcy5sYXN0RGVsdGEueSxcblx0XHRcdGV2ZW50XG5cdFx0fSk7XG5cdH07XG5cdC8qKiBFdmVudCBoYW5kbGVyIGZvciAnd2hlZWwnIGV2ZW50ICovXG5cdG9uV2hlZWwgPSAoZXZlbnQpID0+IHtcblx0XHRsZXQgeyBkZWx0YVgsIGRlbHRhWSwgZGVsdGFNb2RlIH0gPSBldmVudDtcblx0XHRjb25zdCBtdWx0aXBsaWVyWCA9IGdldERlbHRhTXVsdGlwbGllcihkZWx0YU1vZGUsIHRoaXMud2luZG93LndpZHRoKTtcblx0XHRjb25zdCBtdWx0aXBsaWVyWSA9IGdldERlbHRhTXVsdGlwbGllcihkZWx0YU1vZGUsIHRoaXMud2luZG93LmhlaWdodCk7XG5cdFx0ZGVsdGFYICo9IG11bHRpcGxpZXJYO1xuXHRcdGRlbHRhWSAqPSBtdWx0aXBsaWVyWTtcblx0XHRkZWx0YVggKj0gdGhpcy5vcHRpb25zLndoZWVsTXVsdGlwbGllcjtcblx0XHRkZWx0YVkgKj0gdGhpcy5vcHRpb25zLndoZWVsTXVsdGlwbGllcjtcblx0XHR0aGlzLmVtaXR0ZXIuZW1pdChcInNjcm9sbFwiLCB7XG5cdFx0XHRkZWx0YVgsXG5cdFx0XHRkZWx0YVksXG5cdFx0XHRldmVudFxuXHRcdH0pO1xuXHR9O1xuXHRvbldpbmRvd1Jlc2l6ZSA9ICgpID0+IHtcblx0XHR0aGlzLndpbmRvdyA9IHtcblx0XHRcdHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcblx0XHRcdGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0XG5cdFx0fTtcblx0fTtcbn07XG4vLyNlbmRyZWdpb25cbi8vI3JlZ2lvbiBwYWNrYWdlcy9jb3JlL3NyYy9sZW5pcy50c1xuY29uc3QgZGVmYXVsdEVhc2luZyA9ICh0KSA9PiBNYXRoLm1pbigxLCAxLjAwMSAtIDIgKiogKC0xMCAqIHQpKTtcbnZhciBMZW5pcyA9IGNsYXNzIHtcblx0X2lzU2Nyb2xsaW5nID0gZmFsc2U7XG5cdF9pc1N0b3BwZWQgPSBmYWxzZTtcblx0X2lzTG9ja2VkID0gZmFsc2U7XG5cdF9wcmV2ZW50TmV4dE5hdGl2ZVNjcm9sbEV2ZW50ID0gZmFsc2U7XG5cdF9yZXNldFZlbG9jaXR5VGltZW91dCA9IG51bGw7XG5cdF9yYWZJZCA9IG51bGw7XG5cdF9pc0RyYWdnaW5nU2VsZWN0aW9uID0gZmFsc2U7XG5cdHJlZHVjZWRNb3Rpb25NZWRpYVF1ZXJ5ID0gd2luZG93Lm1hdGNoTWVkaWEoXCIocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKVwiKTtcblx0LyoqXG5cdCogV2hldGhlciBvciBub3QgdGhlIHVzZXIgaXMgdG91Y2hpbmcgdGhlIHNjcmVlblxuXHQqL1xuXHRpc1RvdWNoaW5nO1xuXHQvKipcblx0KiBXaGV0aGVyIG9yIG5vdCB0aGUgZGV2aWNlIGlzIHJ1bm5pbmcgaU9TXG5cdCovXG5cdGlzSW9zO1xuXHQvKipcblx0KiBUaGUgdGltZSBpbiBtcyBzaW5jZSB0aGUgbGVuaXMgaW5zdGFuY2Ugd2FzIGNyZWF0ZWRcblx0Ki9cblx0dGltZSA9IDA7XG5cdC8qKlxuXHQqIFVzZXIgZGF0YSB0aGF0IHdpbGwgYmUgZm9yd2FyZGVkIHRocm91Z2ggdGhlIHNjcm9sbCBldmVudFxuXHQqXG5cdCogQGV4YW1wbGVcblx0KiBsZW5pcy5zY3JvbGxUbygxMDAsIHtcblx0KiAgIHVzZXJEYXRhOiB7XG5cdCogICAgIGZvbzogJ2Jhcidcblx0KiAgIH1cblx0KiB9KVxuXHQqL1xuXHR1c2VyRGF0YSA9IHt9O1xuXHQvKipcblx0KiBUaGUgbGFzdCB2ZWxvY2l0eSBvZiB0aGUgc2Nyb2xsXG5cdCovXG5cdGxhc3RWZWxvY2l0eSA9IDA7XG5cdC8qKlxuXHQqIFRoZSBjdXJyZW50IHZlbG9jaXR5IG9mIHRoZSBzY3JvbGxcblx0Ki9cblx0dmVsb2NpdHkgPSAwO1xuXHQvKipcblx0KiBUaGUgZGlyZWN0aW9uIG9mIHRoZSBzY3JvbGxcblx0Ki9cblx0ZGlyZWN0aW9uID0gMDtcblx0LyoqXG5cdCogVGhlIG9wdGlvbnMgcGFzc2VkIHRvIHRoZSBsZW5pcyBpbnN0YW5jZVxuXHQqL1xuXHRvcHRpb25zO1xuXHQvKipcblx0KiBUaGUgdGFyZ2V0IHNjcm9sbCB2YWx1ZVxuXHQqL1xuXHR0YXJnZXRTY3JvbGw7XG5cdC8qKlxuXHQqIFRoZSBhbmltYXRlZCBzY3JvbGwgdmFsdWVcblx0Ki9cblx0YW5pbWF0ZWRTY3JvbGw7XG5cdGFuaW1hdGUgPSBuZXcgQW5pbWF0ZSgpO1xuXHRlbWl0dGVyID0gbmV3IEVtaXR0ZXIoKTtcblx0ZGltZW5zaW9ucztcblx0dmlydHVhbFNjcm9sbDtcblx0Y29uc3RydWN0b3IoeyB3cmFwcGVyID0gd2luZG93LCBjb250ZW50ID0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LCBldmVudHNUYXJnZXQgPSB3cmFwcGVyLCBzbW9vdGhXaGVlbCA9IHRydWUsIHN5bmNUb3VjaCA9IGZhbHNlLCBzeW5jVG91Y2hMZXJwID0gLjA3NSwgdG91Y2hJbmVydGlhRXhwb25lbnQgPSAxLjcsIGR1cmF0aW9uLCBlYXNpbmcsIGxlcnAgPSAuMSwgaW5maW5pdGUgPSBmYWxzZSwgb3JpZW50YXRpb24gPSBcInZlcnRpY2FsXCIsIGdlc3R1cmVPcmllbnRhdGlvbiA9IG9yaWVudGF0aW9uID09PSBcImhvcml6b250YWxcIiA/IFwiYm90aFwiIDogXCJ2ZXJ0aWNhbFwiLCB0b3VjaE11bHRpcGxpZXIgPSAxLCB3aGVlbE11bHRpcGxpZXIgPSAxLCBhdXRvUmVzaXplID0gdHJ1ZSwgcHJldmVudCwgdmlydHVhbFNjcm9sbCwgb3ZlcnNjcm9sbCA9IHRydWUsIGF1dG9SYWYgPSBmYWxzZSwgYW5jaG9ycyA9IGZhbHNlLCBhdXRvVG9nZ2xlID0gZmFsc2UsIGFsbG93TmVzdGVkU2Nyb2xsID0gZmFsc2UsIF9fZXhwZXJpbWVudGFsX19uYWl2ZURpbWVuc2lvbnMgPSBmYWxzZSwgbmFpdmVEaW1lbnNpb25zID0gX19leHBlcmltZW50YWxfX25haXZlRGltZW5zaW9ucywgc3RvcEluZXJ0aWFPbk5hdmlnYXRlID0gZmFsc2UsIHJlc3BlY3RSZWR1Y2VkTW90aW9uID0gdHJ1ZSB9ID0ge30pIHtcblx0XHR3aW5kb3cubGVuaXNWZXJzaW9uID0gdmVyc2lvbjtcblx0XHRpZiAoIXdpbmRvdy5sZW5pcykgd2luZG93LmxlbmlzID0ge307XG5cdFx0d2luZG93LmxlbmlzLnZlcnNpb24gPSB2ZXJzaW9uO1xuXHRcdGlmIChvcmllbnRhdGlvbiA9PT0gXCJob3Jpem9udGFsXCIpIHdpbmRvdy5sZW5pcy5ob3Jpem9udGFsID0gdHJ1ZTtcblx0XHRpZiAoc3luY1RvdWNoID09PSB0cnVlKSB3aW5kb3cubGVuaXMudG91Y2ggPSB0cnVlO1xuXHRcdHRoaXMuaXNJb3MgPSAvKGlQYWR8aVBob25lfGlQb2QpL2cudGVzdChuYXZpZ2F0b3IudXNlckFnZW50KTtcblx0XHRpZiAoIXdyYXBwZXIgfHwgd3JhcHBlciA9PT0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50KSB3cmFwcGVyID0gd2luZG93O1xuXHRcdGlmICh0eXBlb2YgZHVyYXRpb24gPT09IFwibnVtYmVyXCIgJiYgdHlwZW9mIGVhc2luZyAhPT0gXCJmdW5jdGlvblwiKSBlYXNpbmcgPSBkZWZhdWx0RWFzaW5nO1xuXHRcdGVsc2UgaWYgKHR5cGVvZiBlYXNpbmcgPT09IFwiZnVuY3Rpb25cIiAmJiB0eXBlb2YgZHVyYXRpb24gIT09IFwibnVtYmVyXCIpIGR1cmF0aW9uID0gMTtcblx0XHR0aGlzLm9wdGlvbnMgPSB7XG5cdFx0XHR3cmFwcGVyLFxuXHRcdFx0Y29udGVudCxcblx0XHRcdGV2ZW50c1RhcmdldCxcblx0XHRcdHNtb290aFdoZWVsLFxuXHRcdFx0c3luY1RvdWNoLFxuXHRcdFx0c3luY1RvdWNoTGVycCxcblx0XHRcdHRvdWNoSW5lcnRpYUV4cG9uZW50LFxuXHRcdFx0ZHVyYXRpb24sXG5cdFx0XHRlYXNpbmcsXG5cdFx0XHRsZXJwLFxuXHRcdFx0aW5maW5pdGUsXG5cdFx0XHRnZXN0dXJlT3JpZW50YXRpb24sXG5cdFx0XHRvcmllbnRhdGlvbixcblx0XHRcdHRvdWNoTXVsdGlwbGllcixcblx0XHRcdHdoZWVsTXVsdGlwbGllcixcblx0XHRcdGF1dG9SZXNpemUsXG5cdFx0XHRwcmV2ZW50LFxuXHRcdFx0dmlydHVhbFNjcm9sbCxcblx0XHRcdG92ZXJzY3JvbGwsXG5cdFx0XHRhdXRvUmFmLFxuXHRcdFx0YW5jaG9ycyxcblx0XHRcdGF1dG9Ub2dnbGUsXG5cdFx0XHRhbGxvd05lc3RlZFNjcm9sbCxcblx0XHRcdG5haXZlRGltZW5zaW9ucyxcblx0XHRcdHN0b3BJbmVydGlhT25OYXZpZ2F0ZSxcblx0XHRcdHJlc3BlY3RSZWR1Y2VkTW90aW9uXG5cdFx0fTtcblx0XHR0aGlzLmRpbWVuc2lvbnMgPSBuZXcgRGltZW5zaW9ucyh3cmFwcGVyLCBjb250ZW50LCB7IGF1dG9SZXNpemUgfSk7XG5cdFx0dGhpcy51cGRhdGVDbGFzc05hbWUoKTtcblx0XHR0aGlzLnRhcmdldFNjcm9sbCA9IHRoaXMuYW5pbWF0ZWRTY3JvbGwgPSB0aGlzLmFjdHVhbFNjcm9sbDtcblx0XHR0aGlzLm9wdGlvbnMud3JhcHBlci5hZGRFdmVudExpc3RlbmVyKFwic2Nyb2xsXCIsIHRoaXMub25OYXRpdmVTY3JvbGwpO1xuXHRcdHRoaXMub3B0aW9ucy53cmFwcGVyLmFkZEV2ZW50TGlzdGVuZXIoXCJzY3JvbGxlbmRcIiwgdGhpcy5vblNjcm9sbEVuZCwgeyBjYXB0dXJlOiB0cnVlIH0pO1xuXHRcdGlmICh0aGlzLm9wdGlvbnMuYW5jaG9ycyB8fCB0aGlzLm9wdGlvbnMuc3RvcEluZXJ0aWFPbk5hdmlnYXRlKSB0aGlzLm9wdGlvbnMud3JhcHBlci5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgdGhpcy5vbkNsaWNrKTtcblx0XHR0aGlzLm9wdGlvbnMud3JhcHBlci5hZGRFdmVudExpc3RlbmVyKFwicG9pbnRlcmRvd25cIiwgdGhpcy5vblBvaW50ZXJEb3duKTtcblx0XHR0aGlzLnZpcnR1YWxTY3JvbGwgPSBuZXcgVmlydHVhbFNjcm9sbChldmVudHNUYXJnZXQsIHtcblx0XHRcdHRvdWNoTXVsdGlwbGllcixcblx0XHRcdHdoZWVsTXVsdGlwbGllclxuXHRcdH0pO1xuXHRcdHRoaXMudmlydHVhbFNjcm9sbC5vbihcInNjcm9sbFwiLCB0aGlzLm9uVmlydHVhbFNjcm9sbCk7XG5cdFx0aWYgKHRoaXMub3B0aW9ucy5hdXRvVG9nZ2xlKSB7XG5cdFx0XHR0aGlzLmNoZWNrT3ZlcmZsb3coKTtcblx0XHRcdHRoaXMucm9vdEVsZW1lbnQuYWRkRXZlbnRMaXN0ZW5lcihcInRyYW5zaXRpb25lbmRcIiwgdGhpcy5vblRyYW5zaXRpb25FbmQpO1xuXHRcdH1cblx0XHRpZiAodGhpcy5vcHRpb25zLmF1dG9SYWYpIHRoaXMuX3JhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmKTtcblx0fVxuXHQvKipcblx0KiBEZXN0cm95IHRoZSBsZW5pcyBpbnN0YW5jZSwgcmVtb3ZlIGFsbCBldmVudCBsaXN0ZW5lcnMgYW5kIGNsZWFuIHVwIHRoZSBjbGFzcyBuYW1lXG5cdCovXG5cdGRlc3Ryb3koKSB7XG5cdFx0dGhpcy5lbWl0dGVyLmRlc3Ryb3koKTtcblx0XHRpZiAodGhpcy5fcmVzZXRWZWxvY2l0eVRpbWVvdXQgIT09IG51bGwpIHtcblx0XHRcdGNsZWFyVGltZW91dCh0aGlzLl9yZXNldFZlbG9jaXR5VGltZW91dCk7XG5cdFx0XHR0aGlzLl9yZXNldFZlbG9jaXR5VGltZW91dCA9IG51bGw7XG5cdFx0fVxuXHRcdHRoaXMub3B0aW9ucy53cmFwcGVyLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJzY3JvbGxcIiwgdGhpcy5vbk5hdGl2ZVNjcm9sbCk7XG5cdFx0dGhpcy5vcHRpb25zLndyYXBwZXIucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInNjcm9sbGVuZFwiLCB0aGlzLm9uU2Nyb2xsRW5kLCB7IGNhcHR1cmU6IHRydWUgfSk7XG5cdFx0dGhpcy5vcHRpb25zLndyYXBwZXIucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInBvaW50ZXJkb3duXCIsIHRoaXMub25Qb2ludGVyRG93bik7XG5cdFx0aWYgKHRoaXMub3B0aW9ucy5hbmNob3JzIHx8IHRoaXMub3B0aW9ucy5zdG9wSW5lcnRpYU9uTmF2aWdhdGUpIHRoaXMub3B0aW9ucy53cmFwcGVyLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCB0aGlzLm9uQ2xpY2spO1xuXHRcdHRoaXMudmlydHVhbFNjcm9sbC5kZXN0cm95KCk7XG5cdFx0dGhpcy5kaW1lbnNpb25zLmRlc3Ryb3koKTtcblx0XHR0aGlzLmNsZWFuVXBDbGFzc05hbWUoKTtcblx0XHRpZiAodGhpcy5fcmFmSWQpIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMuX3JhZklkKTtcblx0fVxuXHRvbihldmVudCwgY2FsbGJhY2spIHtcblx0XHRyZXR1cm4gdGhpcy5lbWl0dGVyLm9uKGV2ZW50LCBjYWxsYmFjayk7XG5cdH1cblx0b2ZmKGV2ZW50LCBjYWxsYmFjaykge1xuXHRcdHJldHVybiB0aGlzLmVtaXR0ZXIub2ZmKGV2ZW50LCBjYWxsYmFjayk7XG5cdH1cblx0b25TY3JvbGxFbmQgPSAoZSkgPT4ge1xuXHRcdGlmICghKGUgaW5zdGFuY2VvZiBDdXN0b21FdmVudCkpIHtcblx0XHRcdGlmICh0aGlzLmlzU2Nyb2xsaW5nID09PSBcInNtb290aFwiIHx8IHRoaXMuaXNTY3JvbGxpbmcgPT09IGZhbHNlKSBlLnN0b3BQcm9wYWdhdGlvbigpO1xuXHRcdH1cblx0fTtcblx0ZGlzcGF0Y2hTY3JvbGxlbmRFdmVudCA9ICgpID0+IHtcblx0XHR0aGlzLm9wdGlvbnMud3JhcHBlci5kaXNwYXRjaEV2ZW50KG5ldyBDdXN0b21FdmVudChcInNjcm9sbGVuZFwiLCB7XG5cdFx0XHRidWJibGVzOiB0aGlzLm9wdGlvbnMud3JhcHBlciA9PT0gd2luZG93LFxuXHRcdFx0ZGV0YWlsOiB7IGxlbmlzU2Nyb2xsRW5kOiB0cnVlIH1cblx0XHR9KSk7XG5cdH07XG5cdGdldCBvdmVyZmxvdygpIHtcblx0XHRjb25zdCBwcm9wZXJ0eSA9IHRoaXMuaXNIb3Jpem9udGFsID8gXCJvdmVyZmxvdy14XCIgOiBcIm92ZXJmbG93LXlcIjtcblx0XHRyZXR1cm4gZ2V0Q29tcHV0ZWRTdHlsZSh0aGlzLnJvb3RFbGVtZW50KVtwcm9wZXJ0eV07XG5cdH1cblx0Y2hlY2tPdmVyZmxvdygpIHtcblx0XHRpZiAoW1wiaGlkZGVuXCIsIFwiY2xpcFwiXS5pbmNsdWRlcyh0aGlzLm92ZXJmbG93KSkgdGhpcy5pbnRlcm5hbFN0b3AoKTtcblx0XHRlbHNlIHRoaXMuaW50ZXJuYWxTdGFydCgpO1xuXHR9XG5cdG9uVHJhbnNpdGlvbkVuZCA9IChldmVudCkgPT4ge1xuXHRcdGlmIChldmVudC5wcm9wZXJ0eU5hbWU/LmluY2x1ZGVzKFwib3ZlcmZsb3dcIikgJiYgZXZlbnQudGFyZ2V0ID09PSB0aGlzLnJvb3RFbGVtZW50KSB0aGlzLmNoZWNrT3ZlcmZsb3coKTtcblx0fTtcblx0c2V0U2Nyb2xsKHNjcm9sbCkge1xuXHRcdGlmICh0aGlzLmlzSG9yaXpvbnRhbCkgdGhpcy5vcHRpb25zLndyYXBwZXIuc2Nyb2xsVG8oe1xuXHRcdFx0bGVmdDogc2Nyb2xsLFxuXHRcdFx0YmVoYXZpb3I6IFwiaW5zdGFudFwiXG5cdFx0fSk7XG5cdFx0ZWxzZSB0aGlzLm9wdGlvbnMud3JhcHBlci5zY3JvbGxUbyh7XG5cdFx0XHR0b3A6IHNjcm9sbCxcblx0XHRcdGJlaGF2aW9yOiBcImluc3RhbnRcIlxuXHRcdH0pO1xuXHR9XG5cdG9uQ2xpY2sgPSAoZXZlbnQpID0+IHtcblx0XHRjb25zdCBsaW5rRWxlbWVudHNVcmxzID0gZXZlbnQuY29tcG9zZWRQYXRoKCkuZmlsdGVyKChub2RlKSA9PiBub2RlIGluc3RhbmNlb2YgSFRNTEFuY2hvckVsZW1lbnQgJiYgbm9kZS5ocmVmKS5tYXAoKGVsZW1lbnQpID0+IG5ldyBVUkwoZWxlbWVudC5ocmVmKSk7XG5cdFx0Y29uc3QgY3VycmVudFVybCA9IG5ldyBVUkwod2luZG93LmxvY2F0aW9uLmhyZWYpO1xuXHRcdGlmICh0aGlzLm9wdGlvbnMuYW5jaG9ycykge1xuXHRcdFx0Y29uc3QgYW5jaG9yRWxlbWVudFVybCA9IGxpbmtFbGVtZW50c1VybHMuZmluZCgodGFyZ2V0VXJsKSA9PiBjdXJyZW50VXJsLmhvc3QgPT09IHRhcmdldFVybC5ob3N0ICYmIGN1cnJlbnRVcmwucGF0aG5hbWUgPT09IHRhcmdldFVybC5wYXRobmFtZSAmJiB0YXJnZXRVcmwuaGFzaCk7XG5cdFx0XHRpZiAoYW5jaG9yRWxlbWVudFVybCkge1xuXHRcdFx0XHRjb25zdCBvcHRpb25zID0gdHlwZW9mIHRoaXMub3B0aW9ucy5hbmNob3JzID09PSBcIm9iamVjdFwiICYmIHRoaXMub3B0aW9ucy5hbmNob3JzID8gdGhpcy5vcHRpb25zLmFuY2hvcnMgOiB2b2lkIDA7XG5cdFx0XHRcdGNvbnN0IHRhcmdldCA9IGRlY29kZVVSSUNvbXBvbmVudChhbmNob3JFbGVtZW50VXJsLmhhc2gpO1xuXHRcdFx0XHR0aGlzLnNjcm9sbFRvKHRhcmdldCwgb3B0aW9ucyk7XG5cdFx0XHRcdHJldHVybjtcblx0XHRcdH1cblx0XHR9XG5cdFx0aWYgKHRoaXMub3B0aW9ucy5zdG9wSW5lcnRpYU9uTmF2aWdhdGUpIHtcblx0XHRcdGlmIChsaW5rRWxlbWVudHNVcmxzLnNvbWUoKHRhcmdldFVybCkgPT4gY3VycmVudFVybC5ob3N0ID09PSB0YXJnZXRVcmwuaG9zdCAmJiBjdXJyZW50VXJsLnBhdGhuYW1lICE9PSB0YXJnZXRVcmwucGF0aG5hbWUpKSB7XG5cdFx0XHRcdHRoaXMucmVzZXQoKTtcblx0XHRcdFx0cmV0dXJuO1xuXHRcdFx0fVxuXHRcdH1cblx0fTtcblx0b25Qb2ludGVyRG93biA9IChldmVudCkgPT4ge1xuXHRcdGlmIChldmVudC5idXR0b24gPT09IDEpIHRoaXMucmVzZXQoKTtcblx0fTtcblx0aXNUb3VjaE9uU2VsZWN0aW9uSGFuZGxlKGV2ZW50KSB7XG5cdFx0Y29uc3Qgc2VsZWN0aW9uID0gd2luZG93LmdldFNlbGVjdGlvbigpO1xuXHRcdGlmICghc2VsZWN0aW9uIHx8IHNlbGVjdGlvbi5pc0NvbGxhcHNlZCB8fCBzZWxlY3Rpb24ucmFuZ2VDb3VudCA9PT0gMCkgcmV0dXJuIGZhbHNlO1xuXHRcdGNvbnN0IHRvdWNoID0gZXZlbnQudGFyZ2V0VG91Y2hlc1swXSA/PyBldmVudC5jaGFuZ2VkVG91Y2hlc1swXTtcblx0XHRpZiAoIXRvdWNoKSByZXR1cm4gZmFsc2U7XG5cdFx0Y29uc3QgcmVjdHMgPSBzZWxlY3Rpb24uZ2V0UmFuZ2VBdCgwKS5nZXRDbGllbnRSZWN0cygpO1xuXHRcdGlmIChyZWN0cy5sZW5ndGggPT09IDApIHJldHVybiBmYWxzZTtcblx0XHRjb25zdCBmaXJzdCA9IHJlY3RzWzBdO1xuXHRcdGNvbnN0IGxhc3QgPSByZWN0c1tyZWN0cy5sZW5ndGggLSAxXTtcblx0XHRjb25zdCBIQU5ETEVfUkFESVVTID0gNDA7XG5cdFx0Y29uc3QgbmVhclN0YXJ0ID0gTWF0aC5oeXBvdCh0b3VjaC5jbGllbnRYIC0gZmlyc3QubGVmdCwgdG91Y2guY2xpZW50WSAtIGZpcnN0LnRvcCkgPD0gSEFORExFX1JBRElVUztcblx0XHRjb25zdCBuZWFyRW5kID0gTWF0aC5oeXBvdCh0b3VjaC5jbGllbnRYIC0gbGFzdC5yaWdodCwgdG91Y2guY2xpZW50WSAtIGxhc3QuYm90dG9tKSA8PSBIQU5ETEVfUkFESVVTO1xuXHRcdHJldHVybiBuZWFyU3RhcnQgfHwgbmVhckVuZDtcblx0fVxuXHRvblZpcnR1YWxTY3JvbGwgPSAoZGF0YSkgPT4ge1xuXHRcdGlmICh0eXBlb2YgdGhpcy5vcHRpb25zLnZpcnR1YWxTY3JvbGwgPT09IFwiZnVuY3Rpb25cIiAmJiB0aGlzLm9wdGlvbnMudmlydHVhbFNjcm9sbChkYXRhKSA9PT0gZmFsc2UpIHJldHVybjtcblx0XHRjb25zdCB7IGRlbHRhWCwgZGVsdGFZLCBldmVudCB9ID0gZGF0YTtcblx0XHR0aGlzLmVtaXR0ZXIuZW1pdChcInZpcnR1YWwtc2Nyb2xsXCIsIHtcblx0XHRcdGRlbHRhWCxcblx0XHRcdGRlbHRhWSxcblx0XHRcdGV2ZW50XG5cdFx0fSk7XG5cdFx0aWYgKGV2ZW50LmN0cmxLZXkpIHJldHVybjtcblx0XHRpZiAoZXZlbnQubGVuaXNTdG9wUHJvcGFnYXRpb24pIHJldHVybjtcblx0XHRjb25zdCBpc1RvdWNoID0gZXZlbnQudHlwZS5pbmNsdWRlcyhcInRvdWNoXCIpO1xuXHRcdGNvbnN0IGlzV2hlZWwgPSBldmVudC50eXBlLmluY2x1ZGVzKFwid2hlZWxcIik7XG5cdFx0aWYgKGlzVG91Y2ggJiYgdGhpcy5pc0lvcykge1xuXHRcdFx0aWYgKGV2ZW50LnR5cGUgPT09IFwidG91Y2hzdGFydFwiKSB0aGlzLl9pc0RyYWdnaW5nU2VsZWN0aW9uID0gdGhpcy5pc1RvdWNoT25TZWxlY3Rpb25IYW5kbGUoZXZlbnQpO1xuXHRcdFx0aWYgKHRoaXMuX2lzRHJhZ2dpbmdTZWxlY3Rpb24pIHtcblx0XHRcdFx0aWYgKGV2ZW50LnR5cGUgPT09IFwidG91Y2hlbmRcIikgdGhpcy5faXNEcmFnZ2luZ1NlbGVjdGlvbiA9IGZhbHNlO1xuXHRcdFx0XHRyZXR1cm47XG5cdFx0XHR9XG5cdFx0fVxuXHRcdHRoaXMuaXNUb3VjaGluZyA9IGV2ZW50LnR5cGUgPT09IFwidG91Y2hzdGFydFwiIHx8IGV2ZW50LnR5cGUgPT09IFwidG91Y2htb3ZlXCI7XG5cdFx0Y29uc3QgaXNDbGlja09yVGFwID0gZGVsdGFYID09PSAwICYmIGRlbHRhWSA9PT0gMDtcblx0XHRpZiAodGhpcy5vcHRpb25zLnN5bmNUb3VjaCAmJiBpc1RvdWNoICYmIGV2ZW50LnR5cGUgPT09IFwidG91Y2hzdGFydFwiICYmIGlzQ2xpY2tPclRhcCAmJiAhdGhpcy5pc1N0b3BwZWQgJiYgIXRoaXMuaXNMb2NrZWQpIHtcblx0XHRcdHRoaXMucmVzZXQoKTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cdFx0Y29uc3QgaXNVbmtub3duR2VzdHVyZSA9IHRoaXMub3B0aW9ucy5nZXN0dXJlT3JpZW50YXRpb24gPT09IFwidmVydGljYWxcIiAmJiBkZWx0YVkgPT09IDAgfHwgdGhpcy5vcHRpb25zLmdlc3R1cmVPcmllbnRhdGlvbiA9PT0gXCJob3Jpem9udGFsXCIgJiYgZGVsdGFYID09PSAwO1xuXHRcdGlmIChpc0NsaWNrT3JUYXAgfHwgaXNVbmtub3duR2VzdHVyZSkgcmV0dXJuO1xuXHRcdGxldCBjb21wb3NlZFBhdGggPSBldmVudC5jb21wb3NlZFBhdGgoKTtcblx0XHRjb21wb3NlZFBhdGggPSBjb21wb3NlZFBhdGguc2xpY2UoMCwgY29tcG9zZWRQYXRoLmluZGV4T2YodGhpcy5yb290RWxlbWVudCkpO1xuXHRcdGNvbnN0IHByZXZlbnQgPSB0aGlzLm9wdGlvbnMucHJldmVudDtcblx0XHRjb25zdCBnZXN0dXJlT3JpZW50YXRpb24gPSBNYXRoLmFicyhkZWx0YVgpID49IE1hdGguYWJzKGRlbHRhWSkgPyBcImhvcml6b250YWxcIiA6IFwidmVydGljYWxcIjtcblx0XHRpZiAoY29tcG9zZWRQYXRoLmZpbmQoKG5vZGUpID0+IG5vZGUgaW5zdGFuY2VvZiBIVE1MRWxlbWVudCAmJiAodHlwZW9mIHByZXZlbnQgPT09IFwiZnVuY3Rpb25cIiAmJiBwcmV2ZW50Py4obm9kZSkgfHwgbm9kZS5oYXNBdHRyaWJ1dGU/LihcImRhdGEtbGVuaXMtcHJldmVudFwiKSB8fCBnZXN0dXJlT3JpZW50YXRpb24gPT09IFwidmVydGljYWxcIiAmJiBub2RlLmhhc0F0dHJpYnV0ZT8uKFwiZGF0YS1sZW5pcy1wcmV2ZW50LXZlcnRpY2FsXCIpIHx8IGdlc3R1cmVPcmllbnRhdGlvbiA9PT0gXCJob3Jpem9udGFsXCIgJiYgbm9kZS5oYXNBdHRyaWJ1dGU/LihcImRhdGEtbGVuaXMtcHJldmVudC1ob3Jpem9udGFsXCIpIHx8IGlzVG91Y2ggJiYgbm9kZS5oYXNBdHRyaWJ1dGU/LihcImRhdGEtbGVuaXMtcHJldmVudC10b3VjaFwiKSB8fCBpc1doZWVsICYmIG5vZGUuaGFzQXR0cmlidXRlPy4oXCJkYXRhLWxlbmlzLXByZXZlbnQtd2hlZWxcIikgfHwgdGhpcy5vcHRpb25zLmFsbG93TmVzdGVkU2Nyb2xsICYmIHRoaXMuaGFzTmVzdGVkU2Nyb2xsKG5vZGUsIHtcblx0XHRcdGRlbHRhWCxcblx0XHRcdGRlbHRhWVxuXHRcdH0pKSkpIHJldHVybjtcblx0XHRpZiAodGhpcy5pc1N0b3BwZWQgfHwgdGhpcy5pc0xvY2tlZCkge1xuXHRcdFx0aWYgKGV2ZW50LmNhbmNlbGFibGUpIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXHRcdGlmICghKHRoaXMub3B0aW9ucy5zeW5jVG91Y2ggJiYgaXNUb3VjaCB8fCB0aGlzLm9wdGlvbnMuc21vb3RoV2hlZWwgJiYgaXNXaGVlbCkpIHtcblx0XHRcdHRoaXMuaXNTY3JvbGxpbmcgPSBcIm5hdGl2ZVwiO1xuXHRcdFx0dGhpcy5hbmltYXRlLnN0b3AoKTtcblx0XHRcdGV2ZW50LmxlbmlzU3RvcFByb3BhZ2F0aW9uID0gdHJ1ZTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cdFx0bGV0IGRlbHRhID0gZGVsdGFZO1xuXHRcdGlmICh0aGlzLm9wdGlvbnMuZ2VzdHVyZU9yaWVudGF0aW9uID09PSBcImJvdGhcIikgZGVsdGEgPSBNYXRoLmFicyhkZWx0YVkpID4gTWF0aC5hYnMoZGVsdGFYKSA/IGRlbHRhWSA6IGRlbHRhWDtcblx0XHRlbHNlIGlmICh0aGlzLm9wdGlvbnMuZ2VzdHVyZU9yaWVudGF0aW9uID09PSBcImhvcml6b250YWxcIikgZGVsdGEgPSBkZWx0YVg7XG5cdFx0aWYgKCF0aGlzLm9wdGlvbnMub3ZlcnNjcm9sbCB8fCB0aGlzLm9wdGlvbnMuaW5maW5pdGUgfHwgdGhpcy5vcHRpb25zLndyYXBwZXIgIT09IHdpbmRvdyAmJiB0aGlzLmxpbWl0ID4gMCAmJiAodGhpcy5hbmltYXRlZFNjcm9sbCA+IDAgJiYgdGhpcy5hbmltYXRlZFNjcm9sbCA8IHRoaXMubGltaXQgfHwgdGhpcy5hbmltYXRlZFNjcm9sbCA9PT0gMCAmJiBkZWx0YVkgPiAwIHx8IHRoaXMuYW5pbWF0ZWRTY3JvbGwgPT09IHRoaXMubGltaXQgJiYgZGVsdGFZIDwgMCkpIGV2ZW50LmxlbmlzU3RvcFByb3BhZ2F0aW9uID0gdHJ1ZTtcblx0XHRpZiAoZXZlbnQuY2FuY2VsYWJsZSkgZXZlbnQucHJldmVudERlZmF1bHQoKTtcblx0XHRjb25zdCBpc1N5bmNUb3VjaCA9IGlzVG91Y2ggJiYgdGhpcy5vcHRpb25zLnN5bmNUb3VjaDtcblx0XHRjb25zdCBoYXNUb3VjaEluZXJ0aWEgPSBpc1RvdWNoICYmIGV2ZW50LnR5cGUgPT09IFwidG91Y2hlbmRcIjtcblx0XHRpZiAoaGFzVG91Y2hJbmVydGlhKSBkZWx0YSA9IE1hdGguc2lnbihkZWx0YSkgKiBNYXRoLmFicyh0aGlzLnZlbG9jaXR5KSAqKiB0aGlzLm9wdGlvbnMudG91Y2hJbmVydGlhRXhwb25lbnQ7XG5cdFx0dGhpcy5zY3JvbGxUbyh0aGlzLnRhcmdldFNjcm9sbCArIGRlbHRhLCB7XG5cdFx0XHRwcm9ncmFtbWF0aWM6IGZhbHNlLFxuXHRcdFx0Li4uaXNTeW5jVG91Y2ggPyB7IGxlcnA6IGhhc1RvdWNoSW5lcnRpYSA/IHRoaXMub3B0aW9ucy5zeW5jVG91Y2hMZXJwIDogMSB9IDoge1xuXHRcdFx0XHRsZXJwOiB0aGlzLm9wdGlvbnMubGVycCxcblx0XHRcdFx0ZHVyYXRpb246IHRoaXMub3B0aW9ucy5kdXJhdGlvbixcblx0XHRcdFx0ZWFzaW5nOiB0aGlzLm9wdGlvbnMuZWFzaW5nXG5cdFx0XHR9XG5cdFx0fSk7XG5cdH07XG5cdC8qKlxuXHQqIEZvcmNlIGxlbmlzIHRvIHJlY2FsY3VsYXRlIHRoZSBkaW1lbnNpb25zXG5cdCovXG5cdHJlc2l6ZSgpIHtcblx0XHR0aGlzLmRpbWVuc2lvbnMucmVzaXplKCk7XG5cdFx0dGhpcy5hbmltYXRlZFNjcm9sbCA9IHRoaXMudGFyZ2V0U2Nyb2xsID0gdGhpcy5hY3R1YWxTY3JvbGw7XG5cdFx0dGhpcy5lbWl0KCk7XG5cdH1cblx0ZW1pdCgpIHtcblx0XHR0aGlzLmVtaXR0ZXIuZW1pdChcInNjcm9sbFwiLCB0aGlzKTtcblx0fVxuXHRvbk5hdGl2ZVNjcm9sbCA9ICgpID0+IHtcblx0XHRpZiAodGhpcy5fcmVzZXRWZWxvY2l0eVRpbWVvdXQgIT09IG51bGwpIHtcblx0XHRcdGNsZWFyVGltZW91dCh0aGlzLl9yZXNldFZlbG9jaXR5VGltZW91dCk7XG5cdFx0XHR0aGlzLl9yZXNldFZlbG9jaXR5VGltZW91dCA9IG51bGw7XG5cdFx0fVxuXHRcdGlmICh0aGlzLl9wcmV2ZW50TmV4dE5hdGl2ZVNjcm9sbEV2ZW50KSB7XG5cdFx0XHR0aGlzLl9wcmV2ZW50TmV4dE5hdGl2ZVNjcm9sbEV2ZW50ID0gZmFsc2U7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXHRcdGlmICh0aGlzLmlzU2Nyb2xsaW5nID09PSBmYWxzZSB8fCB0aGlzLmlzU2Nyb2xsaW5nID09PSBcIm5hdGl2ZVwiKSB7XG5cdFx0XHRjb25zdCBsYXN0U2Nyb2xsID0gdGhpcy5hbmltYXRlZFNjcm9sbDtcblx0XHRcdHRoaXMuYW5pbWF0ZWRTY3JvbGwgPSB0aGlzLnRhcmdldFNjcm9sbCA9IHRoaXMuYWN0dWFsU2Nyb2xsO1xuXHRcdFx0dGhpcy5sYXN0VmVsb2NpdHkgPSB0aGlzLnZlbG9jaXR5O1xuXHRcdFx0dGhpcy52ZWxvY2l0eSA9IHRoaXMuYW5pbWF0ZWRTY3JvbGwgLSBsYXN0U2Nyb2xsO1xuXHRcdFx0dGhpcy5kaXJlY3Rpb24gPSBNYXRoLnNpZ24odGhpcy5hbmltYXRlZFNjcm9sbCAtIGxhc3RTY3JvbGwpO1xuXHRcdFx0aWYgKCF0aGlzLmlzU3RvcHBlZCkgdGhpcy5pc1Njcm9sbGluZyA9IFwibmF0aXZlXCI7XG5cdFx0XHR0aGlzLmVtaXQoKTtcblx0XHRcdGlmICh0aGlzLnZlbG9jaXR5ICE9PSAwKSB0aGlzLl9yZXNldFZlbG9jaXR5VGltZW91dCA9IHNldFRpbWVvdXQoKCkgPT4ge1xuXHRcdFx0XHR0aGlzLmxhc3RWZWxvY2l0eSA9IHRoaXMudmVsb2NpdHk7XG5cdFx0XHRcdHRoaXMudmVsb2NpdHkgPSAwO1xuXHRcdFx0XHR0aGlzLmlzU2Nyb2xsaW5nID0gZmFsc2U7XG5cdFx0XHRcdHRoaXMuZW1pdCgpO1xuXHRcdFx0fSwgNDAwKTtcblx0XHR9XG5cdH07XG5cdHJlc2V0KCkge1xuXHRcdHRoaXMuaXNMb2NrZWQgPSBmYWxzZTtcblx0XHR0aGlzLmlzU2Nyb2xsaW5nID0gZmFsc2U7XG5cdFx0dGhpcy5hbmltYXRlZFNjcm9sbCA9IHRoaXMudGFyZ2V0U2Nyb2xsID0gdGhpcy5hY3R1YWxTY3JvbGw7XG5cdFx0dGhpcy5sYXN0VmVsb2NpdHkgPSB0aGlzLnZlbG9jaXR5ID0gMDtcblx0XHR0aGlzLmFuaW1hdGUuc3RvcCgpO1xuXHR9XG5cdC8qKlxuXHQqIFN0YXJ0IGxlbmlzIHNjcm9sbCBhZnRlciBpdCBoYXMgYmVlbiBzdG9wcGVkXG5cdCovXG5cdHN0YXJ0KCkge1xuXHRcdGlmICghdGhpcy5pc1N0b3BwZWQpIHJldHVybjtcblx0XHRpZiAodGhpcy5vcHRpb25zLmF1dG9Ub2dnbGUpIHtcblx0XHRcdHRoaXMucm9vdEVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJvdmVyZmxvd1wiKTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cdFx0dGhpcy5pbnRlcm5hbFN0YXJ0KCk7XG5cdH1cblx0aW50ZXJuYWxTdGFydCgpIHtcblx0XHRpZiAoIXRoaXMuaXNTdG9wcGVkKSByZXR1cm47XG5cdFx0dGhpcy5yZXNldCgpO1xuXHRcdHRoaXMuaXNTdG9wcGVkID0gZmFsc2U7XG5cdFx0dGhpcy5lbWl0KCk7XG5cdH1cblx0LyoqXG5cdCogU3RvcCBsZW5pcyBzY3JvbGxcblx0Ki9cblx0c3RvcCgpIHtcblx0XHRpZiAodGhpcy5pc1N0b3BwZWQpIHJldHVybjtcblx0XHRpZiAodGhpcy5vcHRpb25zLmF1dG9Ub2dnbGUpIHtcblx0XHRcdHRoaXMucm9vdEVsZW1lbnQuc3R5bGUuc2V0UHJvcGVydHkoXCJvdmVyZmxvd1wiLCBcImNsaXBcIik7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXHRcdHRoaXMuaW50ZXJuYWxTdG9wKCk7XG5cdH1cblx0aW50ZXJuYWxTdG9wKCkge1xuXHRcdGlmICh0aGlzLmlzU3RvcHBlZCkgcmV0dXJuO1xuXHRcdHRoaXMucmVzZXQoKTtcblx0XHR0aGlzLmlzU3RvcHBlZCA9IHRydWU7XG5cdFx0dGhpcy5lbWl0KCk7XG5cdH1cblx0LyoqXG5cdCogUmVxdWVzdEFuaW1hdGlvbkZyYW1lIGZvciBsZW5pc1xuXHQqXG5cdCogQHBhcmFtIHRpbWUgVGhlIHRpbWUgaW4gbXMgZnJvbSBhbiBleHRlcm5hbCBjbG9jayBsaWtlIGByZXF1ZXN0QW5pbWF0aW9uRnJhbWVgIG9yIFRlbXB1c1xuXHQqL1xuXHRyYWYgPSAodGltZSkgPT4ge1xuXHRcdGNvbnN0IGRlbHRhVGltZSA9IHRpbWUgLSAodGhpcy50aW1lIHx8IHRpbWUpO1xuXHRcdHRoaXMudGltZSA9IHRpbWU7XG5cdFx0dGhpcy5hbmltYXRlLmFkdmFuY2UoZGVsdGFUaW1lICogLjAwMSk7XG5cdFx0aWYgKHRoaXMub3B0aW9ucy5hdXRvUmFmKSB0aGlzLl9yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLnJhZik7XG5cdH07XG5cdC8qKlxuXHQqIFNjcm9sbCB0byBhIHRhcmdldCB2YWx1ZVxuXHQqXG5cdCogQHBhcmFtIHRhcmdldCBUaGUgdGFyZ2V0IHZhbHVlIHRvIHNjcm9sbCB0b1xuXHQqIEBwYXJhbSBvcHRpb25zIFRoZSBvcHRpb25zIGZvciB0aGUgc2Nyb2xsXG5cdCpcblx0KiBAZXhhbXBsZVxuXHQqIGxlbmlzLnNjcm9sbFRvKDEwMCwge1xuXHQqICAgb2Zmc2V0OiAxMDAsXG5cdCogICBkdXJhdGlvbjogMSxcblx0KiAgIGVhc2luZzogKHQpID0+IDEgLSBNYXRoLmNvcygodCAqIE1hdGguUEkpIC8gMiksXG5cdCogICBsZXJwOiAwLjEsXG5cdCogICBvblN0YXJ0OiAoKSA9PiB7XG5cdCogICAgIGNvbnNvbGUubG9nKCdvblN0YXJ0Jylcblx0KiAgIH0sXG5cdCogICBvbkNvbXBsZXRlOiAoKSA9PiB7XG5cdCogICAgIGNvbnNvbGUubG9nKCdvbkNvbXBsZXRlJylcblx0KiAgIH0sXG5cdCogfSlcblx0Ki9cblx0c2Nyb2xsVG8oX3RhcmdldCwgeyBvZmZzZXQgPSAwLCBpbW1lZGlhdGUgPSBmYWxzZSwgbG9jayA9IGZhbHNlLCBwcm9ncmFtbWF0aWMgPSB0cnVlLCBsZXJwID0gcHJvZ3JhbW1hdGljID8gdGhpcy5vcHRpb25zLmxlcnAgOiB2b2lkIDAsIGR1cmF0aW9uID0gcHJvZ3JhbW1hdGljID8gdGhpcy5vcHRpb25zLmR1cmF0aW9uIDogdm9pZCAwLCBlYXNpbmcgPSBwcm9ncmFtbWF0aWMgPyB0aGlzLm9wdGlvbnMuZWFzaW5nIDogdm9pZCAwLCBvblN0YXJ0LCBvbkNvbXBsZXRlLCBmb3JjZSA9IGZhbHNlLCB1c2VyRGF0YSB9ID0ge30pIHtcblx0XHRpZiAodGhpcy5wcmVmZXJzUmVkdWNlZE1vdGlvbikgaWYgKHByb2dyYW1tYXRpYykgaW1tZWRpYXRlID0gdHJ1ZTtcblx0XHRlbHNlIHtcblx0XHRcdGxlcnAgPSAxO1xuXHRcdFx0ZHVyYXRpb24gPSB2b2lkIDA7XG5cdFx0XHRlYXNpbmcgPSB2b2lkIDA7XG5cdFx0fVxuXHRcdGlmICgodGhpcy5pc1N0b3BwZWQgfHwgdGhpcy5pc0xvY2tlZCkgJiYgIWZvcmNlKSByZXR1cm47XG5cdFx0bGV0IHRhcmdldCA9IF90YXJnZXQ7XG5cdFx0bGV0IGFkanVzdGVkT2Zmc2V0ID0gb2Zmc2V0O1xuXHRcdGlmICh0eXBlb2YgdGFyZ2V0ID09PSBcInN0cmluZ1wiICYmIFtcblx0XHRcdFwidG9wXCIsXG5cdFx0XHRcImxlZnRcIixcblx0XHRcdFwic3RhcnRcIixcblx0XHRcdFwiI1wiXG5cdFx0XS5pbmNsdWRlcyh0YXJnZXQpKSB0YXJnZXQgPSAwO1xuXHRcdGVsc2UgaWYgKHR5cGVvZiB0YXJnZXQgPT09IFwic3RyaW5nXCIgJiYgW1xuXHRcdFx0XCJib3R0b21cIixcblx0XHRcdFwicmlnaHRcIixcblx0XHRcdFwiZW5kXCJcblx0XHRdLmluY2x1ZGVzKHRhcmdldCkpIHRhcmdldCA9IHRoaXMubGltaXQ7XG5cdFx0ZWxzZSB7XG5cdFx0XHRsZXQgbm9kZSA9IG51bGw7XG5cdFx0XHRpZiAodHlwZW9mIHRhcmdldCA9PT0gXCJzdHJpbmdcIikge1xuXHRcdFx0XHRub2RlID0gdGFyZ2V0LnN0YXJ0c1dpdGgoXCIjXCIpID8gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQodGFyZ2V0LnNsaWNlKDEpKSA6IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IodGFyZ2V0KTtcblx0XHRcdFx0aWYgKCFub2RlKSBpZiAodGFyZ2V0ID09PSBcIiN0b3BcIikgdGFyZ2V0ID0gMDtcblx0XHRcdFx0ZWxzZSBjb25zb2xlLndhcm4oXCJMZW5pczogVGFyZ2V0IG5vdCBmb3VuZFwiLCB0YXJnZXQpO1xuXHRcdFx0fSBlbHNlIGlmICh0YXJnZXQgaW5zdGFuY2VvZiBFbGVtZW50KSBub2RlID0gdGFyZ2V0O1xuXHRcdFx0aWYgKG5vZGUpIHtcblx0XHRcdFx0aWYgKHRoaXMub3B0aW9ucy53cmFwcGVyICE9PSB3aW5kb3cpIHtcblx0XHRcdFx0XHRjb25zdCB3cmFwcGVyUmVjdCA9IHRoaXMucm9vdEVsZW1lbnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG5cdFx0XHRcdFx0YWRqdXN0ZWRPZmZzZXQgLT0gdGhpcy5pc0hvcml6b250YWwgPyB3cmFwcGVyUmVjdC5sZWZ0IDogd3JhcHBlclJlY3QudG9wO1xuXHRcdFx0XHR9XG5cdFx0XHRcdGNvbnN0IHJlY3QgPSBub2RlLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuXHRcdFx0XHRjb25zdCB0YXJnZXRTdHlsZSA9IGdldENvbXB1dGVkU3R5bGUobm9kZSk7XG5cdFx0XHRcdGNvbnN0IHNjcm9sbE1hcmdpbiA9IHRoaXMuaXNIb3Jpem9udGFsID8gTnVtYmVyLnBhcnNlRmxvYXQodGFyZ2V0U3R5bGUuc2Nyb2xsTWFyZ2luTGVmdCkgOiBOdW1iZXIucGFyc2VGbG9hdCh0YXJnZXRTdHlsZS5zY3JvbGxNYXJnaW5Ub3ApO1xuXHRcdFx0XHRjb25zdCBjb250YWluZXJTdHlsZSA9IGdldENvbXB1dGVkU3R5bGUodGhpcy5yb290RWxlbWVudCk7XG5cdFx0XHRcdGNvbnN0IHNjcm9sbFBhZGRpbmcgPSB0aGlzLmlzSG9yaXpvbnRhbCA/IE51bWJlci5wYXJzZUZsb2F0KGNvbnRhaW5lclN0eWxlLnNjcm9sbFBhZGRpbmdMZWZ0KSA6IE51bWJlci5wYXJzZUZsb2F0KGNvbnRhaW5lclN0eWxlLnNjcm9sbFBhZGRpbmdUb3ApO1xuXHRcdFx0XHR0YXJnZXQgPSAodGhpcy5pc0hvcml6b250YWwgPyByZWN0LmxlZnQgOiByZWN0LnRvcCkgKyB0aGlzLmFuaW1hdGVkU2Nyb2xsIC0gKE51bWJlci5pc05hTihzY3JvbGxNYXJnaW4pID8gMCA6IHNjcm9sbE1hcmdpbikgLSAoTnVtYmVyLmlzTmFOKHNjcm9sbFBhZGRpbmcpID8gMCA6IHNjcm9sbFBhZGRpbmcpO1xuXHRcdFx0fVxuXHRcdH1cblx0XHRpZiAodHlwZW9mIHRhcmdldCAhPT0gXCJudW1iZXJcIikgcmV0dXJuO1xuXHRcdHRhcmdldCArPSBhZGp1c3RlZE9mZnNldDtcblx0XHRpZiAodGhpcy5vcHRpb25zLmluZmluaXRlKSB7XG5cdFx0XHRpZiAocHJvZ3JhbW1hdGljKSB7XG5cdFx0XHRcdHRoaXMudGFyZ2V0U2Nyb2xsID0gdGhpcy5hbmltYXRlZFNjcm9sbCA9IHRoaXMuc2Nyb2xsO1xuXHRcdFx0XHRjb25zdCBkaXN0YW5jZSA9IHRhcmdldCAtIHRoaXMuYW5pbWF0ZWRTY3JvbGw7XG5cdFx0XHRcdGlmIChkaXN0YW5jZSA+IHRoaXMubGltaXQgLyAyKSB0YXJnZXQgLT0gdGhpcy5saW1pdDtcblx0XHRcdFx0ZWxzZSBpZiAoZGlzdGFuY2UgPCAtdGhpcy5saW1pdCAvIDIpIHRhcmdldCArPSB0aGlzLmxpbWl0O1xuXHRcdFx0fVxuXHRcdH0gZWxzZSB0YXJnZXQgPSBjbGFtcCgwLCB0YXJnZXQsIHRoaXMubGltaXQpO1xuXHRcdGlmICh0YXJnZXQgPT09IHRoaXMudGFyZ2V0U2Nyb2xsKSB7XG5cdFx0XHRvblN0YXJ0Py4odGhpcyk7XG5cdFx0XHRvbkNvbXBsZXRlPy4odGhpcyk7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXHRcdHRoaXMudXNlckRhdGEgPSB1c2VyRGF0YSA/PyB7fTtcblx0XHRpZiAoaW1tZWRpYXRlKSB7XG5cdFx0XHR0aGlzLmFuaW1hdGVkU2Nyb2xsID0gdGhpcy50YXJnZXRTY3JvbGwgPSB0YXJnZXQ7XG5cdFx0XHR0aGlzLnNldFNjcm9sbCh0aGlzLnNjcm9sbCk7XG5cdFx0XHR0aGlzLnJlc2V0KCk7XG5cdFx0XHR0aGlzLnByZXZlbnROZXh0TmF0aXZlU2Nyb2xsRXZlbnQoKTtcblx0XHRcdHRoaXMuZW1pdCgpO1xuXHRcdFx0b25Db21wbGV0ZT8uKHRoaXMpO1xuXHRcdFx0dGhpcy51c2VyRGF0YSA9IHt9O1xuXHRcdFx0cmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHtcblx0XHRcdFx0dGhpcy5kaXNwYXRjaFNjcm9sbGVuZEV2ZW50KCk7XG5cdFx0XHR9KTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cdFx0aWYgKCFwcm9ncmFtbWF0aWMpIHRoaXMudGFyZ2V0U2Nyb2xsID0gdGFyZ2V0O1xuXHRcdGlmICh0eXBlb2YgZHVyYXRpb24gPT09IFwibnVtYmVyXCIgJiYgdHlwZW9mIGVhc2luZyAhPT0gXCJmdW5jdGlvblwiKSBlYXNpbmcgPSBkZWZhdWx0RWFzaW5nO1xuXHRcdGVsc2UgaWYgKHR5cGVvZiBlYXNpbmcgPT09IFwiZnVuY3Rpb25cIiAmJiB0eXBlb2YgZHVyYXRpb24gIT09IFwibnVtYmVyXCIpIGR1cmF0aW9uID0gMTtcblx0XHR0aGlzLmFuaW1hdGUuZnJvbVRvKHRoaXMuYW5pbWF0ZWRTY3JvbGwsIHRhcmdldCwge1xuXHRcdFx0ZHVyYXRpb24sXG5cdFx0XHRlYXNpbmcsXG5cdFx0XHRsZXJwLFxuXHRcdFx0b25TdGFydDogKCkgPT4ge1xuXHRcdFx0XHRpZiAobG9jaykgdGhpcy5pc0xvY2tlZCA9IHRydWU7XG5cdFx0XHRcdHRoaXMuaXNTY3JvbGxpbmcgPSBcInNtb290aFwiO1xuXHRcdFx0XHRvblN0YXJ0Py4odGhpcyk7XG5cdFx0XHR9LFxuXHRcdFx0b25VcGRhdGU6ICh2YWx1ZSwgY29tcGxldGVkKSA9PiB7XG5cdFx0XHRcdHRoaXMuaXNTY3JvbGxpbmcgPSBcInNtb290aFwiO1xuXHRcdFx0XHR0aGlzLmxhc3RWZWxvY2l0eSA9IHRoaXMudmVsb2NpdHk7XG5cdFx0XHRcdHRoaXMudmVsb2NpdHkgPSB2YWx1ZSAtIHRoaXMuYW5pbWF0ZWRTY3JvbGw7XG5cdFx0XHRcdHRoaXMuZGlyZWN0aW9uID0gTWF0aC5zaWduKHRoaXMudmVsb2NpdHkpO1xuXHRcdFx0XHR0aGlzLmFuaW1hdGVkU2Nyb2xsID0gdmFsdWU7XG5cdFx0XHRcdHRoaXMuc2V0U2Nyb2xsKHRoaXMuc2Nyb2xsKTtcblx0XHRcdFx0aWYgKHByb2dyYW1tYXRpYykgdGhpcy50YXJnZXRTY3JvbGwgPSB2YWx1ZTtcblx0XHRcdFx0aWYgKCFjb21wbGV0ZWQpIHRoaXMuZW1pdCgpO1xuXHRcdFx0XHRpZiAoY29tcGxldGVkKSB7XG5cdFx0XHRcdFx0dGhpcy5yZXNldCgpO1xuXHRcdFx0XHRcdHRoaXMuZW1pdCgpO1xuXHRcdFx0XHRcdG9uQ29tcGxldGU/Lih0aGlzKTtcblx0XHRcdFx0XHR0aGlzLnVzZXJEYXRhID0ge307XG5cdFx0XHRcdFx0cmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHtcblx0XHRcdFx0XHRcdHRoaXMuZGlzcGF0Y2hTY3JvbGxlbmRFdmVudCgpO1xuXHRcdFx0XHRcdH0pO1xuXHRcdFx0XHRcdHRoaXMucHJldmVudE5leHROYXRpdmVTY3JvbGxFdmVudCgpO1xuXHRcdFx0XHR9XG5cdFx0XHR9XG5cdFx0fSk7XG5cdH1cblx0cHJldmVudE5leHROYXRpdmVTY3JvbGxFdmVudCgpIHtcblx0XHR0aGlzLl9wcmV2ZW50TmV4dE5hdGl2ZVNjcm9sbEV2ZW50ID0gdHJ1ZTtcblx0XHRyZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4ge1xuXHRcdFx0dGhpcy5fcHJldmVudE5leHROYXRpdmVTY3JvbGxFdmVudCA9IGZhbHNlO1xuXHRcdH0pO1xuXHR9XG5cdGhhc05lc3RlZFNjcm9sbChub2RlLCB7IGRlbHRhWCwgZGVsdGFZIH0pIHtcblx0XHRjb25zdCB0aW1lID0gRGF0ZS5ub3coKTtcblx0XHRpZiAoIW5vZGUuX2xlbmlzKSBub2RlLl9sZW5pcyA9IHt9O1xuXHRcdGNvbnN0IGNhY2hlID0gbm9kZS5fbGVuaXM7XG5cdFx0bGV0IGhhc092ZXJmbG93WDtcblx0XHRsZXQgaGFzT3ZlcmZsb3dZO1xuXHRcdGxldCBpc1Njcm9sbGFibGVYO1xuXHRcdGxldCBpc1Njcm9sbGFibGVZO1xuXHRcdGxldCBoYXNPdmVyc2Nyb2xsQmVoYXZpb3JYO1xuXHRcdGxldCBoYXNPdmVyc2Nyb2xsQmVoYXZpb3JZO1xuXHRcdGxldCBzY3JvbGxXaWR0aDtcblx0XHRsZXQgc2Nyb2xsSGVpZ2h0O1xuXHRcdGxldCBjbGllbnRXaWR0aDtcblx0XHRsZXQgY2xpZW50SGVpZ2h0O1xuXHRcdGlmICh0aW1lIC0gKGNhY2hlLnRpbWUgPz8gMCkgPiAyZTMpIHtcblx0XHRcdGNhY2hlLnRpbWUgPSBEYXRlLm5vdygpO1xuXHRcdFx0Y29uc3QgY29tcHV0ZWRTdHlsZSA9IHdpbmRvdy5nZXRDb21wdXRlZFN0eWxlKG5vZGUpO1xuXHRcdFx0Y2FjaGUuY29tcHV0ZWRTdHlsZSA9IGNvbXB1dGVkU3R5bGU7XG5cdFx0XHRoYXNPdmVyZmxvd1ggPSBbXG5cdFx0XHRcdFwiYXV0b1wiLFxuXHRcdFx0XHRcIm92ZXJsYXlcIixcblx0XHRcdFx0XCJzY3JvbGxcIlxuXHRcdFx0XS5pbmNsdWRlcyhjb21wdXRlZFN0eWxlLm92ZXJmbG93WCk7XG5cdFx0XHRoYXNPdmVyZmxvd1kgPSBbXG5cdFx0XHRcdFwiYXV0b1wiLFxuXHRcdFx0XHRcIm92ZXJsYXlcIixcblx0XHRcdFx0XCJzY3JvbGxcIlxuXHRcdFx0XS5pbmNsdWRlcyhjb21wdXRlZFN0eWxlLm92ZXJmbG93WSk7XG5cdFx0XHRoYXNPdmVyc2Nyb2xsQmVoYXZpb3JYID0gW1wiYXV0b1wiXS5pbmNsdWRlcyhjb21wdXRlZFN0eWxlLm92ZXJzY3JvbGxCZWhhdmlvclgpO1xuXHRcdFx0aGFzT3ZlcnNjcm9sbEJlaGF2aW9yWSA9IFtcImF1dG9cIl0uaW5jbHVkZXMoY29tcHV0ZWRTdHlsZS5vdmVyc2Nyb2xsQmVoYXZpb3JZKTtcblx0XHRcdGNhY2hlLmhhc092ZXJmbG93WCA9IGhhc092ZXJmbG93WDtcblx0XHRcdGNhY2hlLmhhc092ZXJmbG93WSA9IGhhc092ZXJmbG93WTtcblx0XHRcdGlmICghKGhhc092ZXJmbG93WCB8fCBoYXNPdmVyZmxvd1kpKSByZXR1cm4gZmFsc2U7XG5cdFx0XHRzY3JvbGxXaWR0aCA9IG5vZGUuc2Nyb2xsV2lkdGg7XG5cdFx0XHRzY3JvbGxIZWlnaHQgPSBub2RlLnNjcm9sbEhlaWdodDtcblx0XHRcdGNsaWVudFdpZHRoID0gbm9kZS5jbGllbnRXaWR0aDtcblx0XHRcdGNsaWVudEhlaWdodCA9IG5vZGUuY2xpZW50SGVpZ2h0O1xuXHRcdFx0aXNTY3JvbGxhYmxlWCA9IHNjcm9sbFdpZHRoID4gY2xpZW50V2lkdGg7XG5cdFx0XHRpc1Njcm9sbGFibGVZID0gc2Nyb2xsSGVpZ2h0ID4gY2xpZW50SGVpZ2h0O1xuXHRcdFx0Y2FjaGUuaXNTY3JvbGxhYmxlWCA9IGlzU2Nyb2xsYWJsZVg7XG5cdFx0XHRjYWNoZS5pc1Njcm9sbGFibGVZID0gaXNTY3JvbGxhYmxlWTtcblx0XHRcdGNhY2hlLnNjcm9sbFdpZHRoID0gc2Nyb2xsV2lkdGg7XG5cdFx0XHRjYWNoZS5zY3JvbGxIZWlnaHQgPSBzY3JvbGxIZWlnaHQ7XG5cdFx0XHRjYWNoZS5jbGllbnRXaWR0aCA9IGNsaWVudFdpZHRoO1xuXHRcdFx0Y2FjaGUuY2xpZW50SGVpZ2h0ID0gY2xpZW50SGVpZ2h0O1xuXHRcdFx0Y2FjaGUuaGFzT3ZlcnNjcm9sbEJlaGF2aW9yWCA9IGhhc092ZXJzY3JvbGxCZWhhdmlvclg7XG5cdFx0XHRjYWNoZS5oYXNPdmVyc2Nyb2xsQmVoYXZpb3JZID0gaGFzT3ZlcnNjcm9sbEJlaGF2aW9yWTtcblx0XHR9IGVsc2Uge1xuXHRcdFx0aXNTY3JvbGxhYmxlWCA9IGNhY2hlLmlzU2Nyb2xsYWJsZVg7XG5cdFx0XHRpc1Njcm9sbGFibGVZID0gY2FjaGUuaXNTY3JvbGxhYmxlWTtcblx0XHRcdGhhc092ZXJmbG93WCA9IGNhY2hlLmhhc092ZXJmbG93WDtcblx0XHRcdGhhc092ZXJmbG93WSA9IGNhY2hlLmhhc092ZXJmbG93WTtcblx0XHRcdHNjcm9sbFdpZHRoID0gY2FjaGUuc2Nyb2xsV2lkdGg7XG5cdFx0XHRzY3JvbGxIZWlnaHQgPSBjYWNoZS5zY3JvbGxIZWlnaHQ7XG5cdFx0XHRjbGllbnRXaWR0aCA9IGNhY2hlLmNsaWVudFdpZHRoO1xuXHRcdFx0Y2xpZW50SGVpZ2h0ID0gY2FjaGUuY2xpZW50SGVpZ2h0O1xuXHRcdFx0aGFzT3ZlcnNjcm9sbEJlaGF2aW9yWCA9IGNhY2hlLmhhc092ZXJzY3JvbGxCZWhhdmlvclg7XG5cdFx0XHRoYXNPdmVyc2Nyb2xsQmVoYXZpb3JZID0gY2FjaGUuaGFzT3ZlcnNjcm9sbEJlaGF2aW9yWTtcblx0XHR9XG5cdFx0aWYgKCEoaGFzT3ZlcmZsb3dYICYmIGlzU2Nyb2xsYWJsZVggfHwgaGFzT3ZlcmZsb3dZICYmIGlzU2Nyb2xsYWJsZVkpKSByZXR1cm4gZmFsc2U7XG5cdFx0Y29uc3Qgb3JpZW50YXRpb24gPSBNYXRoLmFicyhkZWx0YVgpID49IE1hdGguYWJzKGRlbHRhWSkgPyBcImhvcml6b250YWxcIiA6IFwidmVydGljYWxcIjtcblx0XHRsZXQgc2Nyb2xsO1xuXHRcdGxldCBtYXhTY3JvbGw7XG5cdFx0bGV0IGRlbHRhO1xuXHRcdGxldCBoYXNPdmVyZmxvdztcblx0XHRsZXQgaXNTY3JvbGxhYmxlO1xuXHRcdGxldCBoYXNPdmVyc2Nyb2xsQmVoYXZpb3I7XG5cdFx0aWYgKG9yaWVudGF0aW9uID09PSBcImhvcml6b250YWxcIikge1xuXHRcdFx0c2Nyb2xsID0gTWF0aC5yb3VuZChub2RlLnNjcm9sbExlZnQpO1xuXHRcdFx0bWF4U2Nyb2xsID0gc2Nyb2xsV2lkdGggLSBjbGllbnRXaWR0aDtcblx0XHRcdGRlbHRhID0gZGVsdGFYO1xuXHRcdFx0aGFzT3ZlcmZsb3cgPSBoYXNPdmVyZmxvd1g7XG5cdFx0XHRpc1Njcm9sbGFibGUgPSBpc1Njcm9sbGFibGVYO1xuXHRcdFx0aGFzT3ZlcnNjcm9sbEJlaGF2aW9yID0gaGFzT3ZlcnNjcm9sbEJlaGF2aW9yWDtcblx0XHR9IGVsc2UgaWYgKG9yaWVudGF0aW9uID09PSBcInZlcnRpY2FsXCIpIHtcblx0XHRcdHNjcm9sbCA9IE1hdGgucm91bmQobm9kZS5zY3JvbGxUb3ApO1xuXHRcdFx0bWF4U2Nyb2xsID0gc2Nyb2xsSGVpZ2h0IC0gY2xpZW50SGVpZ2h0O1xuXHRcdFx0ZGVsdGEgPSBkZWx0YVk7XG5cdFx0XHRoYXNPdmVyZmxvdyA9IGhhc092ZXJmbG93WTtcblx0XHRcdGlzU2Nyb2xsYWJsZSA9IGlzU2Nyb2xsYWJsZVk7XG5cdFx0XHRoYXNPdmVyc2Nyb2xsQmVoYXZpb3IgPSBoYXNPdmVyc2Nyb2xsQmVoYXZpb3JZO1xuXHRcdH0gZWxzZSByZXR1cm4gZmFsc2U7XG5cdFx0aWYgKCFoYXNPdmVyc2Nyb2xsQmVoYXZpb3IgJiYgKHNjcm9sbCA+PSBtYXhTY3JvbGwgfHwgc2Nyb2xsIDw9IDApKSByZXR1cm4gdHJ1ZTtcblx0XHRyZXR1cm4gKGRlbHRhID4gMCA/IHNjcm9sbCA8IG1heFNjcm9sbCA6IHNjcm9sbCA+IDApICYmIGhhc092ZXJmbG93ICYmIGlzU2Nyb2xsYWJsZTtcblx0fVxuXHQvKipcblx0KiBUaGUgcm9vdCBlbGVtZW50IG9uIHdoaWNoIGxlbmlzIGlzIGluc3RhbmNlZFxuXHQqL1xuXHRnZXQgcm9vdEVsZW1lbnQoKSB7XG5cdFx0cmV0dXJuIHRoaXMub3B0aW9ucy53cmFwcGVyID09PSB3aW5kb3cgPyBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQgOiB0aGlzLm9wdGlvbnMud3JhcHBlcjtcblx0fVxuXHQvKipcblx0KiBUaGUgbGltaXQgd2hpY2ggaXMgdGhlIG1heGltdW0gc2Nyb2xsIHZhbHVlXG5cdCovXG5cdGdldCBsaW1pdCgpIHtcblx0XHRpZiAodGhpcy5vcHRpb25zLm5haXZlRGltZW5zaW9ucykge1xuXHRcdFx0aWYgKHRoaXMuaXNIb3Jpem9udGFsKSByZXR1cm4gdGhpcy5yb290RWxlbWVudC5zY3JvbGxXaWR0aCAtIHRoaXMucm9vdEVsZW1lbnQuY2xpZW50V2lkdGg7XG5cdFx0XHRyZXR1cm4gdGhpcy5yb290RWxlbWVudC5zY3JvbGxIZWlnaHQgLSB0aGlzLnJvb3RFbGVtZW50LmNsaWVudEhlaWdodDtcblx0XHR9XG5cdFx0cmV0dXJuIHRoaXMuZGltZW5zaW9ucy5saW1pdFt0aGlzLmlzSG9yaXpvbnRhbCA/IFwieFwiIDogXCJ5XCJdO1xuXHR9XG5cdC8qKlxuXHQqIFdoZXRoZXIgb3Igbm90IHRoZSBzY3JvbGwgaXMgaG9yaXpvbnRhbFxuXHQqL1xuXHRnZXQgaXNIb3Jpem9udGFsKCkge1xuXHRcdHJldHVybiB0aGlzLm9wdGlvbnMub3JpZW50YXRpb24gPT09IFwiaG9yaXpvbnRhbFwiO1xuXHR9XG5cdC8qKlxuXHQqIFRoZSBhY3R1YWwgc2Nyb2xsIHZhbHVlXG5cdCovXG5cdGdldCBhY3R1YWxTY3JvbGwoKSB7XG5cdFx0Y29uc3Qgd3JhcHBlciA9IHRoaXMub3B0aW9ucy53cmFwcGVyO1xuXHRcdHJldHVybiB0aGlzLmlzSG9yaXpvbnRhbCA/IHdyYXBwZXIuc2Nyb2xsWCA/PyB3cmFwcGVyLnNjcm9sbExlZnQgOiB3cmFwcGVyLnNjcm9sbFkgPz8gd3JhcHBlci5zY3JvbGxUb3A7XG5cdH1cblx0LyoqXG5cdCogVGhlIGN1cnJlbnQgc2Nyb2xsIHZhbHVlXG5cdCovXG5cdGdldCBzY3JvbGwoKSB7XG5cdFx0cmV0dXJuIHRoaXMub3B0aW9ucy5pbmZpbml0ZSA/IG1vZHVsbyh0aGlzLmFuaW1hdGVkU2Nyb2xsLCB0aGlzLmxpbWl0KSA6IHRoaXMuYW5pbWF0ZWRTY3JvbGw7XG5cdH1cblx0LyoqXG5cdCogVGhlIHByb2dyZXNzIG9mIHRoZSBzY3JvbGwgcmVsYXRpdmUgdG8gdGhlIGxpbWl0XG5cdCovXG5cdGdldCBwcm9ncmVzcygpIHtcblx0XHRyZXR1cm4gdGhpcy5saW1pdCA9PT0gMCA/IDEgOiB0aGlzLnNjcm9sbCAvIHRoaXMubGltaXQ7XG5cdH1cblx0LyoqXG5cdCogQ3VycmVudCBzY3JvbGwgc3RhdGVcblx0Ki9cblx0Z2V0IGlzU2Nyb2xsaW5nKCkge1xuXHRcdHJldHVybiB0aGlzLl9pc1Njcm9sbGluZztcblx0fVxuXHRzZXQgaXNTY3JvbGxpbmcodmFsdWUpIHtcblx0XHRpZiAodGhpcy5faXNTY3JvbGxpbmcgIT09IHZhbHVlKSB7XG5cdFx0XHR0aGlzLl9pc1Njcm9sbGluZyA9IHZhbHVlO1xuXHRcdFx0dGhpcy51cGRhdGVDbGFzc05hbWUoKTtcblx0XHR9XG5cdH1cblx0LyoqXG5cdCogQ2hlY2sgaWYgbGVuaXMgaXMgc3RvcHBlZFxuXHQqL1xuXHRnZXQgaXNTdG9wcGVkKCkge1xuXHRcdHJldHVybiB0aGlzLl9pc1N0b3BwZWQ7XG5cdH1cblx0c2V0IGlzU3RvcHBlZCh2YWx1ZSkge1xuXHRcdGlmICh0aGlzLl9pc1N0b3BwZWQgIT09IHZhbHVlKSB7XG5cdFx0XHR0aGlzLl9pc1N0b3BwZWQgPSB2YWx1ZTtcblx0XHRcdHRoaXMudXBkYXRlQ2xhc3NOYW1lKCk7XG5cdFx0fVxuXHR9XG5cdC8qKlxuXHQqIENoZWNrIGlmIGxlbmlzIGlzIGxvY2tlZFxuXHQqL1xuXHRnZXQgaXNMb2NrZWQoKSB7XG5cdFx0cmV0dXJuIHRoaXMuX2lzTG9ja2VkO1xuXHR9XG5cdHNldCBpc0xvY2tlZCh2YWx1ZSkge1xuXHRcdGlmICh0aGlzLl9pc0xvY2tlZCAhPT0gdmFsdWUpIHtcblx0XHRcdHRoaXMuX2lzTG9ja2VkID0gdmFsdWU7XG5cdFx0XHR0aGlzLnVwZGF0ZUNsYXNzTmFtZSgpO1xuXHRcdH1cblx0fVxuXHQvKipcblx0KiBDaGVjayBpZiBsZW5pcyBpcyBzbW9vdGggc2Nyb2xsaW5nXG5cdCovXG5cdGdldCBpc1Ntb290aCgpIHtcblx0XHRyZXR1cm4gdGhpcy5pc1Njcm9sbGluZyA9PT0gXCJzbW9vdGhcIjtcblx0fVxuXHQvKipcblx0KiBXaGV0aGVyIHRoZSB1c2VyIHByZWZlcnMgcmVkdWNlZCBtb3Rpb24gYW5kIGxlbmlzIGlzIGhvbm9yaW5nIGl0IChzZWUgYHJlc3BlY3RSZWR1Y2VkTW90aW9uYCBvcHRpb24pXG5cdCovXG5cdGdldCBwcmVmZXJzUmVkdWNlZE1vdGlvbigpIHtcblx0XHRyZXR1cm4gdGhpcy5vcHRpb25zLnJlc3BlY3RSZWR1Y2VkTW90aW9uICYmIHRoaXMucmVkdWNlZE1vdGlvbk1lZGlhUXVlcnkubWF0Y2hlcztcblx0fVxuXHQvKipcblx0KiBUaGUgY2xhc3MgbmFtZSBhcHBsaWVkIHRvIHRoZSB3cmFwcGVyIGVsZW1lbnRcblx0Ki9cblx0Z2V0IGNsYXNzTmFtZSgpIHtcblx0XHRsZXQgY2xhc3NOYW1lID0gXCJsZW5pc1wiO1xuXHRcdGlmICh0aGlzLm9wdGlvbnMuYXV0b1RvZ2dsZSkgY2xhc3NOYW1lICs9IFwiIGxlbmlzLWF1dG9Ub2dnbGVcIjtcblx0XHRpZiAodGhpcy5pc1N0b3BwZWQpIGNsYXNzTmFtZSArPSBcIiBsZW5pcy1zdG9wcGVkXCI7XG5cdFx0aWYgKHRoaXMuaXNMb2NrZWQpIGNsYXNzTmFtZSArPSBcIiBsZW5pcy1sb2NrZWRcIjtcblx0XHRpZiAodGhpcy5pc1Njcm9sbGluZykgY2xhc3NOYW1lICs9IFwiIGxlbmlzLXNjcm9sbGluZ1wiO1xuXHRcdGlmICh0aGlzLmlzU2Nyb2xsaW5nID09PSBcInNtb290aFwiKSBjbGFzc05hbWUgKz0gXCIgbGVuaXMtc21vb3RoXCI7XG5cdFx0cmV0dXJuIGNsYXNzTmFtZTtcblx0fVxuXHR1cGRhdGVDbGFzc05hbWUoKSB7XG5cdFx0dGhpcy5jbGVhblVwQ2xhc3NOYW1lKCk7XG5cdFx0dGhpcy5jbGFzc05hbWUuc3BsaXQoXCIgXCIpLmZvckVhY2goKGNsYXNzTmFtZSkgPT4ge1xuXHRcdFx0dGhpcy5yb290RWxlbWVudC5jbGFzc0xpc3QuYWRkKGNsYXNzTmFtZSk7XG5cdFx0fSk7XG5cdH1cblx0Y2xlYW5VcENsYXNzTmFtZSgpIHtcblx0XHRmb3IgKGNvbnN0IGNsYXNzTmFtZSBvZiBBcnJheS5mcm9tKHRoaXMucm9vdEVsZW1lbnQuY2xhc3NMaXN0KSkgaWYgKGNsYXNzTmFtZSA9PT0gXCJsZW5pc1wiIHx8IGNsYXNzTmFtZS5zdGFydHNXaXRoKFwibGVuaXMtXCIpKSB0aGlzLnJvb3RFbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUoY2xhc3NOYW1lKTtcblx0fVxufTtcbi8vI2VuZHJlZ2lvblxuZXhwb3J0IHsgTGVuaXMgYXMgZGVmYXVsdCB9O1xuXG4vLyMgc291cmNlTWFwcGluZ1VSTD1sZW5pcy5tanMubWFwIiwiLyoqXHJcbiAqIFNjb3JyaW1lbnRvIG1vcmJpZG8gZGVsbGEgcGFnaW5hIGNvbiBMZW5pcyAoaHR0cHM6Ly9sZW5pcy5kYXJrcm9vbS5lbmdpbmVlcmluZyksIGNvbWUgbmVsbCdlc2VtcGlvXHJcbiAqIE1vdGlvbiBcIkxlbmlzIHNtb290aCBzY3JvbGxcIiAoaHR0cHM6Ly9tb3Rpb24uZGV2L2V4YW1wbGVzL2pzLWxlbmlzLXNtb290aC1zY3JvbGwpOiBMZW5pcyDDqCBndWlkYXRvIGRhbFxyXG4gKiBmcmFtZSBsb29wIGRpIE1vdGlvbiAoc3RlcCBcInNldHVwXCIpLCBjb3PDrCBsZSBhbmltYXppb25pIGxlZ2F0ZSBhbGxvIHNjcm9sbCBkZWwgdGVtYSAoc2Nyb2xsKCkgZGkgTW90aW9uOlxyXG4gKiBwYXJhbGxheCwgZ2FsbGVyaWEgb3JpenpvbnRhbGUsIHRlc3RvIHJpdmVsYXRvKSBsZWdnb25vIGxhIHBvc2l6aW9uZSBhZ2dpb3JuYXRhIG5lbGxvIHN0ZXNzbyBmcmFtZS5cclxuICpcclxuICogTGVuaXMgYW5pbWEgbGEgcG9zaXppb25lIGRpIHNjcm9sbCBuYXRpdmEgZGVsbGEgZmluZXN0cmE6IGV2ZW50aSBzY3JvbGwsIHBvc2l0aW9uOiBzdGlja3ksIEludGVyc2VjdGlvbk9ic2VydmVyXHJcbiAqIGUgc2Nyb2xsLXNuYXAgY29udGludWFubyBhIGZ1bnppb25hcmUuIFNvbG8gbGEgcm90ZWxsYSBlIGlsIHRyYWNrcGFkIHZlbmdvbm8gc211c3NhdGk6IHRhc3RpZXJhLCBiYXJyYSBkaVxyXG4gKiBzY29ycmltZW50byBlIHRvdWNoIHJlc3Rhbm8gbmF0aXZpLlxyXG4gKlxyXG4gKiAtIGF1dG9Ub2dnbGU6IHNpIGZlcm1hIGRhIHNvbG8gcXVhbmRvIGxhIHBhZ2luYSBoYSBvdmVyZmxvdzogaGlkZGVuIChjYXJyZWxsbyBhIGNhc3NldHRvLCBhbnRlcHJpbWEgcmFwaWRhLFxyXG4gKiAgIG1lbnUgbW9iaWxlKSBlIHJpcGFydGUgYWxsYSBjaGl1c3VyYTtcclxuICogLSBhbGxvd05lc3RlZFNjcm9sbDogaSBjb250ZW5pdG9yaSBzY29ycmV2b2xpIGludGVybmkgKGxpc3RhIGRlbCBjYXNzZXR0bywgaW5mb3JtYXppb25pIGRlbGwnYW50ZXByaW1hIHJhcGlkYSxcclxuICogICBwYW5uZWxsbyBkZWwgbWVudSkgc2NvcnJvbm8gaW4gbW9kbyBuYXRpdm8uIFBlciBlc2NsdWRlcm5lIGFsdHJpOiBhdHRyaWJ1dG8gZGF0YS1sZW5pcy1wcmV2ZW50O1xyXG4gKiAtIHByZXZlbnQ6IG5pZW50ZSBzY29ycmltZW50byBtb3JiaWRvIGRlbnRybyBpIDxkaWFsb2c+O1xyXG4gKiAtIGFuY2hvcnM6IGZhbHNlLCBpIGxpbmsgaW50ZXJuaSAoZXMuIFwiVmFpIGFsIGNvbnRlbnV0b1wiKSByZXN0YW5vIG5hdGl2aSBlIHNwb3N0YW5vIGFuY2hlIGlsIGZvY3VzO1xyXG4gKiAtIHNpIHNwZWduZSBzZSBsJ3V0ZW50ZSBhdHRpdmEgXCJyaWR1Y2kgbW92aW1lbnRvXCIgbWVudHJlIGxhIHBhZ2luYSDDqCBhcGVydGEuXHJcbiAqXHJcbiAqIENhcmljYXRvIGRhIGZyb250ZW5kL2VudHJ5cG9pbnRzL3RoZW1lLmpzIChpbXBvcnQgZGluYW1pY28pIHNvbG8gc2UgYXR0aXZvIG5lbGxlIGltcG9zdGF6aW9uaSBkZWwgdGVtYVxyXG4gKiAoPGh0bWwgZGF0YS1zbW9vdGgtc2Nyb2xsPiksIGNvbiBwdW50YXRvcmUgcHJlY2lzbyAobW91c2UvdHJhY2twYWQpIGUgc2VuemEgcmlkdXppb25lIGRlbCBtb3ZpbWVudG8uXHJcbiAqIENTUyBjb25zaWdsaWF0byBkYSBMZW5pczogZnJvbnRlbmQvZW50cnlwb2ludHMvdGhlbWUuY3NzIChAaW1wb3J0ICdsZW5pcy9kaXN0L2xlbmlzLmNzcycpLlxyXG4gKi9cclxuXHJcbmltcG9ydCBMZW5pcyBmcm9tICdsZW5pcyc7XHJcbmltcG9ydCB7IGNhbmNlbEZyYW1lLCBmcmFtZSB9IGZyb20gJ21vdGlvbic7XHJcblxyXG4vKiogSW50ZW5zaXTDoCAoaW1wb3N0YXppb25pIGRlbCB0ZW1hKSDihpIgbGVycCBkaSBMZW5pczogcGnDuSBiYXNzbyA9IHNjb3JyaW1lbnRvIHBpw7kgbHVuZ28gZSBtb3JiaWRvLiAqL1xyXG5jb25zdCBMRVJQID0geyBsaWdodDogMC4xNiwgbWVkaXVtOiAwLjEsIHN0cm9uZzogMC4wNiB9O1xyXG5cclxuLyoqXHJcbiAqIENsYXNzaSBjaGUgTGVuaXMgbWV0dGUgc3UgPGh0bWw+IGFsbGEgY3JlYXppb25lIGNvbiBxdWVzdGUgb3B6aW9uaSAoZ2V0dGVyIGBjbGFzc05hbWVgIGRpIExlbmlzOiBcImxlbmlzXCIgZSwgY29uXHJcbiAqIGF1dG9Ub2dnbGUsIFwibGVuaXMtYXV0b1RvZ2dsZVwiKS4gU2UgdW5hIHZlcnNpb25lIG51b3ZhIGRpIExlbmlzIGxlIGNhbWJpYSBub24gc2kgcm9tcGUgbnVsbGE6IGxlIHNjcml2ZSBsdWksIGVcclxuICogdG9ybmEgc29sbyBpbCBsYXlvdXQgZm9yemF0byBkZXNjcml0dG8gaW4gaW5pdFNtb290aFNjcm9sbC5cclxuICovXHJcbmNvbnN0IExFTklTX0NMQVNTRVMgPSBbJ2xlbmlzJywgJ2xlbmlzLWF1dG9Ub2dnbGUnXTtcclxuXHJcbmxldCBsZW5pcyA9IG51bGw7XHJcbmxldCBwZW5kaW5nID0gZmFsc2U7XHJcbmxldCByZXNpemVPYnNlcnZlciA9IG51bGw7XHJcbmxldCByZXNpemVRdWV1ZWQgPSBmYWxzZTtcclxubGV0IHNraXBGaXJzdFJlc2l6ZSA9IHRydWU7XHJcblxyXG5jb25zdCBzdGVwID0gKHsgdGltZXN0YW1wIH0pID0+IGxlbmlzPy5yYWYodGltZXN0YW1wKTtcclxuXHJcbi8qKiBNaXN1cmUgZGkgTGVuaXMgKGZpbmVzdHJhIGUgYWx0ZXp6YSBkZWxsYSBwYWdpbmEpIHJpZmF0dGUgbmVsbGEgZmFzZSBkaSBsZXR0dXJhIGRlbCBmcmFtZSBkaSBNb3Rpb24uICovXHJcbmNvbnN0IG1lYXN1cmUgPSAoKSA9PiB7XHJcbiAgcmVzaXplUXVldWVkID0gZmFsc2U7XHJcbiAgbGVuaXM/LmRpbWVuc2lvbnMucmVzaXplKCk7XHJcbn07XHJcblxyXG5jb25zdCBxdWV1ZVJlc2l6ZSA9ICgpID0+IHtcclxuICBpZiAocmVzaXplUXVldWVkKSByZXR1cm47XHJcbiAgcmVzaXplUXVldWVkID0gdHJ1ZTtcclxuICBmcmFtZS5yZWFkKG1lYXN1cmUpO1xyXG59O1xyXG5cclxuLyoqXHJcbiAqIFNvc3RpdHVpc2NlIGwnYXV0b1Jlc2l6ZSBkaSBMZW5pcyAocmVzaXplIGRlbGxhIGZpbmVzdHJhICsgUmVzaXplT2JzZXJ2ZXIgc3UgPGh0bWw+LCBwb2kgdW4gc2V0VGltZW91dCBkaSAyNTBtc1xyXG4gKiBjaGUgbWlzdXJhIGlubmVyV2lkdGgvaW5uZXJIZWlnaHQgZSBzY3JvbGxIZWlnaHQpOiBxdWVsIHRpbWVyIGdpcmF2YSBkdXJhbnRlIGlsIGNhcmljYW1lbnRvLCBxdWFuZG8gaWwgbGF5b3V0IMOoXHJcbiAqIHNwZXNzbyBkYSByaWZhcmUsIGUgbG8gZm9yemF2YS4gUXVpIGxlIHN0ZXNzZSBtaXN1cmUgKGRpbWVuc2lvbnMucmVzaXplKCksIGNvbWUgZmFjZXZhIExlbmlzKSBhcnJpdmFubyBhbCBwacO5IHVuYVxyXG4gKiB2b2x0YSBwZXIgZm90b2dyYW1tYSBuZWxsYSBmYXNlIHJlYWQsIHByaW1hIGRlbGxlIHNjcml0dHVyZSBkZWxsZSBhbmltYXppb25pLiBMYSBwcmltYSBub3RpZmljYSBkZWxcclxuICogUmVzaXplT2JzZXJ2ZXIsIGNoZSBhcnJpdmEgc2VtcHJlIGFsbCdvc3NlcnZhemlvbmUsIHNpIHNhbHRhOiBMZW5pcyBoYSBhcHBlbmEgbWlzdXJhdG8gbmVsIGNvc3RydXR0b3JlLlxyXG4gKi9cclxuZnVuY3Rpb24gb2JzZXJ2ZVJlc2l6ZSgpIHtcclxuICBza2lwRmlyc3RSZXNpemUgPSB0cnVlO1xyXG4gIHJlc2l6ZU9ic2VydmVyID0gbmV3IFJlc2l6ZU9ic2VydmVyKCgpID0+IHtcclxuICAgIGlmIChza2lwRmlyc3RSZXNpemUpIHtcclxuICAgICAgc2tpcEZpcnN0UmVzaXplID0gZmFsc2U7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuICAgIHF1ZXVlUmVzaXplKCk7XHJcbiAgfSk7XHJcbiAgcmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZShkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQpO1xyXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBxdWV1ZVJlc2l6ZSk7XHJcbn1cclxuXHJcbmZ1bmN0aW9uIHVub2JzZXJ2ZVJlc2l6ZSgpIHtcclxuICByZXNpemVPYnNlcnZlcj8uZGlzY29ubmVjdCgpO1xyXG4gIHJlc2l6ZU9ic2VydmVyID0gbnVsbDtcclxuICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgcXVldWVSZXNpemUpO1xyXG4gIGlmIChyZXNpemVRdWV1ZWQpIGNhbmNlbEZyYW1lKG1lYXN1cmUpO1xyXG4gIHJlc2l6ZVF1ZXVlZCA9IGZhbHNlO1xyXG59XHJcblxyXG4vKipcclxuICogTGF5b3V0OiBpbCBjb3N0cnV0dG9yZSBkaSBMZW5pcyBtaXN1cmEgbGEgZmluZXN0cmEgZSBsYSBwYWdpbmEgKGlubmVyV2lkdGgvaW5uZXJIZWlnaHQsIHNjcm9sbEhlaWdodCksIHRvZ2xpZSBlXHJcbiAqIHJpbWV0dGUgbGUgc3VlIGNsYXNzaSBzdSA8aHRtbD4sIHBvaSBsZWdnZSB3aW5kb3cuc2Nyb2xsWSBlIGwnb3ZlcmZsb3cgZGkgPGh0bWw+LiBDcmVhdG8gc3ViaXRvIGRvcG8gbCdpbXBvcnQsXHJcbiAqIGR1cmFudGUgaWwgY2FyaWNhbWVudG8sIGxhIHByaW1hIG1pc3VyYSBmb3J6YXZhIGlsIGxheW91dCBlIGxhIGxldHR1cmEgZGVsbG8gc2Nyb2xsIGxvIGZvcnphdmEgZGkgbnVvdm8sIGNvbiBnbGlcclxuICogc3RpbGkgY2FtYmlhdGkgZGFsbGUgY2xhc3NpLlxyXG4gKiBRdWkgbGUgY2xhc3NpIHNpIHNjcml2b25vIHN1Yml0byBlIExlbmlzIG5hc2NlIG5lbGxhIGZhc2UgcmVhZCBkZWwgZnJhbWUgZGkgTW90aW9uIGRlbCBmb3RvZ3JhbW1hIHN1Y2Nlc3Npdm86XHJcbiAqIGlsIGJyb3dzZXIgaGEgZ2nDoCBjYWxjb2xhdG8gc3RpbGkgZSBsYXlvdXQgY29uIGxlIGNsYXNzaSwgcXVpbmRpIGxhIHByaW1hIG1pc3VyYSBkaSBzb2xpdG8gbm9uIGhhIG51bGxhIGRhXHJcbiAqIHJpZmFyZSAobm9uIMOoIGdhcmFudGl0bzogdW4gdGFzayBvIHVuIHJlcXVlc3RBbmltYXRpb25GcmFtZSBwcmVjZWRlbnRlIHB1w7IgYXZlciBjYW1iaWF0byBsYSBwYWdpbmEsIG1hIGlsIGxheW91dFxyXG4gKiBhbmRyZWJiZSByaWZhdHRvIGNvbXVucXVlIGluIHF1ZWwgZm90b2dyYW1tYSwgZSBxdWkgc3VjY2VkZSB1bmEgdm9sdGEgc29sYSwgcHJpbWEgZGVsbGUgc2NyaXR0dXJlIGRlbGxlXHJcbiAqIGFuaW1hemlvbmkpLiBMZW5pcyB0b2dsaWUgZSByaW1ldHRlIGNvbXVucXVlIGxlIGNsYXNzaSAoY2xlYW5VcENsYXNzTmFtZSBpbiB1cGRhdGVDbGFzc05hbWUpLCBlIGxhIGxldHR1cmEgZGlcclxuICogc2Nyb2xsWSBjaGUgc2VndWUgcmljYWxjb2xhIGdsaSBzdGlsaSBkaSA8aHRtbD4gZSA8Ym9keT46IGNvbiBsZSBjbGFzc2kgZ2nDoCBwcmVzZW50aSBpIHZhbG9yaSBjYWxjb2xhdGkgbm9uXHJcbiAqIGNhbWJpYW5vLCBxdWluZGkgcmVzdGEgdW4gcmljYWxjb2xvIHBpY2NvbG8sIHNlbnphIGxheW91dC4gTG8gc2NvcnJpbWVudG8gbW9yYmlkbyBwYXJ0ZSB1biBmb3RvZ3JhbW1hIGRvcG8uXHJcbiAqL1xyXG5leHBvcnQgZnVuY3Rpb24gaW5pdFNtb290aFNjcm9sbChpbnRlbnNpdHkpIHtcclxuICBpZiAobGVuaXMgfHwgcGVuZGluZykgcmV0dXJuO1xyXG4gIHBlbmRpbmcgPSB0cnVlO1xyXG4gIGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5jbGFzc0xpc3QuYWRkKC4uLkxFTklTX0NMQVNTRVMpO1xyXG4gIC8vIHBvc3RSZW5kZXIgZGkgcXVlc3RvIGZvdG9ncmFtbWEg4oaSIHJlYWQgZGVsIHN1Y2Nlc3Npdm8gKHVuIHJlYWQgY2hpZXN0byBkb3BvIGxhIGZhc2UgcmVhZCB2YSBhbCBmcmFtZSBkb3BvKVxyXG4gIGZyYW1lLnBvc3RSZW5kZXIoKCkgPT4ge1xyXG4gICAgZnJhbWUucmVhZCgoKSA9PiB7XHJcbiAgICAgIGlmICghcGVuZGluZykgcmV0dXJuOyAvLyBzcGVudG8gbmVsIGZyYXR0ZW1wbyAocmlkdXppb25lIGRlbCBtb3ZpbWVudG8pXHJcbiAgICAgIHBlbmRpbmcgPSBmYWxzZTtcclxuICAgICAgbGVuaXMgPSBuZXcgTGVuaXMoe1xyXG4gICAgICAgIGF1dG9SYWY6IGZhbHNlLFxyXG4gICAgICAgIGF1dG9SZXNpemU6IGZhbHNlLCAvLyBvYnNlcnZlUmVzaXplKClcclxuICAgICAgICBsZXJwOiBMRVJQW2ludGVuc2l0eV0gPz8gTEVSUC5tZWRpdW0sXHJcbiAgICAgICAgYXV0b1RvZ2dsZTogdHJ1ZSxcclxuICAgICAgICBhbGxvd05lc3RlZFNjcm9sbDogdHJ1ZSxcclxuICAgICAgICBhbmNob3JzOiBmYWxzZSxcclxuICAgICAgICBzdG9wSW5lcnRpYU9uTmF2aWdhdGU6IHRydWUsXHJcbiAgICAgICAgcHJldmVudDogKG5vZGUpID0+IG5vZGUubm9kZU5hbWUgPT09ICdESUFMT0cnLFxyXG4gICAgICB9KTtcclxuICAgICAgb2JzZXJ2ZVJlc2l6ZSgpO1xyXG4gICAgICBmcmFtZS5zZXR1cChzdGVwLCB0cnVlKTtcclxuICAgIH0pO1xyXG4gIH0pO1xyXG5cclxuICBjb25zdCByZWR1Y2VkTW90aW9uID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiByZWR1Y2UpJyk7XHJcbiAgcmVkdWNlZE1vdGlvbi5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoZXZlbnQpID0+IGV2ZW50Lm1hdGNoZXMgJiYgZGVzdHJveVNtb290aFNjcm9sbCgpLCB7IG9uY2U6IHRydWUgfSk7XHJcbn1cclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBkZXN0cm95U21vb3RoU2Nyb2xsKCkge1xyXG4gIGlmIChwZW5kaW5nKSB7XHJcbiAgICBwZW5kaW5nID0gZmFsc2U7XHJcbiAgICBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuY2xhc3NMaXN0LnJlbW92ZSguLi5MRU5JU19DTEFTU0VTKTtcclxuICB9XHJcbiAgY2FuY2VsRnJhbWUoc3RlcCk7XHJcbiAgdW5vYnNlcnZlUmVzaXplKCk7XHJcbiAgbGVuaXM/LmRlc3Ryb3koKTtcclxuICBsZW5pcyA9IG51bGw7XHJcbn1cclxuIl0sImlnbm9yZUxpc3QiOlswXSwibWFwcGluZ3MiOiI7O0FBQ0EsSUFBSSxVQUFVOzs7Ozs7Ozs7QUFXZCxTQUFTLE1BQU0sS0FBSyxPQUFPLEtBQUs7Q0FDL0IsT0FBTyxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksT0FBTyxHQUFHLENBQUM7QUFDMUM7Ozs7Ozs7OztBQVNBLFNBQVMsS0FBSyxHQUFHLEdBQUcsR0FBRztDQUN0QixRQUFRLElBQUksS0FBSyxJQUFJLElBQUk7QUFDMUI7Ozs7Ozs7Ozs7O0FBV0EsU0FBUyxLQUFLLEdBQUcsR0FBRyxRQUFRLFdBQVc7Q0FDdEMsT0FBTyxLQUFLLEdBQUcsR0FBRyxJQUFJLEtBQUssSUFBSSxDQUFDLFNBQVMsU0FBUyxDQUFDO0FBQ3BEOzs7Ozs7Ozs7QUFTQSxTQUFTLE9BQU8sR0FBRyxHQUFHO0NBQ3JCLFFBQVEsSUFBSSxJQUFJLEtBQUs7QUFDdEI7Ozs7Ozs7OztBQVdBLElBQUksVUFBVSxNQUFNO0NBQ25CLFlBQVk7Q0FDWixRQUFRO0NBQ1IsT0FBTztDQUNQLEtBQUs7Q0FDTCxjQUFjO0NBQ2Q7Q0FDQTtDQUNBO0NBQ0E7Ozs7OztDQU1BLFFBQVEsV0FBVztFQUNsQixJQUFJLENBQUMsS0FBSyxXQUFXO0VBQ3JCLElBQUksWUFBWTtFQUNoQixJQUFJLEtBQUssWUFBWSxLQUFLLFFBQVE7R0FDakMsS0FBSyxlQUFlO0dBQ3BCLE1BQU0saUJBQWlCLE1BQU0sR0FBRyxLQUFLLGNBQWMsS0FBSyxVQUFVLENBQUM7R0FDbkUsWUFBWSxrQkFBa0I7R0FDOUIsTUFBTSxnQkFBZ0IsWUFBWSxJQUFJLEtBQUssT0FBTyxjQUFjO0dBQ2hFLEtBQUssUUFBUSxLQUFLLFFBQVEsS0FBSyxLQUFLLEtBQUssUUFBUTtFQUNsRCxPQUFPLElBQUksS0FBSyxNQUFNO0dBQ3JCLEtBQUssUUFBUSxLQUFLLEtBQUssT0FBTyxLQUFLLElBQUksS0FBSyxPQUFPLElBQUksU0FBUztHQUNoRSxJQUFJLEtBQUssTUFBTSxLQUFLLEtBQUssTUFBTSxLQUFLLE1BQU0sS0FBSyxFQUFFLEdBQUc7SUFDbkQsS0FBSyxRQUFRLEtBQUs7SUFDbEIsWUFBWTtHQUNiO0VBQ0QsT0FBTztHQUNOLEtBQUssUUFBUSxLQUFLO0dBQ2xCLFlBQVk7RUFDYjtFQUNBLElBQUksV0FBVyxLQUFLLEtBQUs7RUFDekIsS0FBSyxXQUFXLEtBQUssT0FBTyxTQUFTO0NBQ3RDOztDQUVBLE9BQU87RUFDTixLQUFLLFlBQVk7Q0FDbEI7Ozs7Ozs7OztDQVNBLE9BQU8sTUFBTSxJQUFJLEVBQUUsTUFBTSxVQUFVLFFBQVEsU0FBUyxZQUFZO0VBQy9ELEtBQUssT0FBTyxLQUFLLFFBQVE7RUFDekIsS0FBSyxLQUFLO0VBQ1YsS0FBSyxPQUFPO0VBQ1osS0FBSyxXQUFXO0VBQ2hCLEtBQUssU0FBUztFQUNkLEtBQUssY0FBYztFQUNuQixLQUFLLFlBQVk7RUFDakIsVUFBVTtFQUNWLEtBQUssV0FBVztDQUNqQjtBQUNEO0FBR0EsU0FBUyxTQUFTLFVBQVUsT0FBTztDQUNsQyxJQUFJO0NBQ0osT0FBTyxTQUFTLEdBQUcsTUFBTTtFQUN4QixhQUFhLEtBQUs7RUFDbEIsUUFBUSxpQkFBaUI7R0FDeEIsUUFBUSxLQUFLO0dBQ2IsU0FBUyxNQUFNLE1BQU0sSUFBSTtFQUMxQixHQUFHLEtBQUs7Q0FDVDtBQUNEOzs7Ozs7Ozs7O0FBWUEsSUFBSSxhQUFhLE1BQU07Q0FDdEIsUUFBUTtDQUNSLFNBQVM7Q0FDVCxlQUFlO0NBQ2YsY0FBYztDQUNkO0NBQ0E7Q0FDQTtDQUNBLFlBQVksU0FBUyxTQUFTLEVBQUUsYUFBYSxNQUFNLFVBQVUsZ0JBQWdCLFFBQVEsQ0FBQyxHQUFHO0VBQ3hGLEtBQUssVUFBVTtFQUNmLEtBQUssVUFBVTtFQUNmLElBQUksWUFBWTtHQUNmLEtBQUssa0JBQWtCLFNBQVMsS0FBSyxRQUFRLGFBQWE7R0FDMUQsSUFBSSxLQUFLLG1CQUFtQixRQUFRLE9BQU8saUJBQWlCLFVBQVUsS0FBSyxlQUFlO1FBQ3JGO0lBQ0osS0FBSyx3QkFBd0IsSUFBSSxlQUFlLEtBQUssZUFBZTtJQUNwRSxLQUFLLHNCQUFzQixRQUFRLEtBQUssT0FBTztHQUNoRDtHQUNBLEtBQUssd0JBQXdCLElBQUksZUFBZSxLQUFLLGVBQWU7R0FDcEUsS0FBSyxzQkFBc0IsUUFBUSxLQUFLLE9BQU87RUFDaEQ7RUFDQSxLQUFLLE9BQU87Q0FDYjtDQUNBLFVBQVU7RUFDVCxLQUFLLHVCQUF1QixXQUFXO0VBQ3ZDLEtBQUssdUJBQXVCLFdBQVc7RUFDdkMsSUFBSSxLQUFLLFlBQVksVUFBVSxLQUFLLGlCQUFpQixPQUFPLG9CQUFvQixVQUFVLEtBQUssZUFBZTtDQUMvRztDQUNBLGVBQWU7RUFDZCxLQUFLLGdCQUFnQjtFQUNyQixLQUFLLGdCQUFnQjtDQUN0QjtDQUNBLHdCQUF3QjtFQUN2QixJQUFJLEtBQUssbUJBQW1CLFFBQVE7R0FDbkMsS0FBSyxRQUFRLE9BQU87R0FDcEIsS0FBSyxTQUFTLE9BQU87RUFDdEIsT0FBTztHQUNOLEtBQUssUUFBUSxLQUFLLFFBQVE7R0FDMUIsS0FBSyxTQUFTLEtBQUssUUFBUTtFQUM1QjtDQUNEO0NBQ0Esd0JBQXdCO0VBQ3ZCLElBQUksS0FBSyxtQkFBbUIsUUFBUTtHQUNuQyxLQUFLLGVBQWUsS0FBSyxRQUFRO0dBQ2pDLEtBQUssY0FBYyxLQUFLLFFBQVE7RUFDakMsT0FBTztHQUNOLEtBQUssZUFBZSxLQUFLLFFBQVE7R0FDakMsS0FBSyxjQUFjLEtBQUssUUFBUTtFQUNqQztDQUNEO0NBQ0EsSUFBSSxRQUFRO0VBQ1gsT0FBTztHQUNOLEdBQUcsS0FBSyxjQUFjLEtBQUs7R0FDM0IsR0FBRyxLQUFLLGVBQWUsS0FBSztFQUM3QjtDQUNEO0FBQ0Q7Ozs7Ozs7Ozs7QUFZQSxJQUFJLFVBQVUsTUFBTTtDQUNuQixTQUFTLENBQUM7Ozs7OztDQU1WLEtBQUssT0FBTyxHQUFHLE1BQU07RUFDcEIsTUFBTSxZQUFZLEtBQUssT0FBTyxVQUFVLENBQUM7RUFDekMsS0FBSyxJQUFJLElBQUksR0FBRyxTQUFTLFVBQVUsUUFBUSxJQUFJLFFBQVEsS0FBSyxVQUFVLEVBQUUsR0FBRyxHQUFHLElBQUk7Q0FDbkY7Ozs7Ozs7Q0FPQSxHQUFHLE9BQU8sSUFBSTtFQUNiLElBQUksS0FBSyxPQUFPLFFBQVEsS0FBSyxPQUFPLE1BQU0sQ0FBQyxLQUFLLEVBQUU7T0FDN0MsS0FBSyxPQUFPLFNBQVMsQ0FBQyxFQUFFO0VBQzdCLGFBQWE7R0FDWixLQUFLLE9BQU8sU0FBUyxLQUFLLE9BQU8sTUFBTSxFQUFFLFFBQVEsTUFBTSxPQUFPLENBQUM7RUFDaEU7Q0FDRDs7Ozs7O0NBTUEsSUFBSSxPQUFPLFVBQVU7RUFDcEIsS0FBSyxPQUFPLFNBQVMsS0FBSyxPQUFPLE1BQU0sRUFBRSxRQUFRLE1BQU0sYUFBYSxDQUFDO0NBQ3RFOzs7O0NBSUEsVUFBVTtFQUNULEtBQUssU0FBUyxDQUFDO0NBQ2hCO0FBQ0Q7QUFHQSxJQUFNLGNBQWMsTUFBTTtBQUMxQixJQUFNLGtCQUFrQixFQUFFLFNBQVMsTUFBTTtBQUN6QyxTQUFTLG1CQUFtQixXQUFXLE1BQU07Q0FDNUMsSUFBSSxjQUFjLEdBQUcsT0FBTztDQUM1QixJQUFJLGNBQWMsR0FBRyxPQUFPO0NBQzVCLE9BQU87QUFDUjtBQUNBLElBQUksZ0JBQWdCLE1BQU07Q0FDekIsYUFBYTtFQUNaLEdBQUc7RUFDSCxHQUFHO0NBQ0o7Q0FDQSxZQUFZO0VBQ1gsR0FBRztFQUNILEdBQUc7Q0FDSjtDQUNBLFNBQVM7RUFDUixPQUFPO0VBQ1AsUUFBUTtDQUNUO0NBQ0EsVUFBVSxJQUFJLFFBQVE7Q0FDdEIsWUFBWSxTQUFTLFVBQVU7RUFDOUIsaUJBQWlCO0VBQ2pCLGlCQUFpQjtDQUNsQixHQUFHO0VBQ0YsS0FBSyxVQUFVO0VBQ2YsS0FBSyxVQUFVO0VBQ2YsT0FBTyxpQkFBaUIsVUFBVSxLQUFLLGNBQWM7RUFDckQsS0FBSyxlQUFlO0VBQ3BCLEtBQUssUUFBUSxpQkFBaUIsU0FBUyxLQUFLLFNBQVMsZUFBZTtFQUNwRSxLQUFLLFFBQVEsaUJBQWlCLGNBQWMsS0FBSyxjQUFjLGVBQWU7RUFDOUUsS0FBSyxRQUFRLGlCQUFpQixhQUFhLEtBQUssYUFBYSxlQUFlO0VBQzVFLEtBQUssUUFBUSxpQkFBaUIsWUFBWSxLQUFLLFlBQVksZUFBZTtDQUMzRTs7Ozs7OztDQU9BLEdBQUcsT0FBTyxVQUFVO0VBQ25CLE9BQU8sS0FBSyxRQUFRLEdBQUcsT0FBTyxRQUFRO0NBQ3ZDOztDQUVBLFVBQVU7RUFDVCxLQUFLLFFBQVEsUUFBUTtFQUNyQixPQUFPLG9CQUFvQixVQUFVLEtBQUssY0FBYztFQUN4RCxLQUFLLFFBQVEsb0JBQW9CLFNBQVMsS0FBSyxTQUFTLGVBQWU7RUFDdkUsS0FBSyxRQUFRLG9CQUFvQixjQUFjLEtBQUssY0FBYyxlQUFlO0VBQ2pGLEtBQUssUUFBUSxvQkFBb0IsYUFBYSxLQUFLLGFBQWEsZUFBZTtFQUMvRSxLQUFLLFFBQVEsb0JBQW9CLFlBQVksS0FBSyxZQUFZLGVBQWU7Q0FDOUU7Ozs7OztDQU1BLGdCQUFnQixVQUFVO0VBQ3pCLE1BQU0sRUFBRSxTQUFTLFlBQVksTUFBTSxnQkFBZ0IsTUFBTSxjQUFjLEtBQUs7RUFDNUUsS0FBSyxXQUFXLElBQUk7RUFDcEIsS0FBSyxXQUFXLElBQUk7RUFDcEIsS0FBSyxZQUFZO0dBQ2hCLEdBQUc7R0FDSCxHQUFHO0VBQ0o7RUFDQSxLQUFLLFFBQVEsS0FBSyxVQUFVO0dBQzNCLFFBQVE7R0FDUixRQUFRO0dBQ1I7RUFDRCxDQUFDO0NBQ0Y7O0NBRUEsZUFBZSxVQUFVO0VBQ3hCLE1BQU0sRUFBRSxTQUFTLFlBQVksTUFBTSxnQkFBZ0IsTUFBTSxjQUFjLEtBQUs7RUFDNUUsTUFBTSxTQUFTLEVBQUUsVUFBVSxLQUFLLFdBQVcsS0FBSyxLQUFLLFFBQVE7RUFDN0QsTUFBTSxTQUFTLEVBQUUsVUFBVSxLQUFLLFdBQVcsS0FBSyxLQUFLLFFBQVE7RUFDN0QsS0FBSyxXQUFXLElBQUk7RUFDcEIsS0FBSyxXQUFXLElBQUk7RUFDcEIsS0FBSyxZQUFZO0dBQ2hCLEdBQUc7R0FDSCxHQUFHO0VBQ0o7RUFDQSxLQUFLLFFBQVEsS0FBSyxVQUFVO0dBQzNCO0dBQ0E7R0FDQTtFQUNELENBQUM7Q0FDRjtDQUNBLGNBQWMsVUFBVTtFQUN2QixLQUFLLFFBQVEsS0FBSyxVQUFVO0dBQzNCLFFBQVEsS0FBSyxVQUFVO0dBQ3ZCLFFBQVEsS0FBSyxVQUFVO0dBQ3ZCO0VBQ0QsQ0FBQztDQUNGOztDQUVBLFdBQVcsVUFBVTtFQUNwQixJQUFJLEVBQUUsUUFBUSxRQUFRLGNBQWM7RUFDcEMsTUFBTSxjQUFjLG1CQUFtQixXQUFXLEtBQUssT0FBTyxLQUFLO0VBQ25FLE1BQU0sY0FBYyxtQkFBbUIsV0FBVyxLQUFLLE9BQU8sTUFBTTtFQUNwRSxVQUFVO0VBQ1YsVUFBVTtFQUNWLFVBQVUsS0FBSyxRQUFRO0VBQ3ZCLFVBQVUsS0FBSyxRQUFRO0VBQ3ZCLEtBQUssUUFBUSxLQUFLLFVBQVU7R0FDM0I7R0FDQTtHQUNBO0VBQ0QsQ0FBQztDQUNGO0NBQ0EsdUJBQXVCO0VBQ3RCLEtBQUssU0FBUztHQUNiLE9BQU8sT0FBTztHQUNkLFFBQVEsT0FBTztFQUNoQjtDQUNEO0FBQ0Q7QUFHQSxJQUFNLGlCQUFpQixNQUFNLEtBQUssSUFBSSxHQUFHLFFBQVEsTUFBTSxNQUFNLEVBQUU7QUFDL0QsSUFBSSxRQUFRLE1BQU07Q0FDakIsZUFBZTtDQUNmLGFBQWE7Q0FDYixZQUFZO0NBQ1osZ0NBQWdDO0NBQ2hDLHdCQUF3QjtDQUN4QixTQUFTO0NBQ1QsdUJBQXVCO0NBQ3ZCLDBCQUEwQixPQUFPLFdBQVcsa0NBQWtDOzs7O0NBSTlFOzs7O0NBSUE7Ozs7Q0FJQSxPQUFPOzs7Ozs7Ozs7OztDQVdQLFdBQVcsQ0FBQzs7OztDQUlaLGVBQWU7Ozs7Q0FJZixXQUFXOzs7O0NBSVgsWUFBWTs7OztDQUlaOzs7O0NBSUE7Ozs7Q0FJQTtDQUNBLFVBQVUsSUFBSSxRQUFRO0NBQ3RCLFVBQVUsSUFBSSxRQUFRO0NBQ3RCO0NBQ0E7Q0FDQSxZQUFZLEVBQUUsVUFBVSxRQUFRLFVBQVUsU0FBUyxpQkFBaUIsZUFBZSxTQUFTLGNBQWMsTUFBTSxZQUFZLE9BQU8sZ0JBQWdCLE1BQU0sdUJBQXVCLEtBQUssVUFBVSxRQUFRLE9BQU8sSUFBSSxXQUFXLE9BQU8sY0FBYyxZQUFZLHFCQUFxQixnQkFBZ0IsZUFBZSxTQUFTLFlBQVksa0JBQWtCLEdBQUcsa0JBQWtCLEdBQUcsYUFBYSxNQUFNLFNBQVMsZUFBZSxhQUFhLE1BQU0sVUFBVSxPQUFPLFVBQVUsT0FBTyxhQUFhLE9BQU8sb0JBQW9CLE9BQU8sa0NBQWtDLE9BQU8sa0JBQWtCLGlDQUFpQyx3QkFBd0IsT0FBTyx1QkFBdUIsU0FBUyxDQUFDLEdBQUc7RUFDOXBCLE9BQU8sZUFBZTtFQUN0QixJQUFJLENBQUMsT0FBTyxPQUFPLE9BQU8sUUFBUSxDQUFDO0VBQ25DLE9BQU8sTUFBTSxVQUFVO0VBQ3ZCLElBQUksZ0JBQWdCLGNBQWMsT0FBTyxNQUFNLGFBQWE7RUFDNUQsSUFBSSxjQUFjLE1BQU0sT0FBTyxNQUFNLFFBQVE7RUFDN0MsS0FBSyxRQUFRLHNCQUFzQixLQUFLLFVBQVUsU0FBUztFQUMzRCxJQUFJLENBQUMsV0FBVyxZQUFZLFNBQVMsaUJBQWlCLFVBQVU7RUFDaEUsSUFBSSxPQUFPLGFBQWEsWUFBWSxPQUFPLFdBQVcsWUFBWSxTQUFTO09BQ3RFLElBQUksT0FBTyxXQUFXLGNBQWMsT0FBTyxhQUFhLFVBQVUsV0FBVztFQUNsRixLQUFLLFVBQVU7R0FDZDtHQUNBO0dBQ0E7R0FDQTtHQUNBO0dBQ0E7R0FDQTtHQUNBO0dBQ0E7R0FDQTtHQUNBO0dBQ0E7R0FDQTtHQUNBO0dBQ0E7R0FDQTtHQUNBO0dBQ0E7R0FDQTtHQUNBO0dBQ0E7R0FDQTtHQUNBO0dBQ0E7R0FDQTtHQUNBO0VBQ0Q7RUFDQSxLQUFLLGFBQWEsSUFBSSxXQUFXLFNBQVMsU0FBUyxFQUFFLFdBQVcsQ0FBQztFQUNqRSxLQUFLLGdCQUFnQjtFQUNyQixLQUFLLGVBQWUsS0FBSyxpQkFBaUIsS0FBSztFQUMvQyxLQUFLLFFBQVEsUUFBUSxpQkFBaUIsVUFBVSxLQUFLLGNBQWM7RUFDbkUsS0FBSyxRQUFRLFFBQVEsaUJBQWlCLGFBQWEsS0FBSyxhQUFhLEVBQUUsU0FBUyxLQUFLLENBQUM7RUFDdEYsSUFBSSxLQUFLLFFBQVEsV0FBVyxLQUFLLFFBQVEsdUJBQXVCLEtBQUssUUFBUSxRQUFRLGlCQUFpQixTQUFTLEtBQUssT0FBTztFQUMzSCxLQUFLLFFBQVEsUUFBUSxpQkFBaUIsZUFBZSxLQUFLLGFBQWE7RUFDdkUsS0FBSyxnQkFBZ0IsSUFBSSxjQUFjLGNBQWM7R0FDcEQ7R0FDQTtFQUNELENBQUM7RUFDRCxLQUFLLGNBQWMsR0FBRyxVQUFVLEtBQUssZUFBZTtFQUNwRCxJQUFJLEtBQUssUUFBUSxZQUFZO0dBQzVCLEtBQUssY0FBYztHQUNuQixLQUFLLFlBQVksaUJBQWlCLGlCQUFpQixLQUFLLGVBQWU7RUFDeEU7RUFDQSxJQUFJLEtBQUssUUFBUSxTQUFTLEtBQUssU0FBUyxzQkFBc0IsS0FBSyxHQUFHO0NBQ3ZFOzs7O0NBSUEsVUFBVTtFQUNULEtBQUssUUFBUSxRQUFRO0VBQ3JCLElBQUksS0FBSywwQkFBMEIsTUFBTTtHQUN4QyxhQUFhLEtBQUsscUJBQXFCO0dBQ3ZDLEtBQUssd0JBQXdCO0VBQzlCO0VBQ0EsS0FBSyxRQUFRLFFBQVEsb0JBQW9CLFVBQVUsS0FBSyxjQUFjO0VBQ3RFLEtBQUssUUFBUSxRQUFRLG9CQUFvQixhQUFhLEtBQUssYUFBYSxFQUFFLFNBQVMsS0FBSyxDQUFDO0VBQ3pGLEtBQUssUUFBUSxRQUFRLG9CQUFvQixlQUFlLEtBQUssYUFBYTtFQUMxRSxJQUFJLEtBQUssUUFBUSxXQUFXLEtBQUssUUFBUSx1QkFBdUIsS0FBSyxRQUFRLFFBQVEsb0JBQW9CLFNBQVMsS0FBSyxPQUFPO0VBQzlILEtBQUssY0FBYyxRQUFRO0VBQzNCLEtBQUssV0FBVyxRQUFRO0VBQ3hCLEtBQUssaUJBQWlCO0VBQ3RCLElBQUksS0FBSyxRQUFRLHFCQUFxQixLQUFLLE1BQU07Q0FDbEQ7Q0FDQSxHQUFHLE9BQU8sVUFBVTtFQUNuQixPQUFPLEtBQUssUUFBUSxHQUFHLE9BQU8sUUFBUTtDQUN2QztDQUNBLElBQUksT0FBTyxVQUFVO0VBQ3BCLE9BQU8sS0FBSyxRQUFRLElBQUksT0FBTyxRQUFRO0NBQ3hDO0NBQ0EsZUFBZSxNQUFNO0VBQ3BCLElBQUksRUFBRSxhQUFhLGNBQ2Q7T0FBQSxLQUFLLGdCQUFnQixZQUFZLEtBQUssZ0JBQWdCLE9BQU8sRUFBRSxnQkFBZ0I7RUFBQTtDQUVyRjtDQUNBLCtCQUErQjtFQUM5QixLQUFLLFFBQVEsUUFBUSxjQUFjLElBQUksWUFBWSxhQUFhO0dBQy9ELFNBQVMsS0FBSyxRQUFRLFlBQVk7R0FDbEMsUUFBUSxFQUFFLGdCQUFnQixLQUFLO0VBQ2hDLENBQUMsQ0FBQztDQUNIO0NBQ0EsSUFBSSxXQUFXO0VBQ2QsTUFBTSxXQUFXLEtBQUssZUFBZSxlQUFlO0VBQ3BELE9BQU8saUJBQWlCLEtBQUssV0FBVyxDQUFDLENBQUM7Q0FDM0M7Q0FDQSxnQkFBZ0I7RUFDZixJQUFJLENBQUMsVUFBVSxNQUFNLENBQUMsQ0FBQyxTQUFTLEtBQUssUUFBUSxHQUFHLEtBQUssYUFBYTtPQUM3RCxLQUFLLGNBQWM7Q0FDekI7Q0FDQSxtQkFBbUIsVUFBVTtFQUM1QixJQUFJLE1BQU0sY0FBYyxTQUFTLFVBQVUsS0FBSyxNQUFNLFdBQVcsS0FBSyxhQUFhLEtBQUssY0FBYztDQUN2RztDQUNBLFVBQVUsUUFBUTtFQUNqQixJQUFJLEtBQUssY0FBYyxLQUFLLFFBQVEsUUFBUSxTQUFTO0dBQ3BELE1BQU07R0FDTixVQUFVO0VBQ1gsQ0FBQztPQUNJLEtBQUssUUFBUSxRQUFRLFNBQVM7R0FDbEMsS0FBSztHQUNMLFVBQVU7RUFDWCxDQUFDO0NBQ0Y7Q0FDQSxXQUFXLFVBQVU7RUFDcEIsTUFBTSxtQkFBbUIsTUFBTSxhQUFhLENBQUMsQ0FBQyxRQUFRLFNBQVMsZ0JBQWdCLHFCQUFxQixLQUFLLElBQUksQ0FBQyxDQUFDLEtBQUssWUFBWSxJQUFJLElBQUksUUFBUSxJQUFJLENBQUM7RUFDckosTUFBTSxhQUFhLElBQUksSUFBSSxPQUFPLFNBQVMsSUFBSTtFQUMvQyxJQUFJLEtBQUssUUFBUSxTQUFTO0dBQ3pCLE1BQU0sbUJBQW1CLGlCQUFpQixNQUFNLGNBQWMsV0FBVyxTQUFTLFVBQVUsUUFBUSxXQUFXLGFBQWEsVUFBVSxZQUFZLFVBQVUsSUFBSTtHQUNoSyxJQUFJLGtCQUFrQjtJQUNyQixNQUFNLFVBQVUsT0FBTyxLQUFLLFFBQVEsWUFBWSxZQUFZLEtBQUssUUFBUSxVQUFVLEtBQUssUUFBUSxVQUFVLEtBQUs7SUFDL0csTUFBTSxTQUFTLG1CQUFtQixpQkFBaUIsSUFBSTtJQUN2RCxLQUFLLFNBQVMsUUFBUSxPQUFPO0lBQzdCO0dBQ0Q7RUFDRDtFQUNBLElBQUksS0FBSyxRQUFRLHVCQUNaO09BQUEsaUJBQWlCLE1BQU0sY0FBYyxXQUFXLFNBQVMsVUFBVSxRQUFRLFdBQVcsYUFBYSxVQUFVLFFBQVEsR0FBRztJQUMzSCxLQUFLLE1BQU07SUFDWDtHQUNEOztDQUVGO0NBQ0EsaUJBQWlCLFVBQVU7RUFDMUIsSUFBSSxNQUFNLFdBQVcsR0FBRyxLQUFLLE1BQU07Q0FDcEM7Q0FDQSx5QkFBeUIsT0FBTztFQUMvQixNQUFNLFlBQVksT0FBTyxhQUFhO0VBQ3RDLElBQUksQ0FBQyxhQUFhLFVBQVUsZUFBZSxVQUFVLGVBQWUsR0FBRyxPQUFPO0VBQzlFLE1BQU0sUUFBUSxNQUFNLGNBQWMsTUFBTSxNQUFNLGVBQWU7RUFDN0QsSUFBSSxDQUFDLE9BQU8sT0FBTztFQUNuQixNQUFNLFFBQVEsVUFBVSxXQUFXLENBQUMsQ0FBQyxDQUFDLGVBQWU7RUFDckQsSUFBSSxNQUFNLFdBQVcsR0FBRyxPQUFPO0VBQy9CLE1BQU0sUUFBUSxNQUFNO0VBQ3BCLE1BQU0sT0FBTyxNQUFNLE1BQU0sU0FBUztFQUNsQyxNQUFNLGdCQUFnQjtFQUN0QixNQUFNLFlBQVksS0FBSyxNQUFNLE1BQU0sVUFBVSxNQUFNLE1BQU0sTUFBTSxVQUFVLE1BQU0sR0FBRyxLQUFLO0VBQ3ZGLE1BQU0sVUFBVSxLQUFLLE1BQU0sTUFBTSxVQUFVLEtBQUssT0FBTyxNQUFNLFVBQVUsS0FBSyxNQUFNLEtBQUs7RUFDdkYsT0FBTyxhQUFhO0NBQ3JCO0NBQ0EsbUJBQW1CLFNBQVM7RUFDM0IsSUFBSSxPQUFPLEtBQUssUUFBUSxrQkFBa0IsY0FBYyxLQUFLLFFBQVEsY0FBYyxJQUFJLE1BQU0sT0FBTztFQUNwRyxNQUFNLEVBQUUsUUFBUSxRQUFRLFVBQVU7RUFDbEMsS0FBSyxRQUFRLEtBQUssa0JBQWtCO0dBQ25DO0dBQ0E7R0FDQTtFQUNELENBQUM7RUFDRCxJQUFJLE1BQU0sU0FBUztFQUNuQixJQUFJLE1BQU0sc0JBQXNCO0VBQ2hDLE1BQU0sVUFBVSxNQUFNLEtBQUssU0FBUyxPQUFPO0VBQzNDLE1BQU0sVUFBVSxNQUFNLEtBQUssU0FBUyxPQUFPO0VBQzNDLElBQUksV0FBVyxLQUFLLE9BQU87R0FDMUIsSUFBSSxNQUFNLFNBQVMsY0FBYyxLQUFLLHVCQUF1QixLQUFLLHlCQUF5QixLQUFLO0dBQ2hHLElBQUksS0FBSyxzQkFBc0I7SUFDOUIsSUFBSSxNQUFNLFNBQVMsWUFBWSxLQUFLLHVCQUF1QjtJQUMzRDtHQUNEO0VBQ0Q7RUFDQSxLQUFLLGFBQWEsTUFBTSxTQUFTLGdCQUFnQixNQUFNLFNBQVM7RUFDaEUsTUFBTSxlQUFlLFdBQVcsS0FBSyxXQUFXO0VBQ2hELElBQUksS0FBSyxRQUFRLGFBQWEsV0FBVyxNQUFNLFNBQVMsZ0JBQWdCLGdCQUFnQixDQUFDLEtBQUssYUFBYSxDQUFDLEtBQUssVUFBVTtHQUMxSCxLQUFLLE1BQU07R0FDWDtFQUNEO0VBQ0EsTUFBTSxtQkFBbUIsS0FBSyxRQUFRLHVCQUF1QixjQUFjLFdBQVcsS0FBSyxLQUFLLFFBQVEsdUJBQXVCLGdCQUFnQixXQUFXO0VBQzFKLElBQUksZ0JBQWdCLGtCQUFrQjtFQUN0QyxJQUFJLGVBQWUsTUFBTSxhQUFhO0VBQ3RDLGVBQWUsYUFBYSxNQUFNLEdBQUcsYUFBYSxRQUFRLEtBQUssV0FBVyxDQUFDO0VBQzNFLE1BQU0sVUFBVSxLQUFLLFFBQVE7RUFDN0IsTUFBTSxxQkFBcUIsS0FBSyxJQUFJLE1BQU0sS0FBSyxLQUFLLElBQUksTUFBTSxJQUFJLGVBQWU7RUFDakYsSUFBSSxhQUFhLE1BQU0sU0FBUyxnQkFBZ0IsZ0JBQWdCLE9BQU8sWUFBWSxjQUFjLFVBQVUsSUFBSSxLQUFLLEtBQUssZUFBZSxvQkFBb0IsS0FBSyx1QkFBdUIsY0FBYyxLQUFLLGVBQWUsNkJBQTZCLEtBQUssdUJBQXVCLGdCQUFnQixLQUFLLGVBQWUsK0JBQStCLEtBQUssV0FBVyxLQUFLLGVBQWUsMEJBQTBCLEtBQUssV0FBVyxLQUFLLGVBQWUsMEJBQTBCLEtBQUssS0FBSyxRQUFRLHFCQUFxQixLQUFLLGdCQUFnQixNQUFNO0dBQ25oQjtHQUNBO0VBQ0QsQ0FBQyxFQUFFLEdBQUc7RUFDTixJQUFJLEtBQUssYUFBYSxLQUFLLFVBQVU7R0FDcEMsSUFBSSxNQUFNLFlBQVksTUFBTSxlQUFlO0dBQzNDO0VBQ0Q7RUFDQSxJQUFJLEVBQUUsS0FBSyxRQUFRLGFBQWEsV0FBVyxLQUFLLFFBQVEsZUFBZSxVQUFVO0dBQ2hGLEtBQUssY0FBYztHQUNuQixLQUFLLFFBQVEsS0FBSztHQUNsQixNQUFNLHVCQUF1QjtHQUM3QjtFQUNEO0VBQ0EsSUFBSSxRQUFRO0VBQ1osSUFBSSxLQUFLLFFBQVEsdUJBQXVCLFFBQVEsUUFBUSxLQUFLLElBQUksTUFBTSxJQUFJLEtBQUssSUFBSSxNQUFNLElBQUksU0FBUztPQUNsRyxJQUFJLEtBQUssUUFBUSx1QkFBdUIsY0FBYyxRQUFRO0VBQ25FLElBQUksQ0FBQyxLQUFLLFFBQVEsY0FBYyxLQUFLLFFBQVEsWUFBWSxLQUFLLFFBQVEsWUFBWSxVQUFVLEtBQUssUUFBUSxNQUFNLEtBQUssaUJBQWlCLEtBQUssS0FBSyxpQkFBaUIsS0FBSyxTQUFTLEtBQUssbUJBQW1CLEtBQUssU0FBUyxLQUFLLEtBQUssbUJBQW1CLEtBQUssU0FBUyxTQUFTLElBQUksTUFBTSx1QkFBdUI7RUFDelMsSUFBSSxNQUFNLFlBQVksTUFBTSxlQUFlO0VBQzNDLE1BQU0sY0FBYyxXQUFXLEtBQUssUUFBUTtFQUM1QyxNQUFNLGtCQUFrQixXQUFXLE1BQU0sU0FBUztFQUNsRCxJQUFJLGlCQUFpQixRQUFRLEtBQUssS0FBSyxLQUFLLElBQUksS0FBSyxJQUFJLEtBQUssUUFBUSxLQUFLLEtBQUssUUFBUTtFQUN4RixLQUFLLFNBQVMsS0FBSyxlQUFlLE9BQU87R0FDeEMsY0FBYztHQUNkLEdBQUcsY0FBYyxFQUFFLE1BQU0sa0JBQWtCLEtBQUssUUFBUSxnQkFBZ0IsRUFBRSxJQUFJO0lBQzdFLE1BQU0sS0FBSyxRQUFRO0lBQ25CLFVBQVUsS0FBSyxRQUFRO0lBQ3ZCLFFBQVEsS0FBSyxRQUFRO0dBQ3RCO0VBQ0QsQ0FBQztDQUNGOzs7O0NBSUEsU0FBUztFQUNSLEtBQUssV0FBVyxPQUFPO0VBQ3ZCLEtBQUssaUJBQWlCLEtBQUssZUFBZSxLQUFLO0VBQy9DLEtBQUssS0FBSztDQUNYO0NBQ0EsT0FBTztFQUNOLEtBQUssUUFBUSxLQUFLLFVBQVUsSUFBSTtDQUNqQztDQUNBLHVCQUF1QjtFQUN0QixJQUFJLEtBQUssMEJBQTBCLE1BQU07R0FDeEMsYUFBYSxLQUFLLHFCQUFxQjtHQUN2QyxLQUFLLHdCQUF3QjtFQUM5QjtFQUNBLElBQUksS0FBSywrQkFBK0I7R0FDdkMsS0FBSyxnQ0FBZ0M7R0FDckM7RUFDRDtFQUNBLElBQUksS0FBSyxnQkFBZ0IsU0FBUyxLQUFLLGdCQUFnQixVQUFVO0dBQ2hFLE1BQU0sYUFBYSxLQUFLO0dBQ3hCLEtBQUssaUJBQWlCLEtBQUssZUFBZSxLQUFLO0dBQy9DLEtBQUssZUFBZSxLQUFLO0dBQ3pCLEtBQUssV0FBVyxLQUFLLGlCQUFpQjtHQUN0QyxLQUFLLFlBQVksS0FBSyxLQUFLLEtBQUssaUJBQWlCLFVBQVU7R0FDM0QsSUFBSSxDQUFDLEtBQUssV0FBVyxLQUFLLGNBQWM7R0FDeEMsS0FBSyxLQUFLO0dBQ1YsSUFBSSxLQUFLLGFBQWEsR0FBRyxLQUFLLHdCQUF3QixpQkFBaUI7SUFDdEUsS0FBSyxlQUFlLEtBQUs7SUFDekIsS0FBSyxXQUFXO0lBQ2hCLEtBQUssY0FBYztJQUNuQixLQUFLLEtBQUs7R0FDWCxHQUFHLEdBQUc7RUFDUDtDQUNEO0NBQ0EsUUFBUTtFQUNQLEtBQUssV0FBVztFQUNoQixLQUFLLGNBQWM7RUFDbkIsS0FBSyxpQkFBaUIsS0FBSyxlQUFlLEtBQUs7RUFDL0MsS0FBSyxlQUFlLEtBQUssV0FBVztFQUNwQyxLQUFLLFFBQVEsS0FBSztDQUNuQjs7OztDQUlBLFFBQVE7RUFDUCxJQUFJLENBQUMsS0FBSyxXQUFXO0VBQ3JCLElBQUksS0FBSyxRQUFRLFlBQVk7R0FDNUIsS0FBSyxZQUFZLE1BQU0sZUFBZSxVQUFVO0dBQ2hEO0VBQ0Q7RUFDQSxLQUFLLGNBQWM7Q0FDcEI7Q0FDQSxnQkFBZ0I7RUFDZixJQUFJLENBQUMsS0FBSyxXQUFXO0VBQ3JCLEtBQUssTUFBTTtFQUNYLEtBQUssWUFBWTtFQUNqQixLQUFLLEtBQUs7Q0FDWDs7OztDQUlBLE9BQU87RUFDTixJQUFJLEtBQUssV0FBVztFQUNwQixJQUFJLEtBQUssUUFBUSxZQUFZO0dBQzVCLEtBQUssWUFBWSxNQUFNLFlBQVksWUFBWSxNQUFNO0dBQ3JEO0VBQ0Q7RUFDQSxLQUFLLGFBQWE7Q0FDbkI7Q0FDQSxlQUFlO0VBQ2QsSUFBSSxLQUFLLFdBQVc7RUFDcEIsS0FBSyxNQUFNO0VBQ1gsS0FBSyxZQUFZO0VBQ2pCLEtBQUssS0FBSztDQUNYOzs7Ozs7Q0FNQSxPQUFPLFNBQVM7RUFDZixNQUFNLFlBQVksUUFBUSxLQUFLLFFBQVE7RUFDdkMsS0FBSyxPQUFPO0VBQ1osS0FBSyxRQUFRLFFBQVEsWUFBWSxJQUFJO0VBQ3JDLElBQUksS0FBSyxRQUFRLFNBQVMsS0FBSyxTQUFTLHNCQUFzQixLQUFLLEdBQUc7Q0FDdkU7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztDQXFCQSxTQUFTLFNBQVMsRUFBRSxTQUFTLEdBQUcsWUFBWSxPQUFPLE9BQU8sT0FBTyxlQUFlLE1BQU0sT0FBTyxlQUFlLEtBQUssUUFBUSxPQUFPLEtBQUssR0FBRyxXQUFXLGVBQWUsS0FBSyxRQUFRLFdBQVcsS0FBSyxHQUFHLFNBQVMsZUFBZSxLQUFLLFFBQVEsU0FBUyxLQUFLLEdBQUcsU0FBUyxZQUFZLFFBQVEsT0FBTyxhQUFhLENBQUMsR0FBRztFQUM1UyxJQUFJLEtBQUssc0JBQXNCLElBQUksY0FBYyxZQUFZO09BQ3hEO0dBQ0osT0FBTztHQUNQLFdBQVcsS0FBSztHQUNoQixTQUFTLEtBQUs7RUFDZjtFQUNBLEtBQUssS0FBSyxhQUFhLEtBQUssYUFBYSxDQUFDLE9BQU87RUFDakQsSUFBSSxTQUFTO0VBQ2IsSUFBSSxpQkFBaUI7RUFDckIsSUFBSSxPQUFPLFdBQVcsWUFBWTtHQUNqQztHQUNBO0dBQ0E7R0FDQTtFQUNELENBQUMsQ0FBQyxTQUFTLE1BQU0sR0FBRyxTQUFTO09BQ3hCLElBQUksT0FBTyxXQUFXLFlBQVk7R0FDdEM7R0FDQTtHQUNBO0VBQ0QsQ0FBQyxDQUFDLFNBQVMsTUFBTSxHQUFHLFNBQVMsS0FBSztPQUM3QjtHQUNKLElBQUksT0FBTztHQUNYLElBQUksT0FBTyxXQUFXLFVBQVU7SUFDL0IsT0FBTyxPQUFPLFdBQVcsR0FBRyxJQUFJLFNBQVMsZUFBZSxPQUFPLE1BQU0sQ0FBQyxDQUFDLElBQUksU0FBUyxjQUFjLE1BQU07SUFDeEcsSUFBSSxDQUFDLE1BQU0sSUFBSSxXQUFXLFFBQVEsU0FBUztTQUN0QyxRQUFRLEtBQUssMkJBQTJCLE1BQU07R0FDcEQsT0FBTyxJQUFJLGtCQUFrQixTQUFTLE9BQU87R0FDN0MsSUFBSSxNQUFNO0lBQ1QsSUFBSSxLQUFLLFFBQVEsWUFBWSxRQUFRO0tBQ3BDLE1BQU0sY0FBYyxLQUFLLFlBQVksc0JBQXNCO0tBQzNELGtCQUFrQixLQUFLLGVBQWUsWUFBWSxPQUFPLFlBQVk7SUFDdEU7SUFDQSxNQUFNLE9BQU8sS0FBSyxzQkFBc0I7SUFDeEMsTUFBTSxjQUFjLGlCQUFpQixJQUFJO0lBQ3pDLE1BQU0sZUFBZSxLQUFLLGVBQWUsT0FBTyxXQUFXLFlBQVksZ0JBQWdCLElBQUksT0FBTyxXQUFXLFlBQVksZUFBZTtJQUN4SSxNQUFNLGlCQUFpQixpQkFBaUIsS0FBSyxXQUFXO0lBQ3hELE1BQU0sZ0JBQWdCLEtBQUssZUFBZSxPQUFPLFdBQVcsZUFBZSxpQkFBaUIsSUFBSSxPQUFPLFdBQVcsZUFBZSxnQkFBZ0I7SUFDakosVUFBVSxLQUFLLGVBQWUsS0FBSyxPQUFPLEtBQUssT0FBTyxLQUFLLGtCQUFrQixPQUFPLE1BQU0sWUFBWSxJQUFJLElBQUksaUJBQWlCLE9BQU8sTUFBTSxhQUFhLElBQUksSUFBSTtHQUNsSztFQUNEO0VBQ0EsSUFBSSxPQUFPLFdBQVcsVUFBVTtFQUNoQyxVQUFVO0VBQ1YsSUFBSSxLQUFLLFFBQVEsVUFDWjtPQUFBLGNBQWM7SUFDakIsS0FBSyxlQUFlLEtBQUssaUJBQWlCLEtBQUs7SUFDL0MsTUFBTSxXQUFXLFNBQVMsS0FBSztJQUMvQixJQUFJLFdBQVcsS0FBSyxRQUFRLEdBQUcsVUFBVSxLQUFLO1NBQ3pDLElBQUksV0FBVyxDQUFDLEtBQUssUUFBUSxHQUFHLFVBQVUsS0FBSztHQUNyRDtTQUNNLFNBQVMsTUFBTSxHQUFHLFFBQVEsS0FBSyxLQUFLO0VBQzNDLElBQUksV0FBVyxLQUFLLGNBQWM7R0FDakMsVUFBVSxJQUFJO0dBQ2QsYUFBYSxJQUFJO0dBQ2pCO0VBQ0Q7RUFDQSxLQUFLLFdBQVcsWUFBWSxDQUFDO0VBQzdCLElBQUksV0FBVztHQUNkLEtBQUssaUJBQWlCLEtBQUssZUFBZTtHQUMxQyxLQUFLLFVBQVUsS0FBSyxNQUFNO0dBQzFCLEtBQUssTUFBTTtHQUNYLEtBQUssNkJBQTZCO0dBQ2xDLEtBQUssS0FBSztHQUNWLGFBQWEsSUFBSTtHQUNqQixLQUFLLFdBQVcsQ0FBQztHQUNqQiw0QkFBNEI7SUFDM0IsS0FBSyx1QkFBdUI7R0FDN0IsQ0FBQztHQUNEO0VBQ0Q7RUFDQSxJQUFJLENBQUMsY0FBYyxLQUFLLGVBQWU7RUFDdkMsSUFBSSxPQUFPLGFBQWEsWUFBWSxPQUFPLFdBQVcsWUFBWSxTQUFTO09BQ3RFLElBQUksT0FBTyxXQUFXLGNBQWMsT0FBTyxhQUFhLFVBQVUsV0FBVztFQUNsRixLQUFLLFFBQVEsT0FBTyxLQUFLLGdCQUFnQixRQUFRO0dBQ2hEO0dBQ0E7R0FDQTtHQUNBLGVBQWU7SUFDZCxJQUFJLE1BQU0sS0FBSyxXQUFXO0lBQzFCLEtBQUssY0FBYztJQUNuQixVQUFVLElBQUk7R0FDZjtHQUNBLFdBQVcsT0FBTyxjQUFjO0lBQy9CLEtBQUssY0FBYztJQUNuQixLQUFLLGVBQWUsS0FBSztJQUN6QixLQUFLLFdBQVcsUUFBUSxLQUFLO0lBQzdCLEtBQUssWUFBWSxLQUFLLEtBQUssS0FBSyxRQUFRO0lBQ3hDLEtBQUssaUJBQWlCO0lBQ3RCLEtBQUssVUFBVSxLQUFLLE1BQU07SUFDMUIsSUFBSSxjQUFjLEtBQUssZUFBZTtJQUN0QyxJQUFJLENBQUMsV0FBVyxLQUFLLEtBQUs7SUFDMUIsSUFBSSxXQUFXO0tBQ2QsS0FBSyxNQUFNO0tBQ1gsS0FBSyxLQUFLO0tBQ1YsYUFBYSxJQUFJO0tBQ2pCLEtBQUssV0FBVyxDQUFDO0tBQ2pCLDRCQUE0QjtNQUMzQixLQUFLLHVCQUF1QjtLQUM3QixDQUFDO0tBQ0QsS0FBSyw2QkFBNkI7SUFDbkM7R0FDRDtFQUNELENBQUM7Q0FDRjtDQUNBLCtCQUErQjtFQUM5QixLQUFLLGdDQUFnQztFQUNyQyw0QkFBNEI7R0FDM0IsS0FBSyxnQ0FBZ0M7RUFDdEMsQ0FBQztDQUNGO0NBQ0EsZ0JBQWdCLE1BQU0sRUFBRSxRQUFRLFVBQVU7RUFDekMsTUFBTSxPQUFPLEtBQUssSUFBSTtFQUN0QixJQUFJLENBQUMsS0FBSyxRQUFRLEtBQUssU0FBUyxDQUFDO0VBQ2pDLE1BQU0sUUFBUSxLQUFLO0VBQ25CLElBQUk7RUFDSixJQUFJO0VBQ0osSUFBSTtFQUNKLElBQUk7RUFDSixJQUFJO0VBQ0osSUFBSTtFQUNKLElBQUk7RUFDSixJQUFJO0VBQ0osSUFBSTtFQUNKLElBQUk7RUFDSixJQUFJLFFBQVEsTUFBTSxRQUFRLEtBQUssS0FBSztHQUNuQyxNQUFNLE9BQU8sS0FBSyxJQUFJO0dBQ3RCLE1BQU0sZ0JBQWdCLE9BQU8saUJBQWlCLElBQUk7R0FDbEQsTUFBTSxnQkFBZ0I7R0FDdEIsZUFBZTtJQUNkO0lBQ0E7SUFDQTtHQUNELENBQUMsQ0FBQyxTQUFTLGNBQWMsU0FBUztHQUNsQyxlQUFlO0lBQ2Q7SUFDQTtJQUNBO0dBQ0QsQ0FBQyxDQUFDLFNBQVMsY0FBYyxTQUFTO0dBQ2xDLHlCQUF5QixDQUFDLE1BQU0sQ0FBQyxDQUFDLFNBQVMsY0FBYyxtQkFBbUI7R0FDNUUseUJBQXlCLENBQUMsTUFBTSxDQUFDLENBQUMsU0FBUyxjQUFjLG1CQUFtQjtHQUM1RSxNQUFNLGVBQWU7R0FDckIsTUFBTSxlQUFlO0dBQ3JCLElBQUksRUFBRSxnQkFBZ0IsZUFBZSxPQUFPO0dBQzVDLGNBQWMsS0FBSztHQUNuQixlQUFlLEtBQUs7R0FDcEIsY0FBYyxLQUFLO0dBQ25CLGVBQWUsS0FBSztHQUNwQixnQkFBZ0IsY0FBYztHQUM5QixnQkFBZ0IsZUFBZTtHQUMvQixNQUFNLGdCQUFnQjtHQUN0QixNQUFNLGdCQUFnQjtHQUN0QixNQUFNLGNBQWM7R0FDcEIsTUFBTSxlQUFlO0dBQ3JCLE1BQU0sY0FBYztHQUNwQixNQUFNLGVBQWU7R0FDckIsTUFBTSx5QkFBeUI7R0FDL0IsTUFBTSx5QkFBeUI7RUFDaEMsT0FBTztHQUNOLGdCQUFnQixNQUFNO0dBQ3RCLGdCQUFnQixNQUFNO0dBQ3RCLGVBQWUsTUFBTTtHQUNyQixlQUFlLE1BQU07R0FDckIsY0FBYyxNQUFNO0dBQ3BCLGVBQWUsTUFBTTtHQUNyQixjQUFjLE1BQU07R0FDcEIsZUFBZSxNQUFNO0dBQ3JCLHlCQUF5QixNQUFNO0dBQy9CLHlCQUF5QixNQUFNO0VBQ2hDO0VBQ0EsSUFBSSxFQUFFLGdCQUFnQixpQkFBaUIsZ0JBQWdCLGdCQUFnQixPQUFPO0VBQzlFLE1BQU0sY0FBYyxLQUFLLElBQUksTUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLElBQUksZUFBZTtFQUMxRSxJQUFJO0VBQ0osSUFBSTtFQUNKLElBQUk7RUFDSixJQUFJO0VBQ0osSUFBSTtFQUNKLElBQUk7RUFDSixJQUFJLGdCQUFnQixjQUFjO0dBQ2pDLFNBQVMsS0FBSyxNQUFNLEtBQUssVUFBVTtHQUNuQyxZQUFZLGNBQWM7R0FDMUIsUUFBUTtHQUNSLGNBQWM7R0FDZCxlQUFlO0dBQ2Ysd0JBQXdCO0VBQ3pCLE9BQU8sSUFBSSxnQkFBZ0IsWUFBWTtHQUN0QyxTQUFTLEtBQUssTUFBTSxLQUFLLFNBQVM7R0FDbEMsWUFBWSxlQUFlO0dBQzNCLFFBQVE7R0FDUixjQUFjO0dBQ2QsZUFBZTtHQUNmLHdCQUF3QjtFQUN6QixPQUFPLE9BQU87RUFDZCxJQUFJLENBQUMsMEJBQTBCLFVBQVUsYUFBYSxVQUFVLElBQUksT0FBTztFQUMzRSxRQUFRLFFBQVEsSUFBSSxTQUFTLFlBQVksU0FBUyxNQUFNLGVBQWU7Q0FDeEU7Ozs7Q0FJQSxJQUFJLGNBQWM7RUFDakIsT0FBTyxLQUFLLFFBQVEsWUFBWSxTQUFTLFNBQVMsa0JBQWtCLEtBQUssUUFBUTtDQUNsRjs7OztDQUlBLElBQUksUUFBUTtFQUNYLElBQUksS0FBSyxRQUFRLGlCQUFpQjtHQUNqQyxJQUFJLEtBQUssY0FBYyxPQUFPLEtBQUssWUFBWSxjQUFjLEtBQUssWUFBWTtHQUM5RSxPQUFPLEtBQUssWUFBWSxlQUFlLEtBQUssWUFBWTtFQUN6RDtFQUNBLE9BQU8sS0FBSyxXQUFXLE1BQU0sS0FBSyxlQUFlLE1BQU07Q0FDeEQ7Ozs7Q0FJQSxJQUFJLGVBQWU7RUFDbEIsT0FBTyxLQUFLLFFBQVEsZ0JBQWdCO0NBQ3JDOzs7O0NBSUEsSUFBSSxlQUFlO0VBQ2xCLE1BQU0sVUFBVSxLQUFLLFFBQVE7RUFDN0IsT0FBTyxLQUFLLGVBQWUsUUFBUSxXQUFXLFFBQVEsYUFBYSxRQUFRLFdBQVcsUUFBUTtDQUMvRjs7OztDQUlBLElBQUksU0FBUztFQUNaLE9BQU8sS0FBSyxRQUFRLFdBQVcsT0FBTyxLQUFLLGdCQUFnQixLQUFLLEtBQUssSUFBSSxLQUFLO0NBQy9FOzs7O0NBSUEsSUFBSSxXQUFXO0VBQ2QsT0FBTyxLQUFLLFVBQVUsSUFBSSxJQUFJLEtBQUssU0FBUyxLQUFLO0NBQ2xEOzs7O0NBSUEsSUFBSSxjQUFjO0VBQ2pCLE9BQU8sS0FBSztDQUNiO0NBQ0EsSUFBSSxZQUFZLE9BQU87RUFDdEIsSUFBSSxLQUFLLGlCQUFpQixPQUFPO0dBQ2hDLEtBQUssZUFBZTtHQUNwQixLQUFLLGdCQUFnQjtFQUN0QjtDQUNEOzs7O0NBSUEsSUFBSSxZQUFZO0VBQ2YsT0FBTyxLQUFLO0NBQ2I7Q0FDQSxJQUFJLFVBQVUsT0FBTztFQUNwQixJQUFJLEtBQUssZUFBZSxPQUFPO0dBQzlCLEtBQUssYUFBYTtHQUNsQixLQUFLLGdCQUFnQjtFQUN0QjtDQUNEOzs7O0NBSUEsSUFBSSxXQUFXO0VBQ2QsT0FBTyxLQUFLO0NBQ2I7Q0FDQSxJQUFJLFNBQVMsT0FBTztFQUNuQixJQUFJLEtBQUssY0FBYyxPQUFPO0dBQzdCLEtBQUssWUFBWTtHQUNqQixLQUFLLGdCQUFnQjtFQUN0QjtDQUNEOzs7O0NBSUEsSUFBSSxXQUFXO0VBQ2QsT0FBTyxLQUFLLGdCQUFnQjtDQUM3Qjs7OztDQUlBLElBQUksdUJBQXVCO0VBQzFCLE9BQU8sS0FBSyxRQUFRLHdCQUF3QixLQUFLLHdCQUF3QjtDQUMxRTs7OztDQUlBLElBQUksWUFBWTtFQUNmLElBQUksWUFBWTtFQUNoQixJQUFJLEtBQUssUUFBUSxZQUFZLGFBQWE7RUFDMUMsSUFBSSxLQUFLLFdBQVcsYUFBYTtFQUNqQyxJQUFJLEtBQUssVUFBVSxhQUFhO0VBQ2hDLElBQUksS0FBSyxhQUFhLGFBQWE7RUFDbkMsSUFBSSxLQUFLLGdCQUFnQixVQUFVLGFBQWE7RUFDaEQsT0FBTztDQUNSO0NBQ0Esa0JBQWtCO0VBQ2pCLEtBQUssaUJBQWlCO0VBQ3RCLEtBQUssVUFBVSxNQUFNLEdBQUcsQ0FBQyxDQUFDLFNBQVMsY0FBYztHQUNoRCxLQUFLLFlBQVksVUFBVSxJQUFJLFNBQVM7RUFDekMsQ0FBQztDQUNGO0NBQ0EsbUJBQW1CO0VBQ2xCLEtBQUssTUFBTSxhQUFhLE1BQU0sS0FBSyxLQUFLLFlBQVksU0FBUyxHQUFHLElBQUksY0FBYyxXQUFXLFVBQVUsV0FBVyxRQUFRLEdBQUcsS0FBSyxZQUFZLFVBQVUsT0FBTyxTQUFTO0NBQ3pLO0FBQ0Q7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUNyZ0NBLElBQU0sT0FBTztDQUFFLE9BQU87Q0FBTSxRQUFRO0NBQUssUUFBUTtBQUFLOzs7Ozs7QUFPdEQsSUFBTSxnQkFBZ0IsQ0FBQyxTQUFTLGtCQUFrQjtBQUVsRCxJQUFJLFFBQVE7QUFDWixJQUFJLFVBQVU7QUFDZCxJQUFJLGlCQUFpQjtBQUNyQixJQUFJLGVBQWU7QUFDbkIsSUFBSSxrQkFBa0I7QUFFdEIsSUFBTSxRQUFRLEVBQUUsZ0JBQWdCLE9BQU8sSUFBSSxTQUFTOztBQUdwRCxJQUFNLGdCQUFnQjtDQUNwQixlQUFlO0NBQ2YsT0FBTyxXQUFXLE9BQU87QUFDM0I7QUFFQSxJQUFNLG9CQUFvQjtDQUN4QixJQUFJLGNBQWM7Q0FDbEIsZUFBZTtDQUNmLE1BQU0sS0FBSyxPQUFPO0FBQ3BCOzs7Ozs7OztBQVNBLFNBQVMsZ0JBQWdCO0NBQ3ZCLGtCQUFrQjtDQUNsQixpQkFBaUIsSUFBSSxxQkFBcUI7RUFDeEMsSUFBSSxpQkFBaUI7R0FDbkIsa0JBQWtCO0dBQ2xCO0VBQ0Y7RUFDQSxZQUFZO0NBQ2QsQ0FBQztDQUNELGVBQWUsUUFBUSxTQUFTLGVBQWU7Q0FDL0MsT0FBTyxpQkFBaUIsVUFBVSxXQUFXO0FBQy9DO0FBRUEsU0FBUyxrQkFBa0I7Q0FDekIsZ0JBQWdCLFdBQVc7Q0FDM0IsaUJBQWlCO0NBQ2pCLE9BQU8sb0JBQW9CLFVBQVUsV0FBVztDQUNoRCxJQUFJLGNBQWMsWUFBWSxPQUFPO0NBQ3JDLGVBQWU7QUFDakI7Ozs7Ozs7Ozs7Ozs7O0FBZUEsU0FBZ0IsaUJBQWlCLFdBQVc7Q0FDMUMsSUFBSSxTQUFTLFNBQVM7Q0FDdEIsVUFBVTtDQUNWLFNBQVMsZ0JBQWdCLFVBQVUsSUFBSSxHQUFHLGFBQWE7Q0FFdkQsTUFBTSxpQkFBaUI7RUFDckIsTUFBTSxXQUFXO0dBQ2YsSUFBSSxDQUFDLFNBQVM7R0FDZCxVQUFVO0dBQ1YsUUFBUSxJQUFJLE1BQU07SUFDaEIsU0FBUztJQUNULFlBQVk7SUFDWixNQUFNLEtBQUssY0FBYyxLQUFLO0lBQzlCLFlBQVk7SUFDWixtQkFBbUI7SUFDbkIsU0FBUztJQUNULHVCQUF1QjtJQUN2QixVQUFVLFNBQVMsS0FBSyxhQUFhO0dBQ3ZDLENBQUM7R0FDRCxjQUFjO0dBQ2QsTUFBTSxNQUFNLE1BQU0sSUFBSTtFQUN4QixDQUFDO0NBQ0gsQ0FBQztDQUdELE9BRDZCLFdBQVcsa0NBQzVCLENBQUMsQ0FBQyxpQkFBaUIsV0FBVyxVQUFVLE1BQU0sV0FBVyxvQkFBb0IsR0FBRyxFQUFFLE1BQU0sS0FBSyxDQUFDO0FBQzVHO0FBRUEsU0FBZ0Isc0JBQXNCO0NBQ3BDLElBQUksU0FBUztFQUNYLFVBQVU7RUFDVixTQUFTLGdCQUFnQixVQUFVLE9BQU8sR0FBRyxhQUFhO0NBQzVEO0NBQ0EsWUFBWSxJQUFJO0NBQ2hCLGdCQUFnQjtDQUNoQixPQUFPLFFBQVE7Q0FDZixRQUFRO0FBQ1YifQ==