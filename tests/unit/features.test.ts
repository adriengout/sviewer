import { buildFeatureCollection, lerpColor, MAX_RADIUS, MIN_RADIUS, styleFeatures } from '../../src/core/features';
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
    const out = styleFeatures(fc, readSettings({ label_col: 'label' }));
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
    styleFeatures(fc, readSettings({ label_col: 'label', size_col: 'value' }));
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
