import { Card } from '../card.mjs';
import { tw } from '../util.mjs';

/** Footer, full width: git push origin main, a progress bar of squares, then "Everything up-to-date". */
export function footer({ theme }) {
  const W = 1280;
  const H = 176;
  const c = new Card({
    id: 'footer',
    w: W,
    h: H,
    theme,
    T: 12,
    alt: 'git push origin main. Everything up-to-date.',
  });

  c.add(
    c.g(
      [
        c.text(40, 56, '$', { size: 24, base: 'ac', weight: 700 }),
        c.text(40 + tw('$ ', 24), 56, 'git push origin main', { size: 24, base: 'tx' }),
      ],
      ['fade', 0.1]
    )
  );

  // progress bar: 40 squares fill in one by one
  const SQ = 40;
  const t0 = 1.0;
  const dt = 0.06;
  const bx = 250;
  const by = 88;
  c.add(c.g([c.text(40, 102, 'Writing objects', { size: 18, base: 't2' })], ['fade', 0.8]));
  for (let i = 0; i < SQ; i++) c.add(c.sq(bx + i * 17, by, 13, 'r0', { rx: 2.5 }));
  for (let i = 0; i < SQ; i++) {
    c.add(c.sq(bx + i * 17, by, 13, i === SQ - 1 ? 'r4' : 'r3', { rx: 2.5, anim: ['pop', t0 + i * dt] }));
  }

  // percentage: each value is shown only while the bar is at that point
  const pcts = [0, 20, 40, 60, 80, 100];
  const reach = (p) => t0 + (Math.max(1, Math.round((p / 100) * SQ)) - 1) * dt + 0.1;
  pcts.forEach((p, i) => {
    const start = p === 0 ? 0.05 : reach(p);
    const end = i === pcts.length - 1 ? undefined : reach(pcts[i + 1]);
    c.add(
      c.text(bx + SQ * 17 + 20, 102, `${p}%`, {
        size: 18,
        base: 'ac',
        weight: 700,
        anim: ['win', start, end],
        extra: i === pcts.length - 1 ? '' : 'opacity="0"',
      })
    );
  });

  c.add(
    c.g(
      [c.sq(40, 132, 14, 'r4', { rx: 3 }), c.text(66, 146, 'Everything up-to-date', { size: 22, base: 'ac', weight: 700 })],
      ['slide', 3.7]
    )
  );
  return c;
}
