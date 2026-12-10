/**
 * The chart: an sViewer iframe fed with GeoJSON over postMessage.
 *
 * Protocol (see sViewer ext/superset/extension.js):
 *   chart → iframe  sv:geojson  { data: FeatureCollection, autoZoom }
 *   iframe → chart  sv:ready    { protocol, capabilities }  (see core/protocol.ts)
 */

import React, { useCallback, useEffect, useRef, useMemo, useState } from 'react';
import { applyDashboardColors, FeatureCollection } from '../core/features';
import { Bridge, LEGACY_BRIDGE, mergeReady, parseReady } from '../core/protocol';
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
  /** On a dashboard, in category mode: loads the dashboard's label colours. */
  labelColors?: (() => Promise<Map<string, string>>) | null;
  /** The chart's own category colours: dashboard colours never replace them. */
  ownCatColors?: Map<string, string>;
  iframe: IframeOptions;
  /** UI language of the messages */
  lang: Lang;
}

const NO_COLORS = new Map<string, string>();

export default function SviewerChart(props: SviewerChartProps) {
  const {
    width, height, sviewerUrl, candidates, resolver, urlParams,
    sliceName, autoZoom, queryError, featureCollection: drawn, iframe, lang,
    labelColors = null, ownCatColors = NO_COLORS,
  } = props;

  // Dashboard label colours, once loaded, recolour categories the chart left automatic
  const [dashColors, setDashColors] = useState<Map<string, string>>(NO_COLORS);
  useEffect(() => {
    if (!labelColors) return undefined;
    let live = true;
    labelColors().then(c => { if (live) setDashColors(c); });
    return () => { live = false; };
  }, [labelColors]);
  const featureCollection = useMemo(
    () => (drawn && labelColors ? applyDashboardColors(drawn, dashColors, ownCatColors) : drawn),
    [drawn, labelColors, dashColors, ownCatColors],
  );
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

  const sendGeoJSON = useCallback((fc: FeatureCollection) => {
    if (!iframeRef.current?.contentWindow) return;
    const targetOrigin = new URL(iframeSrc).origin;
    iframeRef.current.contentWindow.postMessage({ type: 'sv:geojson', data: fc, autoZoom }, targetOrigin);
  }, [iframeSrc, autoZoom]);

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
      }
    }

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [sendGeoJSON, iframeSrc]);

  // Send GeoJSON when featureCollection changes
  useEffect(() => {
    if (!featureCollection) return;
    if (readyRef.current) {
      sendGeoJSON(featureCollection);
    } else {
      pendingRef.current = featureCollection;
    }
  }, [featureCollection, sendGeoJSON]);

  // Reset ready flag when iframe src changes (reload); capture current featureCollection
  useEffect(() => {
    readyRef.current = false;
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

  if (featureCollection !== null && featureCollection.features.length === 0 && !hasLayersParam(urlParams)) {
    return <div style={{ ...centered, color: '#767676' }}>{t('noData')}</div>;
  }

  return (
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
  );
}
