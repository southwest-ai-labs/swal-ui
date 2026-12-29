import { describe, expect, it } from 'vitest';
import { addDays, addMonths, groupByDate, isDate, monthDays, shiftPeriod, weekDays } from '../src/lib/calendar.js';

describe('calendar', () => {
  it('rechaza fechas que no existen', () => {
    expect(['2026-12-29', '2028-02-29'].every(isDate)).toBe(true);
    expect(['2027-02-29', '2026-13-01', '2026-1-1', '', null, 'martes'].some(isDate)).toBe(false);
  });
  it('pasa de mes y de año sin saltarse febrero', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
    expect(shiftPeriod('2026-12-29', 'week', 1)).toBe('2027-01-05');
    expect(shiftPeriod('2026-12-31', 'month', 2)).toBe('2027-02-28');
  });
  it('dibuja semanas completas desde el día elegido', () => {
    expect(weekDays('2026-12-29')[0]).toBe('2026-12-28');
    expect(weekDays('2027-01-03')[0]).toBe('2026-12-28');
    expect(weekDays('2026-12-29', 0)[0]).toBe('2026-12-27');
    const january = monthDays('2027-01-15');
    expect([january[0], january.at(-1), january.length]).toEqual(['2026-12-28', '2027-01-31', 35]);
    expect(monthDays('2027-02-01')).toHaveLength(28);
    expect(monthDays('2027-05-01')).toHaveLength(42);
  });
  it('ordena cada día por hora y deja fuera lo que no tiene fecha', () => {
    const days = groupByDate([
      { date: '2027-01-02', time: '18:00', title: 'B' }, { date: '2027-01-02', title: 'Z' },
      { date: '2027-01-02', time: '09:00', title: 'C' }, { date: 'martes', title: 'X' },
    ]);
    expect([...days.keys()]).toEqual(['2027-01-02']);
    expect(days.get('2027-01-02').map((e) => e.title)).toEqual(['Z', 'C', 'B']);
  });
});
