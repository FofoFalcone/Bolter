import { a as X_AXIS, c as clamp, d as track } from "./gallery-arrangements.BF2y8_L8.js";
// frontend/entrypoints/gallery-stack.js
/** Disposizione "Pila" di gallery.js: la carta passata esce verso sinistra ruotando. */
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1zdGFjay44UUxGQkxMMy5qcyIsIm5hbWVzIjpbXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LXN0YWNrLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKiBEaXNwb3NpemlvbmUgXCJQaWxhXCIgZGkgZ2FsbGVyeS5qczogbGEgY2FydGEgcGFzc2F0YSBlc2NlIHZlcnNvIHNpbmlzdHJhIHJ1b3RhbmRvLiAqL1xuXG5pbXBvcnQgeyBYX0FYSVMsIGNsYW1wLCB0cmFjayB9IGZyb20gJ0Avc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcyc7XG5cbmV4cG9ydCBkZWZhdWx0IHRyYWNrKHtcbiAgZGlyZWN0aW9uOiAoKSA9PiBYX0FYSVMsXG4gIHNwYWNpbmc6IChjdHgpID0+IGN0eC53aWR0aCxcbiAgLy8gU29sbyBsYSBjYXJ0YSBhcHBlbmEgcGFzc2F0YSByZXN0YSBkYXZhbnRpOyBjb24gdW5hIHNvbGEgY2FydGEgWy0xLCAwKSBsYSBuYXNjb25kZXJlYmJlIHNlbXByZVxuICB3cmFwU3RhcnQ6IChjdHgpID0+IChjdHguY291bnQgPiAxID8gLTEgOiAtMC41KSxcbiAgcGxhY2UoZCwgY3R4KSB7XG4gICAgY29uc3QgbyA9IGN0eC5vcHRpb25zO1xuICAgIGlmIChkIDwgMCkge1xuICAgICAgcmV0dXJuIHsgeDogZCAqIGN0eC53aWR0aCAqIDEuMSwgejogMSwgcno6IGQgKiAxMCwgb3BhY2l0eTogY2xhbXAoMSArIGQsIDAsIDEpIH07XG4gICAgfVxuICAgIC8vIC1kIHB4OiBjb24gcHJvZm9uZGl0w6AgMCBsYSBjYXJ0YSBpbiBjaW1hIHJlc3RhIGNvbXVucXVlIGRhdmFudGkgYWxsZSBhbHRyZVxuICAgIHJldHVybiB7IHk6IC1vLnBlZWsgKiBkLCB6OiAtby5kZXB0aCAqIGQgLSBkLCBvcGFjaXR5OiBjbGFtcChvLnZpc2libGUgKyAxIC0gZCwgMCwgMSkgfTtcbiAgfSxcbn0pO1xuIl0sIm1hcHBpbmdzIjoiOzs7QUFJQSxJQUFBLHdCQUFlLE1BQU07Q0FDbkIsaUJBQWlCO0NBQ2pCLFVBQVUsUUFBUSxJQUFJO0NBRXRCLFlBQVksUUFBUyxJQUFJLFFBQVEsSUFBSSxLQUFLO0NBQzFDLE1BQU0sR0FBRyxLQUFLO0VBQ1osTUFBTSxJQUFJLElBQUk7RUFDZCxJQUFJLElBQUksR0FDTixPQUFPO0dBQUUsR0FBRyxJQUFJLElBQUksUUFBUTtHQUFLLEdBQUc7R0FBRyxJQUFJLElBQUk7R0FBSSxTQUFTLE1BQU0sSUFBSSxHQUFHLEdBQUcsQ0FBQztFQUFFO0VBR2pGLE9BQU87R0FBRSxHQUFHLENBQUMsRUFBRSxPQUFPO0dBQUcsR0FBRyxDQUFDLEVBQUUsUUFBUSxJQUFJO0dBQUcsU0FBUyxNQUFNLEVBQUUsVUFBVSxJQUFJLEdBQUcsR0FBRyxDQUFDO0VBQUU7Q0FDeEY7QUFDRixDQUFDIn0=