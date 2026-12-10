/**
 * Coverage (PLAN §8, test 3): every setting a saved chart may hold is
 * accounted for. Renaming or removing a control without updating the ledger
 * (and adding its rule) fails here.
 *
 * EVO_CONTROLS itself is checked against evo's bundle in tests/compare.
 */

import { EVO_CONTROLS, LEDGER, V01_CONTROLS } from '../../migrate/ledger';
import { RULES } from '../../migrate/rules';
import { translator } from '../../src/i18n';
import { makeControlPanel } from '../../src/superset/controlPanel';

const ourControls = (makeControlPanel(translator('en')).controlPanelSections as { controlSetRows: unknown[][] }[])
  .flatMap(s => s.controlSetRows.flat())
  .map(c => (typeof c === 'string' ? c : (c as { name?: string } | null)?.name))
  .filter((n): n is string => !!n);

test('the ledger lists exactly the evo and 0.1 settings', () => {
  expect(Object.keys(LEDGER).sort()).toEqual([...new Set([...EVO_CONTROLS, ...V01_CONTROLS])].sort());
});

test.each(Object.entries(LEDGER))('%s: its fate holds', (name, fate) => {
  if ('kept' in fate) expect(ourControls).toContain(name);
  if ('rule' in fate) expect(RULES.map(r => r.id)).toContain(fate.rule);
  if ('pending' in fate) expect(fate.note).toMatch(/\S/);
  if ('dropped' in fate) expect(fate.dropped).toMatch(/\S/);
});

test('pending evo settings are not in our panel yet', () => {
  // Catches a port that forgets to update the ledger (0.1 settings are in it until replaced)
  for (const [name, fate] of Object.entries(LEDGER)) {
    if ('pending' in fate && !V01_CONTROLS.includes(name)) expect({ name, inPanel: ourControls.includes(name) }).toEqual({ name, inPanel: false });
  }
});
