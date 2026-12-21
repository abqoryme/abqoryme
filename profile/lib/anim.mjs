/**
 * CSS keyframe animations for one SVG card.
 *
 * Every card loops: build -> hold -> clear -> build again, in T seconds.
 * The delay of each element is baked into its own keyframes (not animation-delay),
 * so all elements share one clock and the card clears and restarts together.
 * Delays are rounded to `quant` seconds so elements share keyframes.
 *
 * The element's own style is always the FINISHED look; animation only runs on top of it,
 * so with prefers-reduced-motion (animation: none) the finished card is shown.
 */

const HOLD_END = 88; // % of the loop where the clear begins
const CLEAR_END = 94; // % of the loop where everything is gone

const KINDS = {
  pop: {
    from: 'opacity:0;transform:scale(0)',
    over: 'opacity:1;transform:scale(1.18)',
    to: 'opacity:1;transform:scale(1)',
    out: 'opacity:0;transform:scale(.5)',
    dur: 0.38,
  },
  fade: { from: 'opacity:0', to: 'opacity:1', out: 'opacity:0', dur: 0.5 },
  drop: {
    from: 'opacity:0;transform:translateY(-26px)',
    to: 'opacity:1;transform:translateY(0)',
    out: 'opacity:0;transform:translateY(8px)',
    dur: 0.42,
  },
  flip: {
    from: 'opacity:0;transform:scaleX(0)',
    to: 'opacity:1;transform:scaleX(1)',
    out: 'opacity:0;transform:scaleX(0)',
    dur: 0.5,
  },
  slide: {
    from: 'opacity:0;transform:translateX(-16px)',
    to: 'opacity:1;transform:translateX(0)',
    out: 'opacity:0;transform:translateX(8px)',
    dur: 0.5,
  },
  grow: {
    from: 'opacity:1;transform:scaleY(0)',
    to: 'opacity:1;transform:scaleY(1)',
    out: 'opacity:0;transform:scaleY(1)',
    dur: 1,
    origin: '50% 0',
  },
};

export function makeAnim(T, { quant = 0.08 } = {}) {
  const rules = new Map();
  const pct = (s) => +((s / T) * 100).toFixed(2);
  const q = (d) => Math.round(d / quant) * quant;
  const id = (d) => Math.round(d * 1000);

  function register(name, frames, origin = '50% 50%') {
    if (rules.has(name)) return name;
    rules.set(
      name,
      `@keyframes ${name}{${frames}}.${name}{animation:${name} ${T}s linear infinite;transform-box:fill-box;transform-origin:${origin}}`
    );
    return name;
  }

  return {
    T,
    /** Build in at `delay` seconds, hold, clear with the rest of the card. */
    cls(kind, delay = 0, opt = {}) {
      const k = KINDS[kind];
      if (!k) throw new Error(`unknown animation kind: ${kind}`);
      const d = q(delay);
      const dur = opt.dur ?? k.dur;
      const s = pct(d);
      const e = pct(d + dur);
      if (e >= HOLD_END - 2) throw new Error(`animation too late for a ${T}s loop (delay ${delay}s)`);
      const name = `${kind[0]}${kind[1]}${id(d)}${opt.dur ? 'd' + id(opt.dur) : ''}`;
      let f = `0%${s > 0 ? ',' + s + '%' : ''}{${k.from}}`;
      if (k.over) f += `${pct(d + dur * 0.62)}%{${k.over}}`;
      f += `${e}%{${k.to}}${HOLD_END}%{${k.to}}${CLEAR_END}%,100%{${k.out}}`;
      return register(name, f, k.origin);
    },
    /** Visible only between `start` and `end` seconds (end omitted: until the card clears). */
    win(start, end) {
      const s = pct(start);
      const name = `w${id(start)}${end == null ? 'x' : id(end)}`;
      let f = `0%,${s}%{opacity:0}${(s + 0.01).toFixed(2)}%{opacity:1}`;
      if (end == null) f += `${HOLD_END}%{opacity:1}${CLEAR_END}%,100%{opacity:0}`;
      else f += `${pct(end)}%{opacity:1}${(pct(end) + 0.01).toFixed(2)}%,100%{opacity:0}`;
      return register(name, f);
    },
    /** One short flash of an overlay (opacity 0 -> .9 -> 0) at `delay` seconds. */
    flash(delay, dur = 0.7) {
      const d = q(delay);
      const name = `h${id(d)}`;
      const s = pct(d);
      return register(
        name,
        `0%,${s}%{opacity:0}${pct(d + dur / 2)}%{opacity:.9}${pct(d + dur)}%,100%{opacity:0}`
      );
    },
    css() {
      return [...rules.values()].join('');
    },
  };
}
