import { renderLabel, templateColumns } from '../../src/core/label';

describe('templateColumns', () => {
  test.each([
    ['', []],
    ['plain text', []],
    ['{{name}}', ['name']],
    ['{{ name }} ({{town}}) {{name}}', ['name', 'town']],
    ['{{}} {{ }} {{a b}}', ['a b']],
    ['{{ unclosed', []],
  ])('%j → %j', (t, cols) => {
    expect(templateColumns(t)).toEqual(cols);
  });
});

describe('renderLabel', () => {
  const props = { name: 'Rennes', pop: 222485, none: null, zero: 0, empty: '' };
  test.each([
    ['{{name}}', 'Rennes'],
    ['{{name}} ({{pop}})', 'Rennes (222485)'],
    ['{{ name }}', 'Rennes'],
    ['{{zero}}', '0'],
    ['{{none}}', ''],
    ['{{missing}} {{name}}', 'Rennes'],
    ['{{empty}}', ''],
    ['fixed', 'fixed'],
  ])('%j → %j', (t, out) => {
    expect(renderLabel(t, props)).toBe(out);
  });
});
