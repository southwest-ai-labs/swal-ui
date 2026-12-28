/**
 * Bus y registro extensible para la Paleta de Comandos global de @swal/ui.
 * Sin dependencias externas, seguro para SSR y compatible con atajo Ctrl+K / Cmd+K.
 */

/** @typedef {{ id: string, label: string, hint?: string, group?: string, description?: string, keywords?: string[], action: () => void }} CommandItem */
/** @typedef {CommandItem[] | ((query: string) => CommandItem[] | Promise<CommandItem[]>)} CommandSource */

/** @type {Map<string, CommandSource>} */
const sources = new Map();

/** @type {Set<(state: { open: boolean, query: string, version: number }) => void>} */
const listeners = new Set();

let openState = false;
let queryState = '';
let version = 0;

function notify() {
  const snapshot = { open: openState, query: queryState, version };
  for (const fn of listeners) {
    try {
      fn(snapshot);
    } catch {
      /* aislar errores de suscriptores */
    }
  }
}

/**
 * Registra una fuente dinámica de comandos bajo un identificador único.
 * Devuelve una función para desregistrarla al desmontar.
 * @param {string} id
 * @param {CommandSource} source
 * @returns {() => void}
 */
export function registerCommandSource(id, source) {
  if (!id || typeof id !== 'string') {
    throw new Error('registerCommandSource requiere un id de texto no vacío');
  }
  sources.set(id, source);
  version += 1;
  notify();
  return () => {
    unregisterCommandSource(id);
  };
}

/**
 * Elimina una fuente de comandos previamente registrada.
 * @param {string} id
 */
export function unregisterCommandSource(id) {
  if (sources.delete(id)) {
    version += 1;
    notify();
  }
}

/**
 * Abre la paleta de comandos global, opcionalmente con una consulta inicial.
 * @param {string} [initialQuery]
 */
export function openCommandPalette(initialQuery = '') {
  openState = true;
  queryState = typeof initialQuery === 'string' ? initialQuery : '';
  notify();
}

/**
 * Cierra la paleta de comandos global.
 */
export function closeCommandPalette() {
  if (!openState && !queryState) return;
  openState = false;
  queryState = '';
  notify();
}

/**
 * Alterna la visibilidad de la paleta de comandos global.
 */
export function toggleCommandPalette() {
  if (openState) {
    closeCommandPalette();
  } else {
    openCommandPalette();
  }
}

/**
 * Devuelve si la paleta global está actualmente abierta.
 * @returns {boolean}
 */
export function isCommandPaletteOpen() {
  return openState;
}

/**
 * Suscribe un oyente a cambios de apertura, consulta o registro de fuentes.
 * @param {(state: { open: boolean, query: string, version: number }) => void} listener
 * @returns {() => void}
 */
export function subscribeCommandPalette(listener) {
  listeners.add(listener);
  listener({ open: openState, query: queryState, version });
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Filtra una lista de comandos por texto buscando en etiqueta, grupo, pista, descripción y palabras clave.
 * @param {CommandItem[]} items
 * @param {string} [query]
 * @returns {CommandItem[]}
 */
export function filterCommands(items, query = '') {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return items;
  const tokens = q.split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    const haystack = [
      item.label,
      item.group ?? '',
      item.hint ?? '',
      item.description ?? '',
      ...(Array.isArray(item.keywords) ? item.keywords : []),
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((tok) => haystack.includes(tok));
  });
}

/**
 * Resuelve todos los comandos de las fuentes registradas (soportando fuentes síncronas y asíncronas).
 * @param {string} [query]
 * @returns {Promise<CommandItem[]>}
 */
export async function resolveCommandItems(query = '') {
  const collected = [];
  const seen = new Set();
  for (const source of sources.values()) {
    try {
      const result = typeof source === 'function' ? await source(query) : source;
      if (!Array.isArray(result)) continue;
      for (const item of result) {
        if (!item || typeof item.id !== 'string' || seen.has(item.id)) continue;
        seen.add(item.id);
        collected.push(item);
      }
    } catch {
      /* ignorar una fuente con error para no romper la paleta */
    }
  }
  return filterCommands(collected, query);
}

/**
 * Obtiene comandos síncronos de las fuentes registradas.
 * @param {string} [query]
 * @returns {CommandItem[]}
 */
export function getCommandItems(query = '') {
  const collected = [];
  const seen = new Set();
  for (const source of sources.values()) {
    try {
      const result = typeof source === 'function' ? source(query) : source;
      if (!Array.isArray(result)) continue;
      for (const item of result) {
        if (!item || typeof item.id !== 'string' || seen.has(item.id)) continue;
        seen.add(item.id);
        collected.push(item);
      }
    } catch {
      /* ignorar fuente con error */
    }
  }
  return filterCommands(collected, query);
}

/**
 * Comprueba si el foco actual está en un campo editable de texto.
 * @param {EventTarget | null} target
 * @returns {boolean}
 */
function isEditableTarget(target) {
  if (!target || typeof target !== 'object') return false;
  const el = /** @type {{ tagName?: string, isContentEditable?: boolean, closest?: (s: string) => unknown }} */ (target);
  if (el.isContentEditable) return true;
  const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (typeof el.closest === 'function') {
    return Boolean(el.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));
  }
  return false;
}

/**
 * Registra el atajo global Ctrl+K / Cmd+K y Escape en la ventana indicada.
 * Respeta campos editables (excepto si la paleta ya está abierta).
 * @param {Window} [targetWindow]
 * @returns {() => void}
 */
export function bindCommandPaletteShortcut(targetWindow) {
  const win = targetWindow ?? (typeof window !== 'undefined' ? window : null);
  if (!win || typeof win.addEventListener !== 'function') {
    return () => {};
  }

  /** @param {KeyboardEvent} event */
  const onKeydown = (event) => {
    const key = typeof event.key === 'string' ? event.key.toLowerCase() : '';
    if (key === 'escape' && openState) {
      event.preventDefault();
      closeCommandPalette();
      return;
    }

    if (key === 'k' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey) {
      if (!openState && isEditableTarget(event.target)) {
        return;
      }
      event.preventDefault();
      toggleCommandPalette();
    }
  };

  win.addEventListener('keydown', onKeydown);
  return () => {
    win.removeEventListener('keydown', onKeydown);
  };
}

/**
 * Reinicia el bus (pensado para pruebas unitarias).
 */
export function resetCommandPaletteBus() {
  sources.clear();
  listeners.clear();
  openState = false;
  queryState = '';
  version = 0;
}
