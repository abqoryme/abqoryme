import { rampStops } from './util.mjs';

/**
 * Colour presets. Pick one with "palette" in profile/config.json ("red" or "blue").
 * Fine-tune any single colour with "theme" in config.json, e.g. { "theme": { "dark": { "card": "#000000" } } }.
 * ramp = squares from empty to full (5 shades).
 */
export const PALETTES = {
  red: {
    light: {
      card: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', text2: '#7A5E5A',
      ramp: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
      glow: '#FF8A8E', hi: '#9A0B10', tile: '#F6E9E1',
    },
    dark: {
      card: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', text2: '#A98F8B',
      ramp: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
      glow: '#FFD0D1', hi: '#FFC9CB', tile: '#1B0E0F',
    },
  },
  blue: {
    light: {
      card: '#EEF4FB', border: '#CFDDEE', text: '#0B1420', text2: '#566A82',
      ramp: ['#DDE8F3', '#B5D1F5', '#74A9EE', '#1F6FEB', '#0B3D91'],
      glow: '#8CC0FF', hi: '#0B3D91', tile: '#E4EDF8',
    },
    dark: {
      card: '#0A1119', border: '#1A2A3D', text: '#EAF2FB', text2: '#8FA6BF',
      ramp: ['#101C2B', '#0C3566', '#1456B0', '#1F6FEB', '#6CB6FF'],
      glow: '#CFE6FF', hi: '#B6DAFF', tile: '#0F1824',
    },
  },
};

export function buildTheme(name, cfg = {}) {
  const palette = cfg.palette || 'red';
  if (!PALETTES[palette]) {
    throw new Error(`Unknown palette "${palette}" in profile/config.json. Use one of: ${Object.keys(PALETTES).join(', ')}.`);
  }
  const t = { name, ...PALETTES[palette][name], ...(cfg.theme?.[name] || {}) };
  t.shades = rampStops(t.ramp, 7); // f0..f6 for the face
  t.accent = t.ramp[3];
  return t;
}
