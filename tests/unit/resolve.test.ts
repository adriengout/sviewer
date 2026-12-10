import { absoluteBase, createResolver, fetchProbe, PROBE_PATH } from '../../src/core/resolve';

const PAGE = 'https://superset.example/superset/dashboard/1/';
const page = () => PAGE;

describe('absoluteBase', () => {
  test.each([
    ['/sviewer/', 'https://superset.example/sviewer/'],
    ['/sviewer', 'https://superset.example/sviewer/'],
    ['https://sv.example/sviewer', 'https://sv.example/sviewer/'],
    ['https://sv.example/sviewer/?x=1#h', 'https://sv.example/sviewer/'],
    ['', ''],
    ['javascript:alert(1)', ''],
    ['ftp://sv.example/', ''],
    ['sviewer/', ''],
    ['not a url', ''],
    ['//cdn.example/sv/', 'https://cdn.example/sv/'],
  ])('%s → %s', (input, expected) => {
    expect(absoluteBase(input, PAGE)).toBe(expected);
  });
});

describe('createResolver', () => {
  test('first candidate that answers wins; later ones are not probed', async () => {
    const probe = jest.fn(async (b: string) => b === 'https://a.example/sv/');
    const r = createResolver(probe, page);
    await expect(r.find(['https://a.example/sv', 'https://b.example/sv'])).resolves
      .toEqual({ status: 'found', base: 'https://a.example/sv/', source: 'auto' });
    expect(probe).toHaveBeenCalledTimes(1);
  });

  test('falls through to the next candidate', async () => {
    const r = createResolver(async b => b === 'https://superset.example/sviewer/', page);
    await expect(r.find(['https://gone.example/sv/', '/sviewer/'])).resolves
      .toMatchObject({ status: 'found', base: 'https://superset.example/sviewer/' });
  });

  test('none: lists the absolute bases tried, duplicates and invalid entries dropped', async () => {
    const r = createResolver(async () => false, page);
    await expect(r.find(['/sviewer/', '/sviewer', 'javascript:x', 'https://b.example/sv'])).resolves
      .toEqual({ status: 'none', tried: ['https://superset.example/sviewer/', 'https://b.example/sv/'] });
  });

  test('no candidates: none, nothing tried', async () => {
    const probe = jest.fn(async () => true);
    const r = createResolver(probe, page);
    expect(r.peek([])).toEqual({ status: 'none', tried: [] });
    await expect(r.find([])).resolves.toEqual({ status: 'none', tried: [] });
    expect(probe).not.toHaveBeenCalled();
  });

  test('probes once per base, across calls', async () => {
    const probe = jest.fn(async () => true);
    const r = createResolver(probe, page);
    await Promise.all([r.find(['/sviewer/']), r.find(['/sviewer/']), r.find(['https://superset.example/sviewer'])]);
    expect(probe).toHaveBeenCalledTimes(1);
  });

  test('a throwing probe counts as absent', async () => {
    const r = createResolver(async () => { throw new TypeError('CORS'); }, page);
    await expect(r.find(['/sviewer/'])).resolves.toMatchObject({ status: 'none' });
  });

  test('a probe that throws before returning a promise counts as absent', async () => {
    // e.g. window.fetch missing: fetchProbe(undefined) throws synchronously
    const r = createResolver(() => { throw new TypeError('fetch is not a function'); }, page);
    await expect(r.find(['/sviewer/'])).resolves.toMatchObject({ status: 'none' });
  });

  test('peek: pending until probed, then the cached answer', async () => {
    const r = createResolver(async () => true, page);
    expect(r.peek(['/sviewer/'])).toEqual({ status: 'pending' });
    await r.find(['/sviewer/']);
    expect(r.peek(['/sviewer/'])).toEqual({ status: 'found', base: 'https://superset.example/sviewer/', source: 'auto' });
  });
});

describe('fetchProbe', () => {
  function fakeFetch(status: number, type: string | null) {
    return jest.fn(async () => ({
      ok: status >= 200 && status < 300,
      headers: { get: (h: string) => (h.toLowerCase() === 'content-type' ? type : null) },
    })) as unknown as typeof fetch;
  }

  test('HEAD on the extension file, no credentials', async () => {
    const f = fakeFetch(200, 'application/javascript');
    await expect(fetchProbe(f)('https://sv.example/sviewer/')).resolves.toBe(true);
    expect(f).toHaveBeenCalledWith(`https://sv.example/sviewer/${PROBE_PATH}`,
      expect.objectContaining({ method: 'HEAD', credentials: 'omit' }));
  });

  test.each([
    [404, 'text/html', false],
    [200, 'text/html; charset=utf-8', false],   // SPA fallback page
    [200, null, false],
    [200, 'text/javascript', true],
  ])('status %s, %s → %s', async (status, type, expected) => {
    await expect(fetchProbe(fakeFetch(status, type))('https://sv.example/')).resolves.toBe(expected);
  });
});
