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

test('locked key: disabled check box with a reason', () => {
  render(<Legend legend={cats} t={t} lang="en" hidden={new Set()} onToggle={() => undefined} locked={new Set(['forest'])} maxHeight={300} />);
  const box = screen.getByRole('checkbox', { name: 'forest' }) as HTMLInputElement;
  expect(box.disabled).toBe(true);
  expect(box.title).toBe('At least one category stays shown');
});

test('gradient: range in words, numbers in the UI language', () => {
  render(<Legend legend={ramp} t={translator('fr')} lang="fr" hidden={new Set()} maxHeight={300} />);
  expect(screen.getByRole('img').getAttribute('aria-label')).toBe('De 0,5 à 1 234,57');
});

test.each([['categories + boxes', cats, true], ['gradient', ramp, false]] as const)('no axe violations: %s', async (_l, legend, boxes) => {
  const { container } = render(<Legend legend={legend} t={t} lang="en" hidden={new Set()} onToggle={boxes ? () => undefined : undefined} maxHeight={300} />);
  expect(await axe(container)).toHaveNoViolations();
});
