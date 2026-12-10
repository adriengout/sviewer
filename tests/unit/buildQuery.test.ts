/**
 * buildQuery. @superset-ui/core is ESM-only: its buildQueryContext is stubbed
 * (tests/support/bundle.ts); the real one runs in V1 and on the local stack.
 */

jest.mock('@superset-ui/core', () => jest.requireActual('../support/bundle').coreStub());

import buildQuery from '../../src/superset/buildQuery';

const query = (fd: Record<string, unknown>) =>
  buildQuery({ datasource: '1__table', viz_type: 'sviewer_map', ...fd } as never).queries[0];

describe('one row per feature (D3)', () => {
  // Superset adds GROUP BY on every selected column when `metrics` is not None
  // (models/helpers.py: need_groupby = bool(metrics is not None or groupby),
  // same in 4.0, 4.1, 5.0 and 6.1): rows equal on those columns would merge.
  // Raw records, as the table chart's raw mode: no metrics at all.
  test('no metrics key: Superset reads it as None, no GROUP BY', () => {
    const q = query({ geom_col: 'geom' });
    expect(q.metrics).toBeUndefined();
    expect(JSON.parse(JSON.stringify(q))).not.toHaveProperty('metrics');
  });

  test('a metrics value left in the form data does not bring it back', () => {
    expect(query({ geom_col: 'geom', metrics: ['count'] }).metrics).toBeUndefined();
  });

  test('columns and row limit as before', () => {
    const q = query({ geom_col: 'geom', size_col: 'v', row_limit: 500 });
    expect(q.columns).toEqual(['geom', 'v']);
    expect(q.row_limit).toBe(500);
  });
});
