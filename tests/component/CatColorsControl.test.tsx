import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { makeCatColorsControl } from '../../src/superset/CatColorsControl';
import { publishCategories } from '../../src/superset/categoryStore';
import { translator } from '../../src/i18n';

expect.extend(toHaveNoViolations);
afterEach(cleanup);

const CatColorsControl = makeCatColorsControl(translator('en'));

function setup(props: Partial<React.ComponentProps<typeof CatColorsControl>> = {}) {
  const onChange = jest.fn();
  const utils = render(<CatColorsControl catCol="type" categories={['forest', 'meadow', '']} onChange={onChange} {...props} />);
  return { ...utils, onChange };
}

test('one named swatch per category; the empty category is named', () => {
  setup();
  expect(screen.getByLabelText('Colour of forest')).toBeTruthy();
  expect(screen.getByLabelText('Colour of (empty)')).toBeTruthy();
});

test('picking a colour stores JSON', () => {
  const { onChange } = setup();
  const input = screen.getByLabelText('Colour of meadow') as HTMLInputElement;
  input.value = '#123456';
  act(() => { input.dispatchEvent(new Event('change')); });
  expect(onChange).toHaveBeenCalledWith('{"meadow":"#123456"}');
});

test('a chosen colour has a named reset button; reset all keeps colours of absent categories', () => {
  const { onChange } = setup({ value: '{"forest":"#000000","gone":"#ffffff"}' });
  fireEvent.click(screen.getByRole('button', { name: 'Automatic colour for forest' }));
  expect(onChange).toHaveBeenLastCalledWith('{"gone":"#ffffff"}');
  fireEvent.click(screen.getByRole('button', { name: 'Reset all' }));
  expect(onChange).toHaveBeenLastCalledWith('{"gone":"#ffffff"}');
});

test('typed pairs become JSON on Enter; clearing the field clears the colours', () => {
  const { onChange } = setup({ value: '{"forest":"#000000"}' });
  const typed = screen.getByLabelText(/Or type the codes/) as HTMLInputElement;
  expect(typed.value).toBe('forest:#000000');
  fireEvent.change(typed, { target: { value: 'forest:#111111; a:b:#222222' } });
  fireEvent.keyDown(typed, { key: 'Enter' });
  expect(onChange).toHaveBeenLastCalledWith('{"forest":"#111111","a:b":"#222222"}');
  fireEvent.change(typed, { target: { value: '' } });
  fireEvent.blur(typed);
  expect(onChange).toHaveBeenLastCalledWith('');
});

test('no category column / no categories yet: says what to do', () => {
  const { rerender } = setup({ catCol: '', categories: [] });
  expect(screen.getByText('Choose a category column first.')).toBeTruthy();
  rerender(<CatColorsControl catCol="other" categories={[]} />);
  expect(screen.getByText(/Click "Update chart"/)).toBeTruthy();
});

test('falls back to the categories the chart published', () => {
  act(() => publishCategories('kind', ['zone', 'parcel']));
  setup({ catCol: 'kind', categories: [] });
  expect(screen.getByLabelText('Colour of parcel')).toBeTruthy();
});

test('focus on a swatch is visible (D10)', () => {
  setup();
  const input = screen.getByLabelText('Colour of forest');
  fireEvent.focus(input);
  expect((input.parentElement as HTMLElement).style.outline).toMatch(/solid/);
});

test('no axe violations', async () => {
  const { container } = setup({ value: '{"forest":"#000000"}' });
  expect(await axe(container)).toHaveNoViolations();
});

test('grouped legend (all): categories past the palette get a colour, not grey', () => {
  const cats = Array.from({ length: 14 }, (_, i) => `c${i}`);
  const swatchOf = () => (screen.getByLabelText('Colour of c13') as HTMLInputElement).defaultValue;
  setup({ categories: cats });
  expect(swatchOf()).toBe('#8c8c8c');
  cleanup();
  setup({ categories: cats, all: true });
  expect(swatchOf()).not.toBe('#8c8c8c');
});
