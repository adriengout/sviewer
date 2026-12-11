import { DEFAULT_RAMP_HIGH, DEFAULT_RAMP_LOW, fillModeOf, isGrouped, isOutlineGroup, isZoomTarget, parseList, readSettings } from '../../src/core/settings';

describe('readSettings', () => {
  test('defaults on empty form data', () => {
    const s = readSettings({});
    expect(s.geomMode).toBe('geojson');
    expect(s.geomCol).toBe('geojson');
    expect(s.sortDesc).toBe(true);
    expect(s.sizeMode).toBe('sqrt');
    expect(s.colorRampMode).toBe('sqrt');
    expect(s.colorRampLow).toEqual(DEFAULT_RAMP_LOW);
    expect(s.colorRampHigh).toEqual(DEFAULT_RAMP_HIGH);
    expect(s.featureColor).toBeNull();
    expect(s.autoZoom).toBe(false);
  });

  test('undefined / null form data does not throw', () => {
    expect(readSettings(undefined).geomMode).toBe('geojson');
    expect(readSettings(null).geomMode).toBe('geojson');
  });

  test('snake_case (buildQuery) and camelCase (transformProps) read the same', () => {
    const snake = { geom_mode: 'latlon', lat_col: 'y', lon_col: 'x', label_template: ' {{n}} ',
      size_col: 'v', size_mode: 'jenks', sort_col: 'v', sort_desc: false, auto_zoom: true,
      sviewer_url: 'https://h/sviewer/' };
    const camel = { geomMode: 'latlon', latCol: 'y', lonCol: 'x', labelTemplate: '{{n}}',
      sizeCol: 'v', sizeMode: 'jenks', sortCol: 'v', sortDesc: false, autoZoom: true,
      sviewerUrl: 'https://h/sviewer/' };
    expect(readSettings(snake)).toEqual(readSettings(camel));
    expect(readSettings(snake).sortDesc).toBe(false);
  });

  test('unknown normalisation mode falls back to sqrt', () => {
    expect(readSettings({ size_mode: 'bogus' }).sizeMode).toBe('sqrt');
  });

  test('empty geometry column falls back to geojson', () => {
    expect(readSettings({ geom_col: '' }).geomCol).toBe('geojson');
    expect(readSettings({ geom_col: null }).geomCol).toBe('geojson');
  });

  test('malformed color is ignored', () => {
    expect(readSettings({ feature_color: 'red' }).featureColor).toBeNull();
    expect(readSettings({ color_ramp_low: {} }).colorRampLow).toEqual(DEFAULT_RAMP_LOW);
  });
});

describe('lists and groups (M4)', () => {
  test('parseList: ; , and new lines, trimmed, empties dropped; arrays accepted', () => {
    expect(parseList(' a; b ,c\n\n;')).toEqual(['a', 'b', 'c']);
    expect(parseList([' x ', 2])).toEqual(['x', '2']);
    expect(parseList(null)).toEqual([]);
  });
  test('grouped only in category mode with both columns', () => {
    expect(isGrouped(readSettings({ color_cat_col: 'c', legend_group_col: 'g' }))).toBe(true);
    expect(isGrouped(readSettings({ legendGroupCol: 'g', legendGroupOrder: 'B; A', colorCatCol: 'c' }))).toBe(true);
    expect(readSettings({ legend_group_order: 'B; A' }).legendGroupOrder).toEqual(['B', 'A']);
    expect(isGrouped(readSettings({ color_mode: 'fixed', color_cat_col: 'c', legend_group_col: 'g' }))).toBe(false);
    expect(isGrouped(readSettings({ legend_group_col: 'g' }))).toBe(false);
  });
});

describe('fill mode (M5)', () => {
  test('saved mode wins; empty = groups when groups are listed (older evo charts)', () => {
    expect(fillModeOf('outline', 'a')).toBe('outline');
    expect(fillModeOf(null, 'a; b')).toBe('groups');
    expect(fillModeOf(undefined, '')).toBe('fill');
  });
  test('isOutlineGroup: all in outline mode; listed groups (trimmed) need a group column', () => {
    expect(isOutlineGroup(readSettings({ fill_mode: 'outline' }), 'x')).toBe(true);
    const s = readSettings({ fill_mode: 'groups', group_outline: 'zone', legend_group_col: 'kind' });
    expect(isOutlineGroup(s, ' zone ')).toBe(true);
    expect(isOutlineGroup(s, 'road')).toBe(false);
    expect(isOutlineGroup(readSettings({ fill_mode: 'groups', group_outline: 'zone' }), 'zone')).toBe(false);
  });
});

test('isZoomTarget: SQL booleans, non-zero numbers, true words in fr / en (M5)', () => {
  [true, 1, -2, 't', ' TRUE ', 'oui', 'Vrai', 'y', '1'].forEach(v => expect(isZoomTarget(v)).toBe(true));
  [false, 0, null, undefined, '', 'non', 'false', '0', 'no'].forEach(v => expect(isZoomTarget(v)).toBe(false));
});
