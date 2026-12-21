import { Card } from '../card.mjs';
import { compact, tw } from '../util.mjs';

/** Stats, half width: commits, PRs, issues, stars and repos as towers of blocks that drop into place. */
export function stats({ theme, data }) {
  const W = 630;
  const H = 380;
  const s = data.stats;
  const items = [
    ['commits', s.commits],
    ['PRs', s.prs],
    ['issues', s.issues],
    ['stars', s.stars],
    ['repos', s.repos],
  ];
  const maxV = Math.max(1, ...items.map((i) => i[1]));
  const MAXB = 12; // tallest tower, in blocks
  const c = new Card({
    id: 'stats',
    w: W,
    h: H,
    theme,
    T: 12,
    sample: data.isSample,
    alt: `GitHub stats: ${items.map(([l, v]) => `${v} ${l}`).join(', ')}.${data.isSample ? ' Sample data.' : ''}`,
  });

  c.add(
    c.text(34, 52, '$', { size: 22, base: 'ac', weight: 700 }),
    c.text(34 + tw('$ ', 22), 52, 'git stats', { size: 22, base: 'tx', weight: 700 })
  );

  const colW = (W - 60) / 5;
  const base = 304;
  const pitch = 15;
  const bw = 50;
  const bh = 12;
  items.forEach(([label, v], i) => {
    const cx = 30 + colW * (i + 0.5);
    // log scale, so a small number still gets a visible tower
    const n = v <= 0 ? 0 : Math.max(1, Math.round((Math.log10(v + 1) / Math.log10(maxV + 1)) * MAXB));
    const d0 = 0.2 + i * 0.22;
    for (let j = 0; j < n; j++) {
      const lvl = 1 + Math.floor((j / MAXB) * 4);
      c.add(c.rect(cx - bw / 2, base - (j + 1) * pitch + 3, bw, bh, `r${lvl}`, { rx: 2, anim: ['drop', d0 + j * 0.06] }));
    }
    c.add(c.text(cx, base - n * pitch - 8, compact(v), { size: 22, weight: 700, anchor: 'middle', anim: ['fade', d0 + n * 0.06 + 0.1] }));
    c.add(c.text(cx, base + 28, label, { size: 15, base: 't2', anchor: 'middle' }));
  });
  c.sampleBadge();
  return c;
}
