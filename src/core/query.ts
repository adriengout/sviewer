/**
 * What to ask Superset for: columns and sort order.
 *
 * Pure: no React, no Superset import.
 */

import { templateColumns } from './label';
import { SviewerSettings } from './settings';

/** Selected columns, without duplicates, geometry first. */
export function queryColumns(s: SviewerSettings): string[] {
  const cols: string[] = [];
  const add = (c: string) => { if (c && !cols.includes(c)) cols.push(c); };
  if (s.geomMode === 'geojson') {
    add(s.geomCol);
  } else {
    add(s.latCol);
    add(s.lonCol);
  }
  add(s.idCol);
  templateColumns(s.labelTemplate).forEach(add);
  add(s.sizeCol);
  add(s.colorRampCol);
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
