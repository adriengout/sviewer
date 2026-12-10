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
