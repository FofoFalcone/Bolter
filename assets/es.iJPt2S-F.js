/*! Motion (c) 2024 Motion B.V., MIT License | Framer Motion (c) 2018 Framer B.V., MIT License */
import { a as supportsViewTimeline, c as noop, i as supportsScrollTimeline, l as MotionGlobalConfig, n as addToScope, r as bindToScope, s as frameData, t as resolveElements } from "./resolve-elements.BqurfTi0.js";
// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __exportAll = (all, no_symbols) => {
	let target = {};
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return target;
};
// node_modules/motion-utils/dist/es/clamp.mjs
var clamp = (min, max, v) => {
	if (v > max) return max;
	if (v < min) return min;
	return v;
};
// node_modules/motion-utils/dist/es/is-object.mjs
var isObject = (value) => typeof value === "object" && value !== null;
// node_modules/motion-utils/dist/es/progress.mjs
var progress = /* @__NO_SIDE_EFFECTS__ */ (from, to, value) => {
	const range = to - from;
	return range ? (value - from) / range : 1;
};
// node_modules/motion-utils/dist/es/velocity-per-second.mjs
var velocityPerSecond = /* @__NO_SIDE_EFFECTS__ */ (velocity, frameDuration) => frameDuration ? velocity * (1e3 / frameDuration) : 0;
// node_modules/motion-dom/dist/es/frameloop/order.mjs
var stepsOrder = [
	"setup",
	"read",
	"resolveKeyframes",
	"preUpdate",
	"update",
	"preRender",
	"render",
	"postRender"
];
// node_modules/motion-dom/dist/es/frameloop/render-step.mjs
function createRenderStep(runNextFrame) {
	/**
	* We create and reuse two queues, one to queue jobs for the current frame
	* and one for the next. We reuse to avoid triggering GC after x frames.
	*/
	let thisFrame = /* @__PURE__ */ new Set();
	let nextFrame = /* @__PURE__ */ new Set();
	/**
	* Track whether we're currently processing jobs in this step. This way
	* we can decide whether to schedule new jobs for this frame or next.
	*/
	let isProcessing = false;
	let flushNextFrame = false;
	/**
	* The callback currently running. If it schedules itself with `immediate`
	* it's left in place, so as before it doesn't run again this step.
	*/
	let running;
	/**
	* A set of processes which were marked keepAlive when scheduled.
	* A keepAlive process is always also held by a frame queue until
	* it's cancelled, so a Set has the same lifetime semantics as a
	* WeakSet here while being considerably faster to query every frame.
	*/
	const toKeepAlive = /* @__PURE__ */ new Set();
	let latestFrameData = {
		delta: 0,
		timestamp: 0,
		isProcessing: false
	};
	function triggerCallback(callback) {
		if (toKeepAlive.has(callback)) {
			nextFrame.add(callback);
			runNextFrame();
		}
		(running = callback)(latestFrameData);
	}
	const step = {
		/**
		* Schedule a process to run on the next frame.
		*/
		schedule: (callback, keepAlive = false, immediate = false) => {
			const addToCurrentFrame = immediate && isProcessing;
			const queue = addToCurrentFrame ? thisFrame : nextFrame;
			if (keepAlive) toKeepAlive.add(callback);
			/**
			* A callback scheduled with `immediate` during processing may
			* already have run this step (for instance, a value it reads was
			* changed by a later callback). Re-adding moves it to the end of
			* the queue, so it runs again. The running callback is excluded,
			* so one that re-schedules itself can't loop forever.
			*/
			addToCurrentFrame && callback !== running && queue.delete(callback);
			queue.add(callback);
			return callback;
		},
		/**
		* Cancel the provided callback from running on the next frame.
		*/
		cancel: (callback) => {
			nextFrame.delete(callback);
			toKeepAlive.delete(callback);
		},
		/**
		* Execute all schedule callbacks.
		*/
		process: (frameData) => {
			latestFrameData = frameData;
			/**
			* If we're already processing we've probably been triggered by a flushSync
			* inside an existing process. Instead of executing, mark flushNextFrame
			* as true and ensure we flush the following frame at the end of this one.
			*/
			if (isProcessing) {
				flushNextFrame = true;
				return;
			}
			isProcessing = true;
			const prevFrame = thisFrame;
			thisFrame = nextFrame;
			nextFrame = prevFrame;
			thisFrame.forEach(triggerCallback);
			thisFrame.clear();
			running = void 0;
			isProcessing = false;
			if (flushNextFrame) {
				flushNextFrame = false;
				step.process(frameData);
			}
		}
	};
	return step;
}
// node_modules/motion-dom/dist/es/frameloop/batcher.mjs
var maxElapsed$1 = 40;
function createRenderBatcher(scheduleNextBatch, allowKeepAlive, state = {
	delta: 0,
	timestamp: 0,
	isProcessing: false
}) {
	let runNextFrame = false;
	let useDefaultElapsed = true;
	const flagRunNextFrame = () => runNextFrame = true;
	const steps = stepsOrder.reduce((acc, key) => {
		acc[key] = createRenderStep(flagRunNextFrame);
		return acc;
	}, {});
	const { setup, read, resolveKeyframes, preUpdate, update, preRender, render, postRender } = steps;
	const processBatch = () => {
		const useManualTiming = MotionGlobalConfig.useManualTiming;
		const timestamp = useManualTiming ? state.timestamp : performance.now();
		runNextFrame = false;
		if (!useManualTiming) state.delta = useDefaultElapsed ? 1e3 / 60 : Math.max(Math.min(timestamp - state.timestamp, maxElapsed$1), 1);
		state.timestamp = timestamp;
		state.isProcessing = true;
		setup.process(state);
		read.process(state);
		resolveKeyframes.process(state);
		preUpdate.process(state);
		update.process(state);
		preRender.process(state);
		render.process(state);
		postRender.process(state);
		state.isProcessing = false;
		if (runNextFrame && allowKeepAlive) {
			useDefaultElapsed = false;
			scheduleNextBatch(processBatch);
		}
	};
	const wake = () => {
		runNextFrame = true;
		useDefaultElapsed = true;
		if (!state.isProcessing) scheduleNextBatch(processBatch);
	};
	const schedule = stepsOrder.reduce((acc, key) => {
		const step = steps[key];
		acc[key] = (process, keepAlive = false, immediate = false) => {
			if (!runNextFrame) wake();
			return step.schedule(process, keepAlive, immediate);
		};
		return acc;
	}, {});
	const cancel = (process) => {
		for (let i = 0; i < stepsOrder.length; i++) steps[stepsOrder[i]].cancel(process);
	};
	return {
		schedule,
		cancel,
		state,
		steps
	};
}
// node_modules/motion-dom/dist/es/frameloop/frame.mjs
var { schedule: frame, cancel: cancelFrame, steps: frameSteps } = /* @__PURE__ */ createRenderBatcher(typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame : noop, true, frameData);
// node_modules/motion-dom/dist/es/utils/is-html-element.mjs
/**
* Checks if an element is an HTML element in a way
* that works across iframes
*/
function isHTMLElement(element) {
	return isObject(element) && "offsetHeight" in element && !("ownerSVGElement" in element);
}
// node_modules/motion-dom/dist/es/utils/is-svg-element.mjs
/**
* Checks if an element is an SVG element in a way
* that works across iframes
*/
function isSVGElement(element) {
	return isObject(element) && "ownerSVGElement" in element;
}
// node_modules/motion-dom/dist/es/resize/handle-element.mjs
var resizeHandlers = /* @__PURE__ */ new WeakMap();
var observer;
var getSize = (borderBoxAxis, svgAxis, htmlAxis) => (target, borderBoxSize) => {
	if (borderBoxSize && borderBoxSize[0]) return borderBoxSize[0][borderBoxAxis + "Size"];
	else if (isSVGElement(target) && "getBBox" in target) return target.getBBox()[svgAxis];
	else return target[htmlAxis];
};
var getWidth = /*@__PURE__*/ getSize("inline", "width", "offsetWidth");
var getHeight = /*@__PURE__*/ getSize("block", "height", "offsetHeight");
function notifyTarget({ target, borderBoxSize }) {
	resizeHandlers.get(target)?.forEach((handler) => {
		handler(target, {
			get width() {
				return getWidth(target, borderBoxSize);
			},
			get height() {
				return getHeight(target, borderBoxSize);
			}
		});
	});
}
function notifyAll(entries) {
	entries.forEach(notifyTarget);
}
function createResizeObserver() {
	if (typeof ResizeObserver === "undefined") return;
	observer = new ResizeObserver(notifyAll);
}
function resizeElement(target, handler) {
	if (!observer) createResizeObserver();
	const elements = resolveElements(target);
	elements.forEach((element) => {
		let elementHandlers = resizeHandlers.get(element);
		if (!elementHandlers) {
			elementHandlers = /* @__PURE__ */ new Set();
			resizeHandlers.set(element, elementHandlers);
		}
		elementHandlers.add(handler);
		observer?.observe(element);
	});
	return () => {
		elements.forEach((element) => {
			const elementHandlers = resizeHandlers.get(element);
			elementHandlers?.delete(handler);
			if (!elementHandlers?.size) observer?.unobserve(element);
		});
	};
}
// node_modules/motion-dom/dist/es/resize/handle-window.mjs
var windowCallbacks = /* @__PURE__ */ new Set();
var windowResizeHandler;
function createWindowResizeHandler() {
	windowResizeHandler = () => {
		const info = {
			get width() {
				return window.innerWidth;
			},
			get height() {
				return window.innerHeight;
			}
		};
		windowCallbacks.forEach((callback) => callback(info));
	};
	window.addEventListener("resize", windowResizeHandler);
}
function resizeWindow(callback) {
	windowCallbacks.add(callback);
	if (!windowResizeHandler) createWindowResizeHandler();
	return () => {
		windowCallbacks.delete(callback);
		if (!windowCallbacks.size && typeof windowResizeHandler === "function") {
			window.removeEventListener("resize", windowResizeHandler);
			windowResizeHandler = void 0;
		}
	};
}
// node_modules/motion-dom/dist/es/resize/index.mjs
function resize(a, b) {
	return addToScope(typeof a === "function" ? resizeWindow(a) : resizeElement(a, b));
}
// node_modules/framer-motion/dist/es/render/dom/scroll/info.mjs
/**
* A time in milliseconds, beyond which we consider the scroll velocity to be 0.
*/
var maxElapsed = 50;
var createAxisInfo = () => ({
	current: 0,
	offset: [],
	progress: 0,
	scrollLength: 0,
	targetOffset: 0,
	targetLength: 0,
	containerLength: 0,
	velocity: 0
});
var createScrollInfo = () => ({
	time: 0,
	x: createAxisInfo(),
	y: createAxisInfo()
});
/**
* Also iterated with for...in as the list of axes.
*/
var axisKeys = {
	x: {
		length: "Width",
		position: "Left"
	},
	y: {
		length: "Height",
		position: "Top"
	}
};
var styles = /* @__PURE__ */ new WeakMap();
/**
* Whether an axis scrolls from its end, which browsers report as a scroll
* position running from 0 to -scrollLength (#3340). This is read from style
* rather than the sign of the scroll position, as elastic overscroll pushes
* the position past 0 in either kind of axis (#3791).
*/
function isReversed(element, axisName) {
	/**
	* The viewport takes its writing mode and direction from <body>, which
	* not every browser reflects in the root element's computed style. It
	* doesn't adopt the root element's flex layout.
	*/
	const isRoot = element === document.scrollingElement;
	const source = isRoot && document.body || element;
	let style = styles.get(source);
	if (!style) styles.set(source, style = getComputedStyle(source));
	const { writingMode, flexDirection } = style;
	const isInline = axisName === "x" !== /^[vs]/.test(writingMode);
	return (isInline ? style.direction === "rtl" !== (writingMode === "sideways-lr") : writingMode.endsWith("rl")) !== (!isRoot && style.display.includes("flex") && (isInline !== (flexDirection[0] === "c") ? flexDirection : style.flexWrap).endsWith("reverse"));
}
function updateAxisInfo(element, axisName, info, time) {
	const axis = info[axisName];
	const { length, position } = axisKeys[axisName];
	const prev = axis.current;
	const prevTime = info.time;
	const scrollPosition = element[`scroll${position}`];
	axis.current = isReversed(element, axisName) ? -scrollPosition || 0 : scrollPosition;
	axis.containerLength = element[`client${length}`];
	axis.targetLength = element[`scroll${length}`];
	axis.scrollLength = axis.targetLength - axis.containerLength;
	axis.offset.length = 0;
	axis.offset[0] = 0;
	axis.offset[1] = axis.scrollLength;
	axis.progress = clamp(0, 1, /* @__PURE__ */ progress(0, axis.scrollLength, axis.current));
	const elapsed = time - prevTime;
	axis.velocity = elapsed > maxElapsed ? 0 : /* @__PURE__ */ velocityPerSecond(axis.current - prev, elapsed);
}
/**
* Measures a scroll container. Runs once per container per frame; every
* handler on that container derives its info from the result.
*/
function updateScrollInfo(element, info, time) {
	for (const axis in axisKeys) updateAxisInfo(element, axis, info, time);
	info.time = time;
}
// node_modules/framer-motion/dist/es/render/dom/scroll/offsets/edge.mjs
var namedEdges = {
	start: 0,
	center: .5,
	end: 1
};
function resolveEdge(edge, length, inset = 0) {
	let delta = 0;
	/**
	* If we have this edge defined as a preset, replace the definition
	* with the numerical value.
	*/
	if (edge in namedEdges) edge = namedEdges[edge];
	/**
	* Handle unit values
	*/
	if (typeof edge === "string") {
		const asNumber = parseFloat(edge);
		if (edge.endsWith("px")) delta = asNumber;
		else if (edge.endsWith("%")) edge = asNumber / 100;
		else if (edge.endsWith("vw")) delta = asNumber / 100 * document.documentElement.clientWidth;
		else if (edge.endsWith("vh")) delta = asNumber / 100 * document.documentElement.clientHeight;
		else edge = asNumber;
	}
	/**
	* If the edge is defined as a number, handle as a progress value.
	*/
	if (typeof edge === "number") delta = length * edge;
	return inset + delta;
}
// node_modules/framer-motion/dist/es/render/dom/scroll/offsets/offset.mjs
var defaultOffset = [0, 0];
function resolveOffset(offset, containerLength, targetLength, targetInset) {
	let offsetDefinition = Array.isArray(offset) ? offset : defaultOffset;
	let targetPoint = 0;
	let containerPoint = 0;
	if (typeof offset === "number")
 /**
	* If we're provided offset: [0, 0.5, 1] then each number x should become
	* [x, x], so we default to the behaviour of mapping 0 => 0 of both target
	* and container etc.
	*/
	offsetDefinition = [offset, offset];
	else if (typeof offset === "string") {
		offset = offset.trim();
		if (offset.includes(" ")) offsetDefinition = offset.split(" ");
		else
 /**
		* If we're provided a definition like "100px" then we want to apply
		* that only to the top of the target point, leaving the container at 0.
		* Whereas a named offset like "end" should be applied to both.
		*/
		offsetDefinition = [offset, namedEdges[offset] ? offset : `0`];
	}
	targetPoint = resolveEdge(offsetDefinition[0], targetLength, targetInset);
	containerPoint = resolveEdge(offsetDefinition[1], containerLength);
	return targetPoint - containerPoint;
}
// node_modules/framer-motion/dist/es/render/dom/scroll/offsets/presets.mjs
var ScrollOffset = { All: [[0, 0], [1, 1]] };
// node_modules/framer-motion/dist/es/render/dom/scroll/offsets/index.mjs
/**
* Resolved offsets map to evenly spaced progress values, so progress is
* derived from the segment index rather than building an interpolator.
*/
function offsetsToProgress(offsets, v) {
	const n = offsets.length - 1;
	if (n < 1) return 0;
	const reverse = offsets[0] > offsets[n];
	const at = (i) => offsets[reverse ? n - i : i];
	/**
	* Matches interpolate(), which checks for a zero-length first range
	* before reversing descending offsets.
	*/
	if (offsets[0] === offsets[1] && v < at(0)) return reverse ? 1 : 0;
	let i = 0;
	while (i < n - 1 && v >= at(i + 1)) i++;
	const p = (i + /* @__PURE__ */ progress(at(i), at(i + 1), v)) / n;
	return reverse ? 1 - p : p;
}
/**
* Resolves offsets on both axes, as useScroll reports the target's progress
* on each (#2546). `axis` only picks which progress scroll() reports.
*/
function resolveOffsets(info, { offset: offsetDefinition = ScrollOffset.All }) {
	for (const axis in axisKeys) {
		const axisInfo = info[axis];
		/**
		* Reset the length of the resolved offset array rather than creating a new one.
		*/
		axisInfo.offset.length = 0;
		/**
		* Populate the offset array by resolving the user's offset definition into
		* a list of pixel scroll offsets.
		*/
		for (let i = 0; i < offsetDefinition.length; i++) axisInfo.offset[i] = resolveOffset(offsetDefinition[i], axisInfo.containerLength, axisInfo.targetLength, axisInfo.targetOffset);
		axisInfo.progress = clamp(0, 1, offsetsToProgress(axisInfo.offset, axisInfo.current));
	}
}
// node_modules/framer-motion/dist/es/render/dom/scroll/offsets/inset.mjs
function calcInset(element, container) {
	const inset = {
		x: 0,
		y: 0
	};
	let current = element;
	while (current && current !== container) if (isHTMLElement(current)) {
		inset.x += current.offsetLeft;
		inset.y += current.offsetTop;
		current = current.offsetParent;
	} else if (current.tagName === "svg") {
		/**
		* This isn't an ideal approach to measuring the offset of <svg /> tags.
		* It would be preferable, given they behave like HTMLElements in most ways
		* to use offsetLeft/Top. But these don't exist on <svg />. Likewise we
		* can't use .getBBox() like most SVG elements as these provide the offset
		* relative to the SVG itself, which for <svg /> is usually 0x0.
		*/
		const svgBoundingBox = current.getBoundingClientRect();
		current = current.parentElement;
		const parentBoundingBox = current.getBoundingClientRect();
		inset.x += svgBoundingBox.left - parentBoundingBox.left;
		inset.y += svgBoundingBox.top - parentBoundingBox.top;
	} else if (current instanceof SVGGraphicsElement) {
		const { x, y } = current.getBBox();
		inset.x += x;
		inset.y += y;
		let svg = null;
		let parent = current.parentNode;
		while (!svg) {
			if (parent.tagName === "svg") svg = parent;
			parent = current.parentNode;
		}
		current = svg;
	} else break;
	return inset;
}
// node_modules/framer-motion/dist/es/render/dom/scroll/on-scroll-handler.mjs
function getTargetSize(target) {
	return "getBBox" in target && target.tagName !== "svg" ? target.getBBox() : {
		width: target.clientWidth,
		height: target.clientHeight
	};
}
function createOnScrollHandler(container, onScroll, info, options = {}) {
	const { target } = options;
	/**
	* Handlers without a target or offset are notified with the container's
	* shared info object, so they measure nothing themselves.
	*/
	const needsOwnInfo = target || options.offset;
	return {
		measure: (containerInfo) => {
			if (!needsOwnInfo) return;
			info.time = containerInfo.time;
			for (const key in axisKeys) {
				const axis = key;
				const { offset } = info[axis];
				Object.assign(info[axis], containerInfo[axis]);
				info[axis].offset = offset;
			}
			if (target && target !== container) {
				const inset = calcInset(target, container);
				const size = getTargetSize(target);
				info.x.targetOffset = inset.x;
				info.y.targetOffset = inset.y;
				info.x.targetLength = size.width;
				info.y.targetLength = size.height;
			}
			resolveOffsets(info, options);
		},
		notify: (containerInfo) => onScroll(needsOwnInfo ? info : containerInfo)
	};
}
// node_modules/framer-motion/dist/es/render/dom/scroll/track.mjs
var scrollListeners = /* @__PURE__ */ new WeakMap();
var resizeListeners = /* @__PURE__ */ new WeakMap();
var onScrollHandlers = /* @__PURE__ */ new WeakMap();
var dimensionCheckProcesses = /* @__PURE__ */ new WeakMap();
var getEventTarget = (element) => element === document.scrollingElement ? window : element;
function scrollInfo(onScroll, { container = document.scrollingElement, trackContentSize = false, ...options } = {}) {
	if (!container) return noop;
	let containerHandlers = onScrollHandlers.get(container);
	/**
	* Get the onScroll handlers for this container.
	* If one isn't found, create a new one.
	*/
	if (!containerHandlers) {
		containerHandlers = /* @__PURE__ */ new Set();
		onScrollHandlers.set(container, containerHandlers);
	}
	const containerHandler = createOnScrollHandler(container, onScroll, createScrollInfo(), options);
	containerHandlers.add(containerHandler);
	/**
	* Check if there's a scroll event listener for this container.
	* If not, create one.
	*/
	if (!scrollListeners.has(container)) {
		const containerInfo = createScrollInfo();
		const measureAll = () => {
			updateScrollInfo(container, containerInfo, frameData.timestamp);
			for (const handler of containerHandlers) handler.measure(containerInfo);
			frame.preUpdate(notifyAll);
		};
		const notifyAll = () => {
			for (const handler of containerHandlers) handler.notify(containerInfo);
		};
		const listener = () => frame.read(measureAll);
		scrollListeners.set(container, listener);
		const target = getEventTarget(container);
		window.addEventListener("resize", listener);
		if (container !== document.documentElement) resizeListeners.set(container, resize(container, listener));
		target.addEventListener("scroll", listener);
		listener();
	}
	/**
	* Enable content size tracking if requested and not already enabled.
	*/
	if (trackContentSize && !dimensionCheckProcesses.has(container)) {
		const listener = scrollListeners.get(container);
		const size = {
			width: container.scrollWidth,
			height: container.scrollHeight
		};
		const checkScrollDimensions = () => {
			const newWidth = container.scrollWidth;
			const newHeight = container.scrollHeight;
			if (size.width !== newWidth || size.height !== newHeight) {
				listener();
				size.width = newWidth;
				size.height = newHeight;
			}
		};
		const dimensionCheckProcess = frame.read(checkScrollDimensions, true);
		dimensionCheckProcesses.set(container, dimensionCheckProcess);
	}
	const listener = scrollListeners.get(container);
	frame.read(listener, false, true);
	return () => {
		cancelFrame(listener);
		/**
		* Check if we even have any handlers for this container.
		*/
		const currentHandlers = onScrollHandlers.get(container);
		if (!currentHandlers) return;
		currentHandlers.delete(containerHandler);
		if (currentHandlers.size) return;
		/**
		* If no more handlers, remove the scroll listener too. The handler
		* set goes with it, as a measure still queued from this listener
		* would otherwise notify handlers added by a later scrollInfo call.
		*/
		onScrollHandlers.delete(container);
		const scrollListener = scrollListeners.get(container);
		scrollListeners.delete(container);
		if (scrollListener) {
			getEventTarget(container).removeEventListener("scroll", scrollListener);
			resizeListeners.get(container)?.();
			window.removeEventListener("resize", scrollListener);
		}
		const dimensionCheckProcess = dimensionCheckProcesses.get(container);
		if (dimensionCheckProcess) {
			cancelFrame(dimensionCheckProcess);
			dimensionCheckProcesses.delete(container);
		}
	};
}
// node_modules/framer-motion/dist/es/render/dom/scroll/utils/can-use-native-timeline.mjs
function canUseNativeTimeline(target) {
	if (typeof window === "undefined") return false;
	return target ? supportsViewTimeline() : supportsScrollTimeline();
}
// node_modules/framer-motion/dist/es/render/dom/scroll/utils/get-timeline.mjs
var timelineCache = /* @__PURE__ */ new Map();
/**
* Native timelines are only attached to WAAPI animations. Offsets are
* applied to each animation as a range, so a timeline is shared by every
* offset.
*/
function getTimeline({ container, target, axis }) {
	let containerCache = timelineCache.get(container);
	if (!containerCache) {
		containerCache = /* @__PURE__ */ new Map();
		timelineCache.set(container, containerCache);
	}
	const targetKey = target ?? "self";
	let targetCache = containerCache.get(targetKey);
	if (!targetCache) {
		targetCache = {};
		containerCache.set(targetKey, targetCache);
	}
	return targetCache[axis] || (targetCache[axis] = target ? new ViewTimeline({
		subject: target,
		axis
	}) : new ScrollTimeline({
		source: container,
		axis
	}));
}
// node_modules/framer-motion/dist/es/render/dom/scroll/utils/offset-to-range.mjs
/**
* Resolved offsets are linear in the target and container lengths, so
* probing them gives [target progress, container progress, pixels].
* vw/vh can resolve to 0px, so they're rejected up front.
*/
var toIntersection = (o) => {
	if (/v/u.test(o)) return [];
	const px = resolveOffset(o, 0, 0, 0);
	return [
		resolveOffset(o, 0, 1, 0) - px,
		px - resolveOffset(o, 1, 0, 0),
		px
	];
};
var toRange = ([t, c, px]) => !px && (c === 0 || c === 1) && `${c ? "entry" : "exit"}-crossing ${t * 100}%`;
/**
* Maps an offset to an equivalent ViewTimeline range. Returns undefined when
* there isn't one, which signals the caller to fall back to JS-based scroll
* tracking.
*/
function offsetToViewTimelineRange(offset = ScrollOffset.All) {
	if (offset.length !== 2) return;
	const [start, end] = offset.map(toIntersection);
	const points = [toRange(start), toRange(end)];
	const a = end[0] - start[0];
	const b = start[1] - end[1];
	if (points[0] && points[1] && (a || b)) return {
		points,
		a,
		b,
		cover: !start[0] && a === 1 && b === 1
	};
}
// node_modules/framer-motion/dist/es/render/dom/scroll/attach-animation.mjs
function attachToAnimation(animation, options) {
	const { target, container, axis } = options;
	const range = target && offsetToViewTimelineRange(options.offset);
	/**
	* Use native timeline when:
	* - No target and no offset: ScrollTimeline
	* - Target with mappable offset: ViewTimeline with named range
	* - Otherwise: fall back to JS observe. A ScrollTimeline has no offset,
	*   so page offsets are applied by the JS timeline.
	*/
	const native = canUseNativeTimeline(target) && (target ? !!range : !options.offset);
	const animations = /* @__PURE__ */ new Map();
	const observed = /* @__PURE__ */ new Set();
	let stopObserving;
	let reverse = false;
	/**
	* When an offset's second point comes first, its range is swapped and
	* the animation played backwards. The range is set after the direction,
	* as that's what realigns a running animation with its timeline. Chrome
	* skips that realignment when the range changes in the frame the
	* animation starts, leaving it offset for good, so it's replayed too.
	*/
	const apply = (direction, waapi) => {
		const [start, end] = range.points;
		waapi.effect.updateTiming({ direction: reverse ? direction === "normal" ? "reverse" : "alternate-reverse" : direction });
		Object.assign(waapi, {
			rangeStart: reverse ? end : start,
			rangeEnd: reverse ? start : end
		});
		waapi.play();
	};
	const stops = [animation.attachTimeline({
		/**
		* Read only by WAAPI animations, so values driven from JS don't
		* create a native timeline they won't use.
		*/
		get timeline() {
			return native ? getTimeline(options) : void 0;
		},
		onAttach: range && ((waapi) => {
			const direction = waapi.effect.getTiming().direction;
			animations.set(waapi, direction);
			apply(direction, waapi);
		}),
		/**
		* Values driven from JS all track the offset with scrollInfo,
		* which measures once per frame for all of them.
		*/
		observe: (valueAnimation) => {
			valueAnimation.pause();
			observed.add(valueAnimation);
			stopObserving || (stopObserving = scrollInfo((info) => {
				observed.forEach((observedAnimation) => {
					observedAnimation.time = observedAnimation.iterationDuration * info[axis].progress;
				});
			}, options));
			return () => observed.delete(valueAnimation);
		}
	})];
	if (native && range) {
		const { a, b } = range;
		const length = axis === "y" ? "clientHeight" : "clientWidth";
		/**
		* Offsets like All only run forwards when the target is longer than
		* the container, so their direction is remeasured on resize.
		*/
		const update = () => {
			if (reverse !== (reverse = a * target[length] + b * container[length] < 0)) animations.forEach(apply);
		};
		update();
		if (a * b < 0) stops.push(resize(update), resize([target, container], update));
	}
	return () => {
		stops.forEach((stop) => stop());
		stopObserving?.();
	};
}
// node_modules/framer-motion/dist/es/render/dom/scroll/index.mjs
function scroll(onScroll, { axis = "y", source, container = document.scrollingElement, ...options } = {}) {
	if (!container) return noop;
	const optionsWithDefaults = {
		axis,
		container: source || container,
		...options
	};
	if (typeof onScroll === "function") {
		const callback = bindToScope(onScroll);
		return addToScope(scrollInfo((info) => callback(info[axis].progress, info), optionsWithDefaults));
	}
	return addToScope(attachToAnimation(onScroll, optionsWithDefaults));
}
// node_modules/motion/dist/es/index.mjs
var es_exports = /* @__PURE__ */ __exportAll({ scroll: () => scroll });
export { clamp as a, frame as i, scroll as n, __exportAll as o, cancelFrame as r, es_exports as t };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZXMuaUpQdDJTLUYuanMiLCJuYW1lcyI6WyJtYXhFbGFwc2VkIl0sInNvdXJjZXMiOlsiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi11dGlscy9kaXN0L2VzL2NsYW1wLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tdXRpbHMvZGlzdC9lcy9pcy1vYmplY3QubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi11dGlscy9kaXN0L2VzL3Byb2dyZXNzLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tdXRpbHMvZGlzdC9lcy92ZWxvY2l0eS1wZXItc2Vjb25kLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvZnJhbWVsb29wL29yZGVyLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvZnJhbWVsb29wL3JlbmRlci1zdGVwLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvZnJhbWVsb29wL2JhdGNoZXIubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi1kb20vZGlzdC9lcy9mcmFtZWxvb3AvZnJhbWUubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi1kb20vZGlzdC9lcy91dGlscy9pcy1odG1sLWVsZW1lbnQubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi1kb20vZGlzdC9lcy91dGlscy9pcy1zdmctZWxlbWVudC5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL3Jlc2l6ZS9oYW5kbGUtZWxlbWVudC5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL3Jlc2l6ZS9oYW5kbGUtd2luZG93Lm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvcmVzaXplL2luZGV4Lm1qcyIsIi4uL25vZGVfbW9kdWxlcy9mcmFtZXItbW90aW9uL2Rpc3QvZXMvcmVuZGVyL2RvbS9zY3JvbGwvaW5mby5tanMiLCIuLi9ub2RlX21vZHVsZXMvZnJhbWVyLW1vdGlvbi9kaXN0L2VzL3JlbmRlci9kb20vc2Nyb2xsL29mZnNldHMvZWRnZS5tanMiLCIuLi9ub2RlX21vZHVsZXMvZnJhbWVyLW1vdGlvbi9kaXN0L2VzL3JlbmRlci9kb20vc2Nyb2xsL29mZnNldHMvb2Zmc2V0Lm1qcyIsIi4uL25vZGVfbW9kdWxlcy9mcmFtZXItbW90aW9uL2Rpc3QvZXMvcmVuZGVyL2RvbS9zY3JvbGwvb2Zmc2V0cy9wcmVzZXRzLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9mcmFtZXItbW90aW9uL2Rpc3QvZXMvcmVuZGVyL2RvbS9zY3JvbGwvb2Zmc2V0cy9pbmRleC5tanMiLCIuLi9ub2RlX21vZHVsZXMvZnJhbWVyLW1vdGlvbi9kaXN0L2VzL3JlbmRlci9kb20vc2Nyb2xsL29mZnNldHMvaW5zZXQubWpzIiwiLi4vbm9kZV9tb2R1bGVzL2ZyYW1lci1tb3Rpb24vZGlzdC9lcy9yZW5kZXIvZG9tL3Njcm9sbC9vbi1zY3JvbGwtaGFuZGxlci5tanMiLCIuLi9ub2RlX21vZHVsZXMvZnJhbWVyLW1vdGlvbi9kaXN0L2VzL3JlbmRlci9kb20vc2Nyb2xsL3RyYWNrLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9mcmFtZXItbW90aW9uL2Rpc3QvZXMvcmVuZGVyL2RvbS9zY3JvbGwvdXRpbHMvY2FuLXVzZS1uYXRpdmUtdGltZWxpbmUubWpzIiwiLi4vbm9kZV9tb2R1bGVzL2ZyYW1lci1tb3Rpb24vZGlzdC9lcy9yZW5kZXIvZG9tL3Njcm9sbC91dGlscy9nZXQtdGltZWxpbmUubWpzIiwiLi4vbm9kZV9tb2R1bGVzL2ZyYW1lci1tb3Rpb24vZGlzdC9lcy9yZW5kZXIvZG9tL3Njcm9sbC91dGlscy9vZmZzZXQtdG8tcmFuZ2UubWpzIiwiLi4vbm9kZV9tb2R1bGVzL2ZyYW1lci1tb3Rpb24vZGlzdC9lcy9yZW5kZXIvZG9tL3Njcm9sbC9hdHRhY2gtYW5pbWF0aW9uLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9mcmFtZXItbW90aW9uL2Rpc3QvZXMvcmVuZGVyL2RvbS9zY3JvbGwvaW5kZXgubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi9kaXN0L2VzL2luZGV4Lm1qcyJdLCJzb3VyY2VzQ29udGVudCI6WyJjb25zdCBjbGFtcCA9IChtaW4sIG1heCwgdikgPT4ge1xuICAgIGlmICh2ID4gbWF4KVxuICAgICAgICByZXR1cm4gbWF4O1xuICAgIGlmICh2IDwgbWluKVxuICAgICAgICByZXR1cm4gbWluO1xuICAgIHJldHVybiB2O1xufTtcblxuZXhwb3J0IHsgY2xhbXAgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWNsYW1wLm1qcy5tYXBcbiIsImNvbnN0IGlzT2JqZWN0ID0gKHZhbHVlKSA9PiB0eXBlb2YgdmFsdWUgPT09IFwib2JqZWN0XCIgJiYgdmFsdWUgIT09IG51bGw7XG5cbmV4cG9ydCB7IGlzT2JqZWN0IH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1pcy1vYmplY3QubWpzLm1hcFxuIiwiLypcbiAgUHJvZ3Jlc3Mgd2l0aGluIGdpdmVuIHJhbmdlXG5cbiAgR2l2ZW4gYSBsb3dlciBsaW1pdCBhbmQgYW4gdXBwZXIgbGltaXQsIHdlIHJldHVybiB0aGUgcHJvZ3Jlc3NcbiAgKGV4cHJlc3NlZCBhcyBhIG51bWJlciAwLTEpIHJlcHJlc2VudGVkIGJ5IHRoZSBnaXZlbiB2YWx1ZSwgYW5kXG4gIGxpbWl0IHRoYXQgcHJvZ3Jlc3MgdG8gd2l0aGluIDAtMS5cbiovXG4vKiNfX05PX1NJREVfRUZGRUNUU19fKi9cbmNvbnN0IHByb2dyZXNzID0gKGZyb20sIHRvLCB2YWx1ZSkgPT4ge1xuICAgIGNvbnN0IHJhbmdlID0gdG8gLSBmcm9tO1xuICAgIHJldHVybiByYW5nZSA/ICh2YWx1ZSAtIGZyb20pIC8gcmFuZ2UgOiAxO1xufTtcblxuZXhwb3J0IHsgcHJvZ3Jlc3MgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXByb2dyZXNzLm1qcy5tYXBcbiIsIi8qXG4gIENvbnZlcnQgdmVsb2NpdHkgaW50byB2ZWxvY2l0eSBwZXIgc2Vjb25kXG4qL1xuLyojX19OT19TSURFX0VGRkVDVFNfXyovXG5jb25zdCB2ZWxvY2l0eVBlclNlY29uZCA9ICh2ZWxvY2l0eSwgZnJhbWVEdXJhdGlvbikgPT4gZnJhbWVEdXJhdGlvbiA/IHZlbG9jaXR5ICogKDEwMDAgLyBmcmFtZUR1cmF0aW9uKSA6IDA7XG5cbmV4cG9ydCB7IHZlbG9jaXR5UGVyU2Vjb25kIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD12ZWxvY2l0eS1wZXItc2Vjb25kLm1qcy5tYXBcbiIsImNvbnN0IHN0ZXBzT3JkZXIgPSBbXG4gICAgXCJzZXR1cFwiLCAvLyBDb21wdXRlXG4gICAgXCJyZWFkXCIsIC8vIFJlYWRcbiAgICBcInJlc29sdmVLZXlmcmFtZXNcIiwgLy8gV3JpdGUvUmVhZC9Xcml0ZS9SZWFkXG4gICAgXCJwcmVVcGRhdGVcIiwgLy8gQ29tcHV0ZVxuICAgIFwidXBkYXRlXCIsIC8vIENvbXB1dGVcbiAgICBcInByZVJlbmRlclwiLCAvLyBDb21wdXRlXG4gICAgXCJyZW5kZXJcIiwgLy8gV3JpdGVcbiAgICBcInBvc3RSZW5kZXJcIiwgLy8gQ29tcHV0ZVxuXTtcblxuZXhwb3J0IHsgc3RlcHNPcmRlciB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9b3JkZXIubWpzLm1hcFxuIiwiZnVuY3Rpb24gY3JlYXRlUmVuZGVyU3RlcChydW5OZXh0RnJhbWUpIHtcbiAgICAvKipcbiAgICAgKiBXZSBjcmVhdGUgYW5kIHJldXNlIHR3byBxdWV1ZXMsIG9uZSB0byBxdWV1ZSBqb2JzIGZvciB0aGUgY3VycmVudCBmcmFtZVxuICAgICAqIGFuZCBvbmUgZm9yIHRoZSBuZXh0LiBXZSByZXVzZSB0byBhdm9pZCB0cmlnZ2VyaW5nIEdDIGFmdGVyIHggZnJhbWVzLlxuICAgICAqL1xuICAgIGxldCB0aGlzRnJhbWUgPSBuZXcgU2V0KCk7XG4gICAgbGV0IG5leHRGcmFtZSA9IG5ldyBTZXQoKTtcbiAgICAvKipcbiAgICAgKiBUcmFjayB3aGV0aGVyIHdlJ3JlIGN1cnJlbnRseSBwcm9jZXNzaW5nIGpvYnMgaW4gdGhpcyBzdGVwLiBUaGlzIHdheVxuICAgICAqIHdlIGNhbiBkZWNpZGUgd2hldGhlciB0byBzY2hlZHVsZSBuZXcgam9icyBmb3IgdGhpcyBmcmFtZSBvciBuZXh0LlxuICAgICAqL1xuICAgIGxldCBpc1Byb2Nlc3NpbmcgPSBmYWxzZTtcbiAgICBsZXQgZmx1c2hOZXh0RnJhbWUgPSBmYWxzZTtcbiAgICAvKipcbiAgICAgKiBUaGUgY2FsbGJhY2sgY3VycmVudGx5IHJ1bm5pbmcuIElmIGl0IHNjaGVkdWxlcyBpdHNlbGYgd2l0aCBgaW1tZWRpYXRlYFxuICAgICAqIGl0J3MgbGVmdCBpbiBwbGFjZSwgc28gYXMgYmVmb3JlIGl0IGRvZXNuJ3QgcnVuIGFnYWluIHRoaXMgc3RlcC5cbiAgICAgKi9cbiAgICBsZXQgcnVubmluZztcbiAgICAvKipcbiAgICAgKiBBIHNldCBvZiBwcm9jZXNzZXMgd2hpY2ggd2VyZSBtYXJrZWQga2VlcEFsaXZlIHdoZW4gc2NoZWR1bGVkLlxuICAgICAqIEEga2VlcEFsaXZlIHByb2Nlc3MgaXMgYWx3YXlzIGFsc28gaGVsZCBieSBhIGZyYW1lIHF1ZXVlIHVudGlsXG4gICAgICogaXQncyBjYW5jZWxsZWQsIHNvIGEgU2V0IGhhcyB0aGUgc2FtZSBsaWZldGltZSBzZW1hbnRpY3MgYXMgYVxuICAgICAqIFdlYWtTZXQgaGVyZSB3aGlsZSBiZWluZyBjb25zaWRlcmFibHkgZmFzdGVyIHRvIHF1ZXJ5IGV2ZXJ5IGZyYW1lLlxuICAgICAqL1xuICAgIGNvbnN0IHRvS2VlcEFsaXZlID0gbmV3IFNldCgpO1xuICAgIGxldCBsYXRlc3RGcmFtZURhdGEgPSB7XG4gICAgICAgIGRlbHRhOiAwLjAsXG4gICAgICAgIHRpbWVzdGFtcDogMC4wLFxuICAgICAgICBpc1Byb2Nlc3Npbmc6IGZhbHNlLFxuICAgIH07XG4gICAgZnVuY3Rpb24gdHJpZ2dlckNhbGxiYWNrKGNhbGxiYWNrKSB7XG4gICAgICAgIGlmICh0b0tlZXBBbGl2ZS5oYXMoY2FsbGJhY2spKSB7XG4gICAgICAgICAgICBuZXh0RnJhbWUuYWRkKGNhbGxiYWNrKTtcbiAgICAgICAgICAgIHJ1bk5leHRGcmFtZSgpO1xuICAgICAgICB9XG4gICAgICAgIChydW5uaW5nID0gY2FsbGJhY2spKGxhdGVzdEZyYW1lRGF0YSk7XG4gICAgfVxuICAgIGNvbnN0IHN0ZXAgPSB7XG4gICAgICAgIC8qKlxuICAgICAgICAgKiBTY2hlZHVsZSBhIHByb2Nlc3MgdG8gcnVuIG9uIHRoZSBuZXh0IGZyYW1lLlxuICAgICAgICAgKi9cbiAgICAgICAgc2NoZWR1bGU6IChjYWxsYmFjaywga2VlcEFsaXZlID0gZmFsc2UsIGltbWVkaWF0ZSA9IGZhbHNlKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBhZGRUb0N1cnJlbnRGcmFtZSA9IGltbWVkaWF0ZSAmJiBpc1Byb2Nlc3Npbmc7XG4gICAgICAgICAgICBjb25zdCBxdWV1ZSA9IGFkZFRvQ3VycmVudEZyYW1lID8gdGhpc0ZyYW1lIDogbmV4dEZyYW1lO1xuICAgICAgICAgICAgaWYgKGtlZXBBbGl2ZSlcbiAgICAgICAgICAgICAgICB0b0tlZXBBbGl2ZS5hZGQoY2FsbGJhY2spO1xuICAgICAgICAgICAgLyoqXG4gICAgICAgICAgICAgKiBBIGNhbGxiYWNrIHNjaGVkdWxlZCB3aXRoIGBpbW1lZGlhdGVgIGR1cmluZyBwcm9jZXNzaW5nIG1heVxuICAgICAgICAgICAgICogYWxyZWFkeSBoYXZlIHJ1biB0aGlzIHN0ZXAgKGZvciBpbnN0YW5jZSwgYSB2YWx1ZSBpdCByZWFkcyB3YXNcbiAgICAgICAgICAgICAqIGNoYW5nZWQgYnkgYSBsYXRlciBjYWxsYmFjaykuIFJlLWFkZGluZyBtb3ZlcyBpdCB0byB0aGUgZW5kIG9mXG4gICAgICAgICAgICAgKiB0aGUgcXVldWUsIHNvIGl0IHJ1bnMgYWdhaW4uIFRoZSBydW5uaW5nIGNhbGxiYWNrIGlzIGV4Y2x1ZGVkLFxuICAgICAgICAgICAgICogc28gb25lIHRoYXQgcmUtc2NoZWR1bGVzIGl0c2VsZiBjYW4ndCBsb29wIGZvcmV2ZXIuXG4gICAgICAgICAgICAgKi9cbiAgICAgICAgICAgIGFkZFRvQ3VycmVudEZyYW1lICYmIGNhbGxiYWNrICE9PSBydW5uaW5nICYmIHF1ZXVlLmRlbGV0ZShjYWxsYmFjayk7XG4gICAgICAgICAgICBxdWV1ZS5hZGQoY2FsbGJhY2spO1xuICAgICAgICAgICAgcmV0dXJuIGNhbGxiYWNrO1xuICAgICAgICB9LFxuICAgICAgICAvKipcbiAgICAgICAgICogQ2FuY2VsIHRoZSBwcm92aWRlZCBjYWxsYmFjayBmcm9tIHJ1bm5pbmcgb24gdGhlIG5leHQgZnJhbWUuXG4gICAgICAgICAqL1xuICAgICAgICBjYW5jZWw6IChjYWxsYmFjaykgPT4ge1xuICAgICAgICAgICAgbmV4dEZyYW1lLmRlbGV0ZShjYWxsYmFjayk7XG4gICAgICAgICAgICB0b0tlZXBBbGl2ZS5kZWxldGUoY2FsbGJhY2spO1xuICAgICAgICB9LFxuICAgICAgICAvKipcbiAgICAgICAgICogRXhlY3V0ZSBhbGwgc2NoZWR1bGUgY2FsbGJhY2tzLlxuICAgICAgICAgKi9cbiAgICAgICAgcHJvY2VzczogKGZyYW1lRGF0YSkgPT4ge1xuICAgICAgICAgICAgbGF0ZXN0RnJhbWVEYXRhID0gZnJhbWVEYXRhO1xuICAgICAgICAgICAgLyoqXG4gICAgICAgICAgICAgKiBJZiB3ZSdyZSBhbHJlYWR5IHByb2Nlc3Npbmcgd2UndmUgcHJvYmFibHkgYmVlbiB0cmlnZ2VyZWQgYnkgYSBmbHVzaFN5bmNcbiAgICAgICAgICAgICAqIGluc2lkZSBhbiBleGlzdGluZyBwcm9jZXNzLiBJbnN0ZWFkIG9mIGV4ZWN1dGluZywgbWFyayBmbHVzaE5leHRGcmFtZVxuICAgICAgICAgICAgICogYXMgdHJ1ZSBhbmQgZW5zdXJlIHdlIGZsdXNoIHRoZSBmb2xsb3dpbmcgZnJhbWUgYXQgdGhlIGVuZCBvZiB0aGlzIG9uZS5cbiAgICAgICAgICAgICAqL1xuICAgICAgICAgICAgaWYgKGlzUHJvY2Vzc2luZykge1xuICAgICAgICAgICAgICAgIGZsdXNoTmV4dEZyYW1lID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpc1Byb2Nlc3NpbmcgPSB0cnVlO1xuICAgICAgICAgICAgLy8gU3dhcCB0aGlzIGZyYW1lIGFuZCB0aGUgbmV4dCB0byBhdm9pZCBHQ1xuICAgICAgICAgICAgY29uc3QgcHJldkZyYW1lID0gdGhpc0ZyYW1lO1xuICAgICAgICAgICAgdGhpc0ZyYW1lID0gbmV4dEZyYW1lO1xuICAgICAgICAgICAgbmV4dEZyYW1lID0gcHJldkZyYW1lO1xuICAgICAgICAgICAgLy8gRXhlY3V0ZSB0aGlzIGZyYW1lXG4gICAgICAgICAgICB0aGlzRnJhbWUuZm9yRWFjaCh0cmlnZ2VyQ2FsbGJhY2spO1xuICAgICAgICAgICAgLy8gQ2xlYXIgdGhlIGZyYW1lIHNvIG5vIGNhbGxiYWNrcyByZW1haW4uIFRoaXMgaXMgdG8gYXZvaWRcbiAgICAgICAgICAgIC8vIG1lbW9yeSBsZWFrcyBzaG91bGQgdGhpcyByZW5kZXIgc3RlcCBub3QgcnVuIGZvciBhIHdoaWxlLlxuICAgICAgICAgICAgdGhpc0ZyYW1lLmNsZWFyKCk7XG4gICAgICAgICAgICBydW5uaW5nID0gdW5kZWZpbmVkO1xuICAgICAgICAgICAgaXNQcm9jZXNzaW5nID0gZmFsc2U7XG4gICAgICAgICAgICBpZiAoZmx1c2hOZXh0RnJhbWUpIHtcbiAgICAgICAgICAgICAgICBmbHVzaE5leHRGcmFtZSA9IGZhbHNlO1xuICAgICAgICAgICAgICAgIHN0ZXAucHJvY2VzcyhmcmFtZURhdGEpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9LFxuICAgIH07XG4gICAgcmV0dXJuIHN0ZXA7XG59XG5cbmV4cG9ydCB7IGNyZWF0ZVJlbmRlclN0ZXAgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXJlbmRlci1zdGVwLm1qcy5tYXBcbiIsImltcG9ydCB7IE1vdGlvbkdsb2JhbENvbmZpZyB9IGZyb20gJ21vdGlvbi11dGlscyc7XG5pbXBvcnQgeyBzdGVwc09yZGVyIH0gZnJvbSAnLi9vcmRlci5tanMnO1xuaW1wb3J0IHsgY3JlYXRlUmVuZGVyU3RlcCB9IGZyb20gJy4vcmVuZGVyLXN0ZXAubWpzJztcblxuY29uc3QgbWF4RWxhcHNlZCA9IDQwO1xuZnVuY3Rpb24gY3JlYXRlUmVuZGVyQmF0Y2hlcihzY2hlZHVsZU5leHRCYXRjaCwgYWxsb3dLZWVwQWxpdmUsIHN0YXRlID0ge1xuICAgIGRlbHRhOiAwLjAsXG4gICAgdGltZXN0YW1wOiAwLjAsXG4gICAgaXNQcm9jZXNzaW5nOiBmYWxzZSxcbn0pIHtcbiAgICBsZXQgcnVuTmV4dEZyYW1lID0gZmFsc2U7XG4gICAgbGV0IHVzZURlZmF1bHRFbGFwc2VkID0gdHJ1ZTtcbiAgICBjb25zdCBmbGFnUnVuTmV4dEZyYW1lID0gKCkgPT4gKHJ1bk5leHRGcmFtZSA9IHRydWUpO1xuICAgIGNvbnN0IHN0ZXBzID0gc3RlcHNPcmRlci5yZWR1Y2UoKGFjYywga2V5KSA9PiB7XG4gICAgICAgIGFjY1trZXldID0gY3JlYXRlUmVuZGVyU3RlcChmbGFnUnVuTmV4dEZyYW1lKTtcbiAgICAgICAgcmV0dXJuIGFjYztcbiAgICB9LCB7fSk7XG4gICAgY29uc3QgeyBzZXR1cCwgcmVhZCwgcmVzb2x2ZUtleWZyYW1lcywgcHJlVXBkYXRlLCB1cGRhdGUsIHByZVJlbmRlciwgcmVuZGVyLCBwb3N0UmVuZGVyLCB9ID0gc3RlcHM7XG4gICAgY29uc3QgcHJvY2Vzc0JhdGNoID0gKCkgPT4ge1xuICAgICAgICBjb25zdCB1c2VNYW51YWxUaW1pbmcgPSBNb3Rpb25HbG9iYWxDb25maWcudXNlTWFudWFsVGltaW5nO1xuICAgICAgICBjb25zdCB0aW1lc3RhbXAgPSB1c2VNYW51YWxUaW1pbmdcbiAgICAgICAgICAgID8gc3RhdGUudGltZXN0YW1wXG4gICAgICAgICAgICA6IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgICAgICBydW5OZXh0RnJhbWUgPSBmYWxzZTtcbiAgICAgICAgaWYgKCF1c2VNYW51YWxUaW1pbmcpIHtcbiAgICAgICAgICAgIHN0YXRlLmRlbHRhID0gdXNlRGVmYXVsdEVsYXBzZWRcbiAgICAgICAgICAgICAgICA/IDEwMDAgLyA2MFxuICAgICAgICAgICAgICAgIDogTWF0aC5tYXgoTWF0aC5taW4odGltZXN0YW1wIC0gc3RhdGUudGltZXN0YW1wLCBtYXhFbGFwc2VkKSwgMSk7XG4gICAgICAgIH1cbiAgICAgICAgc3RhdGUudGltZXN0YW1wID0gdGltZXN0YW1wO1xuICAgICAgICBzdGF0ZS5pc1Byb2Nlc3NpbmcgPSB0cnVlO1xuICAgICAgICAvLyBVbnJvbGxlZCByZW5kZXIgbG9vcCBmb3IgYmV0dGVyIHBlci1mcmFtZSBwZXJmb3JtYW5jZVxuICAgICAgICBzZXR1cC5wcm9jZXNzKHN0YXRlKTtcbiAgICAgICAgcmVhZC5wcm9jZXNzKHN0YXRlKTtcbiAgICAgICAgcmVzb2x2ZUtleWZyYW1lcy5wcm9jZXNzKHN0YXRlKTtcbiAgICAgICAgcHJlVXBkYXRlLnByb2Nlc3Moc3RhdGUpO1xuICAgICAgICB1cGRhdGUucHJvY2VzcyhzdGF0ZSk7XG4gICAgICAgIHByZVJlbmRlci5wcm9jZXNzKHN0YXRlKTtcbiAgICAgICAgcmVuZGVyLnByb2Nlc3Moc3RhdGUpO1xuICAgICAgICBwb3N0UmVuZGVyLnByb2Nlc3Moc3RhdGUpO1xuICAgICAgICBzdGF0ZS5pc1Byb2Nlc3NpbmcgPSBmYWxzZTtcbiAgICAgICAgaWYgKHJ1bk5leHRGcmFtZSAmJiBhbGxvd0tlZXBBbGl2ZSkge1xuICAgICAgICAgICAgdXNlRGVmYXVsdEVsYXBzZWQgPSBmYWxzZTtcbiAgICAgICAgICAgIHNjaGVkdWxlTmV4dEJhdGNoKHByb2Nlc3NCYXRjaCk7XG4gICAgICAgIH1cbiAgICB9O1xuICAgIGNvbnN0IHdha2UgPSAoKSA9PiB7XG4gICAgICAgIHJ1bk5leHRGcmFtZSA9IHRydWU7XG4gICAgICAgIHVzZURlZmF1bHRFbGFwc2VkID0gdHJ1ZTtcbiAgICAgICAgaWYgKCFzdGF0ZS5pc1Byb2Nlc3NpbmcpIHtcbiAgICAgICAgICAgIHNjaGVkdWxlTmV4dEJhdGNoKHByb2Nlc3NCYXRjaCk7XG4gICAgICAgIH1cbiAgICB9O1xuICAgIGNvbnN0IHNjaGVkdWxlID0gc3RlcHNPcmRlci5yZWR1Y2UoKGFjYywga2V5KSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXAgPSBzdGVwc1trZXldO1xuICAgICAgICBhY2Nba2V5XSA9IChwcm9jZXNzLCBrZWVwQWxpdmUgPSBmYWxzZSwgaW1tZWRpYXRlID0gZmFsc2UpID0+IHtcbiAgICAgICAgICAgIGlmICghcnVuTmV4dEZyYW1lKVxuICAgICAgICAgICAgICAgIHdha2UoKTtcbiAgICAgICAgICAgIHJldHVybiBzdGVwLnNjaGVkdWxlKHByb2Nlc3MsIGtlZXBBbGl2ZSwgaW1tZWRpYXRlKTtcbiAgICAgICAgfTtcbiAgICAgICAgcmV0dXJuIGFjYztcbiAgICB9LCB7fSk7XG4gICAgY29uc3QgY2FuY2VsID0gKHByb2Nlc3MpID0+IHtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwc09yZGVyLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBzdGVwc1tzdGVwc09yZGVyW2ldXS5jYW5jZWwocHJvY2Vzcyk7XG4gICAgICAgIH1cbiAgICB9O1xuICAgIHJldHVybiB7IHNjaGVkdWxlLCBjYW5jZWwsIHN0YXRlLCBzdGVwcyB9O1xufVxuXG5leHBvcnQgeyBjcmVhdGVSZW5kZXJCYXRjaGVyIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1iYXRjaGVyLm1qcy5tYXBcbiIsImltcG9ydCB7IG5vb3AgfSBmcm9tICdtb3Rpb24tdXRpbHMnO1xuaW1wb3J0IHsgY3JlYXRlUmVuZGVyQmF0Y2hlciB9IGZyb20gJy4vYmF0Y2hlci5tanMnO1xuaW1wb3J0IHsgZnJhbWVEYXRhIH0gZnJvbSAnLi9mcmFtZS1kYXRhLm1qcyc7XG5cbmNvbnN0IHsgc2NoZWR1bGU6IGZyYW1lLCBjYW5jZWw6IGNhbmNlbEZyYW1lLCBzdGVwczogZnJhbWVTdGVwcywgfSA9IC8qIEBfX1BVUkVfXyAqLyBjcmVhdGVSZW5kZXJCYXRjaGVyKHR5cGVvZiByZXF1ZXN0QW5pbWF0aW9uRnJhbWUgIT09IFwidW5kZWZpbmVkXCIgPyByZXF1ZXN0QW5pbWF0aW9uRnJhbWUgOiBub29wLCB0cnVlLCBmcmFtZURhdGEpO1xuXG5leHBvcnQgeyBjYW5jZWxGcmFtZSwgZnJhbWUsIGZyYW1lU3RlcHMgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWZyYW1lLm1qcy5tYXBcbiIsImltcG9ydCB7IGlzT2JqZWN0IH0gZnJvbSAnbW90aW9uLXV0aWxzJztcblxuLyoqXG4gKiBDaGVja3MgaWYgYW4gZWxlbWVudCBpcyBhbiBIVE1MIGVsZW1lbnQgaW4gYSB3YXlcbiAqIHRoYXQgd29ya3MgYWNyb3NzIGlmcmFtZXNcbiAqL1xuZnVuY3Rpb24gaXNIVE1MRWxlbWVudChlbGVtZW50KSB7XG4gICAgcmV0dXJuIChpc09iamVjdChlbGVtZW50KSAmJlxuICAgICAgICBcIm9mZnNldEhlaWdodFwiIGluIGVsZW1lbnQgJiZcbiAgICAgICAgIShcIm93bmVyU1ZHRWxlbWVudFwiIGluIGVsZW1lbnQpKTtcbn1cblxuZXhwb3J0IHsgaXNIVE1MRWxlbWVudCB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9aXMtaHRtbC1lbGVtZW50Lm1qcy5tYXBcbiIsImltcG9ydCB7IGlzT2JqZWN0IH0gZnJvbSAnbW90aW9uLXV0aWxzJztcblxuLyoqXG4gKiBDaGVja3MgaWYgYW4gZWxlbWVudCBpcyBhbiBTVkcgZWxlbWVudCBpbiBhIHdheVxuICogdGhhdCB3b3JrcyBhY3Jvc3MgaWZyYW1lc1xuICovXG5mdW5jdGlvbiBpc1NWR0VsZW1lbnQoZWxlbWVudCkge1xuICAgIHJldHVybiBpc09iamVjdChlbGVtZW50KSAmJiBcIm93bmVyU1ZHRWxlbWVudFwiIGluIGVsZW1lbnQ7XG59XG5cbmV4cG9ydCB7IGlzU1ZHRWxlbWVudCB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9aXMtc3ZnLWVsZW1lbnQubWpzLm1hcFxuIiwiaW1wb3J0IHsgaXNTVkdFbGVtZW50IH0gZnJvbSAnLi4vdXRpbHMvaXMtc3ZnLWVsZW1lbnQubWpzJztcbmltcG9ydCB7IHJlc29sdmVFbGVtZW50cyB9IGZyb20gJy4uL3V0aWxzL3Jlc29sdmUtZWxlbWVudHMubWpzJztcblxuY29uc3QgcmVzaXplSGFuZGxlcnMgPSBuZXcgV2Vha01hcCgpO1xubGV0IG9ic2VydmVyO1xuY29uc3QgZ2V0U2l6ZSA9IChib3JkZXJCb3hBeGlzLCBzdmdBeGlzLCBodG1sQXhpcykgPT4gKHRhcmdldCwgYm9yZGVyQm94U2l6ZSkgPT4ge1xuICAgIGlmIChib3JkZXJCb3hTaXplICYmIGJvcmRlckJveFNpemVbMF0pIHtcbiAgICAgICAgcmV0dXJuIGJvcmRlckJveFNpemVbMF1bKGJvcmRlckJveEF4aXMgKyBcIlNpemVcIildO1xuICAgIH1cbiAgICBlbHNlIGlmIChpc1NWR0VsZW1lbnQodGFyZ2V0KSAmJiBcImdldEJCb3hcIiBpbiB0YXJnZXQpIHtcbiAgICAgICAgcmV0dXJuIHRhcmdldC5nZXRCQm94KClbc3ZnQXhpc107XG4gICAgfVxuICAgIGVsc2Uge1xuICAgICAgICByZXR1cm4gdGFyZ2V0W2h0bWxBeGlzXTtcbiAgICB9XG59O1xuY29uc3QgZ2V0V2lkdGggPSAvKkBfX1BVUkVfXyovIGdldFNpemUoXCJpbmxpbmVcIiwgXCJ3aWR0aFwiLCBcIm9mZnNldFdpZHRoXCIpO1xuY29uc3QgZ2V0SGVpZ2h0ID0gLypAX19QVVJFX18qLyBnZXRTaXplKFwiYmxvY2tcIiwgXCJoZWlnaHRcIiwgXCJvZmZzZXRIZWlnaHRcIik7XG5mdW5jdGlvbiBub3RpZnlUYXJnZXQoeyB0YXJnZXQsIGJvcmRlckJveFNpemUgfSkge1xuICAgIHJlc2l6ZUhhbmRsZXJzLmdldCh0YXJnZXQpPy5mb3JFYWNoKChoYW5kbGVyKSA9PiB7XG4gICAgICAgIGhhbmRsZXIodGFyZ2V0LCB7XG4gICAgICAgICAgICBnZXQgd2lkdGgoKSB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIGdldFdpZHRoKHRhcmdldCwgYm9yZGVyQm94U2l6ZSk7XG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAgZ2V0IGhlaWdodCgpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gZ2V0SGVpZ2h0KHRhcmdldCwgYm9yZGVyQm94U2l6ZSk7XG4gICAgICAgICAgICB9LFxuICAgICAgICB9KTtcbiAgICB9KTtcbn1cbmZ1bmN0aW9uIG5vdGlmeUFsbChlbnRyaWVzKSB7XG4gICAgZW50cmllcy5mb3JFYWNoKG5vdGlmeVRhcmdldCk7XG59XG5mdW5jdGlvbiBjcmVhdGVSZXNpemVPYnNlcnZlcigpIHtcbiAgICBpZiAodHlwZW9mIFJlc2l6ZU9ic2VydmVyID09PSBcInVuZGVmaW5lZFwiKVxuICAgICAgICByZXR1cm47XG4gICAgb2JzZXJ2ZXIgPSBuZXcgUmVzaXplT2JzZXJ2ZXIobm90aWZ5QWxsKTtcbn1cbmZ1bmN0aW9uIHJlc2l6ZUVsZW1lbnQodGFyZ2V0LCBoYW5kbGVyKSB7XG4gICAgaWYgKCFvYnNlcnZlcilcbiAgICAgICAgY3JlYXRlUmVzaXplT2JzZXJ2ZXIoKTtcbiAgICBjb25zdCBlbGVtZW50cyA9IHJlc29sdmVFbGVtZW50cyh0YXJnZXQpO1xuICAgIGVsZW1lbnRzLmZvckVhY2goKGVsZW1lbnQpID0+IHtcbiAgICAgICAgbGV0IGVsZW1lbnRIYW5kbGVycyA9IHJlc2l6ZUhhbmRsZXJzLmdldChlbGVtZW50KTtcbiAgICAgICAgaWYgKCFlbGVtZW50SGFuZGxlcnMpIHtcbiAgICAgICAgICAgIGVsZW1lbnRIYW5kbGVycyA9IG5ldyBTZXQoKTtcbiAgICAgICAgICAgIHJlc2l6ZUhhbmRsZXJzLnNldChlbGVtZW50LCBlbGVtZW50SGFuZGxlcnMpO1xuICAgICAgICB9XG4gICAgICAgIGVsZW1lbnRIYW5kbGVycy5hZGQoaGFuZGxlcik7XG4gICAgICAgIG9ic2VydmVyPy5vYnNlcnZlKGVsZW1lbnQpO1xuICAgIH0pO1xuICAgIHJldHVybiAoKSA9PiB7XG4gICAgICAgIGVsZW1lbnRzLmZvckVhY2goKGVsZW1lbnQpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGVsZW1lbnRIYW5kbGVycyA9IHJlc2l6ZUhhbmRsZXJzLmdldChlbGVtZW50KTtcbiAgICAgICAgICAgIGVsZW1lbnRIYW5kbGVycz8uZGVsZXRlKGhhbmRsZXIpO1xuICAgICAgICAgICAgaWYgKCFlbGVtZW50SGFuZGxlcnM/LnNpemUpIHtcbiAgICAgICAgICAgICAgICBvYnNlcnZlcj8udW5vYnNlcnZlKGVsZW1lbnQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICB9O1xufVxuXG5leHBvcnQgeyByZXNpemVFbGVtZW50IH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1oYW5kbGUtZWxlbWVudC5tanMubWFwXG4iLCJjb25zdCB3aW5kb3dDYWxsYmFja3MgPSBuZXcgU2V0KCk7XG5sZXQgd2luZG93UmVzaXplSGFuZGxlcjtcbmZ1bmN0aW9uIGNyZWF0ZVdpbmRvd1Jlc2l6ZUhhbmRsZXIoKSB7XG4gICAgd2luZG93UmVzaXplSGFuZGxlciA9ICgpID0+IHtcbiAgICAgICAgY29uc3QgaW5mbyA9IHtcbiAgICAgICAgICAgIGdldCB3aWR0aCgpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gd2luZG93LmlubmVyV2lkdGg7XG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAgZ2V0IGhlaWdodCgpIHtcbiAgICAgICAgICAgICAgICByZXR1cm4gd2luZG93LmlubmVySGVpZ2h0O1xuICAgICAgICAgICAgfSxcbiAgICAgICAgfTtcbiAgICAgICAgd2luZG93Q2FsbGJhY2tzLmZvckVhY2goKGNhbGxiYWNrKSA9PiBjYWxsYmFjayhpbmZvKSk7XG4gICAgfTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcihcInJlc2l6ZVwiLCB3aW5kb3dSZXNpemVIYW5kbGVyKTtcbn1cbmZ1bmN0aW9uIHJlc2l6ZVdpbmRvdyhjYWxsYmFjaykge1xuICAgIHdpbmRvd0NhbGxiYWNrcy5hZGQoY2FsbGJhY2spO1xuICAgIGlmICghd2luZG93UmVzaXplSGFuZGxlcilcbiAgICAgICAgY3JlYXRlV2luZG93UmVzaXplSGFuZGxlcigpO1xuICAgIHJldHVybiAoKSA9PiB7XG4gICAgICAgIHdpbmRvd0NhbGxiYWNrcy5kZWxldGUoY2FsbGJhY2spO1xuICAgICAgICBpZiAoIXdpbmRvd0NhbGxiYWNrcy5zaXplICYmXG4gICAgICAgICAgICB0eXBlb2Ygd2luZG93UmVzaXplSGFuZGxlciA9PT0gXCJmdW5jdGlvblwiKSB7XG4gICAgICAgICAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInJlc2l6ZVwiLCB3aW5kb3dSZXNpemVIYW5kbGVyKTtcbiAgICAgICAgICAgIHdpbmRvd1Jlc2l6ZUhhbmRsZXIgPSB1bmRlZmluZWQ7XG4gICAgICAgIH1cbiAgICB9O1xufVxuXG5leHBvcnQgeyByZXNpemVXaW5kb3cgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWhhbmRsZS13aW5kb3cubWpzLm1hcFxuIiwiaW1wb3J0IHsgYWRkVG9TY29wZSB9IGZyb20gJy4uL3Njb3BlL2FjdGl2ZS5tanMnO1xuaW1wb3J0IHsgcmVzaXplRWxlbWVudCB9IGZyb20gJy4vaGFuZGxlLWVsZW1lbnQubWpzJztcbmltcG9ydCB7IHJlc2l6ZVdpbmRvdyB9IGZyb20gJy4vaGFuZGxlLXdpbmRvdy5tanMnO1xuXG5mdW5jdGlvbiByZXNpemUoYSwgYikge1xuICAgIHJldHVybiBhZGRUb1Njb3BlKHR5cGVvZiBhID09PSBcImZ1bmN0aW9uXCIgPyByZXNpemVXaW5kb3coYSkgOiByZXNpemVFbGVtZW50KGEsIGIpKTtcbn1cblxuZXhwb3J0IHsgcmVzaXplIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1pbmRleC5tanMubWFwXG4iLCJpbXBvcnQgeyBjbGFtcCwgcHJvZ3Jlc3MsIHZlbG9jaXR5UGVyU2Vjb25kIH0gZnJvbSAnbW90aW9uLXV0aWxzJztcblxuLyoqXG4gKiBBIHRpbWUgaW4gbWlsbGlzZWNvbmRzLCBiZXlvbmQgd2hpY2ggd2UgY29uc2lkZXIgdGhlIHNjcm9sbCB2ZWxvY2l0eSB0byBiZSAwLlxuICovXG5jb25zdCBtYXhFbGFwc2VkID0gNTA7XG5jb25zdCBjcmVhdGVBeGlzSW5mbyA9ICgpID0+ICh7XG4gICAgY3VycmVudDogMCxcbiAgICBvZmZzZXQ6IFtdLFxuICAgIHByb2dyZXNzOiAwLFxuICAgIHNjcm9sbExlbmd0aDogMCxcbiAgICB0YXJnZXRPZmZzZXQ6IDAsXG4gICAgdGFyZ2V0TGVuZ3RoOiAwLFxuICAgIGNvbnRhaW5lckxlbmd0aDogMCxcbiAgICB2ZWxvY2l0eTogMCxcbn0pO1xuY29uc3QgY3JlYXRlU2Nyb2xsSW5mbyA9ICgpID0+ICh7XG4gICAgdGltZTogMCxcbiAgICB4OiBjcmVhdGVBeGlzSW5mbygpLFxuICAgIHk6IGNyZWF0ZUF4aXNJbmZvKCksXG59KTtcbi8qKlxuICogQWxzbyBpdGVyYXRlZCB3aXRoIGZvci4uLmluIGFzIHRoZSBsaXN0IG9mIGF4ZXMuXG4gKi9cbmNvbnN0IGF4aXNLZXlzID0ge1xuICAgIHg6IHtcbiAgICAgICAgbGVuZ3RoOiBcIldpZHRoXCIsXG4gICAgICAgIHBvc2l0aW9uOiBcIkxlZnRcIixcbiAgICB9LFxuICAgIHk6IHtcbiAgICAgICAgbGVuZ3RoOiBcIkhlaWdodFwiLFxuICAgICAgICBwb3NpdGlvbjogXCJUb3BcIixcbiAgICB9LFxufTtcbmNvbnN0IHN0eWxlcyA9IG5ldyBXZWFrTWFwKCk7XG4vKipcbiAqIFdoZXRoZXIgYW4gYXhpcyBzY3JvbGxzIGZyb20gaXRzIGVuZCwgd2hpY2ggYnJvd3NlcnMgcmVwb3J0IGFzIGEgc2Nyb2xsXG4gKiBwb3NpdGlvbiBydW5uaW5nIGZyb20gMCB0byAtc2Nyb2xsTGVuZ3RoICgjMzM0MCkuIFRoaXMgaXMgcmVhZCBmcm9tIHN0eWxlXG4gKiByYXRoZXIgdGhhbiB0aGUgc2lnbiBvZiB0aGUgc2Nyb2xsIHBvc2l0aW9uLCBhcyBlbGFzdGljIG92ZXJzY3JvbGwgcHVzaGVzXG4gKiB0aGUgcG9zaXRpb24gcGFzdCAwIGluIGVpdGhlciBraW5kIG9mIGF4aXMgKCMzNzkxKS5cbiAqL1xuZnVuY3Rpb24gaXNSZXZlcnNlZChlbGVtZW50LCBheGlzTmFtZSkge1xuICAgIC8qKlxuICAgICAqIFRoZSB2aWV3cG9ydCB0YWtlcyBpdHMgd3JpdGluZyBtb2RlIGFuZCBkaXJlY3Rpb24gZnJvbSA8Ym9keT4sIHdoaWNoXG4gICAgICogbm90IGV2ZXJ5IGJyb3dzZXIgcmVmbGVjdHMgaW4gdGhlIHJvb3QgZWxlbWVudCdzIGNvbXB1dGVkIHN0eWxlLiBJdFxuICAgICAqIGRvZXNuJ3QgYWRvcHQgdGhlIHJvb3QgZWxlbWVudCdzIGZsZXggbGF5b3V0LlxuICAgICAqL1xuICAgIGNvbnN0IGlzUm9vdCA9IGVsZW1lbnQgPT09IGRvY3VtZW50LnNjcm9sbGluZ0VsZW1lbnQ7XG4gICAgY29uc3Qgc291cmNlID0gKGlzUm9vdCAmJiBkb2N1bWVudC5ib2R5KSB8fCBlbGVtZW50O1xuICAgIGxldCBzdHlsZSA9IHN0eWxlcy5nZXQoc291cmNlKTtcbiAgICBpZiAoIXN0eWxlKVxuICAgICAgICBzdHlsZXMuc2V0KHNvdXJjZSwgKHN0eWxlID0gZ2V0Q29tcHV0ZWRTdHlsZShzb3VyY2UpKSk7XG4gICAgY29uc3QgeyB3cml0aW5nTW9kZSwgZmxleERpcmVjdGlvbiB9ID0gc3R5bGU7XG4gICAgY29uc3QgaXNJbmxpbmUgPSAoYXhpc05hbWUgPT09IFwieFwiKSAhPT0gL15bdnNdLy50ZXN0KHdyaXRpbmdNb2RlKTtcbiAgICByZXR1cm4gKChpc0lubGluZVxuICAgICAgICA/IChzdHlsZS5kaXJlY3Rpb24gPT09IFwicnRsXCIpICE9PSAod3JpdGluZ01vZGUgPT09IFwic2lkZXdheXMtbHJcIilcbiAgICAgICAgOiB3cml0aW5nTW9kZS5lbmRzV2l0aChcInJsXCIpKSAhPT1cbiAgICAgICAgLyoqXG4gICAgICAgICAqIEEgcmV2ZXJzZWQgZmxleCBheGlzIGZsaXBzIHRoaXMuIFRoZSBtYWluIGF4aXMgaXMgdGhlIGlubGluZSBheGlzXG4gICAgICAgICAqIHVubGVzcyBmbGV4LWRpcmVjdGlvbiBpcyBhIGNvbHVtbi5cbiAgICAgICAgICovXG4gICAgICAgICghaXNSb290ICYmXG4gICAgICAgICAgICBzdHlsZS5kaXNwbGF5LmluY2x1ZGVzKFwiZmxleFwiKSAmJlxuICAgICAgICAgICAgKGlzSW5saW5lICE9PSAoZmxleERpcmVjdGlvblswXSA9PT0gXCJjXCIpXG4gICAgICAgICAgICAgICAgPyBmbGV4RGlyZWN0aW9uXG4gICAgICAgICAgICAgICAgOiBzdHlsZS5mbGV4V3JhcCkuZW5kc1dpdGgoXCJyZXZlcnNlXCIpKSk7XG59XG5mdW5jdGlvbiB1cGRhdGVBeGlzSW5mbyhlbGVtZW50LCBheGlzTmFtZSwgaW5mbywgdGltZSkge1xuICAgIGNvbnN0IGF4aXMgPSBpbmZvW2F4aXNOYW1lXTtcbiAgICBjb25zdCB7IGxlbmd0aCwgcG9zaXRpb24gfSA9IGF4aXNLZXlzW2F4aXNOYW1lXTtcbiAgICBjb25zdCBwcmV2ID0gYXhpcy5jdXJyZW50O1xuICAgIGNvbnN0IHByZXZUaW1lID0gaW5mby50aW1lO1xuICAgIGNvbnN0IHNjcm9sbFBvc2l0aW9uID0gZWxlbWVudFtgc2Nyb2xsJHtwb3NpdGlvbn1gXTtcbiAgICBheGlzLmN1cnJlbnQgPSBpc1JldmVyc2VkKGVsZW1lbnQsIGF4aXNOYW1lKVxuICAgICAgICA/IC1zY3JvbGxQb3NpdGlvbiB8fCAwIC8vIEF2b2lkIC0wXG4gICAgICAgIDogc2Nyb2xsUG9zaXRpb247XG4gICAgYXhpcy5jb250YWluZXJMZW5ndGggPSBlbGVtZW50W2BjbGllbnQke2xlbmd0aH1gXTtcbiAgICBheGlzLnRhcmdldExlbmd0aCA9IGVsZW1lbnRbYHNjcm9sbCR7bGVuZ3RofWBdO1xuICAgIGF4aXMuc2Nyb2xsTGVuZ3RoID0gYXhpcy50YXJnZXRMZW5ndGggLSBheGlzLmNvbnRhaW5lckxlbmd0aDtcbiAgICBheGlzLm9mZnNldC5sZW5ndGggPSAwO1xuICAgIGF4aXMub2Zmc2V0WzBdID0gMDtcbiAgICBheGlzLm9mZnNldFsxXSA9IGF4aXMuc2Nyb2xsTGVuZ3RoO1xuICAgIGF4aXMucHJvZ3Jlc3MgPSBjbGFtcCgwLCAxLCBwcm9ncmVzcygwLCBheGlzLnNjcm9sbExlbmd0aCwgYXhpcy5jdXJyZW50KSk7XG4gICAgY29uc3QgZWxhcHNlZCA9IHRpbWUgLSBwcmV2VGltZTtcbiAgICBheGlzLnZlbG9jaXR5ID1cbiAgICAgICAgZWxhcHNlZCA+IG1heEVsYXBzZWRcbiAgICAgICAgICAgID8gMFxuICAgICAgICAgICAgOiB2ZWxvY2l0eVBlclNlY29uZChheGlzLmN1cnJlbnQgLSBwcmV2LCBlbGFwc2VkKTtcbn1cbi8qKlxuICogTWVhc3VyZXMgYSBzY3JvbGwgY29udGFpbmVyLiBSdW5zIG9uY2UgcGVyIGNvbnRhaW5lciBwZXIgZnJhbWU7IGV2ZXJ5XG4gKiBoYW5kbGVyIG9uIHRoYXQgY29udGFpbmVyIGRlcml2ZXMgaXRzIGluZm8gZnJvbSB0aGUgcmVzdWx0LlxuICovXG5mdW5jdGlvbiB1cGRhdGVTY3JvbGxJbmZvKGVsZW1lbnQsIGluZm8sIHRpbWUpIHtcbiAgICBmb3IgKGNvbnN0IGF4aXMgaW4gYXhpc0tleXMpIHtcbiAgICAgICAgdXBkYXRlQXhpc0luZm8oZWxlbWVudCwgYXhpcywgaW5mbywgdGltZSk7XG4gICAgfVxuICAgIGluZm8udGltZSA9IHRpbWU7XG59XG5cbmV4cG9ydCB7IGF4aXNLZXlzLCBjcmVhdGVTY3JvbGxJbmZvLCB1cGRhdGVTY3JvbGxJbmZvIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1pbmZvLm1qcy5tYXBcbiIsImNvbnN0IG5hbWVkRWRnZXMgPSB7XG4gICAgc3RhcnQ6IDAsXG4gICAgY2VudGVyOiAwLjUsXG4gICAgZW5kOiAxLFxufTtcbmZ1bmN0aW9uIHJlc29sdmVFZGdlKGVkZ2UsIGxlbmd0aCwgaW5zZXQgPSAwKSB7XG4gICAgbGV0IGRlbHRhID0gMDtcbiAgICAvKipcbiAgICAgKiBJZiB3ZSBoYXZlIHRoaXMgZWRnZSBkZWZpbmVkIGFzIGEgcHJlc2V0LCByZXBsYWNlIHRoZSBkZWZpbml0aW9uXG4gICAgICogd2l0aCB0aGUgbnVtZXJpY2FsIHZhbHVlLlxuICAgICAqL1xuICAgIGlmIChlZGdlIGluIG5hbWVkRWRnZXMpIHtcbiAgICAgICAgZWRnZSA9IG5hbWVkRWRnZXNbZWRnZV07XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEhhbmRsZSB1bml0IHZhbHVlc1xuICAgICAqL1xuICAgIGlmICh0eXBlb2YgZWRnZSA9PT0gXCJzdHJpbmdcIikge1xuICAgICAgICBjb25zdCBhc051bWJlciA9IHBhcnNlRmxvYXQoZWRnZSk7XG4gICAgICAgIGlmIChlZGdlLmVuZHNXaXRoKFwicHhcIikpIHtcbiAgICAgICAgICAgIGRlbHRhID0gYXNOdW1iZXI7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSBpZiAoZWRnZS5lbmRzV2l0aChcIiVcIikpIHtcbiAgICAgICAgICAgIGVkZ2UgPSBhc051bWJlciAvIDEwMDtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIGlmIChlZGdlLmVuZHNXaXRoKFwidndcIikpIHtcbiAgICAgICAgICAgIGRlbHRhID0gKGFzTnVtYmVyIC8gMTAwKSAqIGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5jbGllbnRXaWR0aDtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIGlmIChlZGdlLmVuZHNXaXRoKFwidmhcIikpIHtcbiAgICAgICAgICAgIGRlbHRhID0gKGFzTnVtYmVyIC8gMTAwKSAqIGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5jbGllbnRIZWlnaHQ7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICBlZGdlID0gYXNOdW1iZXI7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogSWYgdGhlIGVkZ2UgaXMgZGVmaW5lZCBhcyBhIG51bWJlciwgaGFuZGxlIGFzIGEgcHJvZ3Jlc3MgdmFsdWUuXG4gICAgICovXG4gICAgaWYgKHR5cGVvZiBlZGdlID09PSBcIm51bWJlclwiKSB7XG4gICAgICAgIGRlbHRhID0gbGVuZ3RoICogZWRnZTtcbiAgICB9XG4gICAgcmV0dXJuIGluc2V0ICsgZGVsdGE7XG59XG5cbmV4cG9ydCB7IG5hbWVkRWRnZXMsIHJlc29sdmVFZGdlIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1lZGdlLm1qcy5tYXBcbiIsImltcG9ydCB7IHJlc29sdmVFZGdlLCBuYW1lZEVkZ2VzIH0gZnJvbSAnLi9lZGdlLm1qcyc7XG5cbmNvbnN0IGRlZmF1bHRPZmZzZXQgPSBbMCwgMF07XG5mdW5jdGlvbiByZXNvbHZlT2Zmc2V0KG9mZnNldCwgY29udGFpbmVyTGVuZ3RoLCB0YXJnZXRMZW5ndGgsIHRhcmdldEluc2V0KSB7XG4gICAgbGV0IG9mZnNldERlZmluaXRpb24gPSBBcnJheS5pc0FycmF5KG9mZnNldCkgPyBvZmZzZXQgOiBkZWZhdWx0T2Zmc2V0O1xuICAgIGxldCB0YXJnZXRQb2ludCA9IDA7XG4gICAgbGV0IGNvbnRhaW5lclBvaW50ID0gMDtcbiAgICBpZiAodHlwZW9mIG9mZnNldCA9PT0gXCJudW1iZXJcIikge1xuICAgICAgICAvKipcbiAgICAgICAgICogSWYgd2UncmUgcHJvdmlkZWQgb2Zmc2V0OiBbMCwgMC41LCAxXSB0aGVuIGVhY2ggbnVtYmVyIHggc2hvdWxkIGJlY29tZVxuICAgICAgICAgKiBbeCwgeF0sIHNvIHdlIGRlZmF1bHQgdG8gdGhlIGJlaGF2aW91ciBvZiBtYXBwaW5nIDAgPT4gMCBvZiBib3RoIHRhcmdldFxuICAgICAgICAgKiBhbmQgY29udGFpbmVyIGV0Yy5cbiAgICAgICAgICovXG4gICAgICAgIG9mZnNldERlZmluaXRpb24gPSBbb2Zmc2V0LCBvZmZzZXRdO1xuICAgIH1cbiAgICBlbHNlIGlmICh0eXBlb2Ygb2Zmc2V0ID09PSBcInN0cmluZ1wiKSB7XG4gICAgICAgIG9mZnNldCA9IG9mZnNldC50cmltKCk7XG4gICAgICAgIGlmIChvZmZzZXQuaW5jbHVkZXMoXCIgXCIpKSB7XG4gICAgICAgICAgICBvZmZzZXREZWZpbml0aW9uID0gb2Zmc2V0LnNwbGl0KFwiIFwiKTtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIC8qKlxuICAgICAgICAgICAgICogSWYgd2UncmUgcHJvdmlkZWQgYSBkZWZpbml0aW9uIGxpa2UgXCIxMDBweFwiIHRoZW4gd2Ugd2FudCB0byBhcHBseVxuICAgICAgICAgICAgICogdGhhdCBvbmx5IHRvIHRoZSB0b3Agb2YgdGhlIHRhcmdldCBwb2ludCwgbGVhdmluZyB0aGUgY29udGFpbmVyIGF0IDAuXG4gICAgICAgICAgICAgKiBXaGVyZWFzIGEgbmFtZWQgb2Zmc2V0IGxpa2UgXCJlbmRcIiBzaG91bGQgYmUgYXBwbGllZCB0byBib3RoLlxuICAgICAgICAgICAgICovXG4gICAgICAgICAgICBvZmZzZXREZWZpbml0aW9uID0gW29mZnNldCwgbmFtZWRFZGdlc1tvZmZzZXRdID8gb2Zmc2V0IDogYDBgXTtcbiAgICAgICAgfVxuICAgIH1cbiAgICB0YXJnZXRQb2ludCA9IHJlc29sdmVFZGdlKG9mZnNldERlZmluaXRpb25bMF0sIHRhcmdldExlbmd0aCwgdGFyZ2V0SW5zZXQpO1xuICAgIGNvbnRhaW5lclBvaW50ID0gcmVzb2x2ZUVkZ2Uob2Zmc2V0RGVmaW5pdGlvblsxXSwgY29udGFpbmVyTGVuZ3RoKTtcbiAgICByZXR1cm4gdGFyZ2V0UG9pbnQgLSBjb250YWluZXJQb2ludDtcbn1cblxuZXhwb3J0IHsgcmVzb2x2ZU9mZnNldCB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9b2Zmc2V0Lm1qcy5tYXBcbiIsImNvbnN0IFNjcm9sbE9mZnNldCA9IHtcbiAgICBBbGw6IFtcbiAgICAgICAgWzAsIDBdLFxuICAgICAgICBbMSwgMV0sXG4gICAgXSxcbn07XG5cbmV4cG9ydCB7IFNjcm9sbE9mZnNldCB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9cHJlc2V0cy5tanMubWFwXG4iLCJpbXBvcnQgeyBjbGFtcCwgcHJvZ3Jlc3MgfSBmcm9tICdtb3Rpb24tdXRpbHMnO1xuaW1wb3J0IHsgYXhpc0tleXMgfSBmcm9tICcuLi9pbmZvLm1qcyc7XG5pbXBvcnQgeyByZXNvbHZlT2Zmc2V0IH0gZnJvbSAnLi9vZmZzZXQubWpzJztcbmltcG9ydCB7IFNjcm9sbE9mZnNldCB9IGZyb20gJy4vcHJlc2V0cy5tanMnO1xuXG4vKipcbiAqIFJlc29sdmVkIG9mZnNldHMgbWFwIHRvIGV2ZW5seSBzcGFjZWQgcHJvZ3Jlc3MgdmFsdWVzLCBzbyBwcm9ncmVzcyBpc1xuICogZGVyaXZlZCBmcm9tIHRoZSBzZWdtZW50IGluZGV4IHJhdGhlciB0aGFuIGJ1aWxkaW5nIGFuIGludGVycG9sYXRvci5cbiAqL1xuZnVuY3Rpb24gb2Zmc2V0c1RvUHJvZ3Jlc3Mob2Zmc2V0cywgdikge1xuICAgIGNvbnN0IG4gPSBvZmZzZXRzLmxlbmd0aCAtIDE7XG4gICAgaWYgKG4gPCAxKVxuICAgICAgICByZXR1cm4gMDtcbiAgICBjb25zdCByZXZlcnNlID0gb2Zmc2V0c1swXSA+IG9mZnNldHNbbl07XG4gICAgY29uc3QgYXQgPSAoaSkgPT4gb2Zmc2V0c1tyZXZlcnNlID8gbiAtIGkgOiBpXTtcbiAgICAvKipcbiAgICAgKiBNYXRjaGVzIGludGVycG9sYXRlKCksIHdoaWNoIGNoZWNrcyBmb3IgYSB6ZXJvLWxlbmd0aCBmaXJzdCByYW5nZVxuICAgICAqIGJlZm9yZSByZXZlcnNpbmcgZGVzY2VuZGluZyBvZmZzZXRzLlxuICAgICAqL1xuICAgIGlmIChvZmZzZXRzWzBdID09PSBvZmZzZXRzWzFdICYmIHYgPCBhdCgwKSlcbiAgICAgICAgcmV0dXJuIHJldmVyc2UgPyAxIDogMDtcbiAgICBsZXQgaSA9IDA7XG4gICAgd2hpbGUgKGkgPCBuIC0gMSAmJiB2ID49IGF0KGkgKyAxKSlcbiAgICAgICAgaSsrO1xuICAgIGNvbnN0IHAgPSAoaSArIHByb2dyZXNzKGF0KGkpLCBhdChpICsgMSksIHYpKSAvIG47XG4gICAgcmV0dXJuIHJldmVyc2UgPyAxIC0gcCA6IHA7XG59XG4vKipcbiAqIFJlc29sdmVzIG9mZnNldHMgb24gYm90aCBheGVzLCBhcyB1c2VTY3JvbGwgcmVwb3J0cyB0aGUgdGFyZ2V0J3MgcHJvZ3Jlc3NcbiAqIG9uIGVhY2ggKCMyNTQ2KS4gYGF4aXNgIG9ubHkgcGlja3Mgd2hpY2ggcHJvZ3Jlc3Mgc2Nyb2xsKCkgcmVwb3J0cy5cbiAqL1xuZnVuY3Rpb24gcmVzb2x2ZU9mZnNldHMoaW5mbywgeyBvZmZzZXQ6IG9mZnNldERlZmluaXRpb24gPSBTY3JvbGxPZmZzZXQuQWxsIH0pIHtcbiAgICBmb3IgKGNvbnN0IGF4aXMgaW4gYXhpc0tleXMpIHtcbiAgICAgICAgY29uc3QgYXhpc0luZm8gPSBpbmZvW2F4aXNdO1xuICAgICAgICAvKipcbiAgICAgICAgICogUmVzZXQgdGhlIGxlbmd0aCBvZiB0aGUgcmVzb2x2ZWQgb2Zmc2V0IGFycmF5IHJhdGhlciB0aGFuIGNyZWF0aW5nIGEgbmV3IG9uZS5cbiAgICAgICAgICovXG4gICAgICAgIGF4aXNJbmZvLm9mZnNldC5sZW5ndGggPSAwO1xuICAgICAgICAvKipcbiAgICAgICAgICogUG9wdWxhdGUgdGhlIG9mZnNldCBhcnJheSBieSByZXNvbHZpbmcgdGhlIHVzZXIncyBvZmZzZXQgZGVmaW5pdGlvbiBpbnRvXG4gICAgICAgICAqIGEgbGlzdCBvZiBwaXhlbCBzY3JvbGwgb2Zmc2V0cy5cbiAgICAgICAgICovXG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgb2Zmc2V0RGVmaW5pdGlvbi5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgYXhpc0luZm8ub2Zmc2V0W2ldID0gcmVzb2x2ZU9mZnNldChvZmZzZXREZWZpbml0aW9uW2ldLCBheGlzSW5mby5jb250YWluZXJMZW5ndGgsIGF4aXNJbmZvLnRhcmdldExlbmd0aCwgYXhpc0luZm8udGFyZ2V0T2Zmc2V0KTtcbiAgICAgICAgfVxuICAgICAgICBheGlzSW5mby5wcm9ncmVzcyA9IGNsYW1wKDAsIDEsIG9mZnNldHNUb1Byb2dyZXNzKGF4aXNJbmZvLm9mZnNldCwgYXhpc0luZm8uY3VycmVudCkpO1xuICAgIH1cbn1cblxuZXhwb3J0IHsgcmVzb2x2ZU9mZnNldHMgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWluZGV4Lm1qcy5tYXBcbiIsImltcG9ydCB7IGlzSFRNTEVsZW1lbnQgfSBmcm9tICdtb3Rpb24tZG9tJztcblxuZnVuY3Rpb24gY2FsY0luc2V0KGVsZW1lbnQsIGNvbnRhaW5lcikge1xuICAgIGNvbnN0IGluc2V0ID0geyB4OiAwLCB5OiAwIH07XG4gICAgbGV0IGN1cnJlbnQgPSBlbGVtZW50O1xuICAgIHdoaWxlIChjdXJyZW50ICYmIGN1cnJlbnQgIT09IGNvbnRhaW5lcikge1xuICAgICAgICBpZiAoaXNIVE1MRWxlbWVudChjdXJyZW50KSkge1xuICAgICAgICAgICAgaW5zZXQueCArPSBjdXJyZW50Lm9mZnNldExlZnQ7XG4gICAgICAgICAgICBpbnNldC55ICs9IGN1cnJlbnQub2Zmc2V0VG9wO1xuICAgICAgICAgICAgY3VycmVudCA9IGN1cnJlbnQub2Zmc2V0UGFyZW50O1xuICAgICAgICB9XG4gICAgICAgIGVsc2UgaWYgKGN1cnJlbnQudGFnTmFtZSA9PT0gXCJzdmdcIikge1xuICAgICAgICAgICAgLyoqXG4gICAgICAgICAgICAgKiBUaGlzIGlzbid0IGFuIGlkZWFsIGFwcHJvYWNoIHRvIG1lYXN1cmluZyB0aGUgb2Zmc2V0IG9mIDxzdmcgLz4gdGFncy5cbiAgICAgICAgICAgICAqIEl0IHdvdWxkIGJlIHByZWZlcmFibGUsIGdpdmVuIHRoZXkgYmVoYXZlIGxpa2UgSFRNTEVsZW1lbnRzIGluIG1vc3Qgd2F5c1xuICAgICAgICAgICAgICogdG8gdXNlIG9mZnNldExlZnQvVG9wLiBCdXQgdGhlc2UgZG9uJ3QgZXhpc3Qgb24gPHN2ZyAvPi4gTGlrZXdpc2Ugd2VcbiAgICAgICAgICAgICAqIGNhbid0IHVzZSAuZ2V0QkJveCgpIGxpa2UgbW9zdCBTVkcgZWxlbWVudHMgYXMgdGhlc2UgcHJvdmlkZSB0aGUgb2Zmc2V0XG4gICAgICAgICAgICAgKiByZWxhdGl2ZSB0byB0aGUgU1ZHIGl0c2VsZiwgd2hpY2ggZm9yIDxzdmcgLz4gaXMgdXN1YWxseSAweDAuXG4gICAgICAgICAgICAgKi9cbiAgICAgICAgICAgIGNvbnN0IHN2Z0JvdW5kaW5nQm94ID0gY3VycmVudC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgICAgIGN1cnJlbnQgPSBjdXJyZW50LnBhcmVudEVsZW1lbnQ7XG4gICAgICAgICAgICBjb25zdCBwYXJlbnRCb3VuZGluZ0JveCA9IGN1cnJlbnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICAgICAgICBpbnNldC54ICs9IHN2Z0JvdW5kaW5nQm94LmxlZnQgLSBwYXJlbnRCb3VuZGluZ0JveC5sZWZ0O1xuICAgICAgICAgICAgaW5zZXQueSArPSBzdmdCb3VuZGluZ0JveC50b3AgLSBwYXJlbnRCb3VuZGluZ0JveC50b3A7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSBpZiAoY3VycmVudCBpbnN0YW5jZW9mIFNWR0dyYXBoaWNzRWxlbWVudCkge1xuICAgICAgICAgICAgY29uc3QgeyB4LCB5IH0gPSBjdXJyZW50LmdldEJCb3goKTtcbiAgICAgICAgICAgIGluc2V0LnggKz0geDtcbiAgICAgICAgICAgIGluc2V0LnkgKz0geTtcbiAgICAgICAgICAgIGxldCBzdmcgPSBudWxsO1xuICAgICAgICAgICAgbGV0IHBhcmVudCA9IGN1cnJlbnQucGFyZW50Tm9kZTtcbiAgICAgICAgICAgIHdoaWxlICghc3ZnKSB7XG4gICAgICAgICAgICAgICAgaWYgKHBhcmVudC50YWdOYW1lID09PSBcInN2Z1wiKSB7XG4gICAgICAgICAgICAgICAgICAgIHN2ZyA9IHBhcmVudDtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgcGFyZW50ID0gY3VycmVudC5wYXJlbnROb2RlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY3VycmVudCA9IHN2ZztcbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJldHVybiBpbnNldDtcbn1cblxuZXhwb3J0IHsgY2FsY0luc2V0IH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1pbnNldC5tanMubWFwXG4iLCJpbXBvcnQgeyB3YXJuT25jZSB9IGZyb20gJ21vdGlvbi11dGlscyc7XG5pbXBvcnQgeyBheGlzS2V5cyB9IGZyb20gJy4vaW5mby5tanMnO1xuaW1wb3J0IHsgcmVzb2x2ZU9mZnNldHMgfSBmcm9tICcuL29mZnNldHMvaW5kZXgubWpzJztcbmltcG9ydCB7IGNhbGNJbnNldCB9IGZyb20gJy4vb2Zmc2V0cy9pbnNldC5tanMnO1xuXG5mdW5jdGlvbiBnZXRUYXJnZXRTaXplKHRhcmdldCkge1xuICAgIHJldHVybiBcImdldEJCb3hcIiBpbiB0YXJnZXQgJiYgdGFyZ2V0LnRhZ05hbWUgIT09IFwic3ZnXCJcbiAgICAgICAgPyB0YXJnZXQuZ2V0QkJveCgpXG4gICAgICAgIDogeyB3aWR0aDogdGFyZ2V0LmNsaWVudFdpZHRoLCBoZWlnaHQ6IHRhcmdldC5jbGllbnRIZWlnaHQgfTtcbn1cbmZ1bmN0aW9uIGNyZWF0ZU9uU2Nyb2xsSGFuZGxlcihjb250YWluZXIsIG9uU2Nyb2xsLCBpbmZvLCBvcHRpb25zID0ge30pIHtcbiAgICBjb25zdCB7IHRhcmdldCB9ID0gb3B0aW9ucztcbiAgICAvKipcbiAgICAgKiBJbiBkZXZlbG9wbWVudCBtb2RlIGVuc3VyZSBzY3JvbGwgY29udGFpbmVycyBhcmVuJ3QgcG9zaXRpb246IHN0YXRpYyBhcyB0aGlzIG1ha2VzXG4gICAgICogaXQgZGlmZmljdWx0IHRvIG1lYXN1cmUgdGhlaXIgcmVsYXRpdmUgcG9zaXRpb25zLiBUaGUgZG9jdW1lbnQgc2Nyb2xsaW5nIGVsZW1lbnRcbiAgICAgKiBpcyBleGVtcHQ6IG9mZnNldFBhcmVudCBtZWFzdXJlbWVudHMgbmF0dXJhbGx5IHJlc29sdmUgcmVsYXRpdmUgdG8gdGhlIGRvY3VtZW50LlxuICAgICAqL1xuICAgIGlmIChwcm9jZXNzLmVudi5OT0RFX0VOViAhPT0gXCJwcm9kdWN0aW9uXCIpIHtcbiAgICAgICAgaWYgKHRhcmdldCAmJlxuICAgICAgICAgICAgdGFyZ2V0ICE9PSBjb250YWluZXIgJiZcbiAgICAgICAgICAgIGNvbnRhaW5lciAhPT0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50ICYmXG4gICAgICAgICAgICBjb250YWluZXIgIT09IGRvY3VtZW50LnNjcm9sbGluZ0VsZW1lbnQgJiZcbiAgICAgICAgICAgIGNvbnRhaW5lciAhPT0gZG9jdW1lbnQuYm9keSkge1xuICAgICAgICAgICAgd2Fybk9uY2UoZ2V0Q29tcHV0ZWRTdHlsZShjb250YWluZXIpLnBvc2l0aW9uICE9PSBcInN0YXRpY1wiLCBcIlBsZWFzZSBlbnN1cmUgdGhhdCB0aGUgY29udGFpbmVyIGhhcyBhIG5vbi1zdGF0aWMgcG9zaXRpb24sIGxpa2UgJ3JlbGF0aXZlJywgJ2ZpeGVkJywgb3IgJ2Fic29sdXRlJyB0byBlbnN1cmUgc2Nyb2xsIG9mZnNldCBpcyBjYWxjdWxhdGVkIGNvcnJlY3RseS5cIik7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogSGFuZGxlcnMgd2l0aG91dCBhIHRhcmdldCBvciBvZmZzZXQgYXJlIG5vdGlmaWVkIHdpdGggdGhlIGNvbnRhaW5lcidzXG4gICAgICogc2hhcmVkIGluZm8gb2JqZWN0LCBzbyB0aGV5IG1lYXN1cmUgbm90aGluZyB0aGVtc2VsdmVzLlxuICAgICAqL1xuICAgIGNvbnN0IG5lZWRzT3duSW5mbyA9IHRhcmdldCB8fCBvcHRpb25zLm9mZnNldDtcbiAgICByZXR1cm4ge1xuICAgICAgICBtZWFzdXJlOiAoY29udGFpbmVySW5mbykgPT4ge1xuICAgICAgICAgICAgaWYgKCFuZWVkc093bkluZm8pXG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgaW5mby50aW1lID0gY29udGFpbmVySW5mby50aW1lO1xuICAgICAgICAgICAgZm9yIChjb25zdCBrZXkgaW4gYXhpc0tleXMpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBheGlzID0ga2V5O1xuICAgICAgICAgICAgICAgIGNvbnN0IHsgb2Zmc2V0IH0gPSBpbmZvW2F4aXNdO1xuICAgICAgICAgICAgICAgIE9iamVjdC5hc3NpZ24oaW5mb1theGlzXSwgY29udGFpbmVySW5mb1theGlzXSk7XG4gICAgICAgICAgICAgICAgaW5mb1theGlzXS5vZmZzZXQgPSBvZmZzZXQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAodGFyZ2V0ICYmIHRhcmdldCAhPT0gY29udGFpbmVyKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgaW5zZXQgPSBjYWxjSW5zZXQodGFyZ2V0LCBjb250YWluZXIpO1xuICAgICAgICAgICAgICAgIGNvbnN0IHNpemUgPSBnZXRUYXJnZXRTaXplKHRhcmdldCk7XG4gICAgICAgICAgICAgICAgaW5mby54LnRhcmdldE9mZnNldCA9IGluc2V0Lng7XG4gICAgICAgICAgICAgICAgaW5mby55LnRhcmdldE9mZnNldCA9IGluc2V0Lnk7XG4gICAgICAgICAgICAgICAgaW5mby54LnRhcmdldExlbmd0aCA9IHNpemUud2lkdGg7XG4gICAgICAgICAgICAgICAgaW5mby55LnRhcmdldExlbmd0aCA9IHNpemUuaGVpZ2h0O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmVzb2x2ZU9mZnNldHMoaW5mbywgb3B0aW9ucyk7XG4gICAgICAgIH0sXG4gICAgICAgIG5vdGlmeTogKGNvbnRhaW5lckluZm8pID0+IG9uU2Nyb2xsKG5lZWRzT3duSW5mbyA/IGluZm8gOiBjb250YWluZXJJbmZvKSxcbiAgICB9O1xufVxuXG5leHBvcnQgeyBjcmVhdGVPblNjcm9sbEhhbmRsZXIgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPW9uLXNjcm9sbC1oYW5kbGVyLm1qcy5tYXBcbiIsImltcG9ydCB7IHJlc2l6ZSwgZnJhbWUsIGNhbmNlbEZyYW1lLCBmcmFtZURhdGEgfSBmcm9tICdtb3Rpb24tZG9tJztcbmltcG9ydCB7IG5vb3AgfSBmcm9tICdtb3Rpb24tdXRpbHMnO1xuaW1wb3J0IHsgY3JlYXRlU2Nyb2xsSW5mbywgdXBkYXRlU2Nyb2xsSW5mbyB9IGZyb20gJy4vaW5mby5tanMnO1xuaW1wb3J0IHsgY3JlYXRlT25TY3JvbGxIYW5kbGVyIH0gZnJvbSAnLi9vbi1zY3JvbGwtaGFuZGxlci5tanMnO1xuXG5jb25zdCBzY3JvbGxMaXN0ZW5lcnMgPSBuZXcgV2Vha01hcCgpO1xuY29uc3QgcmVzaXplTGlzdGVuZXJzID0gbmV3IFdlYWtNYXAoKTtcbmNvbnN0IG9uU2Nyb2xsSGFuZGxlcnMgPSBuZXcgV2Vha01hcCgpO1xuY29uc3QgZGltZW5zaW9uQ2hlY2tQcm9jZXNzZXMgPSBuZXcgV2Vha01hcCgpO1xuY29uc3QgZ2V0RXZlbnRUYXJnZXQgPSAoZWxlbWVudCkgPT4gZWxlbWVudCA9PT0gZG9jdW1lbnQuc2Nyb2xsaW5nRWxlbWVudCA/IHdpbmRvdyA6IGVsZW1lbnQ7XG5mdW5jdGlvbiBzY3JvbGxJbmZvKG9uU2Nyb2xsLCB7IGNvbnRhaW5lciA9IGRvY3VtZW50LnNjcm9sbGluZ0VsZW1lbnQsIHRyYWNrQ29udGVudFNpemUgPSBmYWxzZSwgLi4ub3B0aW9ucyB9ID0ge30pIHtcbiAgICBpZiAoIWNvbnRhaW5lcilcbiAgICAgICAgcmV0dXJuIG5vb3A7XG4gICAgbGV0IGNvbnRhaW5lckhhbmRsZXJzID0gb25TY3JvbGxIYW5kbGVycy5nZXQoY29udGFpbmVyKTtcbiAgICAvKipcbiAgICAgKiBHZXQgdGhlIG9uU2Nyb2xsIGhhbmRsZXJzIGZvciB0aGlzIGNvbnRhaW5lci5cbiAgICAgKiBJZiBvbmUgaXNuJ3QgZm91bmQsIGNyZWF0ZSBhIG5ldyBvbmUuXG4gICAgICovXG4gICAgaWYgKCFjb250YWluZXJIYW5kbGVycykge1xuICAgICAgICBjb250YWluZXJIYW5kbGVycyA9IG5ldyBTZXQoKTtcbiAgICAgICAgb25TY3JvbGxIYW5kbGVycy5zZXQoY29udGFpbmVyLCBjb250YWluZXJIYW5kbGVycyk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIENyZWF0ZSBhIG5ldyBvblNjcm9sbCBoYW5kbGVyIGZvciB0aGUgcHJvdmlkZWQgY2FsbGJhY2suXG4gICAgICovXG4gICAgY29uc3QgaW5mbyA9IGNyZWF0ZVNjcm9sbEluZm8oKTtcbiAgICBjb25zdCBjb250YWluZXJIYW5kbGVyID0gY3JlYXRlT25TY3JvbGxIYW5kbGVyKGNvbnRhaW5lciwgb25TY3JvbGwsIGluZm8sIG9wdGlvbnMpO1xuICAgIGNvbnRhaW5lckhhbmRsZXJzLmFkZChjb250YWluZXJIYW5kbGVyKTtcbiAgICAvKipcbiAgICAgKiBDaGVjayBpZiB0aGVyZSdzIGEgc2Nyb2xsIGV2ZW50IGxpc3RlbmVyIGZvciB0aGlzIGNvbnRhaW5lci5cbiAgICAgKiBJZiBub3QsIGNyZWF0ZSBvbmUuXG4gICAgICovXG4gICAgaWYgKCFzY3JvbGxMaXN0ZW5lcnMuaGFzKGNvbnRhaW5lcikpIHtcbiAgICAgICAgY29uc3QgY29udGFpbmVySW5mbyA9IGNyZWF0ZVNjcm9sbEluZm8oKTtcbiAgICAgICAgY29uc3QgbWVhc3VyZUFsbCA9ICgpID0+IHtcbiAgICAgICAgICAgIHVwZGF0ZVNjcm9sbEluZm8oY29udGFpbmVyLCBjb250YWluZXJJbmZvLCBmcmFtZURhdGEudGltZXN0YW1wKTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgaGFuZGxlciBvZiBjb250YWluZXJIYW5kbGVycykge1xuICAgICAgICAgICAgICAgIGhhbmRsZXIubWVhc3VyZShjb250YWluZXJJbmZvKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGZyYW1lLnByZVVwZGF0ZShub3RpZnlBbGwpO1xuICAgICAgICB9O1xuICAgICAgICBjb25zdCBub3RpZnlBbGwgPSAoKSA9PiB7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGhhbmRsZXIgb2YgY29udGFpbmVySGFuZGxlcnMpIHtcbiAgICAgICAgICAgICAgICBoYW5kbGVyLm5vdGlmeShjb250YWluZXJJbmZvKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgICAgY29uc3QgbGlzdGVuZXIgPSAoKSA9PiBmcmFtZS5yZWFkKG1lYXN1cmVBbGwpO1xuICAgICAgICBzY3JvbGxMaXN0ZW5lcnMuc2V0KGNvbnRhaW5lciwgbGlzdGVuZXIpO1xuICAgICAgICBjb25zdCB0YXJnZXQgPSBnZXRFdmVudFRhcmdldChjb250YWluZXIpO1xuICAgICAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcihcInJlc2l6ZVwiLCBsaXN0ZW5lcik7XG4gICAgICAgIGlmIChjb250YWluZXIgIT09IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudCkge1xuICAgICAgICAgICAgcmVzaXplTGlzdGVuZXJzLnNldChjb250YWluZXIsIHJlc2l6ZShjb250YWluZXIsIGxpc3RlbmVyKSk7XG4gICAgICAgIH1cbiAgICAgICAgdGFyZ2V0LmFkZEV2ZW50TGlzdGVuZXIoXCJzY3JvbGxcIiwgbGlzdGVuZXIpO1xuICAgICAgICBsaXN0ZW5lcigpO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBFbmFibGUgY29udGVudCBzaXplIHRyYWNraW5nIGlmIHJlcXVlc3RlZCBhbmQgbm90IGFscmVhZHkgZW5hYmxlZC5cbiAgICAgKi9cbiAgICBpZiAodHJhY2tDb250ZW50U2l6ZSAmJiAhZGltZW5zaW9uQ2hlY2tQcm9jZXNzZXMuaGFzKGNvbnRhaW5lcikpIHtcbiAgICAgICAgY29uc3QgbGlzdGVuZXIgPSBzY3JvbGxMaXN0ZW5lcnMuZ2V0KGNvbnRhaW5lcik7XG4gICAgICAgIC8vIFN0b3JlIGluaXRpYWwgc2Nyb2xsIGRpbWVuc2lvbnMgKG9iamVjdCBpcyByZXVzZWQgdG8gYXZvaWQgYWxsb2NhdGlvbilcbiAgICAgICAgY29uc3Qgc2l6ZSA9IHtcbiAgICAgICAgICAgIHdpZHRoOiBjb250YWluZXIuc2Nyb2xsV2lkdGgsXG4gICAgICAgICAgICBoZWlnaHQ6IGNvbnRhaW5lci5zY3JvbGxIZWlnaHQsXG4gICAgICAgIH07XG4gICAgICAgIC8vIEFkZCBmcmFtZS1iYXNlZCBzY3JvbGwgZGltZW5zaW9uIGNoZWNraW5nIHRvIGRldGVjdCBjb250ZW50IGNoYW5nZXNcbiAgICAgICAgY29uc3QgY2hlY2tTY3JvbGxEaW1lbnNpb25zID0gKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgbmV3V2lkdGggPSBjb250YWluZXIuc2Nyb2xsV2lkdGg7XG4gICAgICAgICAgICBjb25zdCBuZXdIZWlnaHQgPSBjb250YWluZXIuc2Nyb2xsSGVpZ2h0O1xuICAgICAgICAgICAgaWYgKHNpemUud2lkdGggIT09IG5ld1dpZHRoIHx8IHNpemUuaGVpZ2h0ICE9PSBuZXdIZWlnaHQpIHtcbiAgICAgICAgICAgICAgICBsaXN0ZW5lcigpO1xuICAgICAgICAgICAgICAgIHNpemUud2lkdGggPSBuZXdXaWR0aDtcbiAgICAgICAgICAgICAgICBzaXplLmhlaWdodCA9IG5ld0hlaWdodDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgICAgLy8gU2NoZWR1bGUgd2l0aCBrZWVwQWxpdmU9dHJ1ZSB0byBydW4gZXZlcnkgZnJhbWVcbiAgICAgICAgY29uc3QgZGltZW5zaW9uQ2hlY2tQcm9jZXNzID0gZnJhbWUucmVhZChjaGVja1Njcm9sbERpbWVuc2lvbnMsIHRydWUpO1xuICAgICAgICBkaW1lbnNpb25DaGVja1Byb2Nlc3Nlcy5zZXQoY29udGFpbmVyLCBkaW1lbnNpb25DaGVja1Byb2Nlc3MpO1xuICAgIH1cbiAgICBjb25zdCBsaXN0ZW5lciA9IHNjcm9sbExpc3RlbmVycy5nZXQoY29udGFpbmVyKTtcbiAgICBmcmFtZS5yZWFkKGxpc3RlbmVyLCBmYWxzZSwgdHJ1ZSk7XG4gICAgcmV0dXJuICgpID0+IHtcbiAgICAgICAgY2FuY2VsRnJhbWUobGlzdGVuZXIpO1xuICAgICAgICAvKipcbiAgICAgICAgICogQ2hlY2sgaWYgd2UgZXZlbiBoYXZlIGFueSBoYW5kbGVycyBmb3IgdGhpcyBjb250YWluZXIuXG4gICAgICAgICAqL1xuICAgICAgICBjb25zdCBjdXJyZW50SGFuZGxlcnMgPSBvblNjcm9sbEhhbmRsZXJzLmdldChjb250YWluZXIpO1xuICAgICAgICBpZiAoIWN1cnJlbnRIYW5kbGVycylcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgY3VycmVudEhhbmRsZXJzLmRlbGV0ZShjb250YWluZXJIYW5kbGVyKTtcbiAgICAgICAgaWYgKGN1cnJlbnRIYW5kbGVycy5zaXplKVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAvKipcbiAgICAgICAgICogSWYgbm8gbW9yZSBoYW5kbGVycywgcmVtb3ZlIHRoZSBzY3JvbGwgbGlzdGVuZXIgdG9vLiBUaGUgaGFuZGxlclxuICAgICAgICAgKiBzZXQgZ29lcyB3aXRoIGl0LCBhcyBhIG1lYXN1cmUgc3RpbGwgcXVldWVkIGZyb20gdGhpcyBsaXN0ZW5lclxuICAgICAgICAgKiB3b3VsZCBvdGhlcndpc2Ugbm90aWZ5IGhhbmRsZXJzIGFkZGVkIGJ5IGEgbGF0ZXIgc2Nyb2xsSW5mbyBjYWxsLlxuICAgICAgICAgKi9cbiAgICAgICAgb25TY3JvbGxIYW5kbGVycy5kZWxldGUoY29udGFpbmVyKTtcbiAgICAgICAgY29uc3Qgc2Nyb2xsTGlzdGVuZXIgPSBzY3JvbGxMaXN0ZW5lcnMuZ2V0KGNvbnRhaW5lcik7XG4gICAgICAgIHNjcm9sbExpc3RlbmVycy5kZWxldGUoY29udGFpbmVyKTtcbiAgICAgICAgaWYgKHNjcm9sbExpc3RlbmVyKSB7XG4gICAgICAgICAgICBnZXRFdmVudFRhcmdldChjb250YWluZXIpLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJzY3JvbGxcIiwgc2Nyb2xsTGlzdGVuZXIpO1xuICAgICAgICAgICAgcmVzaXplTGlzdGVuZXJzLmdldChjb250YWluZXIpPy4oKTtcbiAgICAgICAgICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKFwicmVzaXplXCIsIHNjcm9sbExpc3RlbmVyKTtcbiAgICAgICAgfVxuICAgICAgICAvLyBDbGVhbiB1cCBzY3JvbGwgZGltZW5zaW9uIGNoZWNraW5nXG4gICAgICAgIGNvbnN0IGRpbWVuc2lvbkNoZWNrUHJvY2VzcyA9IGRpbWVuc2lvbkNoZWNrUHJvY2Vzc2VzLmdldChjb250YWluZXIpO1xuICAgICAgICBpZiAoZGltZW5zaW9uQ2hlY2tQcm9jZXNzKSB7XG4gICAgICAgICAgICBjYW5jZWxGcmFtZShkaW1lbnNpb25DaGVja1Byb2Nlc3MpO1xuICAgICAgICAgICAgZGltZW5zaW9uQ2hlY2tQcm9jZXNzZXMuZGVsZXRlKGNvbnRhaW5lcik7XG4gICAgICAgIH1cbiAgICB9O1xufVxuXG5leHBvcnQgeyBzY3JvbGxJbmZvIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD10cmFjay5tanMubWFwXG4iLCJpbXBvcnQgeyBzdXBwb3J0c1ZpZXdUaW1lbGluZSwgc3VwcG9ydHNTY3JvbGxUaW1lbGluZSB9IGZyb20gJ21vdGlvbi1kb20nO1xuXG5mdW5jdGlvbiBjYW5Vc2VOYXRpdmVUaW1lbGluZSh0YXJnZXQpIHtcbiAgICBpZiAodHlwZW9mIHdpbmRvdyA9PT0gXCJ1bmRlZmluZWRcIilcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIHJldHVybiB0YXJnZXQgPyBzdXBwb3J0c1ZpZXdUaW1lbGluZSgpIDogc3VwcG9ydHNTY3JvbGxUaW1lbGluZSgpO1xufVxuXG5leHBvcnQgeyBjYW5Vc2VOYXRpdmVUaW1lbGluZSB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9Y2FuLXVzZS1uYXRpdmUtdGltZWxpbmUubWpzLm1hcFxuIiwiY29uc3QgdGltZWxpbmVDYWNoZSA9IG5ldyBNYXAoKTtcbi8qKlxuICogTmF0aXZlIHRpbWVsaW5lcyBhcmUgb25seSBhdHRhY2hlZCB0byBXQUFQSSBhbmltYXRpb25zLiBPZmZzZXRzIGFyZVxuICogYXBwbGllZCB0byBlYWNoIGFuaW1hdGlvbiBhcyBhIHJhbmdlLCBzbyBhIHRpbWVsaW5lIGlzIHNoYXJlZCBieSBldmVyeVxuICogb2Zmc2V0LlxuICovXG5mdW5jdGlvbiBnZXRUaW1lbGluZSh7IGNvbnRhaW5lciwgdGFyZ2V0LCBheGlzLCB9KSB7XG4gICAgbGV0IGNvbnRhaW5lckNhY2hlID0gdGltZWxpbmVDYWNoZS5nZXQoY29udGFpbmVyKTtcbiAgICBpZiAoIWNvbnRhaW5lckNhY2hlKSB7XG4gICAgICAgIGNvbnRhaW5lckNhY2hlID0gbmV3IE1hcCgpO1xuICAgICAgICB0aW1lbGluZUNhY2hlLnNldChjb250YWluZXIsIGNvbnRhaW5lckNhY2hlKTtcbiAgICB9XG4gICAgY29uc3QgdGFyZ2V0S2V5ID0gdGFyZ2V0ID8/IFwic2VsZlwiO1xuICAgIGxldCB0YXJnZXRDYWNoZSA9IGNvbnRhaW5lckNhY2hlLmdldCh0YXJnZXRLZXkpO1xuICAgIGlmICghdGFyZ2V0Q2FjaGUpIHtcbiAgICAgICAgdGFyZ2V0Q2FjaGUgPSB7fTtcbiAgICAgICAgY29udGFpbmVyQ2FjaGUuc2V0KHRhcmdldEtleSwgdGFyZ2V0Q2FjaGUpO1xuICAgIH1cbiAgICByZXR1cm4gKHRhcmdldENhY2hlW2F4aXNdIHx8ICh0YXJnZXRDYWNoZVtheGlzXSA9IHRhcmdldFxuICAgICAgICA/IG5ldyBWaWV3VGltZWxpbmUoeyBzdWJqZWN0OiB0YXJnZXQsIGF4aXMgfSlcbiAgICAgICAgOiBuZXcgU2Nyb2xsVGltZWxpbmUoeyBzb3VyY2U6IGNvbnRhaW5lciwgYXhpcyB9KSkpO1xufVxuXG5leHBvcnQgeyBnZXRUaW1lbGluZSB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9Z2V0LXRpbWVsaW5lLm1qcy5tYXBcbiIsImltcG9ydCB7IHJlc29sdmVPZmZzZXQgfSBmcm9tICcuLi9vZmZzZXRzL29mZnNldC5tanMnO1xuaW1wb3J0IHsgU2Nyb2xsT2Zmc2V0IH0gZnJvbSAnLi4vb2Zmc2V0cy9wcmVzZXRzLm1qcyc7XG5cbi8qKlxuICogUmVzb2x2ZWQgb2Zmc2V0cyBhcmUgbGluZWFyIGluIHRoZSB0YXJnZXQgYW5kIGNvbnRhaW5lciBsZW5ndGhzLCBzb1xuICogcHJvYmluZyB0aGVtIGdpdmVzIFt0YXJnZXQgcHJvZ3Jlc3MsIGNvbnRhaW5lciBwcm9ncmVzcywgcGl4ZWxzXS5cbiAqIHZ3L3ZoIGNhbiByZXNvbHZlIHRvIDBweCwgc28gdGhleSdyZSByZWplY3RlZCB1cCBmcm9udC5cbiAqL1xuY29uc3QgdG9JbnRlcnNlY3Rpb24gPSAobykgPT4ge1xuICAgIGlmICgvdi91LnRlc3QobykpXG4gICAgICAgIHJldHVybiBbXTtcbiAgICBjb25zdCBweCA9IHJlc29sdmVPZmZzZXQobywgMCwgMCwgMCk7XG4gICAgcmV0dXJuIFtyZXNvbHZlT2Zmc2V0KG8sIDAsIDEsIDApIC0gcHgsIHB4IC0gcmVzb2x2ZU9mZnNldChvLCAxLCAwLCAwKSwgcHhdO1xufTtcbmNvbnN0IHRvUmFuZ2UgPSAoW3QsIGMsIHB4XSkgPT4gIXB4ICYmXG4gICAgKGMgPT09IDAgfHwgYyA9PT0gMSkgJiZcbiAgICBgJHtjID8gXCJlbnRyeVwiIDogXCJleGl0XCJ9LWNyb3NzaW5nICR7dCAqIDEwMH0lYDtcbi8qKlxuICogTWFwcyBhbiBvZmZzZXQgdG8gYW4gZXF1aXZhbGVudCBWaWV3VGltZWxpbmUgcmFuZ2UuIFJldHVybnMgdW5kZWZpbmVkIHdoZW5cbiAqIHRoZXJlIGlzbid0IG9uZSwgd2hpY2ggc2lnbmFscyB0aGUgY2FsbGVyIHRvIGZhbGwgYmFjayB0byBKUy1iYXNlZCBzY3JvbGxcbiAqIHRyYWNraW5nLlxuICovXG5mdW5jdGlvbiBvZmZzZXRUb1ZpZXdUaW1lbGluZVJhbmdlKG9mZnNldCA9IFNjcm9sbE9mZnNldC5BbGwpIHtcbiAgICBpZiAob2Zmc2V0Lmxlbmd0aCAhPT0gMilcbiAgICAgICAgcmV0dXJuO1xuICAgIGNvbnN0IFtzdGFydCwgZW5kXSA9IG9mZnNldC5tYXAodG9JbnRlcnNlY3Rpb24pO1xuICAgIGNvbnN0IHBvaW50cyA9IFt0b1JhbmdlKHN0YXJ0KSwgdG9SYW5nZShlbmQpXTtcbiAgICBjb25zdCBhID0gZW5kWzBdIC0gc3RhcnRbMF07XG4gICAgY29uc3QgYiA9IHN0YXJ0WzFdIC0gZW5kWzFdO1xuICAgIGlmIChwb2ludHNbMF0gJiYgcG9pbnRzWzFdICYmIChhIHx8IGIpKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBwb2ludHM6IHBvaW50cyxcbiAgICAgICAgICAgIGEsXG4gICAgICAgICAgICBiLFxuICAgICAgICAgICAgY292ZXI6ICFzdGFydFswXSAmJiBhID09PSAxICYmIGIgPT09IDEsXG4gICAgICAgIH07XG4gICAgfVxufVxuXG5leHBvcnQgeyBvZmZzZXRUb1ZpZXdUaW1lbGluZVJhbmdlIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1vZmZzZXQtdG8tcmFuZ2UubWpzLm1hcFxuIiwiaW1wb3J0IHsgcmVzaXplIH0gZnJvbSAnbW90aW9uLWRvbSc7XG5pbXBvcnQgeyBzY3JvbGxJbmZvIH0gZnJvbSAnLi90cmFjay5tanMnO1xuaW1wb3J0IHsgY2FuVXNlTmF0aXZlVGltZWxpbmUgfSBmcm9tICcuL3V0aWxzL2Nhbi11c2UtbmF0aXZlLXRpbWVsaW5lLm1qcyc7XG5pbXBvcnQgeyBnZXRUaW1lbGluZSB9IGZyb20gJy4vdXRpbHMvZ2V0LXRpbWVsaW5lLm1qcyc7XG5pbXBvcnQgeyBvZmZzZXRUb1ZpZXdUaW1lbGluZVJhbmdlIH0gZnJvbSAnLi91dGlscy9vZmZzZXQtdG8tcmFuZ2UubWpzJztcblxuZnVuY3Rpb24gYXR0YWNoVG9BbmltYXRpb24oYW5pbWF0aW9uLCBvcHRpb25zKSB7XG4gICAgY29uc3QgeyB0YXJnZXQsIGNvbnRhaW5lciwgYXhpcyB9ID0gb3B0aW9ucztcbiAgICBjb25zdCByYW5nZSA9IHRhcmdldCAmJiBvZmZzZXRUb1ZpZXdUaW1lbGluZVJhbmdlKG9wdGlvbnMub2Zmc2V0KTtcbiAgICAvKipcbiAgICAgKiBVc2UgbmF0aXZlIHRpbWVsaW5lIHdoZW46XG4gICAgICogLSBObyB0YXJnZXQgYW5kIG5vIG9mZnNldDogU2Nyb2xsVGltZWxpbmVcbiAgICAgKiAtIFRhcmdldCB3aXRoIG1hcHBhYmxlIG9mZnNldDogVmlld1RpbWVsaW5lIHdpdGggbmFtZWQgcmFuZ2VcbiAgICAgKiAtIE90aGVyd2lzZTogZmFsbCBiYWNrIHRvIEpTIG9ic2VydmUuIEEgU2Nyb2xsVGltZWxpbmUgaGFzIG5vIG9mZnNldCxcbiAgICAgKiAgIHNvIHBhZ2Ugb2Zmc2V0cyBhcmUgYXBwbGllZCBieSB0aGUgSlMgdGltZWxpbmUuXG4gICAgICovXG4gICAgY29uc3QgbmF0aXZlID0gY2FuVXNlTmF0aXZlVGltZWxpbmUodGFyZ2V0KSAmJiAodGFyZ2V0ID8gISFyYW5nZSA6ICFvcHRpb25zLm9mZnNldCk7XG4gICAgY29uc3QgYW5pbWF0aW9ucyA9IG5ldyBNYXAoKTtcbiAgICBjb25zdCBvYnNlcnZlZCA9IG5ldyBTZXQoKTtcbiAgICBsZXQgc3RvcE9ic2VydmluZztcbiAgICBsZXQgcmV2ZXJzZSA9IGZhbHNlO1xuICAgIC8qKlxuICAgICAqIFdoZW4gYW4gb2Zmc2V0J3Mgc2Vjb25kIHBvaW50IGNvbWVzIGZpcnN0LCBpdHMgcmFuZ2UgaXMgc3dhcHBlZCBhbmRcbiAgICAgKiB0aGUgYW5pbWF0aW9uIHBsYXllZCBiYWNrd2FyZHMuIFRoZSByYW5nZSBpcyBzZXQgYWZ0ZXIgdGhlIGRpcmVjdGlvbixcbiAgICAgKiBhcyB0aGF0J3Mgd2hhdCByZWFsaWducyBhIHJ1bm5pbmcgYW5pbWF0aW9uIHdpdGggaXRzIHRpbWVsaW5lLiBDaHJvbWVcbiAgICAgKiBza2lwcyB0aGF0IHJlYWxpZ25tZW50IHdoZW4gdGhlIHJhbmdlIGNoYW5nZXMgaW4gdGhlIGZyYW1lIHRoZVxuICAgICAqIGFuaW1hdGlvbiBzdGFydHMsIGxlYXZpbmcgaXQgb2Zmc2V0IGZvciBnb29kLCBzbyBpdCdzIHJlcGxheWVkIHRvby5cbiAgICAgKi9cbiAgICBjb25zdCBhcHBseSA9IChkaXJlY3Rpb24sIHdhYXBpKSA9PiB7XG4gICAgICAgIGNvbnN0IFtzdGFydCwgZW5kXSA9IHJhbmdlLnBvaW50cztcbiAgICAgICAgd2FhcGkuZWZmZWN0LnVwZGF0ZVRpbWluZyh7XG4gICAgICAgICAgICBkaXJlY3Rpb246IHJldmVyc2VcbiAgICAgICAgICAgICAgICA/IGRpcmVjdGlvbiA9PT0gXCJub3JtYWxcIlxuICAgICAgICAgICAgICAgICAgICA/IFwicmV2ZXJzZVwiXG4gICAgICAgICAgICAgICAgICAgIDogXCJhbHRlcm5hdGUtcmV2ZXJzZVwiXG4gICAgICAgICAgICAgICAgOiBkaXJlY3Rpb24sXG4gICAgICAgIH0pO1xuICAgICAgICBPYmplY3QuYXNzaWduKHdhYXBpLCB7XG4gICAgICAgICAgICByYW5nZVN0YXJ0OiByZXZlcnNlID8gZW5kIDogc3RhcnQsXG4gICAgICAgICAgICByYW5nZUVuZDogcmV2ZXJzZSA/IHN0YXJ0IDogZW5kLFxuICAgICAgICB9KTtcbiAgICAgICAgd2FhcGkucGxheSgpO1xuICAgIH07XG4gICAgY29uc3Qgc3RvcHMgPSBbXG4gICAgICAgIGFuaW1hdGlvbi5hdHRhY2hUaW1lbGluZSh7XG4gICAgICAgICAgICAvKipcbiAgICAgICAgICAgICAqIFJlYWQgb25seSBieSBXQUFQSSBhbmltYXRpb25zLCBzbyB2YWx1ZXMgZHJpdmVuIGZyb20gSlMgZG9uJ3RcbiAgICAgICAgICAgICAqIGNyZWF0ZSBhIG5hdGl2ZSB0aW1lbGluZSB0aGV5IHdvbid0IHVzZS5cbiAgICAgICAgICAgICAqL1xuICAgICAgICAgICAgZ2V0IHRpbWVsaW5lKCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBuYXRpdmUgPyBnZXRUaW1lbGluZShvcHRpb25zKSA6IHVuZGVmaW5lZDtcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBvbkF0dGFjaDogcmFuZ2UgJiZcbiAgICAgICAgICAgICAgICAoKHdhYXBpKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGRpcmVjdGlvbiA9IHdhYXBpLmVmZmVjdC5nZXRUaW1pbmcoKS5kaXJlY3Rpb247XG4gICAgICAgICAgICAgICAgICAgIGFuaW1hdGlvbnMuc2V0KHdhYXBpLCBkaXJlY3Rpb24pO1xuICAgICAgICAgICAgICAgICAgICBhcHBseShkaXJlY3Rpb24sIHdhYXBpKTtcbiAgICAgICAgICAgICAgICB9KSxcbiAgICAgICAgICAgIC8qKlxuICAgICAgICAgICAgICogVmFsdWVzIGRyaXZlbiBmcm9tIEpTIGFsbCB0cmFjayB0aGUgb2Zmc2V0IHdpdGggc2Nyb2xsSW5mbyxcbiAgICAgICAgICAgICAqIHdoaWNoIG1lYXN1cmVzIG9uY2UgcGVyIGZyYW1lIGZvciBhbGwgb2YgdGhlbS5cbiAgICAgICAgICAgICAqL1xuICAgICAgICAgICAgb2JzZXJ2ZTogKHZhbHVlQW5pbWF0aW9uKSA9PiB7XG4gICAgICAgICAgICAgICAgdmFsdWVBbmltYXRpb24ucGF1c2UoKTtcbiAgICAgICAgICAgICAgICBvYnNlcnZlZC5hZGQodmFsdWVBbmltYXRpb24pO1xuICAgICAgICAgICAgICAgIHN0b3BPYnNlcnZpbmcgfHwgKHN0b3BPYnNlcnZpbmcgPSBzY3JvbGxJbmZvKChpbmZvKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIG9ic2VydmVkLmZvckVhY2goKG9ic2VydmVkQW5pbWF0aW9uKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgICBvYnNlcnZlZEFuaW1hdGlvbi50aW1lID1cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBvYnNlcnZlZEFuaW1hdGlvbi5pdGVyYXRpb25EdXJhdGlvbiAqXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGluZm9bYXhpc10ucHJvZ3Jlc3M7XG4gICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgIH0sIG9wdGlvbnMpKTtcbiAgICAgICAgICAgICAgICByZXR1cm4gKCkgPT4gb2JzZXJ2ZWQuZGVsZXRlKHZhbHVlQW5pbWF0aW9uKTtcbiAgICAgICAgICAgIH0sXG4gICAgICAgIH0pLFxuICAgIF07XG4gICAgaWYgKG5hdGl2ZSAmJiByYW5nZSkge1xuICAgICAgICBjb25zdCB7IGEsIGIgfSA9IHJhbmdlO1xuICAgICAgICBjb25zdCBsZW5ndGggPSBheGlzID09PSBcInlcIiA/IFwiY2xpZW50SGVpZ2h0XCIgOiBcImNsaWVudFdpZHRoXCI7XG4gICAgICAgIC8qKlxuICAgICAgICAgKiBPZmZzZXRzIGxpa2UgQWxsIG9ubHkgcnVuIGZvcndhcmRzIHdoZW4gdGhlIHRhcmdldCBpcyBsb25nZXIgdGhhblxuICAgICAgICAgKiB0aGUgY29udGFpbmVyLCBzbyB0aGVpciBkaXJlY3Rpb24gaXMgcmVtZWFzdXJlZCBvbiByZXNpemUuXG4gICAgICAgICAqL1xuICAgICAgICBjb25zdCB1cGRhdGUgPSAoKSA9PiB7XG4gICAgICAgICAgICBpZiAocmV2ZXJzZSAhPT1cbiAgICAgICAgICAgICAgICAocmV2ZXJzZSA9IGEgKiB0YXJnZXRbbGVuZ3RoXSArIGIgKiBjb250YWluZXJbbGVuZ3RoXSA8IDApKSB7XG4gICAgICAgICAgICAgICAgYW5pbWF0aW9ucy5mb3JFYWNoKGFwcGx5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgICAgdXBkYXRlKCk7XG4gICAgICAgIGlmIChhICogYiA8IDApIHtcbiAgICAgICAgICAgIHN0b3BzLnB1c2gocmVzaXplKHVwZGF0ZSksIHJlc2l6ZShbdGFyZ2V0LCBjb250YWluZXJdLCB1cGRhdGUpKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gKCkgPT4ge1xuICAgICAgICBzdG9wcy5mb3JFYWNoKChzdG9wKSA9PiBzdG9wKCkpO1xuICAgICAgICBzdG9wT2JzZXJ2aW5nPy4oKTtcbiAgICB9O1xufVxuXG5leHBvcnQgeyBhdHRhY2hUb0FuaW1hdGlvbiB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9YXR0YWNoLWFuaW1hdGlvbi5tanMubWFwXG4iLCJpbXBvcnQgeyBiaW5kVG9TY29wZSwgYWRkVG9TY29wZSB9IGZyb20gJ21vdGlvbi1kb20nO1xuaW1wb3J0IHsgbm9vcCB9IGZyb20gJ21vdGlvbi11dGlscyc7XG5pbXBvcnQgeyBhdHRhY2hUb0FuaW1hdGlvbiB9IGZyb20gJy4vYXR0YWNoLWFuaW1hdGlvbi5tanMnO1xuaW1wb3J0IHsgc2Nyb2xsSW5mbyB9IGZyb20gJy4vdHJhY2subWpzJztcblxuZnVuY3Rpb24gc2Nyb2xsKG9uU2Nyb2xsLCB7IGF4aXMgPSBcInlcIiwgc291cmNlLCBjb250YWluZXIgPSBkb2N1bWVudC5zY3JvbGxpbmdFbGVtZW50LCAuLi5vcHRpb25zIH0gPSB7fSkge1xuICAgIGlmICghY29udGFpbmVyKVxuICAgICAgICByZXR1cm4gbm9vcDtcbiAgICBjb25zdCBvcHRpb25zV2l0aERlZmF1bHRzID0ge1xuICAgICAgICBheGlzLFxuICAgICAgICBjb250YWluZXI6IHNvdXJjZSB8fCBjb250YWluZXIsXG4gICAgICAgIC4uLm9wdGlvbnMsXG4gICAgfTtcbiAgICBpZiAodHlwZW9mIG9uU2Nyb2xsID09PSBcImZ1bmN0aW9uXCIpIHtcbiAgICAgICAgY29uc3QgY2FsbGJhY2sgPSBiaW5kVG9TY29wZShvblNjcm9sbCk7XG4gICAgICAgIHJldHVybiBhZGRUb1Njb3BlKHNjcm9sbEluZm8oKGluZm8pID0+IGNhbGxiYWNrKGluZm9bYXhpc10ucHJvZ3Jlc3MsIGluZm8pLCBvcHRpb25zV2l0aERlZmF1bHRzKSk7XG4gICAgfVxuICAgIHJldHVybiBhZGRUb1Njb3BlKGF0dGFjaFRvQW5pbWF0aW9uKG9uU2Nyb2xsLCBvcHRpb25zV2l0aERlZmF1bHRzKSk7XG59XG5cbmV4cG9ydCB7IHNjcm9sbCB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9aW5kZXgubWpzLm1hcFxuIiwiZXhwb3J0ICogZnJvbSAnZnJhbWVyLW1vdGlvbi9kb20nO1xuIl0sImlnbm9yZUxpc3QiOlswLDEsMiwzLDQsNSw2LDcsOCw5LDEwLDExLDEyLDEzLDE0LDE1LDE2LDE3LDE4LDE5LDIwLDIxLDIyLDIzLDI0LDI1LDI2XSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7QUFBQSxJQUFNLFNBQVMsS0FBSyxLQUFLLE1BQU07Q0FDM0IsSUFBSSxJQUFJLEtBQ0osT0FBTztDQUNYLElBQUksSUFBSSxLQUNKLE9BQU87Q0FDWCxPQUFPO0FBQ1g7O0FDTkEsSUFBTSxZQUFZLFVBQVUsT0FBTyxVQUFVLFlBQVksVUFBVTs7QUNRbkUsSUFBTSx1Q0FBWSxNQUFNLElBQUksVUFBVTtDQUNsQyxNQUFNLFFBQVEsS0FBSztDQUNuQixPQUFPLFNBQVMsUUFBUSxRQUFRLFFBQVE7QUFDNUM7O0FDUEEsSUFBTSxnREFBcUIsVUFBVSxrQkFBa0IsZ0JBQWdCLFlBQVksTUFBTyxpQkFBaUI7O0FDSjNHLElBQU0sYUFBYTtDQUNmO0NBQ0E7Q0FDQTtDQUNBO0NBQ0E7Q0FDQTtDQUNBO0NBQ0E7QUFDSjs7QUNUQSxTQUFTLGlCQUFpQixjQUFjOzs7OztDQUtwQyxJQUFJLDRCQUFZLElBQUksSUFBSTtDQUN4QixJQUFJLDRCQUFZLElBQUksSUFBSTs7Ozs7Q0FLeEIsSUFBSSxlQUFlO0NBQ25CLElBQUksaUJBQWlCOzs7OztDQUtyQixJQUFJOzs7Ozs7O0NBT0osTUFBTSw4QkFBYyxJQUFJLElBQUk7Q0FDNUIsSUFBSSxrQkFBa0I7RUFDbEIsT0FBTztFQUNQLFdBQVc7RUFDWCxjQUFjO0NBQ2xCO0NBQ0EsU0FBUyxnQkFBZ0IsVUFBVTtFQUMvQixJQUFJLFlBQVksSUFBSSxRQUFRLEdBQUc7R0FDM0IsVUFBVSxJQUFJLFFBQVE7R0FDdEIsYUFBYTtFQUNqQjtFQUNBLENBQUMsVUFBVSxTQUFBLENBQVUsZUFBZTtDQUN4QztDQUNBLE1BQU0sT0FBTzs7OztFQUlULFdBQVcsVUFBVSxZQUFZLE9BQU8sWUFBWSxVQUFVO0dBQzFELE1BQU0sb0JBQW9CLGFBQWE7R0FDdkMsTUFBTSxRQUFRLG9CQUFvQixZQUFZO0dBQzlDLElBQUksV0FDQSxZQUFZLElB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