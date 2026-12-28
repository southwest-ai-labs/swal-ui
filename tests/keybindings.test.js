// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import {
  normalizeCombo,
  formatCombo,
  matchesCombo,
  detectKeybindingConflicts,
  createKeybindingsRegistry,
} from '../src/lib/keybindings.js';

describe('keybindings registry', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: (k) => { mem.delete(k); },
    clear: () => { mem.clear(); },
  };
  beforeEach(() => {
    mem.clear();
    if (typeof globalThis.localStorage === 'undefined' || typeof globalThis.localStorage.clear !== 'function') {
      Object.defineProperty(globalThis, 'localStorage', { value: mockStorage, configurable: true, writable: true });
    } else {
      globalThis.localStorage.clear();
    }
  });

  it('normaliza y formatea combinaciones de teclas', () => {
    expect(normalizeCombo('  CmdOrCtrl + Shift + K ')).toBe('mod+shift+k');
    expect(normalizeCombo('CTRL+ALT+p')).toBe('ctrl+alt+p');
    expect(formatCombo('mod+k', false)).toBe('Ctrl+K');
    expect(formatCombo('mod+k', true)).toBe('⌘K');
  });

  it('detecta conflictos y permite restaurar por defecto', () => {
    const reg = createKeybindingsRegistry(
      [
        { id: 'palette', label: 'Paleta de comandos', combo: 'mod+k' },
        { id: 'search', label: 'Buscar ajustes', combo: '/' },
        { id: 'agent', label: 'Ir al agente', combo: 'mod+j' },
      ],
      { storageKey: 'test.kb.v1' },
    );

    expect(reg.getConflicts()).toEqual([]);

    // Conflicto rechazado sin force
    const conflict = reg.set('agent', 'mod+k');
    expect(conflict.ok).toBe(false);
    expect(conflict.conflictWith).toBe('palette');

    // Cambio válido y persistido
    const ok = reg.set('agent', 'mod+shift+a');
    expect(ok.ok).toBe(true);
    expect(reg.get('agent')?.combo).toBe('mod+shift+a');
    expect(reg.isCustomized('agent')).toBe(true);

    // Restaurar individual
    reg.reset('agent');
    expect(reg.get('agent')?.combo).toBe('mod+j');
    expect(reg.isCustomized('agent')).toBe(false);

    // Restaurar todos
    reg.set('search', 'mod+f');
    reg.resetAll();
    expect(reg.get('search')?.combo).toBe('/');
  });

  it('coincide KeyboardEvent con combinaciones mod y detecta duplicados estáticos', () => {
    const ev = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
    expect(matchesCombo(ev, 'mod+k')).toBe(true);
    expect(matchesCombo(ev, 'mod+p')).toBe(false);

    const dup = detectKeybindingConflicts([
      { id: 'a', label: 'A', combo: 'ctrl+k' },
      { id: 'b', label: 'B', combo: 'Control+K' },
    ]);
    expect(dup).toEqual([{ combo: 'ctrl+k', ids: ['a', 'b'] }]);
  });
});
