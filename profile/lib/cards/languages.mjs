import { Card } from '../card.mjs';
import { tw, truncate } from '../util.mjs';

/** Languages, half width: 100 squares that fill in, each one is 1% of your code. */
export function languages({ theme, data }) {
  const W = 630;
  const H = 380;
  const langs = [...(data.languages || [])].filter((l) => l.size > 0).sort((a, b) => b.size - a.size);
  const total = langs.reduce((a, l) => a + l.size, 0);

  // top 5 languages, everything else grouped as "Other"
  const top = langs.slice(0, 5).map((l) => ({ name: l.name, size: l.size }));
  const rest = langs.slice(5).reduce((a, l) => a + l.size, 0);
  if (rest > 0) top.push({ name: 'Other', size: rest });
  const levels = [6, 5, 4, 3, 2, 1]; // shade (f6 .. f1) for each group

  // share of 100 squares per group (largest remainder, so it always adds up to 100)
  const exact = top.map((g) => (total ? (g.size / total) * 100 : 0));
  const sq = exact.map((v) => Math.floor(v));
  let left = (total ? 100 : 0) - sq.reduce((a, b) => a + b, 0);
  exact
    .map((v, i) => [v - Math.floor(v), i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (left > 0) {
        sq[i]++;
        left--;
      }
    });

  const c = new Card({
    id: 'languages',
    w: W,
    h: H,
    theme,
    T: 12,
    sample: data.isSample,
    alt: `Most used languages: ${top.map((g, i) => `${g.name} ${exact[i].toFixed(1)}%`).join(', ')}.${data.isSample ? ' Sample data.' : ''}`,
  });
  c.add(
    c.text(34, 52, '$', { size: 22, base: 'ac', weight: 700 }),
    c.text(34 + tw('$ ', 22), 52, 'git lang', { size: 22, base: 'tx', weight: 700 })
  );

  // the grid: left to right, top to bottom, one group after another
  const gx = 34;
  const gy = 76;
  const gp = 26;
  const owner = [];
  sq.forEach((n, gi) => {
    for (let k = 0; k < n; k++) owner.push(gi);
  });
  for (let i = 0; i < 100; i++) {
    const x = gx + (i % 10) * gp;
    const y = gy + Math.floor(i / 10) * gp;
    if (i < owner.length) c.add(c.sq(x, y, 22, `f${levels[owner[i]]}`, { rx: 3, anim: ['pop', 0.2 + i * 0.035] }));
    else c.add(c.sq(x, y, 22, 'f0', { rx: 3 }));
  }

  // legend
  const lx = 336;
  top.forEach((g, i) => {
    const y = 104 + i * 38;
    const d = 0.6 + i * 0.3;
    c.add(
      c.g(
        [
          c.sq(lx, y - 13, 16, `f${levels[i]}`, { rx: 3 }),
          c.text(lx + 28, y, truncate(g.name, 14), { size: 18, base: 'tx' }),
          c.text(W - 34, y, `${exact[i].toFixed(1)}%`, { size: 18, base: 't2', anchor: 'end' }),
        ],
        ['slide', d]
      )
    );
  });
  if (!top.length) c.add(c.text(lx, 110, 'No language data yet', { size: 16, base: 't2' }));
  c.sampleBadge();
  return c;
}
