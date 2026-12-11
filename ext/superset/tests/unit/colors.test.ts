import { autoCategoryColors, CAT_OTHER, CAT_PALETTE, categoryColors, categoryKey, colorModeOf, paletteColor, parseCatColors, parseColorPairs, RAMP_PALETTE_IDS, RAMP_PALETTES, rankCategories, storeCatColors } from '../../src/core/colors';

describe('colorModeOf', () => {
  test.each([
    ['fixed', 'c', 'r', 'fixed'],
    ['ramp', 'c', '', 'ramp'],
    [null, 'c', 'r', 'category'],
    [undefined, '', 'r', 'ramp'],
    ['', '', '', 'fixed'],
    ['bogus', 'c', '', 'category'],
  ])('mode %j, cat %j, ramp %j → %s', (mode, cat, ramp, out) => {
    expect(colorModeOf(mode, cat, ramp)).toBe(out);
  });
});

test('categoryKey: NULL and missing are the empty category', () => {
  expect([null, undefined, '', 0, false, 'a'].map(categoryKey)).toEqual(['', '', '', '0', 'false', 'a']);
});

test('rankCategories: most frequent first, ties in order of appearance', () => {
  expect(rankCategories(['b', 'a', 'c', 'a', 'c'])).toEqual(['a', 'c', 'b']);
});

describe('categoryColors', () => {
  test('palette in rank order; past 12 categories, grey "others"', () => {
    const values = Array.from({ length: 14 }, (_, i) => `c${i}`);
    const r = categoryColors(values);
    expect(r.colors.slice(0, 12)).toEqual(CAT_PALETTE);
    expect(r.colors.slice(12)).toEqual([CAT_OTHER, CAT_OTHER]);
    expect(r.legend).toHaveLength(12);
    expect(r.overflow).toBe(2);
  });

  test('all: every category its own colour, no others', () => {
    const values = Array.from({ length: 14 }, (_, i) => `c${i}`);
    const r = categoryColors(values, new Map(), true);
    expect(r.colors).not.toContain(CAT_OTHER);
    expect(new Set(r.colors).size).toBe(14);
    expect(r.overflow).toBe(0);
  });

  test('overrides win, matched as is then trimmed, and get a legend entry even past the palette', () => {
    const values = [...Array.from({ length: 12 }, (_, i) => `c${i}`), ' rare '];
    const r = categoryColors(values, new Map([['c0', '#000000'], ['rare', '#ffffff']]));
    expect(r.colors[0]).toBe('#000000');
    expect(r.colors[12]).toBe('#ffffff');
    expect(r.legend.map(l => l.key)).toContain(' rare ');
    expect(r.overflow).toBe(0);
  });

  test('NULL values form the empty category', () => {
    expect(categoryColors([null, 'a', undefined]).values).toEqual(['', 'a', '']);
  });
});

test('autoCategoryColors: deterministic hues past the palette', () => {
  const ranked = Array.from({ length: 20 }, (_, i) => `c${i}`);
  expect([...autoCategoryColors(ranked, true).values()]).toEqual([...autoCategoryColors(ranked, true).values()]);
  expect(autoCategoryColors(ranked).size).toBe(12);
});

describe('palettes', () => {
  test('paletteColor: ends are the first and last stops, clamped', () => {
    const stops = RAMP_PALETTES.viridis;
    expect(paletteColor(stops, 0)).toBe('rgb(68,1,84)');
    expect(paletteColor(stops, 1)).toBe('rgb(253,231,37)');
    expect(paletteColor(stops, -1)).toBe(paletteColor(stops, 0));
    expect(paletteColor(stops, 2)).toBe(paletteColor(stops, 1));
  });

  test('ids: custom first, then the predefined ones', () => {
    expect(RAMP_PALETTE_IDS).toEqual(['custom', 'viridis', 'blues', 'greens', 'ylorrd', 'rdylgn']);
  });
});

describe('category colour storage (D6)', () => {
  test('stored JSON read back; anything else is no colours', () => {
    expect([...parseCatColors('{"a":"#111111","":"#222222","x":3}')]).toEqual([['a', '#111111'], ['', '#222222']]);
    expect(parseCatColors('a:#111111').size).toBe(0);
    expect(parseCatColors('{broken').size).toBe(0);
    expect(parseCatColors(undefined).size).toBe(0);
  });

  test('store: JSON, or empty', () => {
    expect(storeCatColors(new Map([['a;b', '#000000']]))).toBe('{"a;b":"#000000"}');
    expect(storeCatColors(new Map())).toBe('');
  });

  test('typed pairs: ; , or new line; last colon splits', () => {
    expect([...parseColorPairs('Forêt:#2ca02c; Prairie:#bcbd22\nzone:a:#000000, bad')]).toEqual([
      ['Forêt', '#2ca02c'], ['Prairie', '#bcbd22'], ['zone:a', '#000000'],
    ]);
    expect([...parseColorPairs('{"a;b":"#000000"}')]).toEqual([['a;b', '#000000']]);
  });
});
