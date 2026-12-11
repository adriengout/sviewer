/**
 * Legend overlay: categories (check boxes to hide them, optional), grouped
 * when the chart has a group column, or the gradient's range. Bottom left,
 * above the map's scale line (D7).
 *
 * The order of the categories (or groups) is the map's draw order: top of
 * the legend = drawn above. The viewer changes it for the session by drag
 * and drop, or with the up / down buttons (keyboard).
 *
 * Accessibility (D8): a labelled group, native check boxes with their label,
 * a group's box shows "mixed" when part of it is hidden, fold buttons say
 * whether they are expanded, move buttons are named and keep the focus, a
 * polite live region tells the new position, the gradient described in
 * words, 12 px text on an opaque background. Clicks outside the interactive
 * rows go through to the map.
 */

import React, { useEffect, useRef, useState } from 'react';
import { LegendData, LegendGroup, OTHERS_KEY } from '../core/legend';
import { CAT_OTHER } from '../core/colors';
import { Translate } from '../i18n';
import { downloadLegend, legendFileName, legendRows } from './legendImage';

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
  /** Draw order of the top-level entries (groups, or categories), top first. */
  order?: string[];
  /** Drag and drop: `from` takes `to`'s place. Absent = no reordering. */
  onMove?: (from: string, to: string) => void;
  /** Up / down buttons. */
  onStep?: (key: string, delta: -1 | 1) => void;
  /** Back to the automatic order; absent when already automatic. */
  onResetOrder?: () => void;
  /** Chart name, for the PNG file name. */
  sliceName?: string;
  maxHeight: number;
}

const visuallyHidden: React.CSSProperties = {
  position: 'absolute', width: 1, height: 1, padding: 0, margin: -1,
  overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0,
};

export default function Legend({
  legend, t, lang, hidden, onToggle, onToggleGroup, keepOne, order = [], onMove, onStep, onResetOrder, sliceName = '', maxHeight,
}: LegendProps) {
  const [id] = useState(() => `sv-legend-${++ids}`);
  const [folded, setFolded] = useState<Set<string>>(() => new Set());
  const rootRef = useRef<HTMLDivElement>(null);
  const dragKey = useRef<string | null>(null);
  const [dropKey, setDropKey] = useState<string | null>(null);
  // After a move: refocus the same button (its row moved) and announce
  const refocus = useRef<{ key: string; delta: -1 | 1; at: number } | null>(null);
  const [announce, setAnnounce] = useState('');

  const fmt = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: 2 });
  const fill = (text: string, vars: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  const name = (key: string) => (key === '' ? t('emptyCategory') : key);
  const groupName = (key: string) => (key === '' ? t('legendNoGroup') : key);

  const cats = legend.categories;
  const ramp = legend.ramp;
  const pos = new Map(order.map((k, i) => [k, i]));
  const byOrder = <T,>(list: T[], keyOf: (x: T) => string) =>
    list.slice().sort((a, b) => (pos.get(keyOf(a)) ?? 1e9) - (pos.get(keyOf(b)) ?? 1e9));
  const groups = cats?.groups ? byOrder(cats.groups, g => g.key) : undefined;
  const canOrder = !!onStep && order.length > 1;
  const topName = (key: string) => (groups ? groupName(key) : name(key));

  // After each render: the moved row's button takes the focus back (the
  // other direction's when the row reached an edge)
  useEffect(() => {
    const want = refocus.current;
    // Wait for the render that shows the row at its new place
    if (!want || pos.get(want.key) !== want.at) return;
    refocus.current = null;
    const buttons = Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>('[data-sv-move]') || [])
      .filter(b => b.getAttribute('data-sv-key') === want.key);
    const same = buttons.find(b => b.getAttribute('data-sv-move') === String(want.delta));
    (same && !same.disabled ? same : buttons.find(b => !b.disabled))?.focus();
  });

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
    maxWidth: 260, maxHeight: Math.max(60, maxHeight - LEGEND_BOTTOM - 8), overflowY: 'auto',
    boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
    pointerEvents: onToggle || groups || canOrder ? 'auto' : 'none',
  };
  const list: React.CSSProperties = { listStyle: 'none', margin: 0, padding: 0 };
  // Outline only: a ring in the colour, as drawn on the map
  const swatch = (color: string, outline?: boolean): React.CSSProperties => ({
    width: 12, height: 12, borderRadius: 2, flexShrink: 0, boxSizing: 'border-box',
    ...(outline ? { border: `2px solid ${color}` } : { background: color, border: '1px solid rgba(0,0,0,0.45)' }),
  });
  const text: React.CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
  const box14: React.CSSProperties = { margin: 0, width: 14, height: 14, flexShrink: 0 };
  const muted: React.CSSProperties = { fontWeight: 400, color: '#595959' };
  const iconBtn: React.CSSProperties = {
    border: 0, background: 'none', padding: 0, width: 16, height: 16, flexShrink: 0,
    cursor: 'pointer', color: '#1f1f1f', fontSize: 10, lineHeight: 1,
  };

  // --- Reordering: drag handle (mouse) and up / down buttons (keyboard) ---
  const dnd = (key: string) => (canOrder && onMove ? {
    onDragOver: (e: React.DragEvent) => {
      if (dragKey.current === null) return;
      e.preventDefault();
      if (dropKey !== key) setDropKey(key);
    },
    onDragLeave: () => setDropKey(k => (k === key ? null : k)),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      const from = dragKey.current;
      dragKey.current = null;
      setDropKey(null);
      if (from !== null && from !== key) onMove(from, key);
    },
  } : {});
  const dropStyle = (key: string): React.CSSProperties => (dropKey === key ? { boxShadow: 'inset 0 2px 0 #1558b0' } : {});
  const handle = (key: string) => (onMove ? (
    <span
      draggable
      aria-hidden="true"
      title={t('legendOrderHelp')}
      onDragStart={e => {
        dragKey.current = key;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', key);
      }}
      onDragEnd={() => { dragKey.current = null; setDropKey(null); }}
      style={{ cursor: 'grab', color: '#595959', flexShrink: 0, fontSize: 12, lineHeight: 1 }}
    >⠿</span>
  ) : null);
  const arrows = (key: string) => {
    const i = pos.get(key) ?? -1;
    const step = (delta: -1 | 1) => {
      onStep?.(key, delta);
      refocus.current = { key, delta, at: i + delta };
      setAnnounce(fill(t('legendMoved'), { name: topName(key), pos: i + delta + 1, n: order.length }));
    };
    const btn = (delta: -1 | 1, disabled: boolean, label: string, glyph: string) => (
      <button
        type="button"
        data-sv-move={delta}
        data-sv-key={key}
        aria-label={fill(label, { name: topName(key) })}
        title={fill(label, { name: topName(key) })}
        disabled={disabled}
        onClick={() => step(delta)}
        style={{ ...iconBtn, color: disabled ? '#8c8c8c' : '#1f1f1f', cursor: disabled ? 'default' : 'pointer' }}
      >
        <span aria-hidden="true">{glyph}</span>
      </button>
    );
    return (
      <span style={{ display: 'flex', flexShrink: 0, marginLeft: 'auto' }}>
        {btn(-1, i <= 0, t('legendMoveUp'), '▲')}
        {btn(1, i < 0 || i >= order.length - 1, t('legendMoveDown'), '▼')}
      </span>
    );
  };

  // --- One category: plain, or with its check box ---
  const entry = (key: string, color: string, label: string, outline?: boolean) => {
    if (!onToggle) {
      return (
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span style={swatch(color, outline)} aria-hidden="true" />
          <span style={text}>{label}</span>
        </span>
      );
    }
    const off = hidden.has(key);
    const isLocked = !off && lockedKey(key);
    return (
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, cursor: isLocked ? 'not-allowed' : 'pointer' }}>
        <input
          type="checkbox"
          checked={!off}
          disabled={isLocked}
          title={isLocked ? t('legendLastVisible') : undefined}
          onChange={() => onToggle(key)}
          style={box14}
        />
        <span style={swatch(off ? '#d9d9d9' : color, outline)} aria-hidden="true" />
        <span style={{ ...text, color: off ? '#595959' : undefined, textDecoration: off ? 'line-through' : undefined }}>{label}</span>
      </label>
    );
  };
  const row = (key: string, color: string, label: string, top = false, outline = cats?.outline) => (
    <li key={key} style={{ display: 'flex', alignItems: 'center', gap: 4, ...(top ? dropStyle(key) : {}) }} {...(top ? dnd(key) : {})}>
      {top && canOrder && handle(key)}
      {entry(key, color, label, outline)}
      {top && canOrder && arrows(key)}
    </li>
  );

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
      <li key={`g:${g.key}`} style={{ marginTop: 2, ...dropStyle(g.key) }} {...dnd(g.key)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
          {canOrder && handle(g.key)}
          <button
            type="button"
            aria-expanded={!isFolded}
            aria-controls={listId}
            aria-label={fill(t('legendGroupFold'), { group: label })}
            title={fill(t('legendGroupFold'), { group: label })}
            onClick={fold}
            style={iconBtn}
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
          {canOrder && arrows(g.key)}
        </div>
        {!isFolded && (
          <ul id={listId} style={{ ...list, paddingLeft: 20 }}>
            {g.keys.map(k => {
              const it = itemByKey.get(k);
              return it ? row(it.key, it.color, name(it.cat ?? it.key), false, g.outline || cats?.outline) : null;
            })}
          </ul>
        )}
      </li>
    );
  };

  const linkBtn: React.CSSProperties = {
    border: 0, background: 'none', padding: 0, color: '#1558b0', cursor: 'pointer', fontSize: 12,
    textDecoration: 'underline', whiteSpace: 'nowrap', pointerEvents: 'auto',
  };
  const download = () => downloadLegend(legendRows(legend, hidden, order, t, lang), legendFileName(t('legendFilePrefix'), sliceName));
  // Title row: title, then "auto order" and the PNG download
  const title = (titleId: string, label: string, reset: boolean) => (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 2 }}>
      <div id={titleId} style={{ fontWeight: 700 }}>{label}</div>
      <span style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
        {reset && onResetOrder && (
          <button type="button" onClick={onResetOrder} style={linkBtn}>{t('legendOrderReset')}</button>
        )}
        <button
          type="button"
          aria-label={t('legendDownload')}
          title={t('legendDownloadHelp')}
          onClick={download}
          style={{ ...linkBtn, textDecoration: 'none', fontSize: 14, lineHeight: 1 }}
        >
          <span aria-hidden="true">⤓</span>
        </button>
      </span>
    </div>
  );

  return (
    <div ref={rootRef} role="group" aria-labelledby={`${id}-title`} style={box} data-sv-legend="">
      {cats && (
        <>
          {title(`${id}-title`, cats.title, true)}
          {groups ? (
            <ul style={list}>{groups.map(groupBlock)}</ul>
          ) : (
            <ul style={list}>
              {byOrder(cats.items, it => it.key).map(it => row(it.key, it.color, name(it.key), true))}
              {cats.overflow > 0 && row(OTHERS_KEY, CAT_OTHER, fill(t('legendOthers'), { n: cats.overflow }))}
            </ul>
          )}
          <div role="status" aria-live="polite" style={visuallyHidden}>{announce}</div>
        </>
      )}
      {ramp && (
        <>
          {cats ? <div style={{ fontWeight: 700, margin: '6px 0 2px' }}>{ramp.title}</div> : title(`${id}-title`, ramp.title, false)}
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
