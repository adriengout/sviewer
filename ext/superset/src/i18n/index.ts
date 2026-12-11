/**
 * Plugin translations. Pure: the caller supplies the locale.
 */

import { Lang, MESSAGES, MessageKey } from './messages';

export type { Lang, MessageKey };

export const LANGS: Lang[] = ['fr', 'en', 'es', 'de'];

/** Superset uses English when no locale is set. */
export const FALLBACK_LANG: Lang = 'en';

/** 'fr', 'fr_FR', 'fr-FR' → 'fr'; unsupported or empty → FALLBACK_LANG. */
export function toLang(locale: string | null | undefined): Lang {
  const base = String(locale || '').toLowerCase().split(/[-_]/)[0] as Lang;
  return LANGS.includes(base) ? base : FALLBACK_LANG;
}

export type Translate = (key: MessageKey) => string;

export function translator(lang: Lang): Translate {
  return key => MESSAGES[key][lang];
}
