import { queryColumns, queryOrderby, RANDOM_ORDER } from '../../src/core/query';
import { readSettings } from '../../src/core/settings';

describe('queryColumns', () => {
  test('GeoJSON mode: geometry first, default column', () => {
    expect(queryColumns(readSettings({}))).toEqual(['geojson']);
  });

  test('lat/lon mode', () => {
    expect(queryColumns(readSettings({ geom_mode: 'latlon', lat_col: 'y', lon_col: 'x' }))).toEqual(['y', 'x']);
  });

  test('styling columns added once each', () => {
    const s = readSettings({ geom_col: 'g', label_template: '{{v}}', size_col: 'v', color_ramp_col: 'w' });
    expect(queryColumns(s)).toEqual(['g', 'v', 'w']);
  });

  test('id column right after the geometry (as evo)', () => {
    expect(queryColumns(readSettings({ geom_col: 'g', id_col: 'id', label_template: '{{n}}', size_col: 'id' }))).toEqual(['g', 'id', 'n']);
  });

  test('popup fields first, in order (as evo); ad hoc columns kept as is; no duplicates', () => {
    const adhoc = { label: 'Town', sqlExpression: 'upper(town)', expressionType: 'SQL' };
    expect(queryColumns(readSettings({ geom_col: 'g', columns: ['v', adhoc, 'g'], size_col: 'v', label_template: '{{Town}}' })))
      .toEqual(['v', adhoc, 'g']);
  });

  test('lat/lon mode with missing columns asks for nothing undefined', () => {
    expect(queryColumns(readSettings({ geom_mode: 'latlon' }))).toEqual([]);
  });
});

describe('queryOrderby', () => {
  test('none without sort column', () => {
    expect(queryOrderby(readSettings({}))).toEqual([]);
  });
  test('descending by default', () => {
    expect(queryOrderby(readSettings({ sort_col: 'v' }))).toEqual([['v', false]]);
  });
  test('ascending', () => {
    expect(queryOrderby(readSettings({ sort_col: 'v', sort_desc: false }))).toEqual([['v', true]]);
  });
});

describe('random sample (O2)', () => {
  test('random order when asked and no sort column', () => {
    expect(queryOrderby(readSettings({ random_sample: true }))).toEqual([[RANDOM_ORDER, true]]);
  });

  test('a sort column wins', () => {
    expect(queryOrderby(readSettings({ random_sample: true, sort_col: 'v', sort_desc: false }))).toEqual([['v', true]]);
  });

  test('off by default', () => {
    expect(queryOrderby(readSettings({}))).toEqual([]);
  });
});

describe('colour columns', () => {
  const fd = { geom_col: 'g', color_cat_col: 'cat', color_ramp_col: 'v' };
  test.each([
    [undefined, ['g', 'v', 'cat']],
    ['category', ['g', 'cat']],
    ['ramp', ['g', 'v']],
    ['fixed', ['g']],
  ])('mode %j queries %j', (mode, cols) => {
    expect(queryColumns(readSettings({ ...fd, color_mode: mode }))).toEqual(cols);
  });
});

describe('group column (M4)', () => {
  test('queried in any colour mode, once', () => {
    expect(queryColumns(readSettings({ geom_col: 'g', color_mode: 'ramp', color_ramp_col: 'v', legend_group_col: 'k' }))).toEqual(['g', 'v', 'k']);
    expect(queryColumns(readSettings({ geom_col: 'g', color_mode: 'category', color_cat_col: 'k', legend_group_col: 'k' }))).toEqual(['g', 'k']);
  });
});
