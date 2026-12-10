/**
 * Legend overlay: categories (check boxes to hide them, optional), grouped
 * when the chart has a group column, or the gradient's range. Bottom left,
 * above the map's scale line (D7).
 *
 * Accessibility (D8): a labelled group, native check boxes with their label,
 * a group's box shows "mixed" when part of it is hidden, fold buttons say
 * whether they are expanded, the gradient described in words, 12 px text on
 * an opaque background. Clicks outside the interactive rows go through to
 * the map.
 */

import React, { useState } from 'react';
import { LegendData, LegendGroup, OTHERS_KEY } from '../core/legend';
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
  /** Hidden legend keys. */
  hidden: Set<string>;
  /** Absent = no check boxes. */
  onToggle?: (key: string) => void;
  /** Group check box: hide the whole group, or show it all. */
  onToggleGroup?: (keys: string[]) => void;
  /** At least one entry stays visible (sViewer without 'clear-on-empty', D9). */
  keepOne?: boolean;
  maxHeight: number;
}

export default function Legend({ legend, t, lang, hidden, onToggle, onToggleGroup, keepOne, maxHeight }: LegendProps) {
  const [id] = useState(() => `sv-legend-${++ids}`);
  const [folded, setFolded] = useState<Set<string>>(() => new Set());
  const fmt = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: 2 });
  const fill = (text: string, vars: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  const name = (key: string) => (key === '' ? t('emptyCategory') : key);
  const groupName = (key: string) => (key === '' ? t('legendNoGroup') : key);

  const cats = legend.categories;
  const ramp = legend.ramp;
  const groups = cats?.groups;

  // Keys still visible, for the "keep one" lock
  const allKeys = cats ? [...cats.items.map(it => it.key), ...(cats.overflow > 0 ? [OTHERS_KEY] : [])] : [];
  const visible = allKeys.filter(k => !hidden.has(k));
  const lockedKey = (key: string) => !!keepOne && visible.length === 1 && visible[0] === key;
  const lockedGroup = (g: LegendGroup) =>
    !!keepOne && g.keys.every(k => !hidden.has(k)) && visible.every(k => g.keys.includes(k));

  const box: React.CSSProperties = {
    position: 'absolute', left: 8, bottom: LEGEND_BOTTOM, zIndex: 5,
    background: 'rgba(255,255,255,0.95)', color: '#1f1f1f', borderRadius: 4,
    padding: '6px 10px', fontSize: 12, lineHeight: 1.5, fontFamily: 'sans-serif',
    maxWidth: 240, maxHeight: Math.max(60, maxHeight - LEGEND_BOTTOM - 8), overflowY: 'auto',
    boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
    pointerEvents: onToggle || groups ? 'auto' : 'none',
  };
  const list: React.CSSProperties = { listStyle: 'none', margin: 0, padding: 0 };
  const swatch = (color: string): React.CSSProperties => ({
    width: 12, height: 12, borderRadius: 2, flexShrink: 0, background: color, border: '1px solid rgba(0,0,0,0.45)',
  });
  const text: React.CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
  const box14: React.CSSProperties = { margin: 0, width: 14, height: 14, flexShrink: 0 };
  const muted: React.CSSProperties = { fontWeight: 400, color: '#595959' };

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
    const isLocked = !off && lockedKey(key);
    return (
      <li key={key}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: isLocked ? 'not-allowed' : 'pointer' }}>
          <input
            type="checkbox"
            checked={!off}
            disabled={isLocked}
            title={isLocked ? t('legendLastVisible') : undefined}
            onChange={() => onToggle(key)}
            style={box14}
          />
          <span style={swatch(off ? '#d9d9d9' : color)} aria-hidden="true" />
          <span style={{ ...text, color: off ? '#595959' : undefined, textDecoration: off ? 'line-through' : undefined }}>{label}</span>
        </label>
      </li>
    );
  };

  const itemByKey = new Map((cats?.items || []).map(it => [it.key, it]));

  const groupBlock = (g: LegendGroup, i: number) => {
    const isFolded = folded.has(g.key);
    const nHidden = g.keys.filter(k => hidden.has(k)).length;
    const label = groupName(g.key);
    const listId = `${id}-g${i}`;
    const fold = () => setFolded(prev => {
      const next = new Set(prev);
      if (next.has(g.key)) next.delete(g.key); else next.add(g.key);
      return next;
    });
    const isLocked = lockedGroup(g);
    const heading = (
      <span style={text}>
        {label} <span style={muted}>({g.keys.length})</span>
      </span>
    );
    return (
      <li key={`g:${g.key}`} style={{ marginTop: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
          <button
            type="button"
            aria-expanded={!isFolded}
            aria-controls={listId}
            aria-label={fill(t('legendGroupFold'), { group: label })}
            title={fill(t('legendGroupFold'), { group: label })}
            onClick={fold}
            style={{ border: 0, background: 'none', padding: 0, width: 16, height: 16, flexShrink: 0, cursor: 'pointer', color: '#1f1f1f', fontSize: 10, lineHeight: 1 }}
          >
            <span aria-hidden="true">{isFolded ? '▶' : '▼'}</span>
          </button>
          {onToggleGroup ? (
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, cursor: isLocked ? 'not-allowed' : 'pointer' }}>
              <input
                type="checkbox"
                checked={nHidden === 0}
                ref={el => { if (el) el.indeterminate = nHidden > 0 && nHidden < g.keys.length; }}
                disabled={isLocked}
                title={isLocked ? t('legendLastVisible') : undefined}
                onChange={() => onToggleGroup(g.keys)}
                style={box14}
              />
              {heading}
            </label>
          ) : heading}
        </div>
        {!isFolded && (
          <ul id={listId} style={{ ...list, paddingLeft: 20 }}>
            {g.keys.map(k => {
              const it = itemByKey.get(k);
              return it ? row(it.key, it.color, name(it.cat ?? it.key)) : null;
            })}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div role="group" aria-labelledby={`${id}-title`} style={box} data-sv-legend="">
      {cats && (
        <>
          <div id={`${id}-title`} style={{ fontWeight: 700, marginBottom: 2 }}>{cats.title}</div>
          {groups ? (
            <ul style={list}>{groups.map(groupBlock)}</ul>
          ) : (
            <ul style={list}>
              {cats.items.map(it => row(it.key, it.color, name(it.key)))}
              {cats.overflow > 0 && row(OTHERS_KEY, CAT_OTHER, fill(t('legendOthers'), { n: cats.overflow }))}
            </ul>
          )}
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
