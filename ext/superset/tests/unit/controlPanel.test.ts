import { LANGS, translator } from '../../src/i18n';
import { makeControlPanel } from '../../src/superset/controlPanel';

interface Ctl { name: string; config: { renderTrigger?: boolean; label?: string; description?: string; choices?: string[][] } }
type Row = (Ctl | string | null)[];
interface Section { label: string; controlSetRows: Row[] }

const sections = (lang = 'en' as const) =>
  makeControlPanel(translator(lang)).controlPanelSections as unknown as Section[];

const custom = (s: Section) => s.controlSetRows.flat().filter((c): c is Ctl => !!c && typeof c === 'object');

/** Superset's rule (ControlPanelsContainer): Data unless every custom control is a render trigger. */
const tabOf = (s: Section) =>
  s.controlSetRows.flat().some(c => typeof c === 'string') || custom(s).some(c => !c.config.renderTrigger)
    ? 'data' : 'customize';

test('two tabs: query sections in Data, display sections in Customize', () => {
  expect(sections().map(s => [s.label, tabOf(s)])).toEqual([
    ['Query', 'data'],
    ['Columns', 'data'],
    ['Popup', 'data'],
    ['Styling columns', 'data'],
    ['Symbology', 'customize'],
    ['Legend', 'customize'],
    ['Map', 'customize'],
  ]);
});

test('controls that change the query are never render triggers', () => {
  const queryControls = /_col$|^sort_|^geom_mode$/;
  for (const s of sections()) {
    for (const c of custom(s)) {
      if (queryControls.test(c.name)) expect({ name: c.name, renderTrigger: c.config.renderTrigger }).toEqual({ name: c.name, renderTrigger: false });
    }
  }
});

test('control names unchanged (saved charts depend on them)', () => {
  const names = sections().flatMap(s => s.controlSetRows.flat()).map(c => (typeof c === 'string' ? c : c?.name)).filter(Boolean);
  expect(names.sort()).toEqual([
    'adhoc_filters', 'auto_zoom', 'color_cat_col', 'color_cat_colors', 'color_mode', 'color_ramp_col', 'color_ramp_high', 'color_ramp_low', 'color_ramp_mode', 'color_ramp_palette', 'columns', 'cross_filter_col',
    'feature_color', 'fill_mode', 'geom_col', 'geom_mode', 'group_outline', 'id_col', 'label_template', 'lat_col', 'legend_group_col', 'legend_group_order', 'legend_hidden_cats', 'legend_title', 'legend_toggle', 'lon_col', 'random_sample', 'row_limit', 'show_legend', 'show_map_labels',
    'size_col', 'size_mode', 'sort_col', 'sort_desc', 'sviewer_url', 'zoom_col',
  ]);
});

test.each(LANGS)('%s: every section, label, description and choice is translated', lang => {
  for (const s of sections(lang as 'en')) {
    expect(s.label).toMatch(/\S/);
    for (const c of custom(s)) {
      expect(c.config.label).toMatch(/\S/);
      if ('description' in c.config) expect(c.config.description).toMatch(/\S/);
      (c.config.choices || []).forEach(([, text]) => expect(text).toMatch(/\S/));
    }
  }
});

test('French and English panels differ (strings really come from the dictionary)', () => {
  expect(sections('fr' as 'en').map(s => s.label)).not.toEqual(sections().map(s => s.label));
});

test('geometry controls follow the geometry mode; group column shown for legend or fill groups (M5)', () => {
  const ctl = (name: string) => sections().flatMap(custom).find(c => c.name === name) as Ctl & { config: { visibility: (p: unknown) => boolean } };
  const state = (values: Record<string, unknown>) => ({ controls: Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { value: v }])) });
  expect(ctl('geom_col').config.visibility(state({}))).toBe(true);
  expect(ctl('lat_col').config.visibility(state({}))).toBe(false);
  expect(ctl('geom_col').config.visibility(state({ geom_mode: 'latlon' }))).toBe(false);
  expect(ctl('lon_col').config.visibility(state({ geom_mode: 'latlon' }))).toBe(true);
  expect(ctl('legend_group_col').config.visibility(state({ color_mode: 'ramp', fill_mode: 'groups' }))).toBe(true);
  expect(ctl('legend_group_col').config.visibility(state({ color_mode: 'ramp', group_outline: 'a' }))).toBe(true);
  expect(ctl('legend_group_col').config.visibility(state({ color_mode: 'ramp' }))).toBe(false);
});
