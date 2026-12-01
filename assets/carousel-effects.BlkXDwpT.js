import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { n as scroll } from "./es.iJPt2S-F.js";
// frontend/entrypoints/carousel-effects.js
/**
* Effetti di scorrimento di carousel.js, scaricati solo se servono. Con le timeline native animazioni WAAPI
* fuori dal main thread (senza le letture di clientWidth di scroll()); altrimenti le guida Motion.
* Il costruttore di ViewTimeline aggiorna stile e layout del soggetto: linkEffect va chiamata con il layout
* pulito e crea tutte le timeline prima di tutte le animazioni.
*/
var CROSSING = ["start end", "end start"];
var CROSSING_RANGE = {
	rangeStart: "entry-crossing 0%",
	rangeEnd: "exit-crossing 100%"
};
var PERSPECTIVE = "perspective(1200px)";
var supportsViewTimeline = () => typeof window.ViewTimeline === "function";
var supportsScrollTimeline = () => typeof window.ScrollTimeline === "function";
var EFFECTS = {
	parallax: (slide) => [{
		element: slide.querySelector("[data-carousel-parallax]"),
		keyframes: { translate: ["-7% 0", "7% 0"] }
	}],
	coverflow: (slide) => [{
		element: slide,
		keyframes: {
			transform: [
				`${PERSPECTIVE} rotateY(42deg) scale(0.82)`,
				`${PERSPECTIVE} rotateY(0deg) scale(1)`,
				`${PERSPECTIVE} rotateY(-42deg) scale(0.82)`
			],
			opacity: [
				.55,
				1,
				.55
			]
		}
	}]
};
/** Solo scritture, nessuna misura. */
function linkNative(element, keyframes, options) {
	const animation = element.animate(keyframes, {
		easing: "linear",
		fill: "both",
		...options
	});
	return () => animation.cancel();
}
function linkWithMotion(element, keyframes, scrollOptions) {
	const animation = animateMini(element, keyframes, { ease: "linear" });
	const stop = scroll(animation, scrollOptions);
	return () => {
		stop();
		animation.cancel();
	};
}
function linkEffect(name, track, slides) {
	const describe = EFFECTS[name];
	if (!describe) return () => {};
	const native = supportsViewTimeline();
	const targets = slides.map((slide) => ({
		slide,
		parts: describe(slide).filter(({ element }) => element)
	})).filter(({ parts }) => parts.length > 0);
	if (native) for (const target of targets) target.timeline = new window.ViewTimeline({
		subject: target.slide,
		axis: "x"
	});
	const stops = targets.flatMap(({ slide, parts, timeline }) => parts.map(({ element, keyframes }) => native ? linkNative(element, keyframes, {
		timeline,
		...CROSSING_RANGE
	}) : linkWithMotion(element, keyframes, {
		container: track,
		target: slide,
		axis: "x",
		offset: CROSSING
	})));
	return () => {
		for (const stop of stops) stop();
	};
}
/** `start` è la quota già visibile: la barra non parte mai vuota. */
function linkProgress(bar, track, start) {
	const keyframes = { scale: [`${start} 1`, "1 1"] };
	if (supportsScrollTimeline()) return linkNative(bar, keyframes, { timeline: new window.ScrollTimeline({
		source: track,
		axis: "x"
	}) });
	return linkWithMotion(bar, keyframes, {
		container: track,
		axis: "x"
	});
}
export { linkEffect, linkProgress };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY2Fyb3VzZWwtZWZmZWN0cy5CbGtYRHdwVC5qcyIsIm5hbWVzIjpbImFuaW1hdGUiXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9jYXJvdXNlbC1lZmZlY3RzLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogRWZmZXR0aSBkaSBzY29ycmltZW50byBkaSBjYXJvdXNlbC5qcywgc2NhcmljYXRpIHNvbG8gc2Ugc2Vydm9uby4gQ29uIGxlIHRpbWVsaW5lIG5hdGl2ZSBhbmltYXppb25pIFdBQVBJXG4gKiBmdW9yaSBkYWwgbWFpbiB0aHJlYWQgKHNlbnphIGxlIGxldHR1cmUgZGkgY2xpZW50V2lkdGggZGkgc2Nyb2xsKCkpOyBhbHRyaW1lbnRpIGxlIGd1aWRhIE1vdGlvbi5cbiAqIElsIGNvc3RydXR0b3JlIGRpIFZpZXdUaW1lbGluZSBhZ2dpb3JuYSBzdGlsZSBlIGxheW91dCBkZWwgc29nZ2V0dG86IGxpbmtFZmZlY3QgdmEgY2hpYW1hdGEgY29uIGlsIGxheW91dFxuICogcHVsaXRvIGUgY3JlYSB0dXR0ZSBsZSB0aW1lbGluZSBwcmltYSBkaSB0dXR0ZSBsZSBhbmltYXppb25pLlxuICovXG5cbmltcG9ydCB7IGFuaW1hdGUgfSBmcm9tICdtb3Rpb24vbWluaSc7XG5pbXBvcnQgeyBzY3JvbGwgfSBmcm9tICdtb3Rpb24nO1xuXG4vLyBMYSBzbGlkZSBhdHRyYXZlcnNhIGxhIHRyYWNjaWE6IGVudHJhIGRhIGRlc3RyYSAoMCksIGFsIGNlbnRybyAoMC41KSwgZXNjZSBhIHNpbmlzdHJhICgxKVxuY29uc3QgQ1JPU1NJTkcgPSBbJ3N0YXJ0IGVuZCcsICdlbmQgc3RhcnQnXTtcbmNvbnN0IENST1NTSU5HX1JBTkdFID0geyByYW5nZVN0YXJ0OiAnZW50cnktY3Jvc3NpbmcgMCUnLCByYW5nZUVuZDogJ2V4aXQtY3Jvc3NpbmcgMTAwJScgfTtcbmNvbnN0IFBFUlNQRUNUSVZFID0gJ3BlcnNwZWN0aXZlKDEyMDBweCknO1xuXG5jb25zdCBzdXBwb3J0c1ZpZXdUaW1lbGluZSA9ICgpID0+IHR5cGVvZiB3aW5kb3cuVmlld1RpbWVsaW5lID09PSAnZnVuY3Rpb24nO1xuY29uc3Qgc3VwcG9ydHNTY3JvbGxUaW1lbGluZSA9ICgpID0+IHR5cGVvZiB3aW5kb3cuU2Nyb2xsVGltZWxpbmUgPT09ICdmdW5jdGlvbic7XG5cbmNvbnN0IEVGRkVDVFMgPSB7XG4gIHBhcmFsbGF4OiAoc2xpZGUpID0+IFtcbiAgICB7XG4gICAgICAvLyBDb250ZW5pdG9yZSwgbm9uIGwnPGltZz46IGNvbiBkZWZlcnJlZC1tZWRpYSBsJ2ltbWFnaW5lIGFycml2YSBkb3BvIGlsIGNvbGxlZ2FtZW50b1xuICAgICAgZWxlbWVudDogc2xpZGUucXVlcnlTZWxlY3RvcignW2RhdGEtY2Fyb3VzZWwtcGFyYWxsYXhdJyksXG4gICAgICBrZXlmcmFtZXM6IHsgdHJhbnNsYXRlOiBbJy03JSAwJywgJzclIDAnXSB9LFxuICAgIH0sXG4gIF0sXG4gIGNvdmVyZmxvdzogKHNsaWRlKSA9PiBbXG4gICAge1xuICAgICAgZWxlbWVudDogc2xpZGUsXG4gICAgICBrZXlmcmFtZXM6IHtcbiAgICAgICAgdHJhbnNmb3JtOiBbXG4gICAgICAgICAgYCR7UEVSU1BFQ1RJVkV9IHJvdGF0ZVkoNDJkZWcpIHNjYWxlKDAuODIpYCxcbiAgICAgICAgICBgJHtQRVJTUEVDVElWRX0gcm90YXRlWSgwZGVnKSBzY2FsZSgxKWAsXG4gICAgICAgICAgYCR7UEVSU1BFQ1RJVkV9IHJvdGF0ZVkoLTQyZGVnKSBzY2FsZSgwLjgyKWAsXG4gICAgICAgIF0sXG4gICAgICAgIG9wYWNpdHk6IFswLjU1LCAxLCAwLjU1XSxcbiAgICAgIH0sXG4gICAgfSxcbiAgXSxcbn07XG5cbi8qKiBTb2xvIHNjcml0dHVyZSwgbmVzc3VuYSBtaXN1cmEuICovXG5mdW5jdGlvbiBsaW5rTmF0aXZlKGVsZW1lbnQsIGtleWZyYW1lcywgb3B0aW9ucykge1xuICBjb25zdCBhbmltYXRpb24gPSBlbGVtZW50LmFuaW1hdGUoa2V5ZnJhbWVzLCB7IGVhc2luZzogJ2xpbmVhcicsIGZpbGw6ICdib3RoJywgLi4ub3B0aW9ucyB9KTtcbiAgcmV0dXJuICgpID0+IGFuaW1hdGlvbi5jYW5jZWwoKTtcbn1cblxuZnVuY3Rpb24gbGlua1dpdGhNb3Rpb24oZWxlbWVudCwga2V5ZnJhbWVzLCBzY3JvbGxPcHRpb25zKSB7XG4gIGNvbnN0IGFuaW1hdGlvbiA9IGFuaW1hdGUoZWxlbWVudCwga2V5ZnJhbWVzLCB7IGVhc2U6ICdsaW5lYXInIH0pO1xuICBjb25zdCBzdG9wID0gc2Nyb2xsKGFuaW1hdGlvbiwgc2Nyb2xsT3B0aW9ucyk7XG4gIHJldHVybiAoKSA9PiB7XG4gICAgc3RvcCgpO1xuICAgIGFuaW1hdGlvbi5jYW5jZWwoKTtcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGxpbmtFZmZlY3QobmFtZSwgdHJhY2ssIHNsaWRlcykge1xuICBjb25zdCBkZXNjcmliZSA9IEVGRkVDVFNbbmFtZV07XG4gIGlmICghZGVzY3JpYmUpIHJldHVybiAoKSA9PiB7fTtcblxuICBjb25zdCBuYXRpdmUgPSBzdXBwb3J0c1ZpZXdUaW1lbGluZSgpO1xuICBjb25zdCB0YXJnZXRzID0gc2xpZGVzXG4gICAgLm1hcCgoc2xpZGUpID0+ICh7IHNsaWRlLCBwYXJ0czogZGVzY3JpYmUoc2xpZGUpLmZpbHRlcigoeyBlbGVtZW50IH0pID0+IGVsZW1lbnQpIH0pKVxuICAgIC5maWx0ZXIoKHsgcGFydHMgfSkgPT4gcGFydHMubGVuZ3RoID4gMCk7XG5cbiAgLy8gUHJpbWEgdHV0dGUgbGUgdGltZWxpbmUgKHVuYSBwZXIgc2xpZGUpLCBjb24gaWwgbGF5b3V0IGFuY29yYSBwdWxpdG9cbiAgaWYgKG5hdGl2ZSkge1xuICAgIGZvciAoY29uc3QgdGFyZ2V0IG9mIHRhcmdldHMpIHRhcmdldC50aW1lbGluZSA9IG5ldyB3aW5kb3cuVmlld1RpbWVsaW5lKHsgc3ViamVjdDogdGFyZ2V0LnNsaWRlLCBheGlzOiAneCcgfSk7XG4gIH1cblxuICAvLyBQb2kgbGUgYW5pbWF6aW9uaTogbmVzc3VuIGNvc3RydXR0b3JlIGRvcG8gZGkgbG9yb1xuICBjb25zdCBzdG9wcyA9IHRhcmdldHMuZmxhdE1hcCgoeyBzbGlkZSwgcGFydHMsIHRpbWVsaW5lIH0pID0+XG4gICAgcGFydHMubWFwKCh7IGVsZW1lbnQsIGtleWZyYW1lcyB9KSA9PlxuICAgICAgbmF0aXZlXG4gICAgICAgID8gbGlua05hdGl2ZShlbGVtZW50LCBrZXlmcmFtZXMsIHsgdGltZWxpbmUsIC4uLkNST1NTSU5HX1JBTkdFIH0pXG4gICAgICAgIDogbGlua1dpdGhNb3Rpb24oZWxlbWVudCwga2V5ZnJhbWVzLCB7IGNvbnRhaW5lcjogdHJhY2ssIHRhcmdldDogc2xpZGUsIGF4aXM6ICd4Jywgb2Zmc2V0OiBDUk9TU0lORyB9KSxcbiAgICApLFxuICApO1xuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZm9yIChjb25zdCBzdG9wIG9mIHN0b3BzKSBzdG9wKCk7XG4gIH07XG59XG5cbi8qKiBgc3RhcnRgIMOoIGxhIHF1b3RhIGdpw6AgdmlzaWJpbGU6IGxhIGJhcnJhIG5vbiBwYXJ0ZSBtYWkgdnVvdGEuICovXG5leHBvcnQgZnVuY3Rpb24gbGlua1Byb2dyZXNzKGJhciwgdHJhY2ssIHN0YXJ0KSB7XG4gIGNvbnN0IGtleWZyYW1lcyA9IHsgc2NhbGU6IFtgJHtzdGFydH0gMWAsICcxIDEnXSB9O1xuICBpZiAoc3VwcG9ydHNTY3JvbGxUaW1lbGluZSgpKSB7XG4gICAgcmV0dXJuIGxpbmtOYXRpdmUoYmFyLCBrZXlmcmFtZXMsIHsgdGltZWxpbmU6IG5ldyB3aW5kb3cuU2Nyb2xsVGltZWxpbmUoeyBzb3VyY2U6IHRyYWNrLCBheGlzOiAneCcgfSkgfSk7XG4gIH1cbiAgcmV0dXJuIGxpbmtXaXRoTW90aW9uKGJhciwga2V5ZnJhbWVzLCB7IGNvbnRhaW5lcjogdHJhY2ssIGF4aXM6ICd4JyB9KTtcbn1cbiJdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7O0FBV0EsSUFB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