/**
 * @jest-environment node
 *
 * superset-package.json is the manifest copied into Superset's source tree
 * (INTEGRATION.md). It must stay in step with this package and never pull
 * dependencies into Superset's npm workspace.
 */

import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '..', '..');
const read = (f: string) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

test('superset-package.json: same name and version, source entry, peer dependencies only', () => {
  const ours = read('package.json');
  const manifest = read('superset-package.json');
  expect(manifest.name).toBe(ours.name);
  expect(manifest.version).toBe(ours.version);
  expect(manifest.license).toBe(ours.license);
  expect(fs.existsSync(path.join(ROOT, manifest.main))).toBe(true);
  expect(manifest.module).toBe(manifest.main);
  expect(Object.keys(manifest).filter(k => /dependencies$/i.test(k))).toEqual(['peerDependencies']);
  expect(manifest.scripts).toBeUndefined();
});
