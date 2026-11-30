import { a as X_AXIS, c as clamp, d as track } from "./gallery-arrangements.BKY-yqzq.js";
// frontend/entrypoints/gallery-stack.js
/**
* Galleria animata, disposizione "Pila": carte impilate, quella passata esce verso sinistra ruotando.
* Importata da frontend/entrypoints/gallery.js; base comune in frontend/scripts/gallery-arrangements.js.
*/
var gallery_stack_default = track({
	direction: () => X_AXIS,
	spacing: (ctx) => ctx.width,
	wrapStart: (ctx) => ctx.count > 1 ? -1 : -.5,
	place(d, ctx) {
		const o = ctx.options;
		if (d < 0) return {
			x: d * ctx.width * 1.1,
			z: 1,
			rz: d * 10,
			opacity: clamp(1 + d, 0, 1)
		};
		return {
			y: -o.peek * d,
			z: -o.depth * d - d,
			opacity: clamp(o.visible + 1 - d, 0, 1)
		};
	}
});
export { gallery_stack_default as default };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1zdGFjay5CaTJkOTFZTC5qcyIsIm5hbWVzIjpbXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LXN0YWNrLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxyXG4gKiBHYWxsZXJpYSBhbmltYXRhLCBkaXNwb3NpemlvbmUgXCJQaWxhXCI6IGNhcnRlIGltcGlsYXRlLCBxdWVsbGEgcGFzc2F0YSBlc2NlIHZlcnNvIHNpbmlzdHJhIHJ1b3RhbmRvLlxyXG4gKiBJbXBvcnRhdGEgZGEgZnJvbnRlbmQvZW50cnlwb2ludHMvZ2FsbGVyeS5qczsgYmFzZSBjb211bmUgaW4gZnJvbnRlbmQvc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcy5cclxuICovXHJcblxyXG5pbXBvcnQgeyBYX0FYSVMsIGNsYW1wLCB0cmFjayB9IGZyb20gJ0Avc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcyc7XHJcblxyXG5leHBvcnQgZGVmYXVsdCB0cmFjayh7XHJcbiAgZGlyZWN0aW9uOiAoKSA9PiBYX0FYSVMsXHJcbiAgc3BhY2luZzogKGN0eCkgPT4gY3R4LndpZHRoLFxyXG4gIC8vIENvbiBpbCBjaWNsbywgc29sbyBsYSBjYXJ0YSBhcHBlbmEgcGFzc2F0YSByZXN0YSBcImRhdmFudGlcIjogbGUgYWx0cmUgdG9ybmFubyBpbiBmb25kbyBhbGxhIHBpbGFcclxuICAvLyAoY29uIHVuYSBzb2xhIGNhcnRhIGwnaW50ZXJ2YWxsbyBbLTEsIDApIGxhIG5hc2NvbmRlcmViYmUgc2VtcHJlKVxyXG4gIHdyYXBTdGFydDogKGN0eCkgPT4gKGN0eC5jb3VudCA+IDEgPyAtMSA6IC0wLjUpLFxyXG4gIHBsYWNlKGQsIGN0eCkge1xyXG4gICAgY29uc3QgbyA9IGN0eC5vcHRpb25zO1xyXG4gICAgaWYgKGQgPCAwKSB7XHJcbiAgICAgIC8vIENhcnRhIGdpw6AgcGFzc2F0YTogZXNjZSB2ZXJzbyBzaW5pc3RyYSBydW90YW5kb1xyXG4gICAgICByZXR1cm4geyB4OiBkICogY3R4LndpZHRoICogMS4xLCB6OiAxLCByejogZCAqIDEwLCBvcGFjaXR5OiBjbGFtcCgxICsgZCwgMCwgMSkgfTtcclxuICAgIH1cclxuICAgIC8vIC1kIHB4OiBjb24gcHJvZm9uZGl0w6AgMCBsYSBjYXJ0YSBpbiBjaW1hIHJlc3RhIGNvbXVucXVlIGRhdmFudGkgYWxsZSBhbHRyZVxyXG4gICAgcmV0dXJuIHsgeTogLW8ucGVlayAqIGQsIHo6IC1vLmRlcHRoICogZCAtIGQsIG9wYWNpdHk6IGNsYW1wKG8udmlzaWJsZSArIDEgLSBkLCAwLCAxKSB9O1xyXG4gIH0sXHJcbn0pO1xyXG4iXSwibWFwcGluZ3MiOiI7Ozs7OztBQU9BLElBQUEsd0JBQWUsTUFBTTtDQUNuQixpQkFBaUI7Q0FDakIsVUFBVSxRQUFRLElBQUk7Q0FHdEIsWUFBWSxRQUFTLElBQUksUUFBUSxJQUFJLEtBQUs7Q0FDMUMsTUFBTSxHQUFHLEtBQUs7RUFDWixNQUFNLElBQUksSUFBSTtFQUNkLElBQUksSUFBSSxHQUVOLE9BQU87R0FBRSxHQUFHLElBQUksSUFBSSxRQUFRO0dBQUssR0FBRztHQUFHLElBQUksSUFBSTtHQUFJLFNBQVMsTUFBTSxJQUFJLEdBQUcsR0FBRyxDQUFDO0VBQUU7RUFHakYsT0FBTztHQUFFLEdBQUcsQ0FBQyxFQUFFLE9BQU87R0FBRyxHQUFHLENBQUMsRUFBRSxRQUFRLElBQUk7R0FBRyxTQUFTLE1BQU0sRUFBRSxVQUFVLElBQUksR0FBRyxHQUFHLENBQUM7RUFBRTtDQUN4RjtBQUNGLENBQUMifQ==