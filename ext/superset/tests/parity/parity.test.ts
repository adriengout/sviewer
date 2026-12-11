/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://superset.example/explore/"}
 *
 * Parity (DECISIONS.md §2c, U1): the dynamic bundle (dist/, Superset 4.x/5.x) and the
 * package entry (esm/, built in Superset 6.1+) are the same plugin. Same
 * transformProps and buildQuery output on every fixture, same control panel,
 * same metadata: a chart reads the same before and after the 5 → 6 switch.
 *
 * Compares the BUILT outputs. Run with `npm run test:parity` (builds both first).
 */

import * as fs from 'fs';
import * as path from 'path';
import * as rows from '../fixtures/rows';
import { configOf, fetch404, loadBundle, PAGE_HREF, PluginConfig, toCamel } from '../support/bundle';

// The package entry's @superset-ui/core is the same stub as the bundle's
jest.mock('@superset-ui/core', () => jest.requireActual('../support/bundle').coreStub());

const ROOT = path.resolve(__dirname, '..', '..');

function packagePlugin(): PluginConfig {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const SviewerChartPlugin = require(path.join(ROOT, 'esm', 'entries', 'package.js')).default;
  return configOf(new SviewerChartPlugin().configure({ key: 'sviewer_map' }));
}

let dynamic: PluginConfig;
let pkg: PluginConfig;
beforeAll(() => {
  // Same UI language as the bundle's stubbed page (French, from the browser)
  Object.defineProperty(window.navigator, 'language', { value: 'fr', configurable: true });
  // Same fetch as the bundle's page: no sViewer found (jsdom has no fetch)
  (window as unknown as { fetch: unknown }).fetch = fetch404;
  dynamic = loadBundle(fs.readFileSync(path.join(ROOT, 'dist', 'superset-plugin-chart-sviewer.js'), 'utf8'));
  pkg = packagePlugin();
});

test('both run on the same page', () => {
  expect(window.location.href).toBe(PAGE_HREF);
});

test('same chart key', () => {
  expect(pkg.key).toBe(dynamic.key);
});

/** Functions and class instances out; what Superset stores or renders in. */
function plain(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value, (_k, v) => {
    if (typeof v === 'function') return '[function]';
    if (v instanceof URLSearchParams || (v && v.constructor?.name === 'URLSearchParams')) return String(v);
    return v;
  }));
}

test('same metadata', () => {
  expect(plain(pkg.metadata)).toEqual(plain(dynamic.metadata));
});

test('same control panel (names, types, defaults, labels, choices)', () => {
  expect(plain(pkg.controlPanel)).toEqual(plain(dynamic.controlPanel));
});

test('same column choices offered by the column pickers', () => {
  const state = { datasource: { columns: [{ column_name: 'geom' }, { column_name: 'v', verbose_name: 'Value' }] } };
  const pickers = (p: PluginConfig) =>
    (p.controlPanel.controlPanelSections as { controlSetRows: unknown[][] }[])
      .flatMap(s => s.controlSetRows.flat())
      .filter((c): c is { name: string; config: { mapStateToProps?: (s: unknown) => unknown } } =>
        !!c && typeof c === 'object' && 'config' in (c as object))
      .filter(c => c.config.mapStateToProps)
      .map(c => [c.name, plain(c.config.mapStateToProps!(state))]);
  expect(pickers(pkg)).toEqual(pickers(dynamic));
});

const settings: Record<string, Record<string, unknown>> = {
  'GeoJSON, defaults': { geom_col: 'geojson' },
  'lat/lon': { geom_mode: 'latlon', lat_col: 'lat', lon_col: 'lon' },
  'size + ramp + label + sort': {
    geom_col: 'geojson', size_col: 'value', size_mode: 'log', color_ramp_col: 'value',
    color_ramp_mode: 'rank', label_template: '{{name}} ({{ value }})', sort_col: 'value', sort_desc: false, auto_zoom: true,
  },
  'sViewer URL with parameters': { geom_col: 'geojson', sviewer_url: 'https://h.example/sviewer/?x=1&layers=a:b&title=T' },
  'relative sViewer URL': { geom_col: 'geojson', sviewer_url: '/sviewer/' },
  'not a URL': { geom_col: 'geojson', sviewer_url: 'not a url' },
  'id column + random sample': { geom_col: 'geojson', id_col: 'id', random_sample: true },
  'gradient palette': { geom_col: 'geojson', color_ramp_col: 'value', color_ramp_palette: 'ylorrd' },
  'category colours': { geom_col: 'geojson', color_mode: 'category', color_cat_col: 'category', color_cat_colors: '{"B":"#123456"}' },
  'popup fields': { geom_col: 'geojson', columns: ['value', { label: 'N', sqlExpression: 'name', expressionType: 'SQL' }] },
};

const fixtures = Object.entries(rows).filter(([name]) => name !== 'big');

describe.each(Object.entries(settings))('%s', (_label, fd) => {
  test('same query', () => {
    const formData = { row_limit: 2000, ...fd };
    expect(plain(pkg.buildQuery(formData))).toEqual(plain(dynamic.buildQuery(formData)));
  });

  test.each([...fixtures, ['no rows', []], ['query error', undefined]] as [string, unknown][])(
    '%s: same chart props', (_name, data) => {
      const chartProps = () => ({
        width: 800, height: 500, hooks: {}, rawFormData: { slice_name: 'Chart' },
        formData: toCamel({ row_limit: 2000, ...fd }),
        queriesData: [data === undefined ? { error: 'boom' } : { data: JSON.parse(JSON.stringify(data)) }],
      });
      expect(plain(pkg.transformProps(chartProps()))).toEqual(plain(dynamic.transformProps(chartProps())));
    });
});
