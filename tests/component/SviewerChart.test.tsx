import React from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import SviewerChart, { SviewerChartProps } from '../../src/chart/SviewerChart';
import { buildFeatureCollection } from '../../src/core/features';
import { readSettings } from '../../src/core/settings';
import { DEFAULT_IFRAME } from '../../src/options';
import { colocated } from '../fixtures/rows';

expect.extend(toHaveNoViolations);
afterEach(cleanup);

const fc = buildFeatureCollection(colocated, readSettings({}));

function props(over: Partial<SviewerChartProps> = {}): SviewerChartProps {
  return {
    width: 400, height: 300,
    sviewerUrl: 'https://sv.example/sviewer/', urlParams: '',
    sliceName: 'Test chart', autoZoom: false, queryError: '',
    featureCollection: fc, iframe: DEFAULT_IFRAME, lang: 'fr',
    ...over,
  };
}

/** Message from `source` to the chart's window, as the browser would deliver it. */
function message(data: unknown, source: Window | null) {
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data, source, origin: 'https://sv.example' }));
  });
}

function renderChart(over: Partial<SviewerChartProps> = {}) {
  const utils = render(<SviewerChart {...props(over)} />);
  const iframe = utils.container.querySelector('iframe');
  const post = iframe ? jest.spyOn(iframe.contentWindow!, 'postMessage').mockImplementation(() => undefined) : null;
  return { ...utils, iframe, post };
}

describe('states', () => {
  test('no sViewer URL: configuration hint, no iframe', () => {
    const { container, iframe } = renderChart({ sviewerUrl: '' });
    expect(iframe).toBeNull();
    expect(container.textContent).toMatch(/URL sViewer/);
  });

  test('query error shown', () => {
    const { container, iframe } = renderChart({ queryError: 'boom' });
    expect(iframe).toBeNull();
    expect(container.textContent).toBe('boom');
  });

  test('empty result, no WMS layers: "no data"', () => {
    const { container, iframe } = renderChart({ featureCollection: { type: 'FeatureCollection', features: [] } });
    expect(iframe).toBeNull();
    expect(container.textContent).toMatch(/Aucune donnée/);
  });

  test('empty result but share URL has layers: map still shown', () => {
    const { iframe } = renderChart({ featureCollection: { type: 'FeatureCollection', features: [] }, urlParams: 'layers=a:b' });
    expect(iframe).not.toBeNull();
  });
});

describe('iframe', () => {
  test('src carries ext=superset and the chart title', () => {
    const { iframe } = renderChart();
    const q = new URL(iframe!.src).searchParams;
    expect(q.get('ext')).toBe('superset');
    expect(q.get('title')).toBe('Test chart');
  });

  test('sandbox and referrerpolicy from plugin options', () => {
    const { iframe } = renderChart({ iframe: { sandbox: 'allow-scripts', referrerPolicy: 'no-referrer' } });
    expect(iframe!.getAttribute('sandbox')).toBe('allow-scripts');
    expect(iframe!.getAttribute('referrerpolicy')).toBe('no-referrer');
  });

  test('default options: no referrerpolicy attribute', () => {
    const { iframe } = renderChart();
    expect(iframe!.getAttribute('sandbox')).toBe(DEFAULT_IFRAME.sandbox);
    expect(iframe!.hasAttribute('referrerpolicy')).toBe(false);
  });
});

describe('postMessage bridge', () => {
  test('GeoJSON held until sv:ready, then sent to the sViewer origin only', () => {
    const { iframe, post } = renderChart({ autoZoom: true });
    expect(post).not.toHaveBeenCalled();
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith({ type: 'sv:geojson', data: fc, autoZoom: true }, 'https://sv.example');
  });

  test('sv:ready from another window is ignored', () => {
    const { post } = renderChart();
    message({ type: 'sv:ready' }, window);
    message({ type: 'sv:ready' }, null);
    expect(post).not.toHaveBeenCalled();
  });

  test('malformed messages are ignored', () => {
    const { iframe, post } = renderChart();
    message('sv:ready', iframe!.contentWindow);
    message({ type: 42 }, iframe!.contentWindow);
    message(null, iframe!.contentWindow);
    expect(post).not.toHaveBeenCalled();
  });

  test('new data after ready is sent at once', () => {
    const { iframe, post, rerender } = renderChart();
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    const fc2 = { type: 'FeatureCollection' as const, features: fc.features.slice(0, 3) };
    rerender(<SviewerChart {...props({ featureCollection: fc2 })} />);
    expect(post).toHaveBeenLastCalledWith({ type: 'sv:geojson', data: fc2, autoZoom: false }, 'https://sv.example');
  });
});

describe('capabilities handshake', () => {
  const attr = (el: HTMLIFrameElement | null) =>
    [el!.getAttribute('data-sv-protocol'), el!.getAttribute('data-sv-capabilities')];

  test('before any sv:ready: protocol 0', () => {
    expect(attr(renderChart().iframe)).toEqual(['0', '']);
  });

  test('bare sv:ready (older sViewer): still ready, protocol 0', () => {
    const { iframe, post } = renderChart();
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    expect(post).toHaveBeenCalledTimes(1);
    expect(attr(iframe)).toEqual(['0', '']);
  });

  test('extension sv:ready then core sv:ready: capabilities kept, data sent once', () => {
    const { iframe, post } = renderChart();
    message({ type: 'sv:ready', protocol: 1, capabilities: ['x', 'y'] }, iframe!.contentWindow);
    message({ type: 'sv:ready', hardConfig: {} }, iframe!.contentWindow);
    expect(attr(iframe)).toEqual(['1', 'x y']);
    expect(post).toHaveBeenCalledTimes(1);
  });

  test('core sv:ready then extension sv:ready: upgraded', () => {
    const { iframe } = renderChart();
    message({ type: 'sv:ready', hardConfig: {} }, iframe!.contentWindow);
    message({ type: 'sv:ready', protocol: 1, capabilities: [] }, iframe!.contentWindow);
    expect(attr(iframe)).toEqual(['1', '']);
  });

  test('capabilities from another window are ignored', () => {
    const { iframe } = renderChart();
    message({ type: 'sv:ready', protocol: 1, capabilities: ['evil'] }, window);
    expect(attr(iframe)).toEqual(['0', '']);
  });

  test('new sViewer URL resets to protocol 0 until its sv:ready', () => {
    const { iframe, rerender } = renderChart();
    message({ type: 'sv:ready', protocol: 1, capabilities: ['x'] }, iframe!.contentWindow);
    rerender(<SviewerChart {...props({ sviewerUrl: 'https://other.example/sviewer/' })} />);
    expect(attr(iframe)).toEqual(['0', '']);
  });
});

describe('language', () => {
  test('messages follow lang', () => {
    expect(renderChart({ sviewerUrl: '', lang: 'en' }).container.textContent).toBe('Set the sViewer URL in the chart settings');
    cleanup();
    expect(renderChart({ featureCollection: { type: 'FeatureCollection', features: [] }, lang: 'de' }).container.textContent).toBe('Keine Daten');
    cleanup();
    expect(renderChart({ lang: 'es' }).iframe!.getAttribute('title')).toBe('Mapa sViewer');
  });
});

describe('accessibility (axe)', () => {
  test.each([
    ['map', {}],
    ['no URL', { sviewerUrl: '' }],
    ['error', { queryError: 'boom' }],
    ['no data', { featureCollection: { type: 'FeatureCollection' as const, features: [] } }],
  ])('%s', async (_, over) => {
    const { container } = renderChart(over as Partial<SviewerChartProps>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
