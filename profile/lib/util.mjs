import { createHash } from 'node:crypto';

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Small seeded random number generator, so the same input always draws the same squares. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hex2rgb = (h) => {
  h = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
export const rgb2hex = (c) =>
  '#' +
  c
    .map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();

export function lerpColor(a, b, t) {
  const A = hex2rgb(a);
  const B = hex2rgb(b);
  return rgb2hex(A.map((v, i) => v + (B[i] - v) * t));
}

/** Spread `colors` over `n` evenly spaced stops (used to turn the 5 colour ramp into 7 shades). */
export function rampStops(colors, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = (i * (colors.length - 1)) / (n - 1);
    const k = Math.min(Math.floor(p), colors.length - 2);
    out.push(lerpColor(colors[k], colors[k + 1], p - k));
  }
  return out;
}

export const hash7 = (s) => createHash('sha1').update(String(s)).digest('hex').slice(0, 7);

/** JetBrains Mono is monospaced: every character is 0.6em wide. */
export const tw = (s, size) => String(s).length * size * 0.6;

export const r1 = (n) => Math.round(n * 10) / 10;

export function compact(n) {
  n = Math.round(n);
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'k';
  return n.toLocaleString('en-US');
}

export function truncate(s, maxChars) {
  s = String(s);
  if (s.length <= maxChars) return s;
  return s.slice(0, Math.max(0, maxChars - 3)).replace(/[ .,;:\-]+$/, '') + '...';
}

export function wrap(text, maxChars, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (next.length <= maxChars) cur = next;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const keep = lines.slice(0, maxLines);
    keep[maxLines - 1] = truncate(keep[maxLines - 1] + ' ...', maxChars);
    return keep;
  }
  return lines.map((l) => truncate(l, maxChars));
}

// ---- dates (all UTC, so results do not depend on the machine's time zone) ----
export const ymd = (d) => d.toISOString().slice(0, 10);
export const parseYmd = (s) => new Date(s + 'T00:00:00Z');
export const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
export const daysBetween = (a, b) => Math.round((b.getTime() - a.getTime()) / 86400000);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthName = (d) => MONTHS[d.getUTCMonth()];
export function fmtDate(s, withYear = false) {
  const d = parseYmd(s);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}${withYear ? ', ' + d.getUTCFullYear() : ''}`;
}
export function fmtRange(a, b) {
  const sameYear = a.slice(0, 4) === b.slice(0, 4);
  return `${fmtDate(a, !sameYear)} - ${fmtDate(b, true)}`;
}
