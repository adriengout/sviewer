/**
 * What to ask Superset for: columns and sort order.
 *
 * Pure: no React, no Superset import.
 */

import { templateColumns } from './label';
import { columnKey, QueryColumn, SviewerSettings } from './settings';

/**
 * Selected columns, without duplicates: popup fields first, in their order (as
 * evo), then geometry, id, label, styling columns.
 */
export function queryColumns(s: SviewerSettings): QueryColumn[] {
  const cols: QueryColumn[] = [...s.popupColumns];
  const names = new Set(cols.map(columnKey));
  const add = (c: string) => { if (c && !names.has(c)) { names.add(c); cols.push(c); } };
  if (s.geomMode === 'geojson') {
    add(s.geomCol);
  } else {
    add(s.latCol);
    add(s.lonCol);
  }
  add(s.idCol);
  templateColumns(s.labelTemplate).forEach(add);
  add(s.sizeCol);
  // Only the chosen mode's column; both for charts saved without a mode (as evo)
  if (!s.colorModeSaved || s.colorModeSaved === 'ramp') add(s.colorRampCol);
  if (!s.colorModeSaved || s.colorModeSaved === 'category') add(s.colorCatCol);
  add(s.crossFilterCol);
  // Any mode, as evo: groups also drive the fill (M5)
  add(s.legendGroupCol);
  add(s.zoomCol);
  return cols;
}

/** Superset ad hoc SQL expression, accepted in orderby. */
export interface AdhocSql { expressionType: 'SQL'; sqlExpression: string; label: string }

/**
 * Random order (O2), same expression as evo. RANDOM() is PostgreSQL / SQLite /
 * DuckDB / Trino. An ad hoc orderby makes Superset group by every column
 * (4.x–6.x), so identical rows merge: the help text says so.
 */
export const RANDOM_ORDER: AdhocSql = { expressionType: 'SQL', sqlExpression: 'RANDOM()', label: 'random_sample' };

/**
 * Superset orderby: [column, ascending]. The sort column if any, else a random
 * order when asked (rows spread over the area when the limit cuts), else none.
 */
export function queryOrderby(s: SviewerSettings): [string | AdhocSql, boolean][] {
  if (s.sortCol) return [[s.sortCol, !s.sortDesc]];
  if (s.randomSample) return [[RANDOM_ORDER, true]];
  return [];
}
