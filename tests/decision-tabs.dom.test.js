// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import Tabs from '../src/components/Tabs.svelte';
import DecisionRow from '../src/components/DecisionRow.svelte';
import ExpandList from '../src/components/ExpandList.svelte';
import Disclosure from '../src/components/Disclosure.svelte';

const tabs = [{ id: 'a', label: 'Rodajes' }, { id: 'b', label: 'Tareas', count: 0 }, { id: 'c', label: 'Equipos' }];
const text = (t) => createRawSnippet(() => ({ render: () => `<p>${t}</p>` }));
afterEach(() => { cleanup(); history.replaceState(null, '', '/'); document.documentElement.dir = ''; });

describe('Tabs', () => {
  const selected = (r) => r.getAllByRole('tab').filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.id);
  it('se recorre con flechas, Inicio y Fin, y solo una está en el orden del tabulador', async () => {
    const onchange = vi.fn();
    const r = render(Tabs, { props: { id: 't', tabs, active: 'a', onchange } });
    const list = r.getByRole('tablist');
    await fireEvent.keyDown(list, { key: 'ArrowLeft' });
    expect(selected(r)).toEqual(['t-c']);
    expect(document.activeElement.id).toBe('t-c');
    await fireEvent.keyDown(list, { key: 'Home' });
    await fireEvent.keyDown(list, { key: 'ArrowRight' });
    expect(selected(r)).toEqual(['t-b']);
    expect(r.getAllByRole('tab').map((t) => t.tabIndex)).toEqual([-1, 0, -1]);
    expect(onchange.mock.calls.flat()).toEqual(['c', 'a', 'b']);
    expect(r.getByRole('tab', { name: /Tareas/ }).textContent).toContain('0');
  });
  it('sin `hash` no toca la dirección; con `hash` la lee, la escribe y la sigue', async () => {
    history.replaceState(null, '', '#b');
    const plain = render(Tabs, { props: { id: 'p', tabs, active: 'a' } });
    expect(selected(plain)).toEqual(['p-a']);
    cleanup();
    const r = render(Tabs, { props: { id: 't', tabs, active: 'a', hash: true } });
    await tick();
    expect(selected(r)).toEqual(['t-b']);
    await fireEvent.click(r.getByRole('tab', { name: 'Equipos' }));
    expect(location.hash).toBe('#c');
    history.replaceState(null, '', '#desconocida');
    await fireEvent(window, new Event('hashchange'));
    expect(selected(r)).toEqual(['t-c']);
  });
});

describe('DecisionRow', () => {
  it('con un cambio lo usa de título y no pide elegir', () => {
    const r = render(DecisionRow, { props: { items: [{ id: 'x', label: 'Publicar el avance', note: 'No se puede deshacer' }], 'data-testid': 'fila' } });
    expect(r.getByRole('heading').textContent).toBe('Publicar el avance');
    expect(r.queryByRole('checkbox')).toBeNull();
    expect(r.getByTestId('fila').textContent).toContain('No se puede deshacer');
  });
  it('con varios deja elegir cada uno y avisa del cambio', async () => {
    const ontoggle = vi.fn();
    const r = render(DecisionRow, { props: { title: '2 cambios', ontoggle, details: text('quién lo pidió'), items: [{ id: 'x', label: 'Uno' }, { id: 'y', label: 'Dos', checked: false }] } });
    const [one, two] = r.getAllByRole('checkbox');
    expect([one.checked, two.checked]).toEqual([true, false]);
    await fireEvent.click(one);
    expect(ontoggle).toHaveBeenCalledWith('x', false);
    expect(r.container.querySelector('details').open).toBe(false);
  });
});

it('Disclosure empieza cerrado y se puede abrir desde fuera', async () => {
  const r = render(Disclosure, { props: { label: 'Nueva tarea', children: text('formulario') } });
  const box = r.container.querySelector('details');
  expect(box.open).toBe(false);
  await r.rerender({ open: true });
  expect(box.open).toBe(true);
});

it('ExpandList abre una fila cada vez y la cierra al repetir', async () => {
  const detail = createRawSnippet((item) => ({ render: () => `<p>Detalle de ${item().id}</p>` }));
  const r = render(ExpandList, { props: { items: [{ id: 'a', title: 'Uno' }, { id: 'b', title: 'Dos' }], detail } });
  const [one, two] = r.getAllByRole('button');
  expect(r.queryByText(/Detalle/)).toBeNull();
  await fireEvent.click(one);
  await fireEvent.click(two);
  expect([one, two].map((b) => b.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
  expect(r.getByText('Detalle de b').parentElement.id).toBe(two.getAttribute('aria-controls'));
  await fireEvent.click(two);
  expect(r.queryByText(/Detalle/)).toBeNull();
});
