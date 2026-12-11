/**
 * Value classification: maps numbers to [0, 1] for sizes and color ramps.
 *
 * Pure: no React, no Superset import.
 */

import { NormalizeMode } from './settings';

/** Number of classes used by the Jenks mode. */
export const JENKS_CLASSES = 5;

/**
 * Fisher-Jenks natural breaks. Returns k-1 upper-bound values separating k
 * classes. Uses prefix sums: O(n²·k).
 *
 * @param sorted values, ascending
 * @param k      number of classes
 */
export function jenksBreaks(sorted: number[], k: number): number[] {
  const n = sorted.length;
  // Fewer values than classes: use the distinct values as breaks
  if (n <= k) {
    const seen = new Set<number>();
    return sorted.filter(v => !seen.has(v) && seen.add(v)).slice(1);
  }

  // Prefix sums for O(1) range variance
  const s1 = new Array(n + 1).fill(0); // sum
  const s2 = new Array(n + 1).fill(0); // sum of squares
  for (let i = 1; i <= n; i++) {
    s1[i] = s1[i - 1] + sorted[i - 1];
    s2[i] = s2[i - 1] + sorted[i - 1] ** 2;
  }
  // Variance (times count) of sorted[a-1..b-1], 1-indexed
  const variance = (a: number, b: number) => {
    const cnt = b - a + 1;
    const sum = s1[b] - s1[a - 1];
    const sq = s2[b] - s2[a - 1];
    return sq - sum ** 2 / cnt;
  };

  const mat: number[][] = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(0));
  const vr: number[][] = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(Infinity));

  for (let j = 1; j <= k; j++) { mat[1][j] = 1; vr[1][j] = 0; }
  for (let i = 2; i <= n; i++) { mat[i][1] = 1; vr[i][1] = variance(1, i); }

  for (let j = 2; j <= k; j++) {
    for (let i = j; i <= n; i++) {
      for (let m = j; m <= i; m++) {
        const total = variance(m, i) + vr[m - 1][j - 1];
        if (total < vr[i][j]) { vr[i][j] = total; mat[i][j] = m; }
      }
    }
  }

  const breaks: number[] = new Array(k - 1);
  let kk = k;
  let ii = n;
  while (kk > 1) {
    // Upper bound of class kk-1 = element just before class kk starts
    breaks[kk - 2] = sorted[mat[ii][kk] - 2];
    ii = mat[ii][kk] - 1;
    kk--;
  }
  return breaks;
}

/**
 * Map each value to [0, 1] according to mode. Output order = input order.
 * A constant series maps to 0.5 (except rank/quantile, which rank ties).
 */
export function normalizeValues(values: number[], mode: NormalizeMode): number[] {
  if (mode === 'rank' || mode === 'quantile') {
    // rank: continuous percentile; quantile: same math, kept as a separate UI label
    const sorted = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const result = new Array(values.length).fill(0);
    sorted.forEach(({ i }, rank) => {
      result[i] = values.length > 1 ? rank / (values.length - 1) : 1;
    });
    return result;
  }

  if (mode === 'jenks') {
    const k = JENKS_CLASSES;
    const sorted = [...values].sort((a, b) => a - b);
    const breaks = jenksBreaks(sorted, k);
    if (sorted[0] === sorted[sorted.length - 1]) return values.map(() => 0.5);
    return values.map(v => {
      // class = number of breaks strictly below v
      let cls = 0;
      for (const b of breaks) { if (v > b) cls++; }
      // Clamp: the max value may equal the last break exactly
      return Math.min(cls, k - 1) / (k - 1);
    });
  }

  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  if (minVal === maxVal) return values.map(() => 0.5);

  const range = maxVal - minVal;
  return values.map(v => {
    const vPos = Math.max(0, v - minVal);
    let t: number;
    if (mode === 'log') {
      t = Math.log1p(vPos) / Math.log1p(range);
    } else if (mode === 'linear') {
      t = vPos / range;
    } else {
      t = Math.sqrt(vPos) / Math.sqrt(range);
    }
    return Math.min(1, Math.max(0, t));
  });
}
