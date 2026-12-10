/**
 * Legend data: categories (with an "others" row) or the gradient's range.
 * Built from the styled features, so it always matches the map. Same content
 * as evo's legend.
 *
 * Pure: no React, no Superset import.
 */

import { categoryColors, RAMP_PALETTES } from './colors';
import { Feature, FeatureCollection, lerpColor } from './features';
import { SviewerSettings } from './settings';

/** Key of the "others" row (categories past the palette, drawn grey). */
export const OTHERS_KEY = '\u0000others';

export interface LegendCategories {
  title: string;
  items: { key: string; color: string }[];
  /** Categories in the "others" row; 0 = no such row. */
  overflow: number;
}

export interface LegendRamp {
  title: string;
  min: number;
  max: number;
  /** CSS colours, low → high. */
  stops: string[];
}

export interface LegendData {
  categories?: LegendCategories;
  ramp?: LegendRamp;
}

function numbers(features: Feature[], col: string): number[] {
  return features.map(f => {
    const v = parseFloat(String(f.properties[col]));
    return isFinite(v) ? v : 0;
  });
}

/** null when the legend is off, there are no features, or the mode has nothing to explain. */
export function buildLegend(fc: FeatureCollection | null, s: SviewerSettings): LegendData | null {
  if (!s.showLegend || !fc || fc.features.length === 0) return null;
  if (s.colorMode === 'category' && s.colorCatCol) {
    const c = categoryColors(fc.features.map(f => f.properties._sv_cat), s.colorCatColors);
    return { categories: { title: s.legendTitle || s.colorCatCol, items: c.legend, overflow: c.overflow } };
  }
  if (s.colorMode === 'ramp' && s.colorRampCol) {
    const values = numbers(fc.features, s.colorRampCol);
    const stops = RAMP_PALETTES[s.colorRampPalette]
      || [lerpColor(s.colorRampLow, s.colorRampHigh, 0), lerpColor(s.colorRampLow, s.colorRampHigh, 1)];
    return {
      ramp: {
        title: s.legendTitle || s.colorRampCol,
        // reduce, not Math.min(...): no argument limit on large results
        min: values.reduce((a, b) => (b < a ? b : a), Infinity),
        max: values.reduce((a, b) => (b > a ? b : a), -Infinity),
        stops,
      },
    };
  }
  return null;
}

/**
 * Features of the categories left visible. `listed`: categories with their own
 * legend row; the others row hides every other category.
 */
export function visibleFeatures(fc: FeatureCollection, hidden: Set<string>, listed: Set<string>): FeatureCollection {
  if (hidden.size === 0) return fc;
  const hideOthers = hidden.has(OTHERS_KEY);
  return {
    ...fc,
    features: fc.features.filter(f => {
      const cat = f.properties._sv_cat;
      if (typeof cat !== 'string') return true;
      if (hidden.has(cat)) return false;
      return !(hideOthers && !listed.has(cat));
    }),
  };
}
