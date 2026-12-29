export type CalendarView = 'month' | 'week';
export interface CalendarEvent {
  id: string;
  /** Día civil, `YYYY-MM-DD`. */
  date: string;
  /** Hora local, `HH:MM`. */
  time?: string;
  title: string;
  meta?: string;
  /** Pista de color del tema, de 1 a 6. */
  tone?: number;
  state?: 'done' | 'late';
  movable?: boolean;
  href?: string;
}
export declare function isDate(value: unknown): value is string;
export declare function addDays(date: string, days: number): string;
export declare function addMonths(date: string, months: number): string;
export declare function weekDays(date: string, weekStart?: number): string[];
export declare function monthDays(date: string, weekStart?: number): string[];
export declare function shiftPeriod(date: string, view: CalendarView, step: number): string;
export declare function groupByDate<T extends { date: string; time?: string; title: string }>(events: readonly T[]): Map<string, T[]>;
