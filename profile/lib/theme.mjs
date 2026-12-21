import { rampStops } from './util.mjs';

/** Default colours. Override any of them in profile/config.json under "theme". */
export const DEFAULT_THEMES = {
  light: {
    card: '#FBF3EC',
    border: '#EAD3CC',
    text: '#1E0B0C',
    text2: '#7A5E5A',
    ramp: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    glow: '#FF8A8E',
    hi: '#9A0B10',
    tile: '#F6E9E1',
  },
  dark: {
    card: '#140A0B',
    border: '#2E1A1C',
    text: '#FBF3EC',
    text2: '#A98F8B',
    ramp: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    glow: '#FFD0D1',
    hi: '#FFC9CB',
    tile: '#1B0E0F',
  },
};

export function buildTheme(name, overrides = {}) {
  const t = { name, ...DEFAULT_THEMES[name], ...(overrides[name] || {}) };
  t.shades = rampStops(t.ramp, 7); // f0..f6 for the face
  t.accent = t.ramp[3];
  return t;
}
