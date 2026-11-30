/*! Motion (c) 2024 Motion B.V., MIT License | Framer Motion (c) 2018 Framer B.V., MIT License */
import { c as noop, i as supportsScrollTimeline, l as MotionGlobalConfig, o as memoSupports, s as frameData, t as resolveElements } from "./resolve-elements.BqurfTi0.js";
import { n as millisecondsToSeconds, r as secondsToMilliseconds, t as generateLinearEasing } from "./linear.Dj-FxXQr.js";
// node_modules/motion-utils/dist/es/easing/utils/is-bezier-definition.mjs
var isBezierDefinition = /* @__NO_SIDE_EFFECTS__ */ (easing) => Array.isArray(easing) && typeof easing[0] === "number";
// node_modules/motion-dom/dist/es/frameloop/sync-time.mjs
var now;
function clearTime() {
	now = void 0;
}
/**
* An eventloop-synchronous alternative to performance.now().
*
* Ensures that time measurements remain consistent within a synchronous context.
* Usually calling performance.now() twice within the same synchronous context
* will return different values which isn't useful for animations when we're usually
* trying to sync animations to the same frame.
*/
var time = {
	now: () => {
		if (now === void 0) time.set(frameData.isProcessing || MotionGlobalConfig.useManualTiming ? frameData.timestamp : performance.now());
		return now;
	},
	set: (newTime) => {
		now = newTime;
		queueMicrotask(clearTime);
	}
};
// node_modules/motion-dom/dist/es/animation/keyframes/get-final.mjs
var isNotNull = (value) => value !== null;
function getFinalKeyframe(keyframes, { repeat, repeatType = "loop" }, finalKeyframe, speed = 1) {
	const resolvedKeyframes = keyframes.filter(isNotNull);
	const index = speed < 0 || repeat && repeatType !== "loop" && repeat % 2 === 1 ? 0 : resolvedKeyframes.length - 1;
	return !index || finalKeyframe === void 0 ? resolvedKeyframes[index] : finalKeyframe;
}
// node_modules/motion-dom/dist/es/animation/utils/notify-inspector.mjs
function baseRecord(kind, animation) {
	return {
		kind,
		animation,
		timestamp: time.now(),
		frameTimestamp: frameData.timestamp,
		frameIsProcessing: frameData.isProcessing
	};
}
/**
* Notify an optional inspector without adding a public Motion API.
*
* The record is a raw firehose: the live animation handle, the concrete
* animation's internal options object untouched (timing fields in
* internal milliseconds, name/keyframes/element/motionValue still
* attached), a timestamp and the raw frameloop state at notify time.
* All interpretation belongs to the consumer behind
* globalThis.__MOTION_INSPECT__.
*/
function notifyAnimationStart(animation, options, transition) {
	const notify = globalThis.__MOTION_INSPECT__;
	if (!notify) return;
	try {
		notify({
			...baseRecord("animation-start", animation),
			options: transition ? {
				...options,
				...transition
			} : options
		});
	} catch {}
}
// node_modules/motion-dom/dist/es/animation/utils/WithPromise.mjs
var WithPromise = class {
	constructor() {
		this.isResolved = false;
	}
	get finished() {
		if (!this._finished) this._finished = this.isResolved ? Promise.resolve() : new Promise((resolve) => {
			this._resolve = resolve;
		});
		return this._finished;
	}
	updateFinished() {
		this._finished = this._resolve = void 0;
		this.isResolved = false;
	}
	notifyFinished() {
		this.isResolved = true;
		this._resolve?.();
	}
	/**
	* Allows the animation to be awaited.
	*
	* @deprecated Use `finished` instead.
	*/
	then(onResolve, onReject) {
		return this.finished.then(onResolve, onReject);
	}
};
// node_modules/motion-dom/dist/es/animation/keyframes/utils/fill-wildcards.mjs
function fillWildcards(keyframes) {
	for (let i = 1; i < keyframes.length; i++) keyframes[i] ?? (keyframes[i] = keyframes[i - 1]);
}
// node_modules/motion-dom/dist/es/render/dom/is-css-var.mjs
var isCSSVar = (name) => name.startsWith("--");
// node_modules/motion-dom/dist/es/render/dom/style-set.mjs
function setStyle(element, name, value) {
	isCSSVar(name) ? element.style.setProperty(name, value) : element.style[name] = value;
}
// node_modules/motion-dom/dist/es/utils/supports/linear-easing.mjs
var supportsLinearEasing = /*@__PURE__*/ memoSupports(() => {
	try {
		document.createElement("div").animate({ opacity: 0 }, { easing: "linear(0, 1)" });
	} catch (e) {
		return false;
	}
	return true;
}, "linearEasing");
// node_modules/motion-dom/dist/es/animation/waapi/easing/cubic-bezier.mjs
var cubicBezierAsString = ([a, b, c, d]) => `cubic-bezier(${a}, ${b}, ${c}, ${d})`;
// node_modules/motion-dom/dist/es/animation/waapi/easing/supported.mjs
var supportedWaapiEasing = {
	linear: "linear",
	ease: "ease",
	easeIn: "ease-in",
	easeOut: "ease-out",
	easeInOut: "ease-in-out",
	circIn: /*@__PURE__*/ cubicBezierAsString([
		0,
		.65,
		.55,
		1
	]),
	circOut: /*@__PURE__*/ cubicBezierAsString([
		.55,
		0,
		1,
		.45
	]),
	backIn: /*@__PURE__*/ cubicBezierAsString([
		.31,
		.01,
		.66,
		-.59
	]),
	backOut: /*@__PURE__*/ cubicBezierAsString([
		.33,
		1.53,
		.69,
		.99
	])
};
// node_modules/motion-dom/dist/es/animation/waapi/easing/map-easing.mjs
function mapEasingToNativeEasing(easing, duration) {
	if (!easing) return;
	else if (typeof easing === "function") return supportsLinearEasing() ? generateLinearEasing(easing, duration) : "ease-out";
	else if (/* @__PURE__ */ isBezierDefinition(easing)) return cubicBezierAsString(easing);
	else if (Array.isArray(easing)) return easing.map((segmentEasing) => mapEasingToNativeEasing(segmentEasing, duration) || supportedWaapiEasing.easeOut);
	else return supportedWaapiEasing[easing];
}
// node_modules/motion-dom/dist/es/animation/waapi/start-waapi-animation.mjs
function startWaapiAnimation(element, valueName, keyframes, { delay = 0, duration = 300, repeat = 0, repeatType = "loop", ease = "easeOut", times } = {}, pseudoElement = void 0) {
	const keyframeOptions = { [valueName]: keyframes };
	if (times) keyframeOptions.offset = times;
	const easing = mapEasingToNativeEasing(ease, duration);
	/**
	* If this is an easing array, apply to keyframes, not animation as a whole
	*/
	if (Array.isArray(easing)) keyframeOptions.easing = easing;
	const options = {
		delay,
		duration,
		easing: !Array.isArray(easing) ? easing : "linear",
		fill: "both",
		iterations: repeat + 1,
		direction: repeatType === "reverse" ? "alternate" : "normal"
	};
	if (pseudoElement) options.pseudoElement = pseudoElement;
	return element.animate(keyframeOptions, options);
}
// node_modules/motion-dom/dist/es/animation/generators/utils/is-generator.mjs
function isGenerator(type) {
	return typeof type === "function" && "applyToOptions" in type;
}
// node_modules/motion-dom/dist/es/animation/waapi/utils/apply-generator.mjs
function applyGeneratorOptions({ type, ...options }) {
	if (isGenerator(type) && supportsLinearEasing()) return type.applyToOptions(options);
	else {
		options.duration ?? (options.duration = 300);
		options.ease ?? (options.ease = "easeOut");
	}
	return options;
}
// node_modules/motion-dom/dist/es/animation/NativeAnimation.mjs
/**
* NativeAnimation implements AnimationPlaybackControls for the browser's Web Animations API.
*/
var NativeAnimation = class extends WithPromise {
	constructor(options) {
		super();
		this.finishedTime = null;
		this.isStopped = false;
		/**
		* Tracks a manually-set start time that takes precedence over WAAPI's
		* dynamic startTime. This is cleared when play() or time setter is called,
		* allowing WAAPI to take over timing.
		*/
		this.manualStartTime = null;
		if (!options) return;
		const { element, name, keyframes, pseudoElement, allowFlatten = false, finalKeyframe, onComplete } = options;
		this.isPseudoElement = Boolean(pseudoElement);
		this.allowFlatten = allowFlatten;
		this.options = options;
		const transition = applyGeneratorOptions(options);
		this.animation = startWaapiAnimation(element, name, keyframes, transition, pseudoElement);
		if (transition.autoplay === false) this.animation.pause();
		this.animation.onfinish = () => {
			this.finishedTime = this.time;
			if (!pseudoElement) {
				const keyframe = getFinalKeyframe(keyframes, this.options, finalKeyframe, this.speed);
				this.updateMotionValue?.(keyframe);
				/**
				* If we can, we want to commit the final style as set by the user,
				* rather than the computed keyframe value supplied by the animation.
				* We always do this, even when a motion value is present, to prevent
				* a visual flash in Firefox where the WAAPI animation's fill is removed
				* during cancel() before the scheduled render can apply the correct value.
				*/
				setStyle(element, name, keyframe);
				this.animation.cancel();
			}
			onComplete?.();
			this.notifyFinished();
		};
		notifyAnimationStart(this, options, transition);
	}
	play() {
		if (this.isStopped) return;
		this.manualStartTime = null;
		this.animation.play();
		if (this.state === "finished") this.updateFinished();
	}
	pause() {
		this.animation.pause();
	}
	complete() {
		this.animation.finish?.();
	}
	cancel() {
		try {
			this.animation.cancel();
		} catch (e) {}
	}
	stop() {
		if (this.isStopped) return;
		this.isStopped = true;
		/**
		* Before its finish event, a finished animation (an instant one is
		* as soon as it starts) is still showing its end, so it's stopped
		* like a running one. Otherwise that event would apply its end
		* over whatever animates the value next.
		*/
		if (this.state === "idle" || this.finishedTime !== null) return;
		if (this.updateMotionValue) this.updateMotionValue();
		else this.commitStyles();
		if (!this.isPseudoElement) {
			this.animation.onfinish = null;
			this.cancel();
		}
	}
	/**
	* WAAPI doesn't natively have any interruption capabilities.
	*
	* In this method, we commit styles back to the DOM before cancelling
	* the animation.
	*
	* This is designed to be overridden by NativeAnimationExtended, which
	* will create a renderless JS animation and sample it twice to calculate
	* its current value, "previous" value, and therefore allow
	* Motion to also correctly calculate velocity for any subsequent animation
	* while deferring the commit until the next animation frame.
	*/
	commitStyles() {
		const element = this.options?.element;
		if (!this.isPseudoElement && element?.isConnected) this.animation.commitStyles?.();
	}
	get duration() {
		const duration = this.animation.effect?.getComputedTiming?.().duration || 0;
		return millisecondsToSeconds(Number(duration));
	}
	get iterationDuration() {
		const { delay = 0 } = this.options || {};
		return this.duration + millisecondsToSeconds(delay);
	}
	get time() {
		return millisecondsToSeconds(Number(this.animation.currentTime) || 0);
	}
	set time(newTime) {
		const wasFinished = this.finishedTime !== null;
		this.manualStartTime = null;
		this.finishedTime = null;
		this.animation.currentTime = secondsToMilliseconds(newTime);
		if (wasFinished) this.animation.pause();
	}
	/**
	* The playback speed of the animation.
	* 1 = normal speed, 2 = double speed, 0.5 = half speed.
	*/
	get speed() {
		return this.animation.playbackRate;
	}
	set speed(newSpeed) {
		if (newSpeed < 0) this.finishedTime = null;
		this.animation.playbackRate = newSpeed;
	}
	get state() {
		return this.finishedTime !== null ? "finished" : this.animation.playState;
	}
	get startTime() {
		return this.manualStartTime ?? Number(this.animation.startTime);
	}
	set startTime(newStartTime) {
		this.manualStartTime = this.animation.startTime = newStartTime;
	}
	/**
	* Attaches a timeline to the animation, for instance the `ScrollTimeline`.
	*/
	attachTimeline({ timeline, onAttach, observe }) {
		if (this.allowFlatten) this.animation.effect?.updateTiming({ easing: "linear" });
		this.animation.onfinish = null;
		if (timeline && supportsScrollTimeline()) {
			this.animation.timeline = timeline;
			onAttach?.(this.animation);
			return noop;
		} else return observe(this);
	}
};
// node_modules/motion-dom/dist/es/animation/GroupAnimation.mjs
var GroupAnimation = class {
	constructor(animations) {
		this.stop = () => this.runAll("stop");
		this.animations = animations.filter(Boolean);
	}
	get finished() {
		return Promise.all(this.animations.map((animation) => animation.finished));
	}
	/**
	* TODO: Filter out cancelled or stopped animations before returning
	*/
	getAll(propName) {
		return this.animations[0][propName];
	}
	setAll(propName, newValue) {
		for (let i = 0; i < this.animations.length; i++) this.animations[i][propName] = newValue;
	}
	attachTimeline(timeline) {
		const subscriptions = this.animations.map((animation) => animation.attachTimeline(timeline));
		return () => {
			subscriptions.forEach((cancel, i) => {
				cancel && cancel();
				this.animations[i].stop();
			});
		};
	}
	get time() {
		return this.getAll("time");
	}
	set time(time) {
		this.setAll("time", time);
	}
	get speed() {
		return this.getAll("speed");
	}
	set speed(speed) {
		this.setAll("speed", speed);
	}
	get state() {
		return this.getAll("state");
	}
	get startTime() {
		return this.getAll("startTime");
	}
	get duration() {
		return getMax(this.animations, "duration");
	}
	get iterationDuration() {
		return getMax(this.animations, "iterationDuration");
	}
	runAll(methodName) {
		this.animations.forEach((controls) => controls[methodName]());
	}
	play() {
		this.runAll("play");
	}
	pause() {
		this.runAll("pause");
	}
	cancel() {
		this.runAll("cancel");
	}
	complete() {
		this.runAll("complete");
	}
};
function getMax(animations, propName) {
	let max = 0;
	for (let i = 0; i < animations.length; i++) {
		const value = animations[i][propName];
		if (value !== null && value > max) max = value;
	}
	return max;
}
// node_modules/motion-dom/dist/es/animation/GroupAnimationWithThen.mjs
var GroupAnimationWithThen = class extends GroupAnimation {
	then(onResolve, _onReject) {
		return this.finished.finally(onResolve).then(() => {});
	}
};
// node_modules/motion-dom/dist/es/animation/utils/active-animations.mjs
var animationMaps = /* @__PURE__ */ new WeakMap();
var animationMapKey = (name, pseudoElement = "") => `${name}:${pseudoElement}`;
function getAnimationMap(element) {
	let map = animationMaps.get(element);
	if (!map) {
		map = /* @__PURE__ */ new Map();
		animationMaps.set(element, map);
	}
	return map;
}
// node_modules/motion-dom/dist/es/animation/utils/resolve-transition.mjs
/**
* If `transition` has `inherit: true`, shallow-merge it with
* `parentTransition` (child keys win) and strip the `inherit` key.
* Otherwise return `transition` unchanged.
*/
function resolveTransition(transition, parentTransition) {
	if (transition?.inherit && parentTransition) {
		const { inherit: _, ...rest } = transition;
		return {
			...parentTransition,
			...rest
		};
	}
	return transition;
}
// node_modules/motion-dom/dist/es/animation/utils/get-value-transition.mjs
function getValueTransition(transition, key) {
	const valueTransition = transition?.[key] ?? transition?.["default"] ?? transition;
	if (valueTransition !== transition) return resolveTransition(valueTransition, transition);
	return valueTransition;
}
// node_modules/motion-dom/dist/es/animation/waapi/utils/px-values.mjs
var pxValues = /* @__PURE__ */ new Set([
	"borderWidth",
	"borderTopWidth",
	"borderRightWidth",
	"borderBottomWidth",
	"borderLeftWidth",
	"borderRadius",
	...[
		"borderTopLeftRadius",
		"borderTopRightRadius",
		"borderBottomRightRadius",
		"borderBottomLeftRadius"
	],
	"width",
	"maxWidth",
	"height",
	"maxHeight",
	"top",
	"right",
	"bottom",
	"left",
	"inset",
	"insetBlock",
	"insetBlockStart",
	"insetBlockEnd",
	"insetInline",
	"insetInlineStart",
	"insetInlineEnd",
	"padding",
	"paddingTop",
	"paddingRight",
	"paddingBottom",
	"paddingLeft",
	"paddingBlock",
	"paddingBlockStart",
	"paddingBlockEnd",
	"paddingInline",
	"paddingInlineStart",
	"paddingInlineEnd",
	"margin",
	"marginTop",
	"marginRight",
	"marginBottom",
	"marginLeft",
	"marginBlock",
	"marginBlockStart",
	"marginBlockEnd",
	"marginInline",
	"marginInlineStart",
	"marginInlineEnd",
	"fontSize",
	"backgroundPositionX",
	"backgroundPositionY"
]);
// node_modules/motion-dom/dist/es/animation/keyframes/utils/apply-px-defaults.mjs
function applyPxDefaults(keyframes, name) {
	for (let i = 0; i < keyframes.length; i++) if (typeof keyframes[i] === "number" && pxValues.has(name)) keyframes[i] = keyframes[i] + "px";
}
// node_modules/motion-dom/dist/es/render/dom/style-computed.mjs
function getComputedStyle(element, name) {
	const computedStyle = window.getComputedStyle(element);
	return isCSSVar(name) ? computedStyle.getPropertyValue(name) : computedStyle[name];
}
// node_modules/framer-motion/dist/es/animation/animators/waapi/animate-elements.mjs
function animateElements(elementOrSelector, keyframes, options, scope) {
	if (elementOrSelector == null) return [];
	const elements = resolveElements(elementOrSelector, scope);
	const numElements = elements.length;
	/**
	* WAAPI doesn't support interrupting animations.
	*
	* Therefore, starting animations requires a three-step process:
	* 1. Stop existing animations (write styles to DOM)
	* 2. Resolve keyframes (read styles from DOM)
	* 3. Create new animations (write styles to DOM)
	*
	* The hybrid `animate()` function uses AsyncAnimation to resolve
	* keyframes before creating new animations, which removes style
	* thrashing. Here, we have much stricter filesize constraints.
	* Therefore we do this in a synchronous way that ensures that
	* at least within `animate()` calls there is no style thrashing.
	*
	* In the motion-native-animate-mini-interrupt benchmark this
	* was 80% faster than a single loop.
	*/
	const animationDefinitions = [];
	/**
	* Step 1: Build options and stop existing animations (write)
	*/
	for (let i = 0; i < numElements; i++) {
		const element = elements[i];
		const elementTransition = { ...options };
		/**
		* Resolve stagger function if provided.
		*/
		if (typeof elementTransition.delay === "function") elementTransition.delay = elementTransition.delay(i, numElements);
		for (const valueName in keyframes) {
			let valueKeyframes = keyframes[valueName];
			if (!Array.isArray(valueKeyframes)) valueKeyframes = [valueKeyframes];
			const valueOptions = { ...getValueTransition(elementTransition, valueName) };
			valueOptions.duration && (valueOptions.duration = secondsToMilliseconds(valueOptions.duration));
			valueOptions.delay && (valueOptions.delay = secondsToMilliseconds(valueOptions.delay));
			/**
			* If there's an existing animation playing on this element then stop it
			* before creating a new one.
			*/
			const map = getAnimationMap(element);
			const key = animationMapKey(valueName, valueOptions.pseudoElement || "");
			const currentAnimation = map.get(key);
			currentAnimation && currentAnimation.stop();
			animationDefinitions.push({
				map,
				key,
				unresolvedKeyframes: valueKeyframes,
				options: {
					...valueOptions,
					element,
					name: valueName,
					allowFlatten: !elementTransition.type && !elementTransition.ease
				}
			});
		}
	}
	/**
	* Step 2: Resolve keyframes (read)
	*/
	for (let i = 0; i < animationDefinitions.length; i++) {
		const { unresolvedKeyframes, options: animationOptions } = animationDefinitions[i];
		const { element, name, pseudoElement } = animationOptions;
		if (!pseudoElement && unresolvedKeyframes[0] === null) unresolvedKeyframes[0] = getComputedStyle(element, name);
		fillWildcards(unresolvedKeyframes);
		applyPxDefaults(unresolvedKeyframes, name);
		/**
		* If we only have one keyframe, explicitly read the initial keyframe
		* from the computed style. This is to ensure consistency with WAAPI behaviour
		* for restarting animations, for instance .play() after finish, when it
		* has one vs two keyframes.
		*/
		if (!pseudoElement && unresolvedKeyframes.length < 2) unresolvedKeyframes.unshift(getComputedStyle(element, name));
		animationOptions.keyframes = unresolvedKeyframes;
	}
	/**
	* Step 3: Create new animations (write)
	*/
	const animations = [];
	for (let i = 0; i < animationDefinitions.length; i++) {
		const { map, key, options: animationOptions } = animationDefinitions[i];
		const animation = new NativeAnimation(animationOptions);
		map.set(key, animation);
		animation.finished.finally(() => map.delete(key));
		animations.push(animation);
	}
	return animations;
}
// node_modules/framer-motion/dist/es/animation/animators/waapi/animate-style.mjs
var createScopedWaapiAnimate = (scope) => {
	function scopedAnimate(elementOrSelector, keyframes, options) {
		return new GroupAnimationWithThen(animateElements(elementOrSelector, keyframes, options, scope));
	}
	return scopedAnimate;
};
var animateMini = /*@__PURE__*/ createScopedWaapiAnimate();
export { GroupAnimation as n, isBezierDefinition as r, animateMini as t };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYW5pbWF0ZS1zdHlsZS5mUm1VQU1qbS5qcyIsIm5hbWVzIjpbXSwic291cmNlcyI6WyIuLi9ub2RlX21vZHVsZXMvbW90aW9uLXV0aWxzL2Rpc3QvZXMvZWFzaW5nL3V0aWxzL2lzLWJlemllci1kZWZpbml0aW9uLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvZnJhbWVsb29wL3N5bmMtdGltZS5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL2FuaW1hdGlvbi9rZXlmcmFtZXMvZ2V0LWZpbmFsLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvYW5pbWF0aW9uL3V0aWxzL25vdGlmeS1pbnNwZWN0b3IubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi1kb20vZGlzdC9lcy9hbmltYXRpb24vdXRpbHMvV2l0aFByb21pc2UubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi1kb20vZGlzdC9lcy9hbmltYXRpb24va2V5ZnJhbWVzL3V0aWxzL2ZpbGwtd2lsZGNhcmRzLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvcmVuZGVyL2RvbS9pcy1jc3MtdmFyLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvcmVuZGVyL2RvbS9zdHlsZS1zZXQubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi1kb20vZGlzdC9lcy91dGlscy9zdXBwb3J0cy9saW5lYXItZWFzaW5nLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvYW5pbWF0aW9uL3dhYXBpL2Vhc2luZy9jdWJpYy1iZXppZXIubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi1kb20vZGlzdC9lcy9hbmltYXRpb24vd2FhcGkvZWFzaW5nL3N1cHBvcnRlZC5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL2FuaW1hdGlvbi93YWFwaS9lYXNpbmcvbWFwLWVhc2luZy5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL2FuaW1hdGlvbi93YWFwaS9zdGFydC13YWFwaS1hbmltYXRpb24ubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi1kb20vZGlzdC9lcy9hbmltYXRpb24vZ2VuZXJhdG9ycy91dGlscy9pcy1nZW5lcmF0b3IubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi1kb20vZGlzdC9lcy9hbmltYXRpb24vd2FhcGkvdXRpbHMvYXBwbHktZ2VuZXJhdG9yLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvYW5pbWF0aW9uL05hdGl2ZUFuaW1hdGlvbi5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL2FuaW1hdGlvbi9Hcm91cEFuaW1hdGlvbi5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL2FuaW1hdGlvbi9Hcm91cEFuaW1hdGlvbldpdGhUaGVuLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvYW5pbWF0aW9uL3V0aWxzL2FjdGl2ZS1hbmltYXRpb25zLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvYW5pbWF0aW9uL3V0aWxzL3Jlc29sdmUtdHJhbnNpdGlvbi5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL2FuaW1hdGlvbi91dGlscy9nZXQtdmFsdWUtdHJhbnNpdGlvbi5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL3V0aWxzL2JvcmRlci1yYWRpdXMubWpzIiwiLi4vbm9kZV9tb2R1bGVzL21vdGlvbi1kb20vZGlzdC9lcy9hbmltYXRpb24vd2FhcGkvdXRpbHMvcHgtdmFsdWVzLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvYW5pbWF0aW9uL2tleWZyYW1lcy91dGlscy9hcHBseS1weC1kZWZhdWx0cy5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL3JlbmRlci9kb20vc3R5bGUtY29tcHV0ZWQubWpzIiwiLi4vbm9kZV9tb2R1bGVzL2ZyYW1lci1tb3Rpb24vZGlzdC9lcy9hbmltYXRpb24vYW5pbWF0b3JzL3dhYXBpL2FuaW1hdGUtZWxlbWVudHMubWpzIiwiLi4vbm9kZV9tb2R1bGVzL2ZyYW1lci1tb3Rpb24vZGlzdC9lcy9hbmltYXRpb24vYW5pbWF0b3JzL3dhYXBpL2FuaW1hdGUtc3R5bGUubWpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qI19fTk9fU0lERV9FRkZFQ1RTX18qL1xuY29uc3QgaXNCZXppZXJEZWZpbml0aW9uID0gKGVhc2luZykgPT4gQXJyYXkuaXNBcnJheShlYXNpbmcpICYmIHR5cGVvZiBlYXNpbmdbMF0gPT09IFwibnVtYmVyXCI7XG5cbmV4cG9ydCB7IGlzQmV6aWVyRGVmaW5pdGlvbiB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9aXMtYmV6aWVyLWRlZmluaXRpb24ubWpzLm1hcFxuIiwiaW1wb3J0IHsgTW90aW9uR2xvYmFsQ29uZmlnIH0gZnJvbSAnbW90aW9uLXV0aWxzJztcbmltcG9ydCB7IGZyYW1lRGF0YSB9IGZyb20gJy4vZnJhbWUtZGF0YS5tanMnO1xuXG5sZXQgbm93O1xuZnVuY3Rpb24gY2xlYXJUaW1lKCkge1xuICAgIG5vdyA9IHVuZGVmaW5lZDtcbn1cbi8qKlxuICogQW4gZXZlbnRsb29wLXN5bmNocm9ub3VzIGFsdGVybmF0aXZlIHRvIHBlcmZvcm1hbmNlLm5vdygpLlxuICpcbiAqIEVuc3VyZXMgdGhhdCB0aW1lIG1lYXN1cmVtZW50cyByZW1haW4gY29uc2lzdGVudCB3aXRoaW4gYSBzeW5jaHJvbm91cyBjb250ZXh0LlxuICogVXN1YWxseSBjYWxsaW5nIHBlcmZvcm1hbmNlLm5vdygpIHR3aWNlIHdpdGhpbiB0aGUgc2FtZSBzeW5jaHJvbm91cyBjb250ZXh0XG4gKiB3aWxsIHJldHVybiBkaWZmZXJlbnQgdmFsdWVzIHdoaWNoIGlzbid0IHVzZWZ1bCBmb3IgYW5pbWF0aW9ucyB3aGVuIHdlJ3JlIHVzdWFsbHlcbiAqIHRyeWluZyB0byBzeW5jIGFuaW1hdGlvbnMgdG8gdGhlIHNhbWUgZnJhbWUuXG4gKi9cbmNvbnN0IHRpbWUgPSB7XG4gICAgbm93OiAoKSA9PiB7XG4gICAgICAgIGlmIChub3cgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgdGltZS5zZXQoZnJhbWVEYXRhLmlzUHJvY2Vzc2luZyB8fCBNb3Rpb25HbG9iYWxDb25maWcudXNlTWFudWFsVGltaW5nXG4gICAgICAgICAgICAgICAgPyBmcmFtZURhdGEudGltZXN0YW1wXG4gICAgICAgICAgICAgICAgOiBwZXJmb3JtYW5jZS5ub3coKSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG5vdztcbiAgICB9LFxuICAgIHNldDogKG5ld1RpbWUpID0+IHtcbiAgICAgICAgbm93ID0gbmV3VGltZTtcbiAgICAgICAgcXVldWVNaWNyb3Rhc2soY2xlYXJUaW1lKTtcbiAgICB9LFxufTtcblxuZXhwb3J0IHsgdGltZSB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9c3luYy10aW1lLm1qcy5tYXBcbiIsImNvbnN0IGlzTm90TnVsbCA9ICh2YWx1ZSkgPT4gdmFsdWUgIT09IG51bGw7XG5mdW5jdGlvbiBnZXRGaW5hbEtleWZyYW1lKGtleWZyYW1lcywgeyByZXBlYXQsIHJlcGVhdFR5cGUgPSBcImxvb3BcIiB9LCBmaW5hbEtleWZyYW1lLCBzcGVlZCA9IDEpIHtcbiAgICBjb25zdCByZXNvbHZlZEtleWZyYW1lcyA9IGtleWZyYW1lcy5maWx0ZXIoaXNOb3ROdWxsKTtcbiAgICBjb25zdCB1c2VGaXJzdEtleWZyYW1lID0gc3BlZWQgPCAwIHx8IChyZXBlYXQgJiYgcmVwZWF0VHlwZSAhPT0gXCJsb29wXCIgJiYgcmVwZWF0ICUgMiA9PT0gMSk7XG4gICAgY29uc3QgaW5kZXggPSB1c2VGaXJzdEtleWZyYW1lID8gMCA6IHJlc29sdmVkS2V5ZnJhbWVzLmxlbmd0aCAtIDE7XG4gICAgcmV0dXJuICFpbmRleCB8fCBmaW5hbEtleWZyYW1lID09PSB1bmRlZmluZWRcbiAgICAgICAgPyByZXNvbHZlZEtleWZyYW1lc1tpbmRleF1cbiAgICAgICAgOiBmaW5hbEtleWZyYW1lO1xufVxuXG5leHBvcnQgeyBnZXRGaW5hbEtleWZyYW1lIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1nZXQtZmluYWwubWpzLm1hcFxuIiwiaW1wb3J0IHsgZnJhbWVEYXRhIH0gZnJvbSAnLi4vLi4vZnJhbWVsb29wL2ZyYW1lLWRhdGEubWpzJztcbmltcG9ydCB7IHRpbWUgfSBmcm9tICcuLi8uLi9mcmFtZWxvb3Avc3luYy10aW1lLm1qcyc7XG5cbmZ1bmN0aW9uIGJhc2VSZWNvcmQoa2luZCwgYW5pbWF0aW9uKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgICAga2luZCxcbiAgICAgICAgYW5pbWF0aW9uLFxuICAgICAgICB0aW1lc3RhbXA6IHRpbWUubm93KCksXG4gICAgICAgIGZyYW1lVGltZXN0YW1wOiBmcmFtZURhdGEudGltZXN0YW1wLFxuICAgICAgICBmcmFtZUlzUHJvY2Vzc2luZzogZnJhbWVEYXRhLmlzUHJvY2Vzc2luZyxcbiAgICB9O1xufVxuLyoqXG4gKiBOb3RpZnkgYW4gb3B0aW9uYWwgaW5zcGVjdG9yIHdpdGhvdXQgYWRkaW5nIGEgcHVibGljIE1vdGlvbiBBUEkuXG4gKlxuICogVGhlIHJlY29yZCBpcyBhIHJhdyBmaXJlaG9zZTogdGhlIGxpdmUgYW5pbWF0aW9uIGhhbmRsZSwgdGhlIGNvbmNyZXRlXG4gKiBhbmltYXRpb24ncyBpbnRlcm5hbCBvcHRpb25zIG9iamVjdCB1bnRvdWNoZWQgKHRpbWluZyBmaWVsZHMgaW5cbiAqIGludGVybmFsIG1pbGxpc2Vjb25kcywgbmFtZS9rZXlmcmFtZXMvZWxlbWVudC9tb3Rpb25WYWx1ZSBzdGlsbFxuICogYXR0YWNoZWQpLCBhIHRpbWVzdGFtcCBhbmQgdGhlIHJhdyBmcmFtZWxvb3Agc3RhdGUgYXQgbm90aWZ5IHRpbWUuXG4gKiBBbGwgaW50ZXJwcmV0YXRpb24gYmVsb25ncyB0byB0aGUgY29uc3VtZXIgYmVoaW5kXG4gKiBnbG9iYWxUaGlzLl9fTU9USU9OX0lOU1BFQ1RfXy5cbiAqL1xuZnVuY3Rpb24gbm90aWZ5QW5pbWF0aW9uU3RhcnQoYW5pbWF0aW9uLCBvcHRpb25zLCB0cmFuc2l0aW9uKSB7XG4gICAgY29uc3Qgbm90aWZ5ID0gZ2xvYmFsVGhpcy5fX01PVElPTl9JTlNQRUNUX187XG4gICAgaWYgKCFub3RpZnkpXG4gICAgICAgIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgICBub3RpZnkoe1xuICAgICAgICAgICAgLi4uYmFzZVJlY29yZChcImFuaW1hdGlvbi1zdGFydFwiLCBhbmltYXRpb24pLFxuICAgICAgICAgICAgb3B0aW9uczogdHJhbnNpdGlvbiA/IHsgLi4ub3B0aW9ucywgLi4udHJhbnNpdGlvbiB9IDogb3B0aW9ucyxcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIGNhdGNoIHsgfVxufVxuLyoqXG4gKiBMYXlvdXQgYW5pbWF0aW9ucyBkcml2ZSBhIHByb2plY3Rpb24gbm9kZSdzIHByb2dyZXNzIHJhdGhlciB0aGFuIGFcbiAqIHByb3BlcnR5LCBzbyB0aGUgcmVjb3JkIGZvcndhcmRzIHRoZSBsaXZlIG5vZGUgaXRzZWxmOiBpdCBjYXJyaWVzIHRoZVxuICogRE9NIGluc3RhbmNlLCB0aGUgbGF5b3V0IG9wdGlvbnMgKGxheW91dElkKSBhbmQgdGhlIHByb2dyZXNzIGhhbmRsZS5cbiAqIEZpcmVkIGluc2lkZSB0aGUgZnJhbWUudXBkYXRlIHRoYXQgc3RhcnRzIHRoZSBhbmltYXRpb24sIHNvIG5vZGVzXG4gKiBhbmltYXRpbmcgaW4gdGhlIHNhbWUgbGF5b3V0IGNvbW1pdCBzaGFyZSBmcmFtZVRpbWVzdGFtcC5cbiAqL1xuZnVuY3Rpb24gbm90aWZ5TGF5b3V0QW5pbWF0aW9uU3RhcnQoYW5pbWF0aW9uLCBub2RlKSB7XG4gICAgY29uc3Qgbm90aWZ5ID0gZ2xvYmFsVGhpcy5fX01PVElPTl9JTlNQRUNUX187XG4gICAgaWYgKCFub3RpZnkpXG4gICAgICAgIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgICBub3RpZnkoe1xuICAgICAgICAgICAgLi4uYmFzZVJlY29yZChcImxheW91dC1hbmltYXRpb24tc3RhcnRcIiwgYW5pbWF0aW9uKSxcbiAgICAgICAgICAgIG5vZGUsXG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBjYXRjaCB7IH1cbn1cblxuZXhwb3J0IHsgbm90aWZ5QW5pbWF0aW9uU3RhcnQsIG5vdGlmeUxheW91dEFuaW1hdGlvblN0YXJ0IH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1ub3RpZnktaW5zcGVjdG9yLm1qcy5tYXBcbiIsImNsYXNzIFdpdGhQcm9taXNlIHtcbiAgICBjb25zdHJ1Y3RvcigpIHtcbiAgICAgICAgdGhpcy5pc1Jlc29sdmVkID0gZmFsc2U7XG4gICAgfVxuICAgIGdldCBmaW5pc2hlZCgpIHtcbiAgICAgICAgaWYgKCF0aGlzLl9maW5pc2hlZCkge1xuICAgICAgICAgICAgdGhpcy5fZmluaXNoZWQgPSB0aGlzLmlzUmVzb2x2ZWRcbiAgICAgICAgICAgICAgICA/IFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAgICAgICAgICAgOiBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICB0aGlzLl9yZXNvbHZlID0gcmVzb2x2ZTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gdGhpcy5fZmluaXNoZWQ7XG4gICAgfVxuICAgIHVwZGF0ZUZpbmlzaGVkKCkge1xuICAgICAgICB0aGlzLl9maW5pc2hlZCA9IHRoaXMuX3Jlc29sdmUgPSB1bmRlZmluZWQ7XG4gICAgICAgIHRoaXMuaXNSZXNvbHZlZCA9IGZhbHNlO1xuICAgIH1cbiAgICBub3RpZnlGaW5pc2hlZCgpIHtcbiAgICAgICAgdGhpcy5pc1Jlc29sdmVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5fcmVzb2x2ZT8uKCk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIEFsbG93cyB0aGUgYW5pbWF0aW9uIHRvIGJlIGF3YWl0ZWQuXG4gICAgICpcbiAgICAgKiBAZGVwcmVjYXRlZCBVc2UgYGZpbmlzaGVkYCBpbnN0ZWFkLlxuICAgICAqL1xuICAgIHRoZW4ob25SZXNvbHZlLCBvblJlamVjdCkge1xuICAgICAgICByZXR1cm4gdGhpcy5maW5pc2hlZC50aGVuKG9uUmVzb2x2ZSwgb25SZWplY3QpO1xuICAgIH1cbn1cblxuZXhwb3J0IHsgV2l0aFByb21pc2UgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPVdpdGhQcm9taXNlLm1qcy5tYXBcbiIsImZ1bmN0aW9uIGZpbGxXaWxkY2FyZHMoa2V5ZnJhbWVzKSB7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBrZXlmcmFtZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAga2V5ZnJhbWVzW2ldID8/IChrZXlmcmFtZXNbaV0gPSBrZXlmcmFtZXNbaSAtIDFdKTtcbiAgICB9XG59XG5cbmV4cG9ydCB7IGZpbGxXaWxkY2FyZHMgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWZpbGwtd2lsZGNhcmRzLm1qcy5tYXBcbiIsImNvbnN0IGlzQ1NTVmFyID0gKG5hbWUpID0+IG5hbWUuc3RhcnRzV2l0aChcIi0tXCIpO1xuXG5leHBvcnQgeyBpc0NTU1ZhciB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9aXMtY3NzLXZhci5tanMubWFwXG4iLCJpbXBvcnQgeyBpc0NTU1ZhciB9IGZyb20gJy4vaXMtY3NzLXZhci5tanMnO1xuXG5mdW5jdGlvbiBzZXRTdHlsZShlbGVtZW50LCBuYW1lLCB2YWx1ZSkge1xuICAgIGlzQ1NTVmFyKG5hbWUpXG4gICAgICAgID8gZWxlbWVudC5zdHlsZS5zZXRQcm9wZXJ0eShuYW1lLCB2YWx1ZSlcbiAgICAgICAgOiAoZWxlbWVudC5zdHlsZVtuYW1lXSA9IHZhbHVlKTtcbn1cblxuZXhwb3J0IHsgc2V0U3R5bGUgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXN0eWxlLXNldC5tanMubWFwXG4iLCJpbXBvcnQgeyBtZW1vU3VwcG9ydHMgfSBmcm9tICcuL21lbW8ubWpzJztcblxuY29uc3Qgc3VwcG9ydHNMaW5lYXJFYXNpbmcgPSAvKkBfX1BVUkVfXyovIG1lbW9TdXBwb3J0cygoKSA9PiB7XG4gICAgdHJ5IHtcbiAgICAgICAgZG9jdW1lbnRcbiAgICAgICAgICAgIC5jcmVhdGVFbGVtZW50KFwiZGl2XCIpXG4gICAgICAgICAgICAuYW5pbWF0ZSh7IG9wYWNpdHk6IDAgfSwgeyBlYXNpbmc6IFwibGluZWFyKDAsIDEpXCIgfSk7XG4gICAgfVxuICAgIGNhdGNoIChlKSB7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgcmV0dXJuIHRydWU7XG59LCBcImxpbmVhckVhc2luZ1wiKTtcblxuZXhwb3J0IHsgc3VwcG9ydHNMaW5lYXJFYXNpbmcgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWxpbmVhci1lYXNpbmcubWpzLm1hcFxuIiwiY29uc3QgY3ViaWNCZXppZXJBc1N0cmluZyA9IChbYSwgYiwgYywgZF0pID0+IGBjdWJpYy1iZXppZXIoJHthfSwgJHtifSwgJHtjfSwgJHtkfSlgO1xuXG5leHBvcnQgeyBjdWJpY0JlemllckFzU3RyaW5nIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1jdWJpYy1iZXppZXIubWpzLm1hcFxuIiwiaW1wb3J0IHsgY3ViaWNCZXppZXJBc1N0cmluZyB9IGZyb20gJy4vY3ViaWMtYmV6aWVyLm1qcyc7XG5cbmNvbnN0IHN1cHBvcnRlZFdhYXBpRWFzaW5nID0ge1xuICAgIGxpbmVhcjogXCJsaW5lYXJcIixcbiAgICBlYXNlOiBcImVhc2VcIixcbiAgICBlYXNlSW46IFwiZWFzZS1pblwiLFxuICAgIGVhc2VPdXQ6IFwiZWFzZS1vdXRcIixcbiAgICBlYXNlSW5PdXQ6IFwiZWFzZS1pbi1vdXRcIixcbiAgICBjaXJjSW46IC8qQF9fUFVSRV9fKi8gY3ViaWNCZXppZXJBc1N0cmluZyhbMCwgMC42NSwgMC41NSwgMV0pLFxuICAgIGNpcmNPdXQ6IC8qQF9fUFVSRV9fKi8gY3ViaWNCZXppZXJBc1N0cmluZyhbMC41NSwgMCwgMSwgMC40NV0pLFxuICAgIGJhY2tJbjogLypAX19QVVJFX18qLyBjdWJpY0JlemllckFzU3RyaW5nKFswLjMxLCAwLjAxLCAwLjY2LCAtMC41OV0pLFxuICAgIGJhY2tPdXQ6IC8qQF9fUFVSRV9fKi8gY3ViaWNCZXppZXJBc1N0cmluZyhbMC4zMywgMS41MywgMC42OSwgMC45OV0pLFxufTtcblxuZXhwb3J0IHsgc3VwcG9ydGVkV2FhcGlFYXNpbmcgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXN1cHBvcnRlZC5tanMubWFwXG4iLCJpbXBvcnQgeyBpc0JlemllckRlZmluaXRpb24gfSBmcm9tICdtb3Rpb24tdXRpbHMnO1xuaW1wb3J0IHsgc3VwcG9ydHNMaW5lYXJFYXNpbmcgfSBmcm9tICcuLi8uLi8uLi91dGlscy9zdXBwb3J0cy9saW5lYXItZWFzaW5nLm1qcyc7XG5pbXBvcnQgeyBnZW5lcmF0ZUxpbmVhckVhc2luZyB9IGZyb20gJy4uL3V0aWxzL2xpbmVhci5tanMnO1xuaW1wb3J0IHsgY3ViaWNCZXppZXJBc1N0cmluZyB9IGZyb20gJy4vY3ViaWMtYmV6aWVyLm1qcyc7XG5pbXBvcnQgeyBzdXBwb3J0ZWRXYWFwaUVhc2luZyB9IGZyb20gJy4vc3VwcG9ydGVkLm1qcyc7XG5cbmZ1bmN0aW9uIG1hcEVhc2luZ1RvTmF0aXZlRWFzaW5nKGVhc2luZywgZHVyYXRpb24pIHtcbiAgICBpZiAoIWVhc2luZykge1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgIH1cbiAgICBlbHNlIGlmICh0eXBlb2YgZWFzaW5nID09PSBcImZ1bmN0aW9uXCIpIHtcbiAgICAgICAgcmV0dXJuIHN1cHBvcnRzTGluZWFyRWFzaW5nKClcbiAgICAgICAgICAgID8gZ2VuZXJhdGVMaW5lYXJFYXNpbmcoZWFzaW5nLCBkdXJhdGlvbilcbiAgICAgICAgICAgIDogXCJlYXNlLW91dFwiO1xuICAgIH1cbiAgICBlbHNlIGlmIChpc0JlemllckRlZmluaXRpb24oZWFzaW5nKSkge1xuICAgICAgICByZXR1cm4gY3ViaWNCZXppZXJBc1N0cmluZyhlYXNpbmcpO1xuICAgIH1cbiAgICBlbHNlIGlmIChBcnJheS5pc0FycmF5KGVhc2luZykpIHtcbiAgICAgICAgcmV0dXJuIGVhc2luZy5tYXAoKHNlZ21lbnRFYXNpbmcpID0+IG1hcEVhc2luZ1RvTmF0aXZlRWFzaW5nKHNlZ21lbnRFYXNpbmcsIGR1cmF0aW9uKSB8fFxuICAgICAgICAgICAgc3VwcG9ydGVkV2FhcGlFYXNpbmcuZWFzZU91dCk7XG4gICAgfVxuICAgIGVsc2Uge1xuICAgICAgICByZXR1cm4gc3VwcG9ydGVkV2FhcGlFYXNpbmdbZWFzaW5nXTtcbiAgICB9XG59XG5cbmV4cG9ydCB7IG1hcEVhc2luZ1RvTmF0aXZlRWFzaW5nIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1tYXAtZWFzaW5nLm1qcy5tYXBcbiIsImltcG9ydCB7IG1hcEVhc2luZ1RvTmF0aXZlRWFzaW5nIH0gZnJvbSAnLi9lYXNpbmcvbWFwLWVhc2luZy5tanMnO1xuXG5mdW5jdGlvbiBzdGFydFdhYXBpQW5pbWF0aW9uKGVsZW1lbnQsIHZhbHVlTmFtZSwga2V5ZnJhbWVzLCB7IGRlbGF5ID0gMCwgZHVyYXRpb24gPSAzMDAsIHJlcGVhdCA9IDAsIHJlcGVhdFR5cGUgPSBcImxvb3BcIiwgZWFzZSA9IFwiZWFzZU91dFwiLCB0aW1lcywgfSA9IHt9LCBwc2V1ZG9FbGVtZW50ID0gdW5kZWZpbmVkKSB7XG4gICAgY29uc3Qga2V5ZnJhbWVPcHRpb25zID0ge1xuICAgICAgICBbdmFsdWVOYW1lXToga2V5ZnJhbWVzLFxuICAgIH07XG4gICAgaWYgKHRpbWVzKVxuICAgICAgICBrZXlmcmFtZU9wdGlvbnMub2Zmc2V0ID0gdGltZXM7XG4gICAgY29uc3QgZWFzaW5nID0gbWFwRWFzaW5nVG9OYXRpdmVFYXNpbmcoZWFzZSwgZHVyYXRpb24pO1xuICAgIC8qKlxuICAgICAqIElmIHRoaXMgaXMgYW4gZWFzaW5nIGFycmF5LCBhcHBseSB0byBrZXlmcmFtZXMsIG5vdCBhbmltYXRpb24gYXMgYSB3aG9sZVxuICAgICAqL1xuICAgIGlmIChBcnJheS5pc0FycmF5KGVhc2luZykpXG4gICAgICAgIGtleWZyYW1lT3B0aW9ucy5lYXNpbmcgPSBlYXNpbmc7XG4gICAgY29uc3Qgb3B0aW9ucyA9IHtcbiAgICAgICAgZGVsYXksXG4gICAgICAgIGR1cmF0aW9uLFxuICAgICAgICBlYXNpbmc6ICFBcnJheS5pc0FycmF5KGVhc2luZykgPyBlYXNpbmcgOiBcImxpbmVhclwiLFxuICAgICAgICBmaWxsOiBcImJvdGhcIixcbiAgICAgICAgaXRlcmF0aW9uczogcmVwZWF0ICsgMSxcbiAgICAgICAgZGlyZWN0aW9uOiByZXBlYXRUeXBlID09PSBcInJldmVyc2VcIiA/IFwiYWx0ZXJuYXRlXCIgOiBcIm5vcm1hbFwiLFxuICAgIH07XG4gICAgaWYgKHBzZXVkb0VsZW1lbnQpXG4gICAgICAgIG9wdGlvbnMucHNldWRvRWxlbWVudCA9IHBzZXVkb0VsZW1lbnQ7XG4gICAgcmV0dXJuIGVsZW1lbnQuYW5pbWF0ZShrZXlmcmFtZU9wdGlvbnMsIG9wdGlvbnMpO1xufVxuXG5leHBvcnQgeyBzdGFydFdhYXBpQW5pbWF0aW9uIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1zdGFydC13YWFwaS1hbmltYXRpb24ubWpzLm1hcFxuIiwiZnVuY3Rpb24gaXNHZW5lcmF0b3IodHlwZSkge1xuICAgIHJldHVybiB0eXBlb2YgdHlwZSA9PT0gXCJmdW5jdGlvblwiICYmIFwiYXBwbHlUb09wdGlvbnNcIiBpbiB0eXBlO1xufVxuXG5leHBvcnQgeyBpc0dlbmVyYXRvciB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9aXMtZ2VuZXJhdG9yLm1qcy5tYXBcbiIsImltcG9ydCB7IHN1cHBvcnRzTGluZWFyRWFzaW5nIH0gZnJvbSAnLi4vLi4vLi4vdXRpbHMvc3VwcG9ydHMvbGluZWFyLWVhc2luZy5tanMnO1xuaW1wb3J0IHsgaXNHZW5lcmF0b3IgfSBmcm9tICcuLi8uLi9nZW5lcmF0b3JzL3V0aWxzL2lzLWdlbmVyYXRvci5tanMnO1xuXG5mdW5jdGlvbiBhcHBseUdlbmVyYXRvck9wdGlvbnMoeyB0eXBlLCAuLi5vcHRpb25zIH0pIHtcbiAgICBpZiAoaXNHZW5lcmF0b3IodHlwZSkgJiYgc3VwcG9ydHNMaW5lYXJFYXNpbmcoKSkge1xuICAgICAgICByZXR1cm4gdHlwZS5hcHBseVRvT3B0aW9ucyhvcHRpb25zKTtcbiAgICB9XG4gICAgZWxzZSB7XG4gICAgICAgIG9wdGlvbnMuZHVyYXRpb24gPz8gKG9wdGlvbnMuZHVyYXRpb24gPSAzMDApO1xuICAgICAgICBvcHRpb25zLmVhc2UgPz8gKG9wdGlvbnMuZWFzZSA9IFwiZWFzZU91dFwiKTtcbiAgICB9XG4gICAgcmV0dXJuIG9wdGlvbnM7XG59XG5cbmV4cG9ydCB7IGFwcGx5R2VuZXJhdG9yT3B0aW9ucyB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9YXBwbHktZ2VuZXJhdG9yLm1qcy5tYXBcbiIsImltcG9ydCB7IGludmFyaWFudCwgbWlsbGlzZWNvbmRzVG9TZWNvbmRzLCBzZWNvbmRzVG9NaWxsaXNlY29uZHMsIG5vb3AgfSBmcm9tICdtb3Rpb24tdXRpbHMnO1xuaW1wb3J0IHsgc2V0U3R5bGUgfSBmcm9tICcuLi9yZW5kZXIvZG9tL3N0eWxlLXNldC5tanMnO1xuaW1wb3J0IHsgc3VwcG9ydHNTY3JvbGxUaW1lbGluZSB9IGZyb20gJy4uL3V0aWxzL3N1cHBvcnRzL3Njcm9sbC10aW1lbGluZS5tanMnO1xuaW1wb3J0IHsgZ2V0RmluYWxLZXlmcmFtZSB9IGZyb20gJy4va2V5ZnJhbWVzL2dldC1maW5hbC5tanMnO1xuaW1wb3J0IHsgV2l0aFByb21pc2UgfSBmcm9tICcuL3V0aWxzL1dpdGhQcm9taXNlLm1qcyc7XG5pbXBvcnQgeyBub3RpZnlBbmltYXRpb25TdGFydCB9IGZyb20gJy4vdXRpbHMvbm90aWZ5LWluc3BlY3Rvci5tanMnO1xuaW1wb3J0IHsgc3RhcnRXYWFwaUFuaW1hdGlvbiB9IGZyb20gJy4vd2FhcGkvc3RhcnQtd2FhcGktYW5pbWF0aW9uLm1qcyc7XG5pbXBvcnQgeyBhcHBseUdlbmVyYXRvck9wdGlvbnMgfSBmcm9tICcuL3dhYXBpL3V0aWxzL2FwcGx5LWdlbmVyYXRvci5tanMnO1xuXG4vKipcbiAqIE5hdGl2ZUFuaW1hdGlvbiBpbXBsZW1lbnRzIEFuaW1hdGlvblBsYXliYWNrQ29udHJvbHMgZm9yIHRoZSBicm93c2VyJ3MgV2ViIEFuaW1hdGlvbnMgQVBJLlxuICovXG5jbGFzcyBOYXRpdmVBbmltYXRpb24gZXh0ZW5kcyBXaXRoUHJvbWlzZSB7XG4gICAgY29uc3RydWN0b3Iob3B0aW9ucykge1xuICAgICAgICBzdXBlcigpO1xuICAgICAgICB0aGlzLmZpbmlzaGVkVGltZSA9IG51bGw7XG4gICAgICAgIHRoaXMuaXNTdG9wcGVkID0gZmFsc2U7XG4gICAgICAgIC8qKlxuICAgICAgICAgKiBUcmFja3MgYSBtYW51YWxseS1zZXQgc3RhcnQgdGltZSB0aGF0IHRha2VzIHByZWNlZGVuY2Ugb3ZlciBXQUFQSSdzXG4gICAgICAgICAqIGR5bmFtaWMgc3RhcnRUaW1lLiBUaGlzIGlzIGNsZWFyZWQgd2hlbiBwbGF5KCkgb3IgdGltZSBzZXR0ZXIgaXMgY2FsbGVkLFxuICAgICAgICAgKiBhbGxvd2luZyBXQUFQSSB0byB0YWtlIG92ZXIgdGltaW5nLlxuICAgICAgICAgKi9cbiAgICAgICAgdGhpcy5tYW51YWxTdGFydFRpbWUgPSBudWxsO1xuICAgICAgICBpZiAoIW9wdGlvbnMpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGNvbnN0IHsgZWxlbWVudCwgbmFtZSwga2V5ZnJhbWVzLCBwc2V1ZG9FbGVtZW50LCBhbGxvd0ZsYXR0ZW4gPSBmYWxzZSwgZmluYWxLZXlmcmFtZSwgb25Db21wbGV0ZSwgfSA9IG9wdGlvbnM7XG4gICAgICAgIHRoaXMuaXNQc2V1ZG9FbGVtZW50ID0gQm9vbGVhbihwc2V1ZG9FbGVtZW50KTtcbiAgICAgICAgdGhpcy5hbGxvd0ZsYXR0ZW4gPSBhbGxvd0ZsYXR0ZW47XG4gICAgICAgIHRoaXMub3B0aW9ucyA9IG9wdGlvbnM7XG4gICAgICAgIHR5cGVvZiBwcm9jZXNzICE9PSBcInVuZGVmaW5lZFwiICYmXG4gICAgICAgICAgICBwcm9jZXNzLmVudi5OT0RFX0VOViAhPT0gXCJwcm9kdWN0aW9uXCIgJiZcbiAgICAgICAgICAgIGludmFyaWFudCh0eXBlb2Ygb3B0aW9ucy50eXBlICE9PSBcInN0cmluZ1wiLCBgTWluaSBhbmltYXRlKCkgZG9lc24ndCBzdXBwb3J0IFwidHlwZVwiIGFzIGEgc3RyaW5nLmAsIFwibWluaS1zcHJpbmdcIik7XG4gICAgICAgIGNvbnN0IHRyYW5zaXRpb24gPSBhcHBseUdlbmVyYXRvck9wdGlvbnMob3B0aW9ucyk7XG4gICAgICAgIHRoaXMuYW5pbWF0aW9uID0gc3RhcnRXYWFwaUFuaW1hdGlvbihlbGVtZW50LCBuYW1lLCBrZXlmcmFtZXMsIHRyYW5zaXRpb24sIHBzZXVkb0VsZW1lbnQpO1xuICAgICAgICBpZiAodHJhbnNpdGlvbi5hdXRvcGxheSA9PT0gZmFsc2UpIHtcbiAgICAgICAgICAgIHRoaXMuYW5pbWF0aW9uLnBhdXNlKCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5hbmltYXRpb24ub25maW5pc2ggPSAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmZpbmlzaGVkVGltZSA9IHRoaXMudGltZTtcbiAgICAgICAgICAgIGlmICghcHNldWRvRWxlbWVudCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGtleWZyYW1lID0gZ2V0RmluYWxLZXlmcmFtZShrZXlmcmFtZXMsIHRoaXMub3B0aW9ucywgZmluYWxLZXlmcmFtZSwgdGhpcy5zcGVlZCk7XG4gICAgICAgICAgICAgICAgdGhpcy51cGRhdGVNb3Rpb25WYWx1ZT8uKGtleWZyYW1lKTtcbiAgICAgICAgICAgICAgICAvKipcbiAgICAgICAgICAgICAgICAgKiBJZiB3ZSBjYW4sIHdlIHdhbnQgdG8gY29tbWl0IHRoZSBmaW5hbCBzdHlsZSBhcyBzZXQgYnkgdGhlIHVzZXIsXG4gICAgICAgICAgICAgICAgICogcmF0aGVyIHRoYW4gdGhlIGNvbXB1dGVkIGtleWZyYW1lIHZhbHVlIHN1cHBsaWVkIGJ5IHRoZSBhbmltYXRpb24uXG4gICAgICAgICAgICAgICAgICogV2UgYWx3YXlzIGRvIHRoaXMsIGV2ZW4gd2hlbiBhIG1vdGlvbiB2YWx1ZSBpcyBwcmVzZW50LCB0byBwcmV2ZW50XG4gICAgICAgICAgICAgICAgICogYSB2aXN1YWwgZmxhc2ggaW4gRmlyZWZveCB3aGVyZSB0aGUgV0FBUEkgYW5pbWF0aW9uJ3MgZmlsbCBpcyByZW1vdmVkXG4gICAgICAgICAgICAgICAgICogZHVyaW5nIGNhbmNlbCgpIGJlZm9yZSB0aGUgc2NoZWR1bGVkIHJlbmRlciBjYW4gYXBwbHkgdGhlIGNvcnJlY3QgdmFsdWUuXG4gICAgICAgICAgICAgICAgICovXG4gICAgICAgICAgICAgICAgc2V0U3R5bGUoZWxlbWVudCwgbmFtZSwga2V5ZnJhbWUpO1xuICAgICAgICAgICAgICAgIHRoaXMuYW5pbWF0aW9uLmNhbmNlbCgpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgb25Db21wbGV0ZT8uKCk7XG4gICAgICAgICAgICB0aGlzLm5vdGlmeUZpbmlzaGVkKCk7XG4gICAgICAgIH07XG4gICAgICAgIG5vdGlmeUFuaW1hdGlvblN0YXJ0KHRoaXMsIG9wdGlvbnMsIHRyYW5zaXRpb24pO1xuICAgIH1cbiAgICBwbGF5KCkge1xuICAgICAgICBpZiAodGhpcy5pc1N0b3BwZWQpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIHRoaXMubWFudWFsU3RhcnRUaW1lID0gbnVsbDtcbiAgICAgICAgdGhpcy5hbmltYXRpb24ucGxheSgpO1xuICAgICAgICBpZiAodGhpcy5zdGF0ZSA9PT0gXCJmaW5pc2hlZFwiKSB7XG4gICAgICAgICAgICB0aGlzLnVwZGF0ZUZpbmlzaGVkKCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcGF1c2UoKSB7XG4gICAgICAgIHRoaXMuYW5pbWF0aW9uLnBhdXNlKCk7XG4gICAgfVxuICAgIGNvbXBsZXRlKCkge1xuICAgICAgICB0aGlzLmFuaW1hdGlvbi5maW5pc2g/LigpO1xuICAgIH1cbiAgICBjYW5jZWwoKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgICB0aGlzLmFuaW1hdGlvbi5jYW5jZWwoKTtcbiAgICAgICAgfVxuICAgICAgICBjYXRjaCAoZSkgeyB9XG4gICAgfVxuICAgIHN0b3AoKSB7XG4gICAgICAgIGlmICh0aGlzLmlzU3RvcHBlZClcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgdGhpcy5pc1N0b3BwZWQgPSB0cnVlO1xuICAgICAgICAvKipcbiAgICAgICAgICogQmVmb3JlIGl0cyBmaW5pc2ggZXZlbnQsIGEgZmluaXNoZWQgYW5pbWF0aW9uIChhbiBpbnN0YW50IG9uZSBpc1xuICAgICAgICAgKiBhcyBzb29uIGFzIGl0IHN0YXJ0cykgaXMgc3RpbGwgc2hvd2luZyBpdHMgZW5kLCBzbyBpdCdzIHN0b3BwZWRcbiAgICAgICAgICogbGlrZSBhIHJ1bm5pbmcgb25lLiBPdGhlcndpc2UgdGhhdCBldmVudCB3b3VsZCBhcHBseSBpdHMgZW5kXG4gICAgICAgICAqIG92ZXIgd2hhdGV2ZXIgYW5pbWF0ZXMgdGhlIHZhbHVlIG5leHQuXG4gICAgICAgICAqL1xuICAgICAgICBpZiAodGhpcy5zdGF0ZSA9PT0gXCJpZGxlXCIgfHwgdGhpcy5maW5pc2hlZFRpbWUgIT09IG51bGwpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGlmICh0aGlzLnVwZGF0ZU1vdGlvblZhbHVlKSB7XG4gICAgICAgICAgICB0aGlzLnVwZGF0ZU1vdGlvblZhbHVlKCk7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmNvbW1pdFN0eWxlcygpO1xuICAgICAgICB9XG4gICAgICAgIGlmICghdGhpcy5pc1BzZXVkb0VsZW1lbnQpIHtcbiAgICAgICAgICAgIHRoaXMuYW5pbWF0aW9uLm9uZmluaXNoID0gbnVsbDtcbiAgICAgICAgICAgIHRoaXMuY2FuY2VsKCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLyoqXG4gICAgICogV0FBUEkgZG9lc24ndCBuYXRpdmVseSBoYXZlIGFueSBpbnRlcnJ1cHRpb24gY2FwYWJpbGl0aWVzLlxuICAgICAqXG4gICAgICogSW4gdGhpcyBtZXRob2QsIHdlIGNvbW1pdCBzdHlsZXMgYmFjayB0byB0aGUgRE9NIGJlZm9yZSBjYW5jZWxsaW5nXG4gICAgICogdGhlIGFuaW1hdGlvbi5cbiAgICAgKlxuICAgICAqIFRoaXMgaXMgZGVzaWduZWQgdG8gYmUgb3ZlcnJpZGRlbiBieSBOYXRpdmVBbmltYXRpb25FeHRlbmRlZCwgd2hpY2hcbiAgICAgKiB3aWxsIGNyZWF0ZSBhIHJlbmRlcmxlc3MgSlMgYW5pbWF0aW9uIGFuZCBzYW1wbGUgaXQgdHdpY2UgdG8gY2FsY3VsYXRlXG4gICAgICogaXRzIGN1cnJlbnQgdmFsdWUsIFwicHJldmlvdXNcIiB2YWx1ZSwgYW5kIHRoZXJlZm9yZSBhbGxvd1xuICAgICAqIE1vdGlvbiB0byBhbHNvIGNvcnJlY3RseSBjYWxjdWxhdGUgdmVsb2NpdHkgZm9yIGFueSBzdWJzZXF1ZW50IGFuaW1hdGlvblxuICAgICAqIHdoaWxlIGRlZmVycmluZyB0aGUgY29tbWl0IHVudGlsIHRoZSBuZXh0IGFuaW1hdGlvbiBmcmFtZS5cbiAgICAgKi9cbiAgICBjb21taXRTdHlsZXMoKSB7XG4gICAgICAgIGNvbnN0IGVsZW1lbnQgPSB0aGlzLm9wdGlvbnM/LmVsZW1lbnQ7XG4gICAgICAgIGlmICghdGhpcy5pc1BzZXVkb0VsZW1lbnQgJiYgZWxlbWVudD8uaXNDb25uZWN0ZWQpIHtcbiAgICAgICAgICAgIHRoaXMuYW5pbWF0aW9uLmNvbW1pdFN0eWxlcz8uKCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgZ2V0IGR1cmF0aW9uKCkge1xuICAgICAgICBjb25zdCBkdXJhdGlvbiA9IHRoaXMuYW5pbWF0aW9uLmVmZmVjdD8uZ2V0Q29tcHV0ZWRUaW1pbmc/LigpLmR1cmF0aW9uIHx8IDA7XG4gICAgICAgIHJldHVybiBtaWxsaXNlY29uZHNUb1NlY29uZHMoTnVtYmVyKGR1cmF0aW9uKSk7XG4gICAgfVxuICAgIGdldCBpdGVyYXRpb25EdXJhdGlvbigpIHtcbiAgICAgICAgY29uc3QgeyBkZWxheSA9IDAgfSA9IHRoaXMub3B0aW9ucyB8fCB7fTtcbiAgICAgICAgcmV0dXJuIHRoaXMuZHVyYXRpb24gKyBtaWxsaXNlY29uZHNUb1NlY29uZHMoZGVsYXkpO1xuICAgIH1cbiAgICBnZXQgdGltZSgpIHtcbiAgICAgICAgcmV0dXJuIG1pbGxpc2Vjb25kc1RvU2Vjb25kcyhOdW1iZXIodGhpcy5hbmltYXRpb24uY3VycmVudFRpbWUpIHx8IDApO1xuICAgIH1cbiAgICBzZXQgdGltZShuZXdUaW1lKSB7XG4gICAgICAgIGNvbnN0IHdhc0ZpbmlzaGVkID0gdGhpcy5maW5pc2hlZFRpbWUgIT09IG51bGw7XG4gICAgICAgIHRoaXMubWFudWFsU3RhcnRUaW1lID0gbnVsbDtcbiAgICAgICAgdGhpcy5maW5pc2hlZFRpbWUgPSBudWxsO1xuICAgICAgICB0aGlzLmFuaW1hdGlvbi5jdXJyZW50VGltZSA9IHNlY29uZHNUb01pbGxpc2Vjb25kcyhuZXdUaW1lKTtcbiAgICAgICAgaWYgKHdhc0ZpbmlzaGVkKSB7XG4gICAgICAgICAgICB0aGlzLmFuaW1hdGlvbi5wYXVzZSgpO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFRoZSBwbGF5YmFjayBzcGVlZCBvZiB0aGUgYW5pbWF0aW9uLlxuICAgICAqIDEgPSBub3JtYWwgc3BlZWQsIDIgPSBkb3VibGUgc3BlZWQsIDAuNSA9IGhhbGYgc3BlZWQuXG4gICAgICovXG4gICAgZ2V0IHNwZWVkKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5hbmltYXRpb24ucGxheWJhY2tSYXRlO1xuICAgIH1cbiAgICBzZXQgc3BlZWQobmV3U3BlZWQpIHtcbiAgICAgICAgLy8gQWxsb3cgYmFja3dhcmRzIHBsYXliYWNrIGFmdGVyIGZpbmlzaGluZ1xuICAgICAgICBpZiAobmV3U3BlZWQgPCAwKVxuICAgICAgICAgICAgdGhpcy5maW5pc2hlZFRpbWUgPSBudWxsO1xuICAgICAgICB0aGlzLmFuaW1hdGlvbi5wbGF5YmFja1JhdGUgPSBuZXdTcGVlZDtcbiAgICB9XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5maW5pc2hlZFRpbWUgIT09IG51bGxcbiAgICAgICAgICAgID8gXCJmaW5pc2hlZFwiXG4gICAgICAgICAgICA6IHRoaXMuYW5pbWF0aW9uLnBsYXlTdGF0ZTtcbiAgICB9XG4gICAgZ2V0IHN0YXJ0VGltZSgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMubWFudWFsU3RhcnRUaW1lID8/IE51bWJlcih0aGlzLmFuaW1hdGlvbi5zdGFydFRpbWUpO1xuICAgIH1cbiAgICBzZXQgc3RhcnRUaW1lKG5ld1N0YXJ0VGltZSkge1xuICAgICAgICB0aGlzLm1hbnVhbFN0YXJ0VGltZSA9IHRoaXMuYW5pbWF0aW9uLnN0YXJ0VGltZSA9IG5ld1N0YXJ0VGltZTtcbiAgICB9XG4gICAgLyoqXG4gICAgICogQXR0YWNoZXMgYSB0aW1lbGluZSB0byB0aGUgYW5pbWF0aW9uLCBmb3IgaW5zdGFuY2UgdGhlIGBTY3JvbGxUaW1lbGluZWAuXG4gICAgICovXG4gICAgYXR0YWNoVGltZWxpbmUoeyB0aW1lbGluZSwgb25BdHRhY2gsIG9ic2VydmUsIH0pIHtcbiAgICAgICAgaWYgKHRoaXMuYWxsb3dGbGF0dGVuKSB7XG4gICAgICAgICAgICB0aGlzLmFuaW1hdGlvbi5lZmZlY3Q/LnVwZGF0ZVRpbWluZyh7IGVhc2luZzogXCJsaW5lYXJcIiB9KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmFuaW1hdGlvbi5vbmZpbmlzaCA9IG51bGw7XG4gICAgICAgIGlmICh0aW1lbGluZSAmJiBzdXBwb3J0c1Njcm9sbFRpbWVsaW5lKCkpIHtcbiAgICAgICAgICAgIHRoaXMuYW5pbWF0aW9uLnRpbWVsaW5lID0gdGltZWxpbmU7XG4gICAgICAgICAgICBvbkF0dGFjaD8uKHRoaXMuYW5pbWF0aW9uKTtcbiAgICAgICAgICAgIHJldHVybiBub29wO1xuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgcmV0dXJuIG9ic2VydmUodGhpcyk7XG4gICAgICAgIH1cbiAgICB9XG59XG5cbmV4cG9ydCB7IE5hdGl2ZUFuaW1hdGlvbiB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9TmF0aXZlQW5pbWF0aW9uLm1qcy5tYXBcbiIsImNsYXNzIEdyb3VwQW5pbWF0aW9uIHtcbiAgICBjb25zdHJ1Y3RvcihhbmltYXRpb25zKSB7XG4gICAgICAgIC8vIEJvdW5kIHRvIGFjY29tbW9kYXRlIGNvbW1vbiBgcmV0dXJuIGFuaW1hdGlvbi5zdG9wYCBwYXR0ZXJuXG4gICAgICAgIHRoaXMuc3RvcCA9ICgpID0+IHRoaXMucnVuQWxsKFwic3RvcFwiKTtcbiAgICAgICAgdGhpcy5hbmltYXRpb25zID0gYW5pbWF0aW9ucy5maWx0ZXIoQm9vbGVhbik7XG4gICAgfVxuICAgIGdldCBmaW5pc2hlZCgpIHtcbiAgICAgICAgcmV0dXJuIFByb21pc2UuYWxsKHRoaXMuYW5pbWF0aW9ucy5tYXAoKGFuaW1hdGlvbikgPT4gYW5pbWF0aW9uLmZpbmlzaGVkKSk7XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFRPRE86IEZpbHRlciBvdXQgY2FuY2VsbGVkIG9yIHN0b3BwZWQgYW5pbWF0aW9ucyBiZWZvcmUgcmV0dXJuaW5nXG4gICAgICovXG4gICAgZ2V0QWxsKHByb3BOYW1lKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmFuaW1hdGlvbnNbMF1bcHJvcE5hbWVdO1xuICAgIH1cbiAgICBzZXRBbGwocHJvcE5hbWUsIG5ld1ZhbHVlKSB7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5hbmltYXRpb25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICB0aGlzLmFuaW1hdGlvbnNbaV1bcHJvcE5hbWVdID0gbmV3VmFsdWU7XG4gICAgICAgIH1cbiAgICB9XG4gICAgYXR0YWNoVGltZWxpbmUodGltZWxpbmUpIHtcbiAgICAgICAgY29uc3Qgc3Vic2NyaXB0aW9ucyA9IHRoaXMuYW5pbWF0aW9ucy5tYXAoKGFuaW1hdGlvbikgPT4gYW5pbWF0aW9uLmF0dGFjaFRpbWVsaW5lKHRpbWVsaW5lKSk7XG4gICAgICAgIHJldHVybiAoKSA9PiB7XG4gICAgICAgICAgICBzdWJzY3JpcHRpb25zLmZvckVhY2goKGNhbmNlbCwgaSkgPT4ge1xuICAgICAgICAgICAgICAgIGNhbmNlbCAmJiBjYW5jZWwoKTtcbiAgICAgICAgICAgICAgICB0aGlzLmFuaW1hdGlvbnNbaV0uc3RvcCgpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH07XG4gICAgfVxuICAgIGdldCB0aW1lKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5nZXRBbGwoXCJ0aW1lXCIpO1xuICAgIH1cbiAgICBzZXQgdGltZSh0aW1lKSB7XG4gICAgICAgIHRoaXMuc2V0QWxsKFwidGltZVwiLCB0aW1lKTtcbiAgICB9XG4gICAgZ2V0IHNwZWVkKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5nZXRBbGwoXCJzcGVlZFwiKTtcbiAgICB9XG4gICAgc2V0IHNwZWVkKHNwZWVkKSB7XG4gICAgICAgIHRoaXMuc2V0QWxsKFwic3BlZWRcIiwgc3BlZWQpO1xuICAgIH1cbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmdldEFsbChcInN0YXRlXCIpO1xuICAgIH1cbiAgICBnZXQgc3RhcnRUaW1lKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5nZXRBbGwoXCJzdGFydFRpbWVcIik7XG4gICAgfVxuICAgIGdldCBkdXJhdGlvbigpIHtcbiAgICAgICAgcmV0dXJuIGdldE1heCh0aGlzLmFuaW1hdGlvbnMsIFwiZHVyYXRpb25cIik7XG4gICAgfVxuICAgIGdldCBpdGVyYXRpb25EdXJhdGlvbigpIHtcbiAgICAgICAgcmV0dXJuIGdldE1heCh0aGlzLmFuaW1hdGlvbnMsIFwiaXRlcmF0aW9uRHVyYXRpb25cIik7XG4gICAgfVxuICAgIHJ1bkFsbChtZXRob2ROYW1lKSB7XG4gICAgICAgIHRoaXMuYW5pbWF0aW9ucy5mb3JFYWNoKChjb250cm9scykgPT4gY29udHJvbHNbbWV0aG9kTmFtZV0oKSk7XG4gICAgfVxuICAgIHBsYXkoKSB7XG4gICAgICAgIHRoaXMucnVuQWxsKFwicGxheVwiKTtcbiAgICB9XG4gICAgcGF1c2UoKSB7XG4gICAgICAgIHRoaXMucnVuQWxsKFwicGF1c2VcIik7XG4gICAgfVxuICAgIGNhbmNlbCgpIHtcbiAgICAgICAgdGhpcy5ydW5BbGwoXCJjYW5jZWxcIik7XG4gICAgfVxuICAgIGNvbXBsZXRlKCkge1xuICAgICAgICB0aGlzLnJ1bkFsbChcImNvbXBsZXRlXCIpO1xuICAgIH1cbn1cbmZ1bmN0aW9uIGdldE1heChhbmltYXRpb25zLCBwcm9wTmFtZSkge1xuICAgIGxldCBtYXggPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYW5pbWF0aW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCB2YWx1ZSA9IGFuaW1hdGlvbnNbaV1bcHJvcE5hbWVdO1xuICAgICAgICBpZiAodmFsdWUgIT09IG51bGwgJiYgdmFsdWUgPiBtYXgpIHtcbiAgICAgICAgICAgIG1heCA9IHZhbHVlO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJldHVybiBtYXg7XG59XG5cbmV4cG9ydCB7IEdyb3VwQW5pbWF0aW9uIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1Hcm91cEFuaW1hdGlvbi5tanMubWFwXG4iLCJpbXBvcnQgeyBHcm91cEFuaW1hdGlvbiB9IGZyb20gJy4vR3JvdXBBbmltYXRpb24ubWpzJztcblxuY2xhc3MgR3JvdXBBbmltYXRpb25XaXRoVGhlbiBleHRlbmRzIEdyb3VwQW5pbWF0aW9uIHtcbiAgICB0aGVuKG9uUmVzb2x2ZSwgX29uUmVqZWN0KSB7XG4gICAgICAgIHJldHVybiB0aGlzLmZpbmlzaGVkLmZpbmFsbHkob25SZXNvbHZlKS50aGVuKCgpID0+IHsgfSk7XG4gICAgfVxufVxuXG5leHBvcnQgeyBHcm91cEFuaW1hdGlvbldpdGhUaGVuIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1Hcm91cEFuaW1hdGlvbldpdGhUaGVuLm1qcy5tYXBcbiIsImNvbnN0IGFuaW1hdGlvbk1hcHMgPSBuZXcgV2Vha01hcCgpO1xuY29uc3QgYW5pbWF0aW9uTWFwS2V5ID0gKG5hbWUsIHBzZXVkb0VsZW1lbnQgPSBcIlwiKSA9PiBgJHtuYW1lfToke3BzZXVkb0VsZW1lbnR9YDtcbmZ1bmN0aW9uIGdldEFuaW1hdGlvbk1hcChlbGVtZW50KSB7XG4gICAgbGV0IG1hcCA9IGFuaW1hdGlvbk1hcHMuZ2V0KGVsZW1lbnQpO1xuICAgIGlmICghbWFwKSB7XG4gICAgICAgIG1hcCA9IG5ldyBNYXAoKTtcbiAgICAgICAgYW5pbWF0aW9uTWFwcy5zZXQoZWxlbWVudCwgbWFwKTtcbiAgICB9XG4gICAgcmV0dXJuIG1hcDtcbn1cblxuZXhwb3J0IHsgYW5pbWF0aW9uTWFwS2V5LCBnZXRBbmltYXRpb25NYXAgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWFjdGl2ZS1hbmltYXRpb25zLm1qcy5tYXBcbiIsIi8qKlxuICogSWYgYHRyYW5zaXRpb25gIGhhcyBgaW5oZXJpdDogdHJ1ZWAsIHNoYWxsb3ctbWVyZ2UgaXQgd2l0aFxuICogYHBhcmVudFRyYW5zaXRpb25gIChjaGlsZCBrZXlzIHdpbikgYW5kIHN0cmlwIHRoZSBgaW5oZXJpdGAga2V5LlxuICogT3RoZXJ3aXNlIHJldHVybiBgdHJhbnNpdGlvbmAgdW5jaGFuZ2VkLlxuICovXG5mdW5jdGlvbiByZXNvbHZlVHJhbnNpdGlvbih0cmFuc2l0aW9uLCBwYXJlbnRUcmFuc2l0aW9uKSB7XG4gICAgaWYgKHRyYW5zaXRpb24/LmluaGVyaXQgJiYgcGFyZW50VHJhbnNpdGlvbikge1xuICAgICAgICBjb25zdCB7IGluaGVyaXQ6IF8sIC4uLnJlc3QgfSA9IHRyYW5zaXRpb247XG4gICAgICAgIHJldHVybiB7IC4uLnBhcmVudFRyYW5zaXRpb24sIC4uLnJlc3QgfTtcbiAgICB9XG4gICAgcmV0dXJuIHRyYW5zaXRpb247XG59XG5cbmV4cG9ydCB7IHJlc29sdmVUcmFuc2l0aW9uIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1yZXNvbHZlLXRyYW5zaXRpb24ubWpzLm1hcFxuIiwiaW1wb3J0IHsgcmVzb2x2ZVRyYW5zaXRpb24gfSBmcm9tICcuL3Jlc29sdmUtdHJhbnNpdGlvbi5tanMnO1xuXG5mdW5jdGlvbiBnZXRWYWx1ZVRyYW5zaXRpb24odHJhbnNpdGlvbiwga2V5KSB7XG4gICAgY29uc3QgdmFsdWVUcmFuc2l0aW9uID0gdHJhbnNpdGlvbj8uW2tleV0gPz9cbiAgICAgICAgdHJhbnNpdGlvbj8uW1wiZGVmYXVsdFwiXSA/P1xuICAgICAgICB0cmFuc2l0aW9uO1xuICAgIGlmICh2YWx1ZVRyYW5zaXRpb24gIT09IHRyYW5zaXRpb24pIHtcbiAgICAgICAgcmV0dXJuIHJlc29sdmVUcmFuc2l0aW9uKHZhbHVlVHJhbnNpdGlvbiwgdHJhbnNpdGlvbik7XG4gICAgfVxuICAgIHJldHVybiB2YWx1ZVRyYW5zaXRpb247XG59XG5cbmV4cG9ydCB7IGdldFZhbHVlVHJhbnNpdGlvbiB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9Z2V0LXZhbHVlLXRyYW5zaXRpb24ubWpzLm1hcFxuIiwiLyoqXG4gKiBUaGUgZm91ciBjb3JuZXItcmFkaXVzIGxvbmdoYW5kcy4gU2hhcmVkIHNvIHRoZSBwcm9qZWN0aW9uIG1peGVyLCBzY2FsZVxuICogY29ycmVjdG9yLCBXQUFQSSBweC12YWx1ZSBzZXQgYW5kIHZpZXctdHJhbnNpdGlvbiBjcm9wIHBhc3MgZG9uJ3QgZWFjaCBjYXJyeVxuICogdGhlaXIgb3duIGNvcHkuIE9yZGVyIGlzIGlycmVsZXZhbnQgLSBldmVyeSBjb25zdW1lciBtaXhlcy9jb3JyZWN0cy9hbmltYXRlc1xuICogZWFjaCBjb3JuZXIgaW5kZXBlbmRlbnRseS5cbiAqL1xuY29uc3QgY29ybmVyUmFkaXVzUHJvcHMgPSBbXG4gICAgXCJib3JkZXJUb3BMZWZ0UmFkaXVzXCIsXG4gICAgXCJib3JkZXJUb3BSaWdodFJhZGl1c1wiLFxuICAgIFwiYm9yZGVyQm90dG9tUmlnaHRSYWRpdXNcIixcbiAgICBcImJvcmRlckJvdHRvbUxlZnRSYWRpdXNcIixcbl07XG5cbmV4cG9ydCB7IGNvcm5lclJhZGl1c1Byb3BzIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1ib3JkZXItcmFkaXVzLm1qcy5tYXBcbiIsImltcG9ydCB7IGNvcm5lclJhZGl1c1Byb3BzIH0gZnJvbSAnLi4vLi4vLi4vdXRpbHMvYm9yZGVyLXJhZGl1cy5tanMnO1xuXG5jb25zdCBweFZhbHVlcyA9IG5ldyBTZXQoW1xuICAgIC8vIEJvcmRlciBwcm9wc1xuICAgIFwiYm9yZGVyV2lkdGhcIixcbiAgICBcImJvcmRlclRvcFdpZHRoXCIsXG4gICAgXCJib3JkZXJSaWdodFdpZHRoXCIsXG4gICAgXCJib3JkZXJCb3R0b21XaWR0aFwiLFxuICAgIFwiYm9yZGVyTGVmdFdpZHRoXCIsXG4gICAgXCJib3JkZXJSYWRpdXNcIixcbiAgICAuLi5jb3JuZXJSYWRpdXNQcm9wcyxcbiAgICAvLyBQb3NpdGlvbmluZyBwcm9wc1xuICAgIFwid2lkdGhcIixcbiAgICBcIm1heFdpZHRoXCIsXG4gICAgXCJoZWlnaHRcIixcbiAgICBcIm1heEhlaWdodFwiLFxuICAgIFwidG9wXCIsXG4gICAgXCJyaWdodFwiLFxuICAgIFwiYm90dG9tXCIsXG4gICAgXCJsZWZ0XCIsXG4gICAgXCJpbnNldFwiLFxuICAgIFwiaW5zZXRCbG9ja1wiLFxuICAgIFwiaW5zZXRCbG9ja1N0YXJ0XCIsXG4gICAgXCJpbnNldEJsb2NrRW5kXCIsXG4gICAgXCJpbnNldElubGluZVwiLFxuICAgIFwiaW5zZXRJbmxpbmVTdGFydFwiLFxuICAgIFwiaW5zZXRJbmxpbmVFbmRcIixcbiAgICAvLyBTcGFjaW5nIHByb3BzXG4gICAgXCJwYWRkaW5nXCIsXG4gICAgXCJwYWRkaW5nVG9wXCIsXG4gICAgXCJwYWRkaW5nUmlnaHRcIixcbiAgICBcInBhZGRpbmdCb3R0b21cIixcbiAgICBcInBhZGRpbmdMZWZ0XCIsXG4gICAgXCJwYWRkaW5nQmxvY2tcIixcbiAgICBcInBhZGRpbmdCbG9ja1N0YXJ0XCIsXG4gICAgXCJwYWRkaW5nQmxvY2tFbmRcIixcbiAgICBcInBhZGRpbmdJbmxpbmVcIixcbiAgICBcInBhZGRpbmdJbmxpbmVTdGFydFwiLFxuICAgIFwicGFkZGluZ0lubGluZUVuZFwiLFxuICAgIFwibWFyZ2luXCIsXG4gICAgXCJtYXJnaW5Ub3BcIixcbiAgICBcIm1hcmdpblJpZ2h0XCIsXG4gICAgXCJtYXJnaW5Cb3R0b21cIixcbiAgICBcIm1hcmdpbkxlZnRcIixcbiAgICBcIm1hcmdpbkJsb2NrXCIsXG4gICAgXCJtYXJnaW5CbG9ja1N0YXJ0XCIsXG4gICAgXCJtYXJnaW5CbG9ja0VuZFwiLFxuICAgIFwibWFyZ2luSW5saW5lXCIsXG4gICAgXCJtYXJnaW5JbmxpbmVTdGFydFwiLFxuICAgIFwibWFyZ2luSW5saW5lRW5kXCIsXG4gICAgLy8gVHlwb2dyYXBoeVxuICAgIFwiZm9udFNpemVcIixcbiAgICAvLyBNaXNjXG4gICAgXCJiYWNrZ3JvdW5kUG9zaXRpb25YXCIsXG4gICAgXCJiYWNrZ3JvdW5kUG9zaXRpb25ZXCIsXG5dKTtcblxuZXhwb3J0IHsgcHhWYWx1ZXMgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXB4LXZhbHVlcy5tanMubWFwXG4iLCJpbXBvcnQgeyBweFZhbHVlcyB9IGZyb20gJy4uLy4uL3dhYXBpL3V0aWxzL3B4LXZhbHVlcy5tanMnO1xuXG5mdW5jdGlvbiBhcHBseVB4RGVmYXVsdHMoa2V5ZnJhbWVzLCBuYW1lKSB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBrZXlmcmFtZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHR5cGVvZiBrZXlmcmFtZXNbaV0gPT09IFwibnVtYmVyXCIgJiYgcHhWYWx1ZXMuaGFzKG5hbWUpKSB7XG4gICAgICAgICAgICBrZXlmcmFtZXNbaV0gPSBrZXlmcmFtZXNbaV0gKyBcInB4XCI7XG4gICAgICAgIH1cbiAgICB9XG59XG5cbmV4cG9ydCB7IGFwcGx5UHhEZWZhdWx0cyB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9YXBwbHktcHgtZGVmYXVsdHMubWpzLm1hcFxuIiwiaW1wb3J0IHsgaXNDU1NWYXIgfSBmcm9tICcuL2lzLWNzcy12YXIubWpzJztcblxuZnVuY3Rpb24gZ2V0Q29tcHV0ZWRTdHlsZShlbGVtZW50LCBuYW1lKSB7XG4gICAgY29uc3QgY29tcHV0ZWRTdHlsZSA9IHdpbmRvdy5nZXRDb21wdXRlZFN0eWxlKGVsZW1lbnQpO1xuICAgIHJldHVybiBpc0NTU1ZhcihuYW1lKVxuICAgICAgICA/IGNvbXB1dGVkU3R5bGUuZ2V0UHJvcGVydHlWYWx1ZShuYW1lKVxuICAgICAgICA6IGNvbXB1dGVkU3R5bGVbbmFtZV07XG59XG5cbmV4cG9ydCB7IGdldENvbXB1dGVkU3R5bGUgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXN0eWxlLWNvbXB1dGVkLm1qcy5tYXBcbiIsImltcG9ydCB7IHJlc29sdmVFbGVtZW50cywgZ2V0VmFsdWVUcmFuc2l0aW9uLCBnZXRBbmltYXRpb25NYXAsIGFuaW1hdGlvbk1hcEtleSwgZ2V0Q29tcHV0ZWRTdHlsZSwgZmlsbFdpbGRjYXJkcywgYXBwbHlQeERlZmF1bHRzLCBOYXRpdmVBbmltYXRpb24gfSBmcm9tICdtb3Rpb24tZG9tJztcbmltcG9ydCB7IGludmFyaWFudCwgc2Vjb25kc1RvTWlsbGlzZWNvbmRzIH0gZnJvbSAnbW90aW9uLXV0aWxzJztcblxuZnVuY3Rpb24gYW5pbWF0ZUVsZW1lbnRzKGVsZW1lbnRPclNlbGVjdG9yLCBrZXlmcmFtZXMsIG9wdGlvbnMsIHNjb3BlKSB7XG4gICAgLy8gR3JhY2VmdWxseSBoYW5kbGUgbnVsbC91bmRlZmluZWQgZWxlbWVudHMgKGUuZy4sIGZyb20gcXVlcnlTZWxlY3RvciByZXR1cm5pbmcgbnVsbClcbiAgICBpZiAoZWxlbWVudE9yU2VsZWN0b3IgPT0gbnVsbCkge1xuICAgICAgICByZXR1cm4gW107XG4gICAgfVxuICAgIGNvbnN0IGVsZW1lbnRzID0gcmVzb2x2ZUVsZW1lbnRzKGVsZW1lbnRPclNlbGVjdG9yLCBzY29wZSk7XG4gICAgY29uc3QgbnVtRWxlbWVudHMgPSBlbGVtZW50cy5sZW5ndGg7XG4gICAgdHlwZW9mIHByb2Nlc3MgIT09IFwidW5kZWZpbmVkXCIgJiZcbiAgICAgICAgcHJvY2Vzcy5lbnYuTk9ERV9FTlYgIT09IFwicHJvZHVjdGlvblwiICYmXG4gICAgICAgIGludmFyaWFudChCb29sZWFuKG51bUVsZW1lbnRzKSwgXCJObyB2YWxpZCBlbGVtZW50cyBwcm92aWRlZC5cIiwgXCJuby12YWxpZC1lbGVtZW50c1wiKTtcbiAgICAvKipcbiAgICAgKiBXQUFQSSBkb2Vzbid0IHN1cHBvcnQgaW50ZXJydXB0aW5nIGFuaW1hdGlvbnMuXG4gICAgICpcbiAgICAgKiBUaGVyZWZvcmUsIHN0YXJ0aW5nIGFuaW1hdGlvbnMgcmVxdWlyZXMgYSB0aHJlZS1zdGVwIHByb2Nlc3M6XG4gICAgICogMS4gU3RvcCBleGlzdGluZyBhbmltYXRpb25zICh3cml0ZSBzdHlsZXMgdG8gRE9NKVxuICAgICAqIDIuIFJlc29sdmUga2V5ZnJhbWVzIChyZWFkIHN0eWxlcyBmcm9tIERPTSlcbiAgICAgKiAzLiBDcmVhdGUgbmV3IGFuaW1hdGlvbnMgKHdyaXRlIHN0eWxlcyB0byBET00pXG4gICAgICpcbiAgICAgKiBUaGUgaHlicmlkIGBhbmltYXRlKClgIGZ1bmN0aW9uIHVzZXMgQXN5bmNBbmltYXRpb24gdG8gcmVzb2x2ZVxuICAgICAqIGtleWZyYW1lcyBiZWZvcmUgY3JlYXRpbmcgbmV3IGFuaW1hdGlvbnMsIHdoaWNoIHJlbW92ZXMgc3R5bGVcbiAgICAgKiB0aHJhc2hpbmcuIEhlcmUsIHdlIGhhdmUgbXVjaCBzdHJpY3RlciBmaWxlc2l6ZSBjb25zdHJhaW50cy5cbiAgICAgKiBUaGVyZWZvcmUgd2UgZG8gdGhpcyBpbiBhIHN5bmNocm9ub3VzIHdheSB0aGF0IGVuc3VyZXMgdGhhdFxuICAgICAqIGF0IGxlYXN0IHdpdGhpbiBgYW5pbWF0ZSgpYCBjYWxscyB0aGVyZSBpcyBubyBzdHlsZSB0aHJhc2hpbmcuXG4gICAgICpcbiAgICAgKiBJbiB0aGUgbW90aW9uLW5hdGl2ZS1hbmltYXRlLW1pbmktaW50ZXJydXB0IGJlbmNobWFyayB0aGlzXG4gICAgICogd2FzIDgwJSBmYXN0ZXIgdGhhbiBhIHNpbmdsZSBsb29wLlxuICAgICAqL1xuICAgIGNvbnN0IGFuaW1hdGlvbkRlZmluaXRpb25zID0gW107XG4gICAgLyoqXG4gICAgICogU3RlcCAxOiBCdWlsZCBvcHRpb25zIGFuZCBzdG9wIGV4aXN0aW5nIGFuaW1hdGlvbnMgKHdyaXRlKVxuICAgICAqL1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbnVtRWxlbWVudHM7IGkrKykge1xuICAgICAgICBjb25zdCBlbGVtZW50ID0gZWxlbWVudHNbaV07XG4gICAgICAgIGNvbnN0IGVsZW1lbnRUcmFuc2l0aW9uID0geyAuLi5vcHRpb25zIH07XG4gICAgICAgIC8qKlxuICAgICAgICAgKiBSZXNvbHZlIHN0YWdnZXIgZnVuY3Rpb24gaWYgcHJvdmlkZWQuXG4gICAgICAgICAqL1xuICAgICAgICBpZiAodHlwZW9mIGVsZW1lbnRUcmFuc2l0aW9uLmRlbGF5ID09PSBcImZ1bmN0aW9uXCIpIHtcbiAgICAgICAgICAgIGVsZW1lbnRUcmFuc2l0aW9uLmRlbGF5ID0gZWxlbWVudFRyYW5zaXRpb24uZGVsYXkoaSwgbnVtRWxlbWVudHMpO1xuICAgICAgICB9XG4gICAgICAgIGZvciAoY29uc3QgdmFsdWVOYW1lIGluIGtleWZyYW1lcykge1xuICAgICAgICAgICAgbGV0IHZhbHVlS2V5ZnJhbWVzID0ga2V5ZnJhbWVzW3ZhbHVlTmFtZV07XG4gICAgICAgICAgICBpZiAoIUFycmF5LmlzQXJyYXkodmFsdWVLZXlmcmFtZXMpKSB7XG4gICAgICAgICAgICAgICAgdmFsdWVLZXlmcmFtZXMgPSBbdmFsdWVLZXlmcmFtZXNdO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgdmFsdWVPcHRpb25zID0ge1xuICAgICAgICAgICAgICAgIC4uLmdldFZhbHVlVHJhbnNpdGlvbihlbGVtZW50VHJhbnNpdGlvbiwgdmFsdWVOYW1lKSxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICB2YWx1ZU9wdGlvbnMuZHVyYXRpb24gJiYgKHZhbHVlT3B0aW9ucy5kdXJhdGlvbiA9IHNlY29uZHNUb01pbGxpc2Vjb25kcyh2YWx1ZU9wdGlvbnMuZHVyYXRpb24pKTtcbiAgICAgICAgICAgIHZhbHVlT3B0aW9ucy5kZWxheSAmJiAodmFsdWVPcHRpb25zLmRlbGF5ID0gc2Vjb25kc1RvTWlsbGlzZWNvbmRzKHZhbHVlT3B0aW9ucy5kZWxheSkpO1xuICAgICAgICAgICAgLyoqXG4gICAgICAgICAgICAgKiBJZiB0aGVyZSdzIGFuIGV4aXN0aW5nIGFuaW1hdGlvbiBwbGF5aW5nIG9uIHRoaXMgZWxlbWVudCB0aGVuIHN0b3AgaXRcbiAgICAgICAgICAgICAqIGJlZm9yZSBjcmVhdGluZyBhIG5ldyBvbmUuXG4gICAgICAgICAgICAgKi9cbiAgICAgICAgICAgIGNvbnN0IG1hcCA9IGdldEFuaW1hdGlvbk1hcChlbGVtZW50KTtcbiAgICAgICAgICAgIGNvbnN0IGtleSA9IGFuaW1hdGlvbk1hcEtleSh2YWx1ZU5hbWUsIHZhbHVlT3B0aW9ucy5wc2V1ZG9FbGVtZW50IHx8IFwiXCIpO1xuICAgICAgICAgICAgY29uc3QgY3VycmVudEFuaW1hdGlvbiA9IG1hcC5nZXQoa2V5KTtcbiAgICAgICAgICAgIGN1cnJlbnRBbmltYXRpb24gJiYgY3VycmVudEFuaW1hdGlvbi5zdG9wKCk7XG4gICAgICAgICAgICBhbmltYXRpb25EZWZpbml0aW9ucy5wdXNoKHtcbiAgICAgICAgICAgICAgICBtYXAsXG4gICAgICAgICAgICAgICAga2V5LFxuICAgICAgICAgICAgICAgIHVucmVzb2x2ZWRLZXlmcmFtZXM6IHZhbHVlS2V5ZnJhbWVzLFxuICAgICAgICAgICAgICAgIG9wdGlvbnM6IHtcbiAgICAgICAgICAgICAgICAgICAgLi4udmFsdWVPcHRpb25zLFxuICAgICAgICAgICAgICAgICAgICBlbGVtZW50LFxuICAgICAgICAgICAgICAgICAgICBuYW1lOiB2YWx1ZU5hbWUsXG4gICAgICAgICAgICAgICAgICAgIGFsbG93RmxhdHRlbjogIWVsZW1lbnRUcmFuc2l0aW9uLnR5cGUgJiYgIWVsZW1lbnRUcmFuc2l0aW9uLmVhc2UsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8qKlxuICAgICAqIFN0ZXAgMjogUmVzb2x2ZSBrZXlmcmFtZXMgKHJlYWQpXG4gICAgICovXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBhbmltYXRpb25EZWZpbml0aW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCB7IHVucmVzb2x2ZWRLZXlmcmFtZXMsIG9wdGlvbnM6IGFuaW1hdGlvbk9wdGlvbnMgfSA9IGFuaW1hdGlvbkRlZmluaXRpb25zW2ldO1xuICAgICAgICBjb25zdCB7IGVsZW1lbnQsIG5hbWUsIHBzZXVkb0VsZW1lbnQgfSA9IGFuaW1hdGlvbk9wdGlvbnM7XG4gICAgICAgIGlmICghcHNldWRvRWxlbWVudCAmJiB1bnJlc29sdmVkS2V5ZnJhbWVzWzBdID09PSBudWxsKSB7XG4gICAgICAgICAgICB1bnJlc29sdmVkS2V5ZnJhbWVzWzBdID0gZ2V0Q29tcHV0ZWRTdHlsZShlbGVtZW50LCBuYW1lKTtcbiAgICAgICAgfVxuICAgICAgICBmaWxsV2lsZGNhcmRzKHVucmVzb2x2ZWRLZXlmcmFtZXMpO1xuICAgICAgICBhcHBseVB4RGVmYXVsdHModW5yZXNvbHZlZEtleWZyYW1lcywgbmFtZSk7XG4gICAgICAgIC8qKlxuICAgICAgICAgKiBJZiB3ZSBvbmx5IGhhdmUgb25lIGtleWZyYW1lLCBleHBsaWNpdGx5IHJlYWQgdGhlIGluaXRpYWwga2V5ZnJhbWVcbiAgICAgICAgICogZnJvbSB0aGUgY29tcHV0ZWQgc3R5bGUuIFRoaXMgaXMgdG8gZW5zdXJlIGNvbnNpc3RlbmN5IHdpdGggV0FBUEkgYmVoYXZpb3VyXG4gICAgICAgICAqIGZvciByZXN0YXJ0aW5nIGFuaW1hdGlvbnMsIGZvciBpbnN0YW5jZSAucGxheSgpIGFmdGVyIGZpbmlzaCwgd2hlbiBpdFxuICAgICAgICAgKiBoYXMgb25lIHZzIHR3byBrZXlmcmFtZXMuXG4gICAgICAgICAqL1xuICAgICAgICBpZiAoIXBzZXVkb0VsZW1lbnQgJiYgdW5yZXNvbHZlZEtleWZyYW1lcy5sZW5ndGggPCAyKSB7XG4gICAgICAgICAgICB1bnJlc29sdmVkS2V5ZnJhbWVzLnVuc2hpZnQoZ2V0Q29tcHV0ZWRTdHlsZShlbGVtZW50LCBuYW1lKSk7XG4gICAgICAgIH1cbiAgICAgICAgYW5pbWF0aW9uT3B0aW9ucy5rZXlmcmFtZXMgPSB1bnJlc29sdmVkS2V5ZnJhbWVzO1xuICAgIH1cbiAgICAvKipcbiAgICAgKiBTdGVwIDM6IENyZWF0ZSBuZXcgYW5pbWF0aW9ucyAod3JpdGUpXG4gICAgICovXG4gICAgY29uc3QgYW5pbWF0aW9ucyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYW5pbWF0aW9uRGVmaW5pdGlvbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgeyBtYXAsIGtleSwgb3B0aW9uczogYW5pbWF0aW9uT3B0aW9ucyB9ID0gYW5pbWF0aW9uRGVmaW5pdGlvbnNbaV07XG4gICAgICAgIGNvbnN0IGFuaW1hdGlvbiA9IG5ldyBOYXRpdmVBbmltYXRpb24oYW5pbWF0aW9uT3B0aW9ucyk7XG4gICAgICAgIG1hcC5zZXQoa2V5LCBhbmltYXRpb24pO1xuICAgICAgICBhbmltYXRpb24uZmluaXNoZWQuZmluYWxseSgoKSA9PiBtYXAuZGVsZXRlKGtleSkpO1xuICAgICAgICBhbmltYXRpb25zLnB1c2goYW5pbWF0aW9uKTtcbiAgICB9XG4gICAgcmV0dXJuIGFuaW1hdGlvbnM7XG59XG5cbmV4cG9ydCB7IGFuaW1hdGVFbGVtZW50cyB9O1xuLy8jIHNvdXJjZU1hcHBpbmdVUkw9YW5pbWF0ZS1lbGVtZW50cy5tanMubWFwXG4iLCJpbXBvcnQgeyBHcm91cEFuaW1hdGlvbldpdGhUaGVuIH0gZnJvbSAnbW90aW9uLWRvbSc7XG5pbXBvcnQgeyBhbmltYXRlRWxlbWVudHMgfSBmcm9tICcuL2FuaW1hdGUtZWxlbWVudHMubWpzJztcblxuY29uc3QgY3JlYXRlU2NvcGVkV2FhcGlBbmltYXRlID0gKHNjb3BlKSA9PiB7XG4gICAgZnVuY3Rpb24gc2NvcGVkQW5pbWF0ZShlbGVtZW50T3JTZWxlY3Rvciwga2V5ZnJhbWVzLCBvcHRpb25zKSB7XG4gICAgICAgIHJldHVybiBuZXcgR3JvdXBBbmltYXRpb25XaXRoVGhlbihhbmltYXRlRWxlbWVudHMoZWxlbWVudE9yU2VsZWN0b3IsIGtleWZyYW1lcywgb3B0aW9ucywgc2NvcGUpKTtcbiAgICB9XG4gICAgcmV0dXJuIHNjb3BlZEFuaW1hdGU7XG59O1xuY29uc3QgYW5pbWF0ZU1pbmkgPSAvKkBfX1BVUkVfXyovIGNyZWF0ZVNjb3BlZFdhYXBpQW5pbWF0ZSgpO1xuXG5leHBvcnQgeyBhbmltYXRlTWluaSwgY3JlYXRlU2NvcGVkV2FhcGlBbmltYXRlIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1hbmltYXRlLXN0eWxlLm1qcy5tYXBcbiJdLCJpZ25vcmVMaXN0IjpbMCwxLDIsMyw0LDUsNiw3LDgsOSwxMCwxMSwxMiwxMywxNCwxNSwxNiwxNywxOCwxOSwyMCwyMSwyMiwyMywyNCwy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