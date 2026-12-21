import { Card } from '../card.mjs';
import { mulberry32, tw, truncate, wrap } from '../util.mjs';

/** Projects heading, full width and small. */
export function projectsHeading({ cfg, theme }) {
  const W = 1280;
  const H = 100;
  const n = (cfg.projects || []).length;
  const c = new Card({ id: 'projects-heading', w: W, h: H, theme, T: 12, alt: `Projects: ${n} featured repositories.` });
  c.add(
    c.text(40, 60, '$', { size: 28, base: 'ac', weight: 700 }),
    c.text(40 + tw('$ ', 28), 60, 'ls projects/', { size: 28, base: 'tx', weight: 700 }),
    c.text(W - 40, 58, `${n} repos`, { size: 18, base: 't2', anchor: 'end' })
  );
  // a short row of squares, like a tiny contribution graph
  const rng = mulberry32(11);
  for (let i = 0; i < 18; i++) {
    const lv = 1 + Math.floor(rng() * 4);
    c.add(c.sq(W - 200 - 18 * 18 + i * 18, 38, 13, `r${lv}`, { rx: 2.5, anim: ['pop', 0.3 + i * 0.07] }));
  }
  return c;
}

/** One project, half width. In the README it is wrapped in a link to the repo. */
export function projectCard({ project, index, theme }) {
  const W = 630;
  const H = 260;
  const p = project;
  const c = new Card({
    id: `project-${index + 1}`,
    w: W,
    h: H,
    theme,
    T: 12,
    alt: `Project ${p.name}: ${p.description} Language: ${p.language}. Tags: ${(p.tags || []).join(', ')}.`,
  });

  const head = [
    c.sq(34, 34, 14, 'r3', { rx: 3 }),
    c.text(60, 47, truncate(p.name, Math.floor((W - 60 - 70) / 15.6)), { size: 26, base: 'tx', weight: 700 }),
    c.text(W - 34, 47, '->', { size: 24, base: 'ac', weight: 700, anchor: 'end' }),
  ];
  c.add(c.g(head, ['slide', 0.2]));

  const lines = wrap(p.description || '', Math.floor((W - 68) / (0.6 * 17)), 3);
  c.add(c.g(lines.map((l, i) => c.text(34, 96 + i * 26, l, { size: 17, base: 't2' })), ['fade', 0.6]));

  const foot = [
    c.sq(34, 185, 12, 'r3', { rx: 2.5 }),
    c.text(54, 196, p.language || '', { size: 16, base: 'tx' }),
  ];
  let x = 34;
  for (const tag of p.tags || []) {
    const w = tw(tag, 14) + 22;
    if (x + w > W - 34) break;
    foot.push(c.rect(x, 210, w, 28, 'tile', { rx: 6 }));
    foot.push(c.text(x + w / 2, 229, tag, { size: 14, base: 'ac', anchor: 'middle' }));
    x += w + 10;
  }
  c.add(c.g(foot, ['fade', 1.0]));
  return c;
}
