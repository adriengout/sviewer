/**
 * Geometry helpers for drawing (as evo).
 *
 * Pure: no React, no Superset import.
 */

import { Feature } from './features';

/**
 * "Outline only": sViewer always fills polygons, so their rings are sent as
 * lines. null for anything but a (multi)polygon.
 */
export function polygonOutline(geometry: object): object | null {
  const g = geometry as { type?: string; coordinates?: unknown };
  let rings: unknown[] | null = null;
  if (g.type === 'Polygon' && Array.isArray(g.coordinates)) rings = g.coordinates;
  else if (g.type === 'MultiPolygon' && Array.isArray(g.coordinates)) {
    rings = ([] as unknown[]).concat(...(g.coordinates as unknown[][]));
  }
  if (!rings || !rings.length) return null;
  return rings.length === 1
    ? { type: 'LineString', coordinates: rings[0] }
    : { type: 'MultiLineString', coordinates: rings };
}

/**
 * A point inside the polygon (inside its largest part): middle of the widest
 * span of the horizontal line through the middle of its bounding box. Where
 * an outlined polygon's label goes.
 */
export function interiorPoint(geometry: object): [number, number] | null {
  const g = geometry as { type?: string; coordinates?: unknown };
  let polygons: number[][][][] = [];
  if (g.type === 'Polygon' && Array.isArray(g.coordinates)) polygons = [g.coordinates as number[][][]];
  else if (g.type === 'MultiPolygon' && Array.isArray(g.coordinates)) polygons = g.coordinates as number[][][][];
  let best: { rings: number[][][]; area: number; minY: number; maxY: number } | null = null;
  for (const rings of polygons) {
    const outer = rings && rings[0];
    if (!Array.isArray(outer) || !outer.length) continue;
    let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
    for (const [x, y] of outer) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const area = (maxX - minX) * (maxY - minY);
    if (!best || area > best.area) best = { rings, area, minY, maxY };
  }
  if (!best) return null;
  const { rings, minY, maxY } = best;
  const y = (minY + maxY) / 2;
  const cuts: number[] = [];
  rings.forEach(ring => {
    for (let i = 0; i + 1 < ring.length; i++) {
      const [x1, y1] = ring[i];
      const [x2, y2] = ring[i + 1];
      if ((y1 > y) !== (y2 > y)) cuts.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
    }
  });
  cuts.sort((a, b) => a - b);
  let at: [number, number] | null = null;
  let width = -1;
  for (let i = 0; i + 1 < cuts.length; i += 2) {
    if (cuts[i + 1] - cuts[i] > width) {
      width = cuts[i + 1] - cuts[i];
      at = [(cuts[i] + cuts[i + 1]) / 2, y];
    }
  }
  return at || [rings[0][0][0], rings[0][0][1]];
}

/** 0 polygons, 1 lines (and anything else), 2 points. */
function drawRank(geometry: object): number {
  const type = (geometry as { type?: string }).type || '';
  if (type === 'Polygon' || type === 'MultiPolygon') return 0;
  if (type === 'Point' || type === 'MultiPoint') return 2;
  return 1;
}

/** Bounding box area: enough to rank polygons. */
function bboxArea(geometry: object): number {
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  const walk = (c: unknown): void => {
    if (!Array.isArray(c)) return;
    if (typeof c[0] === 'number') {
      const x = c[0] as number;
      const y = c[1] as number;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      return;
    }
    c.forEach(walk);
  };
  walk((geometry as { coordinates?: unknown }).coordinates);
  return maxX >= minX && maxY >= minY ? (maxX - minX) * (maxY - minY) : 0;
}

/**
 * Small features on top: polygons largest first, then lines, then points.
 * Stable. sViewer draws in this order, so a small parcel stays clickable
 * over the large zone around it.
 */
export function sortForDrawing(features: Feature[]): Feature[] {
  return features
    .map((f, i) => {
      const rank = drawRank(f.geometry);
      return { f, i, rank, area: rank === 0 ? bboxArea(f.geometry) : 0 };
    })
    .sort((a, b) => a.rank - b.rank || b.area - a.area || a.i - b.i)
    .map(k => k.f);
}
