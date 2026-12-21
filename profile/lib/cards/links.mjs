import { Card } from '../card.mjs';
import { brandIcon, drawIcon } from '../icons.mjs';
import { truncate } from '../util.mjs';

/** One link button, 300x100. In the README it is wrapped in a link, because an SVG cannot have clickable parts. */
export function linkCard({ link, index, theme }) {
  const W = 300;
  const H = 100;
  const type = ['instagram', 'github', 'linkedin', 'email'].includes(link.type) ? link.type : 'link';
  const c = new Card({
    id: `link-${index + 1}`,
    w: W,
    h: H,
    theme,
    T: 12,
    alt: `${link.label}: ${link.handle}`,
  });

  const brand = type === 'email' || type === 'link' ? null : brandIcon(type);
  c.add(
    c.g([c.rect(22, 22, 56, 56, 'tile', { rx: 10 }), drawIcon({ brand, line: type }, 36, 36, 28)], ['pop', 0.2])
  );
  c.add(
    c.g(
      [
        c.text(96, 46, truncate(link.label, 14), { size: 22, base: 'tx', weight: 700 }),
        c.text(96, 68, truncate(link.handle, Math.floor((W - 96 - 20) / 8.4)), { size: 14, base: 't2' }),
      ],
      ['slide', 0.5]
    )
  );
  // three small squares in the corner, popping in one after another
  [1, 2, 3].forEach((lv, i) => c.add(c.sq(W - 20 - (3 - i) * 13, 20, 9, `r${lv}`, { rx: 2, anim: ['pop', 0.8 + i * 0.15] })));
  return c;
}
