import { tryImport } from './optional.mjs';

let byKey = null;

/** Index every simple-icons logo by slug and by lower-case title. Returns false if the package is missing. */
export async function loadIcons() {
  const m = await tryImport('simple-icons');
  if (!m) return false;
  byKey = new Map();
  for (const v of Object.values(m)) {
    if (v && typeof v === 'object' && v.path && v.slug) {
      byKey.set(v.slug, v);
      if (v.title) byKey.set(v.title.toLowerCase(), v);
    }
  }
  return byKey.size > 0;
}

const ALIASES = {
  'node.js': ['nodedotjs'],
  nodejs: ['nodedotjs'],
  'next.js': ['nextdotjs'],
  nextjs: ['nextdotjs'],
  'three.js': ['threedotjs'],
  threejs: ['threedotjs'],
  'vue.js': ['vuedotjs'],
  vue: ['vuedotjs'],
  'tailwind css': ['tailwindcss'],
  tailwind: ['tailwindcss'],
  html: ['html5'],
  html5: ['html5'],
  css: ['css', 'css3'],
  css3: ['css3', 'css'],
  'c#': ['csharp'],
  'c++': ['cplusplus'],
  '.net': ['dotnet'],
  postgres: ['postgresql'],
  vscode: ['visualstudiocode'],
  'vs code': ['visualstudiocode'],
  'express.js': ['express'],
  'gsap': ['greensock'],
};

const slugify = (n) =>
  n
    .toLowerCase()
    .replace(/\+/g, 'plus')
    .replace(/#/g, 'sharp')
    .replace(/\./g, 'dot')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]/g, '');

/** A simple-icons logo (24x24 path) for a tool name, or null. */
export function brandIcon(name) {
  if (!byKey) return null;
  const low = name.toLowerCase();
  const tries = [...(ALIASES[low] || []), slugify(name), low];
  for (const k of tries) if (byKey.has(k)) return byKey.get(k);
  return null;
}

/** Simple line icons (24x24, stroke only) for when a logo is missing, and for email. */
export const LINE_ICONS = {
  github:
    '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  instagram:
    '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/>',
  linkedin:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10.5V17M8 7.2v.01M12 17v-6.5M12 13.5c0-2 1.4-3 3-3s3 1 3 3V17"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7.5 12 13.5l8.5-6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
};

/** Draw a 24x24 icon at (x, y) scaled to `size` px. Filled logo uses class "ic", line icons use class "st". */
export function drawIcon({ brand, line }, x, y, size) {
  const k = +(size / 24).toFixed(4);
  const t = `translate(${x} ${y}) scale(${k})`;
  if (brand) return `<path class="ic" transform="${t}" d="${brand.path}"/>`;
  return `<g class="st" transform="${t}">${LINE_ICONS[line] || LINE_ICONS.link}</g>`;
}
