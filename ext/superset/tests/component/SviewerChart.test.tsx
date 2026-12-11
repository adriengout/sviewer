import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import SviewerChart, { CROSS_HINT_MS, SviewerChartProps } from '../../src/chart/SviewerChart';
import { buildFeatureCollection } from '../../src/core/features';
import { readSettings } from '../../src/core/settings';
import { DEFAULT_IFRAME } from '../../src/options';
import { createResolver, Probe } from '../../src/core/resolve';
import { colocated } from '../fixtures/rows';

expect.extend(toHaveNoViolations);
afterEach(cleanup);

const fc = buildFeatureCollection(colocated, readSettings({}));

function props(over: Partial<SviewerChartProps> = {}): SviewerChartProps {
  return {
    width: 400, height: 300,
    sviewerUrl: 'https://sv.example/sviewer/', urlParams: '',
    candidates: [], resolver: createResolver(async () => false, () => 'https://superset.example/explore/'),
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
  test('no sViewer URL, no candidates: configuration hint, no iframe', () => {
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

  test('reason for an empty map, in the UI language', () => {
    const { container } = renderChart({
      featureCollection: { type: 'FeatureCollection', features: [] },
      emptyReason: { kind: 'invalid', col: 'geom', invalid: 1200, blank: 3, latlon: false }, lang: 'en',
    });
    expect(container.textContent).toBe(`No valid geometry in "geom". Rows skipped: ${(1200).toLocaleString('en')} invalid, 3 empty. The column must hold GeoJSON geometry, for example ST_AsGeoJSON(geom) in PostGIS.`);
    expect(container.querySelector('[role="status"]')).not.toBeNull();
  });

  test('empty map over WMS data: reason as a banner over the map; row limit banner', () => {
    const { iframe, getAllByRole } = renderChart({
      featureCollection: { type: 'FeatureCollection', features: [] }, urlParams: 'layers=a:b',
      emptyReason: { kind: 'noRows' }, rowLimitHit: 0,
    });
    expect(iframe).not.toBeNull();
    expect(getAllByRole('status')[0].textContent).toMatch(/aucune ligne/);
    cleanup();
    const limited = renderChart({ rowLimitHit: 2000, lang: 'en' });
    expect(limited.getByRole('status').textContent).toBe(`Limit of ${(2000).toLocaleString('en')} rows reached: data may be cut`);
  });

  test('empty result but share URL has layers: map still shown', () => {
    const { iframe } = renderChart({ featureCollection: { type: 'FeatureCollection', features: [] }, urlParams: 'layers=a:b' });
    expect(iframe).not.toBeNull();
  });
});

describe('iframe', () => {
  test('src carries ext=superset,print and the chart title', () => {
    const { iframe } = renderChart();
    const q = new URL(iframe!.src).searchParams;
    expect(q.get('ext')).toBe('superset,print');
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
    ['banners: row limit, cross-filter', { rowLimitHit: 2000, crossFilter: { col: 'town', key: 'town' }, crossFilterValue: 'A', onCrossFilter: () => undefined }],
  ])('%s', async (_, over) => {
    const { container } = renderChart(over as Partial<SviewerChartProps>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('sViewer lookup (no URL in the chart)', () => {
  const page = () => 'https://superset.example/explore/?slice_id=1';

  /** Probe whose answers the test releases by hand. */
  function manualProbe(answers: Record<string, boolean>) {
    const calls: string[] = [];
    let release: () => void = () => undefined;
    const gate = new Promise<void>(r => { release = r; });
    const probe: Probe = async base => { calls.push(base); await gate; return !!answers[base]; };
    return { probe, calls, release: () => act(async () => { release(); await gate; await Promise.resolve(); }) };
  }

  test('pending, then the first candidate that answers', async () => {
    const m = manualProbe({ 'https://superset.example/sviewer/': true });
    const resolver = createResolver(m.probe, page);
    const { container } = render(<SviewerChart {...props({ sviewerUrl: '', candidates: ['/sviewer/'], resolver })} />);
    expect(container.querySelector('[aria-busy="true"]')?.textContent).toBe('Recherche de sViewer…');
    await m.release();
    const iframe = container.querySelector('iframe')!;
    expect(iframe.getAttribute('src')).toMatch(/^https:\/\/superset\.example\/sviewer\/\?ext=superset/);
    expect(iframe.getAttribute('data-sv-source')).toBe('auto');
    expect(m.calls).toEqual(['https://superset.example/sviewer/']);
  });

  test('nothing found: lists what was tried and asks for a URL', async () => {
    const m = manualProbe({});
    const resolver = createResolver(m.probe, page);
    const { container } = render(<SviewerChart {...props({ sviewerUrl: '', candidates: ['/sviewer/', 'https://other.example/sv'], resolver })} />);
    await m.release();
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.textContent).toContain('Aucun sViewer trouvé à : https://superset.example/sviewer/, https://other.example/sv/');
    expect(container.textContent).toMatch(/URL sViewer/);
  });

  test('chart URL set: no probe, source "chart"', () => {
    const probe = jest.fn(async () => true);
    const resolver = createResolver(probe, page);
    const { container } = render(<SviewerChart {...props({ candidates: ['/sviewer/'], resolver })} />);
    expect(container.querySelector('iframe')!.getAttribute('data-sv-source')).toBe('chart');
    expect(probe).not.toHaveBeenCalled();
  });

  test('two charts share one probe per candidate', async () => {
    const m = manualProbe({ 'https://superset.example/sviewer/': true });
    const resolver = createResolver(m.probe, page);
    const p = props({ sviewerUrl: '', candidates: ['/sviewer/'], resolver });
    render(<><SviewerChart {...p} /><SviewerChart {...p} /></>);
    await m.release();
    expect(m.calls).toHaveLength(1);
  });

  test('pending and not-found states have no axe violations', async () => {
    const m = manualProbe({});
    const resolver = createResolver(m.probe, page);
    const { container } = render(<SviewerChart {...props({ sviewerUrl: '', candidates: ['/sviewer/'], resolver })} />);
    expect(await axe(container)).toHaveNoViolations();
    await m.release();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('dashboard label colours (M2)', () => {
  const styled = {
    type: 'FeatureCollection' as const,
    features: [
      { type: 'Feature' as const, geometry: { type: 'Point', coordinates: [0, 0] }, properties: { _sv_cat: 'A', _sv_color: '#4e79a7' } },
      { type: 'Feature' as const, geometry: { type: 'Point', coordinates: [1, 1] }, properties: { _sv_cat: 'B', _sv_color: '#000000' } },
    ],
  };

  test('categories without a chart colour take the dashboard\'s; the chart\'s own win', async () => {
    const labelColors = jest.fn(async () => new Map([['A', '#ff0000'], ['B', '#00ff00']]));
    const { iframe, post } = renderChart({ featureCollection: styled, labelColors, ownCatColors: new Map([['B', '#000000']]) });
    await act(async () => { await Promise.resolve(); });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    const calls = post!.mock.calls;
    const sent = (calls[calls.length - 1][0] as { data: typeof styled }).data;
    expect(sent.features.map(f => f.properties._sv_color)).toEqual(['#ff0000', '#000000']);
    expect(labelColors).toHaveBeenCalledTimes(1);
  });

  test('no loader (Explore, other modes): features sent as drawn', () => {
    const { iframe, post } = renderChart({ featureCollection: styled });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    expect(post).toHaveBeenLastCalledWith({ type: 'sv:geojson', data: styled, autoZoom: false }, 'https://sv.example');
  });
});

describe('cross-filter (M6)', () => {
  const towns = {
    type: 'FeatureCollection' as const,
    features: ['A', 'B', 'A'].map((town, i) => ({ type: 'Feature' as const, geometry: { type: 'Point', coordinates: [i, i] }, properties: { town } })),
  };
  const crossFilter = { col: 'town', key: 'town' };
  const towns_ = (post: jest.SpyInstance) => {
    const last = post.mock.calls[post.mock.calls.length - 1][0] as { data: typeof towns; autoZoom: boolean };
    return [last.data.features.map(f => f.properties.town), last.autoZoom];
  };

  test('1st click: popup only; 2nd on the same value: filter, map filtered without re-framing; 3rd: removed', () => {
    const onCrossFilter = jest.fn();
    const { iframe, post, getByRole, queryByRole } = renderChart({ featureCollection: towns, crossFilter, onCrossFilter, autoZoom: true, lang: 'en' });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    message({ type: 'sv:click', properties: { town: 'A' } }, iframe!.contentWindow);
    expect(onCrossFilter).not.toHaveBeenCalled();
    message({ type: 'sv:click', properties: { town: 'A' } }, iframe!.contentWindow);
    expect(onCrossFilter).toHaveBeenLastCalledWith('A');
    expect(towns_(post!)).toEqual([['A', 'A'], false]);
    expect(getByRole('status').textContent).toMatch('Filtered: town = A');
    message({ type: 'sv:click', properties: { town: 'A' } }, iframe!.contentWindow);
    expect(onCrossFilter).toHaveBeenLastCalledWith(null);
    expect(towns_(post!)).toEqual([['A', 'B', 'A'], false]);
    expect(queryByRole('status')).toBeNull();
  });

  test('another value re-arms; non-scalar and foreign clicks ignored', () => {
    const onCrossFilter = jest.fn();
    const { iframe } = renderChart({ featureCollection: towns, crossFilter, onCrossFilter });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    message({ type: 'sv:click', properties: { town: 'A' } }, iframe!.contentWindow);
    message({ type: 'sv:click', properties: { town: 'B' } }, iframe!.contentWindow);
    message({ type: 'sv:click', properties: { town: { x: 1 } } }, iframe!.contentWindow);
    message({ type: 'sv:click', properties: { town: 'B' } }, window);
    expect(onCrossFilter).not.toHaveBeenCalled();
  });

  test('filter set elsewhere (Superset): banner with a named button that clears it', () => {
    const onCrossFilter = jest.fn();
    const { getByRole } = renderChart({ featureCollection: towns, crossFilter, crossFilterValue: 'B', onCrossFilter, lang: 'en' });
    expect(getByRole('status').textContent).toMatch('Filtered: town = B');
    fireEvent.click(getByRole('button', { name: 'Remove the filter' }));
    expect(onCrossFilter).toHaveBeenCalledWith(null);
  });

  test('no setter (Explore, cross-filters off): clicks do nothing, banner without button', () => {
    const { iframe, queryByRole } = renderChart({ featureCollection: towns, crossFilter, crossFilterValue: 'B', onCrossFilter: null, lang: 'en' });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    message({ type: 'sv:click', properties: { town: 'A' } }, iframe!.contentWindow);
    // No hint either: a second click would do nothing
    expect(queryByRole('status')?.textContent).toBe('Filtered: town = B');
    message({ type: 'sv:click', properties: { town: 'A' } }, iframe!.contentWindow);
    expect(queryByRole('button')).toBeNull();
  });

  describe('hint after a first click (O3)', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    test('says what a second click does, then goes away', () => {
      const { iframe, getByRole, queryByRole } = renderChart({ featureCollection: towns, crossFilter, onCrossFilter: jest.fn(), lang: 'en' });
      message({ type: 'sv:ready' }, iframe!.contentWindow);
      message({ type: 'sv:click', properties: { town: 'A' } }, iframe!.contentWindow);
      expect(getByRole('status').textContent).toBe('Click the feature again to filter the dashboard: town = A');
      act(() => { jest.advanceTimersByTime(CROSS_HINT_MS); });
      expect(queryByRole('status')).toBeNull();
    });

    test('on the filtered value: a second click removes; the filter clears the hint', () => {
      const onCrossFilter = jest.fn();
      const { iframe, getByRole, queryByRole } = renderChart({ featureCollection: towns, crossFilter, crossFilterValue: 'A', onCrossFilter, lang: 'en' });
      message({ type: 'sv:ready' }, iframe!.contentWindow);
      message({ type: 'sv:click', properties: { town: 'A' } }, iframe!.contentWindow);
      expect(getByRole('status').textContent).toMatch('Click the feature again to remove the filter town = A');
      message({ type: 'sv:click', properties: { town: 'A' } }, iframe!.contentWindow);
      expect(onCrossFilter).toHaveBeenLastCalledWith(null);
      expect(queryByRole('status')).toBeNull();
    });
  });
});

describe('zoom column (M5)', () => {
  const fc = {
    type: 'FeatureCollection' as const,
    features: [1, 2, 3].map(i => ({
      type: 'Feature' as const, geometry: { type: 'Point', coordinates: [i, i] },
      properties: i === 2 ? { n: i, _sv_zoom: true } : { n: i },
    })),
  };
  const sent = (post: jest.SpyInstance) => post.mock.calls.map(c => [(c[0] as { data: typeof fc }).data.features.map(f => f.properties.n), (c[0] as { autoZoom: boolean }).autoZoom]);
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('first data: targets framed, then everything without re-framing', () => {
    const { iframe, post } = renderChart({ featureCollection: fc });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    expect(sent(post!)).toEqual([[[2], true]]);
    jest.advanceTimersByTime(200);
    expect(sent(post!)).toEqual([[[2], true], [[1, 2, 3], false]]);
  });

  test('later data without autoZoom: sent once, not framed', () => {
    const { iframe, post, rerender } = renderChart({ featureCollection: fc });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    jest.advanceTimersByTime(200);
    post!.mockClear();
    rerender(<SviewerChart {...props({ featureCollection: { ...fc } })} />);
    expect(sent(post!)).toEqual([[[1, 2, 3], false]]);
  });

  test('new data before the full set: the pending full set is dropped', () => {
    const { iframe, post, rerender } = renderChart({ featureCollection: fc, autoZoom: true });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    rerender(<SviewerChart {...props({ featureCollection: { ...fc, features: fc.features.slice(1) }, autoZoom: true })} />);
    jest.advanceTimersByTime(200);
    expect(sent(post!)).toEqual([[[2], true], [[2], true], [[2, 3], false]]);
  });
});

describe('legend (M3)', () => {
  const two = {
    type: 'FeatureCollection' as const,
    features: ['A', 'B'].map((c, i) => ({ type: 'Feature' as const, geometry: { type: 'Point', coordinates: [i, i] }, properties: { _sv_cat: c, _sv_color: '#000000' } })),
  };
  const legend = { categories: { title: 'Type', items: [{ key: 'A', color: '#000000' }, { key: 'B', color: '#000000' }], overflow: 0 } };
  const lastSent = (post: jest.SpyInstance) => post.mock.calls[post.mock.calls.length - 1][0] as { data: typeof two; autoZoom: boolean };

  test('unchecking a category re-sends the others without re-framing', () => {
    const { iframe, post, getByRole } = renderChart({ featureCollection: two, legend, legendToggle: true, autoZoom: true });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    expect(lastSent(post!).autoZoom).toBe(true);
    fireEvent.click(getByRole('checkbox', { name: 'A' }));
    expect(lastSent(post!).data.features.map(f => f.properties._sv_cat)).toEqual(['B']);
    expect(lastSent(post!).autoZoom).toBe(false);
  });

  test('old sViewer: the last visible category cannot be unchecked (D9)', () => {
    const { iframe, getByRole } = renderChart({ featureCollection: two, legend, legendToggle: true });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    fireEvent.click(getByRole('checkbox', { name: 'A' }));
    expect((getByRole('checkbox', { name: 'B' }) as HTMLInputElement).disabled).toBe(true);
  });

  test('sViewer with clear-on-empty: every category can be hidden, map and legend stay', () => {
    const { iframe, post, getByRole } = renderChart({ featureCollection: two, legend, legendToggle: true });
    message({ type: 'sv:ready', protocol: 1, capabilities: ['clear-on-empty'] }, iframe!.contentWindow);
    fireEvent.click(getByRole('checkbox', { name: 'A' }));
    const b = getByRole('checkbox', { name: 'B' }) as HTMLInputElement;
    expect(b.disabled).toBe(false);
    fireEvent.click(b);
    expect(lastSent(post!).data.features).toEqual([]);
    expect(getByRole('group', { name: 'Type' })).toBeTruthy();
    expect(document.querySelector('iframe')).not.toBeNull();
    fireEvent.click(getByRole('checkbox', { name: 'A' }));
    expect(lastSent(post!).data.features.map(f => f.properties._sv_cat)).toEqual(['A']);
  });

  test('group box hides the whole group, then shows it again (M4)', () => {
    const k = (g: string, c: string) => `${g}\u0001${c}`;
    const fc = {
      type: 'FeatureCollection' as const,
      features: [['G1', 'A'], ['G1', 'B'], ['G2', 'A']].map(([g, c], i) => ({
        type: 'Feature' as const, geometry: { type: 'Point', coordinates: [i, i] },
        properties: { _sv_cat: c, _sv_group: g, _sv_key: k(g, c), _sv_color: '#000000' },
      })),
    };
    const grouped = {
      categories: {
        title: 'Type', overflow: 0,
        items: [['G1', 'A'], ['G1', 'B'], ['G2', 'A']].map(([g, c]) => ({ key: k(g, c), color: '#000000', cat: c, group: g })),
        groups: [{ key: 'G1', keys: [k('G1', 'A'), k('G1', 'B')] }, { key: 'G2', keys: [k('G2', 'A')] }],
      },
    };
    const { iframe, post, getByRole } = renderChart({ featureCollection: fc, legend: grouped, legendToggle: true });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    fireEvent.click(getByRole('checkbox', { name: /G1/ }));
    expect(lastSent(post!).data.features.map(f => (f.properties as Record<string, unknown>)._sv_group)).toEqual(['G2']);
    // Old sViewer: G2 now holds every visible entry
    expect((getByRole('checkbox', { name: /G2/ }) as HTMLInputElement).disabled).toBe(true);
    fireEvent.click(getByRole('checkbox', { name: /G1/ }));
    expect(lastSent(post!).data.features).toHaveLength(3);
  });

  test('hidden at open; viewer changes kept across new data; new setting restarts (M4)', () => {
    const { iframe, post, getByRole, rerender } = renderChart({ featureCollection: two, legend, legendToggle: true, legendHidden: ['A'], legendScope: 's1' });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    expect(lastSent(post!).data.features.map(f => f.properties._sv_cat)).toEqual(['B']);
    expect((getByRole('checkbox', { name: 'A' }) as HTMLInputElement).checked).toBe(false);
    fireEvent.click(getByRole('checkbox', { name: 'A' }));
    expect(lastSent(post!).data.features).toHaveLength(2);
    rerender(<SviewerChart {...props({ featureCollection: { ...two }, legend, legendToggle: true, legendHidden: ['A'], legendScope: 's1' })} />);
    expect((getByRole('checkbox', { name: 'A' }) as HTMLInputElement).checked).toBe(true);
    rerender(<SviewerChart {...props({ featureCollection: { ...two }, legend, legendToggle: true, legendHidden: ['B'], legendScope: 's2' })} />);
    expect((getByRole('checkbox', { name: 'B' }) as HTMLInputElement).checked).toBe(false);
    expect((getByRole('checkbox', { name: 'A' }) as HTMLInputElement).checked).toBe(true);
  });

  test('moving a category up draws it last, without re-framing; reset restores the query order (M4)', () => {
    const { iframe, post, getByRole } = renderChart({ featureCollection: two, legend, legendToggle: true, autoZoom: true });
    message({ type: 'sv:ready' }, iframe!.contentWindow);
    fireEvent.click(getByRole('button', { name: 'Monter B (dessiné au-dessus)' }));
    expect(lastSent(post!).data.features.map(f => f.properties._sv_cat)).toEqual(['A', 'B']);
    fireEvent.click(getByRole('button', { name: 'Descendre B (dessiné en dessous)' }));
    expect(lastSent(post!).data.features.map(f => f.properties._sv_cat)).toEqual(['B', 'A']);
    expect(lastSent(post!).autoZoom).toBe(false);
    fireEvent.click(getByRole('button', { name: 'Ordre auto' }));
    expect(lastSent(post!).data.features.map(f => f.properties._sv_cat)).toEqual(['A', 'B']);
  });

  test('no check boxes when the setting is off', () => {
    const { queryByRole, getByRole } = renderChart({ featureCollection: two, legend, legendToggle: false });
    expect(getByRole('group', { name: 'Type' })).toBeTruthy();
    expect(queryByRole('checkbox')).toBeNull();
  });
});
