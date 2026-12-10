/**
 * Chart settings: one typed, normalised view of the chart's form data.
 *
 * Superset hands the form data to buildQuery in snake_case and to
 * transformProps in camelCase. readSettings() accepts either, so the rest of
 * the code never deals with both spellings.
 *
 * Pure: no React, no Superset import.
 */

import { ColorMode, colorModeOf, parseCatColors, RAMP_PALETTE_IDS } from './colors';

export interface RgbaColor { r: number; g: number; b: number; a: number; }

export type GeomMode = 'geojson' | 'latlon';

/** Polygons: filled, outline only, or outline only for the listed groups. */
export type FillMode = 'fill' | 'outline' | 'groups';

/** A Superset column as the `columns` control stores it: a name, or ad hoc (SQL + label). */
export type QueryColumn = string | { label?: string; sqlExpression?: string; [k: string]: unknown };

/** Value → [0, 1] normalisation used by sizes and color ramps. */
export type NormalizeMode = 'sqrt' | 'linear' | 'log' | 'quantile' | 'jenks' | 'rank';

export interface SviewerSettings {
  geomMode: GeomMode;
  geomCol: string;
  latCol: string;
  lonCol: string;
  /** Unique id per feature; '' = none. */
  idCol: string;
  /** Label template with {{column}} placeholders (core/label.ts); '' = no label. */
  labelTemplate: string;
  /** Labels drawn on the map (default on); off keeps the template. */
  showMapLabels: boolean;
  /** Popup fields (D2), as chosen in the `columns` control; [] = every column. */
  popupColumns: QueryColumn[];
  /** A click on the map filters the dashboard on this column; '' = off. */
  crossFilterCol: string;
  sortCol: string;
  sortDesc: boolean;
  /** Random order before the row limit, when no sort column. */
  randomSample: boolean;
  /** Colour mode, derived from the columns when not set (core/colors.ts). */
  colorMode: ColorMode;
  /** The mode as saved: '' for charts saved before the option. */
  colorModeSaved: ColorMode | '';
  featureColor: RgbaColor | null;
  colorCatCol: string;
  /** The chart's own category colours (they win over automatic and dashboard ones). */
  colorCatColors: Map<string, string>;
  sizeCol: string;
  /** Rows true in this column frame the map; '' = all rows. */
  zoomCol: string;
  sizeMode: NormalizeMode;
  colorRampCol: string;
  colorRampMode: NormalizeMode;
  /** Gradient palette id (core/colors.ts RAMP_PALETTES), 'custom' = low / high colours. */
  colorRampPalette: string;
  colorRampLow: RgbaColor;
  colorRampHigh: RgbaColor;
  autoZoom: boolean;
  /** Row limit of the query; 0 = none. */
  rowLimit: number;
  /** Legend overlay on the map (default on). */
  showLegend: boolean;
  /** Check boxes in the legend to hide categories (default on). */
  legendToggle: boolean;
  /** Legend title; '' = the colour column's name. */
  legendTitle: string;
  /** Group column: a tree of groups in the category legend; '' = none. */
  legendGroupCol: string;
  /** Groups listed first in the legend, in this order. */
  legendGroupOrder: string[];
  /** Categories or groups unchecked when the map opens (with check boxes only). */
  legendHiddenCats: string[];
  fillMode: FillMode;
  /** Groups drawn in outline only (fill mode 'groups'). */
  groupOutline: string[];
  sviewerUrl: string;
}

export const DEFAULT_GEOM_COL = 'geojson';
export const DEFAULT_RAMP_LOW: RgbaColor = { r: 255, g: 255, b: 204, a: 1 };
export const DEFAULT_RAMP_HIGH: RgbaColor = { r: 0, g: 90, b: 50, a: 1 };

type FormData = Record<string, unknown>;

/** snake_case control name → camelCase key, as Superset converts it. */
function camel(snake: string): string {
  return snake.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}

/** Read a control value under either spelling; camelCase wins if both exist. */
function pick(fd: FormData, snake: string): unknown {
  const c = fd[camel(snake)];
  return c !== undefined ? c : fd[snake];
}

function str(fd: FormData, snake: string, fallback = ''): string {
  const v = pick(fd, snake);
  return typeof v === 'string' && v !== '' ? v : fallback;
}

/** A checkbox; missing or null = its default. */
function bool(fd: FormData, snake: string, fallback: boolean): boolean {
  const v = pick(fd, snake);
  return v === undefined || v === null ? fallback : !!v;
}

function color(fd: FormData, snake: string): RgbaColor | null {
  const v = pick(fd, snake) as RgbaColor | undefined;
  return v && typeof v === 'object' && typeof v.r === 'number' ? v : null;
}

function columns(fd: FormData, snake: string): QueryColumn[] {
  const v = pick(fd, snake);
  return Array.isArray(v) ? v.filter(c => (typeof c === 'string' ? c !== '' : !!c && typeof c === 'object')) : [];
}

/** Name of a column in the query result: its name, or an ad hoc column's label. */
export function columnKey(c: QueryColumn): string {
  return typeof c === 'string' ? c : (c.label || c.sqlExpression || '');
}

/** A list typed in a text control: separated by ; , or new lines (as evo). */
export function parseList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(x => String(x).trim()).filter(Boolean);
  if (typeof v !== 'string') return [];
  return v.split(/[\n,;]/).map(x => x.trim()).filter(Boolean);
}

/**
 * Fill mode; empty (charts saved before the option) = 'groups' when groups
 * are listed, else 'fill' (as evo).
 */
export function fillModeOf(mode: unknown, groupOutline: unknown): FillMode {
  if (mode === 'fill' || mode === 'outline' || mode === 'groups') return mode;
  return parseList(groupOutline).length > 0 ? 'groups' : 'fill';
}

/** True values of the zoom column (SQL boolean, 0/1, text), as evo. */
const ZOOM_TRUE = new Set(['true', 't', '1', 'oui', 'o', 'vrai', 'v', 'yes', 'y']);
export function isZoomTarget(v: unknown): boolean {
  if (v === true) return true;
  if (typeof v === 'number') return v !== 0;
  return typeof v === 'string' && ZOOM_TRUE.has(v.trim().toLowerCase());
}

/** Polygons of this group value drawn in outline only. */
export function isOutlineGroup(s: SviewerSettings, group: string): boolean {
  if (s.fillMode === 'outline') return true;
  if (s.fillMode !== 'groups' || !s.legendGroupCol) return false;
  return s.groupOutline.includes(group) || s.groupOutline.includes(group.trim());
}

/** Category mode with a group column: the legend is a tree of groups. */
export function isGrouped(s: SviewerSettings): boolean {
  return s.colorMode === 'category' && !!s.colorCatCol && !!s.legendGroupCol;
}

const NORMALIZE_MODES: NormalizeMode[] = ['sqrt', 'linear', 'log', 'quantile', 'jenks', 'rank'];

function mode(fd: FormData, snake: string): NormalizeMode {
  const v = pick(fd, snake);
  return NORMALIZE_MODES.includes(v as NormalizeMode) ? (v as NormalizeMode) : 'sqrt';
}

export function readSettings(formData: unknown): SviewerSettings {
  const fd = (formData || {}) as FormData;
  const sortDesc = pick(fd, 'sort_desc');
  return {
    geomMode: pick(fd, 'geom_mode') === 'latlon' ? 'latlon' : 'geojson',
    geomCol: str(fd, 'geom_col', DEFAULT_GEOM_COL),
    latCol: str(fd, 'lat_col'),
    lonCol: str(fd, 'lon_col'),
    idCol: str(fd, 'id_col'),
    labelTemplate: str(fd, 'label_template').trim(),
    showMapLabels: bool(fd, 'show_map_labels', true),
    popupColumns: columns(fd, 'columns'),
    crossFilterCol: str(fd, 'cross_filter_col'),
    sortCol: str(fd, 'sort_col'),
    sortDesc: sortDesc === undefined || sortDesc === null ? true : !!sortDesc,
    randomSample: !!pick(fd, 'random_sample'),
    colorMode: colorModeOf(pick(fd, 'color_mode'), str(fd, 'color_cat_col'), str(fd, 'color_ramp_col')),
    colorModeSaved: (['fixed', 'category', 'ramp'] as unknown[]).includes(pick(fd, 'color_mode'))
      ? (pick(fd, 'color_mode') as ColorMode) : '',
    featureColor: color(fd, 'feature_color'),
    colorCatCol: str(fd, 'color_cat_col'),
    colorCatColors: parseCatColors(pick(fd, 'color_cat_colors')),
    sizeCol: str(fd, 'size_col'),
    zoomCol: str(fd, 'zoom_col'),
    sizeMode: mode(fd, 'size_mode'),
    colorRampCol: str(fd, 'color_ramp_col'),
    colorRampMode: mode(fd, 'color_ramp_mode'),
    colorRampPalette: RAMP_PALETTE_IDS.includes(str(fd, 'color_ramp_palette')) ? str(fd, 'color_ramp_palette') : 'custom',
    colorRampLow: color(fd, 'color_ramp_low') || DEFAULT_RAMP_LOW,
    colorRampHigh: color(fd, 'color_ramp_high') || DEFAULT_RAMP_HIGH,
    autoZoom: !!pick(fd, 'auto_zoom'),
    rowLimit: Number(pick(fd, 'row_limit')) || 0,
    showLegend: bool(fd, 'show_legend', true),
    legendToggle: bool(fd, 'legend_toggle', true),
    legendTitle: str(fd, 'legend_title').trim(),
    legendGroupCol: str(fd, 'legend_group_col'),
    legendGroupOrder: parseList(pick(fd, 'legend_group_order')),
    legendHiddenCats: parseList(pick(fd, 'legend_hidden_cats')),
    fillMode: fillModeOf(pick(fd, 'fill_mode'), pick(fd, 'group_outline')),
    groupOutline: parseList(pick(fd, 'group_outline')),
    sviewerUrl: str(fd, 'sviewer_url'),
  };
}

/** Prefix of a column sent only for the cross-filter, hidden from the popup. */
export const HIDDEN_PREFIX = '_sv_h_';

/**
 * Feature property holding the cross-filter value: the column itself, `_sv_id`
 * when it is the id column, or a hidden copy when popup fields leave it out.
 * '' = no cross-filter.
 */
export function crossFilterKey(s: SviewerSettings): string {
  const col = s.crossFilterCol;
  if (!col) return '';
  if (col === s.idCol) return '_sv_id';
  const keys = s.popupColumns.map(columnKey);
  return keys.length && !keys.includes(col) ? `${HIDDEN_PREFIX}${col}` : col;
}
