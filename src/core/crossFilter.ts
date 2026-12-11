/**
 * Cross-filter from map clicks (as evo, O3). The first click on a feature
 * only opens its popup; a second click on the same value filters the
 * dashboard on it; one more click on it removes the filter. A click on
 * another value re-arms.
 *
 * Pure: no React, no Superset import.
 */

import { FeatureCollection } from './features';

export type CrossValue = string | number | boolean;

/** A value a cross-filter can hold (sv:click sends only these). */
export function isCrossValue(v: unknown): v is CrossValue {
  return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
}

export interface ClickResult {
  /** Value of the last click, for the next one. */
  last: CrossValue;
  /** Filter to set (null = remove); undefined = no change. */
  emit?: CrossValue | null;
  /** No change yet: what a second click on this value would do (O3 hint). */
  hint?: 'set' | 'clear';
}

export function onMapClick(last: CrossValue | null, active: CrossValue | null, value: CrossValue): ClickResult {
  if (last !== value) return { last: value, hint: active === value ? 'clear' : 'set' };
  return { last: value, emit: active === value ? null : value };
}

/**
 * The chart filters itself: Superset never applies a cross-filter to the
 * chart that emits it. No feature with the value: all shown.
 */
export function crossFiltered(fc: FeatureCollection, key: string, active: CrossValue | null): FeatureCollection {
  if (!key || active === null) return fc;
  const kept = fc.features.filter(f => f.properties[key] === active);
  return kept.length ? { ...fc, features: kept } : fc;
}
