/**
 * Geometry helpers for drawing (as evo).
 *
 * Pure: no React, no Superset import.
 */

import { Feature } from './features';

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
