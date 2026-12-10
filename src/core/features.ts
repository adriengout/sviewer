/**
 * Query rows → GeoJSON FeatureCollection, with the style properties sViewer
 * reads (_sv_color, _sv_radius, _label).
 *
 * Pure: no React, no Superset import.
 */

import { normalizeValues } from './classify';
import { categoryColors, categoryKey, groupCatKey, paletteColor, RAMP_PALETTES } from './colors';
import { renderLabel } from './label';
import { columnKey, crossFilterKey, HIDDEN_PREFIX, isGrouped, isOutlineGroup, isZoomTarget, RgbaColor, SviewerSettings } from './settings';
import { interiorPoint, polygonOutline } from './geometry';

export type Row = Record<string, unknown>;

export interface Feature {
  type: 'Feature';
  /** GeoJSON feature id (OpenLayers feature id), set by applyIds. */
  id?: string | number;
  geometry: object;
  properties: Record<string, unknown>;
}

export interface FeatureCollection {
  type: 'FeatureCollection';
  features: Feature[];
}

/** Proportional symbol radius range, in pixels. */
export const MIN_RADIUS = 4;
export const MAX_RADIUS = 20;

const isBlank = (v: unknown) => v === null || v === undefined || String(v).trim() === '';

/** A row's geometry: null = blank, false = present but unusable. */
function rowGeometry(row: Row, s: SviewerSettings): object | null | false {
  if (s.geomMode === 'latlon') {
    if (isBlank(row[s.latCol]) || isBlank(row[s.lonCol])) return null;
    const lat = parseFloat(String(row[s.latCol]));
    const lon = parseFloat(String(row[s.lonCol]));
    return isFinite(lat) && isFinite(lon) ? { type: 'Point', coordinates: [lon, lat] } : false;
  }
  const raw = row[s.geomCol];
  if (isBlank(raw)) return null;
  let g: unknown = raw;
  try {
    if (typeof raw === 'string') g = JSON.parse(raw);
  } catch {
    return false; // malformed JSON
  }
  // Not a GeoJSON geometry (no type): the map could not draw it (as evo)
  return g && typeof g === 'object' && typeof (g as { type?: unknown }).type === 'string' ? (g as object) : false;
}

/** Rows skipped while building: blank geometry, unusable geometry. */
export interface Skipped { blank: number; invalid: number }

/** Rows without a usable geometry are skipped, and counted. */
export function buildFeatures(rows: Row[], s: SviewerSettings): { fc: FeatureCollection; skipped: Skipped } {
  const features: Feature[] = [];
  const skipped: Skipped = { blank: 0, invalid: 0 };
  for (const row of rows) {
    const geometry = rowGeometry(row, s);
    if (geometry === null) { skipped.blank++; continue; }
    if (geometry === false) { skipped.invalid++; continue; }
    // Drop geometry column(s) from properties: avoids doubling the payload
    const properties: Record<string, unknown> = { ...row };
    if (s.geomMode === 'latlon') {
      delete properties[s.latCol];
      delete properties[s.lonCol];
    } else {
      delete properties[s.geomCol];
    }
    features.push({ type: 'Feature', geometry, properties });
  }
  return { fc: { type: 'FeatureCollection', features }, skipped };
}

export function buildFeatureCollection(rows: Row[], s: SviewerSettings): FeatureCollection {
  return buildFeatures(rows, s).fc;
}

export function rgbaCss(c: RgbaColor): string {
  return `rgba(${c.r},${c.g},${c.b},${c.a})`;
}

export function lerpColor(low: RgbaColor, high: RgbaColor, t: number): string {
  const r = Math.round(low.r + (high.r - low.r) * t);
  const g = Math.round(low.g + (high.g - low.g) * t);
  const b = Math.round(low.b + (high.b - low.b) * t);
  const a = low.a + (high.a - low.a) * t;
  return `rgba(${r},${g},${b},${a})`;
}

/** Numeric value of a property; non-numeric and missing count as 0. */
function numbers(features: Feature[], col: string): number[] {
  return features.map(f => {
    const v = parseFloat(String(f.properties[col]));
    return isFinite(v) ? v : 0;
  });
}

export function rampColors(features: Feature[], s: SviewerSettings): string[] {
  const stops = RAMP_PALETTES[s.colorRampPalette];
  return normalizeValues(numbers(features, s.colorRampCol), s.colorRampMode)
    .map(t => (stops ? paletteColor(stops, t) : lerpColor(s.colorRampLow, s.colorRampHigh, t)));
}

export function radii(features: Feature[], s: SviewerSettings): number[] {
  return normalizeValues(numbers(features, s.sizeCol), s.sizeMode)
    .map(t => MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * t);
}

/**
 * Add sViewer style properties: colour by the colour mode (category: also
 * `_sv_cat`, the feature's category), radius, label. A mode without its column
 * falls back to the fixed colour. Returns the input unchanged when no style
 * setting applies.
 */
export function styleFeatures(fc: FeatureCollection, s: SviewerSettings): FeatureCollection {
  const fixedColor = s.featureColor ? rgbaCss(s.featureColor) : '';
  const cats = s.colorMode === 'category' && s.colorCatCol && fc.features.length
    // Grouped legend: every category listed, so every one gets its own colour
    ? categoryColors(fc.features.map(f => f.properties[s.colorCatCol]), s.colorCatColors, isGrouped(s))
    : null;
  const groupCol = cats && isGrouped(s) ? s.legendGroupCol : '';
  const colors = cats ? cats.colors
    : s.colorMode === 'ramp' && s.colorRampCol ? rampColors(fc.features, s)
      : null;
  const sizes = s.sizeCol ? radii(fc.features, s) : null;
  const template = s.showMapLabels ? s.labelTemplate : '';
  if (!fixedColor && !colors && !template && !sizes && !s.zoomCol) return fc;

  return {
    ...fc,
    features: fc.features.map((f, i) => {
      const props = { ...f.properties };
      if (colors) props._sv_color = colors[i];
      else if (fixedColor) props._sv_color = fixedColor;
      if (cats) props._sv_cat = cats.values[i];
      if (groupCol) {
        props._sv_group = categoryKey(props[groupCol]);
        props._sv_key = groupCatKey(props._sv_group as string, cats!.values[i]);
      }
      if (template) {
        const label = renderLabel(template, props);
        if (label) props._label = label;
      }
      if (sizes) props._sv_radius = Math.round(sizes[i]);
      // Frames the map (chart/SviewerChart.tsx); hidden from the popup
      if (s.zoomCol && isZoomTarget(props[s.zoomCol])) props._sv_zoom = true;
      return { ...f, properties: props };
    }),
  };
}

/** Where an outlined polygon's label goes; removed by placeOutlineLabels. */
const LABEL_AT = '_sv_label_at';

/**
 * Fill mode (as evo): polygons drawn in outline only are sent as their rings
 * (sViewer always fills polygons). Their label point, inside the polygon, is
 * kept for placeOutlineLabels. Runs before the draw order sort: an outline
 * draws as a line.
 */
export function outlinePolygons(fc: FeatureCollection, s: SviewerSettings): FeatureCollection {
  if (s.fillMode === 'fill') return fc;
  return {
    ...fc,
    features: fc.features.map(f => {
      if (!isOutlineGroup(s, s.legendGroupCol ? categoryKey(f.properties[s.legendGroupCol]) : '')) return f;
      const outline = polygonOutline(f.geometry);
      if (!outline) return f;
      return { ...f, geometry: outline, properties: { ...f.properties, [LABEL_AT]: interiorPoint(f.geometry) } };
    }),
  };
}

/**
 * sViewer labels a line at every zoom, once per part: an outline's label goes
 * instead on an invisible point (radius 0) inside the polygon, appended after
 * the other features (as evo). The point has no feature id (ids are unique).
 */
export function placeOutlineLabels(fc: FeatureCollection): FeatureCollection {
  if (!fc.features.some(f => LABEL_AT in f.properties)) return fc;
  const points: Feature[] = [];
  const features = fc.features.map(f => {
    if (!(LABEL_AT in f.properties)) return f;
    const { [LABEL_AT]: at, _label: label, ...rest } = f.properties;
    if (label === undefined || !at) return { ...f, properties: { ...rest, ...(label === undefined ? {} : { _label: label }) } };
    points.push({ type: 'Feature', geometry: { type: 'Point', coordinates: at }, properties: { ...rest, _label: label, _sv_radius: 0 } });
    return { ...f, properties: rest };
  });
  return { ...fc, features: [...features, ...points] };
}

/**
 * The id column becomes the hidden `_sv_id` property (not in the popup; as evo)
 * and, when its values are all present and unique, the GeoJSON feature id.
 * Unique only: OpenLayers drops a feature whose id is already on the map, so a
 * column with repeated values would make points disappear.
 * Runs last: labels and styles may read the id column.
 */
export function applyIds(fc: FeatureCollection, s: SviewerSettings): FeatureCollection {
  if (!s.idCol) return fc;
  const ids = fc.features.map(f => f.properties[s.idCol]);
  const usable = ids.every(v => typeof v === 'string' || typeof v === 'number');
  const unique = usable && new Set(ids.map(String)).size === ids.length;
  return {
    ...fc,
    features: fc.features.map((f, i) => {
      const { [s.idCol]: id, ...rest } = f.properties;
      const out: Feature = { ...f, properties: { ...rest, _sv_id: id } };
      if (unique) out.id = ids[i] as string | number;
      return out;
    }),
  };
}

/**
 * Popup fields (D2): when chosen, each feature carries only those fields, in
 * their order, plus the hidden `_` properties sViewer reads (style, label, id).
 * Fewer bytes to the iframe, and the popup shows what the author picked.
 * Runs last: labels, styles and ids read the other columns first.
 */
export function shapePopup(fc: FeatureCollection, s: SviewerSettings): FeatureCollection {
  const keys = s.popupColumns.map(columnKey).filter(Boolean);
  if (keys.length === 0) return fc;
  // Cross-filter column left out of the popup: sent hidden, read back on click
  const hidden = crossFilterKey(s).startsWith(HIDDEN_PREFIX) ? s.crossFilterCol : '';
  return {
    ...fc,
    features: fc.features.map(f => {
      const props: Record<string, unknown> = {};
      for (const k of keys) if (k in f.properties) props[k] = f.properties[k];
      for (const [k, v] of Object.entries(f.properties)) if (k.startsWith('_')) props[k] = v;
      if (hidden && hidden in f.properties) props[`${HIDDEN_PREFIX}${hidden}`] = f.properties[hidden];
      return { ...f, properties: props };
    }),
  };
}

/** The dashboard's colour for a category, unless the chart has its own. */
export function dashboardColor(cat: string, dashboard: Map<string, string>, own: Map<string, string>): string | undefined {
  if (own.has(cat) || own.has(cat.trim())) return undefined;
  return dashboard.get(cat) ?? dashboard.get(cat.trim());
}

/**
 * Dashboard colours (the dashboard's `label_colors`): a category the chart has
 * no colour of its own for takes the dashboard's colour for that label, if any.
 * Labels are matched as is, then trimmed (Superset trims them when storing).
 * Same object back when nothing changes.
 */
export function applyDashboardColors(
  fc: FeatureCollection,
  dashboard: Map<string, string>,
  own: Map<string, string>,
): FeatureCollection {
  if (dashboard.size === 0) return fc;
  const colorOf = (cat: string) => dashboardColor(cat, dashboard, own);
  let changed = false;
  const features = fc.features.map(f => {
    const cat = f.properties._sv_cat;
    const color = typeof cat === 'string' ? colorOf(cat) : undefined;
    if (!color) return f;
    changed = true;
    return { ...f, properties: { ...f.properties, _sv_color: color } };
  });
  return changed ? { ...fc, features } : fc;
}
