const MS_PER_DAY = 86_400_000;
const MAX_SCROLL_MONTHS = 24;
const DAYS_IN_MONTH = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

export interface CalendarYearMonth {
  year: number;
  month: number;
}

export type CalendarDateInput =
  | string
  | number
  | Date
  | CalendarDateParts
  | null
  | undefined;

export interface RawCalendarDayCell {
  iso: string;
  year: number;
  month: number;
  day: number;
  outside: boolean;
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function pad4(n: number): string {
  const s = String(Math.max(0, Math.trunc(n)));
  if (s.length >= 4) return s;
  return "0000".slice(s.length) + s;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2 && isLeapYear(year)) return 29;
  return DAYS_IN_MONTH[month] ?? 31;
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${pad4(year)}-${pad2(month)}-${pad2(day)}`;
}

export function formatIsoMonth(year: number, month: number): string {
  return `${pad4(year)}-${pad2(month)}`;
}

function isValidDateParts(year: number, month: number, day: number): boolean {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return false;
  }
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) {
    return false;
  }
  return day <= daysInMonth(year, month);
}

export function parseIsoDate(
  input: CalendarDateInput,
): CalendarDateParts | null {
  if (input === null || input === undefined || input === "") return null;

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    const year = input.getFullYear();
    const month = input.getMonth() + 1;
    const day = input.getDate();
    return isValidDateParts(year, month, day) ? { year, month, day } : null;
  }

  if (typeof input === "number") {
    if (!Number.isFinite(input)) return null;
    const d = new Date(input);
    if (Number.isNaN(d.getTime())) return null;
    return {
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate(),
    };
  }

  if (typeof input === "object") {
    const year = Number(input.year);
    const month = Number(input.month);
    const day = Number(input.day);
    return isValidDateParts(year, month, day) ? { year, month, day } : null;
  }

  const trimmed = String(input).trim();
  const fullMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|T|\s)/.exec(trimmed);
  if (fullMatch) {
    const year = Number(fullMatch[1]);
    const month = Number(fullMatch[2]);
    const day = Number(fullMatch[3]);
    return isValidDateParts(year, month, day) ? { year, month, day } : null;
  }

  const ymMatch = /^(\d{4})-(\d{1,2})$/.exec(trimmed);
  if (ymMatch) {
    const year = Number(ymMatch[1]);
    const month = Number(ymMatch[2]);
    return isValidDateParts(year, month, 1) ? { year, month, day: 1 } : null;
  }

  const yMatch = /^(\d{4})$/.exec(trimmed);
  if (yMatch) {
    const year = Number(yMatch[1]);
    return isValidDateParts(year, 1, 1) ? { year, month: 1, day: 1 } : null;
  }

  return null;
}

export function toIsoDate(input: CalendarDateInput): string | null {
  const parts = parseIsoDate(input);
  return parts ? formatIsoDate(parts.year, parts.month, parts.day) : null;
}

export function getTodayIso(override?: CalendarDateInput): string {
  const parsed = parseIsoDate(override);
  if (parsed) return formatIsoDate(parsed.year, parsed.month, parsed.day);
  const now = new Date();
  return formatIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function compareIso(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function compareYearMonth(
  a: CalendarYearMonth,
  b: CalendarYearMonth,
): number {
  if (a.year !== b.year) return a.year < b.year ? -1 : 1;
  if (a.month !== b.month) return a.month < b.month ? -1 : 1;
  return 0;
}

export function addMonths(
  ym: CalendarYearMonth,
  delta: number,
): CalendarYearMonth {
  const totalMonths = ym.year * 12 + (ym.month - 1) + delta;
  const year = Math.floor(totalMonths / 12);
  const month = ((totalMonths % 12) + 12) % 12 + 1;
  return { year, month };
}

export function addYears(
  ym: CalendarYearMonth,
  delta: number,
): CalendarYearMonth {
  return { year: ym.year + delta, month: ym.month };
}

function toUtcMs(iso: string): number {
  const parts = parseIsoDate(iso);
  if (!parts) return NaN;
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

export function diffDays(startIso: string, endIso: string): number {
  const startMs = toUtcMs(startIso);
  const endMs = toUtcMs(endIso);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 0;
  return Math.round((endMs - startMs) / MS_PER_DAY);
}

export function addDays(iso: string, delta: number): string {
  const ms = toUtcMs(iso);
  if (Number.isNaN(ms)) return iso;
  const d = new Date(ms + delta * MS_PER_DAY);
  return formatIsoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function getDayOfWeek(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function clampIso(
  iso: string,
  min: string | null,
  max: string | null,
): string {
  let next = iso;
  if (min && compareIso(next, min) < 0) next = min;
  if (max && compareIso(next, max) > 0) next = max;
  return next;
}

export function clampYearMonth(
  ym: CalendarYearMonth,
  min: CalendarYearMonth | null,
  max: CalendarYearMonth | null,
): CalendarYearMonth {
  let next = ym;
  if (min && compareYearMonth(next, min) < 0) next = min;
  if (max && compareYearMonth(next, max) > 0) next = max;
  return next;
}

export function eachDateInRange(
  startIso: string,
  endIso: string,
  cb: (iso: string) => boolean | void,
): boolean {
  const total = diffDays(startIso, endIso);
  if (total < 0) return false;
  for (let i = 0; i <= total; i++) {
    const current = i === 0 ? startIso : addDays(startIso, i);
    if (cb(current) === true) return true;
  }
  return false;
}

export function buildMonthDays(
  year: number,
  month: number,
  weekStartsOn = 0,
  fixedWeeks = true,
): RawCalendarDayCell[] {
  const startOffset = (((weekStartsOn % 7) + 7) % 7) | 0;
  const firstWeekday = getDayOfWeek(year, month, 1);
  const leadingCount = (firstWeekday - startOffset + 7) % 7;
  const totalDays = daysInMonth(year, month);
  const rawTotal = leadingCount + totalDays;
  const totalCells = fixedWeeks ? 42 : Math.ceil(rawTotal / 7) * 7;

  const prevYm = addMonths({ year, month }, -1);
  const prevMonthDays = daysInMonth(prevYm.year, prevYm.month);
  const nextYm = addMonths({ year, month }, 1);

  const cells: RawCalendarDayCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    if (i < leadingCount) {
      const day = prevMonthDays - leadingCount + 1 + i;
      cells.push({
        iso: formatIsoDate(prevYm.year, prevYm.month, day),
        year: prevYm.year,
        month: prevYm.month,
        day,
        outside: true,
      });
    } else if (i < rawTotal) {
      const day = i - leadingCount + 1;
      cells.push({
        iso: formatIsoDate(year, month, day),
        year,
        month,
        day,
        outside: false,
      });
    } else {
      const day = i - rawTotal + 1;
      cells.push({
        iso: formatIsoDate(nextYm.year, nextYm.month, day),
        year: nextYm.year,
        month: nextYm.month,
        day,
        outside: true,
      });
    }
  }
  return cells;
}

export function buildScrollMonths(
  anchor: CalendarYearMonth,
  min: CalendarYearMonth | null,
  max: CalendarYearMonth | null,
  count = 12,
): CalendarYearMonth[] {
  const safeCount = Math.max(
    1,
    Math.min(MAX_SCROLL_MONTHS, Math.trunc(count) || 12),
  );
  const start = min ? min : anchor;
  const months: CalendarYearMonth[] = [];
  for (let i = 0; i < safeCount; i++) {
    const ym = addMonths(start, i);
    if (max && compareYearMonth(ym, max) > 0) break;
    months.push(ym);
  }
  if (months.length === 0) {
    months.push(clampYearMonth(anchor, min, max));
  }
  return months;
}

export function getDecadeStart(year: number): number {
  return Math.floor(year / 12) * 12;
}
