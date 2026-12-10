import { buildFeatureCollection, styleFeatures } from '../../src/core/features';
import { buildLegend, initialHidden, OTHERS_KEY, visibleFeatures } from '../../src/core/legend';
import { readSettings } from '../../src/core/settings';
import { colocated, lines, manyCategories } from '../fixtures/rows';
import { groupCatKey } from '../../src/core/colors';

const styled = (rows: Record<string, unknown>[], fd: Record<string, unknown>) => {
  const s = readSettings({ geom_col: 'geojson', ...fd });
  return { fc: styleFeatures(buildFeatureCollection(rows, s), s), s };
};

describe('buildLegend', () => {
  test('categories: column name as title, palette colours in rank order', () => {
    const { fc, s } = styled(colocated, { color_cat_col: 'category' });
    const l = buildLegend(fc, s)!;
    expect(l.categories!.title).toBe('category');
    expect(l.categories!.items.map(i => i.key).sort()).toEqual(['A', 'B', 'C', 'D']);
    expect(l.categories!.overflow).toBe(0);
  });

  test('title setting wins; many values give an others count', () => {
    const { fc, s } = styled(manyCategories, { color_cat_col: 'category', legend_title: ' Type ' });
    const l = buildLegend(fc, s)!;
    expect(l.categories!.title).toBe('Type');
    expect(l.categories!.items).toHaveLength(12);
    expect(l.categories!.overflow).toBeGreaterThan(0);
  });

  test('gradient: range of the column, palette stops', () => {
    const { fc, s } = styled(colocated, { color_ramp_col: 'value', color_ramp_palette: 'blues' });
    const l = buildLegend(fc, s)!;
    expect(l.ramp).toMatchObject({ title: 'value', min: 11, max: 54 });
    expect(l.ramp!.stops[0]).toBe('#f7fbff');
  });

  test('none: legend off, fixed colour, no features', () => {
    expect(buildLegend(styled(colocated, { color_cat_col: 'category', show_legend: false }).fc, readSettings({ color_cat_col: 'category', show_legend: false }))).toBeNull();
    const fixed = styled(colocated, {});
    expect(buildLegend(fixed.fc, fixed.s)).toBeNull();
    expect(buildLegend(null, fixed.s)).toBeNull();
  });
});

describe('visibleFeatures', () => {
  const { fc } = styled(colocated, { color_cat_col: 'category' });
  test('hidden categories left out; others row hides unlisted ones', () => {
    expect(visibleFeatures(fc, new Set(['A']), new Set(['A', 'B', 'C', 'D'])).features.every(f => f.properties._sv_cat !== 'A')).toBe(true);
    expect(visibleFeatures(fc, new Set([OTHERS_KEY]), new Set(['A'])).features.every(f => f.properties._sv_cat === 'A')).toBe(true);
  });
  test('nothing hidden: same object back', () => {
    expect(visibleFeatures(fc, new Set(), new Set())).toBe(fc);
  });
});

describe('groups (M4)', () => {
  // colocated: site 1..n, categories A–D in each site
  const grouped = (fd: Record<string, unknown> = {}) =>
    styled(colocated, { color_cat_col: 'category', legend_group_col: 'site', ...fd });

  test('one group per value in order of appearance, its categories as entries', () => {
    const { fc, s } = grouped();
    const c = buildLegend(fc, s)!.categories!;
    const sites = [...new Set(colocated.map(r => String(r.site)))];
    expect(c.groups!.map(g => g.key)).toEqual(sites);
    expect(c.overflow).toBe(0);
    const first = c.groups![0];
    expect(first.keys).toEqual(c.items.filter(it => it.group === first.key).map(it => it.key));
    expect(c.items[0].key).toBe(groupCatKey(c.items[0].group!, c.items[0].cat!));
  });

  test('a category keeps its colour in every group', () => {
    const { fc, s } = grouped();
    const colorOf = new Map<string, Set<string>>();
    buildLegend(fc, s)!.categories!.items.forEach(it => {
      if (!colorOf.has(it.cat!)) colorOf.set(it.cat!, new Set());
      colorOf.get(it.cat!)!.add(it.color);
    });
    colorOf.forEach(colors => expect(colors.size).toBe(1));
  });

  test('listed groups first, once each; unknown names ignored', () => {
    const { fc, s } = grouped({ legend_group_order: 'site 3; nowhere, site 2; site 3' });
    const keys = buildLegend(fc, s)!.categories!.groups!.map(g => g.key);
    expect(keys.slice(0, 2)).toEqual(['site 3', 'site 2']);
    expect(new Set(keys).size).toBe(keys.length);
  });

  test('many categories: every one coloured, none in "others"', () => {
    const { fc, s } = styled(manyCategories, { color_cat_col: 'category', legend_group_col: 'id' });
    const c = buildLegend(fc, s)!.categories!;
    expect(c.overflow).toBe(0);
    expect(c.items.every(it => it.color !== '#8c8c8c')).toBe(true);
  });

  test('features carry their group and key; hiding a key hides that (group, category) only', () => {
    const { fc } = styled(lines, { color_cat_col: 'category', legend_group_col: 'name' });
    const f = fc.features[0].properties;
    expect(f._sv_key).toBe(groupCatKey(String(f._sv_group), String(f._sv_cat)));
    const left = visibleFeatures(fc, new Set([f._sv_key as string]), new Set());
    expect(left.features).toHaveLength(fc.features.length - 1);
  });

  test('gradient mode: group column ignored', () => {
    const { fc, s } = styled(colocated, { color_mode: 'ramp', color_ramp_col: 'value', legend_group_col: 'site' });
    expect(fc.features[0].properties._sv_group).toBeUndefined();
    expect(buildLegend(fc, s)!.categories).toBeUndefined();
  });
});

describe('initialHidden (M4)', () => {
  const hiddenFor = (fd: Record<string, unknown>) => {
    const { fc, s } = styled(colocated, { color_cat_col: 'category', ...fd });
    return initialHidden(buildLegend(fc, s), s);
  };
  test('named categories, as is or trimmed; unknown names ignored', () => {
    expect(hiddenFor({ legend_hidden_cats: ' A ; nowhere' })).toEqual(['A']);
  });
  test('a group name hides all its entries', () => {
    const keys = hiddenFor({ legend_group_col: 'site', legend_hidden_cats: 'site 1' });
    expect(keys.length).toBeGreaterThan(1);
    expect(keys.every(k => k.startsWith('site 1\u0001'))).toBe(true);
  });
  test('never every entry; nothing without check boxes or legend', () => {
    expect(hiddenFor({ legend_hidden_cats: 'A;B;C;D' })).toEqual([]);
    expect(hiddenFor({ legend_hidden_cats: 'A', legend_toggle: false })).toEqual([]);
    expect(hiddenFor({ legend_hidden_cats: 'A', show_legend: false })).toEqual([]);
  });
});
