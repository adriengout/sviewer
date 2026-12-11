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
  /** Grouped legend: every category has its own colour (none grey). */
  all: boolean;
}

let current: CategorySnapshot = { col: '', cats: [], all: false };
const listeners = new Set<() => void>();

export function publishCategories(col: string, cats: string[], all = false): void {
  if (current.col === col && current.all === all && current.cats.length === cats.length && current.cats.every((c, i) => c === cats[i])) return;
  current = { col, cats, all };
  listeners.forEach(l => l());
}

export function getCategories(): CategorySnapshot {
  return current;
}

export function subscribeCategories(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
