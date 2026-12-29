// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import CalendarBoard from '../src/components/CalendarBoard.svelte';

afterEach(cleanup);
const event = (id, date, over = {}) => ({ id, date, title: `Evento ${id}`, movable: true, ...over });
const open = (props) => render(CalendarBoard, { props: { today: '2026-12-29', ...props } });
const cell = (r, date) => r.container.querySelector(`[data-date="${date}"]`);
const transfer = (id) => ({ types: ['text/x-swal-event'], getData: () => id, setData: vi.fn() });

describe('CalendarBoard', () => {
  it('muestra el mes, marca hoy y cambia de periodo y de vista', async () => {
    const r = open({ events: [event('a', '2026-12-30', { time: '18:00' })] });
    expect(r.getByRole('heading', { level: 2 }).textContent).toBe('diciembre de 2026');
    expect(cell(r, '2026-12-29').querySelector('[aria-current="date"]')).not.toBeNull();
    expect(cell(r, '2026-12-30').textContent).toContain('18:00');
    await fireEvent.click(r.getByRole('button', { name: 'Siguiente' }));
    expect(r.getByRole('heading', { level: 2 }).textContent).toBe('enero de 2027');
    await fireEvent.click(r.getByRole('button', { name: 'Hoy' }));
    await fireEvent.click(r.getByRole('button', { name: 'Semana' }));
    expect(r.container.querySelectorAll('[data-date]')).toHaveLength(7);
  });
  it('avisa del nuevo día al soltar, también desde fuera, y no mueve lo que está fijo', async () => {
    const onmove = vi.fn();
    const r = open({ onmove, events: [event('a', '2026-12-30'), event('fijo', '2026-12-30', { movable: false })] });
    const day = cell(r, '2026-12-31');
    for (const id of ['a', 'fijo', 'de-fuera', '']) await fireEvent.drop(day, { dataTransfer: transfer(id) });
    await fireEvent.drop(cell(r, '2026-12-30'), { dataTransfer: transfer('a') });
    expect(onmove.mock.calls).toEqual([['a', '2026-12-31'], ['de-fuera', '2026-12-31']]);
  });
  it('se mueve con Alt y flechas, y sigue al evento si sale de la vista', async () => {
    const onmove = vi.fn();
    const r = open({ onmove, view: 'week', events: [event('a', '2026-12-30')] });
    const button = r.getByRole('button', { name: /Evento a/ });
    await fireEvent.keyDown(button, { key: 'ArrowRight' });
    expect(onmove).not.toHaveBeenCalled();
    await fireEvent.keyDown(button, { key: 'ArrowLeft', altKey: true });
    await fireEvent.keyDown(button, { key: 'ArrowDown', altKey: true });
    expect(onmove.mock.calls).toEqual([['a', '2026-12-29'], ['a', '2027-01-06']]);
    expect(cell(r, '2027-01-06')).not.toBeNull();
    expect(r.getByRole('status').textContent).toContain('Evento a pasa al');
  });
  it('agrupa los días con mucho y los abre; elegir y añadir avisan', async () => {
    const [onselect, onadd] = [vi.fn(), vi.fn()];
    const r = open({ onselect, onadd, events: ['a', 'b', 'c', 'd'].map((id) => event(id, '2026-12-30')) });
    expect(r.queryByText('Evento d')).toBeNull();
    await fireEvent.click(r.getByRole('button', { name: '+2 más' }));
    await fireEvent.click(r.getByRole('button', { name: 'Evento d' }));
    await fireEvent.click(r.getByRole('button', { name: /^Añadir el jueves,? 31/ }));
    expect([onselect.mock.calls, onadd.mock.calls]).toEqual([[['d']], [['2026-12-31']]]);
  });
});
