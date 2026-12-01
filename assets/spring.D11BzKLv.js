/*! Motion (c) 2024 Motion B.V., MIT License */
import { n as millisecondsToSeconds, r as secondsToMilliseconds, t as generateLinearEasing } from "./linear.Dj-FxXQr.js";
import { a as clamp } from "./es.iJPt2S-F.js";
// node_modules/motion-dom/dist/es/animation/generators/utils/calc-duration.mjs
/**
* Implement a practical max duration for keyframe generation
* to prevent infinite loops
*/
var maxGeneratorDuration = 2e4;
function calcGeneratorDuration(generator, timeStep = 50, maxDuration = maxGeneratorDuration, keyframes) {
	let duration = 0;
	let state = generator.next(duration);
	keyframes?.push(state.value);
	while (!state.done && duration < maxDuration) {
		duration += timeStep;
		state = generator.next(duration);
		keyframes?.push(state.value);
	}
	return duration >= maxDuration ? Infinity : duration;
}
// node_modules/motion-dom/dist/es/animation/generators/utils/create-generator-easing.mjs
/**
* Create a progress => progress easing function from a generator.
*/
function createGeneratorEasing(options, scale = 100, createGenerator) {
	/**
	* The easing is generated over 0 - scale, but velocity is in the
	* value's own units, so scale it to match. Otherwise an interrupted
	* spring hands off the wrong speed, or direction. Keyframes with
	* units (colours, filters, mixed units) give NaN, which is falsy,
	* so their velocity passes through unscaled.
	*/
	const { keyframes: k, velocity: v } = options;
	const delta = k && k[k.length - 1] - k[0];
	const generator = createGenerator({
		...options,
		velocity: v && delta ? v * scale / delta : v,
		keyframes: [0, scale]
	});
	const duration = Math.min(calcGeneratorDuration(generator), maxGeneratorDuration);
	return {
		type: "keyframes",
		ease: (progress) => {
			return generator.next(duration * progress).value / scale;
		},
		duration: millisecondsToSeconds(duration)
	};
}
// node_modules/motion-dom/dist/es/animation/generators/spring.mjs
var defaultStiffness = 100;
var defaultDamping = 10;
var defaultMass = 1;
var defaultDuration = 800;
var defaultBounce = .3;
var defaultVisualDuration = .3;
var restSpeedGranular = .01;
var restSpeedDefault = 2;
var restDeltaGranular = .005;
var restDeltaDefault = .5;
var minDuration = .01;
var maxDuration = 10;
var minDamping = .05;
/**
* Maps bounce to a damping ratio as SwiftUI does: 0 is critically damped, and
* it approaches undamped towards 1 and infinitely overdamped towards -1. Both
* ends are limited so the spring still moves and settles.
*/
var bounceToDampingRatio = (bounce) => bounce < 0 ? 1 / Math.max(1 + bounce, minDamping) : Math.max(1 - bounce, minDamping);
/**
* Scales an overdamped spring's undamped frequency so that, at its defining
* time, it has as far left to go as the critically damped spring that's
* criticalFreqTime radians in by then. A negative bounce then changes the
* shape of the curve, not when it arrives. 1 at a damping ratio of 1, so
* there's no jump at a bounce of 0.
*
* Solved by Newton on the remaining distance (times fast - slow), which is
* convex from criticalFreqTime onwards. criticalFreqTime is always below the
* answer, so it converges from below without overshooting.
*/
function overdampedFreqScale(dampingRatio, criticalFreqTime) {
	if (!(dampingRatio > 1)) return 1;
	const root = Math.sqrt(dampingRatio * dampingRatio - 1);
	const slow = dampingRatio - root;
	const fast = dampingRatio + root;
	const target = 2 * root * Math.exp(-criticalFreqTime) * (1 + criticalFreqTime);
	return approximateRoot((freqTime) => fast * Math.exp(-slow * freqTime) - slow * Math.exp(-fast * freqTime) - target, (freqTime) => Math.exp(-fast * freqTime) - Math.exp(-slow * freqTime), criticalFreqTime) / criticalFreqTime;
}
function calcAngularFreq(undampedFreq, dampingRatio) {
	return undampedFreq * Math.sqrt(1 - dampingRatio * dampingRatio);
}
var rootIterations = 12;
function approximateRoot(envelope, derivative, initialGuess) {
	let result = initialGuess;
	for (let i = 1; i < rootIterations; i++) result = result - envelope(result) / derivative(result);
	return result;
}
/**
* This is ported from the Framer implementation of duration-based spring resolution.
*/
var safeMin = .001;
/**
* Assumes zero initial velocity and the default mass: time-defined springs
* ignore inherited velocity and only resolve without valid physics. Returns
* NaN physics when the root search doesn't converge.
*/
function findSpring({ duration = defaultDuration, bounce = defaultBounce }) {
	let envelope;
	let derivative;
	const dampingRatio = bounceToDampingRatio(bounce);
	duration = clamp(minDuration, maxDuration, millisecondsToSeconds(duration));
	if (dampingRatio < 1) {
		/**
		* Underdamped spring
		*/
		envelope = (undampedFreq) => {
			const exponentialDecay = undampedFreq * dampingRatio;
			const delta = exponentialDecay * duration;
			const b = calcAngularFreq(undampedFreq, dampingRatio);
			const c = Math.exp(-delta);
			return safeMin - exponentialDecay / b * c;
		};
		derivative = (undampedFreq) => {
			const delta = undampedFreq * dampingRatio * duration;
			const e = dampingRatio * dampingRatio * undampedFreq * undampedFreq * duration;
			const f = Math.exp(-delta);
			const g = calcAngularFreq(undampedFreq * undampedFreq, dampingRatio);
			return (-envelope(undampedFreq) + safeMin > 0 ? -1 : 1) * -e * f / g;
		};
	} else {
		/**
		* Critically-damped spring. Overdamped springs reuse this root,
		* scaled below.
		*/
		envelope = (undampedFreq) => {
			return -.001 + Math.exp(-undampedFreq * duration) * (undampedFreq * duration + 1);
		};
		derivative = (undampedFreq) => {
			return Math.exp(-undampedFreq * duration) * (-undampedFreq * (duration * duration));
		};
	}
	const initialGuess = 5 / duration;
	const criticalFreq = approximateRoot(envelope, derivative, initialGuess);
	const undampedFreq = criticalFreq * overdampedFreqScale(dampingRatio, criticalFreq * duration);
	const stiffness = undampedFreq * undampedFreq;
	return {
		stiffness,
		damping: dampingRatio * 2 * Math.sqrt(stiffness),
		duration: secondsToMilliseconds(duration)
	};
}
/**
* Spring physics must be finite. stiffness and mass are also divisors so must
* be positive, whereas a damping of 0 is a valid, perpetually oscillating
* spring. Relational rather than Number.isFinite so numeric strings still
* coerce.
*/
var isValidPhysics = (value, canBeZero) => (canBeZero ? value >= 0 : value > 0) && value < Infinity;
/**
* Returns value if it's usable spring physics, otherwise undefined so callers
* fall back to the default. An explicit `undefined`, e.g. from a forwarded
* optional prop, must fall back too. Invalid physics would otherwise resolve
* to NaN spring values that never report done.
*/
function resolvePhysics(value, canBeZero) {
	if (isValidPhysics(value, canBeZero)) return value;
}
function getSpringOptions(options) {
	/**
	* Resolve physics before choosing between physics- and duration-based
	* resolution, so an invalid stiffness doesn't also silently discard a
	* valid duration/bounce.
	*/
	const validStiffness = resolvePhysics(options.stiffness);
	const validDamping = resolvePhysics(options.damping, true);
	const validMass = resolvePhysics(options.mass);
	const springOptions = {
		...options,
		stiffness: validStiffness ?? defaultStiffness,
		damping: validDamping ?? defaultDamping,
		mass: validMass ?? defaultMass,
		isResolvedFromDuration: false,
		isTimeDefined: (validStiffness ?? validDamping ?? validMass) === void 0 && (options.duration !== void 0 || options.bounce !== void 0)
	};
	if (springOptions.isTimeDefined) {
		if (options.visualDuration) {
			const dampingRatio = bounceToDampingRatio(options.bounce || 0);
			const root = 2 * Math.PI / (options.visualDuration * 1.2) * overdampedFreqScale(dampingRatio, 2 * Math.PI / 1.2);
			springOptions.stiffness = root * root;
			springOptions.damping = 2 * dampingRatio * Math.sqrt(springOptions.stiffness);
		} else {
			Object.assign(springOptions, findSpring(springOptions));
			springOptions.isResolvedFromDuration = true;
		}
		/**
		* Time options can degenerate: a NaN bounce gives a NaN damping, an
		* infinite visualDuration a 0 stiffness, and findSpring NaN for both
		* when it doesn't converge. Replace the two together, so the
		* relationship duration resolution establishes between them is never
		* left half-overwritten.
		*/
		if (!isValidPhysics(springOptions.stiffness) || !isValidPhysics(springOptions.damping, true)) {
			springOptions.stiffness = defaultStiffness;
			springOptions.damping = defaultDamping;
		}
	}
	return springOptions;
}
function springGenerator(optionsOrVisualDuration = defaultVisualDuration, bounce = defaultBounce) {
	const options = typeof optionsOrVisualDuration !== "object" ? {
		visualDuration: optionsOrVisualDuration,
		keyframes: [0, 1],
		bounce
	} : optionsOrVisualDuration;
	const origin = options.keyframes[0];
	const target = options.keyframes[options.keyframes.length - 1];
	/**
	* This is the Iterator-spec return value. We ensure it's mutable rather than using a generator
	* to reduce GC during animation.
	*/
	const state = {
		done: false,
		value: origin
	};
	const { stiffness, damping, mass, duration, isResolvedFromDuration, isTimeDefined } = getSpringOptions({ ...options });
	/**
	* Time-defined springs ignore inherited velocity. Velocity from
	* interrupted animations causes massive oscillation on small-range
	* animations.
	*/
	const inheritVelocity = (velocity) => isTimeDefined ? 0 : -millisecondsToSeconds(velocity);
	const dampingRatio = damping / (2 * Math.sqrt(stiffness * mass));
	const undampedAngularFreq = millisecondsToSeconds(Math.sqrt(stiffness / mass));
	const decay = dampingRatio * undampedAngularFreq;
	/**
	* Everything that changes when the spring is retargeted: written by
	* retarget() and update(), read by the resolvers. Grouped on one object,
	* like the coefficients (c) below. Writing doubles to object fields
	* measured marginally faster than to captured let variables in optimised
	* code; neither allocates, so this is a grouping choice, not a GC one.
	*/
	const s = {
		target,
		delta: target - origin,
		velocity: inheritVelocity(options.velocity || 0) || 0,
		restSpeed: 0,
		restDelta: 0
	};
	/**
	* If we're working on a granular scale, use smaller defaults for determining
	* when the spring is finished.
	*
	* These defaults have been selected empirically based on what strikes a good
	* ratio between feeling good and finishing as soon as changes are imperceptible.
	*/
	const setRestThresholds = () => {
		const isGranularScale = Math.abs(s.delta) < 5;
		s.restSpeed = options.restSpeed || (isGranularScale ? restSpeedGranular : restSpeedDefault);
		s.restDelta = options.restDelta || (isGranularScale ? restDeltaGranular : restDeltaDefault);
	};
	setRestThresholds();
	let resolveSpring;
	let resolveVelocity;
	/**
	* Derives the coefficients that depend on origin, target and initial
	* velocity. Called once now and again whenever the spring is retargeted.
	*/
	let update;
	if (dampingRatio < 1) {
		const angularFreq = calcAngularFreq(undampedAngularFreq, dampingRatio);
		/**
		* A is the position coefficient, sinC/cosC the coefficients of the
		* analytical derivative (px/ms). The exp/sin/cos terms depend only
		* on t, so they're memoized by t independently of the target: a
		* spring retargeted every frame samples the same t each frame and
		* skips the transcendentals entirely.
		*/
		const c = {
			A: 0,
			sinC: 0,
			cosC: 0,
			t: -1,
			env: 0,
			sin: 0,
			cos: 0
		};
		update = () => {
			c.A = (s.velocity + decay * s.delta) / angularFreq;
			c.sinC = decay * c.A + s.delta * angularFreq;
			c.cosC = decay * s.delta - c.A * angularFreq;
		};
		const sample = (t) => {
			if (t !== c.t) {
				c.t = t;
				c.env = Math.exp(-decay * t);
				c.sin = Math.sin(angularFreq * t);
				c.cos = Math.cos(angularFreq * t);
			}
		};
		resolveSpring = (t) => {
			sample(t);
			return s.target - c.env * (c.A * c.sin + s.delta * c.cos);
		};
		resolveVelocity = (t) => {
			sample(t);
			return c.env * (c.sinC * c.sin + c.cosC * c.cos);
		};
	} else if (dampingRatio === 1) {
		resolveSpring = (t) => s.target - Math.exp(-undampedAngularFreq * t) * (s.delta + (s.velocity + undampedAngularFreq * s.delta) * t);
		const c = { C: 0 };
		update = () => {
			c.C = s.velocity + undampedAngularFreq * s.delta;
		};
		resolveVelocity = (t) => Math.exp(-undampedAngularFreq * t) * (undampedAngularFreq * c.C * t - s.velocity);
	} else {
		/**
		* Overdamped spring: the sum of a slow and a fast decaying
		* exponential, so no term can overflow however heavily it's damped.
		*/
		const dampedAngularFreq = undampedAngularFreq * Math.sqrt(dampingRatio * dampingRatio - 1);
		const slow = decay - dampedAngularFreq;
		const fast = decay + dampedAngularFreq;
		/**
		* Physics-defined springs keep a non-physical limit: once
		* dampedAngularFreq * t passes 300, both terms decay at the damping
		* rate. Heavily overdamped drag springs (dragElastic: 0,
		* dragTransition) rely on this to settle almost at once rather than
		* creep at stiffness / damping. It only applies when reached within
		* 300ms (a dampedAngularFreq of 1 rad/ms), so it reads as a stiff
		* spring snapping into place: any later and it cuts off a slow spring
		* that's visibly still moving (#1207). Negative bounce needs the
		* exact curve, so time-defined springs are exempt.
		*/
		const limit = dampedAngularFreq < 1 || isTimeDefined ? Infinity : 300 / dampedAngularFreq;
		const decayAt = (rate, t) => Math.exp(t > limit ? (decay - rate) * limit - decay * t : -rate * t);
		const c = {
			S: 0,
			F: 0
		};
		update = () => {
			const P = (s.velocity + decay * s.delta) / dampedAngularFreq;
			c.S = (s.delta + P) / 2;
			c.F = (s.delta - P) / 2;
		};
		resolveSpring = (t) => s.target - c.S * decayAt(slow, t) - c.F * decayAt(fast, t);
		resolveVelocity = (t) => slow * c.S * decayAt(slow, t) + fast * c.F * decayAt(fast, t);
	}
	update();
	const calculatedDuration = isResolvedFromDuration ? duration || null : null;
	const generator = {
		calculatedDuration,
		/**
		* Aim the spring at a new target from its current position and
		* velocity, reusing the resolved physics and closures.
		*/
		retarget: (keyframes, newVelocity) => {
			s.target = keyframes[keyframes.length - 1];
			s.delta = s.target - keyframes[0];
			s.velocity = inheritVelocity(newVelocity);
			if (!(options.restSpeed && options.restDelta)) setRestThresholds();
			generator.calculatedDuration = calculatedDuration;
			state.done = false;
			update();
		},
		velocity: (t) => secondsToMilliseconds(resolveVelocity(t)),
		next: (t) => {
			const current = resolveSpring(t);
			if (!isResolvedFromDuration) {
				const currentVelocity = secondsToMilliseconds(resolveVelocity(t));
				state.done = Math.abs(currentVelocity) <= s.restSpeed && Math.abs(s.target - current) <= s.restDelta;
			} else state.done = t >= duration;
			state.value = state.done ? s.target : current;
			return state;
		},
		toString: () => {
			const easingDuration = Math.min(calcGeneratorDuration(generator), maxGeneratorDuration);
			const easing = generateLinearEasing((progress) => generator.next(easingDuration * progress).value, easingDuration, 30);
			return easingDuration + "ms " + easing;
		},
		toTransition: () => {}
	};
	return generator;
}
var spring = /* @__PURE__ */ Object.assign(springGenerator, { applyToOptions: (options) => {
	const generatorOptions = createGeneratorEasing(options, 100, springGenerator);
	options.ease = generatorOptions.ease;
	options.duration = secondsToMilliseconds(generatorOptions.duration);
	options.type = "keyframes";
	return options;
} });
export { spring as t };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic3ByaW5nLkQxMUJ6S0x2LmpzIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvYW5pbWF0aW9uL2dlbmVyYXRvcnMvdXRpbHMvY2FsYy1kdXJhdGlvbi5tanMiLCIuLi9ub2RlX21vZHVsZXMvbW90aW9uLWRvbS9kaXN0L2VzL2FuaW1hdGlvbi9nZW5lcmF0b3JzL3V0aWxzL2NyZWF0ZS1nZW5lcmF0b3ItZWFzaW5nLm1qcyIsIi4uL25vZGVfbW9kdWxlcy9tb3Rpb24tZG9tL2Rpc3QvZXMvYW5pbWF0aW9uL2dlbmVyYXRvcnMvc3ByaW5nLm1qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcbiAqIEltcGxlbWVudCBhIHByYWN0aWNhbCBtYXggZHVyYXRpb24gZm9yIGtleWZyYW1lIGdlbmVyYXRpb25cbiAqIHRvIHByZXZlbnQgaW5maW5pdGUgbG9vcHNcbiAqL1xuY29uc3QgbWF4R2VuZXJhdG9yRHVyYXRpb24gPSAyMDAwMDtcbmZ1bmN0aW9uIGNhbGNHZW5lcmF0b3JEdXJhdGlvbihnZW5lcmF0b3IsIHRpbWVTdGVwID0gNTAsIG1heER1cmF0aW9uID0gbWF4R2VuZXJhdG9yRHVyYXRpb24sIGtleWZyYW1lcykge1xuICAgIGxldCBkdXJhdGlvbiA9IDA7XG4gICAgbGV0IHN0YXRlID0gZ2VuZXJhdG9yLm5leHQoZHVyYXRpb24pO1xuICAgIGtleWZyYW1lcz8ucHVzaChzdGF0ZS52YWx1ZSk7XG4gICAgd2hpbGUgKCFzdGF0ZS5kb25lICYmIGR1cmF0aW9uIDwgbWF4RHVyYXRpb24pIHtcbiAgICAgICAgZHVyYXRpb24gKz0gdGltZVN0ZXA7XG4gICAgICAgIHN0YXRlID0gZ2VuZXJhdG9yLm5leHQoZHVyYXRpb24pO1xuICAgICAgICBrZXlmcmFtZXM/LnB1c2goc3RhdGUudmFsdWUpO1xuICAgIH1cbiAgICByZXR1cm4gZHVyYXRpb24gPj0gbWF4RHVyYXRpb24gPyBJbmZpbml0eSA6IGR1cmF0aW9uO1xufVxuXG5leHBvcnQgeyBjYWxjR2VuZXJhdG9yRHVyYXRpb24sIG1heEdlbmVyYXRvckR1cmF0aW9uIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1jYWxjLWR1cmF0aW9uLm1qcy5tYXBcbiIsImltcG9ydCB7IG1pbGxpc2Vjb25kc1RvU2Vjb25kcyB9IGZyb20gJ21vdGlvbi11dGlscyc7XG5pbXBvcnQgeyBjYWxjR2VuZXJhdG9yRHVyYXRpb24sIG1heEdlbmVyYXRvckR1cmF0aW9uIH0gZnJvbSAnLi9jYWxjLWR1cmF0aW9uLm1qcyc7XG5cbi8qKlxuICogQ3JlYXRlIGEgcHJvZ3Jlc3MgPT4gcHJvZ3Jlc3MgZWFzaW5nIGZ1bmN0aW9uIGZyb20gYSBnZW5lcmF0b3IuXG4gKi9cbmZ1bmN0aW9uIGNyZWF0ZUdlbmVyYXRvckVhc2luZyhvcHRpb25zLCBzY2FsZSA9IDEwMCwgY3JlYXRlR2VuZXJhdG9yKSB7XG4gICAgLyoqXG4gICAgICogVGhlIGVhc2luZyBpcyBnZW5lcmF0ZWQgb3ZlciAwIC0gc2NhbGUsIGJ1dCB2ZWxvY2l0eSBpcyBpbiB0aGVcbiAgICAgKiB2YWx1ZSdzIG93biB1bml0cywgc28gc2NhbGUgaXQgdG8gbWF0Y2guIE90aGVyd2lzZSBhbiBpbnRlcnJ1cHRlZFxuICAgICAqIHNwcmluZyBoYW5kcyBvZmYgdGhlIHdyb25nIHNwZWVkLCBvciBkaXJlY3Rpb24uIEtleWZyYW1lcyB3aXRoXG4gICAgICogdW5pdHMgKGNvbG91cnMsIGZpbHRlcnMsIG1peGVkIHVuaXRzKSBnaXZlIE5hTiwgd2hpY2ggaXMgZmFsc3ksXG4gICAgICogc28gdGhlaXIgdmVsb2NpdHkgcGFzc2VzIHRocm91Z2ggdW5zY2FsZWQuXG4gICAgICovXG4gICAgY29uc3QgeyBrZXlmcmFtZXM6IGssIHZlbG9jaXR5OiB2IH0gPSBvcHRpb25zO1xuICAgIGNvbnN0IGRlbHRhID0gayAmJiBrW2subGVuZ3RoIC0gMV0gLSBrWzBdO1xuICAgIGNvbnN0IGdlbmVyYXRvciA9IGNyZWF0ZUdlbmVyYXRvcih7XG4gICAgICAgIC4uLm9wdGlvbnMsXG4gICAgICAgIHZlbG9jaXR5OiB2ICYmIGRlbHRhID8gKHYgKiBzY2FsZSkgLyBkZWx0YSA6IHYsXG4gICAgICAgIGtleWZyYW1lczogWzAsIHNjYWxlXSxcbiAgICB9KTtcbiAgICBjb25zdCBkdXJhdGlvbiA9IE1hdGgubWluKGNhbGNHZW5lcmF0b3JEdXJhdGlvbihnZW5lcmF0b3IpLCBtYXhHZW5lcmF0b3JEdXJhdGlvbik7XG4gICAgcmV0dXJuIHtcbiAgICAgICAgdHlwZTogXCJrZXlmcmFtZXNcIixcbiAgICAgICAgZWFzZTogKHByb2dyZXNzKSA9PiB7XG4gICAgICAgICAgICByZXR1cm4gZ2VuZXJhdG9yLm5leHQoZHVyYXRpb24gKiBwcm9ncmVzcykudmFsdWUgLyBzY2FsZTtcbiAgICAgICAgfSxcbiAgICAgICAgZHVyYXRpb246IG1pbGxpc2Vjb25kc1RvU2Vjb25kcyhkdXJhdGlvbiksXG4gICAgfTtcbn1cblxuZXhwb3J0IHsgY3JlYXRlR2VuZXJhdG9yRWFzaW5nIH07XG4vLyMgc291cmNlTWFwcGluZ1VSTD1jcmVhdGUtZ2VuZXJhdG9yLWVhc2luZy5tanMubWFwXG4iLCJpbXBvcnQgeyBzZWNvbmRzVG9NaWxsaXNlY29uZHMsIG1pbGxpc2Vjb25kc1RvU2Vjb25kcywgd2FybmluZywgY2xhbXAgfSBmcm9tICdtb3Rpb24tdXRpbHMnO1xuaW1wb3J0IHsgZ2VuZXJhdGVMaW5lYXJFYXNpbmcgfSBmcm9tICcuLi93YWFwaS91dGlscy9saW5lYXIubWpzJztcbmltcG9ydCB7IGNhbGNHZW5lcmF0b3JEdXJhdGlvbiwgbWF4R2VuZXJhdG9yRHVyYXRpb24gfSBmcm9tICcuL3V0aWxzL2NhbGMtZHVyYXRpb24ubWpzJztcbmltcG9ydCB7IGNyZWF0ZUdlbmVyYXRvckVhc2luZyB9IGZyb20gJy4vdXRpbHMvY3JlYXRlLWdlbmVyYXRvci1lYXNpbmcubWpzJztcblxuLy8gRGVmYXVsdCBzcHJpbmcgcGh5c2ljc1xuY29uc3QgZGVmYXVsdFN0aWZmbmVzcyA9IDEwMDtcbmNvbnN0IGRlZmF1bHREYW1waW5nID0gMTA7XG5jb25zdCBkZWZhdWx0TWFzcyA9IDEuMDtcbi8vIERlZmF1bHQgZHVyYXRpb24vYm91bmNlLWJhc2VkIG9wdGlvbnNcbmNvbnN0IGRlZmF1bHREdXJhdGlvbiA9IDgwMDsgLy8gaW4gbXNcbmNvbnN0IGRlZmF1bHRCb3VuY2UgPSAwLjM7XG5jb25zdCBkZWZhdWx0VmlzdWFsRHVyYXRpb24gPSAwLjM7IC8vIGluIHNlY29uZHNcbi8vIFJlc3QgdGhyZXNob2xkc1xuY29uc3QgcmVzdFNwZWVkR3JhbnVsYXIgPSAwLjAxO1xuY29uc3QgcmVzdFNwZWVkRGVmYXVsdCA9IDI7XG5jb25zdCByZXN0RGVsdGFHcmFudWxhciA9IDAuMDA1O1xuY29uc3QgcmVzdERlbHRhRGVmYXVsdCA9IDAuNTtcbi8vIExpbWl0c1xuY29uc3QgbWluRHVyYXRpb24gPSAwLjAxOyAvLyBpbiBzZWNvbmRzXG5jb25zdCBtYXhEdXJhdGlvbiA9IDEwLjA7IC8vIGluIHNlY29uZHNcbmNvbnN0IG1pbkRhbXBpbmcgPSAwLjA1O1xuLyoqXG4gKiBNYXBzIGJvdW5jZSB0byBhIGRhbXBpbmcgcmF0aW8gYXMgU3dpZnRVSSBkb2VzOiAwIGlzIGNyaXRpY2FsbHkgZGFtcGVkLCBhbmRcbiAqIGl0IGFwcHJvYWNoZXMgdW5kYW1wZWQgdG93YXJkcyAxIGFuZCBpbmZpbml0ZWx5IG92ZXJkYW1wZWQgdG93YXJkcyAtMS4gQm90aFxuICogZW5kcyBhcmUgbGltaXRlZCBzbyB0aGUgc3ByaW5nIHN0aWxsIG1vdmVzIGFuZCBzZXR0bGVzLlxuICovXG5jb25zdCBib3VuY2VUb0RhbXBpbmdSYXRpbyA9IChib3VuY2UpID0+IGJvdW5jZSA8IDBcbiAgICA/IDEgLyBNYXRoLm1heCgxICsgYm91bmNlLCBtaW5EYW1waW5nKVxuICAgIDogTWF0aC5tYXgoMSAtIGJvdW5jZSwgbWluRGFtcGluZyk7XG4vKipcbiAqIFNjYWxlcyBhbiBvdmVyZGFtcGVkIHNwcmluZydzIHVuZGFtcGVkIGZyZXF1ZW5jeSBzbyB0aGF0LCBhdCBpdHMgZGVmaW5pbmdcbiAqIHRpbWUsIGl0IGhhcyBhcyBmYXIgbGVmdCB0byBnbyBhcyB0aGUgY3JpdGljYWxseSBkYW1wZWQgc3ByaW5nIHRoYXQnc1xuICogY3JpdGljYWxGcmVxVGltZSByYWRpYW5zIGluIGJ5IHRoZW4uIEEgbmVnYXRpdmUgYm91bmNlIHRoZW4gY2hhbmdlcyB0aGVcbiAqIHNoYXBlIG9mIHRoZSBjdXJ2ZSwgbm90IHdoZW4gaXQgYXJyaXZlcy4gMSBhdCBhIGRhbXBpbmcgcmF0aW8gb2YgMSwgc29cbiAqIHRoZXJlJ3Mgbm8ganVtcCBhdCBhIGJvdW5jZSBvZiAwLlxuICpcbiAqIFNvbHZlZCBieSBOZXd0b24gb24gdGhlIHJlbWFpbmluZyBkaXN0YW5jZSAodGltZXMgZmFzdCAtIHNsb3cpLCB3aGljaCBpc1xuICogY29udmV4IGZyb20gY3JpdGljYWxGcmVxVGltZSBvbndhcmRzLiBjcml0aWNhbEZyZXFUaW1lIGlzIGFsd2F5cyBiZWxvdyB0aGVcbiAqIGFuc3dlciwgc28gaXQgY29udmVyZ2VzIGZyb20gYmVsb3cgd2l0aG91dCBvdmVyc2hvb3RpbmcuXG4gKi9cbmZ1bmN0aW9uIG92ZXJkYW1wZWRGcmVxU2NhbGUoZGFtcGluZ1JhdGlvLCBjcml0aWNhbEZyZXFUaW1lKSB7XG4gICAgaWYgKCEoZGFtcGluZ1JhdGlvID4gMSkpXG4gICAgICAgIHJldHVybiAxO1xuICAgIGNvbnN0IHJvb3QgPSBNYXRoLnNxcnQoZGFtcGluZ1JhdGlvICogZGFtcGluZ1JhdGlvIC0gMSk7XG4gICAgY29uc3Qgc2xvdyA9IGRhbXBpbmdSYXRpbyAtIHJvb3Q7XG4gICAgY29uc3QgZmFzdCA9IGRhbXBpbmdSYXRpbyArIHJvb3Q7XG4gICAgY29uc3QgdGFyZ2V0ID0gMiAqIHJvb3QgKiBNYXRoLmV4cCgtY3JpdGljYWxGcmVxVGltZSkgKiAoMSArIGNyaXRpY2FsRnJlcVRpbWUpO1xuICAgIHJldHVybiAoYXBwcm94aW1hdGVSb290KChmcmVxVGltZSkgPT4gZmFzdCAqIE1hdGguZXhwKC1zbG93ICogZnJlcVRpbWUpIC1cbiAgICAgICAgc2xvdyAqIE1hdGguZXhwKC1mYXN0ICogZnJlcVRpbWUpIC1cbiAgICAgICAgdGFyZ2V0LCAoZnJlcVRpbWUpID0+IE1hdGguZXhwKC1mYXN0ICogZnJlcVRpbWUpIC0gTWF0aC5leHAoLXNsb3cgKiBmcmVxVGltZSksIGNyaXRpY2FsRnJlcVRpbWUpIC8gY3JpdGljYWxGcmVxVGltZSk7XG59XG5mdW5jdGlvbiBjYWxjQW5ndWxhckZyZXEodW5kYW1wZWRGcmVxLCBkYW1waW5nUmF0aW8pIHtcbiAgICByZXR1cm4gdW5kYW1wZWRGcmVxICogTWF0aC5zcXJ0KDEgLSBkYW1waW5nUmF0aW8gKiBkYW1waW5nUmF0aW8pO1xufVxuY29uc3Qgcm9vdEl0ZXJhdGlvbnMgPSAxMjtcbmZ1bmN0aW9uIGFwcHJveGltYXRlUm9vdChlbnZlbG9wZSwgZGVyaXZhdGl2ZSwgaW5pdGlhbEd1ZXNzKSB7XG4gICAgbGV0IHJlc3VsdCA9IGluaXRpYWxHdWVzcztcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHJvb3RJdGVyYXRpb25zOyBpKyspIHtcbiAgICAgICAgcmVzdWx0ID0gcmVzdWx0IC0gZW52ZWxvcGUocmVzdWx0KSAvIGRlcml2YXRpdmUocmVzdWx0KTtcbiAgICB9XG4gICAgcmV0dXJuIHJlc3VsdDtcbn1cbi8qKlxuICogVGhpcyBpcyBwb3J0ZWQgZnJvbSB0aGUgRnJhbWVyIGltcGxlbWVudGF0aW9uIG9mIGR1cmF0aW9uLWJhc2VkIHNwcmluZyByZXNvbHV0aW9uLlxuICovXG5jb25zdCBzYWZlTWluID0gMC4wMDE7XG4vKipcbiAqIEFzc3VtZXMgemVybyBpbml0aWFsIHZlbG9jaXR5IGFuZCB0aGUgZGVmYXVsdCBtYXNzOiB0aW1lLWRlZmluZWQgc3ByaW5nc1xuICogaWdub3JlIGluaGVyaXRlZCB2ZWxvY2l0eSBhbmQgb25seSByZXNvbHZlIHdpdGhvdXQgdmFsaWQgcGh5c2ljcy4gUmV0dXJuc1xuICogTmFOIHBoeXNpY3Mgd2hlbiB0aGUgcm9vdCBzZWFyY2ggZG9lc24ndCBjb252ZXJnZS5cbiAqL1xuZnVuY3Rpb24gZmluZFNwcmluZyh7IGR1cmF0aW9uID0gZGVmYXVsdER1cmF0aW9uLCBib3VuY2UgPSBkZWZhdWx0Qm91bmNlLCB9KSB7XG4gICAgbGV0IGVudmVsb3BlO1xuICAgIGxldCBkZXJpdmF0aXZlO1xuICAgIHByb2Nlc3MuZW52Lk5PREVfRU5WICE9PSBcInByb2R1Y3Rpb25cIiAmJlxuICAgICAgICB3YXJuaW5nKGR1cmF0aW9uIDw9IHNlY29uZHNUb01pbGxpc2Vjb25kcyhtYXhEdXJhdGlvbiksIFwiU3ByaW5nIGR1cmF0aW9uIG11c3QgYmUgMTAgc2Vjb25kcyBvciBsZXNzXCIsIFwic3ByaW5nLWR1cmF0aW9uLWxpbWl0XCIpO1xuICAgIGNvbnN0IGRhbXBpbmdSYXRpbyA9IGJvdW5jZVRvRGFtcGluZ1JhdGlvKGJvdW5jZSk7XG4gICAgZHVyYXRpb24gPSBjbGFtcChtaW5EdXJhdGlvbiwgbWF4RHVyYXRpb24sIG1pbGxpc2Vjb25kc1RvU2Vjb25kcyhkdXJhdGlvbikpO1xuICAgIGlmIChkYW1waW5nUmF0aW8gPCAxKSB7XG4gICAgICAgIC8qKlxuICAgICAgICAgKiBVbmRlcmRhbXBlZCBzcHJpbmdcbiAgICAgICAgICovXG4gICAgICAgIGVudmVsb3BlID0gKHVuZGFtcGVkRnJlcSkgPT4ge1xuICAgICAgICAgICAgY29uc3QgZXhwb25lbnRpYWxEZWNheSA9IHVuZGFtcGVkRnJlcSAqIGRhbXBpbmdSYXRpbztcbiAgICAgICAgICAgIGNvbnN0IGRlbHRhID0gZXhwb25lbnRpYWxEZWNheSAqIGR1cmF0aW9uO1xuICAgICAgICAgICAgY29uc3QgYiA9IGNhbGNBbmd1bGFyRnJlcSh1bmRhbXBlZEZyZXEsIGRhbXBpbmdSYXRpbyk7XG4gICAgICAgICAgICBjb25zdCBjID0gTWF0aC5leHAoLWRlbHRhKTtcbiAgICAgICAgICAgIHJldHVybiBzYWZlTWluIC0gKGV4cG9uZW50aWFsRGVjYXkgLyBiKSAqIGM7XG4gICAgICAgIH07XG4gICAgICAgIGRlcml2YXRpdmUgPSAodW5kYW1wZWRGcmVxKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBleHBvbmVudGlhbERlY2F5ID0gdW5kYW1wZWRGcmVxICogZGFtcGluZ1JhdGlvO1xuICAgICAgICAgICAgY29uc3QgZGVsdGEgPSBleHBvbmVudGlhbERlY2F5ICogZHVyYXRpb247XG4gICAgICAgICAgICBjb25zdCBlID0gZGFtcGluZ1JhdGlvICpcbiAgICAgICAgICAgICAgICBkYW1waW5nUmF0aW8gKlxuICAgICAgICAgICAgICAgIHVuZGFtcGVkRnJlcSAqXG4gICAgICAgICAgICAgICAgdW5kYW1wZWRGcmVxICpcbiAgICAgICAgICAgICAgICBkdXJhdGlvbjtcbiAgICAgICAgICAgIGNvbnN0IGYgPSBNYXRoLmV4cCgtZGVsdGEpO1xuICAgICAgICAgICAgY29uc3QgZyA9IGNhbGNBbmd1bGFyRnJlcSh1bmRhbXBlZEZyZXEgKiB1bmRhbXBlZEZyZXEsIGRhbXBpbmdSYXRpbyk7XG4gICAgICAgICAgICBjb25zdCBmYWN0b3IgPSAtZW52ZWxvcGUodW5kYW1wZWRGcmVxKSArIHNhZmVNaW4gPiAwID8gLTEgOiAxO1xuICAgICAgICAgICAgcmV0dXJuIChmYWN0b3IgKiAtZSAqIGYpIC8gZztcbiAgICAgICAgfTtcbiAgICB9XG4gICAgZWxzZSB7XG4gICAgICAgIC8qKlxuICAgICAgICAgKiBDcml0aWNhbGx5LWRhbXBlZCBzcHJpbmcuIE92ZXJkYW1wZWQgc3ByaW5ncyByZXVzZSB0aGlzIHJvb3QsXG4gICAgICAgICAqIHNjYWxlZCBiZWxvdy5cbiAgICAgICAgICovXG4gICAgICAgIGVudmVsb3BlID0gKHVuZGFtcGVkRnJlcSkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYSA9IE1hdGguZXhwKC11bmRhbXBlZEZyZXEgKiBkdXJhdGlvbik7XG4gICAgICAgICAgICBjb25zdCBiID0gdW5kYW1wZWRGcmVxICogZHVyYXRpb24gKyAxO1xuICAgICAgICAgICAgcmV0dXJuIC1zYWZlTWluICsgYSAqIGI7XG4gICAgICAgIH07XG4gICAgICAgIGRlcml2YXRpdmUgPSAodW5kYW1wZWRGcmVxKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBhID0gTWF0aC5leHAoLXVuZGFtcGVkRnJlcSAqIGR1cmF0aW9uKTtcbiAgICAgICAgICAgIGNvbnN0IGIgPSAtdW5kYW1wZWRGcmVxICogKGR1cmF0aW9uICogZHVyYXRpb24pO1xuICAgICAgICAgICAgcmV0dXJuIGEgKiBiO1xuICAgICAgICB9O1xuICAgIH1cbiAgICBjb25zdCBpbml0aWFsR3Vlc3MgPSA1IC8gZHVyYXRpb247XG4gICAgY29uc3QgY3JpdGljYWxGcmVxID0gYXBwcm94aW1hdGVSb290KGVudmVsb3BlLCBkZXJpdmF0aXZlLCBpbml0aWFsR3Vlc3MpO1xuICAgIGNvbnN0IHVuZGFtcGVkRnJlcSA9IGNyaXRpY2FsRnJlcSAqXG4gICAgICAgIG92ZXJkYW1wZWRGcmVxU2NhbGUoZGFtcGluZ1JhdGlvLCBjcml0aWNhbEZyZXEgKiBkdXJhdGlvbik7XG4gICAgY29uc3Qgc3RpZmZuZXNzID0gdW5kYW1wZWRGcmVxICogdW5kYW1wZWRGcmVxO1xuICAgIHJldHVybiB7XG4gICAgICAgIHN0aWZmbmVzcyxcbiAgICAgICAgZGFtcGluZzogZGFtcGluZ1JhdGlvICogMiAqIE1hdGguc3FydChzdGlmZm5lc3MpLFxuICAgICAgICBkdXJhdGlvbjogc2Vjb25kc1RvTWlsbGlzZWNvbmRzKGR1cmF0aW9uKSxcbiAgICB9O1xufVxuLyoqXG4gKiBTcHJpbmcgcGh5c2ljcyBtdXN0IGJlIGZpbml0ZS4gc3RpZmZuZXNzIGFuZCBtYXNzIGFyZSBhbHNvIGRpdmlzb3JzIHNvIG11c3RcbiAqIGJlIHBvc2l0aXZlLCB3aGVyZWFzIGEgZGFtcGluZyBvZiAwIGlzIGEgdmFsaWQsIHBlcnBldHVhbGx5IG9zY2lsbGF0aW5nXG4gKiBzcHJpbmcuIFJlbGF0aW9uYWwgcmF0aGVyIHRoYW4gTnVtYmVyLmlzRmluaXRlIHNvIG51bWVyaWMgc3RyaW5ncyBzdGlsbFxuICogY29lcmNlLlxuICovXG5jb25zdCBpc1ZhbGlkUGh5c2ljcyA9ICh2YWx1ZSwgY2FuQmVaZXJvKSA9PiAoY2FuQmVaZXJvID8gdmFsdWUgPj0gMCA6IHZhbHVlID4gMCkgJiYgdmFsdWUgPCBJbmZpbml0eTtcbi8qKlxuICogUmV0dXJucyB2YWx1ZSBpZiBpdCdzIHVzYWJsZSBzcHJpbmcgcGh5c2ljcywgb3RoZXJ3aXNlIHVuZGVmaW5lZCBzbyBjYWxsZXJzXG4gKiBmYWxsIGJhY2sgdG8gdGhlIGRlZmF1bHQuIEFuIGV4cGxpY2l0IGB1bmRlZmluZWRgLCBlLmcuIGZyb20gYSBmb3J3YXJkZWRcbiAqIG9wdGlvbmFsIHByb3AsIG11c3QgZmFsbCBiYWNrIHRvby4gSW52YWxpZCBwaHlzaWNzIHdvdWxkIG90aGVyd2lzZSByZXNvbHZlXG4gKiB0byBOYU4gc3ByaW5nIHZhbHVlcyB0aGF0IG5ldmVyIHJlcG9ydCBkb25lLlxuICovXG5mdW5jdGlvbiByZXNvbHZlUGh5c2ljcyh2YWx1ZSwgY2FuQmVaZXJvKSB7XG4gICAgaWYgKGlzVmFsaWRQaHlzaWNzKHZhbHVlLCBjYW5CZVplcm8pKVxuICAgICAgICByZXR1cm4gdmFsdWU7XG4gICAgaWYgKHByb2Nlc3MuZW52Lk5PREVfRU5WICE9PSBcInByb2R1Y3Rpb25cIikge1xuICAgICAgICB3YXJuaW5nKHZhbHVlID09PSB1bmRlZmluZWQsIFwiU3ByaW5nIHN0aWZmbmVzcyBhbmQgbWFzcyBtdXN0IGJlIHBvc2l0aXZlLCBkYW1waW5nIDAgb3IgZ3JlYXRlclwiLCBcInNwcmluZy1pbnZhbGlkLXBoeXNpY3NcIik7XG4gICAgfVxuICAgIHJldHVybiB1bmRlZmluZWQ7XG59XG5mdW5jdGlvbiBnZXRTcHJpbmdPcHRpb25zKG9wdGlvbnMpIHtcbiAgICAvKipcbiAgICAgKiBSZXNvbHZlIHBoeXNpY3MgYmVmb3JlIGNob29zaW5nIGJldHdlZW4gcGh5c2ljcy0gYW5kIGR1cmF0aW9uLWJhc2VkXG4gICAgICogcmVzb2x1dGlvbiwgc28gYW4gaW52YWxpZCBzdGlmZm5lc3MgZG9lc24ndCBhbHNvIHNpbGVudGx5IGRpc2NhcmQgYVxuICAgICAqIHZhbGlkIGR1cmF0aW9uL2JvdW5jZS5cbiAgICAgKi9cbiAgICBjb25zdCB2YWxpZFN0aWZmbmVzcyA9IHJlc29sdmVQaHlzaWNzKG9wdGlvbnMuc3RpZmZuZXNzKTtcbiAgICBjb25zdCB2YWxpZERhbXBpbmcgPSByZXNvbHZlUGh5c2ljcyhvcHRpb25zLmRhbXBpbmcsIHRydWUpO1xuICAgIGNvbnN0IHZhbGlkTWFzcyA9IHJlc29sdmVQaHlzaWNzKG9wdGlvbnMubWFzcyk7XG4gICAgY29uc3Qgc3ByaW5nT3B0aW9ucyA9IHtcbiAgICAgICAgLi4ub3B0aW9ucyxcbiAgICAgICAgc3RpZmZuZXNzOiB2YWxpZFN0aWZmbmVzcyA/PyBkZWZhdWx0U3RpZmZuZXNzLFxuICAgICAgICBkYW1waW5nOiB2YWxpZERhbXBpbmcgPz8gZGVmYXVsdERhbXBpbmcsXG4gICAgICAgIG1hc3M6IHZhbGlkTWFzcyA/PyBkZWZhdWx0TWFzcyxcbiAgICAgICAgaXNSZXNvbHZlZEZyb21EdXJhdGlvbjogZmFsc2UsXG4gICAgICAgIC8vIHN0aWZmbmVzcy9kYW1waW5nL21hc3Mgb3ZlcnJpZGVzIGR1cmF0aW9uL2JvdW5jZVxuICAgICAgICBpc1RpbWVEZWZpbmVkOiAodmFsaWRTdGlmZm5lc3MgPz8gdmFsaWREYW1waW5nID8/IHZhbGlkTWFzcykgPT09IHVuZGVmaW5lZCAmJlxuICAgICAgICAgICAgKG9wdGlvbnMuZHVyYXRpb24gIT09IHVuZGVmaW5lZCB8fCBvcHRpb25zLmJvdW5jZSAhPT0gdW5kZWZpbmVkKSxcbiAgICB9O1xuICAgIGlmIChzcHJpbmdPcHRpb25zLmlzVGltZURlZmluZWQpIHtcbiAgICAgICAgaWYgKG9wdGlvbnMudmlzdWFsRHVyYXRpb24pIHtcbiAgICAgICAgICAgIGNvbnN0IGRhbXBpbmdSYXRpbyA9IGJvdW5jZVRvRGFtcGluZ1JhdGlvKG9wdGlvbnMuYm91bmNlIHx8IDApO1xuICAgICAgICAgICAgY29uc3Qgcm9vdCA9ICgoMiAqIE1hdGguUEkpIC8gKG9wdGlvbnMudmlzdWFsRHVyYXRpb24gKiAxLjIpKSAqXG4gICAgICAgICAgICAgICAgb3ZlcmRhbXBlZEZyZXFTY2FsZShkYW1waW5nUmF0aW8sICgyICogTWF0aC5QSSkgLyAxLjIpO1xuICAgICAgICAgICAgc3ByaW5nT3B0aW9ucy5zdGlmZm5lc3MgPSByb290ICogcm9vdDtcbiAgICAgICAgICAgIHNwcmluZ09wdGlvbnMuZGFtcGluZyA9XG4gICAgICAgICAgICAgICAgMiAqIGRhbXBpbmdSYXRpbyAqIE1hdGguc3FydChzcHJpbmdPcHRpb25zLnN0aWZmbmVzcyk7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICBPYmplY3QuYXNzaWduKHNwcmluZ09wdGlvbnMsIGZpbmRTcHJpbmcoc3ByaW5nT3B0aW9ucykpO1xuICAgICAgICAgICAgc3ByaW5nT3B0aW9ucy5pc1Jlc29sdmVkRnJvbUR1cmF0aW9uID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICAvKipcbiAgICAgICAgICogVGltZSBvcHRpb25zIGNhbiBkZWdlbmVyYXRlOiBhIE5hTiBib3VuY2UgZ2l2ZXMgYSBOYU4gZGFtcGluZywgYW5cbiAgICAgICAgICogaW5maW5pdGUgdmlzdWFsRHVyYXRpb24gYSAwIHN0aWZmbmVzcywgYW5kIGZpbmRTcHJpbmcgTmFOIGZvciBib3RoXG4gICAgICAgICAqIHdoZW4gaXQgZG9lc24ndCBjb252ZXJnZS4gUmVwbGFjZSB0aGUgdHdvIHRvZ2V0aGVyLCBzbyB0aGVcbiAgICAgICAgICogcmVsYXRpb25zaGlwIGR1cmF0aW9uIHJlc29sdXRpb24gZXN0YWJsaXNoZXMgYmV0d2VlbiB0aGVtIGlzIG5ldmVyXG4gICAgICAgICAqIGxlZnQgaGFsZi1vdmVyd3JpdHRlbi5cbiAgICAgICAgICovXG4gICAgICAgIGlmICghaXNWYWxpZFBoeXNpY3Moc3ByaW5nT3B0aW9ucy5zdGlmZm5lc3MpIHx8XG4gICAgICAgICAgICAhaXNWYWxpZFBoeXNpY3Moc3ByaW5nT3B0aW9ucy5kYW1waW5nLCB0cnVlKSkge1xuICAgICAgICAgICAgc3ByaW5nT3B0aW9ucy5zdGlmZm5lc3MgPSBkZWZhdWx0U3RpZmZuZXNzO1xuICAgICAgICAgICAgc3ByaW5nT3B0aW9ucy5kYW1waW5nID0gZGVmYXVsdERhbXBpbmc7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHNwcmluZ09wdGlvbnM7XG59XG5mdW5jdGlvbiBzcHJpbmdHZW5lcmF0b3Iob3B0aW9uc09yVmlzdWFsRHVyYXRpb24gPSBkZWZhdWx0VmlzdWFsRHVyYXRpb24sIGJvdW5jZSA9IGRlZmF1bHRCb3VuY2UpIHtcbiAgICBjb25zdCBvcHRpb25zID0gdHlwZW9mIG9wdGlvbnNPclZpc3VhbER1cmF0aW9uICE9PSBcIm9iamVjdFwiXG4gICAgICAgID8ge1xuICAgICAgICAgICAgdmlzdWFsRHVyYXRpb246IG9wdGlvbnNPclZpc3VhbER1cmF0aW9uLFxuICAgICAgICAgICAga2V5ZnJhbWVzOiBbMCwgMV0sXG4gICAgICAgICAgICBib3VuY2UsXG4gICAgICAgIH1cbiAgICAgICAgOiBvcHRpb25zT3JWaXN1YWxEdXJhdGlvbjtcbiAgICBjb25zdCBvcmlnaW4gPSBvcHRpb25zLmtleWZyYW1lc1swXTtcbiAgICBjb25zdCB0YXJnZXQgPSBvcHRpb25zLmtleWZyYW1lc1tvcHRpb25zLmtleWZyYW1lcy5sZW5ndGggLSAxXTtcbiAgICAvKipcbiAgICAgKiBUaGlzIGlzIHRoZSBJdGVyYXRvci1zcGVjIHJldHVybiB2YWx1ZS4gV2UgZW5zdXJlIGl0J3MgbXV0YWJsZSByYXRoZXIgdGhhbiB1c2luZyBhIGdlbmVyYXRvclxuICAgICAqIHRvIHJlZHVjZSBHQyBkdXJpbmcgYW5pbWF0aW9uLlxuICAgICAqL1xuICAgIGNvbnN0IHN0YXRlID0geyBkb25lOiBmYWxzZSwgdmFsdWU6IG9yaWdpbiB9O1xuICAgIGNvbnN0IHsgc3RpZmZuZXNzLCBkYW1waW5nLCBtYXNzLCBkdXJhdGlvbiwgaXNSZXNvbHZlZEZyb21EdXJhdGlvbiwgaXNUaW1lRGVmaW5lZCwgfSA9IGdldFNwcmluZ09wdGlvbnMoeyAuLi5vcHRpb25zIH0pO1xuICAgIC8qKlxuICAgICAqIFRpbWUtZGVmaW5lZCBzcHJpbmdzIGlnbm9yZSBpbmhlcml0ZWQgdmVsb2NpdHkuIFZlbG9jaXR5IGZyb21cbiAgICAgKiBpbnRlcnJ1cHRlZCBhbmltYXRpb25zIGNhdXNlcyBtYXNzaXZlIG9zY2lsbGF0aW9uIG9uIHNtYWxsLXJhbmdlXG4gICAgICogYW5pbWF0aW9ucy5cbiAgICAgKi9cbiAgICBjb25zdCBpbmhlcml0VmVsb2NpdHkgPSAodmVsb2NpdHkpID0+IGlzVGltZURlZmluZWQgPyAwIDogLW1pbGxpc2Vjb25kc1RvU2Vjb25kcyh2ZWxvY2l0eSk7XG4gICAgY29uc3QgZGFtcGluZ1JhdGlvID0gZGFtcGluZyAvICgyICogTWF0aC5zcXJ0KHN0aWZmbmVzcyAqIG1hc3MpKTtcbiAgICBjb25zdCB1bmRhbXBlZEFuZ3VsYXJGcmVxID0gbWlsbGlzZWNvbmRzVG9TZWNvbmRzKE1hdGguc3FydChzdGlmZm5lc3MgLyBtYXNzKSk7XG4gICAgY29uc3QgZGVjYXkgPSBkYW1waW5nUmF0aW8gKiB1bmRhbXBlZEFuZ3VsYXJGcmVxO1xuICAgIC8qKlxuICAgICAqIEV2ZXJ5dGhpbmcgdGhhdCBjaGFuZ2VzIHdoZW4gdGhlIHNwcmluZyBpcyByZXRhcmdldGVkOiB3cml0dGVuIGJ5XG4gICAgICogcmV0YXJnZXQoKSBhbmQgdXBkYXRlKCksIHJlYWQgYnkgdGhlIHJlc29sdmVycy4gR3JvdXBlZCBvbiBvbmUgb2JqZWN0LFxuICAgICAqIGxpa2UgdGhlIGNvZWZmaWNpZW50cyAoYykgYmVsb3cuIFdyaXRpbmcgZG91YmxlcyB0byBvYmplY3QgZmllbGRzXG4gICAgICogbWVhc3VyZWQgbWFyZ2luYWxseSBmYXN0ZXIgdGhhbiB0byBjYXB0dXJlZCBsZXQgdmFyaWFibGVzIGluIG9wdGltaXNlZFxuICAgICAqIGNvZGU7IG5laXRoZXIgYWxsb2NhdGVzLCBzbyB0aGlzIGlzIGEgZ3JvdXBpbmcgY2hvaWNlLCBub3QgYSBHQyBvbmUuXG4gICAgICovXG4gICAgY29uc3QgcyA9IHtcbiAgICAgICAgdGFyZ2V0LFxuICAgICAgICBkZWx0YTogdGFyZ2V0IC0gb3JpZ2luLFxuICAgICAgICB2ZWxvY2l0eTogaW5oZXJpdFZlbG9jaXR5KG9wdGlvbnMudmVsb2NpdHkgfHwgMCkgfHwgMCxcbiAgICAgICAgcmVzdFNwZWVkOiAwLFxuICAgICAgICByZXN0RGVsdGE6IDAsXG4gICAgfTtcbiAgICAvKipcbiAgICAgKiBJZiB3ZSdyZSB3b3JraW5nIG9uIGEgZ3JhbnVsYXIgc2NhbGUsIHVzZSBzbWFsbGVyIGRlZmF1bHRzIGZvciBkZXRlcm1pbmluZ1xuICAgICAqIHdoZW4gdGhlIHNwcmluZyBpcyBmaW5pc2hlZC5cbiAgICAgKlxuICAgICAqIFRoZXNlIGRlZmF1bHRzIGhhdmUgYmVlbiBzZWxlY3RlZCBlbXBpcmljYWxseSBiYXNlZCBvbiB3aGF0IHN0cmlrZXMgYSBnb29kXG4gICAgICogcmF0aW8gYmV0d2VlbiBmZWVsaW5nIGdvb2QgYW5kIGZpbmlzaGluZyBhcyBzb29uIGFzIGNoYW5nZXMgYXJlIGltcGVyY2VwdGlibGUuXG4gICAgICovXG4gICAgY29uc3Qgc2V0UmVzdFRocmVzaG9sZHMgPSAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlzR3JhbnVsYXJTY2FsZSA9IE1hdGguYWJzKHMuZGVsdGEpIDwgNTtcbiAgICAgICAgcy5yZXN0U3BlZWQgPVxuICAgICAgICAgICAgb3B0aW9ucy5yZXN0U3BlZWQgfHxcbiAgICAgICAgICAgICAgICAoaXNHcmFudWxhclNjYWxlID8gcmVzdFNwZWVkR3JhbnVsYXIgOiByZXN0U3BlZWREZWZhdWx0KTtcbiAgICAgICAgcy5yZXN0RGVsdGEgPVxuICAgICAgICAgICAgb3B0aW9ucy5yZXN0RGVsdGEgfHxcbiAgICAgICAgICAgICAgICAoaXNHcmFudWxhclNjYWxlID8gcmVzdERlbHRhR3JhbnVsYXIgOiByZXN0RGVsdGFEZWZhdWx0KTtcbiAgICB9O1xuICAgIHNldFJlc3RUaHJlc2hvbGRzKCk7XG4gICAgbGV0IHJlc29sdmVTcHJpbmc7XG4gICAgbGV0IHJlc29sdmVWZWxvY2l0eTtcbiAgICAvKipcbiAgICAgKiBEZXJpdmVzIHRoZSBjb2VmZmljaWVudHMgdGhhdCBkZXBlbmQgb24gb3JpZ2luLCB0YXJnZXQgYW5kIGluaXRpYWxcbiAgICAgKiB2ZWxvY2l0eS4gQ2FsbGVkIG9uY2Ugbm93IGFuZCBhZ2FpbiB3aGVuZXZlciB0aGUgc3ByaW5nIGlzIHJldGFyZ2V0ZWQuXG4gICAgICovXG4gICAgbGV0IHVwZGF0ZTtcbiAgICBpZiAoZGFtcGluZ1JhdGlvIDwgMSkge1xuICAgICAgICBjb25zdCBhbmd1bGFyRnJlcSA9IGNhbGNBbmd1bGFyRnJlcSh1bmRhbXBlZEFuZ3VsYXJGcmVxLCBkYW1waW5nUmF0aW8pO1xuICAgICAgICAvKipcbiAgICAgICAgICogQSBpcyB0aGUgcG9zaXRpb24gY29lZmZpY2llbnQsIHNpbkMvY29zQyB0aGUgY29lZmZpY2llbnRzIG9mIHRoZVxuICAgICAgICAgKiBhbmFseXRpY2FsIGRlcml2YXRpdmUgKHB4L21zKS4gVGhlIGV4cC9zaW4vY29zIHRlcm1zIGRlcGVuZCBvbmx5XG4gICAgICAgICAqIG9uIHQsIHNvIHRoZXkncmUgbWVtb2l6ZWQgYnkgdCBpbmRlcGVuZGVudGx5IG9mIHRoZSB0YXJnZXQ6IGFcbiAgICAgICAgICogc3ByaW5nIHJldGFyZ2V0ZWQgZXZlcnkgZnJhbWUgc2FtcGxlcyB0aGUgc2FtZSB0IGVhY2ggZnJhbWUgYW5kXG4gICAgICAgICAqIHNraXBzIHRoZSB0cmFuc2NlbmRlbnRhbHMgZW50aXJlbHkuXG4gICAgICAgICAqL1xuICAgICAgICBjb25zdCBjID0geyBBOiAwLCBzaW5DOiAwLCBjb3NDOiAwLCB0OiAtMSwgZW52OiAwLCBzaW46IDAsIGNvczogMCB9O1xuICAgICAgICB1cGRhdGUgPSAoKSA9PiB7XG4gICAgICAgICAgICBjLkEgPSAocy52ZWxvY2l0eSArIGRlY2F5ICogcy5kZWx0YSkgLyBhbmd1bGFyRnJlcTtcbiAgICAgICAgICAgIGMuc2luQyA9IGRlY2F5ICogYy5BICsgcy5kZWx0YSAqIGFuZ3VsYXJGcmVxO1xuICAgICAgICAgICAgYy5jb3NDID0gZGVjYXkgKiBzLmRlbHRhIC0gYy5BICogYW5ndWxhckZyZXE7XG4gICAgICAgIH07XG4gICAgICAgIGNvbnN0IHNhbXBsZSA9ICh0KSA9PiB7XG4gICAgICAgICAgICBpZiAodCAhPT0gYy50KSB7XG4gICAgICAgICAgICAgICAgYy50ID0gdDtcbiAgICAgICAgICAgICAgICBjLmVudiA9IE1hdGguZXhwKC1kZWNheSAqIHQpO1xuICAgICAgICAgICAgICAgIGMuc2luID0gTWF0aC5zaW4oYW5ndWxhckZyZXEgKiB0KTtcbiAgICAgICAgICAgICAgICBjLmNvcyA9IE1hdGguY29zKGFuZ3VsYXJGcmVxICogdCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgICAgIC8vIFVuZGVyZGFtcGVkIHNwcmluZ1xuICAgICAgICByZXNvbHZlU3ByaW5nID0gKHQpID0+IHtcbiAgICAgICAgICAgIHNhbXBsZSh0KTtcbiAgICAgICAgICAgIHJldHVybiBzLnRhcmdldCAtIGMuZW52ICogKGMuQSAqIGMuc2luICsgcy5kZWx0YSAqIGMuY29zKTtcbiAgICAgICAgfTtcbiAgICAgICAgcmVzb2x2ZVZlbG9jaXR5ID0gKHQpID0+IHtcbiAgICAgICAgICAgIHNhbXBsZSh0KTtcbiAgICAgICAgICAgIHJldHVybiBjLmVudiAqIChjLnNpbkMgKiBjLnNpbiArIGMuY29zQyAqIGMuY29zKTtcbiAgICAgICAgfTtcbiAgICB9XG4gICAgZWxzZSBpZiAoZGFtcGluZ1JhdGlvID09PSAxKSB7XG4gICAgICAgIC8vIENyaXRpY2FsbHkgZGFtcGVkIHNwcmluZ1xuICAgICAgICByZXNvbHZlU3ByaW5nID0gKHQpID0+IHMudGFyZ2V0IC1cbiAgICAgICAgICAgIE1hdGguZXhwKC11bmRhbXBlZEFuZ3VsYXJGcmVxICogdCkgKlxuICAgICAgICAgICAgICAgIChzLmRlbHRhICsgKHMudmVsb2NpdHkgKyB1bmRhbXBlZEFuZ3VsYXJGcmVxICogcy5kZWx0YSkgKiB0KTtcbiAgICAgICAgLy8gQW5hbHl0aWNhbCBkZXJpdmF0aXZlIG9mIGNyaXRpY2FsbHkgZGFtcGVkIHNwcmluZyAocHgvbXMpXG4gICAgICAgIGNvbnN0IGMgPSB7IEM6IDAgfTtcbiAgICAgICAgdXBkYXRlID0gKCkgPT4ge1xuICAgICAgICAgICAgYy5DID0gcy52ZWxvY2l0eSArIHVuZGFtcGVkQW5ndWxhckZyZXEgKiBzLmRlbHRhO1xuICAgICAgICB9O1xuICAgICAgICByZXNvbHZlVmVsb2NpdHkgPSAodCkgPT4gTWF0aC5leHAoLXVuZGFtcGVkQW5ndWxhckZyZXEgKiB0KSAqXG4gICAgICAgICAgICAodW5kYW1wZWRBbmd1bGFyRnJlcSAqIGMuQyAqIHQgLSBzLnZlbG9jaXR5KTtcbiAgICB9XG4gICAgZWxzZSB7XG4gICAgICAgIC8qKlxuICAgICAgICAgKiBPdmVyZGFtcGVkIHNwcmluZzogdGhlIHN1bSBvZiBhIHNsb3cgYW5kIGEgZmFzdCBkZWNheWluZ1xuICAgICAgICAgKiBleHBvbmVudGlhbCwgc28gbm8gdGVybSBjYW4gb3ZlcmZsb3cgaG93ZXZlciBoZWF2aWx5IGl0J3MgZGFtcGVkLlxuICAgICAgICAgKi9cbiAgICAgICAgY29uc3QgZGFtcGVkQW5ndWxhckZyZXEgPSB1bmRhbXBlZEFuZ3VsYXJGcmVxICogTWF0aC5zcXJ0KGRhbXBpbmdSYXRpbyAqIGRhbXBpbmdSYXRpbyAtIDEpO1xuICAgICAgICBjb25zdCBzbG93ID0gZGVjYXkgLSBkYW1wZWRBbmd1bGFyRnJlcTtcbiAgICAgICAgY29uc3QgZmFzdCA9IGRlY2F5ICsgZGFtcGVkQW5ndWxhckZyZXE7XG4gICAgICAgIC8qKlxuICAgICAgICAgKiBQaHlzaWNzLWRlZmluZWQgc3ByaW5ncyBrZWVwIGEgbm9uLXBoeXNpY2FsIGxpbWl0OiBvbmNlXG4gICAgICAgICAqIGRhbXBlZEFuZ3VsYXJGcmVxICogdCBwYXNzZXMgMzAwLCBib3RoIHRlcm1zIGRlY2F5IGF0IHRoZSBkYW1waW5nXG4gICAgICAgICAqIHJhdGUuIEhlYXZpbHkgb3ZlcmRhbXBlZCBkcmFnIHNwcmluZ3MgKGRyYWdFbGFzdGljOiAwLFxuICAgICAgICAgKiBkcmFnVHJhbnNpdGlvbikgcmVseSBvbiB0aGlzIHRvIHNldHRsZSBhbG1vc3QgYXQgb25jZSByYXRoZXIgdGhhblxuICAgICAgICAgKiBjcmVlcCBhdCBzdGlmZm5lc3MgLyBkYW1waW5nLiBJdCBvbmx5IGFwcGxpZXMgd2hlbiByZWFjaGVkIHdpdGhpblxuICAgICAgICAgKiAzMDBtcyAoYSBkYW1wZWRBbmd1bGFyRnJlcSBvZiAxIHJhZC9tcyksIHNvIGl0IHJlYWRzIGFzIGEgc3RpZmZcbiAgICAgICAgICogc3ByaW5nIHNuYXBwaW5nIGludG8gcGxhY2U6IGFueSBsYXRlciBhbmQgaXQgY3V0cyBvZmYgYSBzbG93IHNwcmluZ1xuICAgICAgICAgKiB0aGF0J3MgdmlzaWJseSBzdGlsbCBtb3ZpbmcgKCMxMjA3KS4gTmVnYXRpdmUgYm91bmNlIG5lZWRzIHRoZVxuICAgICAgICAgKiBleGFjdCBjdXJ2ZSwgc28gdGltZS1kZWZpbmVkIHNwcmluZ3MgYXJlIGV4ZW1wdC5cbiAgICAgICAgICovXG4gICAgICAgIGNvbnN0IGxpbWl0ID0gZGFtcGVkQW5ndWxhckZyZXEgPCAxIHx8IGlzVGltZURlZmluZWRcbiAgICAgICAgICAgID8gSW5maW5pdHlcbiAgICAgICAgICAgIDogMzAwIC8gZGFtcGVkQW5ndWxhckZyZXE7XG4gICAgICAgIGNvbnN0IGRlY2F5QXQgPSAocmF0ZSwgdCkgPT4gTWF0aC5leHAodCA+IGxpbWl0ID8gKGRlY2F5IC0gcmF0ZSkgKiBsaW1pdCAtIGRlY2F5ICogdCA6IC1yYXRlICogdCk7XG4gICAgICAgIGNvbnN0IGMgPSB7IFM6IDAsIEY6IDAgfTtcbiAgICAgICAgdXBkYXRlID0gKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgUCA9IChzLnZlbG9jaXR5ICsgZGVjYXkgKiBzLmRlbHRhKSAvIGRhbXBlZEFuZ3VsYXJGcmVxO1xuICAgICAgICAgICAgYy5TID0gKHMuZGVsdGEgKyBQKSAvIDI7XG4gICAgICAgICAgICBjLkYgPSAocy5kZWx0YSAtIFApIC8gMjtcbiAgICAgICAgfTtcbiAgICAgICAgcmVzb2x2ZVNwcmluZyA9ICh0KSA9PiBzLnRhcmdldCAtIGMuUyAqIGRlY2F5QXQoc2xvdywgdCkgLSBjLkYgKiBkZWNheUF0KGZhc3QsIHQpO1xuICAgICAgICAvLyBBbmFseXRpY2FsIGRlcml2YXRpdmUgb2Ygb3ZlcmRhbXBlZCBzcHJpbmcgKHB4L21zKVxuICAgICAgICByZXNvbHZlVmVsb2NpdHkgPSAodCkgPT4gc2xvdyAqIGMuUyAqIGRlY2F5QXQoc2xvdywgdCkgKyBmYXN0ICogYy5GICogZGVjYXlBdChmYXN0LCB0KTtcbiAgICB9XG4gICAgdXBkYXRlKCk7XG4gICAgY29uc3QgY2FsY3VsYXRlZER1cmF0aW9uID0gaXNSZXNvbHZlZEZyb21EdXJhdGlvbiA/IGR1cmF0aW9uIHx8IG51bGwgOiBudWxsO1xuICAgIGNvbnN0IGdlbmVyYXRvciA9IHtcbiAgICAgICAgY2FsY3VsYXRlZER1cmF0aW9uLFxuICAgICAgICAvKipcbiAgICAgICAgICogQWltIHRoZSBzcHJpbmcgYXQgYSBuZXcgdGFyZ2V0IGZyb20gaXRzIGN1cnJlbnQgcG9zaXRpb24gYW5kXG4gICAgICAgICAqIHZlbG9jaXR5LCByZXVzaW5nIHRoZSByZXNvbHZlZCBwaHlzaWNzIGFuZCBjbG9zdXJlcy5cbiAgICAgICAgICovXG4gICAgICAgIHJldGFyZ2V0OiAoa2V5ZnJhbWVzLCBuZXdWZWxvY2l0eSkgPT4ge1xuICAgICAgICAgICAgcy50YXJnZXQgPSBrZXlmcmFtZXNba2V5ZnJhbWVzLmxlbmd0aCAtIDFdO1xuICAgICAgICAgICAgcy5kZWx0YSA9IHMudGFyZ2V0IC0ga2V5ZnJhbWVzWzBdO1xuICAgICAgICAgICAgcy52ZWxvY2l0eSA9IGluaGVyaXRWZWxvY2l0eShuZXdWZWxvY2l0eSk7XG4gICAgICAgICAgICAvLyBEZWZhdWx0IHRocmVzaG9sZHMgZGVwZW5kIG9uIHRoZSBzY2FsZSBvZiB0aGUgbmV3IGRlbHRhXG4gICAgICAgICAgICBpZiAoIShvcHRpb25zLnJlc3RTcGVlZCAmJiBvcHRpb25zLnJlc3REZWx0YSkpXG4gICAgICAgICAgICAgICAgc2V0UmVzdFRocmVzaG9sZHMoKTtcbiAgICAgICAgICAgIC8vIEludmFsaWRhdGUgYW55IGR1cmF0aW9uIGxhemlseSBjYWNoZWQgYnkgSlNBbmltYXRpb25cbiAgICAgICAgICAgIGdlbmVyYXRvci5jYWxjdWxhdGVkRHVyYXRpb24gPSBjYWxjdWxhdGVkRHVyYXRpb247XG4gICAgICAgICAgICBzdGF0ZS5kb25lID0gZmFsc2U7XG4gICAgICAgICAgICB1cGRhdGUoKTtcbiAgICAgICAgfSxcbiAgICAgICAgdmVsb2NpdHk6ICh0KSA9PiBzZWNvbmRzVG9NaWxsaXNlY29uZHMocmVzb2x2ZVZlbG9jaXR5KHQpKSxcbiAgICAgICAgbmV4dDogKHQpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGN1cnJlbnQgPSByZXNvbHZlU3ByaW5nKHQpO1xuICAgICAgICAgICAgaWYgKCFpc1Jlc29sdmVkRnJvbUR1cmF0aW9uKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgY3VycmVudFZlbG9jaXR5ID0gc2Vjb25kc1RvTWlsbGlzZWNvbmRzKHJlc29sdmVWZWxvY2l0eSh0KSk7XG4gICAgICAgICAgICAgICAgc3RhdGUuZG9uZSA9XG4gICAgICAgICAgICAgICAgICAgIE1hdGguYWJzKGN1cnJlbnRWZWxvY2l0eSkgPD0gcy5yZXN0U3BlZWQgJiZcbiAgICAgICAgICAgICAgICAgICAgICAgIE1hdGguYWJzKHMudGFyZ2V0IC0gY3VycmVudCkgPD0gcy5yZXN0RGVsdGE7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICBzdGF0ZS5kb25lID0gdCA+PSBkdXJhdGlvbjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHN0YXRlLnZhbHVlID0gc3RhdGUuZG9uZSA/IHMudGFyZ2V0IDogY3VycmVudDtcbiAgICAgICAgICAgIHJldHVybiBzdGF0ZTtcbiAgICAgICAgfSxcbiAgICAgICAgdG9TdHJpbmc6ICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGVhc2luZ0R1cmF0aW9uID0gTWF0aC5taW4oY2FsY0dlbmVyYXRvckR1cmF0aW9uKGdlbmVyYXRvciksIG1heEdlbmVyYXRvckR1cmF0aW9uKTtcbiAgICAgICAgICAgIGNvbnN0IGVhc2luZyA9IGdlbmVyYXRlTGluZWFyRWFzaW5nKChwcm9ncmVzcykgPT4gZ2VuZXJhdG9yLm5leHQoZWFzaW5nRHVyYXRpb24gKiBwcm9ncmVzcykudmFsdWUsIGVhc2luZ0R1cmF0aW9uLCAzMCk7XG4gICAgICAgICAgICByZXR1cm4gZWFzaW5nRHVyYXRpb24gKyBcIm1zIFwiICsgZWFzaW5nO1xuICAgICAgICB9LFxuICAgICAgICB0b1RyYW5zaXRpb246ICgpID0+IHsgfSxcbiAgICB9O1xuICAgIHJldHVybiBnZW5lcmF0b3I7XG59XG5jb25zdCBzcHJpbmcgPSAvKiBAX19QVVJFX18gKi8gT2JqZWN0LmFzc2lnbihzcHJpbmdHZW5lcmF0b3IsIHtcbiAgICBhcHBseVRvT3B0aW9uczogKG9wdGlvbnMpID0+IHtcbiAgICAgICAgY29uc3QgZ2VuZXJhdG9yT3B0aW9ucyA9IGNyZWF0ZUdlbmVyYXRvckVhc2luZyhvcHRpb25zLCAxMDAsIHNwcmluZ0dlbmVyYXRvcik7XG4gICAgICAgIG9wdGlvbnMuZWFzZSA9IGdlbmVyYXRvck9wdGlvbnMuZWFzZTtcbiAgICAgICAgb3B0aW9ucy5kdXJhdGlvbiA9IHNlY29uZHNUb01pbGxpc2Vjb25kcyhnZW5lcmF0b3JPcHRpb25zLmR1cmF0aW9uKTtcbiAgICAgICAgb3B0aW9ucy50eXBlID0gXCJrZXlmcmFtZXNcIjtcbiAgICAgICAgcmV0dXJuIG9wdGlvbnM7XG4gICAgfSxcbn0pO1xuXG5leHBvcnQgeyBzcHJpbmcgfTtcbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXNwcmluZy5tanMubWFwXG4iXSwiaWdub3JlTGlzdCI6WzAsMSwyXSwibWFwcGluZ3MiOiI7Ozs7Ozs7QUFJQSxJQUFNLHVCQUF1QjtBQUM3QixTQUFTLHNCQUFzQixXQUFXLFdBQVcsSUFBSSxjQUFjLHNCQUFzQixXQUFXO0NBQ3BHLElBQUksV0FBVztDQUNmLElBQUksUUFBUSxVQUFVLEtBQUssUUFBUTtDQUNuQyxXQUFXLEtBQUssTUFBTSxLQUFLO0NBQzNCLE9BQU8sQ0FBQyxNQUFNLFFBQVEsV0FBVyxhQUFhO0VBQzFDLFlBQVk7RUFDWixRQUFRLFVBQVUsS0FBSyxRQUFRO0VBQy9CLFdBQVcsS0FBSyxNQUFNLEtBQUs7Q0FDL0I7Q0FDQSxPQUFPLFlBQVksY0FBYyxXQUFXO0FBQ2hEOzs7OztBQ1RBLFNBQVMsc0JBQXNCLFNBQVMsUUFBUSxLQUFLLGlCQUFpQjs7Ozs7Ozs7Q0FRbEUsTUFBTSxFQUFFLFdBQVcsR0FBRyxVQUFVLE1BQU07Q0FDdEMsTUFBTSxRQUFRLEtBQUssRUFBRSxFQUFFLFNBQVMsS0FBSyxFQUFFO0NBQ3ZDLE1BQU0sWUFBWSxnQkFBZ0I7RUFDOUIsR0FBRztFQUNILFVBQVUsS0FBSyxRQUFTLElBQUksUUFBUyxRQUFRO0VBQzdDLFdBQVcsQ0FBQyxHQUFHLEtBQUs7Q0FDeEIsQ0FBQztDQUNELE1BQU0sV0FBVyxLQUFLLElBQUksc0JBQXNCLFNBQVMsR0FBRyxvQkFBb0I7Q0FDaEYsT0FBTztFQUNILE1BQU07RUFDTixPQUFPLGFBQWE7R0FDaEIsT0FBTyxVQUFVLEtBQUssV0FBVyxRQUFRLENBQUMsQ0FBQyxRQUFRO0VBQ3ZEO0VBQ0EsVUFBVSxzQkFBc0IsUUFBUTtDQUM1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