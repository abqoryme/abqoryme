import { esc, r1 } from './util.mjs';
import { makeAnim } from './anim.mjs';

/** One SVG card. Builders add shapes with the helpers; svg() puts it all together. */
export class Card {
  constructor({ id, w, h, theme, T = 12, alt, sample = false }) {
    this.id = id;
    this.w = w;
    this.h = h;
    this.t = theme;
    this.T = T;
    this.alt = alt;
    this.sample = sample;
    this.anim = makeAnim(T);
    this.out = [];
    this.reg = new Set(); // characters used in regular text
    this.bold = new Set(); // characters used in bold text
  }

  add(...parts) {
    this.out.push(...parts);
    return this;
  }

  /** Class attribute value from a base class plus an optional animation spec [kind, delay, opts]. */
  cls(base = '', anim = null) {
    let a = '';
    if (anim) {
      const [kind, ...rest] = anim;
      if (kind === 'win') a = this.anim.win(...rest);
      else if (kind === 'flash') a = this.anim.flash(...rest);
      else a = this.anim.cls(kind, ...rest);
    }
    return [base, a].filter(Boolean).join(' ');
  }

  /** A square (rounded). */
  sq(x, y, size, base, { rx = 2, anim = null, extra = '' } = {}) {
    const c = this.cls(base, anim);
    return `<rect x="${r1(x)}" y="${r1(y)}" width="${size}" height="${size}" rx="${rx}"${c ? ` class="${c}"` : ''}${extra ? ' ' + extra : ''}/>`;
  }

  rect(x, y, w, h, base, { rx = 0, anim = null, extra = '' } = {}) {
    const c = this.cls(base, anim);
    return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${rx ? ` rx="${rx}"` : ''}${c ? ` class="${c}"` : ''}${extra ? ' ' + extra : ''}/>`;
  }

  text(x, y, str, { size = 16, base = 'tx', weight = 400, anchor = 'start', anim = null, extra = '' } = {}) {
    str = String(str);
    const set = weight >= 700 ? this.bold : this.reg;
    for (const ch of str) set.add(ch);
    const c = this.cls(base, anim);
    return `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}"${weight >= 700 ? ' font-weight="700"' : ''}${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}${c ? ` class="${c}"` : ''}${extra ? ' ' + extra : ''}>${esc(str)}</text>`;
  }

  /** Wrap shapes in a group that carries an animation (never put a transform attribute on the same group). */
  g(inner, anim, attrs = '') {
    const c = this.cls('', anim);
    return `<g${c ? ` class="${c}"` : ''}${attrs ? ' ' + attrs : ''}>${Array.isArray(inner) ? inner.join('') : inner}</g>`;
  }

  /** Small "Sample data" label, shown when a card uses made-up numbers. */
  sampleBadge() {
    if (!this.sample) return;
    const label = 'Sample data';
    this.add(
      this.sq(this.w - 30 - label.length * 7.2 - 14, this.h - 30, 8, 'r2', { rx: 1.5 }),
      this.text(this.w - 30, this.h - 22, label, { size: 12, base: 't2', anchor: 'end' })
    );
  }

  async svg(fonts) {
    const t = this.t;
    const face = fonts ? await fonts.css(this.reg, this.bold) : '';
    const ramp = t.ramp.map((c, i) => `.r${i}{fill:${c}}`).join('');
    const shades = t.shades.map((c, i) => `.f${i}{fill:${c}}`).join('');
    const css =
      face +
      `text{font-family:'JB Mono','JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,'DejaVu Sans Mono',monospace}` +
      `.cd{fill:${t.card};stroke:${t.border};stroke-width:2}.tx{fill:${t.text}}.t2{fill:${t.text2}}.ac{fill:${t.accent}}` +
      `.tile{fill:${t.tile};stroke:${t.border};stroke-width:2}.bd{fill:${t.border}}.gl{fill:${t.glow}}.hi{fill:${t.hi}}` +
      `.ic{fill:${t.accent}}.st{fill:none;stroke:${t.accent};stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}` +
      ramp +
      shades +
      this.anim.css() +
      `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-label="${esc(this.alt)}">` +
      `<title>${esc(this.alt)}</title>` +
      `<style>${css}</style>` +
      `<rect class="cd" x="1" y="1" width="${this.w - 2}" height="${this.h - 2}" rx="16"/>` +
      this.out.join('') +
      `</svg>\n`
    );
  }
}

/** Checks a finished SVG: well-formed, nothing that GitHub would block. Returns a list of problems. */
export function validateSvg(svg) {
  const errs = [];
  if (/<script|<foreignObject|<iframe|\son[a-z]+\s*=|javascript:/i.test(svg)) errs.push('contains script-like content');
  if (/(?:xlink:)?href\s*=\s*["'](?!#)/i.test(svg)) errs.push('has an external link or file');
  if (/@import|url\(\s*["']?https?:/i.test(svg)) errs.push('loads something from outside');

  const body = svg.replace(/<!--[\s\S]*?-->/g, '').replace(/<style>[\s\S]*?<\/style>/g, '<style/>');
  const re = /<(\/?)([A-Za-z][\w:.-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  const stack = [];
  let m;
  while ((m = re.exec(body))) {
    const [, close, name, , selfClose] = m;
    if (selfClose) continue;
    if (close) {
      const top = stack.pop();
      if (top !== name) {
        errs.push(`closing </${name}> does not match <${top ?? 'nothing'}>`);
        break;
      }
    } else stack.push(name);
  }
  if (stack.length) errs.push(`unclosed <${stack[stack.length - 1]}>`);
  if (/<(?![/A-Za-z!?])/.test(body.replace(re, ''))) errs.push('stray "<" character');
  if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i.test(body)) errs.push('unescaped "&"');
  return errs;
}
