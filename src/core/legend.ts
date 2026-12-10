/**
 * Legend data: categories (with an "others" row) or the gradient's range.
 * Built from the styled features, so it always matches the map. Same content
 * as evo's legend.
 *
 * Pure: no React, no Superset import.
 */

import { categoryColors, categoryKey, groupCatKey, RAMP_PALETTES } from './colors';
import { Feature, FeatureCollection, lerpColor } from './features';
import { isGrouped, isOutlineGroup, SviewerSettings } from './settings';

/** Key of the "others" row (categories past the palette, drawn grey). */
export const OTHERS_KEY = '\u0000others';

export interface LegendItem {
  /** Hide key: the category, or groupCatKey(group, category) in a grouped legend. */
  key: string;
  color: string;
  /** Grouped legend: the category shown, and its group. */
  cat?: string;
  group?: string;
}

/** A group of a grouped legend: its entries' keys, in legend order. */
export interface LegendGroup {
  key: string;
  keys: string[];
  /** Its polygons are drawn in outline only. */
  outline?: boolean;
}

export interface LegendCategories {
  title: string;
  items: LegendItem[];
  /** Categories in the "others" row; 0 = no such row (always 0 with groups). */
  overflow: number;
  /** Grouped legend (group column set): groups in display order. */
  groups?: LegendGroup[];
  /** Every polygon drawn in outline only. */
  outline?: boolean;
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

/**
 * Groups in their order of appearance in the data (read before the draw
 * order sort, as evo); [] when the legend is not grouped.
 */
export function groupsInOrder(fc: FeatureCollection, s: SviewerSettings): string[] {
  if (!isGrouped(s)) return [];
  return [...new Set(fc.features.map(f => categoryKey(f.properties[s.legendGroupCol])))];
}

/**
 * null when the legend is off, there are no features, or the mode has nothing
 * to explain. `groups`: order of appearance (groupsInOrder); default: as in fc.
 */
export function buildLegend(fc: FeatureCollection | null, s: SviewerSettings, groups: string[] = []): LegendData | null {
  if (!s.showLegend || !fc || fc.features.length === 0) return null;
  if (s.colorMode === 'category' && s.colorCatCol) {
    const title = s.legendTitle || s.colorCatCol;
    const c = categoryColors(fc.features.map(f => f.properties._sv_cat), s.colorCatColors, isGrouped(s));
    const outline = s.fillMode === 'outline' ? { outline: true } : {};
    if (!isGrouped(s)) return { categories: { title, items: c.legend, overflow: c.overflow, ...outline } };
    return { categories: { title, overflow: 0, ...groupTree(fc, s, c.legend, groups), ...outline } };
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
 * Grouped legend (as evo): groups listed in the settings first, then the
 * others in order of appearance; in each group its categories, by rank. A
 * category keeps its colour in every group.
 */
function groupTree(fc: FeatureCollection, s: SviewerSettings, ranked: { key: string; color: string }[], appearance: string[]) {
  const catsOfGroup = new Map<string, Set<string>>();
  fc.features.forEach(f => {
    const g = categoryKey(f.properties._sv_group);
    if (!catsOfGroup.has(g)) catsOfGroup.set(g, new Set());
    (catsOfGroup.get(g) as Set<string>).add(categoryKey(f.properties._sv_cat));
  });
  const seen = [...new Set([...appearance.filter(g => catsOfGroup.has(g)), ...catsOfGroup.keys()])];
  const order = [...new Set([...s.legendGroupOrder.filter(g => catsOfGroup.has(g)), ...seen])];
  const items: LegendItem[] = [];
  const groups: LegendGroup[] = order.map(g => {
    const present = catsOfGroup.get(g) as Set<string>;
    const entries = ranked.filter(it => present.has(it.key))
      .map(it => ({ key: groupCatKey(g, it.key), color: it.color, cat: it.key, group: g }));
    items.push(...entries);
    return { key: g, keys: entries.map(it => it.key), ...(isOutlineGroup(s, g) ? { outline: true } : {}) };
  });
  return { items, groups };
}

/**
 * Legend keys unchecked when the map opens (as evo): entries whose category
 * or group is named in the setting (as is, then trimmed). Only with check
 * boxes, else they could not be shown again; never every entry.
 */
export function initialHidden(legend: LegendData | null, s: SviewerSettings): string[] {
  const cats = legend?.categories;
  if (!cats || !s.legendToggle || s.legendHiddenCats.length === 0) return [];
  const wanted = new Set(s.legendHiddenCats);
  const named = (v: string | undefined) => v !== undefined && (wanted.has(v) || wanted.has(v.trim()));
  const keys = cats.items.filter(it => named(it.cat ?? it.key) || named(it.group)).map(it => it.key);
  return keys.length === cats.items.length && cats.overflow === 0 ? [] : keys;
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
      // Grouped legend: hidden per (group, category)
      const cat = f.properties._sv_key ?? f.properties._sv_cat;
      if (typeof cat !== 'string') return true;
      if (hidden.has(cat)) return false;
      return !(hideOthers && !listed.has(cat));
    }),
  };
}
