/**
 * Draw order chosen in the legend (as evo). Lists are top first: the first
 * key is drawn last, above the others. Session only.
 *
 * Pure: no React, no Superset import.
 */

/** The viewer's order (keys still present), then new keys in default order. */
export function displayOrder(defaultKeys: string[], userOrder: string[] | null): string[] {
  if (!userOrder) return defaultKeys;
  const present = new Set(defaultKeys);
  const kept = userOrder.filter(k => present.has(k));
  const keptSet = new Set(kept);
  return [...kept, ...defaultKeys.filter(k => !keptSet.has(k))];
}

/** Drag and drop: `from` takes `to`'s place. */
export function moveKey(order: string[], from: string, to: string): string[] {
  const i = order.indexOf(from);
  const j = order.indexOf(to);
  if (i < 0 || j < 0 || i === j) return order;
  const next = order.slice();
  next.splice(i, 1);
  next.splice(j, 0, from);
  return next;
}

/** Up (-1) or down (+1) one place. */
export function stepKey(order: string[], key: string, delta: -1 | 1): string[] {
  const i = order.indexOf(key);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= order.length) return order;
  const next = order.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/**
 * Features bottom first, for drawing in that order. Stable; features of no
 * listed key (the "others" row) go under everything.
 */
export function orderFeatures<T>(features: T[], order: string[], keyOf: (f: T) => unknown): T[] {
  const rank = new Map(order.map((k, i) => [k, order.length - 1 - i]));
  return features
    .map((f, i) => {
      const k = keyOf(f);
      return { f, i, r: typeof k === 'string' && rank.has(k) ? rank.get(k) as number : -1 };
    })
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map(x => x.f);
}
