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
* Scorrimento morbido con Lenis, guidato dal frame loop di Motion (step "setup") così scroll() di Motion legge la
* posizione dello stesso frame. Solo rotella e trackpad; importato da theme.js se attivo, con puntatore preciso e
* senza riduzione del movimento. anchors: false lascia ai link interni lo spostamento del focus. Regole in CLAUDE.md.
* API: initSmoothScroll(intensity), destroySmoothScroll().
*/
/** lerp più basso = scorrimento più lungo. */
var LERP = {
	light: .16,
	medium: .1,
	strong: .06
};
/**
* Le classi che Lenis mette su <html> con queste opzioni. Se una versione nuova le cambia non si rompe nulla: torna
* solo il layout forzato descritto in initSmoothScroll.
*/
var LENIS_CLASSES = ["lenis", "lenis-autoToggle"];
var lenis = null;
var pending = false;
var resizeObserver = null;
var resizeQueued = false;
var skipFirstResize = true;
var step = ({ timestamp }) => lenis?.raf(timestamp);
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
* Al posto di autoResize, il cui setTimeout misurava a caricamento in corso e forzava il layout: qui al più una
* misura per fotogramma, nella fase read. La prima notifica si salta: Lenis ha appena misurato nel costruttore.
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
* Il costruttore di Lenis misura la pagina e cambia le classi di <html>: creato subito forzava il layout due volte.
* Qui le classi si scrivono subito e Lenis nasce nella fase read del fotogramma dopo, a layout già calcolato.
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic21vb3RoLXNjcm9sbC5qcmcxQk9Lai5qcyIsIm5hbWVzIjpbXSwic291cmNlcyI6WyIuLi9ub2RlX21vZHVsZXMvbGVuaXMvZGlzdC9sZW5pcy5tanMiLCIuLi9mcm9udGVuZC9zY3JpcHRzL3Ntb290aC1zY3JvbGwuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8jcmVnaW9uIHBhY2thZ2UuanNvblxudmFyIHZlcnNpb24gPSBcIjEuMy4yN1wiO1xuLy8jZW5kcmVnaW9uXG4vLyNyZWdpb24gcGFja2FnZXMvY29yZS9zcmMvbWF0aHMudHNcbi8qKlxuKiBDbGFtcCBhIHZhbHVlIGJldHdlZW4gYSBtaW5pbXVtIGFuZCBtYXhpbXVtIHZhbHVlXG4qXG4qIEBwYXJhbSBtaW4gTWluaW11bSB2YWx1ZVxuKiBAcGFyYW0gaW5wdXQgVmFsdWUgdG8gY2xhbXBcbiogQHBhcmFtIG1heCBNYXhpbXVtIHZhbHVlXG4qIEByZXR1cm5zIENsYW1wZWQgdmFsdWVcbiovXG5mdW5jdGlvbiBjbGFtcChtaW4sIGlucHV0LCBtYXgpIHtcblx0cmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4oaW5wdXQsIG1heCkpO1xufVxuLyoqXG4qICBMaW5lYXJseSBpbnRlcnBvbGF0ZSBiZXR3ZWVuIHR3byB2YWx1ZXMgdXNpbmcgYW4gYW1vdW50ICgwIDw9IHQgPD0gMSlcbipcbiogQHBhcmFtIHggRmlyc3QgdmFsdWVcbiogQHBhcmFtIHkgU2Vjb25kIHZhbHVlXG4qIEBwYXJhbSB0IEFtb3VudCB0byBpbnRlcnBvbGF0ZSAoMCA8PSB0IDw9IDEpXG4qIEByZXR1cm5zIEludGVycG9sYXRlZCB2YWx1ZVxuKi9cbmZ1bmN0aW9uIGxlcnAoeCwgeSwgdCkge1xuXHRyZXR1cm4gKDEgLSB0KSAqIHggKyB0ICogeTtcbn1cbi8qKlxuKiBEYW1wIGEgdmFsdWUgb3ZlciB0aW1lIHVzaW5nIGEgZGFtcGluZyBmYWN0b3Jcbioge0BsaW5rIGh0dHA6Ly93d3cucm9yeWRyaXNjb2xsLmNvbS8yMDE2LzAzLzA3L2ZyYW1lLXJhdGUtaW5kZXBlbmRlbnQtZGFtcGluZy11c2luZy1sZXJwL31cbipcbiogQHBhcmFtIHggSW5pdGlhbCB2YWx1ZVxuKiBAcGFyYW0geSBUYXJnZXQgdmFsdWVcbiogQHBhcmFtIGxhbWJkYSBEYW1waW5nIGZhY3RvclxuKiBAcGFyYW0gZHQgVGltZSBlbGFwc2VkIHNpbmNlIHRoZSBsYXN0IHVwZGF0ZVxuKiBAcmV0dXJucyBEYW1wZWQgdmFsdWVcbiovXG5mdW5jdGlvbiBkYW1wKHgsIHksIGxhbWJkYSwgZGVsdGFUaW1lKSB7XG5cdHJldHVybiBsZXJwKHgsIHksIDEgLSBNYXRoLmV4cCgtbGFtYmRhICogZGVsdGFUaW1lKSk7XG59XG4vKipcbiogQ2FsY3VsYXRlIHRoZSBtb2R1bG8gb2YgdGhlIGRpdmlkZW5kIGFuZCBkaXZpc29yIHdoaWxlIGtlZXBpbmcgdGhlIHJlc3VsdCB3aXRoaW4gdGhlIHNhbWUgc2lnbiBhcyB0aGUgZGl2aXNvclxuKiB7QGxpbmsgaHR0cHM6Ly9hbmd1c2Nyb2xsLmNvbS9qdXN0L2p1c3QtbW9kdWxvfVxuKlxuKiBAcGFyYW0gbiBEaXZpZGVuZFxuKiBAcGFyYW0gZCBEaXZpc29yXG4qIEByZXR1cm5zIE1vZHVsb1xuKi9cbmZ1bmN0aW9uIG1vZHVsbyhuLCBkKSB7XG5cdHJldHVybiAobiAlIGQgKyBkKSAlIGQ7XG59XG4vLyNlbmRyZWdpb25cbi8vI3JlZ2lvbiBwYWNrYWdlcy9jb3JlL3NyYy9hbmltYXRlLnRzXG4vKipcbiogQW5pbWF0ZSBjbGFzcyB0byBoYW5kbGUgdmFsdWUgYW5pbWF0aW9ucyB3aXRoIGxlcnBpbmcgb3IgZWFzaW5nXG4qXG4qIEBleGFtcGxlXG4qIGNvbnN0IGFuaW1hdGUgPSBuZXcgQW5pbWF0ZSgpXG4qIGFuaW1hdGUuZnJvbVRvKDAsIDEwMCwgeyBkdXJhdGlvbjogMSwgZWFzaW5nOiAodCkgPT4gdCB9KVxuKiBhbmltYXRlLmFkdmFuY2UoMC41KSAvLyA1MFxuKi9cbnZhciBBbmltYXRlID0gY2xhc3Mge1xuXHRpc1J1bm5pbmcgPSBmYWxzZTtcblx0dmFsdWUgPSAwO1xuXHRmcm9tID0gMDtcblx0dG8gPSAwO1xuXHRjdXJyZW50VGltZSA9IDA7XG5cdGxlcnA7XG5cdGR1cmF0aW9uO1xuXHRlYXNpbmc7XG5cdG9uVXBkYXRlO1xuXHQvKipcblx0KiBBZHZhbmNlIHRoZSBhbmltYXRpb24gYnkgdGhlIGdpdmVuIGRlbHRhIHRpbWVcblx0KlxuXHQqIEBwYXJhbSBkZWx0YVRpbWUgLSBUaGUgdGltZSBpbiBzZWNvbmRzIHRvIGFkdmFuY2UgdGhlIGFuaW1hdGlvblxuXHQqL1xuXHRhZHZhbmNlKGRlbHRhVGltZSkge1xuXHRcdGlmICghdGhpcy5pc1J1bm5pbmcpIHJldHVybjtcblx0XHRsZXQgY29tcGxldGVkID0gZmFsc2U7XG5cdFx0aWYgKHRoaXMuZHVyYXRpb24gJiYgdGhpcy5lYXNpbmcpIHtcblx0XHRcdHRoaXMuY3VycmVudFRpbWUgKz0gZGVsdGFUaW1lO1xuXHRcdFx0Y29uc3QgbGluZWFyUHJvZ3Jlc3MgPSBjbGFtcCgwLCB0aGlzLmN1cnJlbnRUaW1lIC8gdGhpcy5kdXJhdGlvbiwgMSk7XG5cdFx0XHRjb21wbGV0ZWQgPSBsaW5lYXJQcm9ncmVzcyA+PSAxO1xuXHRcdFx0Y29uc3QgZWFzZWRQcm9ncmVzcyA9IGNvbXBsZXRlZCA/IDEgOiB0aGlzLmVhc2luZyhsaW5lYXJQcm9ncmVzcyk7XG5cdFx0XHR0aGlzLnZhbHVlID0gdGhpcy5mcm9tICsgKHRoaXMudG8gLSB0aGlzLmZyb20pICogZWFzZWRQcm9ncmVzcztcblx0XHR9IGVsc2UgaWYgKHRoaXMubGVycCkge1xuXHRcdFx0dGhpcy52YWx1ZSA9IGRhbXAodGhpcy52YWx1ZSwgdGhpcy50bywgdGhpcy5sZXJwICogNjAsIGRlbHRhVGltZSk7XG5cdFx0XHRpZiAoTWF0aC5yb3VuZCh0aGlzLnZhbHVlKSA9PT0gTWF0aC5yb3VuZCh0aGlzLnRvKSkge1xuXHRcdFx0XHR0aGlzLnZhbHVlID0gdGhpcy50bztcblx0XHRcdFx0Y29tcGxldGVkID0gdHJ1ZTtcblx0XHRcdH1cblx0XHR9IGVsc2Uge1xuXHRcdFx0dGhpcy52YWx1ZSA9IHRoaXMudG87XG5cdFx0XHRjb21wbGV0ZWQgPSB0cnVlO1xuXHRcdH1cblx0XHRpZiAoY29tcGxldGVkKSB0aGlzLnN0b3AoKTtcblx0XHR0aGlzLm9uVXBkYXRlPy4odGhpcy52YWx1ZSwgY29tcGxldGVkKTtcblx0fVxuXHQvKiogU3RvcCB0aGUgYW5pbWF0aW9uICovXG5cdHN0b3AoKSB7XG5cdFx0dGhpcy5pc1J1bm5pbmcgPSBmYWxzZTtcblx0fVxuXHQvKipcblx0KiBTZXQgdXAgdGhlIGFuaW1hdGlvbiBmcm9tIGEgc3RhcnRpbmcgdmFsdWUgdG8gYW4gZW5kaW5nIHZhbHVlXG5cdCogd2l0aCBvcHRpb25hbCBwYXJhbWV0ZXJzIGZvciBsZXJwaW5nLCBkdXJhdGlvbiwgZWFzaW5nLCBhbmQgb25VcGRhdGUgY2FsbGJhY2tcblx0KlxuXHQqIEBwYXJhbSBmcm9tIC0gVGhlIHN0YXJ0aW5nIHZhbHVlXG5cdCogQHBhcmFtIHRvIC0gVGhlIGVuZGluZyB2YWx1ZVxuXHQqIEBwYXJhbSBvcHRpb25zIC0gT3B0aW9ucyBmb3IgdGhlIGFuaW1hdGlvblxuXHQqL1xuXHRmcm9tVG8oZnJvbSwgdG8sIHsgbGVycCwgZHVyYXRpb24sIGVhc2luZywgb25TdGFydCwgb25VcGRhdGUgfSkge1xuXHRcdHRoaXMuZnJvbSA9IHRoaXMudmFsdWUgPSBmcm9tO1xuXHRcdHRoaXMudG8gPSB0bztcblx0XHR0aGlzLmxlcnAgPSBsZXJwO1xuXHRcdHRoaXMuZHVyYXRpb24gPSBkdXJhdGlvbjtcblx0XHR0aGlzLmVhc2luZyA9IGVhc2luZztcblx0XHR0aGlzLmN1cnJlbnRUaW1lID0gMDtcblx0XHR0aGlzLmlzUnVubmluZyA9IHRydWU7XG5cdFx0b25TdGFydD8uKCk7XG5cdFx0dGhpcy5vblVwZGF0ZSA9IG9uVXBkYXRlO1xuXHR9XG59O1xuLy8jZW5kcmVnaW9uXG4vLyNyZWdpb24gcGFja2FnZXMvY29yZS9zcmMvZGVib3VuY2UudHNcbmZ1bmN0aW9uIGRlYm91bmNlKGNhbGxiYWNrLCBkZWxheSkge1xuXHRsZXQgdGltZXI7XG5cdHJldHVybiBmdW5jdGlvbiguLi5hcmdzKSB7XG5cdFx0Y2xlYXJUaW1lb3V0KHRpbWVyKTtcblx0XHR0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuXHRcdFx0dGltZXIgPSB2b2lkIDA7XG5cdFx0XHRjYWxsYmFjay5hcHBseSh0aGlzLCBhcmdzKTtcblx0XHR9LCBkZWxheSk7XG5cdH07XG59XG4vLyNlbmRyZWdpb25cbi8vI3JlZ2lvbiBwYWNrYWdlcy9jb3JlL3NyYy9kaW1lbnNpb25zLnRzXG4vKipcbiogRGltZW5zaW9ucyBjbGFzcyB0byBoYW5kbGUgdGhlIHNpemUgb2YgdGhlIGNvbnRlbnQgYW5kIHdyYXBwZXJcbipcbiogQGV4YW1wbGVcbiogY29uc3QgZGltZW5zaW9ucyA9IG5ldyBEaW1lbnNpb25zKHdyYXBwZXIsIGNvbnRlbnQpXG4qIGRpbWVuc2lvbnMub24oJ3Jlc2l6ZScsIChlKSA9PiB7XG4qICAgY29uc29sZS5sb2coZS53aWR0aCwgZS5oZWlnaHQpXG4qIH0pXG4qL1xudmFyIERpbWVuc2lvbnMgPSBjbGFzcyB7XG5cdHdpZHRoID0gMDtcblx0aGVpZ2h0ID0gMDtcblx0c2Nyb2xsSGVpZ2h0ID0gMDtcblx0c2Nyb2xsV2lkdGggPSAwO1xuXHRkZWJvdW5jZWRSZXNpemU7XG5cdHdyYXBwZXJSZXNpemVPYnNlcnZlcjtcblx0Y29udGVudFJlc2l6ZU9ic2VydmVyO1xuXHRjb25zdHJ1Y3Rvcih3cmFwcGVyLCBjb250ZW50LCB7IGF1dG9SZXNpemUgPSB0cnVlLCBkZWJvdW5jZTogZGVib3VuY2VWYWx1ZSA9IDI1MCB9ID0ge30pIHtcblx0XHR0aGlzLndyYXBwZXIgPSB3cmFwcGVyO1xuXHRcdHRoaXMuY29udGVudCA9IGNvbnRlbnQ7XG5cdFx0aWYgKGF1dG9SZXNpemUpIHtcblx0XHRcdHRoaXMuZGVib3VuY2VkUmVzaXplID0gZGVib3VuY2UodGhpcy5yZXNpemUsIGRlYm91bmNlVmFsdWUpO1xuXHRcdFx0aWYgKHRoaXMud3JhcHBlciBpbnN0YW5jZW9mIFdpbmRvdykgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoXCJyZXNpemVcIiwgdGhpcy5kZWJvdW5jZWRSZXNpemUpO1xuXHRcdFx0ZWxzZSB7XG5cdFx0XHRcdHRoaXMud3JhcHBlclJlc2l6ZU9ic2VydmVyID0gbmV3IFJlc2l6ZU9ic2VydmVyKHRoaXMuZGVib3VuY2VkUmVzaXplKTtcblx0XHRcdFx0dGhpcy53cmFwcGVyUmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLndyYXBwZXIpO1xuXHRcdFx0fVxuXHRcdFx0dGhpcy5jb250ZW50UmVzaXplT2JzZXJ2ZXIgPSBuZXcgUmVzaXplT2JzZXJ2ZXIodGhpcy5kZWJvdW5jZWRSZXNpemUpO1xuXHRcdFx0dGhpcy5jb250ZW50UmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLmNvbnRlbnQpO1xuXHRcdH1cblx0XHR0aGlzLnJlc2l6ZSgpO1xuXHR9XG5cdGRlc3Ryb3koKSB7XG5cdFx0dGhpcy53cmFwcGVyUmVzaXplT2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcblx0XHR0aGlzLmNvbnRlbnRSZXNpemVPYnNlcnZlcj8uZGlzY29ubmVjdCgpO1xuXHRcdGlmICh0aGlzLndyYXBwZXIgPT09IHdpbmRvdyAmJiB0aGlzLmRlYm91bmNlZFJlc2l6ZSkgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJyZXNpemVcIiwgdGhpcy5kZWJvdW5jZWRSZXNpemUpO1xuXHR9XG5cdHJlc2l6ZSA9ICgpID0+IHtcblx0XHR0aGlzLm9uV3JhcHBlclJlc2l6ZSgpO1xuXHRcdHRoaXMub25Db250ZW50UmVzaXplKCk7XG5cdH07XG5cdG9uV3JhcHBlclJlc2l6ZSA9ICgpID0+IHtcblx0XHRpZiAodGhpcy53cmFwcGVyIGluc3RhbmNlb2YgV2luZG93KSB7XG5cdFx0XHR0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG5cdFx0XHR0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodDtcblx0XHR9IGVsc2Uge1xuXHRcdFx0dGhpcy53aWR0aCA9IHRoaXMud3JhcHBlci5jbGllbnRXaWR0aDtcblx0XHRcdHRoaXMuaGVpZ2h0ID0gdGhpcy53cmFwcGVyLmNsaWVudEhlaWdodDtcblx0XHR9XG5cdH07XG5cdG9uQ29udGVudFJlc2l6ZSA9ICgpID0+IHtcblx0XHRpZiAodGhpcy53cmFwcGVyIGluc3RhbmNlb2YgV2luZG93KSB7XG5cdFx0XHR0aGlzLnNjcm9sbEhlaWdodCA9IHRoaXMuY29udGVudC5zY3JvbGxIZWlnaHQ7XG5cdFx0XHR0aGlzLnNjcm9sbFdpZHRoID0gdGhpcy5jb250ZW50LnNjcm9sbFdpZHRoO1xuXHRcdH0gZWxzZSB7XG5cdFx0XHR0aGlzLnNjcm9sbEhlaWdodCA9IHRoaXMud3JhcHBlci5zY3JvbGxIZWlnaHQ7XG5cdFx0XHR0aGlzLnNjcm9sbFdpZHRoID0gdGhpcy53cmFwcGVyLnNjcm9sbFdpZHRoO1xuXHRcdH1cblx0fTtcblx0Z2V0IGxpbWl0KCkge1xuXHRcdHJldHVybiB7XG5cdFx0XHR4OiB0aGlzLnNjcm9sbFdpZHRoIC0gdGhpcy53aWR0aCxcblx0XHRcdHk6IHRoaXMuc2Nyb2xsSGVpZ2h0IC0gdGhpcy5oZWlnaHRcblx0XHR9O1xuXHR9XG59O1xuLy8jZW5kcmVnaW9uXG4vLyNyZWdpb24gcGFja2FnZXMvY29yZS9zcmMvZW1pdHRlci50c1xuLyoqXG4qIEVtaXR0ZXIgY2xhc3MgdG8gaGFuZGxlIGV2ZW50c1xuKiBAZXhhbXBsZVxuKiBjb25zdCBlbWl0dGVyID0gbmV3IEVtaXR0ZXIoKVxuKiBlbWl0dGVyLm9uKCdldmVudCcsIChkYXRhKSA9PiB7XG4qICAgY29uc29sZS5sb2coZGF0YSlcbiogfSlcbiogZW1pdHRlci5lbWl0KCdldmVudCcsICdkYXRhJylcbiovXG52YXIgRW1pdHRlciA9IGNsYXNzIHtcblx0ZXZlbnRzID0ge307XG5cdC8qKlxuXHQqIEVtaXQgYW4gZXZlbnQgd2l0aCB0aGUgZ2l2ZW4gZGF0YVxuXHQqIEBwYXJhbSBldmVudCBFdmVudCBuYW1lXG5cdCogQHBhcmFtIGFyZ3MgRGF0YSB0byBwYXNzIHRvIHRoZSBldmVudCBoYW5kbGVyc1xuXHQqL1xuXHRlbWl0KGV2ZW50LCAuLi5hcmdzKSB7XG5cdFx0Y29uc3QgY2FsbGJhY2tzID0gdGhpcy5ldmVudHNbZXZlbnRdIHx8IFtdO1xuXHRcdGZvciAobGV0IGkgPSAwLCBsZW5ndGggPSBjYWxsYmFja3MubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIGNhbGxiYWNrc1tpXT8uKC4uLmFyZ3MpO1xuXHR9XG5cdC8qKlxuXHQqIEFkZCBhIGNhbGxiYWNrIHRvIHRoZSBldmVudFxuXHQqIEBwYXJhbSBldmVudCBFdmVudCBuYW1lXG5cdCogQHBhcmFtIGNiIENhbGxiYWNrIGZ1bmN0aW9uXG5cdCogQHJldHVybnMgVW5zdWJzY3JpYmUgZnVuY3Rpb25cblx0Ki9cblx0b24oZXZlbnQsIGNiKSB7XG5cdFx0aWYgKHRoaXMuZXZlbnRzW2V2ZW50XSkgdGhpcy5ldmVudHNbZXZlbnRdLnB1c2goY2IpO1xuXHRcdGVsc2UgdGhpcy5ldmVudHNbZXZlbnRdID0gW2NiXTtcblx0XHRyZXR1cm4gKCkgPT4ge1xuXHRcdFx0dGhpcy5ldmVudHNbZXZlbnRdID0gdGhpcy5ldmVudHNbZXZlbnRdPy5maWx0ZXIoKGkpID0+IGNiICE9PSBpKTtcblx0XHR9O1xuXHR9XG5cdC8qKlxuXHQqIFJlbW92ZSBhIGNhbGxiYWNrIGZyb20gdGhlIGV2ZW50XG5cdCogQHBhcmFtIGV2ZW50IEV2ZW50IG5hbWVcblx0KiBAcGFyYW0gY2FsbGJhY2sgQ2FsbGJhY2sgZnVuY3Rpb25cblx0Ki9cblx0b2ZmKGV2ZW50LCBjYWxsYmFjaykge1xuXHRcdHRoaXMuZXZlbnRzW2V2ZW50XSA9IHRoaXMuZXZlbnRzW2V2ZW50XT8uZmlsdGVyKChpKSA9PiBjYWxsYmFjayAhPT0gaSk7XG5cdH1cblx0LyoqXG5cdCogUmVtb3ZlIGFsbCBldmVudCBsaXN0ZW5lcnMgYW5kIGNsZWFuIHVwXG5cdCovXG5cdGRlc3Ryb3koKSB7XG5cdFx0dGhpcy5ldmVudHMgPSB7fTtcblx0fVxufTtcbi8vI2VuZHJlZ2lvblxuLy8jcmVnaW9uIHBhY2thZ2VzL2NvcmUvc3JjL3ZpcnR1YWwtc2Nyb2xsLnRzXG5jb25zdCBMSU5FX0hFSUdIVCA9IDEwMCAvIDY7XG5jb25zdCBsaXN0ZW5lck9wdGlvbnMgPSB7IHBhc3NpdmU6IGZhbHNlIH07XG5mdW5jdGlvbiBnZXREZWx0YU11bHRpcGxpZXIoZGVsdGFNb2RlLCBzaXplKSB7XG5cdGlmIChkZWx0YU1vZGUgPT09IDEpIHJldHVybiBMSU5FX0hFSUdIVDtcblx0aWYgKGRlbHRhTW9kZSA9PT0gMikgcmV0dXJuIHNpemU7XG5cdHJldHVybiAxO1xufVxudmFyIFZpcnR1YWxTY3JvbGwgPSBjbGFzcyB7XG5cdHRvdWNoU3RhcnQgPSB7XG5cdFx0eDogMCxcblx0XHR5OiAwXG5cdH07XG5cdGxhc3REZWx0YSA9IHtcblx0XHR4OiAwLFxuXHRcdHk6IDBcblx0fTtcblx0d2luZG93ID0ge1xuXHRcdHdpZHRoOiAwLFxuXHRcdGhlaWdodDogMFxuXHR9O1xuXHRlbWl0dGVyID0gbmV3IEVtaXR0ZXIoKTtcblx0Y29uc3RydWN0b3IoZWxlbWVudCwgb3B0aW9ucyA9IHtcblx0XHR3aGVlbE11bHRpcGxpZXI6IDEsXG5cdFx0dG91Y2hNdWx0aXBsaWVyOiAxXG5cdH0pIHtcblx0XHR0aGlzLmVsZW1lbnQgPSBlbGVtZW50O1xuXHRcdHRoaXMub3B0aW9ucyA9IG9wdGlvbnM7XG5cdFx0d2luZG93LmFkZEV2ZW50TGlzdGVuZXIoXCJyZXNpemVcIiwgdGhpcy5vbldpbmRvd1Jlc2l6ZSk7XG5cdFx0dGhpcy5vbldpbmRvd1Jlc2l6ZSgpO1xuXHRcdHRoaXMuZWxlbWVudC5hZGRFdmVudExpc3RlbmVyKFwid2hlZWxcIiwgdGhpcy5vbldoZWVsLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHRcdHRoaXMuZWxlbWVudC5hZGRFdmVudExpc3RlbmVyKFwidG91Y2hzdGFydFwiLCB0aGlzLm9uVG91Y2hTdGFydCwgbGlzdGVuZXJPcHRpb25zKTtcblx0XHR0aGlzLmVsZW1lbnQuYWRkRXZlbnRMaXN0ZW5lcihcInRvdWNobW92ZVwiLCB0aGlzLm9uVG91Y2hNb3ZlLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHRcdHRoaXMuZWxlbWVudC5hZGRFdmVudExpc3RlbmVyKFwidG91Y2hlbmRcIiwgdGhpcy5vblRvdWNoRW5kLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHR9XG5cdC8qKlxuXHQqIEFkZCBhbiBldmVudCBsaXN0ZW5lciBmb3IgdGhlIGdpdmVuIGV2ZW50IGFuZCBjYWxsYmFja1xuXHQqXG5cdCogQHBhcmFtIGV2ZW50IEV2ZW50IG5hbWVcblx0KiBAcGFyYW0gY2FsbGJhY2sgQ2FsbGJhY2sgZnVuY3Rpb25cblx0Ki9cblx0b24oZXZlbnQsIGNhbGxiYWNrKSB7XG5cdFx0cmV0dXJuIHRoaXMuZW1pdHRlci5vbihldmVudCwgY2FsbGJhY2spO1xuXHR9XG5cdC8qKiBSZW1vdmUgYWxsIGV2ZW50IGxpc3RlbmVycyBhbmQgY2xlYW4gdXAgKi9cblx0ZGVzdHJveSgpIHtcblx0XHR0aGlzLmVtaXR0ZXIuZGVzdHJveSgpO1xuXHRcdHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKFwicmVzaXplXCIsIHRoaXMub25XaW5kb3dSZXNpemUpO1xuXHRcdHRoaXMuZWxlbWVudC5yZW1vdmVFdmVudExpc3RlbmVyKFwid2hlZWxcIiwgdGhpcy5vbldoZWVsLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHRcdHRoaXMuZWxlbWVudC5yZW1vdmVFdmVudExpc3RlbmVyKFwidG91Y2hzdGFydFwiLCB0aGlzLm9uVG91Y2hTdGFydCwgbGlzdGVuZXJPcHRpb25zKTtcblx0XHR0aGlzLmVsZW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInRvdWNobW92ZVwiLCB0aGlzLm9uVG91Y2hNb3ZlLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHRcdHRoaXMuZWxlbWVudC5yZW1vdmVFdmVudExpc3RlbmVyKFwidG91Y2hlbmRcIiwgdGhpcy5vblRvdWNoRW5kLCBsaXN0ZW5lck9wdGlvbnMpO1xuXHR9XG5cdC8qKlxuXHQqIEV2ZW50IGhhbmRsZXIgZm9yICd0b3VjaHN0YXJ0JyBldmVudFxuXHQqXG5cdCogQHBhcmFtIGV2ZW50IFRvdWNoIGV2ZW50XG5cdCovXG5cdG9uVG91Y2hTdGFydCA9IChldmVudCkgPT4ge1xuXHRcdGNvbnN0IHsgY2xpZW50WCwgY2xpZW50WSB9ID0gZXZlbnQudGFyZ2V0VG91Y2hlcyA/IGV2ZW50LnRhcmdldFRvdWNoZXNbMF0gOiBldmVudDtcblx0XHR0aGlzLnRvdWNoU3RhcnQueCA9IGNsaWVudFg7XG5cdFx0dGhpcy50b3VjaFN0YXJ0LnkgPSBjbGllbnRZO1xuXHRcdHRoaXMubGFzdERlbHRhID0ge1xuXHRcdFx0eDogMCxcblx0XHRcdHk6IDBcblx0XHR9O1xuXHRcdHRoaXMuZW1pdHRlci5lbWl0KFwic2Nyb2xsXCIsIHtcblx0XHRcdGRlbHRhWDogMCxcblx0XHRcdGRlbHRhWTogMCxcblx0XHRcdGV2ZW50XG5cdFx0fSk7XG5cdH07XG5cdC8qKiBFdmVudCBoYW5kbGVyIGZvciAndG91Y2htb3ZlJyBldmVudCAqL1xuXHRvblRvdWNoTW92ZSA9IChldmVudCkgPT4ge1xuXHRcdGNvbnN0IHsgY2xpZW50WCwgY2xpZW50WSB9ID0gZXZlbnQudGFyZ2V0VG91Y2hlcyA/IGV2ZW50LnRhcmdldFRvdWNoZXNbMF0gOiBldmVudDtcblx0XHRjb25zdCBkZWx0YVggPSAtKGNsaWVudFggLSB0aGlzLnRvdWNoU3RhcnQueCkgKiB0aGlzLm9wdGlvbnMudG91Y2hNdWx0aXBsaWVyO1xuXHRcdGNvbnN0IGRlbHRhWSA9IC0oY2xpZW50WSAtIHRoaXMudG91Y2hTdGFydC55KSAqIHRoaXMub3B0aW9ucy50b3VjaE11bHRpcGxpZXI7XG5cdFx0dGhpcy50b3VjaFN0YXJ0LnggPSBjbGllbnRYO1xuXHRcdHRoaXMudG91Y2hTdGFydC55ID0gY2xpZW50WTtcblx0XHR0aGlzLmxhc3REZWx0YSA9IHtcblx0XHRcdHg6IGRlbHRhWCxcblx0XHRcdHk6IGRlbHRhWVxuXHRcdH07XG5cdFx0dGhpcy5lbWl0dGVyLmVtaXQoXCJzY3JvbGxcIiwge1xuXHRcdFx0ZGVsdGFYLFxuXHRcdFx0ZGVsdGFZLFxuXHRcdFx0ZXZlbnRcblx0XHR9KTtcblx0fTtcblx0b25Ub3VjaEVuZCA9IChldmVudCkgPT4ge1xuXHRcdHRoaXMuZW1pdHRlci5lbWl0KFwic2Nyb2xsXCIsIHtcblx0XHRcdGRlbHRhWDogdGhpcy5sYXN0RGVsdGEueCxcblx0XHRcdGRlbHRhWTogdGhpcy5sYXN0RGVsdGEueSxcblx0XHRcdGV2ZW50XG5cdFx0fSk7XG5cdH07XG5cdC8qKiBFdmVudCBoYW5kbGVyIGZvciAnd2hlZWwnIGV2ZW50ICovXG5cdG9uV2hlZWwgPSAoZXZlbnQpID0+IHtcblx0XHRsZXQgeyBkZWx0YVgsIGRlbHRhWSwgZGVsdGFNb2RlIH0gPSBldmVudDtcblx0XHRjb25zdCBtdWx0aXBsaWVyWCA9IGdldERlbHRhTXVsdGlwbGllcihkZWx0YU1vZGUsIHRoaXMud2luZG93LndpZHRoKTtcblx0XHRjb25zdCBtdWx0aXBsaWVyWSA9IGdldERlbHRhTXVsdGlwbGllcihkZWx0YU1vZGUsIHRoaXMud2luZG93LmhlaWdodCk7XG5cdFx0ZGVsdGFYICo9IG11bHRpcGxpZXJYO1xuXHRcdGRlbHRhWSAqPSBtdWx0aXBsaWVyWTtcblx0XHRkZWx0YVggKj0gdGhpcy5vcHRpb25zLndoZWVsTXVsdGlwbGllcjtcblx0XHRkZWx0YVkgKj0gdGhpcy5vcHRpb25zLndoZWVsTXVsdGlwbGllcjtcblx0XHR0aGlzLmVtaXR0ZXIuZW1pdChcInNjcm9sbFwiLCB7XG5cdFx0XHRkZWx0YVgsXG5cdFx0XHRkZWx0YVksXG5cdFx0XHRldmVudFxuXHRcdH0pO1xuXHR9O1xuXHRvbldpbmRvd1Jlc2l6ZSA9ICgpID0+IHtcblx0XHR0aGlzLndpbmRvdyA9IHtcblx0XHRcdHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcblx0XHRcdGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0XG5cdFx0fTtcblx0fTtcbn07XG4vLyNlbmRyZWdpb25cbi8vI3JlZ2lvbiBwYWNrYWdlcy9jb3JlL3NyYy9sZW5pcy50c1xuY29uc3QgZGVmYXVsdEVhc2luZyA9ICh0KSA9PiBNYXRoLm1pbigxLCAxLjAwMSAtIDIgKiogKC0xMCAqIHQpKTtcbnZhciBMZW5pcyA9IGNsYXNzIHtcblx0X2lzU2Nyb2xsaW5nID0gZmFsc2U7XG5cdF9pc1N0b3BwZWQgPSBmYWxzZTtcblx0X2lzTG9ja2VkID0gZmFsc2U7XG5cdF9wcmV2ZW50TmV4dE5hdGl2ZVNjcm9sbEV2ZW50ID0gZmFsc2U7XG5cdF9yZXNldFZlbG9jaXR5VGltZW91dCA9IG51bGw7XG5cdF9yYWZJZCA9IG51bGw7XG5cdF9pc0RyYWdnaW5nU2VsZWN0aW9uID0gZmFsc2U7XG5cdHJlZHVjZWRNb3Rpb25NZWRpYVF1ZXJ5ID0gd2luZG93Lm1hdGNoTWVkaWEoXCIocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKVwiKTtcblx0LyoqXG5cdCogV2hldGhlciBvciBub3QgdGhlIHVzZXIgaXMgdG91Y2hpbmcgdGhlIHNjcmVlblxuXHQqL1xuXHRpc1RvdWNoaW5nO1xuXHQvKipcblx0KiBXaGV0aGVyIG9yIG5vdCB0aGUgZGV2aWNlIGlzIHJ1bm5pbmcgaU9TXG5cdCovXG5cdGlzSW9zO1xuXHQvKipcblx0KiBUaGUgdGltZSBpbiBtcyBzaW5jZSB0aGUgbGVuaXMgaW5zdGFuY2Ugd2FzIGNyZWF0ZWRcblx0Ki9cblx0dGltZSA9IDA7XG5cdC8qKlxuXHQqIFVzZXIgZGF0YSB0aGF0IHdpbGwgYmUgZm9yd2FyZGVkIHRocm91Z2ggdGhlIHNjcm9sbCBldmVudFxuXHQqXG5cdCogQGV4YW1wbGVcblx0KiBsZW5pcy5zY3JvbGxUbygxMDAsIHtcblx0KiAgIHVzZXJEYXRhOiB7XG5cdCogICAgIGZvbzogJ2Jhcidcblx0KiAgIH1cblx0KiB9KVxuXHQqL1xuXHR1c2VyRGF0YSA9IHt9O1xuXHQvKipcblx0KiBUaGUgbGFzdCB2ZWxvY2l0eSBvZiB0aGUgc2Nyb2xsXG5cdCovXG5cdGxhc3RWZWxvY2l0eSA9IDA7XG5cdC8qKlxuXHQqIFRoZSBjdXJyZW50IHZlbG9jaXR5IG9mIHRoZSBzY3JvbGxcblx0Ki9cblx0dmVsb2NpdHkgPSAwO1xuXHQvKipcblx0KiBUaGUgZGlyZWN0aW9uIG9mIHRoZSBzY3JvbGxcblx0Ki9cblx0ZGlyZWN0aW9uID0gMDtcblx0LyoqXG5cdCogVGhlIG9wdGlvbnMgcGFzc2VkIHRvIHRoZSBsZW5pcyBpbnN0YW5jZVxuXHQqL1xuXHRvcHRpb25zO1xuXHQvKipcblx0KiBUaGUgdGFyZ2V0IHNjcm9sbCB2YWx1ZVxuXHQqL1xuXHR0YXJnZXRTY3JvbGw7XG5cdC8qKlxuXHQqIFRoZSBhbmltYXRlZCBzY3JvbGwgdmFsdWVcblx0Ki9cblx0YW5pbWF0ZWRTY3JvbGw7XG5cdGFuaW1hdGUgPSBuZXcgQW5pbWF0ZSgpO1xuXHRlbWl0dGVyID0gbmV3IEVtaXR0ZXIoKTtcblx0ZGltZW5zaW9ucztcblx0dmlydHVhbFNjcm9sbDtcblx0Y29uc3RydWN0b3IoeyB3cmFwcGVyID0gd2luZG93LCBjb250ZW50ID0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LCBldmVudHNUYXJnZXQgPSB3cmFwcGVyLCBzbW9vdGhXaGVlbCA9IHRydWUsIHN5bmNUb3VjaCA9IGZhbHNlLCBzeW5jVG91Y2hMZXJwID0gLjA3NSwgdG91Y2hJbmVydGlhRXhwb25lbnQgPSAxLjcsIGR1cmF0aW9uLCBlYXNpbmcsIGxlcnAgPSAuMSwgaW5maW5pdGUgPSBmYWxzZSwgb3JpZW50YXRpb24gPSBcInZlcnRpY2FsXCIsIGdlc3R1cmVPcmllbnRhdGlvbiA9IG9yaWVudGF0aW9uID09PSBcImhvcml6b250YWxcIiA/IFwiYm90aFwiIDogXCJ2ZXJ0aWNhbFwiLCB0b3VjaE11bHRpcGxpZXIgPSAxLCB3aGVlbE11bHRpcGxpZXIgPSAxLCBhdXRvUmVzaXplID0gdHJ1ZSwgcHJldmVudCwgdmlydHVhbFNjcm9sbCwgb3ZlcnNjcm9sbCA9IHRydWUsIGF1dG9SYWYgPSBmYWxzZSwgYW5jaG9ycyA9IGZhbHNlLCBhdXRvVG9nZ2xlID0gZmFsc2UsIGFsbG93TmVzdGVkU2Nyb2xsID0gZmFsc2UsIF9fZXhwZXJpbWVudGFsX19uYWl2ZURpbWVuc2lvbnMgPSBmYWxzZSwgbmFpdmVEaW1lbnNpb25zID0gX19leHBlcmltZW50YWxfX25haXZlRGltZW5zaW9ucywgc3RvcEluZXJ0aWFPbk5hdmlnYXRlID0gZmFsc2UsIHJlc3BlY3RSZWR1Y2VkTW90aW9uID0gdHJ1ZSB9ID0ge30pIHtcblx0XHR3aW5kb3cubGVuaXNWZXJzaW9uID0gdmVyc2lvbjtcblx0XHRpZiAoIXdpbmRvdy5sZW5pcykgd2luZG93LmxlbmlzID0ge307XG5cdFx0d2luZG93LmxlbmlzLnZlcnNpb24gPSB2ZXJzaW9uO1xuXHRcdGlmIChvcmllbnRhdGlvbiA9PT0gXCJob3Jpem9udGFsXCIpIHdpbmRvdy5sZW5pcy5ob3Jpem9udGFsID0gdHJ1ZTtcblx0XHRpZiAoc3luY1RvdWNoID09PSB0cnVlKSB3aW5kb3cubGVuaXMudG91Y2ggPSB0cnVlO1xuXHRcdHRoaXMuaXNJb3MgPSAvKGlQYWR8aVBob25lfGlQb2QpL2cudGVzdChuYXZpZ2F0b3IudXNlckFnZW50KTtcblx0XHRpZiAoIXdyYXBwZXIgfHwgd3JhcHBlciA9PT0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50KSB3cmFwcGVyID0gd2luZG93O1xuXHRcdGlmICh0eXBlb2YgZHVyYXRpb24gPT09IFwibnVtYmVyXCIgJiYgdHlwZW9mIGVhc2luZyAhPT0gXCJmdW5jdGlvblwiKSBlYXNpbmcgPSBkZWZhdWx0RWFzaW5nO1xuXHRcdGVsc2UgaWYgKHR5cGVvZiBlYXNpbmcgPT09IFwiZnVuY3Rpb25cIiAmJiB0eXBlb2YgZHVyYXRpb24gIT09IFwibnVtYmVyXCIpIGR1cmF0aW9uID0gMTtcblx0XHR0aGlzLm9wdGlvbnMgPSB7XG5cdFx0XHR3cmFwcGVyLFxuXHRcdFx0Y29udGVudCxcblx0XHRcdGV2ZW50c1RhcmdldCxcblx0XHRcdHNtb290aFdoZWVsLFxuXHRcdFx0c3luY1RvdWNoLFxuXHRcdFx0c3luY1RvdWNoTGVycCxcblx0XHRcdHRvdWNoSW5lcnRpYUV4cG9uZW50LFxuXHRcdFx0ZHVyYXRpb24sXG5cdFx0XHRlYXNpbmcsXG5cdFx0XHRsZXJwLFxuXHRcdFx0aW5maW5pdGUsXG5cdFx0XHRnZXN0dXJlT3JpZW50YXRpb24sXG5cdFx0XHRvcmllbnRhdGlvbixcblx0XHRcdHRvdWNoTXVsdGlwbGllcixcblx0XHRcdHdoZWVsTXVsdGlwbGllcixcblx0XHRcdGF1dG9SZXNpemUsXG5cdFx0XHRwcmV2ZW50LFxuXHRcdFx0dmlydHVhbFNjcm9sbCxcblx0XHRcdG92ZXJzY3JvbGwsXG5cdFx0XHRhdXRvUmFmLFxuXHRcdFx0YW5jaG9ycyxcblx0XHRcdGF1dG9Ub2dnbGUsXG5cdFx0XHRhbGxvd05lc3RlZFNjcm9sbCxcblx0XHRcdG5haXZlRGltZW5zaW9ucyxcblx0XHRcdHN0b3BJbmVydGlhT25OYXZpZ2F0ZSxcblx0XHRcdHJlc3BlY3RSZWR1Y2VkTW90aW9uXG5cdFx0fTtcblx0XHR0aGlzLmRpbWVuc2lvbnMgPSBuZXcgRGltZW5zaW9ucyh3cmFwcGVyLCBjb250ZW50LCB7IGF1dG9SZXNpemUgfSk7XG5cdFx0dGhpcy51cGRhdGVDbGFzc05hbWUoKTtcblx0XHR0aGlzLnRhcmdldFNjcm9sbCA9IHRoaXMuYW5pbWF0ZWRTY3JvbGwgPSB0aGlzLmFjdHVhbFNjcm9sbDtcblx0XHR0aGlzLm9wdGlvbnMud3JhcHBlci5hZGRFdmVudExpc3RlbmVyKFwic2Nyb2xsXCIsIHRoaXMub25OYXRpdmVTY3JvbGwpO1xuXHRcdHRoaXMub3B0aW9ucy53cmFwcGVyLmFkZEV2ZW50TGlzdGVuZXIoXCJzY3JvbGxlbmRcIiwgdGhpcy5vblNjcm9sbEVuZCwgeyBjYXB0dXJlOiB0cnVlIH0pO1xuXHRcdGlmICh0aGlzLm9wdGlvbnMuYW5jaG9ycyB8fCB0aGlzLm9wdGlvbnMuc3RvcEluZXJ0aWFPbk5hdmlnYXRlKSB0aGlzLm9wdGlvbnMud3JhcHBlci5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgdGhpcy5vbkNsaWNrKTtcblx0XHR0aGlzLm9wdGlvbnMud3JhcHBlci5hZGRFdmVudExpc3RlbmVyKFwicG9pbnRlcmRvd25cIiwgdGhpcy5vblBvaW50ZXJEb3duKTtcblx0XHR0aGlzLnZpcnR1YWxTY3JvbGwgPSBuZXcgVmlydHVhbFNjcm9sbChldmVudHNUYXJnZXQsIHtcblx0XHRcdHRvdWNoTXVsdGlwbGllcixcblx0XHRcdHdoZWVsTXVsdGlwbGllclxuXHRcdH0pO1xuXHRcdHRoaXMudmlydHVhbFNjcm9sbC5vbihcInNjcm9sbFwiLCB0aGlzLm9uVmlydHVhbFNjcm9sbCk7XG5cdFx0aWYgKHRoaXMub3B0aW9ucy5hdXRvVG9nZ2xlKSB7XG5cdFx0XHR0aGlzLmNoZWNrT3ZlcmZsb3coKTtcblx0XHRcdHRoaXMucm9vdEVsZW1lbnQuYWRkRXZlbnRMaXN0ZW5lcihcInRyYW5zaXRpb25lbmRcIiwgdGhpcy5vblRyYW5zaXRpb25FbmQpO1xuXHRcdH1cblx0XHRpZiAodGhpcy5vcHRpb25zLmF1dG9SYWYpIHRoaXMuX3JhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmKTtcblx0fVxuXHQvKipcblx0KiBEZXN0cm95IHRoZSBsZW5pcyBpbnN0YW5jZSwgcmVtb3ZlIGFsbCBldmVudCBsaXN0ZW5lcnMgYW5kIGNsZWFuIHVwIHRoZSBjbGFzcyBuYW1lXG5cdCovXG5cdGRlc3Ryb3koKSB7XG5cdFx0dGhpcy5lbWl0dGVyLmRlc3Ryb3koKTtcblx0XHRpZiAodGhpcy5fcmVzZXRWZWxvY2l0eVRpbWVvdXQgIT09IG51bGwpIHtcblx0XHRcdGNsZWFyVGltZW91dCh0aGlzLl9yZXNldFZlbG9jaXR5VGltZW91dCk7XG5cdFx0XHR0aGlzLl9yZXNldFZlbG9jaXR5VGltZW91dCA9IG51bGw7XG5cdFx0fVxuXHRcdHRoaXMub3B0aW9ucy53cmFwcGVyLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJzY3JvbGxcIiwgdGhpcy5vbk5hdGl2ZVNjcm9sbCk7XG5cdFx0dGhpcy5vcHRpb25zLndyYXBwZXIucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInNjcm9sbGVuZFwiLCB0aGlzLm9uU2Nyb2xsRW5kLCB7IGNhcHR1cmU6IHRydWUgfSk7XG5cdFx0dGhpcy5vcHRpb25zLndyYXBwZXIucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInBvaW50ZXJkb3duXCIsIHRoaXMub25Qb2ludGVyRG93bik7XG5cdFx0aWYgKHRoaXMub3B0aW9ucy5hbmNob3JzIHx8IHRoaXMub3B0aW9ucy5zdG9wSW5lcnRpYU9uTmF2aWdhdGUpIHRoaXMub3B0aW9ucy53cmFwcGVyLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCB0aGlzLm9uQ2xpY2spO1xuXHRcdHRoaXMudmlydHVhbFNjcm9sbC5kZXN0cm95KCk7XG5cdFx0dGhpcy5kaW1lbnNpb25zLmRlc3Ryb3koKTtcblx0XHR0aGlzLmNsZWFuVXBDbGFzc05hbWUoKTtcblx0XHRpZiAodGhpcy5fcmFmSWQpIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMuX3JhZklkKTtcblx0fVxuXHRvbihldmVudCwgY2FsbGJhY2spIHtcblx0XHRyZXR1cm4gdGhpcy5lbWl0dGVyLm9uKGV2ZW50LCBjYWxsYmFjayk7XG5cdH1cblx0b2ZmKGV2ZW50LCBjYWxsYmFjaykge1xuXHRcdHJldHVybiB0aGlzLmVtaXR0ZXIub2ZmKGV2ZW50LCBjYWxsYmFjayk7XG5cdH1cblx0b25TY3JvbGxFbmQgPSAoZSkgPT4ge1xuXHRcdGlmICghKGUgaW5zdGFuY2VvZiBDdXN0b21FdmVudCkpIHtcblx0XHRcdGlmICh0aGlzLmlzU2Nyb2xsaW5nID09PSBcInNtb290aFwiIHx8IHRoaXMuaXNTY3JvbGxpbmcgPT09IGZhbHNlKSBlLnN0b3BQcm9wYWdhdGlvbigpO1xuXHRcdH1cblx0fTtcblx0ZGlzcGF0Y2hTY3JvbGxlbmRFdmVudCA9ICgpID0+IHtcblx0XHR0aGlzLm9wdGlvbnMud3JhcHBlci5kaXNwYXRjaEV2ZW50KG5ldyBDdXN0b21FdmVudChcInNjcm9sbGVuZFwiLCB7XG5cdFx0XHRidWJibGVzOiB0aGlzLm9wdGlvbnMud3JhcHBlciA9PT0gd2luZG93LFxuXHRcdFx0ZGV0YWlsOiB7IGxlbmlzU2Nyb2xsRW5kOiB0cnVlIH1cblx0XHR9KSk7XG5cdH07XG5cdGdldCBvdmVyZmxvdygpIHtcblx0XHRjb25zdCBwcm9wZXJ0eSA9IHRoaXMuaXNIb3Jpem9udGFsID8gXCJvdmVyZmxvdy14XCIgOiBcIm92ZXJmbG93LXlcIjtcblx0XHRyZXR1cm4gZ2V0Q29tcHV0ZWRTdHlsZSh0aGlzLnJvb3RFbGVtZW50KVtwcm9wZXJ0eV07XG5cdH1cblx0Y2hlY2tPdmVyZmxvdygpIHtcblx0XHRpZiAoW1wiaGlkZGVuXCIsIFwiY2xpcFwiXS5pbmNsdWRlcyh0aGlzLm92ZXJmbG93KSkgdGhpcy5pbnRlcm5hbFN0b3AoKTtcblx0XHRlbHNlIHRoaXMuaW50ZXJuYWxTdGFydCgpO1xuXHR9XG5cdG9uVHJhbnNpdGlvbkVuZCA9IChldmVudCkgPT4ge1xuXHRcdGlmIChldmVudC5wcm9wZXJ0eU5hbWU/LmluY2x1ZGVzKFwib3ZlcmZsb3dcIikgJiYgZXZlbnQudGFyZ2V0ID09PSB0aGlzLnJvb3RFbGVtZW50KSB0aGlzLmNoZWNrT3ZlcmZsb3coKTtcblx0fTtcblx0c2V0U2Nyb2xsKHNjcm9sbCkge1xuXHRcdGlmICh0aGlzLmlzSG9yaXpvbnRhbCkgdGhpcy5vcHRpb25zLndyYXBwZXIuc2Nyb2xsVG8oe1xuXHRcdFx0bGVmdDogc2Nyb2xsLFxuXHRcdFx0YmVoYXZpb3I6IFwiaW5zdGFudFwiXG5cdFx0fSk7XG5cdFx0ZWxzZSB0aGlzLm9wdGlvbnMud3JhcHBlci5zY3JvbGxUbyh7XG5cdFx0XHR0b3A6IHNjcm9sbCxcblx0XHRcdGJlaGF2aW9yOiBcImluc3RhbnRcIlxuXHRcdH0pO1xuXHR9XG5cdG9uQ2xpY2sgPSAoZXZlbnQpID0+IHtcblx0XHRjb25zdCBsaW5rRWxlbWVudHNVcmxzID0gZXZlbnQuY29tcG9zZWRQYXRoKCkuZmlsdGVyKChub2RlKSA9PiBub2RlIGluc3RhbmNlb2YgSFRNTEFuY2hvckVsZW1lbnQgJiYgbm9kZS5ocmVmKS5tYXAoKGVsZW1lbnQpID0+IG5ldyBVUkwoZWxlbWVudC5ocmVmKSk7XG5cdFx0Y29uc3QgY3VycmVudFVybCA9IG5ldyBVUkwod2luZG93LmxvY2F0aW9uLmhyZWYpO1xuXHRcdGlmICh0aGlzLm9wdGlvbnMuYW5jaG9ycykge1xuXHRcdFx0Y29uc3QgYW5jaG9yRWxlbWVudFVybCA9IGxpbmtFbGVtZW50c1VybHMuZmluZCgodGFyZ2V0VXJsKSA9PiBjdXJyZW50VXJsLmhvc3QgPT09IHRhcmdldFVybC5ob3N0ICYmIGN1cnJlbnRVcmwucGF0aG5hbWUgPT09IHRhcmdldFVybC5wYXRobmFtZSAmJiB0YXJnZXRVcmwuaGFzaCk7XG5cdFx0XHRpZiAoYW5jaG9yRWxlbWVudFVybCkge1xuXHRcdFx0XHRjb25zdCBvcHRpb25zID0gdHlwZW9mIHRoaXMub3B0aW9ucy5hbmNob3JzID09PSBcIm9iamVjdFwiICYmIHRoaXMub3B0aW9ucy5hbmNob3JzID8gdGhpcy5vcHRpb25zLmFuY2hvcnMgOiB2b2lkIDA7XG5cdFx0XHRcdGNvbnN0IHRhcmdldCA9IGRlY29kZVVSSUNvbXBvbmVudChhbmNob3JFbGVtZW50VXJsLmhhc2gpO1xuXHRcdFx0XHR0aGlzLnNjcm9sbFRvKHRhcmdldCwgb3B0aW9ucyk7XG5cdFx0XHRcdHJldHVybjtcblx0XHRcdH1cblx0XHR9XG5cdFx0aWYgKHRoaXMub3B0aW9ucy5zdG9wSW5lcnRpYU9uTmF2aWdhdGUpIHtcblx0XHRcdGlmIChsaW5rRWxlbWVudHNVcmxzLnNvbWUoKHRhcmdldFVybCkgPT4gY3VycmVudFVybC5ob3N0ID09PSB0YXJnZXRVcmwuaG9zdCAmJiBjdXJyZW50VXJsLnBhdGhuYW1lICE9PSB0YXJnZXRVcmwucGF0aG5hbWUpKSB7XG5cdFx0XHRcdHRoaXMucmVzZXQoKTtcblx0XHRcdFx0cmV0dXJuO1xuXHRcdFx0fVxuXHRcdH1cblx0fTtcblx0b25Qb2ludGVyRG93biA9IChldmVudCkgPT4ge1xuXHRcdGlmIChldmVudC5idXR0b24gPT09IDEpIHRoaXMucmVzZXQoKTtcblx0fTtcblx0aXNUb3VjaE9uU2VsZWN0aW9uSGFuZGxlKGV2ZW50KSB7XG5cdFx0Y29uc3Qgc2VsZWN0aW9uID0gd2luZG93LmdldFNlbGVjdGlvbigpO1xuXHRcdGlmICghc2VsZWN0aW9uIHx8IHNlbGVjdGlvbi5pc0NvbGxhcHNlZCB8fCBzZWxlY3Rpb24ucmFuZ2VDb3VudCA9PT0gMCkgcmV0dXJuIGZhbHNlO1xuXHRcdGNvbnN0IHRvdWNoID0gZXZlbnQudGFyZ2V0VG91Y2hlc1swXSA/PyBldmVudC5jaGFuZ2VkVG91Y2hlc1swXTtcblx0XHRpZiAoIXRvdWNoKSByZXR1cm4gZmFsc2U7XG5cdFx0Y29uc3QgcmVjdHMgPSBzZWxlY3Rpb24uZ2V0UmFuZ2VBdCgwKS5nZXRDbGllbnRSZWN0cygpO1xuXHRcdGlmIChyZWN0cy5sZW5ndGggPT09IDApIHJldHVybiBmYWxzZTtcblx0XHRjb25zdCBmaXJzdCA9IHJlY3RzWzBdO1xuXHRcdGNvbnN0IGxhc3QgPSByZWN0c1tyZWN0cy5sZW5ndGggLSAxXTtcblx0XHRjb25zdCBIQU5ETEVfUkFESVVTID0gNDA7XG5cdFx0Y29uc3QgbmVhclN0YXJ0ID0gTWF0aC5oeXBvdCh0b3VjaC5jbGllbnRYIC0gZmlyc3QubGVmdCwgdG91Y2guY2xpZW50WSAtIGZpcnN0LnRvcCkgPD0gSEFORExFX1JBRElVUztcblx0XHRjb25zdCBuZWFyRW5kID0gTWF0aC5oeXBvdCh0b3VjaC5jbGllbnRYIC0gbGFzdC5yaWdodCwgdG91Y2guY2xpZW50WSAtIGxhc3QuYm90dG9tKSA8PSBIQU5ETEVfUkFESVVTO1xuXHRcdHJldHVybiBuZWFyU3RhcnQgfHwgbmVhckVuZDtcblx0fVxuXHRvblZpcnR1YWxTY3JvbGwgPSAoZGF0YSkgPT4ge1xuXHRcdGlmICh0eXBlb2YgdGhpcy5vcHRpb25zLnZpcnR1YWxTY3JvbGwgPT09IFwiZnVuY3Rpb25cIiAmJiB0aGlzLm9wdGlvbnMudmlydHVhbFNjcm9sbChkYXRhKSA9PT0gZmFsc2UpIHJldHVybjtcblx0XHRjb25zdCB7IGRlbHRhWCwgZGVsdGFZLCBldmVudCB9ID0gZGF0YTtcblx0XHR0aGlzLmVtaXR0ZXIuZW1pdChcInZpcnR1YWwtc2Nyb2xsXCIsIHtcblx0XHRcdGRlbHRhWCxcblx0XHRcdGRlbHRhWSxcblx0XHRcdGV2ZW50XG5cdFx0fSk7XG5cdFx0aWYgKGV2ZW50LmN0cmxLZXkpIHJldHVybjtcblx0XHRpZiAoZXZlbnQubGVuaXNTdG9wUHJvcGFnYXRpb24pIHJldHVybjtcblx0XHRjb25zdCBpc1RvdWNoID0gZXZlbnQudHlwZS5pbmNsdWRlcyhcInRvdWNoXCIpO1xuXHRcdGNvbnN0IGlzV2hlZWwgPSBldmVudC50eXBlLmluY2x1ZGVzKFwid2hlZWxcIik7XG5cdFx0aWYgKGlzVG91Y2ggJiYgdGhpcy5pc0lvcykge1xuXHRcdFx0aWYgKGV2ZW50LnR5cGUgPT09IFwidG91Y2hzdGFydFwiKSB0aGlzLl9pc0RyYWdnaW5nU2VsZWN0aW9uID0gdGhpcy5pc1RvdWNoT25TZWxlY3Rpb25IYW5kbGUoZXZlbnQpO1xuXHRcdFx0aWYgKHRoaXMuX2lzRHJhZ2dpbmdTZWxlY3Rpb24pIHtcblx0XHRcdFx0aWYgKGV2ZW50LnR5cGUgPT09IFwidG91Y2hlbmRcIikgdGhpcy5faXNEcmFnZ2luZ1NlbGVjdGlvbiA9IGZhbHNlO1xuXHRcdFx0XHRyZXR1cm47XG5cdFx0XHR9XG5cdFx0fVxuXHRcdHRoaXMuaXNUb3VjaGluZyA9IGV2ZW50LnR5cGUgPT09IFwidG91Y2hzdGFydFwiIHx8IGV2ZW50LnR5cGUgPT09IFwidG91Y2htb3ZlXCI7XG5cdFx0Y29uc3QgaXNDbGlja09yVGFwID0gZGVsdGFYID09PSAwICYmIGRlbHRhWSA9PT0gMDtcblx0XHRpZiAodGhpcy5vcHRpb25zLnN5bmNUb3VjaCAmJiBpc1RvdWNoICYmIGV2ZW50LnR5cGUgPT09IFwidG91Y2hzdGFydFwiICYmIGlzQ2xpY2tPclRhcCAmJiAhdGhpcy5pc1N0b3BwZWQgJiYgIXRoaXMuaXNMb2NrZWQpIHtcblx0XHRcdHRoaXMucmVzZXQoKTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cdFx0Y29uc3QgaXNVbmtub3duR2VzdHVyZSA9IHRoaXMub3B0aW9ucy5nZXN0dXJlT3JpZW50YXRpb24gPT09IFwidmVydGljYWxcIiAmJiBkZWx0YVkgPT09IDAgfHwgdGhpcy5vcHRpb25zLmdlc3R1cmVPcmllbnRhdGlvbiA9PT0gXCJob3Jpem9udGFsXCIgJiYgZGVsdGFYID09PSAwO1xuXHRcdGlmIChpc0NsaWNrT3JUYXAgfHwgaXNVbmtub3duR2VzdHVyZSkgcmV0dXJuO1xuXHRcdGxldCBjb21wb3NlZFBhdGggPSBldmVudC5jb21wb3NlZFBhdGgoKTtcblx0XHRjb21wb3NlZFBhdGggPSBjb21wb3NlZFBhdGguc2xpY2UoMCwgY29tcG9zZWRQYXRoLmluZGV4T2YodGhpcy5yb290RWxlbWVudCkpO1xuXHRcdGNvbnN0IHByZXZlbnQgPSB0aGlzLm9wdGlvbnMucHJldmVudDtcblx0XHRjb25zdCBnZXN0dXJlT3JpZW50YXRpb24gPSBNYXRoLmFicyhkZWx0YVgpID49IE1hdGguYWJzKGRlbHRhWSkgPyBcImhvcml6b250YWxcIiA6IFwidmVydGljYWxcIjtcblx0XHRpZiAoY29tcG9zZWRQYXRoLmZpbmQoKG5vZGUpID0+IG5vZGUgaW5zdGFuY2VvZiBIVE1MRWxlbWVudCAmJiAodHlwZW9mIHByZXZlbnQgPT09IFwiZnVuY3Rpb25cIiAmJiBwcmV2ZW50Py4obm9kZSkgfHwgbm9kZS5oYXNBdHRyaWJ1dGU/LihcImRhdGEtbGVuaXMtcHJldmVudFwiKSB8fCBnZXN0dXJlT3JpZW50YXRpb24gPT09IFwidmVydGljYWxcIiAmJiBub2RlLmhhc0F0dHJpYnV0ZT8uKFwiZGF0YS1sZW5pcy1wcmV2ZW50LXZlcnRpY2FsXCIpIHx8IGdlc3R1cmVPcmllbnRhdGlvbiA9PT0gXCJob3Jpem9udGFsXCIgJiYgbm9kZS5oYXNBdHRyaWJ1dGU/LihcImRhdGEtbGVuaXMtcHJldmVudC1ob3Jpem9udGFsXCIpIHx8IGlzVG91Y2ggJiYgbm9kZS5oYXNBdHRyaWJ1dGU/LihcImRhdGEtbGVuaXMtcHJldmVudC10b3VjaFwiKSB8fCBpc1doZWVsICYmIG5vZGUuaGFzQXR0cmlidXRlPy4oXCJkYXRhLWxlbmlzLXByZXZlbnQtd2hlZWxcIikgfHwgdGhpcy5vcHRpb25zLmFsbG93TmVzdGVkU2Nyb2xsICYmIHRoaXMuaGFzTmVzdGVkU2Nyb2xsKG5vZGUsIHtcblx0XHRcdGRlbHRhWCxcblx0XHRcdGRlbHRhWVxuXHRcdH0pKSkpIHJldHVybjtcblx0XHRpZiAodGhpcy5pc1N0b3BwZWQgfHwgdGhpcy5pc0xvY2tlZCkge1xuXHRcdFx0aWYgKGV2ZW50LmNhbmNlbGFibGUpIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXHRcdGlmICghKHRoaXMub3B0aW9ucy5zeW5jVG91Y2ggJiYgaXNUb3VjaCB8fCB0aGlzLm9wdGlvbnMuc21vb3RoV2hlZWwgJiYgaXNXaGVlbCkpIHtcblx0XHRcdHRoaXMuaXNTY3JvbGxpbmcgPSBcIm5hdGl2ZVwiO1xuXHRcdFx0dGhpcy5hbmltYXRlLnN0b3AoKTtcblx0XHRcdGV2ZW50LmxlbmlzU3RvcFByb3BhZ2F0aW9uID0gdHJ1ZTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cdFx0bGV0IGRlbHRhID0gZGVsdGFZO1xuXHRcdGlmICh0aGlzLm9wdGlvbnMuZ2VzdHVyZU9yaWVudGF0aW9uID09PSBcImJvdGhcIikgZGVsdGEgPSBNYXRoLmFicyhkZWx0YVkpID4gTWF0aC5hYnMoZGVsdGFYKSA/IGRlbHRhWSA6IGRlbHRhWDtcblx0XHRlbHNlIGlmICh0aGlzLm9wdGlvbnMuZ2VzdHVyZU9yaWVudGF0aW9uID09PSBcImhvcml6b250YWxcIikgZGVsdGEgPSBkZWx0YVg7XG5cdFx0aWYgKCF0aGlzLm9wdGlvbnMub3ZlcnNjcm9sbCB8fCB0aGlzLm9wdGlvbnMuaW5maW5pdGUgfHwgdGhpcy5vcHRpb25zLndyYXBwZXIgIT09IHdpbmRvdyAmJiB0aGlzLmxpbWl0ID4gMCAmJiAodGhpcy5hbmltYXRlZFNjcm9sbCA+IDAgJiYgdGhpcy5hbmltYXRlZFNjcm9sbCA8IHRoaXMubGltaXQgfHwgdGhpcy5hbmltYXRlZFNjcm9sbCA9PT0gMCAmJiBkZWx0YVkgPiAwIHx8IHRoaXMuYW5pbWF0ZWRTY3JvbGwgPT09IHRoaXMubGltaXQgJiYgZGVsdGFZIDwgMCkpIGV2ZW50LmxlbmlzU3RvcFByb3BhZ2F0aW9uID0gdHJ1ZTtcblx0XHRpZiAoZXZlbnQuY2FuY2VsYWJsZSkgZXZlbnQucHJldmVudERlZmF1bHQoKTtcblx0XHRjb25zdCBpc1N5bmNUb3VjaCA9IGlzVG91Y2ggJiYgdGhpcy5vcHRpb25zLnN5bmNUb3VjaDtcblx0XHRjb25zdCBoYXNUb3VjaEluZXJ0aWEgPSBpc1RvdWNoICYmIGV2ZW50LnR5cGUgPT09IFwidG91Y2hlbmRcIjtcblx0XHRpZiAoaGFzVG91Y2hJbmVydGlhKSBkZWx0YSA9IE1hdGguc2lnbihkZWx0YSkgKiBNYXRoLmFicyh0aGlzLnZlbG9jaXR5KSAqKiB0aGlzLm9wdGlvbnMudG91Y2hJbmVydGlhRXhwb25lbnQ7XG5cdFx0dGhpcy5zY3JvbGxUbyh0aGlzLnRhcmdldFNjcm9sbCArIGRlbHRhLCB7XG5cdFx0XHRwcm9ncmFtbWF0aWM6IGZhbHNlLFxuXHRcdFx0Li4uaXNTeW5jVG91Y2ggPyB7IGxlcnA6IGhhc1RvdWNoSW5lcnRpYSA/IHRoaXMub3B0aW9ucy5zeW5jVG91Y2hMZXJwIDogMSB9IDoge1xuXHRcdFx0XHRsZXJwOiB0aGlzLm9wdGlvbnMubGVycCxcblx0XHRcdFx0ZHVyYXRpb246IHRoaXMub3B0aW9ucy5kdXJhdGlvbixcblx0XHRcdFx0ZWFzaW5nOiB0aGlzLm9wdGlvbnMuZWFzaW5nXG5cdFx0XHR9XG5cdFx0fSk7XG5cdH07XG5cdC8qKlxuXHQqIEZvcmNlIGxlbmlzIHRvIHJlY2FsY3VsYXRlIHRoZSBkaW1lbnNpb25zXG5cdCovXG5cdHJlc2l6ZSgpIHtcblx0XHR0aGlzLmRpbWVuc2lvbnMucmVzaXplKCk7XG5cdFx0dGhpcy5hbmltYXRlZFNjcm9sbCA9IHRoaXMudGFyZ2V0U2Nyb2xsID0gdGhpcy5hY3R1YWxTY3JvbGw7XG5cdFx0dGhpcy5lbWl0KCk7XG5cdH1cblx0ZW1pdCgpIHtcblx0XHR0aGlzLmVtaXR0ZXIuZW1pdChcInNjcm9sbFwiLCB0aGlzKTtcblx0fVxuXHRvbk5hdGl2ZVNjcm9sbCA9ICgpID0+IHtcblx0XHRpZiAodGhpcy5fcmVzZXRWZWxvY2l0eVRpbWVvdXQgIT09IG51bGwpIHtcblx0XHRcdGNsZWFyVGltZW91dCh0aGlzLl9yZXNldFZlbG9jaXR5VGltZW91dCk7XG5cdFx0XHR0aGlzLl9yZXNldFZlbG9jaXR5VGltZW91dCA9IG51bGw7XG5cdFx0fVxuXHRcdGlmICh0aGlzLl9wcmV2ZW50TmV4dE5hdGl2ZVNjcm9sbEV2ZW50KSB7XG5cdFx0XHR0aGlzLl9wcmV2ZW50TmV4dE5hdGl2ZVNjcm9sbEV2ZW50ID0gZmFsc2U7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXHRcdGlmICh0aGlzLmlzU2Nyb2xsaW5nID09PSBmYWxzZSB8fCB0aGlzLmlzU2Nyb2xsaW5nID09PSBcIm5hdGl2ZVwiKSB7XG5cdFx0XHRjb25zdCBsYXN0U2Nyb2xsID0gdGhpcy5hbmltYXRlZFNjcm9sbDtcblx0XHRcdHRoaXMuYW5pbWF0ZWRTY3JvbGwgPSB0aGlzLnRhcmdldFNjcm9sbCA9IHRoaXMuYWN0dWFsU2Nyb2xsO1xuXHRcdFx0dGhpcy5sYXN0VmVsb2NpdHkgPSB0aGlzLnZlbG9jaXR5O1xuXHRcdFx0dGhpcy52ZWxvY2l0eSA9IHRoaXMuYW5pbWF0ZWRTY3JvbGwgLSBsYXN0U2Nyb2xsO1xuXHRcdFx0dGhpcy5kaXJlY3Rpb24gPSBNYXRoLnNpZ24odGhpcy5hbmltYXRlZFNjcm9sbCAtIGxhc3RTY3JvbGwpO1xuXHRcdFx0aWYgKCF0aGlzLmlzU3RvcHBlZCkgdGhpcy5pc1Njcm9sbGluZyA9IFwibmF0aXZlXCI7XG5cdFx0XHR0aGlzLmVtaXQoKTtcblx0XHRcdGlmICh0aGlzLnZlbG9jaXR5ICE9PSAwKSB0aGlzLl9yZXNldFZlbG9jaXR5VGltZW91dCA9IHNldFRpbWVvdXQoKCkgPT4ge1xuXHRcdFx0XHR0aGlzLmxhc3RWZWxvY2l0eSA9IHRoaXMudmVsb2NpdHk7XG5cdFx0XHRcdHRoaXMudmVsb2NpdHkgPSAwO1xuXHRcdFx0XHR0aGlzLmlzU2Nyb2xsaW5nID0gZmFsc2U7XG5cdFx0XHRcdHRoaXMuZW1pdCgpO1xuXHRcdFx0fSwgNDAwKTtcblx0XHR9XG5cdH07XG5cdHJlc2V0KCkge1xuXHRcdHRoaXMuaXNMb2NrZWQgPSBmYWxzZTtcblx0XHR0aGlzLmlzU2Nyb2xsaW5nID0gZmFsc2U7XG5cdFx0dGhpcy5hbmltYXRlZFNjcm9sbCA9IHRoaXMudGFyZ2V0U2Nyb2xsID0gdGhpcy5hY3R1YWxTY3JvbGw7XG5cdFx0dGhpcy5sYXN0VmVsb2NpdHkgPSB0aGlzLnZlbG9jaXR5ID0gMDtcblx0XHR0aGlzLmFuaW1hdGUuc3RvcCgpO1xuXHR9XG5cdC8qKlxuXHQqIFN0YXJ0IGxlbmlzIHNjcm9sbCBhZnRlciBpdCBoYXMgYmVlbiBzdG9wcGVkXG5cdCovXG5cdHN0YXJ0KCkge1xuXHRcdGlmICghdGhpcy5pc1N0b3BwZWQpIHJldHVybjtcblx0XHRpZiAodGhpcy5vcHRpb25zLmF1dG9Ub2dnbGUpIHtcblx0XHRcdHRoaXMucm9vdEVsZW1lbnQuc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJvdmVyZmxvd1wiKTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cdFx0dGhpcy5pbnRlcm5hbFN0YXJ0KCk7XG5cdH1cblx0aW50ZXJuYWxTdGFydCgpIHtcblx0XHRpZiAoIXRoaXMuaXNTdG9wcGVkKSByZXR1cm47XG5cdFx0dGhpcy5yZXNldCgpO1xuXHRcdHRoaXMuaXNTdG9wcGVkID0gZmFsc2U7XG5cdFx0dGhpcy5lbWl0KCk7XG5cdH1cblx0LyoqXG5cdCogU3RvcCBsZW5pcyBzY3JvbGxcblx0Ki9cblx0c3RvcCgpIHtcblx0XHRpZiAodGhpcy5pc1N0b3BwZWQpIHJldHVybjtcblx0XHRpZiAodGhpcy5vcHRpb25zLmF1dG9Ub2dnbGUpIHtcblx0XHRcdHRoaXMucm9vdEVsZW1lbnQuc3R5bGUuc2V0UHJvcGVydHkoXCJvdmVyZmxvd1wiLCBcImNsaXBcIik7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXHRcdHRoaXMuaW50ZXJuYWxTdG9wKCk7XG5cdH1cblx0aW50ZXJuYWxTdG9wKCkge1xuXHRcdGlmICh0aGlzLmlzU3RvcHBlZCkgcmV0dXJuO1xuXHRcdHRoaXMucmVzZXQoKTtcblx0XHR0aGlzLmlzU3RvcHBlZCA9IHRydWU7XG5cdFx0dGhpcy5lbWl0KCk7XG5cdH1cblx0LyoqXG5cdCogUmVxdWVzdEFuaW1hdGlvbkZyYW1lIGZvciBsZW5pc1xuXHQqXG5cdCogQHBhcmFtIHRpbWUgVGhlIHRpbWUgaW4gbXMgZnJvbSBhbiBleHRlcm5hbCBjbG9jayBsaWtlIGByZXF1ZXN0QW5pbWF0aW9uRnJhbWVgIG9yIFRlbXB1c1xuXHQqL1xuXHRyYWYgPSAodGltZSkgPT4ge1xuXHRcdGNvbnN0IGRlbHRhVGltZSA9IHRpbWUgLSAodGhpcy50aW1lIHx8IHRpbWUpO1xuXHRcdHRoaXMudGltZSA9IHRpbWU7XG5cdFx0dGhpcy5hbmltYXRlLmFkdmFuY2UoZGVsdGFUaW1lICogLjAwMSk7XG5cdFx0aWYgKHRoaXMub3B0aW9ucy5hdXRvUmFmKSB0aGlzLl9yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLnJhZik7XG5cdH07XG5cdC8qKlxuXHQqIFNjcm9sbCB0byBhIHRhcmdldCB2YWx1ZVxuXHQqXG5cdCogQHBhcmFtIHRhcmdldCBUaGUgdGFyZ2V0IHZhbHVlIHRvIHNjcm9sbCB0b1xuXHQqIEBwYXJhbSBvcHRpb25zIFRoZSBvcHRpb25zIGZvciB0aGUgc2Nyb2xsXG5cdCpcblx0KiBAZXhhbXBsZVxuXHQqIGxlbmlzLnNjcm9sbFRvKDEwMCwge1xuXHQqICAgb2Zmc2V0OiAxMDAsXG5cdCogICBkdXJhdGlvbjogMSxcblx0KiAgIGVhc2luZzogKHQpID0+IDEgLSBNYXRoLmNvcygodCAqIE1hdGguUEkpIC8gMiksXG5cdCogICBsZXJwOiAwLjEsXG5cdCogICBvblN0YXJ0OiAoKSA9PiB7XG5cdCogICAgIGNvbnNvbGUubG9nKCdvblN0YXJ0Jylcblx0KiAgIH0sXG5cdCogICBvbkNvbXBsZXRlOiAoKSA9PiB7XG5cdCogICAgIGNvbnNvbGUubG9nKCdvbkNvbXBsZXRlJylcblx0KiAgIH0sXG5cdCogfSlcblx0Ki9cblx0c2Nyb2xsVG8oX3RhcmdldCwgeyBvZmZzZXQgPSAwLCBpbW1lZGlhdGUgPSBmYWxzZSwgbG9jayA9IGZhbHNlLCBwcm9ncmFtbWF0aWMgPSB0cnVlLCBsZXJwID0gcHJvZ3JhbW1hdGljID8gdGhpcy5vcHRpb25zLmxlcnAgOiB2b2lkIDAsIGR1cmF0aW9uID0gcHJvZ3JhbW1hdGljID8gdGhpcy5vcHRpb25zLmR1cmF0aW9uIDogdm9pZCAwLCBlYXNpbmcgPSBwcm9ncmFtbWF0aWMgPyB0aGlzLm9wdGlvbnMuZWFzaW5nIDogdm9pZCAwLCBvblN0YXJ0LCBvbkNvbXBsZXRlLCBmb3JjZSA9IGZhbHNlLCB1c2VyRGF0YSB9ID0ge30pIHtcblx0XHRpZiAodGhpcy5wcmVmZXJzUmVkdWNlZE1vdGlvbikgaWYgKHByb2dyYW1tYXRpYykgaW1tZWRpYXRlID0gdHJ1ZTtcblx0XHRlbHNlIHtcblx0XHRcdGxlcnAgPSAxO1xuXHRcdFx0ZHVyYXRpb24gPSB2b2lkIDA7XG5cdFx0XHRlYXNpbmcgPSB2b2lkIDA7XG5cdFx0fVxuXHRcdGlmICgodGhpcy5pc1N0b3BwZWQgfHwgdGhpcy5pc0xvY2tlZCkgJiYgIWZvcmNlKSByZXR1cm47XG5cdFx0bGV0IHRhcmdldCA9IF90YXJnZXQ7XG5cdFx0bGV0IGFkanVzdGVkT2Zmc2V0ID0gb2Zmc2V0O1xuXHRcdGlmICh0eXBlb2YgdGFyZ2V0ID09PSBcInN0cmluZ1wiICYmIFtcblx0XHRcdFwidG9wXCIsXG5cdFx0XHRcImxlZnRcIixcblx0XHRcdFwic3RhcnRcIixcblx0XHRcdFwiI1wiXG5cdFx0XS5pbmNsdWRlcyh0YXJnZXQpKSB0YXJnZXQgPSAwO1xuXHRcdGVsc2UgaWYgKHR5cGVvZiB0YXJnZXQgPT09IFwic3RyaW5nXCIgJiYgW1xuXHRcdFx0XCJib3R0b21cIixcblx0XHRcdFwicmlnaHRcIixcblx0XHRcdFwiZW5kXCJcblx0XHRdLmluY2x1ZGVzKHRhcmdldCkpIHRhcmdldCA9IHRoaXMubGltaXQ7XG5cdFx0ZWxzZSB7XG5cdFx0XHRsZXQgbm9kZSA9IG51bGw7XG5cdFx0XHRpZiAodHlwZW9mIHRhcmdldCA9PT0gXCJzdHJpbmdcIikge1xuXHRcdFx0XHRub2RlID0gdGFyZ2V0LnN0YXJ0c1dpdGgoXCIjXCIpID8gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQodGFyZ2V0LnNsaWNlKDEpKSA6IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IodGFyZ2V0KTtcblx0XHRcdFx0aWYgKCFub2RlKSBpZiAodGFyZ2V0ID09PSBcIiN0b3BcIikgdGFyZ2V0ID0gMDtcblx0XHRcdFx0ZWxzZSBjb25zb2xlLndhcm4oXCJMZW5pczogVGFyZ2V0IG5vdCBmb3VuZFwiLCB0YXJnZXQpO1xuXHRcdFx0fSBlbHNlIGlmICh0YXJnZXQgaW5zdGFuY2VvZiBFbGVtZW50KSBub2RlID0gdGFyZ2V0O1xuXHRcdFx0aWYgKG5vZGUpIHtcblx0XHRcdFx0aWYgKHRoaXMub3B0aW9ucy53cmFwcGVyICE9PSB3aW5kb3cpIHtcblx0XHRcdFx0XHRjb25zdCB3cmFwcGVyUmVjdCA9IHRoaXMucm9vdEVsZW1lbnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG5cdFx0XHRcdFx0YWRqdXN0ZWRPZmZzZXQgLT0gdGhpcy5pc0hvcml6b250YWwgPyB3cmFwcGVyUmVjdC5sZWZ0IDogd3JhcHBlclJlY3QudG9wO1xuXHRcdFx0XHR9XG5cdFx0XHRcdGNvbnN0IHJlY3QgPSBub2RlLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuXHRcdFx0XHRjb25zdCB0YXJnZXRTdHlsZSA9IGdldENvbXB1dGVkU3R5bGUobm9kZSk7XG5cdFx0XHRcdGNvbnN0IHNjcm9sbE1hcmdpbiA9IHRoaXMuaXNIb3Jpem9udGFsID8gTnVtYmVyLnBhcnNlRmxvYXQodGFyZ2V0U3R5bGUuc2Nyb2xsTWFyZ2luTGVmdCkgOiBOdW1iZXIucGFyc2VGbG9hdCh0YXJnZXRTdHlsZS5zY3JvbGxNYXJnaW5Ub3ApO1xuXHRcdFx0XHRjb25zdCBjb250YWluZXJTdHlsZSA9IGdldENvbXB1dGVkU3R5bGUodGhpcy5yb290RWxlbWVudCk7XG5cdFx0XHRcdGNvbnN0IHNjcm9sbFBhZGRpbmcgPSB0aGlzLmlzSG9yaXpvbnRhbCA/IE51bWJlci5wYXJzZUZsb2F0KGNvbnRhaW5lclN0eWxlLnNjcm9sbFBhZGRpbmdMZWZ0KSA6IE51bWJlci5wYXJzZUZsb2F0KGNvbnRhaW5lclN0eWxlLnNjcm9sbFBhZGRpbmdUb3ApO1xuXHRcdFx0XHR0YXJnZXQgPSAodGhpcy5pc0hvcml6b250YWwgPyByZWN0LmxlZnQgOiByZWN0LnRvcCkgKyB0aGlzLmFuaW1hdGVkU2Nyb2xsIC0gKE51bWJlci5pc05hTihzY3JvbGxNYXJnaW4pID8gMCA6IHNjcm9sbE1hcmdpbikgLSAoTnVtYmVyLmlzTmFOKHNjcm9sbFBhZGRpbmcpID8gMCA6IHNjcm9sbFBhZGRpbmcpO1xuXHRcdFx0fVxuXHRcdH1cblx0XHRpZiAodHlwZW9mIHRhcmdldCAhPT0gXCJudW1iZXJcIikgcmV0dXJuO1xuXHRcdHRhcmdldCArPSBhZGp1c3RlZE9mZnNldDtcblx0XHRpZiAodGhpcy5vcHRpb25zLmluZmluaXRlKSB7XG5cdFx0XHRpZiAocHJvZ3JhbW1hdGljKSB7XG5cdFx0XHRcdHRoaXMudGFyZ2V0U2Nyb2xsID0gdGhpcy5hbmltYXRlZFNjcm9sbCA9IHRoaXMuc2Nyb2xsO1xuXHRcdFx0XHRjb25zdCBkaXN0YW5jZSA9IHRhcmdldCAtIHRoaXMuYW5pbWF0ZWRTY3JvbGw7XG5cdFx0XHRcdGlmIChkaXN0YW5jZSA+IHRoaXMubGltaXQgLyAyKSB0YXJnZXQgLT0gdGhpcy5saW1pdDtcblx0XHRcdFx0ZWxzZSBpZiAoZGlzdGFuY2UgPCAtdGhpcy5saW1pdCAvIDIpIHRhcmdldCArPSB0aGlzLmxpbWl0O1xuXHRcdFx0fVxuXHRcdH0gZWxzZSB0YXJnZXQgPSBjbGFtcCgwLCB0YXJnZXQsIHRoaXMubGltaXQpO1xuXHRcdGlmICh0YXJnZXQgPT09IHRoaXMudGFyZ2V0U2Nyb2xsKSB7XG5cdFx0XHRvblN0YXJ0Py4odGhpcyk7XG5cdFx0XHRvbkNvbXBsZXRlPy4odGhpcyk7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXHRcdHRoaXMudXNlckRhdGEgPSB1c2VyRGF0YSA/PyB7fTtcblx0XHRpZiAoaW1tZWRpYXRlKSB7XG5cdFx0XHR0aGlzLmFuaW1hdGVkU2Nyb2xsID0gdGhpcy50YXJnZXRTY3JvbGwgPSB0YXJnZXQ7XG5cdFx0XHR0aGlzLnNldFNjcm9sbCh0aGlzLnNjcm9sbCk7XG5cdFx0XHR0aGlzLnJlc2V0KCk7XG5cdFx0XHR0aGlzLnByZXZlbnROZXh0TmF0aXZlU2Nyb2xsRXZlbnQoKTtcblx0XHRcdHRoaXMuZW1pdCgpO1xuXHRcdFx0b25Db21wbGV0ZT8uKHRoaXMpO1xuXHRcdFx0dGhpcy51c2VyRGF0YSA9IHt9O1xuXHRcdFx0cmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHtcblx0XHRcdFx0dGhpcy5kaXNwYXRjaFNjcm9sbGVuZEV2ZW50KCk7XG5cdFx0XHR9KTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cdFx0aWYgKCFwcm9ncmFtbWF0aWMpIHRoaXMudGFyZ2V0U2Nyb2xsID0gdGFyZ2V0O1xuXHRcdGlmICh0eXBlb2YgZHVyYXRpb24gPT09IFwibnVtYmVyXCIgJiYgdHlwZW9mIGVhc2luZyAhPT0gXCJmdW5jdGlvblwiKSBlYXNpbmcgPSBkZWZhdWx0RWFzaW5nO1xuXHRcdGVsc2UgaWYgKHR5cGVvZiBlYXNpbmcgPT09IFwiZnVuY3Rpb25cIiAmJiB0eXBlb2YgZHVyYXRpb24gIT09IFwibnVtYmVyXCIpIGR1cmF0aW9uID0gMTtcblx0XHR0aGlzLmFuaW1hdGUuZnJvbVRvKHRoaXMuYW5pbWF0ZWRTY3JvbGwsIHRhcmdldCwge1xuXHRcdFx0ZHVyYXRpb24sXG5cdFx0XHRlYXNpbmcsXG5cdFx0XHRsZXJwLFxuXHRcdFx0b25TdGFydDogKCkgPT4ge1xuXHRcdFx0XHRpZiAobG9jaykgdGhpcy5pc0xvY2tlZCA9IHRydWU7XG5cdFx0XHRcdHRoaXMuaXNTY3JvbGxpbmcgPSBcInNtb290aFwiO1xuXHRcdFx0XHRvblN0YXJ0Py4odGhpcyk7XG5cdFx0XHR9LFxuXHRcdFx0b25VcGRhdGU6ICh2YWx1ZSwgY29tcGxldGVkKSA9PiB7XG5cdFx0XHRcdHRoaXMuaXNTY3JvbGxpbmcgPSBcInNtb290aFwiO1xuXHRcdFx0XHR0aGlzLmxhc3RWZWxvY2l0eSA9IHRoaXMudmVsb2NpdHk7XG5cdFx0XHRcdHRoaXMudmVsb2NpdHkgPSB2YWx1ZSAtIHRoaXMuYW5pbWF0ZWRTY3JvbGw7XG5cdFx0XHRcdHRoaXMuZGlyZWN0aW9uID0gTWF0aC5zaWduKHRoaXMudmVsb2NpdHkpO1xuXHRcdFx0XHR0aGlzLmFuaW1hdGVkU2Nyb2xsID0gdmFsdWU7XG5cdFx0XHRcdHRoaXMuc2V0U2Nyb2xsKHRoaXMuc2Nyb2xsKTtcblx0XHRcdFx0aWYgKHByb2dyYW1tYXRpYykgdGhpcy50YXJnZXRTY3JvbGwgPSB2YWx1ZTtcblx0XHRcdFx0aWYgKCFjb21wbGV0ZWQpIHRoaXMuZW1pdCgpO1xuXHRcdFx0XHRpZiAoY29tcGxldGVkKSB7XG5cdFx0XHRcdFx0dGhpcy5yZXNldCgpO1xuXHRcdFx0XHRcdHRoaXMuZW1pdCgpO1xuXHRcdFx0XHRcdG9uQ29tcGxldGU/Lih0aGlzKTtcblx0XHRcdFx0XHR0aGlzLnVzZXJEYXRhID0ge307XG5cdFx0XHRcdFx0cmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHtcblx0XHRcdFx0XHRcdHRoaXMuZGlzcGF0Y2hTY3JvbGxlbmRFdmVudCgpO1xuXHRcdFx0XHRcdH0pO1xuXHRcdFx0XHRcdHRoaXMucHJldmVudE5leHROYXRpdmVTY3JvbGxFdmVudCgpO1xuXHRcdFx0XHR9XG5cdFx0XHR9XG5cdFx0fSk7XG5cdH1cblx0cHJldmVudE5leHROYXRpdmVTY3JvbGxFdmVudCgpIHtcblx0XHR0aGlzLl9wcmV2ZW50TmV4dE5hdGl2ZVNjcm9sbEV2ZW50ID0gdHJ1ZTtcblx0XHRyZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4ge1xuXHRcdFx0dGhpcy5fcHJldmVudE5leHROYXRpdmVTY3JvbGxFdmVudCA9IGZhbHNlO1xuXHRcdH0pO1xuXHR9XG5cdGhhc05lc3RlZFNjcm9sbChub2RlLCB7IGRlbHRhWCwgZGVsdGFZIH0pIHtcblx0XHRjb25zdCB0aW1lID0gRGF0ZS5ub3coKTtcblx0XHRpZiAoIW5vZGUuX2xlbmlzKSBub2RlLl9sZW5pcyA9IHt9O1xuXHRcdGNvbnN0IGNhY2hlID0gbm9kZS5fbGVuaXM7XG5cdFx0bGV0IGhhc092ZXJmbG93WDtcblx0XHRsZXQgaGFzT3ZlcmZsb3dZO1xuXHRcdGxldCBpc1Njcm9sbGFibGVYO1xuXHRcdGxldCBpc1Njcm9sbGFibGVZO1xuXHRcdGxldCBoYXNPdmVyc2Nyb2xsQmVoYXZpb3JYO1xuXHRcdGxldCBoYXNPdmVyc2Nyb2xsQmVoYXZpb3JZO1xuXHRcdGxldCBzY3JvbGxXaWR0aDtcblx0XHRsZXQgc2Nyb2xsSGVpZ2h0O1xuXHRcdGxldCBjbGllbnRXaWR0aDtcblx0XHRsZXQgY2xpZW50SGVpZ2h0O1xuXHRcdGlmICh0aW1lIC0gKGNhY2hlLnRpbWUgPz8gMCkgPiAyZTMpIHtcblx0XHRcdGNhY2hlLnRpbWUgPSBEYXRlLm5vdygpO1xuXHRcdFx0Y29uc3QgY29tcHV0ZWRTdHlsZSA9IHdpbmRvdy5nZXRDb21wdXRlZFN0eWxlKG5vZGUpO1xuXHRcdFx0Y2FjaGUuY29tcHV0ZWRTdHlsZSA9IGNvbXB1dGVkU3R5bGU7XG5cdFx0XHRoYXNPdmVyZmxvd1ggPSBbXG5cdFx0XHRcdFwiYXV0b1wiLFxuXHRcdFx0XHRcIm92ZXJsYXlcIixcblx0XHRcdFx0XCJzY3JvbGxcIlxuXHRcdFx0XS5pbmNsdWRlcyhjb21wdXRlZFN0eWxlLm92ZXJmbG93WCk7XG5cdFx0XHRoYXNPdmVyZmxvd1kgPSBbXG5cdFx0XHRcdFwiYXV0b1wiLFxuXHRcdFx0XHRcIm92ZXJsYXlcIixcblx0XHRcdFx0XCJzY3JvbGxcIlxuXHRcdFx0XS5pbmNsdWRlcyhjb21wdXRlZFN0eWxlLm92ZXJmbG93WSk7XG5cdFx0XHRoYXNPdmVyc2Nyb2xsQmVoYXZpb3JYID0gW1wiYXV0b1wiXS5pbmNsdWRlcyhjb21wdXRlZFN0eWxlLm92ZXJzY3JvbGxCZWhhdmlvclgpO1xuXHRcdFx0aGFzT3ZlcnNjcm9sbEJlaGF2aW9yWSA9IFtcImF1dG9cIl0uaW5jbHVkZXMoY29tcHV0ZWRTdHlsZS5vdmVyc2Nyb2xsQmVoYXZpb3JZKTtcblx0XHRcdGNhY2hlLmhhc092ZXJmbG93WCA9IGhhc092ZXJmbG93WDtcblx0XHRcdGNhY2hlLmhhc092ZXJmbG93WSA9IGhhc092ZXJmbG93WTtcblx0XHRcdGlmICghKGhhc092ZXJmbG93WCB8fCBoYXNPdmVyZmxvd1kpKSByZXR1cm4gZmFsc2U7XG5cdFx0XHRzY3JvbGxXaWR0aCA9IG5vZGUuc2Nyb2xsV2lkdGg7XG5cdFx0XHRzY3JvbGxIZWlnaHQgPSBub2RlLnNjcm9sbEhlaWdodDtcblx0XHRcdGNsaWVudFdpZHRoID0gbm9kZS5jbGllbnRXaWR0aDtcblx0XHRcdGNsaWVudEhlaWdodCA9IG5vZGUuY2xpZW50SGVpZ2h0O1xuXHRcdFx0aXNTY3JvbGxhYmxlWCA9IHNjcm9sbFdpZHRoID4gY2xpZW50V2lkdGg7XG5cdFx0XHRpc1Njcm9sbGFibGVZID0gc2Nyb2xsSGVpZ2h0ID4gY2xpZW50SGVpZ2h0O1xuXHRcdFx0Y2FjaGUuaXNTY3JvbGxhYmxlWCA9IGlzU2Nyb2xsYWJsZVg7XG5cdFx0XHRjYWNoZS5pc1Njcm9sbGFibGVZID0gaXNTY3JvbGxhYmxlWTtcblx0XHRcdGNhY2hlLnNjcm9sbFdpZHRoID0gc2Nyb2xsV2lkdGg7XG5cdFx0XHRjYWNoZS5zY3JvbGxIZWlnaHQgPSBzY3JvbGxIZWlnaHQ7XG5cdFx0XHRjYWNoZS5jbGllbnRXaWR0aCA9IGNsaWVudFdpZHRoO1xuXHRcdFx0Y2FjaGUuY2xpZW50SGVpZ2h0ID0gY2xpZW50SGVpZ2h0O1xuXHRcdFx0Y2FjaGUuaGFzT3ZlcnNjcm9sbEJlaGF2aW9yWCA9IGhhc092ZXJzY3JvbGxCZWhhdmlvclg7XG5cdFx0XHRjYWNoZS5oYXNPdmVyc2Nyb2xsQmVoYXZpb3JZID0gaGFzT3ZlcnNjcm9sbEJlaGF2aW9yWTtcblx0XHR9IGVsc2Uge1xuXHRcdFx0aXNTY3JvbGxhYmxlWCA9IGNhY2hlLmlzU2Nyb2xsYWJsZVg7XG5cdFx0XHRpc1Njcm9sbGFibGVZID0gY2FjaGUuaXNTY3JvbGxhYmxlWTtcblx0XHRcdGhhc092ZXJmbG93WCA9IGNhY2hlLmhhc092ZXJmbG93WDtcblx0XHRcdGhhc092ZXJmbG93WSA9IGNhY2hlLmhhc092ZXJmbG93WTtcblx0XHRcdHNjcm9sbFdpZHRoID0gY2FjaGUuc2Nyb2xsV2lkdGg7XG5cdFx0XHRzY3JvbGxIZWlnaHQgPSBjYWNoZS5zY3JvbGxIZWlnaHQ7XG5cdFx0XHRjbGllbnRXaWR0aCA9IGNhY2hlLmNsaWVudFdpZHRoO1xuXHRcdFx0Y2xpZW50SGVpZ2h0ID0gY2FjaGUuY2xpZW50SGVpZ2h0O1xuXHRcdFx0aGFzT3ZlcnNjcm9sbEJlaGF2aW9yWCA9IGNhY2hlLmhhc092ZXJzY3JvbGxCZWhhdmlvclg7XG5cdFx0XHRoYXNPdmVyc2Nyb2xsQmVoYXZpb3JZID0gY2FjaGUuaGFzT3ZlcnNjcm9sbEJlaGF2aW9yWTtcblx0XHR9XG5cdFx0aWYgKCEoaGFzT3ZlcmZsb3dYICYmIGlzU2Nyb2xsYWJsZVggfHwgaGFzT3ZlcmZsb3dZICYmIGlzU2Nyb2xsYWJsZVkpKSByZXR1cm4gZmFsc2U7XG5cdFx0Y29uc3Qgb3JpZW50YXRpb24gPSBNYXRoLmFicyhkZWx0YVgpID49IE1hdGguYWJzKGRlbHRhWSkgPyBcImhvcml6b250YWxcIiA6IFwidmVydGljYWxcIjtcblx0XHRsZXQgc2Nyb2xsO1xuXHRcdGxldCBtYXhTY3JvbGw7XG5cdFx0bGV0IGRlbHRhO1xuXHRcdGxldCBoYXNPdmVyZmxvdztcblx0XHRsZXQgaXNTY3JvbGxhYmxlO1xuXHRcdGxldCBoYXNPdmVyc2Nyb2xsQmVoYXZpb3I7XG5cdFx0aWYgKG9yaWVudGF0aW9uID09PSBcImhvcml6b250YWxcIikge1xuXHRcdFx0c2Nyb2xsID0gTWF0aC5yb3VuZChub2RlLnNjcm9sbExlZnQpO1xuXHRcdFx0bWF4U2Nyb2xsID0gc2Nyb2xsV2lkdGggLSBjbGllbnRXaWR0aDtcblx0XHRcdGRlbHRhID0gZGVsdGFYO1xuXHRcdFx0aGFzT3ZlcmZsb3cgPSBoYXNPdmVyZmxvd1g7XG5cdFx0XHRpc1Njcm9sbGFibGUgPSBpc1Njcm9sbGFibGVYO1xuXHRcdFx0aGFzT3ZlcnNjcm9sbEJlaGF2aW9yID0gaGFzT3ZlcnNjcm9sbEJlaGF2aW9yWDtcblx0XHR9IGVsc2UgaWYgKG9yaWVudGF0aW9uID09PSBcInZlcnRpY2FsXCIpIHtcblx0XHRcdHNjcm9sbCA9IE1hdGgucm91bmQobm9kZS5zY3JvbGxUb3ApO1xuXHRcdFx0bWF4U2Nyb2xsID0gc2Nyb2xsSGVpZ2h0IC0gY2xpZW50SGVpZ2h0O1xuXHRcdFx0ZGVsdGEgPSBkZWx0YVk7XG5cdFx0XHRoYXNPdmVyZmxvdyA9IGhhc092ZXJmbG93WTtcblx0XHRcdGlzU2Nyb2xsYWJsZSA9IGlzU2Nyb2xsYWJsZVk7XG5cdFx0XHRoYXNPdmVyc2Nyb2xsQmVoYXZpb3IgPSBoYXNPdmVyc2Nyb2xsQmVoYXZpb3JZO1xuXHRcdH0gZWxzZSByZXR1cm4gZmFsc2U7XG5cdFx0aWYgKCFoYXNPdmVyc2Nyb2xsQmVoYXZpb3IgJiYgKHNjcm9sbCA+PSBtYXhTY3JvbGwgfHwgc2Nyb2xsIDw9IDApKSByZXR1cm4gdHJ1ZTtcblx0XHRyZXR1cm4gKGRlbHRhID4gMCA/IHNjcm9sbCA8IG1heFNjcm9sbCA6IHNjcm9sbCA+IDApICYmIGhhc092ZXJmbG93ICYmIGlzU2Nyb2xsYWJsZTtcblx0fVxuXHQvKipcblx0KiBUaGUgcm9vdCBlbGVtZW50IG9uIHdoaWNoIGxlbmlzIGlzIGluc3RhbmNlZFxuXHQqL1xuXHRnZXQgcm9vdEVsZW1lbnQoKSB7XG5cdFx0cmV0dXJuIHRoaXMub3B0aW9ucy53cmFwcGVyID09PSB3aW5kb3cgPyBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQgOiB0aGlzLm9wdGlvbnMud3JhcHBlcjtcblx0fVxuXHQvKipcblx0KiBUaGUgbGltaXQgd2hpY2ggaXMgdGhlIG1heGltdW0gc2Nyb2xsIHZhbHVlXG5cdCovXG5cdGdldCBsaW1pdCgpIHtcblx0XHRpZiAodGhpcy5vcHRpb25zLm5haXZlRGltZW5zaW9ucykge1xuXHRcdFx0aWYgKHRoaXMuaXNIb3Jpem9udGFsKSByZXR1cm4gdGhpcy5yb290RWxlbWVudC5zY3JvbGxXaWR0aCAtIHRoaXMucm9vdEVsZW1lbnQuY2xpZW50V2lkdGg7XG5cdFx0XHRyZXR1cm4gdGhpcy5yb290RWxlbWVudC5zY3JvbGxIZWlnaHQgLSB0aGlzLnJvb3RFbGVtZW50LmNsaWVudEhlaWdodDtcblx0XHR9XG5cdFx0cmV0dXJuIHRoaXMuZGltZW5zaW9ucy5saW1pdFt0aGlzLmlzSG9yaXpvbnRhbCA/IFwieFwiIDogXCJ5XCJdO1xuXHR9XG5cdC8qKlxuXHQqIFdoZXRoZXIgb3Igbm90IHRoZSBzY3JvbGwgaXMgaG9yaXpvbnRhbFxuXHQqL1xuXHRnZXQgaXNIb3Jpem9udGFsKCkge1xuXHRcdHJldHVybiB0aGlzLm9wdGlvbnMub3JpZW50YXRpb24gPT09IFwiaG9yaXpvbnRhbFwiO1xuXHR9XG5cdC8qKlxuXHQqIFRoZSBhY3R1YWwgc2Nyb2xsIHZhbHVlXG5cdCovXG5cdGdldCBhY3R1YWxTY3JvbGwoKSB7XG5cdFx0Y29uc3Qgd3JhcHBlciA9IHRoaXMub3B0aW9ucy53cmFwcGVyO1xuXHRcdHJldHVybiB0aGlzLmlzSG9yaXpvbnRhbCA/IHdyYXBwZXIuc2Nyb2xsWCA/PyB3cmFwcGVyLnNjcm9sbExlZnQgOiB3cmFwcGVyLnNjcm9sbFkgPz8gd3JhcHBlci5zY3JvbGxUb3A7XG5cdH1cblx0LyoqXG5cdCogVGhlIGN1cnJlbnQgc2Nyb2xsIHZhbHVlXG5cdCovXG5cdGdldCBzY3JvbGwoKSB7XG5cdFx0cmV0dXJuIHRoaXMub3B0aW9ucy5pbmZpbml0ZSA/IG1vZHVsbyh0aGlzLmFuaW1hdGVkU2Nyb2xsLCB0aGlzLmxpbWl0KSA6IHRoaXMuYW5pbWF0ZWRTY3JvbGw7XG5cdH1cblx0LyoqXG5cdCogVGhlIHByb2dyZXNzIG9mIHRoZSBzY3JvbGwgcmVsYXRpdmUgdG8gdGhlIGxpbWl0XG5cdCovXG5cdGdldCBwcm9ncmVzcygpIHtcblx0XHRyZXR1cm4gdGhpcy5saW1pdCA9PT0gMCA/IDEgOiB0aGlzLnNjcm9sbCAvIHRoaXMubGltaXQ7XG5cdH1cblx0LyoqXG5cdCogQ3VycmVudCBzY3JvbGwgc3RhdGVcblx0Ki9cblx0Z2V0IGlzU2Nyb2xsaW5nKCkge1xuXHRcdHJldHVybiB0aGlzLl9pc1Njcm9sbGluZztcblx0fVxuXHRzZXQgaXNTY3JvbGxpbmcodmFsdWUpIHtcblx0XHRpZiAodGhpcy5faXNTY3JvbGxpbmcgIT09IHZhbHVlKSB7XG5cdFx0XHR0aGlzLl9pc1Njcm9sbGluZyA9IHZhbHVlO1xuXHRcdFx0dGhpcy51cGRhdGVDbGFzc05hbWUoKTtcblx0XHR9XG5cdH1cblx0LyoqXG5cdCogQ2hlY2sgaWYgbGVuaXMgaXMgc3RvcHBlZFxuXHQqL1xuXHRnZXQgaXNTdG9wcGVkKCkge1xuXHRcdHJldHVybiB0aGlzLl9pc1N0b3BwZWQ7XG5cdH1cblx0c2V0IGlzU3RvcHBlZCh2YWx1ZSkge1xuXHRcdGlmICh0aGlzLl9pc1N0b3BwZWQgIT09IHZhbHVlKSB7XG5cdFx0XHR0aGlzLl9pc1N0b3BwZWQgPSB2YWx1ZTtcblx0XHRcdHRoaXMudXBkYXRlQ2xhc3NOYW1lKCk7XG5cdFx0fVxuXHR9XG5cdC8qKlxuXHQqIENoZWNrIGlmIGxlbmlzIGlzIGxvY2tlZFxuXHQqL1xuXHRnZXQgaXNMb2NrZWQoKSB7XG5cdFx0cmV0dXJuIHRoaXMuX2lzTG9ja2VkO1xuXHR9XG5cdHNldCBpc0xvY2tlZCh2YWx1ZSkge1xuXHRcdGlmICh0aGlzLl9pc0xvY2tlZCAhPT0gdmFsdWUpIHtcblx0XHRcdHRoaXMuX2lzTG9ja2VkID0gdmFsdWU7XG5cdFx0XHR0aGlzLnVwZGF0ZUNsYXNzTmFtZSgpO1xuXHRcdH1cblx0fVxuXHQvKipcblx0KiBDaGVjayBpZiBsZW5pcyBpcyBzbW9vdGggc2Nyb2xsaW5nXG5cdCovXG5cdGdldCBpc1Ntb290aCgpIHtcblx0XHRyZXR1cm4gdGhpcy5pc1Njcm9sbGluZyA9PT0gXCJzbW9vdGhcIjtcblx0fVxuXHQvKipcblx0KiBXaGV0aGVyIHRoZSB1c2VyIHByZWZlcnMgcmVkdWNlZCBtb3Rpb24gYW5kIGxlbmlzIGlzIGhvbm9yaW5nIGl0IChzZWUgYHJlc3BlY3RSZWR1Y2VkTW90aW9uYCBvcHRpb24pXG5cdCovXG5cdGdldCBwcmVmZXJzUmVkdWNlZE1vdGlvbigpIHtcblx0XHRyZXR1cm4gdGhpcy5vcHRpb25zLnJlc3BlY3RSZWR1Y2VkTW90aW9uICYmIHRoaXMucmVkdWNlZE1vdGlvbk1lZGlhUXVlcnkubWF0Y2hlcztcblx0fVxuXHQvKipcblx0KiBUaGUgY2xhc3MgbmFtZSBhcHBsaWVkIHRvIHRoZSB3cmFwcGVyIGVsZW1lbnRcblx0Ki9cblx0Z2V0IGNsYXNzTmFtZSgpIHtcblx0XHRsZXQgY2xhc3NOYW1lID0gXCJsZW5pc1wiO1xuXHRcdGlmICh0aGlzLm9wdGlvbnMuYXV0b1RvZ2dsZSkgY2xhc3NOYW1lICs9IFwiIGxlbmlzLWF1dG9Ub2dnbGVcIjtcblx0XHRpZiAodGhpcy5pc1N0b3BwZWQpIGNsYXNzTmFtZSArPSBcIiBsZW5pcy1zdG9wcGVkXCI7XG5cdFx0aWYgKHRoaXMuaXNMb2NrZWQpIGNsYXNzTmFtZSArPSBcIiBsZW5pcy1sb2NrZWRcIjtcblx0XHRpZiAodGhpcy5pc1Njcm9sbGluZykgY2xhc3NOYW1lICs9IFwiIGxlbmlzLXNjcm9sbGluZ1wiO1xuXHRcdGlmICh0aGlzLmlzU2Nyb2xsaW5nID09PSBcInNtb290aFwiKSBjbGFzc05hbWUgKz0gXCIgbGVuaXMtc21vb3RoXCI7XG5cdFx0cmV0dXJuIGNsYXNzTmFtZTtcblx0fVxuXHR1cGRhdGVDbGFzc05hbWUoKSB7XG5cdFx0dGhpcy5jbGVhblVwQ2xhc3NOYW1lKCk7XG5cdFx0dGhpcy5jbGFzc05hbWUuc3BsaXQoXCIgXCIpLmZvckVhY2goKGNsYXNzTmFtZSkgPT4ge1xuXHRcdFx0dGhpcy5yb290RWxlbWVudC5jbGFzc0xpc3QuYWRkKGNsYXNzTmFtZSk7XG5cdFx0fSk7XG5cdH1cblx0Y2xlYW5VcENsYXNzTmFtZSgpIHtcblx0XHRmb3IgKGNvbnN0IGNsYXNzTmFtZSBvZiBBcnJheS5mcm9tKHRoaXMucm9vdEVsZW1lbnQuY2xhc3NMaXN0KSkgaWYgKGNsYXNzTmFtZSA9PT0gXCJsZW5pc1wiIHx8IGNsYXNzTmFtZS5zdGFydHNXaXRoKFwibGVuaXMtXCIpKSB0aGlzLnJvb3RFbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUoY2xhc3NOYW1lKTtcblx0fVxufTtcbi8vI2VuZHJlZ2lvblxuZXhwb3J0IHsgTGVuaXMgYXMgZGVmYXVsdCB9O1xuXG4vLyMgc291cmNlTWFwcGluZ1VSTD1sZW5pcy5tanMubWFwIiwiLyoqXG4gKiBTY29ycmltZW50byBtb3JiaWRvIGNvbiBMZW5pcywgZ3VpZGF0byBkYWwgZnJhbWUgbG9vcCBkaSBNb3Rpb24gKHN0ZXAgXCJzZXR1cFwiKSBjb3PDrCBzY3JvbGwoKSBkaSBNb3Rpb24gbGVnZ2UgbGFcbiAqIHBvc2l6aW9uZSBkZWxsbyBzdGVzc28gZnJhbWUuIFNvbG8gcm90ZWxsYSBlIHRyYWNrcGFkOyBpbXBvcnRhdG8gZGEgdGhlbWUuanMgc2UgYXR0aXZvLCBjb24gcHVudGF0b3JlIHByZWNpc28gZVxuICogc2VuemEgcmlkdXppb25lIGRlbCBtb3ZpbWVudG8uIGFuY2hvcnM6IGZhbHNlIGxhc2NpYSBhaSBsaW5rIGludGVybmkgbG8gc3Bvc3RhbWVudG8gZGVsIGZvY3VzLiBSZWdvbGUgaW4gQ0xBVURFLm1kLlxuICogQVBJOiBpbml0U21vb3RoU2Nyb2xsKGludGVuc2l0eSksIGRlc3Ryb3lTbW9vdGhTY3JvbGwoKS5cbiAqL1xuXG5pbXBvcnQgTGVuaXMgZnJvbSAnbGVuaXMnO1xuaW1wb3J0IHsgY2FuY2VsRnJhbWUsIGZyYW1lIH0gZnJvbSAnbW90aW9uJztcblxuLyoqIGxlcnAgcGnDuSBiYXNzbyA9IHNjb3JyaW1lbnRvIHBpw7kgbHVuZ28uICovXG5jb25zdCBMRVJQID0geyBsaWdodDogMC4xNiwgbWVkaXVtOiAwLjEsIHN0cm9uZzogMC4wNiB9O1xuXG4vKipcbiAqIExlIGNsYXNzaSBjaGUgTGVuaXMgbWV0dGUgc3UgPGh0bWw+IGNvbiBxdWVzdGUgb3B6aW9uaS4gU2UgdW5hIHZlcnNpb25lIG51b3ZhIGxlIGNhbWJpYSBub24gc2kgcm9tcGUgbnVsbGE6IHRvcm5hXG4gKiBzb2xvIGlsIGxheW91dCBmb3J6YXRvIGRlc2NyaXR0byBpbiBpbml0U21vb3RoU2Nyb2xsLlxuICovXG5jb25zdCBMRU5JU19DTEFTU0VTID0gWydsZW5pcycsICdsZW5pcy1hdXRvVG9nZ2xlJ107XG5cbmxldCBsZW5pcyA9IG51bGw7XG5sZXQgcGVuZGluZyA9IGZhbHNlO1xubGV0IHJlc2l6ZU9ic2VydmVyID0gbnVsbDtcbmxldCByZXNpemVRdWV1ZWQgPSBmYWxzZTtcbmxldCBza2lwRmlyc3RSZXNpemUgPSB0cnVlO1xuXG5jb25zdCBzdGVwID0gKHsgdGltZXN0YW1wIH0pID0+IGxlbmlzPy5yYWYodGltZXN0YW1wKTtcblxuY29uc3QgbWVhc3VyZSA9ICgpID0+IHtcbiAgcmVzaXplUXVldWVkID0gZmFsc2U7XG4gIGxlbmlzPy5kaW1lbnNpb25zLnJlc2l6ZSgpO1xufTtcblxuY29uc3QgcXVldWVSZXNpemUgPSAoKSA9PiB7XG4gIGlmIChyZXNpemVRdWV1ZWQpIHJldHVybjtcbiAgcmVzaXplUXVldWVkID0gdHJ1ZTtcbiAgZnJhbWUucmVhZChtZWFzdXJlKTtcbn07XG5cbi8qKlxuICogQWwgcG9zdG8gZGkgYXV0b1Jlc2l6ZSwgaWwgY3VpIHNldFRpbWVvdXQgbWlzdXJhdmEgYSBjYXJpY2FtZW50byBpbiBjb3JzbyBlIGZvcnphdmEgaWwgbGF5b3V0OiBxdWkgYWwgcGnDuSB1bmFcbiAqIG1pc3VyYSBwZXIgZm90b2dyYW1tYSwgbmVsbGEgZmFzZSByZWFkLiBMYSBwcmltYSBub3RpZmljYSBzaSBzYWx0YTogTGVuaXMgaGEgYXBwZW5hIG1pc3VyYXRvIG5lbCBjb3N0cnV0dG9yZS5cbiAqL1xuZnVuY3Rpb24gb2JzZXJ2ZVJlc2l6ZSgpIHtcbiAgc2tpcEZpcnN0UmVzaXplID0gdHJ1ZTtcbiAgcmVzaXplT2JzZXJ2ZXIgPSBuZXcgUmVzaXplT2JzZXJ2ZXIoKCkgPT4ge1xuICAgIGlmIChza2lwRmlyc3RSZXNpemUpIHtcbiAgICAgIHNraXBGaXJzdFJlc2l6ZSA9IGZhbHNlO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBxdWV1ZVJlc2l6ZSgpO1xuICB9KTtcbiAgcmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZShkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQpO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgcXVldWVSZXNpemUpO1xufVxuXG5mdW5jdGlvbiB1bm9ic2VydmVSZXNpemUoKSB7XG4gIHJlc2l6ZU9ic2VydmVyPy5kaXNjb25uZWN0KCk7XG4gIHJlc2l6ZU9ic2VydmVyID0gbnVsbDtcbiAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHF1ZXVlUmVzaXplKTtcbiAgaWYgKHJlc2l6ZVF1ZXVlZCkgY2FuY2VsRnJhbWUobWVhc3VyZSk7XG4gIHJlc2l6ZVF1ZXVlZCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIElsIGNvc3RydXR0b3JlIGRpIExlbmlzIG1pc3VyYSBsYSBwYWdpbmEgZSBjYW1iaWEgbGUgY2xhc3NpIGRpIDxodG1sPjogY3JlYXRvIHN1Yml0byBmb3J6YXZhIGlsIGxheW91dCBkdWUgdm9sdGUuXG4gKiBRdWkgbGUgY2xhc3NpIHNpIHNjcml2b25vIHN1Yml0byBlIExlbmlzIG5hc2NlIG5lbGxhIGZhc2UgcmVhZCBkZWwgZm90b2dyYW1tYSBkb3BvLCBhIGxheW91dCBnacOgIGNhbGNvbGF0by5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGluaXRTbW9vdGhTY3JvbGwoaW50ZW5zaXR5KSB7XG4gIGlmIChsZW5pcyB8fCBwZW5kaW5nKSByZXR1cm47XG4gIHBlbmRpbmcgPSB0cnVlO1xuICBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuY2xhc3NMaXN0LmFkZCguLi5MRU5JU19DTEFTU0VTKTtcbiAgLy8gVW4gcmVhZCBjaGllc3RvIGRvcG8gbGEgZmFzZSByZWFkIHZhIGFsIGZyYW1lIGRvcG9cbiAgZnJhbWUucG9zdFJlbmRlcigoKSA9PiB7XG4gICAgZnJhbWUucmVhZCgoKSA9PiB7XG4gICAgICBpZiAoIXBlbmRpbmcpIHJldHVybjsgLy8gc3BlbnRvIG5lbCBmcmF0dGVtcG8gKHJpZHV6aW9uZSBkZWwgbW92aW1lbnRvKVxuICAgICAgcGVuZGluZyA9IGZhbHNlO1xuICAgICAgbGVuaXMgPSBuZXcgTGVuaXMoe1xuICAgICAgICBhdXRvUmFmOiBmYWxzZSxcbiAgICAgICAgYXV0b1Jlc2l6ZTogZmFsc2UsIC8vIG9ic2VydmVSZXNpemUoKVxuICAgICAgICBsZXJwOiBMRVJQW2ludGVuc2l0eV0gPz8gTEVSUC5tZWRpdW0sXG4gICAgICAgIGF1dG9Ub2dnbGU6IHRydWUsXG4gICAgICAgIGFsbG93TmVzdGVkU2Nyb2xsOiB0cnVlLFxuICAgICAgICBhbmNob3JzOiBmYWxzZSxcbiAgICAgICAgc3RvcEluZXJ0aWFPbk5hdmlnYXRlOiB0cnVlLFxuICAgICAgICBwcmV2ZW50OiAobm9kZSkgPT4gbm9kZS5ub2RlTmFtZSA9PT0gJ0RJQUxPRycsXG4gICAgICB9KTtcbiAgICAgIG9ic2VydmVSZXNpemUoKTtcbiAgICAgIGZyYW1lLnNldHVwKHN0ZXAsIHRydWUpO1xuICAgIH0pO1xuICB9KTtcblxuICBjb25zdCByZWR1Y2VkTW90aW9uID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiByZWR1Y2UpJyk7XG4gIHJlZHVjZWRNb3Rpb24uYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKGV2ZW50KSA9PiBldmVudC5tYXRjaGVzICYmIGRlc3Ryb3lTbW9vdGhTY3JvbGwoKSwgeyBvbmNlOiB0cnVlIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZGVzdHJveVNtb290aFNjcm9sbCgpIHtcbiAgaWYgKHBlbmRpbmcpIHtcbiAgICBwZW5kaW5nID0gZmFsc2U7XG4gICAgZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LmNsYXNzTGlzdC5yZW1vdmUoLi4uTEVOSVNfQ0xBU1NFUyk7XG4gIH1cbiAgY2FuY2VsRnJhbWUoc3RlcCk7XG4gIHVub2JzZXJ2ZVJlc2l6ZSgpO1xuICBsZW5pcz8uZGVzdHJveSgpO1xuICBsZW5pcyA9IG51bGw7XG59XG4iXSwiaWdub3JlTGlzdCI6WzBdLCJtYXBwaW5ncyI6Ijs7QUFDQSxJQUFJLFVBQVU7Ozs7Ozs7OztBQVdkLFNBQVMsTUFBTSxLQUFLLE9BQU8sS0FBSztDQUMvQixPQUFPLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxPQUFPLEdBQUcsQ0FBQztBQUMxQzs7Ozs7Ozs7O0FBU0EsU0FBUyxLQUFLLEdBQUcsR0FBRyxHQUFHO0NBQ3RCLFFBQVEsSUFBSSxLQUFLLElBQUksSUFBSTtBQUMxQjs7Ozs7Ozs7Ozs7QUFXQSxTQUFTLEtBQUssR0FBRyxHQUFHLFFBQVEsV0FBVztDQUN0QyxPQUFPLEtBQUssR0FBRyxHQUFHLElBQUksS0FBSyxJQUFJLENBQUMsU0FBUyxTQUFTLENBQUM7QUFDcEQ7Ozs7Ozs7OztBQVNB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