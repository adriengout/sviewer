/**
 * @jest-environment node
 *
 * Golden migration tests (PLAN §8, test 2): an evo chart, migrated by the
 * rules, shows on our plugin what it showed on evo's.
 *
 *   ours(migrate(evoFormData)) = evo(evoFormData)
 *
 * Each rule adds its cases here. Intended differences, if any, are listed per
 * case with the reason.
 */

import * as rows from '../fixtures/rows';
import { migrate } from '../../migrate/migrate';
import { evo, ours, Seen, v01 } from './harness';
import { sortForDrawing } from '../../src/core/geometry';
import { Feature } from '../../src/core/features';

const fixtures = Object.entries(rows).filter(([name]) => name !== 'big');

/** Saved evo charts (form data as Superset stores it). */
const evoCharts: Record<string, Record<string, unknown>> = {
  'viz-type: GeoJSON chart': { viz_type: 'sviewer_map_evo', geom_mode: 'geojson', geom_col: 'geojson' },
  'viz-type: lat/lon chart, sorted': {
    viz_type: 'sviewer_map_evo', geom_mode: 'latlon', lat_col: 'lat', lon_col: 'lon', sort_col: 'value', sort_desc: true,
  },
  'id column (D3)': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', id_col: 'id', size_col: 'id' },
  'id column, lat/lon': { viz_type: 'sviewer_map_evo', geom_mode: 'latlon', lat_col: 'lat', lon_col: 'lon', id_col: 'id' },
  'random sample (O2)': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', random_sample: true },
  'random sample ignored with a sort column': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', random_sample: true, sort_col: 'value' },
  'popup fields (D2)': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', columns: ['value', 'name'], label_template: '{{id}}' },
  'popup fields, renamed (ad hoc) + id': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', id_col: 'id',
    columns: [{ label: 'Nom', sqlExpression: 'name', expressionType: 'SQL' }, 'category'],
  },
  'category colours (M2)': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_mode: 'category', color_cat_col: 'category' },
  'category, no mode saved': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_cat_col: 'category', color_ramp_col: 'value' },
  'category, many values': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_mode: 'category', color_cat_col: 'value' },
  'fixed mode with columns set': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_mode: 'fixed', color_cat_col: 'category', color_ramp_col: 'value',
    feature_color: { r: 9, g: 8, b: 7, a: 1 },
  },
  'ramp mode with a category column set': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_mode: 'ramp', color_cat_col: 'category', color_ramp_col: 'value' },
  'ramp-palette: viridis': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_mode: 'ramp', color_ramp_col: 'value', ramp_palette: 'viridis' },
  'ramp-palette: rdylgn, rank': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_ramp_col: 'value', color_ramp_mode: 'rank', ramp_palette: 'rdylgn' },
  'ramp-palette: custom': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_ramp_col: 'value', ramp_palette: 'custom',
    color_ramp_low: { r: 1, g: 2, b: 3, a: 1 }, color_ramp_high: { r: 200, g: 100, b: 50, a: 1 },
  },
  'cat-colors: JSON from the picker': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_mode: 'category', color_cat_col: 'category',
    cat_colors: '{"A":"#000000","C":"#ffffff"}',
  },
  'cat-colors: typed pairs, padded value': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_cat_col: 'kind', cat_colors: 'zone:#111111; parcel :#222222',
  },
  'legend: categories + others, renamed title': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_cat_col: 'value', legend_color_label: 'Valeur', cat_colors: '{"11":"#000000"}',
  },
  'legend: gradient, palette': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_ramp_col: 'value', ramp_palette: 'blues' },
  'groups (M4)': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_mode: 'category', color_cat_col: 'category', legend_group_col: 'kind' },
  'groups, listed first, colours set': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_cat_col: 'value', legend_group_col: 'category',
    legend_group_order: 'Y; river, nowhere', cat_colors: '{"7":"#000000"}',
  },
  'group column in gradient mode: ignored': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_mode: 'ramp', color_ramp_col: 'value', legend_group_col: 'category',
  },
  'hidden at open: categories and a group (M4)': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_cat_col: 'category', legend_group_col: 'kind',
    legend_hidden_cats: 'B; parcel , road',
  },
  'hidden at open, no groups, padded names': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_cat_col: 'category', legend_hidden_cats: ' A ;X;river',
  },
  'hidden at open: every category named (none hidden)': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_cat_col: 'category', legend_hidden_cats: 'A;B;C;D;X;Y;road;rail;river',
  },
  'hidden at open without check boxes: ignored': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_cat_col: 'category', legend_toggle: false, legend_hidden_cats: 'A',
  },
  'labels off, template kept (M5)': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', label_template: '{{name}}', show_map_labels: false },
  'outline only, labelled (M5)': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', fill_mode: 'outline', label_template: '{{name}} {{id}}', color_cat_col: 'category', id_col: 'id' },
  'outline for listed groups, grouped legend': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', fill_mode: 'groups', group_outline: 'zone; road ', legend_group_col: 'kind',
    color_cat_col: 'category', label_template: '{{kind}}', columns: ['name'],
  },
  'outline groups, mode not saved (older evo), gradient': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', group_outline: 'zone', legend_group_col: 'kind', color_ramp_col: 'value', color_mode: 'ramp',
  },
  'zoom column (M5)': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', zoom_col: 'value', columns: ['name'] },
  'zoom column, outlined labels copy the flag': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', zoom_col: 'id', fill_mode: 'outline', label_template: '{{kind}}',
  },
  'cross-filter column, all fields (M6)': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', cross_filter_col: 'category', size_col: 'value' },
  'cross-filter column left out of the popup: hidden': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', cross_filter_col: 'kind', columns: ['name'], color_cat_col: 'category',
  },
  'cross-filter on the id column': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', cross_filter_col: 'id', id_col: 'id', columns: ['name'] },
  'legend off': { viz_type: 'sviewer_map_evo', geom_col: 'geojson', color_cat_col: 'category', show_legend: false },
  'viz-type: size + gradient': {
    viz_type: 'sviewer_map_evo', geom_col: 'geojson', size_col: 'value', size_mode: 'linear',
    color_ramp_col: 'value', color_ramp_mode: 'quantile',
  },
};

/**
 * Intended difference (M6): the hidden cross-filter copy is `_sv_h_<col>`
 * (sViewer-reserved `_sv_` prefix), evo's `_h_<col>`. Never saved: GeoJSON
 * sent to the map only.
 */
const ourHiddenKeys = (seen: Seen): Seen => ({
  ...seen,
  features: seen.features.map(f => ({
    ...f,
    properties: Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k.startsWith('_h_') ? `_sv${k}` : k, v])),
  })),
});

describe.each(Object.entries(evoCharts))('%s', (_label, fd) => {
  test('becomes a sviewer_map chart', () => {
    expect(migrate(fd).formData.viz_type).toBe('sviewer_map');
  });

  test.each(fixtures)('%s: same map and query as on evo', (_name, data) => {
    expect(ours(migrate(fd).formData, data)).toEqual(ourHiddenKeys(evo(fd, data)));
  });
});

/** Saved 0.1 charts (viz_type sviewer_map, our plugin before M1). */
const v01Charts: Record<string, Record<string, unknown>> = {
  'label-template: label column': { viz_type: 'sviewer_map', geom_col: 'geojson', label_col: 'name' },
  'label-template: label column, lat/lon, styled': {
    viz_type: 'sviewer_map', geom_mode: 'latlon', lat_col: 'lat', lon_col: 'lon', label_col: 'name',
    size_col: 'value', color_ramp_col: 'value', sort_col: 'value',
  },
  'no label': { viz_type: 'sviewer_map', geom_col: 'geojson', size_col: 'value' },
};

/**
 * Intended difference: 0.1 drew features in query order; now small ones are
 * drawn on top (M5 draw order, as evo). Expected = 0.1's map in draw order.
 */
const inDrawOrder = (seen: Seen): Seen =>
  ({ ...seen, features: sortForDrawing(seen.features as Feature[]) as Seen['features'] });

describe.each(Object.entries(v01Charts))('0.1 chart, %s', (_label, fd) => {
  test.each(fixtures)('%s: same map and query as on 0.1, in draw order', (_name, data) => {
    expect(ours(migrate(fd).formData, data)).toEqual(inDrawOrder(v01(fd, data)));
  });
});
