/**
 * board.js — Lógica pura del tablero de widgets (`WidgetBoard.svelte`).
 *
 * El orden de la lista es lo único que decide la persona: la posición se calcula para
 * 12, 6 y 2 columnas. Así un mismo tablero sirve en escritorio, tableta y teléfono sin
 * guardar tres distribuciones, y nunca quedan dos widgets encima ni una fila a medias.
 */

export const BOARD_VERSION = 1;
export const BOARD_COLUMNS = { wide: 12, medium: 6, small: 2 };
/** Anchos que ofrece el tablero, en columnas de 12. */
export const BOARD_WIDTHS = [3, 4, 6, 8, 12];
export const BOARD_HEIGHTS = [1, 2, 3, 4];

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/** Columnas que ocupa un widget de ancho `w` (sobre 12) en una rejilla de `cols`. */
export function spanFor(w, cols) {
  if (cols === 12) return clamp(Math.round(w), 1, 12);
  if (cols === 6) return w <= 6 ? 3 : 6;
  return w <= 3 ? 1 : cols;
}

/**
 * Coloca los widgets en orden, en el primer hueco donde caben, y luego estira cada uno
 * hasta el vecino para no dejar huecos.
 * @param {Array<{id: string, w: number, h: number}>} items
 * @param {number} cols
 * @returns {Array<{id: string, x: number, y: number, w: number, h: number}>} x e y desde 0
 */
export function packBoard(items, cols) {
  const taken = [];
  const free = (x, y, w, h) => {
    for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) if (c >= cols || taken[r]?.[c]) return false;
    return true;
  };
  const fill = (x, y, w, h) => {
    for (let r = y; r < y + h; r++) {
      taken[r] ??= Array(cols).fill(false);
      for (let c = x; c < x + w; c++) taken[r][c] = true;
    }
  };
  const placed = items.map((item) => {
    const w = spanFor(item.w, cols);
    // En el teléfono un widget ancho crece con su contenido: reservarle filas solo dejaría aire.
    const h = cols <= 2 ? 1 : Math.max(1, Math.round(item.h));
    for (let y = 0; ; y++) {
      for (let x = 0; x + w <= cols; x++) {
        if (!free(x, y, w, h)) continue;
        fill(x, y, w, h);
        return { id: item.id, x, y, w, h };
      }
    }
  });
  const rows = taken.length;
  // Primero todos a lo ancho y después a lo alto: una fila a medias se cierra sin alargar a los vecinos.
  for (const p of placed) {
    while (p.x + p.w < cols && free(p.x + p.w, p.y, 1, p.h)) {
      fill(p.x + p.w, p.y, 1, p.h);
      p.w += 1;
    }
    while (p.x > 0 && free(p.x - 1, p.y, 1, p.h)) {
      fill(p.x - 1, p.y, 1, p.h);
      p.x -= 1;
      p.w += 1;
    }
  }
  for (const p of placed) {
    while (p.y + p.h < rows && free(p.x, p.y + p.h, p.w, 1)) {
      fill(p.x, p.y + p.h, p.w, 1);
      p.h += 1;
    }
  }
  return placed;
}

/** Saca el widget de su sitio y lo pone en `to`. Devuelve la misma lista si no cambia nada. */
export function moveWidget(items, id, to) {
  const from = items.findIndex((i) => i.id === id);
  const target = clamp(to, 0, items.length - 1);
  if (from < 0 || from === target) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(target, 0, item);
  return next;
}

/** El ancho disponible más cercano a `w`, respetando el mínimo del widget. */
export function nearestWidth(w, min = 3) {
  const allowed = BOARD_WIDTHS.filter((n) => n >= min);
  return allowed.reduce((best, n) => (Math.abs(n - w) < Math.abs(best - w) ? n : best), allowed[0] ?? 12);
}

/** Valores de las opciones de un widget: lo guardado si sigue siendo válido; si no, lo de fábrica. */
export function resolveOptions(def, saved = {}) {
  const out = {};
  for (const o of def?.options ?? []) {
    const value = saved?.[o.key];
    const valid = o.type === 'toggle' ? typeof value === 'boolean' : o.choices?.some((c) => c.value === value);
    out[o.key] = valid ? value : o.default;
  }
  return out;
}

function cleanItem(raw, def) {
  const min = def.minWidth ?? 3;
  return {
    id: def.id,
    w: Number.isFinite(raw?.w) ? clamp(Math.round(raw.w), min, 12) : (def.w ?? Math.max(min, 4)),
    h: Number.isFinite(raw?.h) ? clamp(Math.round(raw.h), 1, 4) : (def.h ?? 1),
    tone: Number.isInteger(raw?.tone) && raw.tone >= 0 && raw.tone <= 6 ? raw.tone : (def.tone ?? 0),
    fill: typeof raw?.fill === 'boolean' ? raw.fill : false,
    options: { ...(raw?.options && typeof raw.options === 'object' ? raw.options : {}) },
  };
}

/**
 * Lista de una vista: descarta widgets que ya no existen, corrige medidas imposibles y
 * añade al final los `auto` (p. ej. un artefacto recién anclado) que nadie haya quitado.
 */
export function resolveItems(saved, defs, removed = []) {
  const byId = new Map(defs.map((d) => [d.id, d]));
  const seen = new Set();
  const items = [];
  for (const raw of Array.isArray(saved) ? saved : []) {
    const def = byId.get(raw?.id);
    if (!def || seen.has(def.id)) continue;
    seen.add(def.id);
    items.push(cleanItem(raw, def));
  }
  for (const def of defs) if (def.auto && !seen.has(def.id) && !removed.includes(def.id)) items.push(cleanItem(null, def));
  return items;
}

/** Lee el tablero guardado. `null` si no hay, está dañado o es de otra versión. */
export function loadBoard(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!parsed || parsed.version !== BOARD_VERSION || typeof parsed.boards !== 'object' || !parsed.boards) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Devuelve `false` si el navegador no dejó guardar, para poder avisar. */
export function saveBoard(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...state, version: BOARD_VERSION }));
    return true;
  } catch {
    return false;
  }
}
