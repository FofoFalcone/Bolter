import { a as X_AXIS, c as clamp, d as track, i as TAU, s as autoOr, t as DEG } from "./gallery-arrangements.BF2y8_L8.js";
// frontend/entrypoints/gallery-helix.js
/** Disposizione "Spirale" di gallery.js: elica che avanza di un passo a ogni giro. */
var gallery_helix_default = track({
	loops: () => false,
	direction: () => X_AXIS,
	prepare(ctx) {
		const o = ctx.options;
		const vertical = o.axis !== "x";
		const around = (vertical ? ctx.width : ctx.height) + ctx.gap;
		const along = (vertical ? ctx.height : ctx.width) + ctx.gap;
		return {
			step: TAU / o.perTurn,
			radius: autoOr(o.radius, o.perTurn * around / TAU),
			pitch: autoOr(o.pitch, along / o.perTurn)
		};
	},
	spacing: (ctx) => ctx.layout.radius * ctx.layout.step,
	place(d, ctx) {
		const { radius, step, pitch } = ctx.layout;
		const angle = d * step;
		const around = radius * Math.sin(angle);
		const z = radius * Math.cos(angle) - radius;
		const opacity = clamp(1.5 - Math.abs(d) / ctx.options.perTurn, 0, 1);
		return ctx.options.axis === "x" ? {
			x: d * pitch,
			y: around,
			z,
			rx: -angle * DEG,
			opacity
		} : {
			x: around,
			y: d * pitch,
			z,
			ry: angle * DEG,
			opacity
		};
	}
});
export { gallery_helix_default as default };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1oZWxpeC5DZnJsZTNCZi5qcyIsIm5hbWVzIjpbXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LWhlbGl4LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKiBEaXNwb3NpemlvbmUgXCJTcGlyYWxlXCIgZGkgZ2FsbGVyeS5qczogZWxpY2EgY2hlIGF2YW56YSBkaSB1biBwYXNzbyBhIG9nbmkgZ2lyby4gKi9cblxuaW1wb3J0IHsgREVHLCBUQVUsIFhfQVhJUywgYXV0b09yLCBjbGFtcCwgdHJhY2sgfSBmcm9tICdAL3NjcmlwdHMvZ2FsbGVyeS1hcnJhbmdlbWVudHMuanMnO1xuXG5leHBvcnQgZGVmYXVsdCB0cmFjayh7XG4gIGxvb3BzOiAoKSA9PiBmYWxzZSxcbiAgZGlyZWN0aW9uOiAoKSA9PiBYX0FYSVMsXG4gIHByZXBhcmUoY3R4KSB7XG4gICAgY29uc3QgbyA9IGN0eC5vcHRpb25zO1xuICAgIGNvbnN0IHZlcnRpY2FsID0gby5heGlzICE9PSAneCc7XG4gICAgY29uc3QgYXJvdW5kID0gKHZlcnRpY2FsID8gY3R4LndpZHRoIDogY3R4LmhlaWdodCkgKyBjdHguZ2FwO1xuICAgIGNvbnN0IGFsb25nID0gKHZlcnRpY2FsID8gY3R4LmhlaWdodCA6IGN0eC53aWR0aCkgKyBjdHguZ2FwO1xuICAgIHJldHVybiB7XG4gICAgICBzdGVwOiBUQVUgLyBvLnBlclR1cm4sXG4gICAgICByYWRpdXM6IGF1dG9PcihvLnJhZGl1cywgKG8ucGVyVHVybiAqIGFyb3VuZCkgLyBUQVUpLFxuICAgICAgLy8gQXV0b21hdGljbzogdW4gZWxlbWVudG8gcGVyIGdpcm8sIGNvc8OsIGkgZ2lyaSBub24gc2kgc292cmFwcG9uZ29ub1xuICAgICAgcGl0Y2g6IGF1dG9PcihvLnBpdGNoLCBhbG9uZyAvIG8ucGVyVHVybiksXG4gICAgfTtcbiAgfSxcbiAgc3BhY2luZzogKGN0eCkgPT4gY3R4LmxheW91dC5yYWRpdXMgKiBjdHgubGF5b3V0LnN0ZXAsXG4gIHBsYWNlKGQsIGN0eCkge1xuICAgIGNvbnN0IHsgcmFkaXVzLCBzdGVwLCBwaXRjaCB9ID0gY3R4LmxheW91dDtcbiAgICBjb25zdCBhbmdsZSA9IGQgKiBzdGVwO1xuICAgIGNvbnN0IGFyb3VuZCA9IHJhZGl1cyAqIE1hdGguc2luKGFuZ2xlKTtcbiAgICBjb25zdCB6ID0gcmFkaXVzICogTWF0aC5jb3MoYW5nbGUpIC0gcmFkaXVzO1xuICAgIGNvbnN0IG9wYWNpdHkgPSBjbGFtcCgxLjUgLSBNYXRoLmFicyhkKSAvIGN0eC5vcHRpb25zLnBlclR1cm4sIDAsIDEpO1xuICAgIHJldHVybiBjdHgub3B0aW9ucy5heGlzID09PSAneCdcbiAgICAgID8geyB4OiBkICogcGl0Y2gsIHk6IGFyb3VuZCwgeiwgcng6IC1hbmdsZSAqIERFRywgb3BhY2l0eSB9XG4gICAgICA6IHsgeDogYXJvdW5kLCB5OiBkICogcGl0Y2gsIHosIHJ5OiBhbmdsZSAqIERFRywgb3BhY2l0eSB9O1xuICB9LFxufSk7XG4iXSwibWFwcGluZ3MiOiI7OztBQUlBLElBQUEsd0JBQWUsTUFBTTtDQUNuQixhQUFhO0NBQ2IsaUJBQWlCO0NBQ2pCLFFBQVEsS0FBSztFQUNYLE1BQU0sSUFBSSxJQUFJO0VBQ2QsTUFBTSxXQUFXLEVBQUUsU0FBUztFQUM1QixNQUFNLFVBQVUsV0FBVyxJQUFJLFFBQVEsSUFBSSxVQUFVLElBQUk7RUFDekQsTUFBTSxTQUFTLFdBQVcsSUFBSSxTQUFTLElBQUksU0FBUyxJQUFJO0VBQ3hELE9BQU87R0FDTCxNQUFNLE1BQU0sRUFBRTtHQUNkLFFBQVEsT0FBTyxFQUFFLFFBQVMsRUFBRSxVQUFVLFNBQVUsR0FBRztHQUVuRCxPQUFPLE9BQU8sRUFBRSxPQUFPLFFBQVEsRUFBRSxPQUFPO0VBQzFDO0NBQ0Y7Q0FDQSxVQUFVLFFBQVEsSUFBSSxPQUFPLFNBQVMsSUFBSSxPQUFPO0NBQ2pELE1BQU0sR0FBRyxLQUFLO0VBQ1osTUFBTSxFQUFFLFFBQVEsTUFBTSxVQUFVLElBQUk7RUFDcEMsTUFBTSxRQUFRLElBQUk7RUFDbEIsTUFBTSxTQUFTLFNBQVMsS0FBSyxJQUFJLEtBQUs7RUFDdEMsTUFBTSxJQUFJLFNBQVMsS0FBSyxJQUFJLEtBQUssSUFBSTtFQUNyQyxNQUFNLFVBQVUsTUFBTSxNQUFNLEtBQUssSUFBSSxDQUFDLElBQUksSUFBSSxRQUFRLFNBQVMsR0FBRyxDQUFDO0VBQ25FLE9BQU8sSUFBSSxRQUFRLFNBQVMsTUFDeEI7R0FBRSxHQUFHLElBQUk7R0FBTyxHQUFHO0dBQVE7R0FBRyxJQUFJLENBQUMsUUFBUTtHQUFLO0VBQVEsSUFDeEQ7R0FBRSxHQUFHO0dBQVEsR0FBRyxJQUFJO0dBQU87R0FBRyxJQUFJLFFBQVE7R0FBSztFQUFRO0NBQzdEO0FBQ0YsQ0FBQyJ9