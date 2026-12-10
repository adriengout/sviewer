import { sortForDrawing } from '../../src/core/geometry';
import { buildFeatureCollection } from '../../src/core/features';
import { readSettings } from '../../src/core/settings';
import { mixed } from '../fixtures/rows';

describe('sortForDrawing (M5)', () => {
  const fc = buildFeatureCollection(mixed, readSettings({ geom_col: 'geojson' }));
  const ids = (fs: typeof fc.features) => fs.map(f => f.properties.id);

  test('polygons largest first, then lines, then points; stable within a type', () => {
    // 9: MultiPolygon (largest), 4, 7, 2: boxes by area; 3, 6 lines; 1, 5, 8 points
    expect(ids(sortForDrawing(fc.features))).toEqual([9, 4, 7, 2, 3, 6, 1, 5, 8]);
  });

  test('new array, input untouched', () => {
    const before = ids(fc.features);
    expect(sortForDrawing(fc.features)).not.toBe(fc.features);
    expect(ids(fc.features)).toEqual(before);
  });
});
