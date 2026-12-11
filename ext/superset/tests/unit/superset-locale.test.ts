/** @jest-environment jsdom */
import { supersetLang } from '../../src/superset/locale';

afterEach(() => { document.body.innerHTML = ''; });

function bootstrap(data: string) {
  document.body.innerHTML = `<div id="app" data-bootstrap='${data}'></div>`;
}

test('reads common.locale from Superset bootstrap data', () => {
  bootstrap('{"common":{"locale":"de"}}');
  expect(supersetLang()).toBe('de');
  bootstrap('{"common":{"locale":"fr_FR"}}');
  expect(supersetLang()).toBe('fr');
});

test('falls back to the browser language', () => {
  const spy = jest.spyOn(navigator, 'language', 'get').mockReturnValue('es-ES');
  expect(supersetLang()).toBe('es');               // no #app
  bootstrap('not json');
  expect(supersetLang()).toBe('es');               // malformed
  bootstrap('{"common":{}}');
  expect(supersetLang()).toBe('es');               // no locale
  spy.mockRestore();
});
