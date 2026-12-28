export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export type ContrastLevel = 'AAA' | 'AA' | 'AA-large' | 'FAIL';

export interface ContrastEvaluation {
  ratio: number;
  roundedRatio: number;
  aa: boolean;
  aaLarge: boolean;
  aaa: boolean;
  aaaLarge: boolean;
  uiComponent: boolean;
  level: ContrastLevel;
}

export function parseColor(input: string): RgbaColor | null;
export function compositeOver(fg: RgbaColor, bg: RgbaColor): RgbaColor;
export function relativeLuminance(color: string | RgbaColor): number;
export function contrastRatio(foreground: string | RgbaColor, background: string | RgbaColor): number;
export function evaluateContrast(foreground: string | RgbaColor, background: string | RgbaColor): ContrastEvaluation;
export function pickAccessibleText(
  background: string,
  candidates?: string[],
): { color: string; ratio: number; level: ContrastLevel };
