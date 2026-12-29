// calendar.js — Fechas civiles (`YYYY-MM-DD`) para calendarios. Sin zona horaria: un día es un día.

const at = (date) => new Date(`${date}T00:00:00Z`);
const iso = (value) => value.toISOString().slice(0, 10);

export const isDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(at(value).getTime()) && iso(at(value)) === value;

export function addDays(date, days) {
  const next = at(date);
  next.setUTCDate(next.getUTCDate() + days);
  return iso(next);
}

/** Suma meses sin saltarse uno: del 31 de enero se pasa al último día de febrero. */
export function addMonths(date, months) {
  const [year, month, day] = date.split('-').map(Number);
  const last = new Date(Date.UTC(year, month - 1 + months + 1, 0));
  last.setUTCDate(Math.min(day, last.getUTCDate()));
  return iso(last);
}

/** `weekStart`: 0 domingo, 1 lunes, 6 sábado. */
export function weekDays(date, weekStart = 1) {
  const back = (at(date).getUTCDay() - weekStart + 7) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(date, i - back));
}

/** Semanas completas que cubren el mes: de 28 a 42 días. */
export function monthDays(date, weekStart = 1) {
  const first = `${date.slice(0, 7)}-01`;
  const last = addDays(addMonths(first, 1), -1);
  const days = [];
  for (let day = weekDays(first, weekStart)[0]; day <= last || days.length % 7; day = addDays(day, 1)) days.push(day);
  return days;
}

export const shiftPeriod = (date, view, step) => (view === 'week' ? addDays(date, 7 * step) : addMonths(date, step));

/** Eventos por día: primero los que no tienen hora, después por hora y título. */
export function groupByDate(events) {
  const days = new Map();
  for (const event of events) {
    if (!isDate(event.date)) continue;
    if (!days.has(event.date)) days.set(event.date, []);
    days.get(event.date).push(event);
  }
  for (const list of days.values()) list.sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title));
  return days;
}
