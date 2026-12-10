/**
 * Feature colours: colour mode, automatic category colours. Same results as evo.
 *
 * Pure: no React, no Superset import.
 */

export type ColorMode = 'fixed' | 'category' | 'ramp';

/**
 * The chart's colour mode. Empty (charts saved before the option, 0.1 and early
 * evo) is derived from the columns filled in, so those charts keep their colours.
 */
export function colorModeOf(mode: unknown, catCol: unknown, rampCol: unknown): ColorMode {
  if (mode === 'fixed' || mode === 'category' || mode === 'ramp') return mode;
  if (catCol) return 'category';
  if (rampCol) return 'ramp';
  return 'fixed';
}

/**
 * Category palette: Tableau 10 + 2 (Tableau 10 colours as published in d3, ISC
 * licence). Values past the palette are grey ("others") unless every category
 * needs its own colour (legend groups), then golden-angle hues.
 */
export const CAT_PALETTE = [
  '#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f', '#edc949',
  '#af7aa1', '#ff9da7', '#9c755f', '#bab0ac', '#86bcb6', '#d37295',
];
export const CAT_OTHER = '#8c8c8c';

/** A category value as text: NULL / missing is the empty category ''. */
export function categoryKey(v: unknown): string {
  return v === null || v === undefined ? '' : String(v);
}

/**
 * Legend groups: key of a category inside a group. A category found in several
 * groups has one legend entry in each (same key format as evo).
 */
export function groupCatKey(group: string, cat: string): string {
  return `${group}\u0001${cat}`;
}

/** Distinct values, most frequent first; ties keep their first appearance. */
export function rankCategories(values: string[]): string[] {
  const freq = new Map<string, number>();
  values.forEach(v => freq.set(v, (freq.get(v) || 0) + 1));
  return [...freq.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]);
}

function extraColor(i: number): string {
  const h = (i * 137.508) % 360;
  const s = 0.55;
  const l = 0.5;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** Automatic colour of each ranked category; `all`: past the palette too. */
export function autoCategoryColors(ranked: string[], all = false): Map<string, string> {
  const out = new Map<string, string>();
  const n = all ? ranked.length : Math.min(ranked.length, CAT_PALETTE.length);
  ranked.slice(0, n).forEach((c, i) => out.set(c, i < CAT_PALETTE.length ? CAT_PALETTE[i] : extraColor(i)));
  return out;
}

export interface CategoryColors {
  /** Colour of each feature, in order. */
  colors: string[];
  /** Category of each feature, in order. */
  values: string[];
  /** Distinct categories, most frequent first. */
  ranked: string[];
  /** Categories with their own colour (legend entries), in rank order. */
  legend: { key: string; color: string }[];
  /** Categories drawn grey as "others". */
  overflow: number;
}

/**
 * Colours by category. `overrides` (chart's own colours) win and always get a
 * legend entry. Keys are matched as is, then trimmed (Superset trims labels).
 */
export function categoryColors(
  rawValues: unknown[],
  overrides: Map<string, string> = new Map(),
  all = false,
): CategoryColors {
  const values = rawValues.map(categoryKey);
  const ranked = rankCategories(values);
  const colorOf = autoCategoryColors(ranked, all);
  ranked.forEach(c => {
    const forced = overrides.get(c) ?? overrides.get(c.trim());
    if (forced) colorOf.set(c, forced);
  });
  const legend = ranked.filter(c => colorOf.has(c)).map(c => ({ key: c, color: colorOf.get(c) as string }));
  return {
    colors: values.map(v => colorOf.get(v) || CAT_OTHER),
    values,
    ranked,
    legend,
    overflow: ranked.length - legend.length,
  };
}

/**
 * Predefined gradient palettes (D14), low → high:
 * - viridis: matplotlib's Viridis (van der Walt, Smith, Firing), CC0;
 * - blues, greens, ylorrd, rdylgn: ColorBrewer 2.0 (Cynthia Brewer, Penn State), Apache-2.0.
 * 'custom' (not listed) = the chart's low / high colours.
 */
export const RAMP_PALETTES: Record<string, string[]> = {
  viridis: ['#440154', '#443983', '#31688e', '#21918c', '#35b779', '#90d743', '#fde725'],
  blues: ['#f7fbff', '#deebf7', '#c6dbef', '#9ecae1', '#6baed6', '#3182bd', '#08519c'],
  greens: ['#f7fcf5', '#e5f5e0', '#c7e9c0', '#a1d99b', '#74c476', '#31a354', '#006d2c'],
  ylorrd: ['#ffffcc', '#ffeda0', '#fed976', '#feb24c', '#fd8d3c', '#fc4e2a', '#e31a1c', '#b10026'],
  rdylgn: ['#d73027', '#f46d43', '#fdae61', '#fee08b', '#d9ef8b', '#a6d96a', '#66bd63', '#1a9850'],
};
export const RAMP_PALETTE_IDS = ['custom', ...Object.keys(RAMP_PALETTES)];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}

/** Colour at t in [0, 1] along the palette's stops (CSS rgb()). */
export function paletteColor(stops: string[], t: number): string {
  const pos = Math.min(1, Math.max(0, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(pos));
  const frac = pos - i;
  const a = hexToRgb(stops[i]);
  const b = hexToRgb(stops[i + 1]);
  const mix = (x: number, y: number) => Math.round(x + (y - x) * frac);
  return `rgb(${mix(a.r, b.r)},${mix(a.g, b.g)},${mix(a.b, b.b)})`;
}

/**
 * The chart's own category colours (color_cat_colors), stored as a JSON object
 * {"value": "#rrggbb"} (D6: one format; values may contain , ; : or be empty).
 * Anything else reads as no colours.
 */
export function parseCatColors(stored: unknown): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof stored !== 'string' || !stored.trim().startsWith('{')) return out;
  try {
    const obj = JSON.parse(stored) as Record<string, unknown>;
    Object.entries(obj).forEach(([k, c]) => { if (typeof c === 'string' && c) out.set(k, c); });
  } catch {
    // malformed: no colours
  }
  return out;
}

/** Map → stored form; '' when empty. */
export function storeCatColors(colors: Map<string, string>): string {
  return colors.size ? JSON.stringify(Object.fromEntries(colors)) : '';
}

/**
 * Hand-typed pairs "value:colour", separated by ; , or new lines (evo's manual
 * entry, and its older stored form). The last colon splits: colours never
 * contain one, values may. A JSON object is read as stored.
 */
export function parseColorPairs(text: string): Map<string, string> {
  if (text.trim().startsWith('{')) {
    const stored = parseCatColors(text);
    if (stored.size) return stored;
  }
  const out = new Map<string, string>();
  text.split(/[\n,;]/).forEach(pair => {
    const idx = pair.lastIndexOf(':');
    if (idx <= 0) return;
    const key = pair.slice(0, idx).trim();
    const color = pair.slice(idx + 1).trim();
    if (key && color) out.set(key, color);
  });
  return out;
}
