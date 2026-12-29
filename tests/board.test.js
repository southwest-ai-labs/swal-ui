import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { BOARD_COLUMNS, moveWidget, nearestWidth, packBoard, resolveItems, resolveOptions } from '../src/lib/board.js';
import { contrastRatio } from '../src/lib/contrast.js';

/** Ocupación de cada celda: 1 = bien; 0 = hueco; 2 o más = dos widgets encima. */
function cover(placed, cols) {
  const rows = Math.max(...placed.map((p) => p.y + p.h));
  const cells = Array(rows * cols).fill(0);
  for (const p of placed) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) cells[y * cols + x]++;
  return cells;
}

describe('packBoard', () => {
  it('nunca pone dos widgets en la misma celda ni se sale de la rejilla', () => {
    // Generador con semilla: 300 tableros distintos, siempre los mismos.
    let seed = 7;
    const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n;
    for (let k = 0; k < 300; k++) {
      const items = Array.from({ length: 1 + rnd(12) }, (_, i) => ({ id: `w${i}`, w: [3, 4, 6, 8, 12][rnd(5)], h: 1 + rnd(4) }));
      for (const cols of Object.values(BOARD_COLUMNS)) {
        const placed = packBoard(items, cols);
        expect(placed.map((p) => p.id)).toEqual(items.map((i) => i.id));
        expect(placed.every((p) => p.x >= 0 && p.x + p.w <= cols)).toBe(true);
        expect(Math.max(...cover(placed, cols))).toBe(1);
      }
    }
  });

  it('estira los widgets para cerrar la fila', () => {
    const placed = packBoard([{ id: 'a', w: 8, h: 1 }, { id: 'b', w: 8, h: 1 }], 12);
    expect(cover(placed, 12).every((n) => n === 1)).toBe(true);
    expect(placed.map((p) => p.w)).toEqual([12, 12]);
  });

  it('en tableta, el último widget impar ocupa la fila en vez de alargar al de arriba', () => {
    const placed = packBoard(['a', 'b', 'c'].map((id) => ({ id, w: 4, h: 2 })), 6);
    expect(placed.map((p) => [p.w, p.h])).toEqual([[3, 2], [3, 2], [6, 2]]);
  });

  it('rellena un hueco anterior con un widget que quepa', () => {
    const [, , c] = packBoard([{ id: 'a', w: 8, h: 2 }, { id: 'b', w: 12, h: 1 }, { id: 'c', w: 4, h: 2 }], 12);
    expect(c).toMatchObject({ x: 8, y: 0, h: 2 });
  });
});

describe('orden y medidas', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  it('mueve, recorta a los extremos y no crea otra lista si no cambia nada', () => {
    expect(moveWidget(items, 'a', 2).map((i) => i.id)).toEqual(['b', 'c', 'a']);
    expect(moveWidget(items, 'c', -5).map((i) => i.id)).toEqual(['c', 'a', 'b']);
    expect(moveWidget(items, 'a', 0)).toBe(items);
    expect(moveWidget(items, 'nadie', 1)).toBe(items);
  });
  it('respeta el ancho mínimo', () => {
    expect(nearestWidth(5)).toBe(4);
    expect(nearestWidth(3, 6)).toBe(6);
  });
});

describe('lo guardado se revisa antes de usarse', () => {
  const defs = [
    { id: 'a', title: 'A', w: 6, h: 2, tone: 3, options: [{ key: 'dias', type: 'select', default: 7, choices: [{ value: 7 }, { value: 14 }] }, { key: 'ver', type: 'toggle', default: true }] },
    { id: 'pin', title: 'Anclado', auto: true },
  ];
  it('descarta desconocidos y repetidos, y corrige medidas imposibles', () => {
    const out = resolveItems([{ id: 'a', w: 99, h: 0, tone: 40, fill: 'sí' }, { id: 'a' }, { id: 'borrado' }, null], defs);
    expect(out.map((i) => i.id)).toEqual(['a', 'pin']);
    expect(out[0]).toMatchObject({ w: 12, h: 1, tone: 3, fill: false });
  });
  it('un widget automático no vuelve si la persona lo quitó', () => {
    expect(resolveItems([], defs, ['pin'])).toEqual([]);
  });
  it('una opción que ya no existe vuelve a su valor de fábrica', () => {
    expect(resolveOptions(defs[0], { dias: 30, ver: 'no' })).toEqual({ dias: 7, ver: true });
    expect(resolveOptions(defs[0], { dias: 14, ver: false })).toEqual({ dias: 14, ver: false });
  });
});

describe('tema Studio', () => {
  const css = fs.readFileSync('src/tokens/studio.css', 'utf8');
  const block = (selector) => {
    const body = css.slice(css.indexOf(`${selector} {`)).split('}')[0];
    return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
  };
  const root = block(':root');
  const modes = { oscuro: { ...root, ...block("[data-theme='studio']") }, claro: { ...root, ...block("[data-theme='studio-light']") } };

  it.each(Object.entries(modes))('%s: texto AA y marcas a 3:1', (_, t) => {
    for (const bg of ['--swal-bg', '--swal-surface']) {
      for (const ink of ['--swal-text', '--swal-text-secondary', '--swal-text-muted', '--swal-success', '--swal-warning', '--swal-danger', '--swal-info'])
        expect(contrastRatio(t[ink], t[bg]), `${ink} sobre ${bg}`).toBeGreaterThanOrEqual(4.5);
      for (const n of [1, 2, 3, 4, 5, 6]) expect(contrastRatio(t[`--studio-${n}`], t[bg]), `pista ${n} sobre ${bg}`).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(t['--studio-head'], t[bg])).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(t['--studio-focus'], t[bg])).toBeGreaterThanOrEqual(3);
    }
    expect(contrastRatio(t['--swal-on-accent'], t['--swal-accent'])).toBeGreaterThanOrEqual(4.5);
    for (const n of [1, 2, 3, 4, 5, 6]) expect(contrastRatio(t['--studio-field-ink'], t[`--studio-${n}-field`]), `tinta sobre campo ${n}`).toBeGreaterThanOrEqual(7);
  });
});
