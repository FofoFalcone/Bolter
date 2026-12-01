/** Disposizione "Spirale" di gallery.js: elica che avanza di un passo a ogni giro. */

import { DEG, TAU, X_AXIS, autoOr, clamp, track } from '@/scripts/gallery-arrangements.js';

export default track({
  loops: () => false,
  direction: () => X_AXIS,
  prepare(ctx) {
    const o = ctx.options;
    const vertical = o.axis !== 'x';
    const around = (vertical ? ctx.width : ctx.height) + ctx.gap;
    const along = (vertical ? ctx.height : ctx.width) + ctx.gap;
    return {
      step: TAU / o.perTurn,
      radius: autoOr(o.radius, (o.perTurn * around) / TAU),
      // Automatico: un elemento per giro, così i giri non si sovrappongono
      pitch: autoOr(o.pitch, along / o.perTurn),
    };
  },
  spacing: (ctx) => ctx.layout.radius * ctx.layout.step,
  place(d, ctx) {
    const { radius, step, pitch } = ctx.layout;
    const angle = d * step;
    const around = radius * Math.sin(angle);
    const z = radius * Math.cos(angle) - radius;
    const opacity = clamp(1.5 - Math.abs(d) / ctx.options.perTurn, 0, 1);
    return ctx.options.axis === 'x'
      ? { x: d * pitch, y: around, z, rx: -angle * DEG, opacity }
      : { x: around, y: d * pitch, z, ry: angle * DEG, opacity };
  },
});
