// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import {
  registerCommandSource,
  openCommandPalette,
  closeCommandPalette,
  toggleCommandPalette,
  isCommandPaletteOpen,
  subscribeCommandPalette,
  resolveCommandItems,
  getCommandItems,
  bindCommandPaletteShortcut,
  resetCommandPaletteBus,
} from '../src/lib/command-palette.js';

describe('command-palette bus', () => {
  beforeEach(() => {
    resetCommandPaletteBus();
  });

  it('registra y desregistra fuentes de comandos síncronas y asíncronas', async () => {
    const unregisterA = registerCommandSource('secciones', [
      { id: 'sec-videos', label: 'Biblioteca de videos', group: 'Secciones', action: () => {} },
      { id: 'sec-agente', label: 'Agente creativo', group: 'Secciones', action: () => {} },
    ]);
    registerCommandSource('proyectos', async () => [
      { id: 'proj-1', label: 'Podcast Temporada 1', group: 'Proyectos', keywords: ['audio'], action: () => {} },
    ]);

    expect(getCommandItems().map((c) => c.id)).toEqual(['sec-videos', 'sec-agente']);
    const all = await resolveCommandItems();
    expect(all.map((c) => c.id)).toEqual(['sec-videos', 'sec-agente', 'proj-1']);

    const filtered = await resolveCommandItems('audio');
    expect(filtered.map((c) => c.id)).toEqual(['proj-1']);

    unregisterA();
    const afterUnreg = await resolveCommandItems();
    expect(afterUnreg.map((c) => c.id)).toEqual(['proj-1']);
  });

  it('controla estado abierto/cerrado y notifica a suscriptores', () => {
    const states = [];
    const unsub = subscribeCommandPalette((s) => states.push(s.open));

    expect(isCommandPaletteOpen()).toBe(false);
    openCommandPalette('tema');
    expect(isCommandPaletteOpen()).toBe(true);
    toggleCommandPalette();
    expect(isCommandPaletteOpen()).toBe(false);
    closeCommandPalette();

    expect(states).toEqual([false, true, false]);
    unsub();
  });

  it('responde a Ctrl+K / Cmd+K respetando inputs y cierra con Escape', () => {
    const cleanup = bindCommandPaletteShortcut(window);

    // Desde el documento normal abre
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    expect(isCommandPaletteOpen()).toBe(true);

    // Escape cierra
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(isCommandPaletteOpen()).toBe(false);

    // Desde un input no debe abrir
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true }));
    expect(isCommandPaletteOpen()).toBe(false);

    input.remove();
    cleanup();
  });
});
