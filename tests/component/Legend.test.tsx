import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import Legend from '../../src/chart/Legend';
import { LegendData, OTHERS_KEY } from '../../src/core/legend';
import { translator } from '../../src/i18n';

expect.extend(toHaveNoViolations);
afterEach(cleanup);

const t = translator('en');
const cats: LegendData = { categories: { title: 'Type', items: [{ key: 'forest', color: '#4e79a7' }, { key: '', color: '#f28e2b' }], overflow: 3 } };
const ramp: LegendData = { ramp: { title: 'Area', min: 0.5, max: 1234.5678, stops: ['#fff', '#000'] } };

test('categories: labelled group, empty category and others row named', () => {
  render(<Legend legend={cats} t={t} lang="en" hidden={new Set()} maxHeight={300} />);
  expect(screen.getByRole('group', { name: 'Type' })).toBeTruthy();
  expect(screen.getByText('(empty)')).toBeTruthy();
  expect(screen.getByText('Others (3)')).toBeTruthy();
  expect(screen.queryByRole('checkbox')).toBeNull();
});

test('check boxes: one per row, unchecked when hidden, toggle reports the key', () => {
  const onToggle = jest.fn();
  render(<Legend legend={cats} t={t} lang="en" hidden={new Set([OTHERS_KEY])} onToggle={onToggle} maxHeight={300} />);
  const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
  expect(boxes.map(b => b.checked)).toEqual([true, true, false]);
  fireEvent.click(screen.getByRole('checkbox', { name: 'forest' }));
  expect(onToggle).toHaveBeenCalledWith('forest');
});

test('keep one: the last visible entry is disabled, with a reason', () => {
  render(<Legend legend={cats} t={t} lang="en" hidden={new Set(['', OTHERS_KEY])} onToggle={() => undefined} keepOne maxHeight={300} />);
  const box = screen.getByRole('checkbox', { name: 'forest' }) as HTMLInputElement;
  expect(box.disabled).toBe(true);
  expect(box.title).toBe('At least one category stays shown');
});

const g = (group: string, cat: string) => `${group}\u0001${cat}`;
const grouped: LegendData = {
  categories: {
    title: 'Type', overflow: 0,
    items: [
      { key: g('Zones', 'forest'), color: '#4e79a7', cat: 'forest', group: 'Zones' },
      { key: g('Zones', 'lake'), color: '#f28e2b', cat: 'lake', group: 'Zones' },
      { key: g('', 'forest'), color: '#4e79a7', cat: 'forest', group: '' },
    ],
    groups: [{ key: 'Zones', keys: [g('Zones', 'forest'), g('Zones', 'lake')] }, { key: '', keys: [g('', 'forest')] }],
  },
};

describe('groups', () => {
  test('headings with counts, empty group named, categories listed under them', () => {
    render(<Legend legend={grouped} t={t} lang="en" hidden={new Set()} maxHeight={300} />);
    expect(screen.getByText('Zones')).toBeTruthy();
    expect(screen.getByText('(no group)')).toBeTruthy();
    expect(screen.getAllByText('forest')).toHaveLength(2);
  });

  test('fold button: expanded state, hides and shows the group\'s categories', () => {
    render(<Legend legend={grouped} t={t} lang="en" hidden={new Set()} maxHeight={300} />);
    const fold = screen.getByRole('button', { name: 'Categories of group Zones' });
    expect(fold.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(fold);
    expect(fold.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('lake')).toBeNull();
    fireEvent.click(fold);
    expect(screen.getByText('lake')).toBeTruthy();
  });

  test('group box: mixed when part hidden, reports the group\'s keys', () => {
    const onToggleGroup = jest.fn();
    render(<Legend legend={grouped} t={t} lang="en" hidden={new Set([g('Zones', 'lake')])}
      onToggle={() => undefined} onToggleGroup={onToggleGroup} maxHeight={300} />);
    const box = screen.getByRole('checkbox', { name: /Zones/ }) as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    expect(box.checked).toBe(false);
    fireEvent.click(box);
    expect(onToggleGroup).toHaveBeenCalledWith([g('Zones', 'forest'), g('Zones', 'lake')]);
  });

  test('keep one: the group holding every visible entry cannot be hidden', () => {
    render(<Legend legend={grouped} t={t} lang="en" hidden={new Set([g('', 'forest')])}
      onToggle={() => undefined} onToggleGroup={() => undefined} keepOne maxHeight={300} />);
    expect((screen.getByRole('checkbox', { name: /Zones/ }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('checkbox', { name: /no group/ }) as HTMLInputElement).disabled).toBe(false);
  });

  test('no axe violations', async () => {
    const { container } = render(<Legend legend={grouped} t={t} lang="en" hidden={new Set([g('Zones', 'lake')])}
      onToggle={() => undefined} onToggleGroup={() => undefined} maxHeight={300} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

test('gradient: range in words, numbers in the UI language', () => {
  render(<Legend legend={ramp} t={translator('fr')} lang="fr" hidden={new Set()} maxHeight={300} />);
  expect(screen.getByRole('img').getAttribute('aria-label')).toBe('De 0,5 à 1 234,57');
});

test.each([['categories + boxes', cats, true], ['gradient', ramp, false]] as const)('no axe violations: %s', async (_l, legend, boxes) => {
  const { container } = render(<Legend legend={legend} t={t} lang="en" hidden={new Set()} onToggle={boxes ? () => undefined : undefined} maxHeight={300} />);
  expect(await axe(container)).toHaveNoViolations();
});
