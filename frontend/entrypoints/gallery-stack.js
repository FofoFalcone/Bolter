/** Disposizione "Pila" di gallery.js: la carta passata esce verso sinistra ruotando. */

import { X_AXIS, clamp, track } from '@/scripts/gallery-arrangements.js';

export default track({
  direction: () => X_AXIS,
  spacing: (ctx) => ctx.width,
  // Solo la carta appena passata resta davanti; con una sola carta [-1, 0) la nasconderebbe sempre
  wrapStart: (ctx) => (ctx.count > 1 ? -1 : -0.5),
  place(d, ctx) {
    const o = ctx.options;
    if (d < 0) {
      return { x: d * ctx.width * 1.1, z: 1, rz: d * 10, opacity: clamp(1 + d, 0, 1) };
    }
    // -d px: con profondità 0 la carta in cima resta comunque davanti alle altre
    return { y: -o.peek * d, z: -o.depth * d - d, opacity: clamp(o.visible + 1 - d, 0, 1) };
  },
});
