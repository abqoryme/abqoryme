import { Card } from '../card.mjs';
import { hash7, truncate, tw } from '../util.mjs';

/** About, full width: a `git log --graph` where every line about you is a commit. */
export function about({ cfg, theme }) {
  const items = cfg.about || [];
  const n = items.length;
  const W = 1280;
  const top = 108;
  const rowH = 60;
  const H = top + Math.max(0, n - 1) * rowH + 64;
  const c = new Card({
    id: 'about',
    w: W,
    h: H,
    theme,
    T: 12,
    alt: `About ${cfg.name}, as a git log, newest first: ${items.map((i) => `${i.message} (${i.date})`).join('; ')}.`,
  });

  // title bar
  c.add(c.sq(36, 28, 12, 'r3'), c.sq(56, 28, 12, 'r2'), c.sq(76, 28, 12, 'r1'));
  c.add(
    c.text(112, 39, '~/profile', { size: 16, base: 'ac', weight: 700 }),
    c.text(112 + tw('~/profile ', 16), 39, '$ git log --graph --oneline', { size: 16, base: 't2' })
  );
  c.add(c.rect(36, 58, W - 72, 2, 'bd'));

  const gx = 64; // x of the branch line
  const step = 0.8; // seconds between commits
  const t0 = 0.3;
  if (n > 1) {
    // the branch line draws down as the commits appear
    c.add(c.rect(gx - 1.5, top, 3, (n - 1) * rowH, 'r2', { anim: ['grow', t0, { dur: (n - 1) * step }] }));
  }
  items.forEach((it, i) => {
    const y = top + i * rowH;
    const d = t0 + i * step;
    c.add(c.sq(gx - 7, y - 7, 14, i === 0 ? 'r4' : 'r3', { rx: 3, anim: ['pop', d] }));

    const hash = hash7(`${it.message}|${it.date}|${i}`);
    const row = [];
    let x = 104;
    row.push(c.text(x, y + 7, hash, { size: 20, base: 'ac' }));
    x += tw(hash, 20) + 16;
    if (i === 0) {
      const badge = '(HEAD -> main)';
      row.push(c.text(x, y + 7, badge, { size: 20, base: 'ac', weight: 700 }));
      x += tw(badge, 20) + 16;
    }
    const room = Math.floor((W - 40 - tw(it.date, 16) - 28 - x) / 12);
    row.push(c.text(x, y + 7, truncate(it.message, room), { size: 20, base: 'tx' }));
    row.push(c.text(W - 40, y + 6, it.date, { size: 16, base: 't2', anchor: 'end' }));
    c.add(c.g(row, ['slide', d]));
  });
  return c;
}
