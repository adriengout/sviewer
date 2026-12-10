/**
 * Contract every rule keeps (PLAN §8): pure, idempotent, never drops an unknown
 * key, unique id. Plus the runner and each rule's own before/after cases.
 */

import { migrate, ORIGIN_KEY, SOURCE_VIZ_TYPES } from '../../migrate/migrate';
import { RULES } from '../../migrate/rules';
import { FormData } from '../../migrate/rules/types';
import { catColors } from '../../migrate/rules/cat-colors';
import { labelTemplate } from '../../migrate/rules/label-template';
import { legendOffV01 } from '../../migrate/rules/legend-off-v01';
import { legendTitle } from '../../migrate/rules/legend-title';
import { rampPalette } from '../../migrate/rules/ramp-palette';
import { vizType } from '../../migrate/rules/viz-type';

/** Form data as saved by each source plugin; every rule sees all of them. */
const SAMPLES: FormData[] = [
  { viz_type: 'sviewer_map_evo', geom_col: 'geom', label_template: '{{name}}', cat_colors: 'a:#f00', ramp_palette: 'viridis' },
  { viz_type: 'sviewer_map_evo' },
  { viz_type: 'sviewer_map', geom_col: 'geom', label_col: 'name', size_col: 'v' },
  { viz_type: 'sviewer_map' },
];

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object') {
    Object.values(o).forEach(deepFreeze);
    Object.freeze(o);
  }
  return o;
}

describe.each(RULES.map(r => [r.id, r] as const))('rule %s', (_id, rule) => {
  test('declares where it applies and what it does', () => {
    expect(rule.appliesTo.length).toBeGreaterThan(0);
    rule.appliesTo.forEach(v => expect(SOURCE_VIZ_TYPES).toContain(v));
    expect(rule.milestone).toMatch(/^M\d/);
    expect(rule.describe).toMatch(/\S/);
  });

  test.each(SAMPLES.map(s => [JSON.stringify(s), s]))('%s: pure, idempotent, keeps unknown keys', (_l, sample) => {
    const input = deepFreeze({ ...sample, zz_unknown: { keep: 1 } });
    const once = rule.apply(input); // throws on a mutation of the frozen input
    expect(rule.apply(once)).toEqual(once);
    expect(once.zz_unknown).toEqual({ keep: 1 });
  });
});

test('rule ids are unique', () => {
  const ids = RULES.map(r => r.id);
  expect(new Set(ids).size).toBe(ids.length);
});

describe('migrate()', () => {
  test('runs the rules of the source plugin and lists those that changed something', () => {
    expect(migrate({ viz_type: 'sviewer_map_evo', geom_col: 'g' })).toEqual({
      formData: { viz_type: 'sviewer_map', geom_col: 'g', [ORIGIN_KEY]: 'sviewer_map_evo' },
      applied: ['viz-type'],
    });
  });

  test('rules are chosen by the type BEFORE migration', () => {
    const seen: string[] = [];
    const spy = (id: string, appliesTo: string[]) => ({
      id, milestone: 'M0e', appliesTo, describe: id,
      apply: (fd: FormData) => { seen.push(id); return fd; },
    });
    migrate({ viz_type: 'sviewer_map_evo' }, [vizType, spy('evo-only', ['sviewer_map_evo']), spy('v01-only', ['sviewer_map'])]);
    expect(seen).toEqual(['evo-only']);
  });

  test('a migrated evo chart never takes the 0.1 rules', () => {
    const once = migrate({ viz_type: 'sviewer_map_evo', label_col: 'x' }).formData;
    expect(once).not.toHaveProperty('show_legend');
    expect(migrate(once).formData).toEqual(once);
  });

  test('a migrated chart migrates to itself', () => {
    for (const s of SAMPLES) {
      const once = migrate(s).formData;
      expect(migrate(once)).toEqual({ formData: once, applied: [] });
    }
  });

  test('other charts are left alone', () => {
    const pie = { viz_type: 'pie', groupby: ['a'] };
    expect(migrate(pie)).toEqual({ formData: pie, applied: [] });
  });
});

describe('viz-type', () => {
  test('evo chart → sviewer_map, other keys untouched', () => {
    expect(vizType.apply({ viz_type: 'sviewer_map_evo', geom_col: 'g', cat_colors: 'a:#f00' }))
      .toEqual({ viz_type: 'sviewer_map', geom_col: 'g', cat_colors: 'a:#f00' });
  });

  test('already sviewer_map: same object back', () => {
    const fd = { viz_type: 'sviewer_map' };
    expect(vizType.apply(fd)).toBe(fd);
  });
});

describe('label-template (D4)', () => {
  test.each([
    ['label column → template', { label_col: 'name', size_col: 'v' }, { label_template: '{{name}}', size_col: 'v' }],
    ['empty label column → dropped, no template', { label_col: '' }, {}],
    ['null label column → dropped', { label_col: null }, {}],
    ['a template already set wins', { label_col: 'name', label_template: '{{a}} {{b}}' }, { label_template: '{{a}} {{b}}' }],
    ['blank template is replaced', { label_col: 'name', label_template: '  ' }, { label_template: '{{name}}' }],
  ])('%s', (_l, before, after) => {
    expect(labelTemplate.apply({ viz_type: 'sviewer_map', ...before })).toEqual({ viz_type: 'sviewer_map', ...after });
  });

  test('no label column: same object back', () => {
    const fd = { viz_type: 'sviewer_map', label_template: '{{x}}' };
    expect(labelTemplate.apply(fd)).toBe(fd);
  });

  test('only on 0.1 charts (evo charts never had label_col)', () => {
    expect(migrate({ viz_type: 'sviewer_map', label_col: 'n', show_legend: true })).toEqual({
      formData: { viz_type: 'sviewer_map', label_template: '{{n}}', show_legend: true, [ORIGIN_KEY]: 'sviewer_map' },
      applied: ['label-template'],
    });
    expect(migrate({ viz_type: 'sviewer_map_evo', label_col: 'n' }).applied).toEqual(['viz-type']);
  });
});

describe('ramp-palette (D5, via renameRule)', () => {
  test.each([
    ['renamed', { ramp_palette: 'viridis' }, { color_ramp_palette: 'viridis' }],
    ['new key already set wins', { ramp_palette: 'blues', color_ramp_palette: 'greens' }, { color_ramp_palette: 'greens' }],
    ['empty new key is filled', { ramp_palette: 'blues', color_ramp_palette: '' }, { color_ramp_palette: 'blues' }],
  ])('%s', (_l, before, after) => {
    expect(rampPalette.apply({ viz_type: 'sviewer_map_evo', ...before })).toEqual({ viz_type: 'sviewer_map_evo', ...after });
  });

  test('no old key: same object back', () => {
    const fd = { viz_type: 'sviewer_map_evo', color_ramp_palette: 'blues' };
    expect(rampPalette.apply(fd)).toBe(fd);
  });

  test('runs on evo charts only', () => {
    expect(migrate({ viz_type: 'sviewer_map_evo', ramp_palette: 'blues' })).toEqual({
      formData: { viz_type: 'sviewer_map', color_ramp_palette: 'blues', [ORIGIN_KEY]: 'sviewer_map_evo' },
      applied: ['viz-type', 'ramp-palette'],
    });
  });
});

describe('cat-colors (D5, D6)', () => {
  test.each([
    ['JSON (picker) kept, renamed', { cat_colors: '{"a;b":"#000000"}' }, { color_cat_colors: '{"a;b":"#000000"}' }],
    ['typed pairs → JSON', { cat_colors: 'Forêt:#2ca02c; zone:a:#111111' }, { color_cat_colors: '{"Forêt":"#2ca02c","zone:a":"#111111"}' }],
    ['empty → empty', { cat_colors: '' }, { color_cat_colors: '' }],
    ['new key already set wins', { cat_colors: 'a:#000000', color_cat_colors: '{"b":"#111111"}' }, { color_cat_colors: '{"b":"#111111"}' }],
  ])('%s', (_l, before, after) => {
    expect(catColors.apply({ viz_type: 'sviewer_map_evo', ...before })).toEqual({ viz_type: 'sviewer_map_evo', ...after });
  });
});

describe('legend-title (D5)', () => {
  test('renamed', () => {
    expect(legendTitle.apply({ viz_type: 'sviewer_map_evo', legend_color_label: 'Type' })).toEqual({ viz_type: 'sviewer_map_evo', legend_title: 'Type' });
  });
});

describe('legend-off-v01', () => {
  test('0.1 chart without show_legend: off', () => {
    expect(legendOffV01.apply({ viz_type: 'sviewer_map' })).toEqual({ viz_type: 'sviewer_map', show_legend: false });
  });
  test('saved value kept', () => {
    const fd = { viz_type: 'sviewer_map', show_legend: true };
    expect(legendOffV01.apply(fd)).toBe(fd);
  });
  test('evo charts keep evo\'s default (on)', () => {
    expect(migrate({ viz_type: 'sviewer_map_evo' }).formData).not.toHaveProperty('show_legend');
  });
});
