import { DEFAULT_IFRAME, DEFAULT_SVIEWER_CANDIDATES, resolveOptions } from '../../src/options';

describe('resolveOptions', () => {
  test('defaults: same-origin /sviewer/ only, default iframe', () => {
    expect(resolveOptions()).toEqual({ iframe: DEFAULT_IFRAME, sviewerCandidates: ['/sviewer/'] });
    expect(DEFAULT_SVIEWER_CANDIDATES).toEqual(['/sviewer/']);
  });

  test('integrator candidates replace the defaults; blanks dropped, trimmed', () => {
    expect(resolveOptions({ sviewerCandidates: [' /maps/sviewer/ ', '', 'https://sv.example/'] }).sviewerCandidates)
      .toEqual(['/maps/sviewer/', 'https://sv.example/']);
  });

  test('[] disables the lookup', () => {
    expect(resolveOptions({ sviewerCandidates: [] }).sviewerCandidates).toEqual([]);
  });

  test('iframe options merge over the defaults', () => {
    expect(resolveOptions({ iframe: { referrerPolicy: 'no-referrer' } }).iframe)
      .toEqual({ ...DEFAULT_IFRAME, referrerPolicy: 'no-referrer' });
  });
});
