import { downloadLegend, drawLegend, legendFileName, legendRows, legendSize, Ctx } from '../../src/chart/legendImage';
import { LegendData, OTHERS_KEY } from '../../src/core/legend';
import { translator } from '../../src/i18n';

const t = translator('en');
const k = (g: string, c: string) => `${g}\u0001${c}`;
const flat: LegendData = { categories: { title: 'Type', overflow: 2, items: ['a', '', 'c'].map(key => ({ key, color: '#123456' })) } };
const grouped: LegendData = {
  categories: {
    title: 'Type', overflow: 0,
    items: [{ key: k('G', 'a'), color: '#111111', cat: 'a', group: 'G' }, { key: k('', 'b'), color: '#222222', cat: 'b', group: '' }],
    groups: [{ key: 'G', keys: [k('G', 'a')] }, { key: '', keys: [k('', 'b')] }],
  },
};
const ramp: LegendData = { ramp: { title: 'Area', min: 0, max: 1234.5, stops: ['#ffffff', '#000000'] } };

describe('legendRows', () => {
  test('as displayed: viewer order, hidden left out, empty category and others named', () => {
    const rows = legendRows(flat, new Set(['a']), ['c', '', 'a'], t, 'en');
    expect(rows.map(r => ('text' in r ? r.text : r.kind))).toEqual(['Type', 'c', '(empty)', 'Others (2)']);
    expect(legendRows(flat, new Set([OTHERS_KEY]), [], t, 'en').map(r => ('text' in r ? r.text : ''))).not.toContain('Others (2)');
  });

  test('groups in order, indented entries; a group with nothing shown is left out', () => {
    const rows = legendRows(grouped, new Set([k('G', 'a')]), ['', 'G'], t, 'en');
    expect(rows).toEqual([
      { kind: 'title', text: 'Type' },
      { kind: 'group', text: '(no group)' },
      { kind: 'item', text: 'b', color: '#222222', indent: true },
    ]);
  });

  test('gradient: numbers in the UI language', () => {
    expect(legendRows(ramp, new Set(), [], translator('fr'), 'fr')[1]).toEqual({ kind: 'ramp', stops: ['#ffffff', '#000000'], min: '0', max: (1234.5).toLocaleString('fr') });
  });
});

describe('drawing', () => {
  const ctx = () => {
    const calls: string[] = [];
    const c = {
      font: '', fillStyle: '' as unknown, strokeStyle: '' as unknown, lineWidth: 1, textBaseline: '',
      measureText: (s: string) => ({ width: s.length * 7 }),
      fillRect: () => calls.push('fillRect'), strokeRect: () => calls.push('strokeRect'),
      fillText: (s: string) => calls.push(`text:${s}`),
      createLinearGradient: () => ({ addColorStop: () => calls.push('stop') }),
      scale: () => calls.push('scale'),
    };
    return { c: c as unknown as Ctx, calls };
  };

  test('size fits the widest row; every row drawn', () => {
    const rows = legendRows(grouped, new Set(), [], t, 'en');
    const { c, calls } = ctx();
    const size = legendSize(rows, c);
    expect(size.height).toBe(5 * 20 + 24);
    drawLegend(rows, c, size, 2);
    expect(calls.filter(x => x.startsWith('text:'))).toEqual(['text:Type', 'text:G', 'text:a', 'text:(no group)', 'text:b']);
  });

  test('outlined entries drawn as a ring', () => {
    const outlined: LegendData = { categories: { ...flat.categories!, outline: true } };
    const rows = legendRows(outlined, new Set(), [], t, 'en');
    expect(rows.filter(r => r.kind === 'item').every(r => r.kind === 'item' && r.outline)).toBe(true);
    const { c, calls } = ctx();
    drawLegend(rows, c, legendSize(rows, c), 1);
    expect(calls.filter(x => x === 'fillRect')).toHaveLength(1);
  });

  test('file name: prefix and chart name without accents', () => {
    expect(legendFileName('légende', 'Zonages à Rennes (2024)')).toBe('legende-zonages-a-rennes-2024.png');
    expect(legendFileName('legend', '')).toBe('legend.png');
  });

  test('download: a 2× PNG under that name', () => {
    const { c } = ctx();
    const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(c as unknown as CanvasRenderingContext2D);
    const toBlob = jest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, cb: BlobCallback, type?: string) {
      expect(type).toBe('image/png');
      cb(new Blob(['x']));
    });
    const urls = { createObjectURL: jest.fn(() => 'blob:x'), revokeObjectURL: jest.fn() };
    Object.assign(URL, urls);
    let saved = '';
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { saved = this.download; });
    downloadLegend(legendRows(flat, new Set(), [], t, 'en'), 'legend-x.png');
    expect(saved).toBe('legend-x.png');
    expect(urls.createObjectURL).toHaveBeenCalled();
    [getContext, toBlob, click].forEach(s => s.mockRestore());
  });
});
