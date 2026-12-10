import { jenksBreaks, JENKS_CLASSES, normalizeValues } from '../../src/core/classify';
import { NormalizeMode } from '../../src/core/settings';
import { outliers } from '../fixtures/rows';

const MODES: NormalizeMode[] = ['sqrt', 'linear', 'log', 'quantile', 'jenks', 'rank'];

describe('jenksBreaks', () => {
  test('three obvious clusters', () => {
    expect(jenksBreaks([1, 2, 3, 10, 11, 12, 20, 21, 22], 3)).toEqual([3, 12]);
  });

  test('fewer values than classes: distinct values as breaks', () => {
    expect(jenksBreaks([1, 1, 4], 5)).toEqual([4]);
  });
});

describe('normalizeValues', () => {
  test.each(MODES)('%s: output in [0, 1], same length, same order', mode => {
    const values = outliers.map(r => r.value as number);
    const out = normalizeValues(values, mode);
    expect(out).toHaveLength(values.length);
    out.forEach(t => {
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThanOrEqual(1);
    });
    const iMax = values.indexOf(Math.max(...values));
    const iMin = values.indexOf(Math.min(...values));
    expect(out[iMax]).toBe(1);
    expect(out[iMin]).toBe(0);
  });

  test.each(['sqrt', 'linear', 'log', 'jenks'] as NormalizeMode[])('%s: constant series → 0.5', mode => {
    expect(normalizeValues([7, 7, 7], mode)).toEqual([0.5, 0.5, 0.5]);
  });

  test('linear', () => {
    expect(normalizeValues([0, 5, 10], 'linear')).toEqual([0, 0.5, 1]);
  });

  test('sqrt', () => {
    expect(normalizeValues([0, 25, 100], 'sqrt')).toEqual([0, 0.5, 1]);
  });

  test('rank ignores distance: outliers do not squash the rest', () => {
    const out = normalizeValues([1, 2, 3, 1000], 'rank');
    expect(out).toEqual([0, 1 / 3, 2 / 3, 1]);
  });

  test('jenks gives JENKS_CLASSES levels at most', () => {
    const values = outliers.map(r => r.value as number);
    const levels = new Set(normalizeValues(values, 'jenks'));
    expect(levels.size).toBeLessThanOrEqual(JENKS_CLASSES);
  });

  test('single value', () => {
    expect(normalizeValues([3], 'rank')).toEqual([1]);
    expect(normalizeValues([3], 'linear')).toEqual([0.5]);
  });
});
