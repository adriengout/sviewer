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

describe('reorder (M4)', () => {
  const three: LegendData = { categories: { title: 'Type', overflow: 1, items: ['a', 'b', 'c'].map(key => ({ key, color: '#000000' })) } };

  test('rows in the given order; others stay last, without controls', () => {
    render(<Legend legend={three} t={t} lang="en" hidden={new Set()} order={['c', 'a', 'b']} onStep={() => undefined} onMove={() => undefined} maxHeight={300} />);
    const labels = screen.getAllByRole('listitem').map(li => li.textContent);
    expect(labels).toEqual(['⠿c▲▼', '⠿a▲▼', '⠿b▲▼', 'Others (1)']);
  });

  test('named up / down buttons, disabled at the edges; a step keeps the focus and is announced', () => {
    const onStep = jest.fn();
    const { rerender } = render(<Legend legend={three} t={t} lang="en" hidden={new Set()} order={['a', 'b', 'c']} onStep={onStep} maxHeight={300} />);
    expect((screen.getByRole('button', { name: 'Move a up (drawn above)' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Move c down (drawn below)' }) as HTMLButtonElement).disabled).toBe(true);
    const up = screen.getByRole('button', { name: 'Move b up (drawn above)' });
    up.focus();
    fireEvent.click(up);
    expect(onStep).toHaveBeenCalledWith('b', -1);
    rerender(<Legend legend={three} t={t} lang="en" hidden={new Set()} order={['b', 'a', 'c']} onStep={onStep} maxHeight={300} />);
    // b is at the top now: its up button is disabled, focus moves to its down button
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move b down (drawn below)' }));
    expect(screen.getByRole('status').textContent).toBe('b: position 1 of 3');
  });

  test('drag a row onto another: onMove(from, to)', () => {
    const onMove = jest.fn();
    const { container } = render(<Legend legend={three} t={t} lang="en" hidden={new Set()} order={['a', 'b', 'c']} onStep={() => undefined} onMove={onMove} maxHeight={300} />);
    const handles = container.querySelectorAll('[draggable="true"]');
    const rows = screen.getAllByRole('listitem');
    const dataTransfer = { setData: () => undefined, effectAllowed: '' };
    fireEvent.dragStart(handles[2], { dataTransfer });
    fireEvent.dragOver(rows[0], { dataTransfer });
    fireEvent.drop(rows[0], { dataTransfer });
    expect(onMove).toHaveBeenCalledWith('c', 'a');
  });

  test('reset button only when the order was changed', () => {
    const onReset = jest.fn();
    const { rerender } = render(<Legend legend={three} t={t} lang="en" hidden={new Set()} order={['a', 'b', 'c']} onStep={() => undefined} maxHeight={300} />);
    expect(screen.queryByRole('button', { name: 'Auto order' })).toBeNull();
    rerender(<Legend legend={three} t={t} lang="en" hidden={new Set()} order={['b', 'a', 'c']} onStep={() => undefined} onResetOrder={onReset} maxHeight={300} />);
    fireEvent.click(screen.getByRole('button', { name: 'Auto order' }));
    expect(onReset).toHaveBeenCalled();
  });

  test('groups reorder as a whole', () => {
    const onStep = jest.fn();
    render(<Legend legend={grouped} t={t} lang="en" hidden={new Set()} order={['', 'Zones']} onStep={onStep} maxHeight={300} />);
    fireEvent.click(screen.getByRole('button', { name: 'Move Zones up (drawn above)' }));
    expect(onStep).toHaveBeenCalledWith('Zones', -1);
    expect(screen.getAllByRole('button', { name: /^Move/ })).toHaveLength(4);
  });

  test('no axe violations with every control', async () => {
    const { container } = render(<Legend legend={three} t={t} lang="en" hidden={new Set(['b'])} order={['b', 'a', 'c']}
      onToggle={() => undefined} onStep={() => undefined} onMove={() => undefined} onResetOrder={() => undefined} maxHeight={300} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

test('outline: ring swatches for outlined entries only', () => {
  const outlined: LegendData = { ...grouped, categories: { ...grouped.categories!, groups: [{ ...grouped.categories!.groups![0], outline: true }, grouped.categories!.groups![1]] } };
  const { container } = render(<Legend legend={outlined} t={t} lang="en" hidden={new Set()} maxHeight={300} />);
  const swatches = Array.from(container.querySelectorAll<HTMLElement>('span[aria-hidden="true"][style*="width: 12px"]'));
  expect(swatches.map(el => el.style.background === '')).toEqual([true, true, false]);
});

test('download button: named, on categories and gradient legends', () => {
  render(<Legend legend={cats} t={t} lang="en" hidden={new Set()} maxHeight={300} />);
  expect(screen.getByRole('button', { name: 'Download the legend (PNG)' })).toBeTruthy();
  cleanup();
  render(<Legend legend={ramp} t={t} lang="en" hidden={new Set()} maxHeight={300} />);
  expect(screen.getByRole('button', { name: 'Download the legend (PNG)' }).style.pointerEvents).toBe('auto');
});

test('gradient: range in words, numbers in the UI language', () => {
  render(<Legend legend={ramp} t={translator('fr')} lang="fr" hidden={new Set()} maxHeight={300} />);
  expect(screen.getByRole('img').getAttribute('aria-label')).toBe('De 0,5 à 1 234,57');
});

test.each([['categories + boxes', cats, true], ['gradient', ramp, false]] as const)('no axe violations: %s', async (_l, legend, boxes) => {
  const { container } = render(<Legend legend={legend} t={t} lang="en" hidden={new Set()} onToggle={boxes ? () => undefined : undefined} maxHeight={300} />);
  expect(await axe(container)).toHaveNoViolations();
});
