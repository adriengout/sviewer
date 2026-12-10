/**
 * The categories the chart last drew, for the "Category colours" control.
 * Superset does not reliably hand query results to a control's
 * mapStateToProps, so transformProps publishes them here (same bundle, same
 * page as the Explore control panel).
 */

export interface CategorySnapshot {
  col: string;
  /** Most frequent first. */
  cats: string[];
}

let current: CategorySnapshot = { col: '', cats: [] };
const listeners = new Set<() => void>();

export function publishCategories(col: string, cats: string[]): void {
  if (current.col === col && current.cats.length === cats.length && current.cats.every((c, i) => c === cats[i])) return;
  current = { col, cats };
  listeners.forEach(l => l());
}

export function getCategories(): CategorySnapshot {
  return current;
}

export function subscribeCategories(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
