/**
 * The legend as a PNG image, as displayed (viewer's order, unchecked entries
 * left out): sViewer's print does not include the plugin's legend, so the
 * viewer attaches this image to the printed map. Same layout as evo.
 */

import { LegendData, OTHERS_KEY } from '../core/legend';
import { CAT_OTHER } from '../core/colors';
import { Translate } from '../i18n';

export type LegendRow =
  | { kind: 'title'; text: string }
  | { kind: 'group'; text: string }
  | { kind: 'item'; text: string; color: string; indent: boolean; outline?: boolean }
  | { kind: 'ramp'; stops: string[]; min: string; max: string };

/** Rows as displayed: viewer's order, unchecked entries and emptied groups left out. */
export function legendRows(legend: LegendData, hidden: Set<string>, order: string[], t: Translate, lang: string): LegendRow[] {
  const rows: LegendRow[] = [];
  const fmt = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: 2 });
  const name = (key: string) => (key === '' ? t('emptyCategory') : key);
  const pos = new Map(order.map((k, i) => [k, i]));
  const byOrder = <T>(list: T[], keyOf: (x: T) => string) =>
    list.slice().sort((a, b) => (pos.get(keyOf(a)) ?? 1e9) - (pos.get(keyOf(b)) ?? 1e9));
  const cats = legend.categories;
  if (cats) {
    rows.push({ kind: 'title', text: cats.title });
    const itemByKey = new Map(cats.items.map(it => [it.key, it]));
    if (cats.groups) {
      byOrder(cats.groups, g => g.key).forEach(g => {
        const shown = g.keys.filter(k => !hidden.has(k) && itemByKey.has(k));
        if (!shown.length) return;
        rows.push({ kind: 'group', text: g.key === '' ? t('legendNoGroup') : g.key });
        shown.forEach(k => {
          const it = itemByKey.get(k)!;
          rows.push({ kind: 'item', text: name(it.cat ?? it.key), color: it.color, indent: true, ...(g.outline || cats.outline ? { outline: true } : {}) });
        });
      });
    } else {
      byOrder(cats.items, it => it.key).forEach(it => {
        if (!hidden.has(it.key)) rows.push({ kind: 'item', text: name(it.key), color: it.color, indent: false, ...(cats.outline ? { outline: true } : {}) });
      });
      if (cats.overflow > 0 && !hidden.has(OTHERS_KEY)) {
        const others = t('legendOthers').replace('{n}', String(cats.overflow));
        rows.push({ kind: 'item', text: others, color: CAT_OTHER, indent: false, ...(cats.outline ? { outline: true } : {}) });
      }
    }
  }
  if (legend.ramp) {
    rows.push({ kind: 'title', text: legend.ramp.title });
    rows.push({ kind: 'ramp', stops: legend.ramp.stops, min: fmt(legend.ramp.min), max: fmt(legend.ramp.max) });
  }
  return rows;
}

export type Ctx = Pick<CanvasRenderingContext2D,
  'font' | 'fillStyle' | 'strokeStyle' | 'lineWidth' | 'textBaseline' | 'measureText'
  | 'fillRect' | 'strokeRect' | 'fillText' | 'createLinearGradient' | 'scale'>;

const PAD = 12;
const LINE = 20;
const SWATCH = 12;
const INDENT = 14;
const RAMP_W = 180;
const FONT = 'sans-serif';
const INK = '#1f1f1f';
const fontOf = (row: LegendRow) => (row.kind === 'title' ? `bold 14px ${FONT}`
  : row.kind === 'group' ? `bold 13px ${FONT}` : `13px ${FONT}`);
const rowHeight = (row: LegendRow) => (row.kind === 'ramp' ? 2 * LINE : LINE);

export function legendSize(rows: LegendRow[], ctx: Ctx): { width: number; height: number } {
  let width = 0;
  rows.forEach(row => {
    ctx.font = fontOf(row);
    let w = RAMP_W;
    if (row.kind === 'item') w = (row.indent ? INDENT : 0) + SWATCH + 8 + ctx.measureText(row.text).width;
    else if (row.kind !== 'ramp') w = ctx.measureText(row.text).width;
    width = Math.max(width, w);
  });
  const height = rows.reduce((h, r) => h + rowHeight(r), 0);
  return { width: Math.ceil(width + 2 * PAD), height: Math.ceil(height + 2 * PAD) };
}

/** Draws on a context sized legendSize() × scale. */
export function drawLegend(rows: LegendRow[], ctx: Ctx, size: { width: number; height: number }, scale: number): void {
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.textBaseline = 'middle';
  let y = PAD;
  rows.forEach(row => {
    const mid = y + LINE / 2;
    ctx.font = fontOf(row);
    ctx.fillStyle = INK;
    if (row.kind === 'title' || row.kind === 'group') {
      ctx.fillText(row.text, PAD, mid);
    } else if (row.kind === 'item') {
      const x = PAD + (row.indent ? INDENT : 0);
      if (row.outline) {
        ctx.strokeStyle = row.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, mid - SWATCH / 2 + 1, SWATCH - 2, SWATCH - 2);
      } else {
        ctx.fillStyle = row.color;
        ctx.fillRect(x, mid - SWATCH / 2, SWATCH, SWATCH);
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, mid - SWATCH / 2, SWATCH, SWATCH);
      }
      ctx.fillStyle = INK;
      ctx.fillText(row.text, x + SWATCH + 8, mid);
    } else {
      const grad = ctx.createLinearGradient(PAD, 0, PAD + RAMP_W, 0);
      row.stops.forEach((c, i) => grad.addColorStop(row.stops.length > 1 ? i / (row.stops.length - 1) : 0, c));
      ctx.fillStyle = grad;
      ctx.fillRect(PAD, mid - 6, RAMP_W, 12);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(PAD, mid - 6, RAMP_W, 12);
      ctx.fillStyle = INK;
      ctx.font = `12px ${FONT}`;
      ctx.fillText(row.min, PAD, mid + LINE);
      const w = ctx.measureText(row.max).width;
      ctx.fillText(row.max, PAD + RAMP_W - w, mid + LINE);
    }
    y += rowHeight(row);
  });
}

/** "legende-my-chart.png": ASCII, no accents (as evo); prefix in the UI language. */
export function legendFileName(prefix: string, sliceName: string): string {
  const slug = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  const base = slug(sliceName);
  return `${slug(prefix) || 'legend'}${base ? `-${base}` : ''}.png`;
}

/** Twice the size: sharp when printed. */
export function downloadLegend(rows: LegendRow[], fileName: string): void {
  if (!rows.length) return;
  const scale = 2;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const size = legendSize(rows, ctx);
  canvas.width = size.width * scale;
  canvas.height = size.height * scale;
  drawLegend(rows, ctx, size, scale);
  canvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}
