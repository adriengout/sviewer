/**
 * Superset adapter: the "Category colours" control (Explore, Customize tab).
 * One row per category the chart drew: a colour swatch to pick its colour,
 * a reset button when set. Or type "value:#code" pairs. Stored as JSON
 * (core/colors.ts, D6).
 *
 * Accessibility (D10): every swatch and button has a name, the swatch shows a
 * focus ring, the group is labelled and described.
 */

import React, { useEffect, useRef, useState } from 'react';
import { autoCategoryColors, CAT_OTHER, parseCatColors, parseColorPairs, storeCatColors } from '../core/colors';
import { Translate } from '../i18n';
import { getCategories, subscribeCategories } from './categoryStore';

/** Rows shown; the long tail is summarised. */
const MAX_ROWS = 50;

const MUTED: React.CSSProperties = { fontSize: 12, color: '#595959', padding: '4px 0' };

let ids = 0;

/** <input type="color"> only takes #rrggbb. */
export const toHex6 = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#888888');

interface SwatchProps {
  color: string;
  name: string;
  onPick: (hex: string) => void;
}

/** Colour input behind a swatch. Native "change" (picker closed), not every drag step. */
function Swatch({ color, name, onPick }: SwatchProps) {
  const input = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    const el = input.current;
    if (!el) return undefined;
    const onChange = () => onPick(el.value);
    el.addEventListener('change', onChange);
    return () => el.removeEventListener('change', onChange);
  }, [onPick]);
  return (
    <span
      style={{
        position: 'relative', display: 'inline-block', width: 18, height: 18, flexShrink: 0,
        borderRadius: 3, background: color, border: '1px solid rgba(0,0,0,0.55)',
        outline: focused ? '2px solid #1a73e8' : 'none', outlineOffset: 2,
      }}
    >
      <input
        ref={input}
        type="color"
        aria-label={name}
        defaultValue={toHex6(color)}
        key={color}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', border: 0, padding: 0 }}
      />
    </span>
  );
}

export interface CatColorsControlProps {
  value?: string;
  onChange?: (value: string) => void;
  label?: string;
  description?: string;
  /** From mapStateToProps: the category column and, when Superset gives them, the categories. */
  catCol?: string;
  categories?: string[];
  /** Grouped legend: every category gets a colour (none grey). */
  all?: boolean;
}

export function makeCatColorsControl(t: Translate) {
  const fill = (text: string, vars: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

  return function CatColorsControl({
    value = '', onChange, label, description, catCol, categories: fromState = [], all,
  }: CatColorsControlProps) {
    const [snapshot, setSnapshot] = useState(getCategories);
    useEffect(() => subscribeCategories(() => setSnapshot(getCategories())), []);
    const [id] = useState(() => `sv-cat-colors-${++ids}`);

    const col = catCol || snapshot.col;
    const categories = fromState.length ? fromState : (snapshot.col === col ? snapshot.cats : []);
    const chosen = parseCatColors(value);
    const auto = autoCategoryColors(categories, all ?? snapshot.all);

    const save = (next: Map<string, string>) => onChange?.(storeCatColors(next));
    const setColor = (cat: string, hex: string) => save(new Map(chosen).set(cat, hex));
    const reset = (cat: string) => { const next = new Map(chosen); next.delete(cat); save(next); };
    const resetAll = () => save(new Map([...chosen].filter(([k]) => !categories.includes(k))));
    const commitTyped = (text: string) => {
      const typed = storeCatColors(parseColorPairs(text));
      if (typed !== value) onChange?.(typed);
    };
    const shown = categories.slice(0, MAX_ROWS);
    const name = (cat: string) => (cat === '' ? t('emptyCategory') : cat);

    return (
      <div role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-help`} style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
          <span id={`${id}-label`} style={{ fontSize: 12, fontWeight: 600, color: '#404040' }}>
            {label || t('colorCatColors')}
          </span>
          {categories.some(c => chosen.has(c)) && (
            <button
              type="button"
              onClick={resetAll}
              style={{ border: 0, background: 'none', color: '#1558b0', cursor: 'pointer', fontSize: 12, padding: 0, textDecoration: 'underline' }}
            >
              {t('catColorsResetAll')}
            </button>
          )}
        </div>
        <div id={`${id}-help`} style={MUTED}>{description || t('colorCatColorsHelp')}</div>

        {!col && <div style={MUTED}>{t('catColorsChooseCol')}</div>}
        {col && categories.length === 0 && <div style={MUTED}>{t('catColorsRun')}</div>}

        {col && categories.length > 0 && (
          <>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, maxHeight: 260, overflowY: 'auto', border: '1px solid #d9d9d9', borderRadius: 4 }}>
              {shown.map(cat => {
                const own = chosen.get(cat);
                const color = own || auto.get(cat) || CAT_OTHER;
                return (
                  <li key={cat} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px', borderBottom: '1px solid #f0f0f0', fontSize: 13 }}>
                    <Swatch color={color} name={fill(t('catColorsSwatch'), { cat: name(cat) })} onPick={hex => setColor(cat, hex)} />
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name(cat)}</span>
                    {own && (
                      <button
                        type="button"
                        aria-label={fill(t('catColorsReset'), { cat: name(cat) })}
                        title={fill(t('catColorsReset'), { cat: name(cat) })}
                        onClick={() => reset(cat)}
                        style={{ border: 0, background: 'none', color: '#404040', cursor: 'pointer', fontSize: 14, padding: '0 4px' }}
                      >
                        <span aria-hidden="true">↺</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {categories.length > MAX_ROWS && (
              <div style={MUTED}>{fill(t('catColorsMore'), { n: categories.length - MAX_ROWS })}</div>
            )}
          </>
        )}

        <label htmlFor={`${id}-typed`} style={{ ...MUTED, display: 'block', marginTop: 6 }}>{t('catColorsManual')}</label>
        <input
          id={`${id}-typed`}
          type="text"
          key={value}
          defaultValue={[...chosen].map(([k, c]) => `${k}:${c}`).join('; ')}
          placeholder={t('catColorsManualPlaceholder')}
          onBlur={e => commitTyped(e.currentTarget.value)}
          onKeyDown={e => { if (e.key === 'Enter') commitTyped(e.currentTarget.value); }}
          style={{ width: '100%', boxSizing: 'border-box', padding: '4px 8px', fontSize: 13, border: '1px solid #8c8c8c', borderRadius: 4 }}
        />
      </div>
    );
  };
}
