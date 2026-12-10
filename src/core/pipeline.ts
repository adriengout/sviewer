/**
 * Query rows → what the map and the legend show, in evo's processing order:
 *
 *   rows → features → (groups' order of appearance) → outlines →
 *   draw order → style → ids → legend → outline labels → popup fields
 *
 * Pure: no React, no Superset import.
 */

import {
  applyIds, buildFeatureCollection, FeatureCollection, outlinePolygons, placeOutlineLabels, Row, shapePopup, styleFeatures,
} from './features';
import { sortForDrawing } from './geometry';
import { buildLegend, groupsInOrder, LegendData } from './legend';
import { SviewerSettings } from './settings';

export interface MapData {
  /** Features as sent to sViewer; null = no rows. */
  fc: FeatureCollection | null;
  legend: LegendData | null;
}

export function mapData(rows: Row[], s: SviewerSettings): MapData {
  if (rows.length === 0) return { fc: null, legend: null };
  const built = buildFeatureCollection(rows, s);
  // Read before sorting: groups keep their order in the data
  const groups = groupsInOrder(built, s);
  const outlined = outlinePolygons(built, s);
  const sorted = { ...outlined, features: sortForDrawing(outlined.features) };
  const styled = applyIds(styleFeatures(sorted, s), s);
  // Before shapePopup: the gradient's range reads its column, maybe not in the popup
  const legend = buildLegend(styled, s, groups);
  return { fc: shapePopup(placeOutlineLabels(styled), s), legend };
}
