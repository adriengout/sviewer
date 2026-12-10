/**
 * transformProps, Superset side of the cross-filter (M6). @superset-ui/core
 * is ESM-only: stubbed (tests/support/bundle.ts).
 */

jest.mock('@superset-ui/core', () => jest.requireActual('../support/bundle').coreStub());

import { makeTransformProps } from '../../src/superset/transformProps';
import { resolveOptions } from '../../src/options';
import { createResolver } from '../../src/core/resolve';
import { colocated } from '../fixtures/rows';

const transform = makeTransformProps(resolveOptions(), 'en', createResolver(async () => false, () => 'https://s.example/'));

const props = (fd: Record<string, unknown>, extra: Record<string, unknown> = {}) => transform({
  width: 400, height: 300, formData: { geomCol: 'geojson', ...fd }, queriesData: [{ data: colocated }], ...extra,
} as never);

describe('cross-filter props (M6)', () => {
  test('no column: off', () => {
    expect(props({})).toMatchObject({ crossFilter: null, crossFilterValue: null, onCrossFilter: null });
  });

  test('column, key and this chart\'s value from its filter state', () => {
    const p = props({ crossFilterCol: 'site', columns: ['category'] }, { filterState: { value: ['site 2'] } });
    expect(p.crossFilter).toEqual({ col: 'site', key: '_sv_h_site' });
    expect(p.crossFilterValue).toBe('site 2');
    expect(p.featureCollection!.features[0].properties._sv_h_site).toBe('site 1');
  });

  test('sets and removes the filter through setDataMask, only when the dashboard emits cross-filters', () => {
    const setDataMask = jest.fn();
    expect(props({ crossFilterCol: 'site' }, { hooks: { setDataMask } }).onCrossFilter).toBeNull();
    const p = props({ crossFilterCol: 'site' }, { hooks: { setDataMask }, emitCrossFilters: true });
    p.onCrossFilter!('site 3');
    expect(setDataMask).toHaveBeenLastCalledWith({
      extraFormData: { filters: [{ col: 'site', op: 'IN', val: ['site 3'] }] },
      filterState: { value: ['site 3'], selectedValues: ['site 3'], label: 'site 3' },
    });
    p.onCrossFilter!(null);
    expect(setDataMask).toHaveBeenLastCalledWith({
      extraFormData: { filters: [] },
      filterState: { value: null, selectedValues: null, label: null },
    });
  });
});
