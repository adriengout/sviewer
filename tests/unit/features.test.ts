import { applyDashboardColors, applyIds, buildFeatureCollection, lerpColor, MAX_RADIUS, MIN_RADIUS, shapePopup, styleFeatures } from '../../src/core/features';
import { readSettings } from '../../src/core/settings';
import { colocated, lines, nested, nulls } from '../fixtures/rows';

describe('buildFeatureCollection', () => {
  test('co-located rows stay separate features', () => {
    const fc = buildFeatureCollection(colocated, readSettings({ geom_col: 'geojson' }));
    expect(fc.features).toHaveLength(20);
  });

  test('GeoJSON mode: geometry parsed, geometry column dropped from properties', () => {
    const fc = buildFeatureCollection(nested, readSettings({ geom_col: 'geojson' }));
    expect(fc.features).toHaveLength(7);
    expect(fc.features[0].geometry).toMatchObject({ type: 'Polygon' });
    expect(fc.features[0].properties).not.toHaveProperty('geojson');
    expect(fc.features[0].properties.name).toBe('Zone');
  });

  test('lines', () => {
    const fc = buildFeatureCollection(lines, readSettings({}));
    expect(fc.features.map(f => (f.geometry as { type: string }).type)).toEqual(Array(10).fill('LineString'));
  });

  test('lat/lon mode: point built as [lon, lat], both columns dropped', () => {
    const fc = buildFeatureCollection(colocated, readSettings({ geom_mode: 'latlon', lat_col: 'lat', lon_col: 'lon' }));
    const f = fc.features[0];
    expect(f.geometry).toEqual({ type: 'Point', coordinates: [colocated[0].lon, colocated[0].lat] });
    expect(f.properties).not.toHaveProperty('lat');
    expect(f.properties).not.toHaveProperty('lon');
  });

  test('lat/lon given as strings are parsed', () => {
    const fc = buildFeatureCollection([{ lat: '48.1', lon: '-1.7' }], readSettings({ geom_mode: 'latlon', lat_col: 'lat', lon_col: 'lon' }));
    expect(fc.features[0].geometry).toEqual({ type: 'Point', coordinates: [-1.7, 48.1] });
  });

  test('rows without usable geometry are skipped', () => {
    const rows = [
      { geojson: null }, { geojson: '' }, { geojson: 'not json' },
      { geojson: { type: 'Point', coordinates: [1, 2] } }, // already an object
    ];
    const fc = buildFeatureCollection(rows, readSettings({}));
    expect(fc.features).toHaveLength(1);
    const latlon = buildFeatureCollection([{ lat: null, lon: 3 }, { lat: 'x', lon: 1 }],
      readSettings({ geom_mode: 'latlon', lat_col: 'lat', lon_col: 'lon' }));
    expect(latlon.features).toHaveLength(0);
  });
});

describe('styleFeatures', () => {
  const fc = buildFeatureCollection(nulls, readSettings({}));

  test('no style setting: same object back', () => {
    expect(styleFeatures(fc, readSettings({}))).toBe(fc);
  });

  test('fixed color', () => {
    const out = styleFeatures(fc, readSettings({ feature_color: { r: 1, g: 2, b: 3, a: 0.5 } }));
    out.features.forEach(f => expect(f.properties._sv_color).toBe('rgba(1,2,3,0.5)'));
  });

  test('color ramp overrides fixed color', () => {
    const out = styleFeatures(fc, readSettings({
      feature_color: { r: 1, g: 2, b: 3, a: 1 }, color_ramp_col: 'value', color_ramp_mode: 'linear',
      color_ramp_low: { r: 0, g: 0, b: 0, a: 1 }, color_ramp_high: { r: 255, g: 255, b: 255, a: 1 },
    }));
    out.features.forEach(f => expect(f.properties._sv_color).not.toBe('rgba(1,2,3,1)'));
    // NULL value counts as 0 = lowest
    const nullValue = out.features.find(f => f.properties.value === null)!;
    expect(nullValue.properties._sv_color).toBe('rgba(0,0,0,1)');
  });

  test('label: copied when present, absent for NULL', () => {
    const out = styleFeatures(fc, readSettings({ label_template: '{{label}}' }));
    expect(out.features[0].properties._label).toBe('label 1');
    const nullLabel = out.features.find(f => f.properties.label === null)!;
    expect(nullLabel.properties).not.toHaveProperty('_label');
  });

  test('radius in [MIN_RADIUS, MAX_RADIUS], integer', () => {
    const out = styleFeatures(fc, readSettings({ size_col: 'value', size_mode: 'linear' }));
    const r = out.features.map(f => f.properties._sv_radius as number);
    r.forEach(v => {
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(MIN_RADIUS);
      expect(v).toBeLessThanOrEqual(MAX_RADIUS);
    });
    expect(Math.max(...r)).toBe(MAX_RADIUS);
    expect(Math.min(...r)).toBe(MIN_RADIUS);
  });

  test('input is not mutated', () => {
    styleFeatures(fc, readSettings({ label_template: '{{label}}', size_col: 'value' }));
    expect(fc.features[0].properties).not.toHaveProperty('_label');
  });
});

test('lerpColor ends', () => {
  const lo = { r: 0, g: 0, b: 0, a: 0 };
  const hi = { r: 200, g: 100, b: 50, a: 1 };
  expect(lerpColor(lo, hi, 0)).toBe('rgba(0,0,0,0)');
  expect(lerpColor(lo, hi, 1)).toBe('rgba(200,100,50,1)');
});

test('5 000 rows: all kept (no row merging, no silent cap)', () => {
  const { big } = jest.requireActual('../fixtures/rows');
  expect(buildFeatureCollection(big, readSettings({})).features).toHaveLength(5000);
});

describe('applyIds (D3)', () => {
  const fc = (rows: Record<string, unknown>[]) =>
    buildFeatureCollection(rows.map(r => ({ geojson: '{"type":"Point","coordinates":[0,0]}', ...r })), readSettings({}));

  test('no id column: unchanged', () => {
    const c = fc([{ id: 1 }]);
    expect(applyIds(c, readSettings({}))).toBe(c);
  });

  test('unique ids: GeoJSON id + hidden _sv_id, column out of the popup', () => {
    const out = applyIds(fc([{ id: 7, name: 'a' }, { id: 'x8', name: 'b' }]), readSettings({ id_col: 'id' }));
    expect(out.features.map(f => [f.id, f.properties])).toEqual([
      [7, { name: 'a', _sv_id: 7 }],
      ['x8', { name: 'b', _sv_id: 'x8' }],
    ]);
  });

  test.each([
    ['repeated', [{ id: 1 }, { id: 1 }]],
    ['missing', [{ id: 1 }, { id: null }]],
    ['1 and "1" collide in OpenLayers', [{ id: 1 }, { id: '1' }]],
  ])('%s values: no GeoJSON id (OpenLayers would drop features), _sv_id kept', (_l, rows) => {
    const out = applyIds(fc(rows), readSettings({ id_col: 'id' }));
    expect(out.features).toHaveLength(rows.length);
    out.features.forEach((f, i) => {
      expect(f).not.toHaveProperty('id');
      expect(f.properties._sv_id).toBe(rows[i].id);
    });
  });

  test('colocated rows all kept, each with its id', () => {
    const out = applyIds(buildFeatureCollection(colocated, readSettings({ id_col: 'id' })), readSettings({ id_col: 'id' }));
    expect(out.features.map(f => f.id)).toEqual(colocated.map(r => r.id));
  });
});

describe('shapePopup (D2)', () => {
  const s = (fd: Record<string, unknown>) => readSettings({ geom_col: 'geojson', ...fd });
  const one = (props: Record<string, unknown>) =>
    buildFeatureCollection([{ geojson: '{"type":"Point","coordinates":[0,0]}', ...props }], s({}));

  test('no popup fields: every column, unchanged', () => {
    const c = one({ a: 1, b: 2 });
    expect(shapePopup(c, s({}))).toBe(c);
  });

  test('chosen fields only, in their order, plus hidden _ properties', () => {
    const c = one({ a: 1, b: 2, c: 3, _sv_color: 'red', _label: 'x' });
    const out = shapePopup(c, s({ columns: ['c', 'a'] }));
    expect(Object.entries(out.features[0].properties)).toEqual([['c', 3], ['a', 1], ['_sv_color', 'red'], ['_label', 'x']]);
  });

  test('renamed field (ad hoc column) keyed by its label; unknown fields skipped', () => {
    const c = one({ 'Commune': 'Rennes', b: 2 });
    const out = shapePopup(c, s({ columns: [{ label: 'Commune', sqlExpression: 'town', expressionType: 'SQL' }, 'missing'] }));
    expect(out.features[0].properties).toEqual({ Commune: 'Rennes' });
  });

  test('labels and styles still read the columns left out of the popup', () => {
    const fd = { columns: ['name'], label_template: '{{site}}', size_col: 'value', id_col: 'id' };
    const settings = s(fd);
    const out = shapePopup(applyIds(styleFeatures(buildFeatureCollection(colocated, settings), settings), settings), settings);
    const p = out.features[0].properties;
    expect(Object.keys(p).filter(k => !k.startsWith('_'))).toEqual([]); // colocated has no 'name'
    expect(p).toMatchObject({ _label: 'site 1', _sv_id: 1 });
    expect(p._sv_radius).toEqual(expect.any(Number));
  });
});

describe('category colours', () => {
  const s = (fd: Record<string, unknown>) => readSettings({ geom_col: 'geojson', ...fd });
  const fc = buildFeatureCollection(colocated, s({}));

  test('category mode: palette colour + _sv_cat on every feature', () => {
    const out = styleFeatures(fc, s({ color_mode: 'category', color_cat_col: 'category' }));
    expect(new Set(out.features.map(f => f.properties._sv_cat))).toEqual(new Set(['A', 'B', 'C', 'D']));
    out.features.forEach(f => expect(f.properties._sv_color).toMatch(/^#[0-9a-f]{6}$/));
  });

  test('no mode, category column set: category (charts saved before the option)', () => {
    const out = styleFeatures(fc, s({ color_cat_col: 'category', color_ramp_col: 'value' }));
    expect(out.features[0].properties).toHaveProperty('_sv_cat');
  });

  test('fixed mode ignores the category and ramp columns', () => {
    const out = styleFeatures(fc, s({ color_mode: 'fixed', color_cat_col: 'category', color_ramp_col: 'value', feature_color: { r: 1, g: 2, b: 3, a: 1 } }));
    out.features.forEach(f => {
      expect(f.properties._sv_color).toBe('rgba(1,2,3,1)');
      expect(f.properties).not.toHaveProperty('_sv_cat');
    });
  });

  test('category mode without its column: fixed colour', () => {
    const out = styleFeatures(fc, s({ color_mode: 'category', feature_color: { r: 1, g: 2, b: 3, a: 1 } }));
    expect(out.features[0].properties._sv_color).toBe('rgba(1,2,3,1)');
  });
});

describe('applyDashboardColors', () => {
  const fc = {
    type: 'FeatureCollection' as const,
    features: ['A', ' B ', 'C'].map(c => ({ type: 'Feature' as const, geometry: {}, properties: { _sv_cat: c, _sv_color: 'auto' } as Record<string, unknown> })),
  };
  test('dashboard colour for categories without their own, labels matched trimmed', () => {
    const out = applyDashboardColors(fc, new Map([['A', '#a'], ['B', '#b'], ['C', '#c']]), new Map([['C', '#own']]));
    expect(out.features.map(f => f.properties._sv_color)).toEqual(['#a', '#b', 'auto']);
  });
  test('nothing to apply: same object back', () => {
    expect(applyDashboardColors(fc, new Map(), new Map())).toBe(fc);
    expect(applyDashboardColors(fc, new Map([['Z', '#z']]), new Map())).toBe(fc);
  });
});

describe('show_map_labels (M5)', () => {
  test('off: no _label, template columns still in the data', () => {
    const s = readSettings({ geom_col: 'geojson', label_template: '{{name}}', show_map_labels: false });
    const fc = styleFeatures(buildFeatureCollection([{ geojson: '{"type":"Point","coordinates":[0,0]}', name: 'x' }], s), s);
    expect(fc.features[0].properties).toEqual({ name: 'x' });
  });
});
