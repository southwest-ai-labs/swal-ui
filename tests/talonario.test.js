import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { render } from 'svelte/server';
import { contrastRatio } from '../src/lib/contrast.js';
import StockLabel from '../src/components/StockLabel.svelte';
import StockLedger from '../src/components/StockLedger.svelte';

const read = (p) => fs.readFileSync(p, 'utf8');
const css = read('src/tokens/talonario.css');
const block = (selector) =>
  Object.fromEntries([...css.slice(css.indexOf(`${selector} {`)).split('}')[0].matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
const root = block(':root');
const light = block("[data-theme='talonario']");
const dark = block("[data-theme='talonario-dark']");

describe('tema Talonario', () => {
  it('los dos modos definen exactamente los mismos tokens', () => {
    expect(Object.keys(light).sort()).toEqual(Object.keys(dark).sort());
  });

  it.each([['claro', light], ['oscuro', dark]])('%s: texto AA y marcas a 3:1', (_, mode) => {
    const t = { ...root, ...mode };
    for (const bg of ['--swal-bg', '--swal-surface', '--swal-surface-hover', '--swal-surface-active']) {
      for (const ink of ['text', 'text-secondary', 'text-muted', 'accent', 'success', 'warning', 'danger', 'info'])
        expect(contrastRatio(t[`--swal-${ink}`], t[bg]), `${ink} sobre ${bg}`).toBeGreaterThanOrEqual(4.5);
      for (const n of [1, 2, 3, 4, 5]) expect(contrastRatio(t[`--tal-${n}`], t[bg]), `marca ${n} sobre ${bg}`).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(t['--swal-border-control'], t[bg]), `borde de control sobre ${bg}`).toBeGreaterThanOrEqual(2.8);
    }
    for (const [ink, bg] of [['on-accent', 'accent'], ['on-accent', 'accent-hover'], ['on-danger', 'danger']])
      expect(contrastRatio(t[`--swal-${ink}`], t[`--swal-${bg}`]), `${ink} sobre ${bg}`).toBeGreaterThanOrEqual(4.5);
    for (const n of [1, 2, 3, 4, 5]) {
      expect(contrastRatio(t['--tal-field-ink'], t[`--tal-${n}-field`])).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(t['--tal-field-red'], t[`--tal-${n}-field`])).toBeGreaterThanOrEqual(4.5);
    }
    for (const n of [2, 3, 4]) expect(contrastRatio(t['--swal-text'], t[`--tal-${n}-band`]), `texto sobre franja ${n}`).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(t['--tal-on-carbon'], t['--tal-carbon'])).toBeGreaterThanOrEqual(7);
  });

  it('las fuentes viajan en el paquete, sin pedir nada a la red', () => {
    const urls = [...css.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]);
    expect(urls).toHaveLength(4);
    for (const u of urls) expect(fs.existsSync(`src/tokens/${u}`), u).toBe(true);
    expect(JSON.parse(read('package.json')).files).toContain('src/fonts/');
  });

  it('declara sus entradas en package.json', () => {
    const { exports } = JSON.parse(read('package.json'));
    for (const [entry, file] of [['talonario', 'tokens/talonario'], ['inventory', 'styles/inventory'], ['scroll', 'styles/scroll']]) {
      expect(exports[`./${entry}.css`].default).toBe(`./src/${file}.css`);
      expect(fs.existsSync(`src/${file}.css`)).toBe(true);
    }
  });
});

describe('scroll.css', () => {
  it('solo anima con soporte y sin «reducir movimiento»', () => {
    const scroll = read('src/styles/scroll.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const guard = scroll.indexOf('@media (prefers-reduced-motion: no-preference)');
    expect(guard).toBeGreaterThan(0);
    expect(scroll.slice(0, guard)).not.toMatch(/animation/);
    expect(scroll).toContain('@supports (animation-timeline: view())');
    expect(scroll).not.toMatch(/opacity:\s*0\b/);
  });
});

describe('ajustes desde la app', () => {
  it('las piezas no declaran las variables que la app puede cambiar', () => {
    const css = read('src/styles/scroll.css') + read('src/styles/inventory.css');
    for (const v of ['--fan-x', '--fan-y', '--fan-r', '--drift', '--hole', '--sheet', '--sheet-ink']) expect(css, v).not.toMatch(new RegExp(`${v}:`));
  });
});

describe('piezas de inventario', () => {
  it.each([[12, 'ok', 'Quedan 12'], [5, 'low', 'Pedir · quedan 5'], [0, 'out', 'Agotado']])('StockLabel con %i', (stock, state, text) => {
    const { body } = render(StockLabel, { props: { name: 'Café', price: '$18.900', stock } });
    expect(body).toContain(`data-state="${state}"`);
    expect(body).toContain(text);
  });

  it('StockLedger calcula el saldo a partir de los movimientos', () => {
    const { body } = render(StockLedger, { props: { opening: 10, locale: 'es-CO', rows: [{ label: 'Compra', change: 24 }, { label: 'Venta', change: -3 }, { label: 'Arqueo', change: 0 }] } });
    const balances = [...body.matchAll(/class="balance">([^<]*)</g)].map((m) => m[1]);
    expect(balances).toEqual(['34', '31', '31']);
    expect(body).toContain('+24');
    expect(body).toContain('-3');
  });
});
