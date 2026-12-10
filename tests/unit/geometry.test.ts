import { interiorPoint, polygonOutline, sortForDrawing } from '../../src/core/geometry';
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

describe('outline geometry (M5)', () => {
  const square = [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]];
  const hole = [[1, 1], [3, 1], [3, 3], [1, 3], [1, 1]];

  test('polygonOutline: one ring = LineString, several = MultiLineString, others = null', () => {
    expect(polygonOutline({ type: 'Polygon', coordinates: [square] })).toEqual({ type: 'LineString', coordinates: square });
    expect(polygonOutline({ type: 'Polygon', coordinates: [square, hole] })).toEqual({ type: 'MultiLineString', coordinates: [square, hole] });
    expect(polygonOutline({ type: 'MultiPolygon', coordinates: [[square], [hole]] })).toEqual({ type: 'MultiLineString', coordinates: [square, hole] });
    expect(polygonOutline({ type: 'Point', coordinates: [0, 0] })).toBeNull();
    expect(polygonOutline({ type: 'Polygon', coordinates: [] })).toBeNull();
  });

  test('interiorPoint: inside, off the hole, in the largest part', () => {
    expect(interiorPoint({ type: 'Polygon', coordinates: [square] })).toEqual([2, 2]);
    // Hole across the middle line: widest span is beside it
    const p = interiorPoint({ type: 'Polygon', coordinates: [square, [[0.5, 1], [3, 1], [3, 3], [0.5, 3], [0.5, 1]]] })!;
    expect(p[0]).toBeGreaterThan(3);
    const big = [[10, 10], [20, 10], [20, 20], [10, 20], [10, 10]];
    expect(interiorPoint({ type: 'MultiPolygon', coordinates: [[square], [big]] })).toEqual([15, 15]);
    expect(interiorPoint({ type: 'LineString', coordinates: square })).toBeNull();
  });
});
