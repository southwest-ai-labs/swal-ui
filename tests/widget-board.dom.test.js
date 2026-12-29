// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, cleanup, within } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import WidgetBoard from '../src/components/WidgetBoard.svelte';
import FocusQueue from '../src/components/FocusQueue.svelte';
import TimelineStrip from '../src/components/TimelineStrip.svelte';

const KEY = 'tablero-prueba';
const widgets = [
  { id: 'a', title: 'Ingresos', tone: 1, options: [{ key: 'meses', label: 'Meses', type: 'select', default: 6, choices: [{ value: 3, label: '3' }, { value: 6, label: '6' }] }] },
  { id: 'b', title: 'Tareas' },
  { id: 'c', title: 'Obras' },
];
const views = [
  { id: 'uno', label: 'Uno', items: [{ id: 'a' }, { id: 'b' }] },
  { id: 'dos', label: 'Dos', surface: 'lines', items: [{ id: 'c' }] },
];
const widget = createRawSnippet((id, ctx) => ({
  render: () => `<p data-body="${id()}"></p>`,
  setup: (el) => { el.textContent = JSON.stringify(ctx().options); },
}));

const board = (props = {}) => render(WidgetBoard, { props: { widgets, views, storageKey: KEY, widget, ...props } });
const order = (c) => [...c.querySelectorAll('[data-widget]')].map((e) => e.dataset.widget);
const stored = () => JSON.parse(localStorage.getItem(KEY));

// Node 26 define un `localStorage` propio sin respaldo que tapa el de jsdom: aquí va uno en memoria.
beforeEach(() => {
  const data = new Map();
  vi.stubGlobal('localStorage', { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, String(v)), removeItem: (k) => void data.delete(k), clear: () => data.clear() });
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('CSS', { escape: (s) => s });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('WidgetBoard', () => {
  it('ordena con el teclado, lo anuncia y lo guarda', async () => {
    const { container, getByRole } = board();
    expect(order(container)).toEqual(['a', 'b']);
    await fireEvent.keyDown(getByRole('button', { name: 'Mover Ingresos' }), { key: 'ArrowRight' });
    expect(order(container)).toEqual(['b', 'a']);
    expect(getByRole('status').textContent).toBe('Ingresos: posición 2 de 2');
    expect(stored().boards.uno.map((i) => i.id)).toEqual(['b', 'a']);
  });

  it('recuerda la vista y no mezcla sus tableros', async () => {
    const first = board();
    await fireEvent.click(first.getByTestId('board-view-dos'));
    expect(order(first.container)).toEqual(['c']);
    cleanup();
    const again = board();
    await tick();
    expect(order(again.container)).toEqual(['c']);
  });

  it('quita, deshace, añade y restaura', async () => {
    const { container, getByTestId } = board();
    await fireEvent.click(getByTestId('tune-b'));
    await fireEvent.click(getByTestId('board-remove'));
    await tick();
    expect(order(container)).toEqual(['a']);
    await fireEvent.click(getByTestId('board-undo'));
    expect(order(container)).toEqual(['a', 'b']);
    await fireEvent.click(getByTestId('board-add-c'));
    expect(order(container)).toEqual(['a', 'b', 'c']);
    await fireEvent.click(getByTestId('board-reset'));
    expect(order(container)).toEqual(['a', 'b']);
  });

  it('guarda la opción elegida de un widget', async () => {
    const { getByTestId, getByRole } = board();
    await fireEvent.click(getByTestId('tune-a'));
    const three = within(getByRole('group', { name: 'Meses' })).getByRole('button', { name: '3' });
    await fireEvent.click(three);
    expect(stored().boards.uno[0].options).toEqual({ meses: 3 });
  });

  it('avisa si el navegador no deja guardar', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('lleno'); } });
    const { getByTestId, getByRole } = board();
    await fireEvent.click(getByTestId('board-view-dos'));
    expect(getByRole('alert').textContent).toContain('no dejó guardar');
  });

  it('un tablero guardado dañado no rompe la página', async () => {
    localStorage.setItem(KEY, '{"version":1,"boards":{"uno":[{"id":"a","w":"x"},7]}}');
    const { container } = board();
    await tick();
    expect(order(container)).toEqual(['a']);
  });

  it('un widget que hoy no está disponible conserva su sitio guardado', async () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, view: 'uno', boards: { uno: [{ id: 'pin:9' }, { id: 'a' }, { id: 'b' }] } }));
    const { getByRole } = board();
    await tick();
    await fireEvent.keyDown(getByRole('button', { name: 'Mover Ingresos' }), { key: 'End' });
    expect(stored().boards.uno.map((i) => i.id)).toContain('pin:9');
  });
});

describe('FocusQueue y TimelineStrip', () => {
  it('la cola abre lo primero, se recorre con flechas y sin nada muestra calma', async () => {
    const items = [{ id: '1', badge: 'A', tone: 1, source: 'Agente', title: 'Primera' }, { id: '2', badge: 'T', tone: 2, source: 'Tarea', title: 'Segunda', action: { href: '/x', label: 'Abrir' } }];
    const { getByRole, rerender } = render(FocusQueue, { props: { items, emptyTitle: 'Todo al día' } });
    expect(getByRole('region', { name: 'Primera' })).toBeTruthy();
    await fireEvent.keyDown(getByRole('button', { name: /Primera/ }), { key: 'ArrowDown' });
    expect(getByRole('link', { name: 'Abrir' }).getAttribute('href')).toBe('/x');
    await rerender({ items: [] });
    expect(document.body.textContent).toContain('Todo al día');
  });

  it('la línea mueve el cabezal con el teclado y no se sale', async () => {
    const days = ['L', 'M', 'X'].map((weekday, i) => ({ key: `${i}`, weekday, day: i + 1, long: `día ${i + 1}` }));
    const { getByRole } = render(TimelineStrip, { props: { days, tracks: [], today: 0 } });
    const day = (n) => getByRole('button', { name: `día ${n}` });
    await fireEvent.keyDown(day(1), { key: 'ArrowRight' });
    expect(day(2).getAttribute('aria-pressed')).toBe('true');
    await fireEvent.keyDown(day(2), { key: 'End' });
    await fireEvent.keyDown(day(3), { key: 'ArrowRight' });
    expect(day(3).getAttribute('aria-pressed')).toBe('true');
  });
});
