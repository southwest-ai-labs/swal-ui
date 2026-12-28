/**
 * Registro de atajos de teclado configurables con detección de conflictos,
 * persistencia local opcional y restauración por defecto.
 */

/** @typedef {{ id: string, label: string, combo: string, scope?: string, description?: string }} KeybindingDef */
/** @typedef {{ combo: string, ids: string[] }} KeybindingConflict */

const MODIFIER_ORDER = ['mod', 'ctrl', 'alt', 'shift', 'meta'];

/**
 * Normaliza una combinación de teclas a formato canónico en minúsculas (ej. "mod+shift+k").
 * @param {string} combo
 * @returns {string}
 */
export function normalizeCombo(combo) {
  if (!combo || typeof combo !== 'string') return '';
  const rawParts = combo
    .trim()
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParts.length === 0) return '';

  /** @type {Set<string>} */
  const mods = new Set();
  let mainKey = '';

  for (const part of rawParts) {
    if (part === 'control' || part === 'ctrl') {
      mods.add('ctrl');
    } else if (part === 'cmd' || part === 'command' || part === 'meta' || part === 'super') {
      mods.add('meta');
    } else if (part === 'mod' || part === 'cmdorctrl') {
      mods.add('mod');
    } else if (part === 'option' || part === 'alt') {
      mods.add('alt');
    } else if (part === 'shift') {
      mods.add('shift');
    } else if (part === 'esc' || part === 'escape') {
      mainKey = 'escape';
    } else if (part === 'space' || part === ' ') {
      mainKey = 'space';
    } else {
      mainKey = part;
    }
  }

  const orderedMods = MODIFIER_ORDER.filter((m) => mods.has(m));
  return mainKey ? [...orderedMods, mainKey].join('+') : orderedMods.join('+');
}

/**
 * Convierte un KeyboardEvent en su representación canónica.
 * @param {KeyboardEvent} event
 * @param {{ useMod?: boolean }} [options]
 * @returns {string}
 */
export function eventToCombo(event, options = {}) {
  if (!event || typeof event.key !== 'string') return '';
  const useMod = options.useMod !== false;
  const parts = [];
  if (useMod && (event.ctrlKey || event.metaKey)) {
    parts.push('mod');
  } else {
    if (event.ctrlKey) parts.push('ctrl');
    if (event.metaKey) parts.push('meta');
  }
  if (event.altKey) parts.push('alt');
  if (event.shiftKey) parts.push('shift');

  const key = event.key.toLowerCase();
  const ignoreOnlyModifier = ['control', 'meta', 'alt', 'shift'].includes(key);
  if (!ignoreOnlyModifier) {
    parts.push(key === ' ' ? 'space' : key);
  }
  return normalizeCombo(parts.join('+'));
}

/**
 * Comprueba si un KeyboardEvent coincide con una combinación dada.
 * @param {KeyboardEvent} event
 * @param {string} combo
 * @returns {boolean}
 */
export function matchesCombo(event, combo) {
  const expected = normalizeCombo(combo);
  if (!expected) return false;
  const usesMod = expected.split('+').includes('mod');
  const actual = eventToCombo(event, { useMod: usesMod });
  return actual === expected;
}

/**
 * Formatea una combinación para mostrarla en la interfaz (en Windows/Linux o macOS).
 * @param {string} combo
 * @param {boolean} [isMac]
 * @returns {string}
 */
export function formatCombo(combo, isMac = false) {
  const norm = normalizeCombo(combo);
  if (!norm) return '';
  return norm
    .split('+')
    .map((part) => {
      if (part === 'mod') return isMac ? '⌘' : 'Ctrl';
      if (part === 'ctrl') return isMac ? '⌃' : 'Ctrl';
      if (part === 'meta') return isMac ? '⌘' : 'Win';
      if (part === 'alt') return isMac ? '⌥' : 'Alt';
      if (part === 'shift') return isMac ? '⇧' : 'Shift';
      if (part === 'escape') return 'Esc';
      if (part === 'space') return 'Espacio';
      return part.length === 1 ? part.toUpperCase() : part[0].toUpperCase() + part.slice(1);
    })
    .join(isMac ? '' : '+');
}

/**
 * Detecta combinaciones duplicadas entre una lista o mapa de atajos.
 * @param {KeybindingDef[]} bindings
 * @returns {KeybindingConflict[]}
 */
export function detectKeybindingConflicts(bindings) {
  /** @type {Map<string, string[]>} */
  const byCombo = new Map();
  for (const item of bindings) {
    const norm = normalizeCombo(item.combo);
    if (!norm) continue;
    const list = byCombo.get(norm) ?? [];
    list.push(item.id);
    byCombo.set(norm, list);
  }
  const conflicts = [];
  for (const [combo, ids] of byCombo.entries()) {
    if (ids.length > 1) {
      conflicts.push({ combo, ids });
    }
  }
  return conflicts;
}

/**
 * Crea un registro de atajos configurable con persistencia en localStorage,
 * detección de conflictos y restauración por defecto.
 * @param {KeybindingDef[]} defaults
 * @param {{ storageKey?: string, storage?: Storage | null }} [options]
 */
export function createKeybindingsRegistry(defaults, options = {}) {
  const storageKey = options.storageKey ?? 'swal.keybindings.v1';
  const storage =
    options.storage !== undefined
      ? options.storage
      : typeof localStorage !== 'undefined'
        ? localStorage
        : null;

  /** @type {Map<string, KeybindingDef>} */
  const defaultMap = new Map();
  for (const def of defaults) {
    defaultMap.set(def.id, { ...def, combo: normalizeCombo(def.combo) });
  }

  /** @type {Map<string, string>} */
  const overrides = new Map();

  function load() {
    if (!storage) return;
    try {
      const raw = storage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [id, combo] of Object.entries(parsed)) {
          if (defaultMap.has(id) && typeof combo === 'string') {
            overrides.set(id, normalizeCombo(combo));
          }
        }
      }
    } catch {
      /* ignorar almacenamiento corrupto */
    }
  }

  function persist() {
    if (!storage) return;
    try {
      const obj = Object.fromEntries(overrides.entries());
      storage.setItem(storageKey, JSON.stringify(obj));
    } catch {
      /* ignorar cuota o modo privado */
    }
  }

  /** @type {Set<(list: KeybindingDef[]) => void>} */
  const subscribers = new Set();

  function getAll() {
    const list = [];
    for (const def of defaultMap.values()) {
      const custom = overrides.get(def.id);
      list.push({
        ...def,
        combo: custom !== undefined ? custom : def.combo,
      });
    }
    return list;
  }

  function emit() {
    const snapshot = getAll();
    for (const fn of subscribers) {
      try {
        fn(snapshot);
      } catch {
        /* aislar suscriptores */
      }
    }
  }

  load();

  return {
    getAll,

    /** @param {string} id */
    get(id) {
      const def = defaultMap.get(id);
      if (!def) return null;
      const custom = overrides.get(id);
      return { ...def, combo: custom !== undefined ? custom : def.combo };
    },

    /**
     * Actualiza el atajo para un id. Si entra en conflicto con otro atajo existente
     * (y no se pasa `force: true`), devuelve `{ ok: false, conflictWith }`.
     * @param {string} id
     * @param {string} combo
     * @param {{ force?: boolean }} [opts]
     */
    set(id, combo, opts = {}) {
      if (!defaultMap.has(id)) {
        return { ok: false, conflictWith: null, reason: 'unknown_id' };
      }
      const normalized = normalizeCombo(combo);
      if (normalized) {
        const conflict = getAll().find((item) => item.id !== id && item.combo === normalized);
        if (conflict && !opts.force) {
          return { ok: false, conflictWith: conflict.id, reason: 'conflict' };
        }
      }
      const def = defaultMap.get(id);
      if (def && normalized === def.combo) {
        overrides.delete(id);
      } else {
        overrides.set(id, normalized);
      }
      persist();
      emit();
      return { ok: true, conflictWith: null };
    },

    /**
     * Restaura un atajo puntual a su valor predeterminado.
     * @param {string} id
     */
    reset(id) {
      if (overrides.delete(id)) {
        persist();
        emit();
      }
    },

    /**
     * Restaura todos los atajos a sus valores predeterminados.
     */
    resetAll() {
      overrides.clear();
      persist();
      emit();
    },

    /**
     * Indica si el atajo fue personalizado respecto al valor por defecto.
     * @param {string} id
     */
    isCustomized(id) {
      return overrides.has(id);
    },

    /**
     * Lista todos los conflictos actuales en el registro.
     */
    getConflicts() {
      return detectKeybindingConflicts(getAll());
    },

    /**
     * Suscribe cambios del registro.
     * @param {(list: KeybindingDef[]) => void} fn
     */
    subscribe(fn) {
      subscribers.add(fn);
      fn(getAll());
      return () => {
        subscribers.delete(fn);
      };
    },
  };
}
