import { buildIframeSrc, hasLayersParam, parseSviewerUrl } from '../../src/core/sviewerUrl';

describe('parseSviewerUrl', () => {
  test('bare URL', () => {
    expect(parseSviewerUrl('https://h/sviewer/')).toEqual({ base: 'https://h/sviewer/', params: '' });
  });
  test('share URL keeps its parameters', () => {
    const p = parseSviewerUrl('https://h/sviewer/?x=1&y=2&layers=a:b');
    expect(p.base).toBe('https://h/sviewer/');
    expect(new URLSearchParams(p.params).get('layers')).toBe('a:b');
  });
  test('empty and unparsable', () => {
    expect(parseSviewerUrl('')).toEqual({ base: '', params: '' });
    expect(parseSviewerUrl('not a url')).toEqual({ base: 'not a url', params: '' });
  });
});

describe('buildIframeSrc', () => {
  const q = (src: string) => new URL(src).searchParams;

  test('adds ext=superset and the chart title', () => {
    const src = buildIframeSrc('https://h/sviewer/', '', 'My chart');
    expect(src.startsWith('https://h/sviewer/?')).toBe(true);
    expect(q(src).get('ext')).toBe('superset');
    expect(q(src).get('title')).toBe('My chart');
  });

  test('keeps other extensions and parameters, superset added once', () => {
    const src = buildIframeSrc('https://h/sviewer', 'ext=foo,superset&x=1&title=Old', 'New');
    expect(q(src).get('ext')).toBe('foo,superset');
    expect(q(src).get('x')).toBe('1');
    expect(q(src).get('title')).toBe('New');
  });

  test('no chart name: share URL title removed', () => {
    expect(q(buildIframeSrc('https://h/sviewer/', 'title=Old', '')).has('title')).toBe(false);
  });

  test('non-http base gives no src', () => {
    expect(buildIframeSrc('javascript:alert(1)', '', 'x')).toBe('');
    expect(buildIframeSrc('/sviewer/', '', 'x')).toBe('');
    expect(buildIframeSrc('', '', 'x')).toBe('');
  });
});

test('hasLayersParam', () => {
  expect(hasLayersParam('layers=a:b')).toBe(true);
  expect(hasLayersParam('layers=')).toBe(false);
  expect(hasLayersParam('')).toBe(false);
});
