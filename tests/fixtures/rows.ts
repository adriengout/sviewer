/**
 * Query-result fixtures: the same edge cases as dev/fixtures/fixtures.sql,
 * as Superset returns them (one object per row, geometry as GeoJSON text).
 * Deterministic.
 */

import { Row } from '../../src/core/features';

const point = (lon: number, lat: number) =>
  JSON.stringify({ type: 'Point', coordinates: [lon, lat] });

const box = (x1: number, y1: number, x2: number, y2: number) =>
  JSON.stringify({ type: 'Polygon', coordinates: [[[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]] });

const line = (coords: [number, number][]) => JSON.stringify({ type: 'LineString', coordinates: coords });

/**
 * Points, lines and polygons of several sizes, shuffled; categories tie in
 * count across types (draw order decides the rank of tied categories).
 */
export const mixed: Row[] = [
  { id: 1, kind: 'site', category: 'P', value: 1, geojson: point(-1.70, 48.10) },
  { id: 2, kind: 'zone', category: 'G', value: 2, geojson: box(-1.72, 48.09, -1.71, 48.10) },
  { id: 3, kind: 'road', category: 'L', value: 3, geojson: line([[-1.75, 48.05], [-1.60, 48.15]]) },
  { id: 4, kind: 'zone', category: 'P', value: 4, geojson: box(-1.80, 48.00, -1.50, 48.20) },
  { id: 5, kind: 'site', category: 'L', value: 5, geojson: point(-1.65, 48.12) },
  { id: 6, kind: 'road', category: 'G', value: 6, geojson: line([[-1.70, 48.08], [-1.68, 48.11]]) },
  { id: 7, kind: 'zone', category: 'L', value: 7, geojson: box(-1.74, 48.06, -1.62, 48.14) },
  { id: 8, kind: 'site', category: 'G', value: 8, geojson: point(-1.66, 48.09) },
  { id: 9, kind: 'road', category: 'P', value: 9,
    geojson: JSON.stringify({ type: 'MultiPolygon', coordinates: [[[[-1.9, 47.9], [-1.4, 47.9], [-1.4, 48.3], [-1.9, 48.3], [-1.9, 47.9]]]] }) },
];

/** 5 sites x 4 rows on identical coordinates. */
export const colocated: Row[] = [];
for (let s = 1; s <= 5; s++) {
  for (let r = 1; r <= 4; r++) {
    const lon = -1.70 + s * 0.02;
    const lat = 48.10 + s * 0.01;
    colocated.push({
      id: colocated.length + 1, site: `site ${s}`, category: 'ABCD'[r - 1],
      value: s * 10 + r, geojson: point(lon, lat), lat, lon,
    });
  }
}

/** 1 large zone, then 6 small parcels inside it. */
export const nested: Row[] = [
  { id: 1, kind: 'zone', name: 'Zone', value: 100, geojson: box(-1.75, 48.05, -1.60, 48.15) },
  ...[1, 2, 3, 4, 5, 6].map(i => ({
    id: 1 + i, kind: 'parcel', name: `Parcel ${i}`, value: i * 7,
    geojson: box(-1.74 + (i - 1) * 0.022, 48.09, -1.73 + (i - 1) * 0.022, 48.10),
  })),
];

/** 10 linestrings. */
export const lines: Row[] = Array.from({ length: 10 }, (_, k) => {
  const i = k + 1;
  return {
    id: i, name: `route ${i}`, category: ['road', 'rail', 'river'][(1 + i % 3) - 1],
    value: i * 1.5,
    geojson: JSON.stringify({ type: 'LineString', coordinates: [
      [-1.80, 48.00 + i * 0.01], [-1.70, 48.02 + i * 0.01], [-1.60, 48.00 + i * 0.012]] }),
  };
});

/** 18 categories, 2 points each. */
export const manyCategories: Row[] = [];
for (let c = 1; c <= 18; c++) {
  for (let k = 0; k <= 1; k++) {
    manyCategories.push({
      id: manyCategories.length + 1, category: `cat ${String(c).padStart(2, '0')}`,
      value: c * 3 + k, geojson: point(-1.78 + c * 0.01, 48.20 + k * 0.01),
    });
  }
}

/** NULL and empty category / label / value. */
export const nulls: Row[] = Array.from({ length: 12 }, (_, k) => {
  const i = k + 1;
  return {
    id: i,
    category: [null, '', 'X', 'Y'][i % 4],
    label: i % 3 === 0 ? null : `label ${i}`,
    value: i % 5 === 0 ? null : i * 2,
    geojson: point(-1.65 + i * 0.008, 48.25),
  };
});

/** 48 ordinary values (10..57) + 2 extremes (5000, -800). */
export const outliers: Row[] = Array.from({ length: 50 }, (_, k) => {
  const i = k + 1;
  const value = i === 49 ? 5000 : i === 50 ? -800 : 9 + i;
  return { id: i, name: `p${i}`, value, geojson: point(-1.70 + (i % 10) * 0.01, 48.30 + Math.floor(i / 10) * 0.01) };
});

/** 5 000-point grid. */
export const big: Row[] = [];
for (let x = 0; x < 100; x++) {
  for (let y = 0; y < 50; y++) {
    big.push({ id: big.length + 1, category: `c${x % 5}`, value: (x * y) % 97,
      geojson: point(-1.90 + x * 0.004, 47.95 + y * 0.004) });
  }
}
