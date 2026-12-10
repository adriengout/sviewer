import { buildFeatureCollection, styleFeatures } from '../../src/core/features';
import { buildLegend, OTHERS_KEY, visibleFeatures } from '../../src/core/legend';
import { readSettings } from '../../src/core/settings';
import { colocated, manyCategories } from '../fixtures/rows';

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
