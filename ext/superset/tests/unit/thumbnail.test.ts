import { THUMBNAIL } from '../../src/superset/thumbnail';

test('gallery thumbnail: well-formed square SVG data URI', () => {
  const prefix = 'data:image/svg+xml;charset=utf-8,';
  expect(THUMBNAIL.startsWith(prefix)).toBe(true);
  const doc = new DOMParser().parseFromString(decodeURIComponent(THUMBNAIL.slice(prefix.length)), 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
  expect(doc.documentElement.getAttribute('viewBox')).toBe('0 0 120 120');
});
