import { FALLBACK_LANG, LANGS, toLang, translator } from '../../src/i18n';
import { MESSAGES, MessageKey } from '../../src/i18n/messages';

test('every message has a non-empty text in every language', () => {
  for (const [key, entry] of Object.entries(MESSAGES)) {
    for (const lang of LANGS) {
      expect({ key, lang, text: (entry as Record<string, string>)[lang]?.trim() || '' })
        .toEqual(expect.objectContaining({ text: expect.stringMatching(/\S/) }));
    }
  }
});

test('translations differ from French where the words differ', () => {
  // Catches copy-paste: an "en" text identical to "fr" is suspicious
  // unless it is a proper noun / shared word listed here.
  const shared = new Set<MessageKey>(['modeQuantile']);
  for (const key of Object.keys(MESSAGES) as MessageKey[]) {
    if (shared.has(key)) continue;
    expect({ key, same: MESSAGES[key].en === MESSAGES[key].fr }).toEqual({ key, same: false });
  }
});

describe('toLang', () => {
  test.each([
    ['fr', 'fr'], ['fr_FR', 'fr'], ['fr-FR', 'fr'], ['EN', 'en'], ['es_ES', 'es'], ['de-AT', 'de'],
    ['pt_BR', FALLBACK_LANG], ['', FALLBACK_LANG], [null, FALLBACK_LANG], [undefined, FALLBACK_LANG],
  ])('%s → %s', (locale, lang) => {
    expect(toLang(locale as string)).toBe(lang);
  });
});

test('translator', () => {
  expect(translator('de')('noData')).toBe('Keine Daten');
  expect(translator('fr')('noData')).toBe('Aucune donnée');
});
