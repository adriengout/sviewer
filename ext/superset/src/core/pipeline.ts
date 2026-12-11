/**
 * Query rows → what the map and the legend show, in evo's processing order:
 *
 *   rows → features → (groups' order of appearance) → outlines →
 *   draw order → style → ids → legend → outline labels → popup fields
 *
 * Pure: no React, no Superset import.
 */

import {
  applyIds, buildFeatures, FeatureCollection, outlinePolygons, placeOutlineLabels, Row, shapePopup, styleFeatures,
} from './features';
import { sortForDrawing } from './geometry';
import { buildLegend, groupsInOrder, LegendData } from './legend';
import { SviewerSettings } from './settings';

/**
 * Why nothing can be drawn (as evo), for a message: no row, no geometry
 * column chosen, the column blank on every row, or no usable geometry.
 */
export type EmptyReason =
  | { kind: 'noRows' }
  | { kind: 'noColumn' }
  | { kind: 'allBlank'; col: string; rows: number }
  | { kind: 'invalid'; col: string; invalid: number; blank: number; latlon: boolean };

export interface MapData {
  /** Features as sent to sViewer (empty: clears the map). */
  fc: FeatureCollection;
  legend: LegendData | null;
  /** null when there is something to draw. */
  empty: EmptyReason | null;
}

const NOTHING: FeatureCollection = { type: 'FeatureCollection', features: [] };

export function mapData(rows: Row[], s: SviewerSettings): MapData {
  if (rows.length === 0) return { fc: NOTHING, legend: null, empty: { kind: 'noRows' } };
  const latlon = s.geomMode === 'latlon';
  if (latlon && (!s.latCol || !s.lonCol)) return { fc: NOTHING, legend: null, empty: { kind: 'noColumn' } };
  const { fc: built, skipped } = buildFeatures(rows, s);
  if (built.features.length === 0) {
    const col = latlon ? `${s.latCol} / ${s.lonCol}` : s.geomCol;
    const empty: EmptyReason = skipped.blank === rows.length
      ? { kind: 'allBlank', col, rows: rows.length }
      : { kind: 'invalid', col, invalid: skipped.invalid, blank: skipped.blank, latlon };
    return { fc: NOTHING, legend: null, empty };
  }
  // Read before sorting: groups keep their order in the data
  const groups = groupsInOrder(built, s);
  const outlined = outlinePolygons(built, s);
  const sorted = { ...outlined, features: sortForDrawing(outlined.features) };
  const styled = applyIds(styleFeatures(sorted, s), s);
  // Before shapePopup: the gradient's range reads its column, maybe not in the popup
  const legend = buildLegend(styled, s, groups);
  return { fc: shapePopup(placeOutlineLabels(styled), s), legend, empty: null };
}
