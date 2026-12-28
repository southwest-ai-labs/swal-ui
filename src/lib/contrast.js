/**
 * Utilidad pura de contraste WCAG 2.2 AA/AAA para validar combinaciones de tema.
 * Sin dependencias externas ni acceso al DOM.
 */

/** @typedef {{ r: number, g: number, b: number, a: number }} RgbaColor */

/**
 * Parsea un color en formato hexadecimal (#RGB, #RRGGBB, #RRGGBBAA) o rgb()/rgba().
 * Devuelve null si el formato no es válido.
 * @param {string} input
 * @returns {RgbaColor | null}
 */
export function parseColor(input) {
  if (typeof input !== 'string') return null;
  const s = input.trim();
  if (!s) return null;

  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (/^[0-9a-fA-F]{3}$/.test(hex)) {
      return {
        r: parseInt(hex[0] + hex[0], 16),
        g: parseInt(hex[1] + hex[1], 16),
        b: parseInt(hex[2] + hex[2], 16),
        a: 1,
      };
    }
    if (/^[0-9a-fA-F]{6}$/.test(hex)) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: 1,
      };
    }
    if (/^[0-9a-fA-F]{8}$/.test(hex)) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: parseInt(hex.slice(6, 8), 16) / 255,
      };
    }
    return null;
  }

  const rgbMatch = s.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([01](?:\.\d+)?|\.\d+))?\s*\)$/i,
  );
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    const a = rgbMatch[4] !== undefined ? Number(rgbMatch[4]) : 1;
    if (r > 255 || g > 255 || b > 255 || a < 0 || a > 1) return null;
    return { r, g, b, a };
  }

  return null;
}

/**
 * Compone un primer plano con alfa sobre un fondo opaco.
 * @param {RgbaColor} fg
 * @param {RgbaColor} bg
 * @returns {RgbaColor}
 */
export function compositeOver(fg, bg) {
  const alpha = Math.max(0, Math.min(1, fg.a));
  return {
    r: Math.round(fg.r * alpha + bg.r * (1 - alpha)),
    g: Math.round(fg.g * alpha + bg.g * (1 - alpha)),
    b: Math.round(fg.b * alpha + bg.b * (1 - alpha)),
    a: 1,
  };
}

/**
 * Linealización de canal sRGB según WCAG 2.2.
 * @param {number} channel 0..255
 * @returns {number}
 */
function linearizeChannel(channel) {
  const s = Math.max(0, Math.min(255, channel)) / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/**
 * Calcula la luminancia relativa WCAG 2.2 (rango 0..1).
 * @param {string | RgbaColor} color
 * @returns {number}
 */
export function relativeLuminance(color) {
  const parsed = typeof color === 'string' ? parseColor(color) : color;
  if (!parsed) {
    throw new Error('Color inválido para calcular luminancia relativa');
  }
  const R = linearizeChannel(parsed.r);
  const G = linearizeChannel(parsed.g);
  const B = linearizeChannel(parsed.b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

/**
 * Calcula la relación de contraste WCAG 2.2 entre primer plano y fondo (1..21).
 * Si el primer plano tiene transparencia, se compone primero sobre el fondo.
 * @param {string | RgbaColor} foreground
 * @param {string | RgbaColor} background
 * @returns {number}
 */
export function contrastRatio(foreground, background) {
  const fgParsed = typeof foreground === 'string' ? parseColor(foreground) : foreground;
  const bgParsed = typeof background === 'string' ? parseColor(background) : background;
  if (!fgParsed || !bgParsed) {
    throw new Error('Colores inválidos para calcular relación de contraste');
  }
  const effectiveFg = fgParsed.a < 1 ? compositeOver(fgParsed, bgParsed) : fgParsed;
  const l1 = relativeLuminance(effectiveFg);
  const l2 = relativeLuminance(bgParsed);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Evalúa el cumplimiento WCAG 2.2 AA y AAA para texto normal, texto grande y componentes UI.
 * @param {string | RgbaColor} foreground
 * @param {string | RgbaColor} background
 */
export function evaluateContrast(foreground, background) {
  const ratio = contrastRatio(foreground, background);
  const roundedRatio = Math.round(ratio * 100) / 100;
  const aa = ratio >= 4.5;
  const aaLarge = ratio >= 3.0;
  const aaa = ratio >= 7.0;
  const aaaLarge = ratio >= 4.5;
  const uiComponent = ratio >= 3.0;

  /** @type {'AAA' | 'AA' | 'AA-large' | 'FAIL'} */
  let level = 'FAIL';
  if (aaa) {
    level = 'AAA';
  } else if (aa) {
    level = 'AA';
  } else if (aaLarge) {
    level = 'AA-large';
  }

  return {
    ratio,
    roundedRatio,
    aa,
    aaLarge,
    aaa,
    aaaLarge,
    uiComponent,
    level,
  };
}

/**
 * Elige el candidato de color con mayor contraste sobre el fondo dado.
 * @param {string} background
 * @param {string[]} [candidates]
 * @returns {{ color: string, ratio: number, level: 'AAA' | 'AA' | 'AA-large' | 'FAIL' }}
 */
export function pickAccessibleText(background, candidates = ['#171612', '#faf9f5']) {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    throw new Error('pickAccessibleText requiere al menos un color candidato');
  }
  let best = null;
  for (const color of candidates) {
    const result = evaluateContrast(color, background);
    if (!best || result.ratio > best.ratio) {
      best = { color, ratio: result.ratio, level: result.level };
    }
  }
  return /** @type {{ color: string, ratio: number, level: 'AAA' | 'AA' | 'AA-large' | 'FAIL' }} */ (best);
}
