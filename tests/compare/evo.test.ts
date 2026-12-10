/**
 * @jest-environment node
 *
 * L2 baseline (PLAN §7 M0e): where evo and ours share a setting with the same
 * meaning, they must show the same map and run the same query. Every later
 * milestone keeps this green and adds its golden cases (PLAN §8).
 *
 * Run with `npm run test:evo` (needs the `evo` remote fetched).
 */

import * as rows from '../fixtures/rows';
import { EVO_CONTROLS } from '../../migrate/ledger';
import { controlNames } from '../support/bundle';
import { evo, evoBundle, ourBundle, ours } from './harness';

const fixtures = Object.entries(rows).filter(([name]) => name !== 'big');

/** 0.1 settings evo kept unchanged. */
const shared: Record<string, Record<string, unknown>> = {
  'GeoJSON column': { geom_mode: 'geojson', geom_col: 'geojson' },
  'lat/lon columns': { geom_mode: 'latlon', lat_col: 'lat', lon_col: 'lon' },
  'size + ramp, sqrt': { geom_col: 'geojson', size_col: 'value', color_ramp_col: 'value' },
  'size + ramp, other modes': {
    geom_col: 'geojson', size_col: 'value', size_mode: 'quantile',
    color_ramp_col: 'value', color_ramp_mode: 'jenks',
    color_ramp_low: { r: 10, g: 20, b: 30, a: 1 }, color_ramp_high: { r: 200, g: 100, b: 0, a: 0.5 },
  },
  'fixed colour': { geom_col: 'geojson', feature_color: { r: 200, g: 0, b: 0, a: 0.8 } },
  'sort ascending': { geom_col: 'geojson', sort_col: 'value', sort_desc: false },
};

test('evo bundle registers its own chart type', () => {
  expect(evoBundle().key).toBe('sviewer_map_evo');
});

describe.each(Object.entries(shared))('shared setting: %s', (_label, fd) => {
  test.each(fixtures)('%s: same features and query', (_name, data) => {
    expect(ours(fd, data)).toEqual(evo(fd, data));
  });
});

// D4: 0.1 label_col became evo's label_template. The label-template rule
// relies on this equivalence: label_col = c  <=>  label_template = "{{c}}".
test.each(fixtures)('%s: label_col c shows what label_template "{{c}}" shows', (_name, data) => {
  const base = { geom_col: 'geojson' };
  const a = ours({ ...base, label_col: 'name' }, data);
  const b = evo({ ...base, label_template: '{{name}}' }, data);
  expect(a.features).toEqual(b.features);
});

// The migration ledger lists evo's settings by hand: it must match evo's panel
test('migrate/ledger.ts EVO_CONTROLS = the controls of evo\'s panel', () => {
  expect(controlNames(evoBundle().controlPanel)).toEqual(EVO_CONTROLS);
});

// Intended difference D3: evo sends metrics [] (Superset then groups by every
// selected column and merges identical rows); ours sends none (raw records).
test('D3: evo groups rows, ours asks for raw records', () => {
  const fd = { geom_col: 'geojson', row_limit: 10 };
  expect(evoBundle().buildQuery(fd).queries[0].metrics).toEqual([]);
  expect(ourBundle().buildQuery(fd).queries[0].metrics).toBeUndefined();
});
