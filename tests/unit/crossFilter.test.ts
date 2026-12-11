import { crossFiltered, isCrossValue, onMapClick } from '../../src/core/crossFilter';
import { crossFilterKey, readSettings } from '../../src/core/settings';

describe('cross-filter (M6)', () => {
  test('click sequence: popup, filter, remove; another value re-arms', () => {
    expect(onMapClick(null, null, 'A')).toEqual({ last: 'A', hint: 'set' });
    expect(onMapClick('A', null, 'A')).toEqual({ last: 'A', emit: 'A' });
    expect(onMapClick('A', 'A', 'A')).toEqual({ last: 'A', emit: null });
    expect(onMapClick('A', 'A', 'B')).toEqual({ last: 'B', hint: 'set' });
    expect(onMapClick('B', 'A', 'B')).toEqual({ last: 'B', emit: 'B' });
    // First click on the filtered value: a second one would remove it
    expect(onMapClick('B', 'A', 'A')).toEqual({ last: 'A', hint: 'clear' });
  });

  test('scalar values only', () => {
    ['a', 0, false].forEach(v => expect(isCrossValue(v)).toBe(true));
    [null, undefined, {}, []].forEach(v => expect(isCrossValue(v)).toBe(false));
  });

  test('key: the column, the id, or a hidden copy when popup fields leave it out', () => {
    expect(crossFilterKey(readSettings({}))).toBe('');
    expect(crossFilterKey(readSettings({ cross_filter_col: 'town' }))).toBe('town');
    expect(crossFilterKey(readSettings({ cross_filter_col: 'id', id_col: 'id' }))).toBe('_sv_id');
    expect(crossFilterKey(readSettings({ cross_filter_col: 'town', columns: ['name'] }))).toBe('_sv_h_town');
    expect(crossFilterKey(readSettings({ cross_filter_col: 'town', columns: ['town'] }))).toBe('town');
  });

  test('the map filters itself; no match keeps everything', () => {
    const fc = { type: 'FeatureCollection' as const, features: ['A', 'B', 'A'].map(t => ({ type: 'Feature' as const, geometry: {}, properties: { t } })) };
    expect(crossFiltered(fc, 't', 'A').features).toHaveLength(2);
    expect(crossFiltered(fc, 't', 'Z')).toBe(fc);
    expect(crossFiltered(fc, 't', null)).toBe(fc);
    expect(crossFiltered(fc, '', 'A')).toBe(fc);
  });
});
