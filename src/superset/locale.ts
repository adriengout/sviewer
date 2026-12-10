/**
 * Superset adapter: the user's UI language.
 *
 * Superset (4.x and 6.x) renders the page with its bootstrap data in
 * #app[data-bootstrap]; common.locale is the user's language. Falls back to
 * the browser language when absent (e.g. outside Superset).
 */

import { Lang, toLang } from '../i18n';

export function supersetLang(): Lang {
  try {
    const raw = document.getElementById('app')?.getAttribute('data-bootstrap');
    const locale = raw ? JSON.parse(raw)?.common?.locale : '';
    if (locale) return toLang(locale);
  } catch {
    // malformed bootstrap data: fall through
  }
  return toLang(typeof navigator !== 'undefined' ? navigator.language : '');
}
