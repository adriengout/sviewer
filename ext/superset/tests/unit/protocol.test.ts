import { hasCapability, LEGACY_BRIDGE, mergeReady, parseReady } from '../../src/core/protocol';

describe('parseReady', () => {
  test('bare sv:ready (older sViewer) → protocol 0, no capabilities', () => {
    expect(parseReady({ type: 'sv:ready' })).toEqual(LEGACY_BRIDGE);
  });

  test('sViewer core sv:ready (hardConfig, no protocol) → protocol 0', () => {
    expect(parseReady({ type: 'sv:ready', hardConfig: {} })).toEqual(LEGACY_BRIDGE);
  });

  test('protocol 1 with capabilities', () => {
    expect(parseReady({ type: 'sv:ready', protocol: 1, capabilities: ['a', 'b'] }))
      .toEqual({ protocol: 1, capabilities: ['a', 'b'] });
  });

  test('junk tolerated', () => {
    expect(parseReady(null)).toEqual(LEGACY_BRIDGE);
    expect(parseReady({ protocol: '1' })).toEqual(LEGACY_BRIDGE);
    expect(parseReady({ protocol: 1.5 })).toEqual(LEGACY_BRIDGE);
    expect(parseReady({ protocol: -2, capabilities: ['x'] })).toEqual(LEGACY_BRIDGE);
    expect(parseReady({ protocol: 1, capabilities: 'x' })).toEqual({ protocol: 1, capabilities: [] });
    expect(parseReady({ protocol: 1, capabilities: ['x', 3, null] })).toEqual({ protocol: 1, capabilities: ['x'] });
  });
});

describe('mergeReady', () => {
  const ext = { protocol: 1, capabilities: ['x'] };
  test('extension ready first, core ready second: kept', () => {
    expect(mergeReady(mergeReady(LEGACY_BRIDGE, ext), LEGACY_BRIDGE)).toBe(ext);
  });
  test('core ready first, extension ready second: upgraded', () => {
    expect(mergeReady(mergeReady(LEGACY_BRIDGE, LEGACY_BRIDGE), ext)).toBe(ext);
  });
});

test('hasCapability', () => {
  expect(hasCapability({ protocol: 1, capabilities: ['x'] }, 'x')).toBe(true);
  expect(hasCapability(LEGACY_BRIDGE, 'x')).toBe(false);
});
