export interface WidgetOptionChoice {
  value: string | number;
  label: string;
}
export interface WidgetOption {
  key: string;
  label: string;
  type: 'select' | 'toggle';
  choices?: WidgetOptionChoice[];
  default: string | number | boolean;
}
export type WidgetOptionValues = Record<string, string | number | boolean>;
export interface WidgetDef {
  id: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  /** Pista de color 1–6 del tema Studio; 0 o nada: neutro. */
  tone?: number;
  w?: number;
  h?: number;
  minWidth?: number;
  /** Aparece sola al final aunque la vista no la incluya, hasta que alguien la quite. */
  auto?: boolean;
  options?: WidgetOption[];
}
export interface BoardItem {
  id: string;
  w: number;
  h: number;
  tone: number;
  fill: boolean;
  options: WidgetOptionValues;
}
export type BoardItemInput = Pick<BoardItem, 'id'> & Partial<BoardItem>;
export interface BoardView {
  id: string;
  label: string;
  description?: string;
  surface?: 'cards' | 'lines';
  items: BoardItemInput[];
}
export interface BoardState {
  version?: number;
  view: string;
  density: 'comfortable' | 'compact';
  surfaces: Record<string, 'cards' | 'lines'>;
  boards: Record<string, BoardItem[]>;
  removed: Record<string, string[]>;
}
export interface PackedWidget {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
export const BOARD_VERSION: number;
export const BOARD_COLUMNS: { wide: 12; medium: 6; small: 2 };
export const BOARD_WIDTHS: number[];
export const BOARD_HEIGHTS: number[];
export function spanFor(w: number, cols: number): number;
export function packBoard(items: ReadonlyArray<{ id: string; w: number; h: number }>, cols: number): PackedWidget[];
export function moveWidget<T extends { id: string }>(items: T[], id: string, to: number): T[];
export function nearestWidth(w: number, min?: number): number;
export function resolveOptions(def: Pick<WidgetDef, 'options'> | undefined, saved?: WidgetOptionValues): WidgetOptionValues;
export function resolveItems(saved: unknown, defs: readonly WidgetDef[], removed?: readonly string[]): BoardItem[];
export function loadBoard(key: string): BoardState | null;
export function saveBoard(key: string, state: BoardState): boolean;
