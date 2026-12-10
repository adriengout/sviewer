/**
 * Coverage ledger (PLAN §8, test 3): every setting a saved chart may hold, from
 * evo or from 0.1, and what becomes of it in sviewer_map.
 *
 *   kept     same name, same meaning in our control panel
 *   rule     changed by the migration rule with this id
 *   pending  not ported yet: the milestone that ports it (and adds its rule if any)
 *   dropped  intentionally not ported, with the reason
 *
 * Checked by tests/migrate/coverage.test.ts (against our control panel and
 * RULES) and tests/compare (EVO_CONTROLS against evo's bundle).
 */

export type Fate =
  | { kept: true }
  | { rule: string }
  | { pending: 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6' | 'M7'; note: string }
  | { dropped: string };

const kept: Fate = { kept: true };

/** Control names of evo's panel (evo/main 52ca4c7), in panel order. */
export const EVO_CONTROLS = [
  'adhoc_filters', 'sort_col', 'sort_desc', 'random_sample', 'row_limit',
  'geom_mode', 'geom_col', 'lat_col', 'lon_col', 'id_col', 'columns', 'cross_filter_col',
  'color_mode', 'feature_color', 'color_cat_col', 'cat_colors', 'color_ramp_col', 'color_ramp_mode',
  'ramp_palette', 'color_ramp_low', 'color_ramp_high', 'legend_group_col', 'fill_mode', 'group_outline',
  'size_col', 'size_mode', 'label_template', 'show_map_labels', 'show_legend', 'legend_toggle',
  'legend_color_label', 'legend_group_order', 'legend_hidden_cats', 'sviewer_url', 'auto_zoom', 'zoom_col',
];

/** Control names of our panel at 0.1 (charts already saved as sviewer_map). */
export const V01_CONTROLS = [
  'adhoc_filters', 'auto_zoom', 'color_ramp_col', 'color_ramp_high', 'color_ramp_low', 'color_ramp_mode',
  'feature_color', 'geom_col', 'geom_mode', 'label_col', 'lat_col', 'lon_col', 'row_limit',
  'size_col', 'size_mode', 'sort_col', 'sort_desc', 'sviewer_url',
];

export const LEDGER: Record<string, Fate> = {
  // Shared by evo and 0.1 (tests/compare checks they mean the same)
  adhoc_filters: kept,
  row_limit: kept,
  sort_col: kept,
  sort_desc: kept,
  geom_mode: kept,
  geom_col: kept,
  lat_col: kept,
  lon_col: kept,
  feature_color: kept,
  color_ramp_col: kept,
  color_ramp_mode: kept,
  color_ramp_low: kept,
  color_ramp_high: kept,
  size_col: kept,
  size_mode: kept,
  sviewer_url: kept,
  auto_zoom: kept,
  id_col: kept, // M1 (D3): optional; evo's _sv_id + GeoJSON id when unique

  // 0.1 only
  label_col: { pending: 'M1', note: 'D4: label_col → label_template "{{label_col}}" (rule label-template)' },

  // Evo only
  random_sample: { pending: 'M1', note: 'O2: RANDOM() sample when no sort' },
  columns: { pending: 'M1', note: 'D2: popup fields' },
  label_template: { pending: 'M1', note: 'D4: label template' },
  color_mode: { pending: 'M2', note: 'single / category / gradient' },
  color_cat_col: { pending: 'M2', note: 'category column' },
  cat_colors: { pending: 'M2', note: 'D5 rename → color_cat_colors, D6 v:c text → JSON (rules)' },
  ramp_palette: { pending: 'M2', note: 'D5 rename → color_ramp_palette (rule), D14 palettes' },
  show_legend: { pending: 'M3', note: 'legend' },
  legend_toggle: { pending: 'M3', note: 'legend check boxes' },
  legend_color_label: { pending: 'M3', note: 'D5 rename → legend_title (rule), D7' },
  legend_group_col: { pending: 'M4', note: 'legend groups' },
  legend_group_order: { pending: 'M4', note: 'legend group order' },
  legend_hidden_cats: { pending: 'M4', note: 'groups hidden at open' },
  fill_mode: { pending: 'M5', note: 'fill / outline only' },
  group_outline: { pending: 'M5', note: 'outline only for some groups' },
  show_map_labels: { pending: 'M5', note: 'label toggle' },
  zoom_col: { pending: 'M5', note: 'zoom column' },
  cross_filter_col: { pending: 'M6', note: 'cross-filter, 2nd click (O3)' },
};
