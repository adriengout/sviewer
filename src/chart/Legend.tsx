/**
 * Legend overlay: categories (check boxes to hide them, optional) or the
 * gradient's range. Bottom left, above the map's scale line (D7).
 *
 * Accessibility (D8): a labelled group, native check boxes with their label,
 * the gradient described in words, 12 px text on an opaque background.
 * Clicks outside the interactive rows go through to the map.
 */

import React, { useState } from 'react';
import { LegendData, OTHERS_KEY } from '../core/legend';
import { CAT_OTHER } from '../core/colors';
import { Translate } from '../i18n';

/** Clear of OpenLayers' scale line (bottom: 8px, ~20px high). */
export const LEGEND_BOTTOM = 36;

let ids = 0;

export interface LegendProps {
  legend: LegendData;
  t: Translate;
  /** BCP 47 language for numbers. */
  lang: string;
  /** Hidden category keys. */
  hidden: Set<string>;
  /** Absent = no check boxes. */
  onToggle?: (key: string) => void;
  /** Keys that cannot be unchecked now (the last visible one, D9). */
  locked?: Set<string>;
  maxHeight: number;
}

export default function Legend({ legend, t, lang, hidden, onToggle, locked, maxHeight }: LegendProps) {
  const [id] = useState(() => `sv-legend-${++ids}`);
  const fmt = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: 2 });
  const fill = (text: string, vars: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  const name = (key: string) => (key === '' ? t('emptyCategory') : key);

  const box: React.CSSProperties = {
    position: 'absolute', left: 8, bottom: LEGEND_BOTTOM, zIndex: 5,
    background: 'rgba(255,255,255,0.95)', color: '#1f1f1f', borderRadius: 4,
    padding: '6px 10px', fontSize: 12, lineHeight: 1.5, fontFamily: 'sans-serif',
    maxWidth: 240, maxHeight: Math.max(60, maxHeight - LEGEND_BOTTOM - 8), overflowY: 'auto',
    boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
    pointerEvents: onToggle ? 'auto' : 'none',
  };
  const swatch = (color: string): React.CSSProperties => ({
    width: 12, height: 12, borderRadius: 2, flexShrink: 0, background: color, border: '1px solid rgba(0,0,0,0.45)',
  });
  const text: React.CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

  const row = (key: string, color: string, label: string) => {
    if (!onToggle) {
      return (
        <li key={key} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={swatch(color)} aria-hidden="true" />
          <span style={text}>{label}</span>
        </li>
      );
    }
    const off = hidden.has(key);
    const isLocked = !off && !!locked?.has(key);
    return (
      <li key={key}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: isLocked ? 'not-allowed' : 'pointer' }}>
          <input
            type="checkbox"
            checked={!off}
            disabled={isLocked}
            title={isLocked ? t('legendLastVisible') : undefined}
            onChange={() => onToggle(key)}
            style={{ margin: 0, width: 14, height: 14, flexShrink: 0 }}
          />
          <span style={swatch(off ? '#d9d9d9' : color)} aria-hidden="true" />
          <span style={{ ...text, color: off ? '#595959' : undefined, textDecoration: off ? 'line-through' : undefined }}>{label}</span>
        </label>
      </li>
    );
  };

  const cats = legend.categories;
  const ramp = legend.ramp;
  return (
    <div role="group" aria-labelledby={`${id}-title`} style={box} data-sv-legend="">
      {cats && (
        <>
          <div id={`${id}-title`} style={{ fontWeight: 700, marginBottom: 2 }}>{cats.title}</div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {cats.items.map(it => row(it.key, it.color, name(it.key)))}
            {cats.overflow > 0 && row(OTHERS_KEY, CAT_OTHER, fill(t('legendOthers'), { n: cats.overflow }))}
          </ul>
        </>
      )}
      {ramp && (
        <>
          <div id={`${id}-title`} style={{ fontWeight: 700, marginBottom: 2 }}>{ramp.title}</div>
          <div
            role="img"
            aria-label={fill(t('legendRange'), { min: fmt(ramp.min), max: fmt(ramp.max) })}
            style={{ height: 10, borderRadius: 2, border: '1px solid rgba(0,0,0,0.45)', background: `linear-gradient(to right, ${ramp.stops.join(', ')})` }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }} aria-hidden="true">
            <span>{fmt(ramp.min)}</span>
            <span>{fmt(ramp.max)}</span>
          </div>
        </>
      )}
    </div>
  );
}
