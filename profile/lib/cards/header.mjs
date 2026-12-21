import { Card } from '../card.mjs';
import { layoutText, MAX_NAME_COLS } from '../pixelfont.mjs';
import { mulberry32, wrap, tw } from '../util.mjs';

/** Header, 1280x420: your photo as a 40x40 grid of squares, and your name spelled by lit squares. */
export function header({ cfg, theme, grid }) {
  const W = 1280;
  const H = 420;
  const dark = theme.name === 'dark';
  const c = new Card({
    id: 'header',
    w: W,
    h: H,
    theme,
    T: 12,
    alt: `${cfg.name}. ${cfg.role}. ${cfg.location}. Profile photo and name drawn with contribution squares.`,
  });
  const rng = mulberry32(7);

  // ---- face: 40x40 squares in 7 shades (f0 = empty background) ----
  const N = grid.N;
  const pitch = 9;
  const cell = 7.6;
  const ax = 64;
  const ay = (H - N * pitch) / 2;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const px = ax + x * pitch;
      const py = ay + y * pitch;
      if (!grid.fg[i]) {
        c.add(c.sq(px, py, cell, 'f0', { rx: 1.8 }));
        continue;
      }
      // flip the shades between modes so the face always reads: bright skin is bright on dark, dark on light
      const v = dark ? grid.lum[i] : 1 - grid.lum[i];
      const level = 1 + Math.round(v * 5);
      const dist = Math.hypot((x - (N - 1) / 2) / (N / 2), (y - (N - 1) / 2) / (N / 2)) / 1.2;
      c.add(c.sq(px, py, cell, `f${level}`, { rx: 1.8, anim: ['pop', dist * 2.0 + rng() * 0.25] }));
    }
  }

  // ---- name: a random contribution graph, then the name lights up ----
  const COLS = 50;
  const ROWS = 9;
  const gp = 15;
  const gs = 12;
  const gx = 480;
  const gy = 108;
  const { cols, cells } = layoutText(cfg.name);
  if (cols > MAX_NAME_COLS) {
    throw new Error(`The header name "${cfg.name}" is too wide (${cols} squares, max ${MAX_NAME_COLS}). Use up to 8 letters, or your initials.`);
  }
  const off = Math.floor((COLS - cols) / 2);

  for (let r = 0; r < ROWS; r++) {
    for (let col = 0; col < COLS; col++) {
      // quiet noise (never the strongest shades), so the name stands out clearly
      const u = rng();
      const k = u < 0.55 ? 'r0' : u < 0.86 ? 'r1' : 'r2';
      c.add(c.sq(gx + col * gp, gy + r * gp, gs, k));
    }
  }
  const lit = [];
  for (const [cc, rr] of cells) {
    const col = cc + off;
    const x = gx + col * gp;
    const y = gy + (rr + 1) * gp;
    lit.push(c.sq(x, y, gs, 'r4', { anim: ['pop', col * 0.05 + rng() * 0.03] }));
  }
  c.add(...lit);
  // a soft light that sweeps across the name once it is lit
  for (const [cc, rr] of cells) {
    const col = cc + off;
    c.add(c.sq(gx + col * gp, gy + (rr + 1) * gp, gs, 'gl', { anim: ['flash', 3.3 + col * 0.055, 0.8], extra: 'opacity="0"' }));
  }

  // ---- text ----
  c.add(
    c.g(
      [
        c.text(gx, 82, '$', { size: 18, base: 'ac', weight: 700 }),
        c.text(gx + tw('$ ', 18), 82, 'whoami', { size: 18, base: 't2' }),
        c.text(W - 40, 82, `github.com/${cfg.username}`, { size: 16, base: 't2', anchor: 'end' }),
      ],
      ['fade', 0.1]
    )
  );
  const roleLines = wrap(cfg.role, Math.floor(750 / 12), 2);
  const textY = gy + ROWS * gp + 52;
  const parts = roleLines.map((l, i) => c.text(gx, textY + i * 28, l, { size: 20, base: 'tx', weight: 700 }));
  const locY = textY + roleLines.length * 28 + 6;
  parts.push(c.text(gx, locY, '// ' + cfg.location, { size: 18, base: 't2' }));
  c.add(c.g(parts, ['slide', 3.0]));

  return c;
}
