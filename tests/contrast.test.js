import { describe, it, expect } from 'vitest';
import {
  parseColor,
  relativeLuminance,
  contrastRatio,
  evaluateContrast,
  pickAccessibleText,
} from '../src/lib/contrast.js';

describe('WCAG 2.2 contrast utilities', () => {
  it('parsea hex cortos, largos y rgba', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('#171612')).toEqual({ r: 23, g: 22, b: 18, a: 1 });
    expect(parseColor('rgba(255, 81, 64, 0.5)')).toEqual({ r: 255, g: 81, b: 64, a: 0.5 });
    expect(parseColor('invalido')).toBeNull();
  });

  it('calcula luminancia y ratio de contraste WCAG 2.2 exactos', () => {
    expect(relativeLuminance('#000000')).toBeCloseTo(0, 5);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 2);

    const aaPass = evaluateContrast('#f2efe6', '#111110');
    expect(aaPass.aaa).toBe(true);
    expect(aaPass.aa).toBe(true);
    expect(aaPass.level).toBe('AAA');

    const fail = evaluateContrast('#888888', '#999999');
    expect(fail.aa).toBe(false);
    expect(fail.level).toBe('FAIL');
  });

  it('elige texto accesible sobre pistas cromáticas de Montaje', () => {
    const amber = pickAccessibleText('#ffb340');
    expect(amber.color).toBe('#171612');
    expect(amber.ratio).toBeGreaterThanOrEqual(7);

    const darkBg = pickAccessibleText('#111110');
    expect(darkBg.color).toBe('#faf9f5');
    expect(darkBg.level).toBe('AAA');
  });
});
