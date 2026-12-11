/**
 * The chart: an sViewer iframe fed with GeoJSON over postMessage.
 *
 * Protocol (see sViewer ext/superset/extension.js):
 *   chart → iframe  sv:geojson  { data: FeatureCollection, autoZoom }
 *   iframe → chart  sv:ready    { protocol, capabilities }  (see core/protocol.ts)
 */

import React, { useCallback, useEffect, useRef, useMemo, useState } from 'react';
import { applyDashboardColors, dashboardColor, FeatureCollection } from '../core/features';
import { LegendData, OTHERS_KEY, visibleFeatures } from '../core/legend';
import { displayOrder, moveKey, orderFeatures, stepKey } from '../core/order';
import { EmptyReason } from '../core/pipeline';
import { CrossValue, crossFiltered, isCrossValue, onMapClick } from '../core/crossFilter';
import Legend from './Legend';
import { Bridge, hasCapability, LEGACY_BRIDGE, mergeReady, parseReady } from '../core/protocol';
import { buildIframeSrc, hasLayersParam } from '../core/sviewerUrl';
import { IframeOptions } from '../options';
import { SviewerResolver } from '../core/resolve';
import { useSviewerBase } from './useSviewerBase';
import { Lang, translator } from '../i18n';

export interface SviewerChartProps {
  width: number;
  height: number;
  /** sViewer base URL from the chart setting (absolute; '' = look it up) */
  sviewerUrl: string;
  /** Where to look when sviewerUrl is empty (integrator option) */
  candidates: string[];
  resolver: SviewerResolver;
  /** query string of a pasted share URL */
  urlParams: string;
  sliceName: string;
  autoZoom: boolean;
  queryError: string;
  /** null = no query result yet */
  featureCollection: FeatureCollection | null;
  /** Why nothing can be drawn; null = something to draw. */
  emptyReason?: EmptyReason | null;
  /** The row limit when the result reached it (data may be cut); 0 = not reached. */
  rowLimitHit?: number;
  /** Cross-filter: its column, and the feature property holding the value. */
  crossFilter?: { col: string; key: string } | null;
  /** This chart's active cross-filter value (from Superset); null = none. */
  crossFilterValue?: CrossValue | null;
  /** Sets (null: removes) the dashboard cross-filter; absent = cannot (Explore, off). */
  onCrossFilter?: ((value: CrossValue | null) => void) | null;
  /** On a dashboard, in category mode: loads the dashboard's label colours. */
  labelColors?: (() => Promise<Map<string, string>>) | null;
  /** The chart's own category colours: dashboard colours never replace them. */
  ownCatColors?: Map<string, string>;
  /** Legend overlay; null = none. */
  legend?: LegendData | null;
  /** Check boxes in the legend. */
  legendToggle?: boolean;
  /** Legend keys unchecked when the map opens. */
  legendHidden?: string[];
  /** Hidden entries go back to legendHidden when this changes (columns, setting). */
  legendScope?: string;
  iframe: IframeOptions;
  /** UI language of the messages */
  lang: Lang;
}

/** Zoom column: time for sViewer to frame the targets before the full set. */
export const ZOOM_SETTLE_MS = 200;
/** Cross-filter hint after a first click: how long it stays. */
export const CROSS_HINT_MS = 6000;

const NO_COLORS = new Map<string, string>();
const NO_KEYS = new Set<string>();
const NO_LIST: string[] = [];

export default function SviewerChart(props: SviewerChartProps) {
  const {
    width, height, sviewerUrl, candidates, resolver, urlParams,
    sliceName, autoZoom, queryError, featureCollection: drawn, iframe, lang,
    labelColors = null, ownCatColors = NO_COLORS,
    legend: rawLegend = null, legendToggle = false, legendScope = '', legendHidden = NO_LIST,
    emptyReason = null, rowLimitHit = 0,
    crossFilter = null, crossFilterValue = null, onCrossFilter = null,
  } = props;

  // Dashboard label colours, once loaded, recolour categories the chart left automatic
  const [dashColors, setDashColors] = useState<Map<string, string>>(NO_COLORS);
  useEffect(() => {
    if (!labelColors) return undefined;
    let live = true;
    labelColors().then(c => { if (live) setDashColors(c); });
    return () => { live = false; };
  }, [labelColors]);
  const colored = useMemo(
    () => (drawn && labelColors ? applyDashboardColors(drawn, dashColors, ownCatColors) : drawn),
    [drawn, labelColors, dashColors, ownCatColors],
  );
  const legend = useMemo<LegendData | null>(() => {
    if (!rawLegend?.categories || !labelColors || dashColors.size === 0) return rawLegend;
    const items = rawLegend.categories.items.map(it => ({ ...it, color: dashboardColor(it.cat ?? it.key, dashColors, ownCatColors) || it.color }));
    return { ...rawLegend, categories: { ...rawLegend.categories, items } };
  }, [rawLegend, labelColors, dashColors, ownCatColors]);

  // Categories unchecked in the legend: this session only, reset with the category column
  const [hiddenState, setHiddenState] = useState<{ scope: string; keys: Set<string> }>(() => ({ scope: '', keys: new Set() }));
  // A new query result gives a new array: compare its content
  const initialKey = legendHidden.join('\u0000');
  const initial = useMemo(() => (initialKey ? new Set(initialKey.split('\u0000')) : NO_KEYS), [initialKey]);
  const hidden = !legendToggle ? NO_KEYS : hiddenState.scope === legendScope ? hiddenState.keys : initial;
  const legendKeys = useMemo(() => {
    const cats = legend?.categories;
    if (!cats) return [];
    return [...cats.items.map(it => it.key), ...(cats.overflow > 0 ? [OTHERS_KEY] : [])];
  }, [legend]);
  const listed = useMemo(() => new Set(legend?.categories?.items.map(it => it.key)), [legend]);
  // Draw order chosen in the legend (groups, or categories): this session only
  const groups = legend?.categories?.groups;
  const [orderState, setOrderState] = useState<{ scope: string; keys: string[] | null }>(() => ({ scope: '', keys: null }));
  const userOrder = orderState.scope === legendScope ? orderState.keys : null;
  const defaultOrderKey = (groups ? groups.map(g => g.key) : (legend?.categories?.items || []).map(it => it.key)).join('\u0000');
  const order = useMemo(
    () => displayOrder(defaultOrderKey ? defaultOrderKey.split('\u0000') : [], userOrder),
    [defaultOrderKey, userOrder],
  );
  const orderKeyProp = groups ? '_sv_group' : '_sv_cat';
  // Cross-filter: Superset's value, or the one just set here until Superset
  // hands it back. Superset never filters the emitting chart: the map does.
  const crossKey = crossFilter?.key || '';
  const [crossLocal, setCrossLocal] = useState<{ from: CrossValue | null; value: CrossValue | null } | null>(null);
  const active = !crossKey ? null : crossLocal && crossLocal.from === crossFilterValue ? crossLocal.value : crossFilterValue;
  const featureCollection = useMemo(() => {
    let fc = colored && hidden.size ? visibleFeatures(colored, hidden, listed) : colored;
    if (fc) fc = crossFiltered(fc, crossKey, active);
    if (fc && userOrder) fc = { ...fc, features: orderFeatures(fc.features, order, f => f.properties[orderKeyProp]) };
    return fc;
  }, [colored, hidden, listed, crossKey, active, userOrder, order, orderKeyProp]);
  // A legend action re-sends the features without re-framing the map
  const quietRef = useRef(false);
  const t = translator(lang);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const readyRef = useRef(false);
  const pendingRef = useRef<FeatureCollection | null>(null);

  const where = useSviewerBase(sviewerUrl, candidates, resolver);
  const base = where.status === 'found' ? where.base : '';

  const iframeSrc = useMemo(
    () => buildIframeSrc(base, urlParams, sliceName),
    [base, urlParams, sliceName],
  );

  // What the sViewer in the iframe supports; features check it before use.
  // Keyed by iframe src: a new sViewer counts as protocol 0 until its sv:ready.
  const [bridgeState, setBridgeState] = useState<{ src: string; bridge: Bridge }>(
    { src: '', bridge: LEGACY_BRIDGE });
  const bridge = bridgeState.src === iframeSrc ? bridgeState.bridge : LEGACY_BRIDGE;

  const post = useCallback((fc: FeatureCollection, zoom: boolean) => {
    if (!iframeRef.current?.contentWindow) return;
    const targetOrigin = new URL(iframeSrc).origin;
    iframeRef.current.contentWindow.postMessage({ type: 'sv:geojson', data: fc, autoZoom: zoom }, targetOrigin);
  }, [iframeSrc]);

  // Zoom column (as evo): sViewer frames everything it receives, so when the
  // map will be framed, send the _sv_zoom features first (framed), then
  // everything without re-framing. sViewer frames the first non-empty data
  // even without autoZoom.
  const zoomTimerRef = useRef<number | null>(null);
  const framedRef = useRef(false);
  const sendGeoJSON = useCallback((fc: FeatureCollection, zoom: boolean = autoZoom) => {
    if (zoomTimerRef.current !== null) {
      window.clearTimeout(zoomTimerRef.current);
      zoomTimerRef.current = null;
    }
    const willFrame = zoom || !framedRef.current;
    if (fc.features.length) framedRef.current = true;
    const targets = willFrame ? fc.features.filter(f => f.properties._sv_zoom === true) : [];
    if (targets.length === 0 || targets.length === fc.features.length) {
      post(fc, zoom);
      return;
    }
    post({ ...fc, features: targets }, true);
    zoomTimerRef.current = window.setTimeout(() => {
      zoomTimerRef.current = null;
      post(fc, false);
    }, ZOOM_SETTLE_MS);
  }, [post, autoZoom]);
  useEffect(() => () => {
    if (zoomTimerRef.current !== null) window.clearTimeout(zoomTimerRef.current);
  }, []);

  // An sViewer without 'clear-on-empty' ignores an empty FeatureCollection: the
  // map would keep the old features, so one entry stays checked.
  const keepOne = !hasCapability(bridge, 'clear-on-empty');
  const setHidden = useCallback((next: Set<string>) => {
    if (keepOne && legendKeys.every(k => next.has(k))) return;
    quietRef.current = true;
    setHiddenState({ scope: legendScope, keys: next });
  }, [keepOne, legendKeys, legendScope]);
  const toggle = useCallback((key: string) => {
    const next = new Set(hidden);
    if (next.has(key)) next.delete(key); else next.add(key);
    setHidden(next);
  }, [hidden, setHidden]);
  // Group check box: show it all if any entry is hidden, else hide it all
  const toggleGroup = useCallback((keys: string[]) => {
    const next = new Set(hidden);
    if (keys.some(k => next.has(k))) keys.forEach(k => next.delete(k));
    else keys.forEach(k => next.add(k));
    setHidden(next);
  }, [hidden, setHidden]);

  const setOrder = useCallback((keys: string[] | null) => {
    quietRef.current = true;
    setOrderState({ scope: legendScope, keys });
  }, [legendScope]);
  const moveEntry = useCallback((from: string, to: string) => setOrder(moveKey(order, from, to)), [order, setOrder]);
  const stepEntry = useCallback((key: string, delta: -1 | 1) => setOrder(stepKey(order, key, delta)), [order, setOrder]);
  const resetOrder = useCallback(() => setOrder(null), [setOrder]);

  const setCross = useCallback((value: CrossValue | null) => {
    if (!onCrossFilter) return;
    setCrossLocal({ from: crossFilterValue, value });
    onCrossFilter(value);
  }, [onCrossFilter, crossFilterValue]);
  // Value of the last click, per cross-filter column
  const lastClickRef = useRef<{ key: string; value: CrossValue } | null>(null);
  // After a first click: what a second one would do (O3). Shown a few
  // seconds; the control's help text says the same, so nothing is lost.
  const [crossHint, setCrossHint] = useState<{ kind: 'set' | 'clear'; value: CrossValue } | null>(null);
  useEffect(() => {
    if (!crossHint) return undefined;
    const timer = setTimeout(() => setCrossHint(null), CROSS_HINT_MS);
    return () => clearTimeout(timer);
  }, [crossHint]);

  // Listen for messages from iframe
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (!iframeRef.current) return;
      // Accept only messages from our iframe (unforgeable source check)
      if (e.source !== iframeRef.current.contentWindow) return;
      if (!e.data || typeof e.data.type !== 'string') return;
      if (e.data.type === 'sv:ready') {
        const next = parseReady(e.data);
        setBridgeState(prev => {
          const current = prev.src === iframeSrc ? prev.bridge : LEGACY_BRIDGE;
          const merged = mergeReady(current, next);
          return merged === current && prev.src === iframeSrc ? prev : { src: iframeSrc, bridge: merged };
        });
        readyRef.current = true;
        const pending = pendingRef.current;
        if (pending) {
          sendGeoJSON(pending);
          pendingRef.current = null;
        }
      } else if (e.data.type === 'sv:click' && crossKey) {
        const value = (e.data.properties as Record<string, unknown> | undefined)?.[crossKey];
        if (!isCrossValue(value)) return;
        const last = lastClickRef.current?.key === crossKey ? lastClickRef.current.value : null;
        const r = onMapClick(last, active, value);
        lastClickRef.current = { key: crossKey, value: r.last };
        if (r.emit !== undefined) setCross(r.emit);
        setCrossHint(r.hint && onCrossFilter ? { kind: r.hint, value } : null);
      }
    }

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [sendGeoJSON, iframeSrc, crossKey, active, setCross, onCrossFilter]);

  // Send GeoJSON when featureCollection changes. A legend action or a
  // cross-filter change re-sends without re-framing.
  const sentActiveRef = useRef<CrossValue | null>(null);
  useEffect(() => {
    if (!featureCollection) return;
    const quiet = quietRef.current || sentActiveRef.current !== active;
    quietRef.current = false;
    sentActiveRef.current = active;
    if (readyRef.current) {
      sendGeoJSON(featureCollection, quiet ? false : autoZoom);
    } else {
      pendingRef.current = featureCollection;
    }
  // autoZoom read at send time; a change of autoZoom alone does not re-send
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featureCollection, sendGeoJSON]);

  // Reset ready flag when iframe src changes (reload); capture current featureCollection
  useEffect(() => {
    readyRef.current = false;
    // A new sViewer frames its first data again
    framedRef.current = false;
    pendingRef.current = featureCollection;
  // featureCollection intentionally excluded — we want the value at src-change time
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iframeSrc]);

  const centered: React.CSSProperties = {
    width, height, display: 'flex',
    alignItems: 'center', justifyContent: 'center',
    fontSize: 14, textAlign: 'center', padding: 16,
  };

  if (where.status === 'pending') {
    return <div style={{ ...centered, color: '#767676' }} aria-busy="true">{t('searching')}</div>;
  }

  if (where.status === 'none' || !iframeSrc) {
    const tried = where.status === 'none' ? where.tried : [];
    return (
      <div style={{ ...centered, color: '#767676', flexDirection: 'column' }}>
        {tried.length > 0 && <p style={{ margin: 0 }}>{t('notFoundAt')} {tried.join(', ')}</p>}
        <p style={{ margin: 0 }}>{t('needUrl')}</p>
      </div>
    );
  }

  if (queryError) {
    return <div style={{ ...centered, color: '#c62828' }}>{queryError}</div>;
  }

  // Nothing to draw: say why. Over the map when it shows WMS data anyway.
  const fill = (text: string, vars: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  const num = (n: number) => n.toLocaleString(lang);
  const emptyText = !emptyReason ? (drawn && drawn.features.length === 0 ? t('noData') : '')
    : emptyReason.kind === 'noRows' ? t('emptyNoRows')
      : emptyReason.kind === 'noColumn' ? t('emptyNoColumn')
        : emptyReason.kind === 'allBlank' ? fill(t('emptyAllBlank'), { col: emptyReason.col, n: num(emptyReason.rows) })
          : `${fill(t('emptyInvalid'), { col: emptyReason.col, invalid: num(emptyReason.invalid), blank: num(emptyReason.blank) })} ${
            t(emptyReason.latlon ? 'emptyHintLatLon' : 'emptyHintGeoJSON')}`;
  const hasLayers = hasLayersParam(urlParams);
  const hint = crossFilter && crossHint
    ? fill(t(crossHint.kind === 'clear' ? 'crossFilterHintClear' : 'crossFilterHintSet'), { col: crossFilter.col, value: String(crossHint.value) })
    : '';
  if (emptyText && !hasLayers) {
    return <div role="status" style={{ ...centered, color: '#595959' }}>{emptyText}</div>;
  }
  const banner = (top: number, colors: React.CSSProperties): React.CSSProperties => ({
    position: 'absolute', top, left: '50%', transform: 'translateX(-50%)', zIndex: 5, maxWidth: '80%',
    borderRadius: 4, padding: '3px 10px', fontSize: 12, fontFamily: 'sans-serif', textAlign: 'center',
    pointerEvents: 'none', boxShadow: '0 1px 4px rgba(0,0,0,0.25)', ...colors,
  });

  return (
    <div style={{ position: 'relative', width, height }}>
    <iframe
      ref={iframeRef}
      src={iframeSrc}
      width={width}
      height={height}
      style={{ border: 'none', display: 'block' }}
      title={t('iframeTitle')}
      sandbox={iframe.sandbox}
      referrerPolicy={(iframe.referrerPolicy || undefined) as React.HTMLAttributeReferrerPolicy}
      allowFullScreen
      data-sv-source={where.source}
      data-sv-protocol={bridge.protocol}
      data-sv-capabilities={bridge.capabilities.join(' ')}
    />
    {(rowLimitHit > 0 || emptyText || active !== null || hint) && (
      <div role="status">
        {rowLimitHit > 0 && (
          <div style={banner(8, { background: 'rgba(250,173,20,0.95)', color: '#442a00' })}>
            {fill(t('rowLimitHit'), { n: num(rowLimitHit) })}
          </div>
        )}
        {emptyText && (
          <div style={banner(rowLimitHit > 0 ? 36 : 8, { background: 'rgba(255,255,255,0.95)', color: '#1f1f1f' })}>{emptyText}</div>
        )}
        {crossFilter && active !== null && (
          <div style={{
            ...banner(8 + (rowLimitHit > 0 ? 28 : 0) + (emptyText ? 28 : 0), { background: 'rgba(255,255,255,0.95)', color: '#1f1f1f' }),
            pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: 4, padding: '2px 2px 2px 10px', whiteSpace: 'nowrap',
          }}>
            <span>{fill(t('crossFilterActive'), { col: crossFilter.col, value: String(active) })}</span>
            {onCrossFilter && (
              <button
                type="button"
                aria-label={t('crossFilterClear')}
                title={t('crossFilterClear')}
                onClick={() => setCross(null)}
                style={{ border: 0, background: 'none', color: '#1f1f1f', cursor: 'pointer', fontSize: 14, padding: '0 6px', minWidth: 24, minHeight: 24 }}
              >
                <span aria-hidden="true">✕</span>
              </button>
            )}
          </div>
        )}
        {hint && (
          <div style={banner(8 + (rowLimitHit > 0 ? 28 : 0) + (emptyText ? 28 : 0) + (crossFilter && active !== null ? 28 : 0),
            { background: 'rgba(31,31,31,0.9)', color: '#ffffff' })}>{hint}</div>
        )}
      </div>
    )}
    {legend && (
      <Legend
        legend={legend}
        t={t}
        lang={lang}
        hidden={hidden}
        onToggle={legendToggle && legend.categories ? toggle : undefined}
        onToggleGroup={legendToggle && legend.categories?.groups ? toggleGroup : undefined}
        keepOne={keepOne}
        order={order}
        onMove={moveEntry}
        onStep={stepEntry}
        onResetOrder={userOrder ? resetOrder : undefined}
        sliceName={sliceName}
        maxHeight={height}
      />
    )}
    </div>
  );
}
