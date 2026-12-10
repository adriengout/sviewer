import { mapData } from '../../src/core/pipeline';
import { readSettings } from '../../src/core/settings';
import { mixed } from '../fixtures/rows';

describe('mapData (M5 processing order)', () => {
  test('no rows: empty collection (clears the map), reason given', () => {
    expect(mapData([], readSettings({}))).toEqual({ fc: { type: 'FeatureCollection', features: [] }, legend: null, empty: { kind: 'noRows' } });
  });

  test('features in draw order; groups in their order in the data, not the draw order', () => {
    const { fc, legend } = mapData(mixed, readSettings({ geom_col: 'geojson', color_cat_col: 'category', legend_group_col: 'kind' }));
    expect(fc!.features[0].properties.id).toBe(9);
    // Data order: site, zone, road (draw order would start with road: id 9)
    expect(legend!.categories!.groups!.map(g => g.key)).toEqual(['site', 'zone', 'road']);
  });

  test('tied categories ranked by first appearance in draw order (as evo)', () => {
    const { legend } = mapData(mixed, readSettings({ geom_col: 'geojson', color_cat_col: 'category' }));
    // Draw order starts 9 (P), 4 (P), 7 (L), 2 (G)
    expect(legend!.categories!.items.map(it => it.key)).toEqual(['P', 'L', 'G']);
  });
});

describe('outline (M5)', () => {
  const run = (fd: Record<string, unknown>) => mapData(mixed, readSettings({ geom_col: 'geojson', ...fd })).fc!.features;
  const type = (f: { geometry: object }) => (f.geometry as { type: string }).type;

  test('outline only: polygons sent as rings, drawn as lines; labels on invisible points inside, without feature id', () => {
    const fs = run({ fill_mode: 'outline', label_template: '{{id}}', id_col: 'id' });
    expect(fs.some(f => type(f) === 'Polygon' || type(f) === 'MultiPolygon')).toBe(false);
    const labelPoints = fs.filter(f => f.properties._sv_radius === 0);
    expect(labelPoints).toHaveLength(4);
    expect(labelPoints.every(f => f.id === undefined && f.properties._label)).toBe(true);
    expect(fs.slice(-4)).toEqual(labelPoints);
    // The rings lose their label; nothing temporary leaks
    expect(fs.every(f => !('_sv_label_at' in f.properties))).toBe(true);
    expect(fs.filter(f => type(f).includes('LineString') && f.properties._sv_id === 4)[0].properties._label).toBeUndefined();
  });

  test('outline for listed groups only (trimmed); no label template: no extra points', () => {
    const fs = run({ fill_mode: 'groups', group_outline: ' zone ', legend_group_col: 'kind' });
    expect(fs).toHaveLength(mixed.length);
    expect(fs.filter(f => f.properties.kind === 'zone').every(f => type(f) === 'LineString')).toBe(true);
    // road 9 is a MultiPolygon, not listed: still filled
    expect(type(fs.find(f => f.properties.id === 9)!)).toBe('MultiPolygon');
  });

  test('legend says which entries are outlined', () => {
    const all = mapData(mixed, readSettings({ geom_col: 'geojson', fill_mode: 'outline', color_cat_col: 'category' })).legend!;
    expect(all.categories!.outline).toBe(true);
    const some = mapData(mixed, readSettings({ geom_col: 'geojson', group_outline: 'zone', color_cat_col: 'category', legend_group_col: 'kind' })).legend!;
    expect(some.categories!.groups!.map(g => [g.key, !!g.outline])).toEqual([['site', false], ['zone', true], ['road', false]]);
  });
});

describe('why the map is empty (M5)', () => {
  const geo = (g: unknown) => ({ geojson: g });
  test('lat/lon without both columns: no column chosen', () => {
    expect(mapData([{ a: 1 }], readSettings({ geom_mode: 'latlon', lat_col: 'lat' })).empty).toEqual({ kind: 'noColumn' });
  });
  test('column blank on every row', () => {
    expect(mapData([geo(null), geo(' '), {}], readSettings({})).empty).toEqual({ kind: 'allBlank', col: 'geojson', rows: 3 });
  });
  test('unusable geometries counted apart from blank ones', () => {
    const rows = [geo('not json'), geo('123'), geo('{"coordinates":[0,0]}'), geo(null)];
    expect(mapData(rows, readSettings({})).empty).toEqual({ kind: 'invalid', col: 'geojson', invalid: 3, blank: 1, latlon: false });
    expect(mapData([{ lat: 'x', lon: 1 }], readSettings({ geom_mode: 'latlon', lat_col: 'lat', lon_col: 'lon' })).empty)
      .toEqual({ kind: 'invalid', col: 'lat / lon', invalid: 1, blank: 0, latlon: true });
  });
  test('one usable row: no reason; bad rows skipped', () => {
    const { fc, empty } = mapData([geo('{"type":"Point","coordinates":[0,0]}'), geo('123')], readSettings({}));
    expect(empty).toBeNull();
    expect(fc.features).toHaveLength(1);
  });
});
