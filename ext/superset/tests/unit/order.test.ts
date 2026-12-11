import { displayOrder, moveKey, orderFeatures, stepKey } from '../../src/core/order';

describe('draw order (M4)', () => {
  test('displayOrder: no choice = default; kept keys first, gone ones dropped, new ones appended', () => {
    expect(displayOrder(['a', 'b', 'c'], null)).toEqual(['a', 'b', 'c']);
    expect(displayOrder(['a', 'b', 'c', 'd'], ['c', 'x', 'a'])).toEqual(['c', 'a', 'b', 'd']);
  });

  test('moveKey: takes the target place; unknown or same key = same list', () => {
    expect(moveKey(['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b']);
    expect(moveKey(['a', 'b', 'c'], 'a', 'c')).toEqual(['b', 'c', 'a']);
    const o = ['a', 'b'];
    expect(moveKey(o, 'a', 'a')).toBe(o);
    expect(moveKey(o, 'x', 'a')).toBe(o);
  });

  test('stepKey: swaps with the neighbour; edges unchanged', () => {
    expect(stepKey(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(stepKey(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b']);
    const o = ['a', 'b'];
    expect(stepKey(o, 'a', -1)).toBe(o);
    expect(stepKey(o, 'b', 1)).toBe(o);
  });

  test('orderFeatures: top of the list drawn last; unlisted under all; stable', () => {
    const f = [['b', 1], ['a', 2], ['z', 3], ['b', 4], ['a', 5]] as const;
    const out = orderFeatures([...f], ['a', 'b'], x => x[0]).map(x => x[1]);
    expect(out).toEqual([3, 1, 4, 2, 5]);
  });
});
