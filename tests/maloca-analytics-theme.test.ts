import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const THEME_CSS = readFileSync(join(ROOT, 'src/tokens/maloca-analytics.css'), 'utf8');
const THEMES_INDEX = readFileSync(join(ROOT, 'src/themes.css'), 'utf8');
const PKG_JSON = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
  exports: Record<string, unknown>;
};

const CONTRACT_TOKENS = [
  '--swal-bg',
  '--swal-surface',
  '--swal-text',
  '--swal-text-secondary',
  '--swal-text-muted',
  '--swal-border',
  '--swal-accent',
  '--swal-accent-contrast',
  '--swal-success',
  '--swal-warning',
  '--swal-danger',
  '--swal-font',
  '--swal-font-mono',
  '--swal-radius',
];

const CONTRAST_PAIRS: Array<[string, string, string]> = [
  ['--swal-text', '--swal-bg', 'texto principal sobre fondo'],
  ['--swal-text-secondary', '--swal-bg', 'texto secundario sobre fondo'],
  ['--swal-text-muted', '--swal-bg', 'texto tenue sobre fondo'],
  ['--swal-text', '--swal-surface', 'texto principal sobre superficie'],
  ['--swal-accent-contrast', '--swal-accent', 'texto sobre acento'],
  ['--swal-success', '--swal-bg', 'exito sobre fondo'],
  ['--swal-warning', '--swal-bg', 'alerta sobre fondo'],
  ['--swal-danger', '--swal-bg', 'peligro sobre fondo'],
];

function extractBlock(css: string, selector: string): Record<string, string> {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = clean.match(new RegExp(`${escaped}\\s*\\{([^{}]*)\\}`, 'm'));
  if (!match) return {};
  const tokens: Record<string, string> = {};
  for (const m of match[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    tokens[m[1]] = m[2].trim();
  }
  return tokens;
}

function parseHex(hex: string): [number, number, number] {
  const m = hex.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) throw new Error(`Expected 6-digit hex color, got: ${hex}`);
  return [
    parseInt(m[1].slice(0, 2), 16),
    parseInt(m[1].slice(2, 4), 16),
    parseInt(m[1].slice(4, 6), 16),
  ];
}

function luminance([r, g, b]: [number, number, number]): number {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const [hi, lo] = [luminance(parseHex(fgHex)), luminance(parseHex(bgHex))].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('@swal/ui theme: maloca-analytics', () => {
  for (const mode of ['maloca-analytics', 'maloca-analytics-dark'] as const) {
    const tokens = extractBlock(THEME_CSS, `[data-theme="${mode}"]`);

    it(`defines full SWAL token contract for ${mode}`, () => {
      for (const token of CONTRACT_TOKENS) {
        expect(tokens[token], `missing ${token} in ${mode}`).toBeTruthy();
      }
      expect(tokens['--maloca-primary']).toBeTruthy();
      expect(tokens['--maloca-surface-container']).toBeTruthy();
    });

    it(`passes WCAG 2.2 AA (>= 4.5:1) for all semantic pairs in ${mode}`, () => {
      for (const [fg, bg, label] of CONTRAST_PAIRS) {
        const ratio = contrastRatio(tokens[fg], tokens[bg]);
        expect(ratio, `${mode} ${label} (${tokens[fg]} on ${tokens[bg]})`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  it('defines signature animations with prefers-reduced-motion support', () => {
    expect(THEME_CSS).toContain('@keyframes malocaScanBeam');
    expect(THEME_CSS).toContain('@keyframes malocaSealPop');
    expect(THEME_CSS).toContain('prefers-reduced-motion: reduce');
  });

  it('is registered in themes.css and exported in package.json', () => {
    expect(THEMES_INDEX).toContain("@import './tokens/maloca-analytics.css';");
    expect(PKG_JSON.exports['./maloca-analytics.css']).toBeDefined();
    expect(PKG_JSON.exports['./tokens/maloca-analytics.css']).toBeDefined();
  });
});
