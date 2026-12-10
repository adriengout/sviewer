/**
 * What to ask Superset for: columns and sort order.
 *
 * Pure: no React, no Superset import.
 */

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
  add(s.labelCol);
  add(s.sizeCol);
  add(s.colorRampCol);
  return cols;
}

/** Superset orderby: [column, ascending]. Empty when no sort column. */
export function queryOrderby(s: SviewerSettings): [string, boolean][] {
  return s.sortCol ? [[s.sortCol, !s.sortDesc]] : [];
}
