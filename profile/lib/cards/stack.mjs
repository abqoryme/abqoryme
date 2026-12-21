import { Card } from '../card.mjs';
import { brandIcon, drawIcon } from '../icons.mjs';
import { tw, truncate } from '../util.mjs';

function initials(name) {
  const caps = name.replace(/[^A-Za-z0-9]/g, '').match(/[A-Z0-9]/g) || [];
  if (caps.length >= 2) return caps[0] + caps[1];
  const s = name.replace(/[^A-Za-z0-9]/g, '');
  return (s.charAt(0).toUpperCase() + s.charAt(1).toLowerCase()) || '?';
}

/** Stack, full width: your tools as tiles (8 per row) that flip in one by one. */
export function stack({ cfg, theme }) {
  const tools = (cfg.stack || []).slice(0, 16);
  const perRow = 8;
  const rows = Math.max(1, Math.ceil(tools.length / perRow));
  const W = 1280;
  const tileW = 136;
  const tileH = 150;
  const gap = 16;
  const x0 = 40;
  const y0 = 88;
  const H = y0 + rows * tileH + (rows - 1) * gap + 40;
  const c = new Card({
    id: 'stack',
    w: W,
    h: H,
    theme,
    T: 12,
    alt: `Tech stack: ${tools.join(', ')}.`,
  });

  c.add(
    c.text(40, 52, '$', { size: 22, base: 'ac', weight: 700 }),
    c.text(40 + tw('$ ', 22), 52, 'ls stack/', { size: 22, base: 'tx', weight: 700 }),
    c.text(W - 40, 52, `${tools.length} tools`, { size: 16, base: 't2', anchor: 'end' })
  );

  tools.forEach((name, i) => {
    const x = x0 + (i % perRow) * (tileW + gap);
    const y = y0 + Math.floor(i / perRow) * (tileH + gap);
    const cx = x + tileW / 2;
    const inner = [c.rect(x, y, tileW, tileH, 'tile', { rx: 12 })];

    const brand = brandIcon(name);
    if (brand) {
      inner.push(drawIcon({ brand }, cx - 28, y + 22, 56));
    } else {
      // no logo available: a simple outlined square with initials
      inner.push(c.rect(cx - 28, y + 22, 56, 56, 'st', { rx: 10 }));
      inner.push(c.text(cx, y + 59, initials(name), { size: 24, base: 'ac', weight: 700, anchor: 'middle' }));
    }
    const size = Math.max(11, Math.min(17, Math.floor(120 / (0.6 * name.length))));
    inner.push(c.text(cx, y + 122, truncate(name, Math.floor((tileW - 16) / (size * 0.6))), { size, base: 'tx', anchor: 'middle' }));
    c.add(c.g(inner, ['flip', 0.2 + i * 0.16]));
  });
  return c;
}
