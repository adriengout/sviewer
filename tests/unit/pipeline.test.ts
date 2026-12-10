import { mapData } from '../../src/core/pipeline';
import { readSettings } from '../../src/core/settings';
import { mixed } from '../fixtures/rows';

describe('mapData (M5 processing order)', () => {
  test('no rows: nothing', () => {
    expect(mapData([], readSettings({}))).toEqual({ fc: null, legend: null });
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
