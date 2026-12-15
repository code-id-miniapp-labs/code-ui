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

function parseFastIsoDay(s: string): CalendarDateParts | null {
  if (s.length !== 10 || s.charCodeAt(4) !== 45 || s.charCodeAt(7) !== 45) {
    return null;
  }
  const y0 = s.charCodeAt(0) - 48;
  const y1 = s.charCodeAt(1) - 48;
  const y2 = s.charCodeAt(2) - 48;
  const y3 = s.charCodeAt(3) - 48;
  const m0 = s.charCodeAt(5) - 48;
  const m1 = s.charCodeAt(6) - 48;
  const d0 = s.charCodeAt(8) - 48;
  const d1 = s.charCodeAt(9) - 48;
  if (
    y0 < 0 || y0 > 9 ||
    y1 < 0 || y1 > 9 ||
    y2 < 0 || y2 > 9 ||
    y3 < 0 || y3 > 9 ||
    m0 < 0 || m0 > 9 ||
    m1 < 0 || m1 > 9 ||
    d0 < 0 || d0 > 9 ||
    d1 < 0 || d1 > 9
  ) {
    return null;
  }
  const year = y0 * 1000 + y1 * 100 + y2 * 10 + y3;
  const month = m0 * 10 + m1;
  const day = d0 * 10 + d1;
  return isValidDateParts(year, month, day) ? { year, month, day } : null;
}

export function parseIsoDate(
  input: CalendarDateInput,
): CalendarDateParts | null {
  if (input === null || input === undefined || input === "") return null;

  if (typeof input === "string") {
    if (input.length === 10 && input.charCodeAt(4) === 45 && input.charCodeAt(7) === 45) {
      return parseFastIsoDay(input);
    }
  } else if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    const year = input.getFullYear();
    const month = input.getMonth() + 1;
    const day = input.getDate();
    return isValidDateParts(year, month, day) ? { year, month, day } : null;
  } else if (typeof input === "number") {
    if (!Number.isFinite(input)) return null;
    const d = new Date(input);
    if (Number.isNaN(d.getTime())) return null;
    return {
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate(),
    };
  } else if (typeof input === "object") {
    const year = Number(input.year);
    const month = Number(input.month);
    const day = Number(input.day);
    return isValidDateParts(year, month, day) ? { year, month, day } : null;
  }

  const trimmed = String(input).trim();
  const fast = parseFastIsoDay(trimmed);
  if (fast) return fast;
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
  cb: (iso: string, year: number, month: number, day: number) => boolean | void,
): boolean {
  const startParts = parseIsoDate(startIso);
  const endParts = parseIsoDate(endIso);
  if (!startParts || !endParts) {
    return false;
  }
  const startMs = Date.UTC(
    startParts.year,
    startParts.month - 1,
    startParts.day,
  );
  const endMs = Date.UTC(endParts.year, endParts.month - 1, endParts.day);
  if (endMs < startMs) {
    return false;
  }
  const total = Math.round((endMs - startMs) / MS_PER_DAY);
  for (let i = 0; i <= total; i++) {
    if (i === 0) {
      if (cb(startIso, startParts.year, startParts.month, startParts.day) === true) {
        return true;
      }
      continue;
    }
    const d = new Date(startMs + i * MS_PER_DAY);
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    if (cb(formatIsoDate(y, m, day), y, m, day) === true) return true;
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

  const prevPrefix = `${pad4(prevYm.year)}-${pad2(prevYm.month)}-`;
  const curPrefix = `${pad4(year)}-${pad2(month)}-`;
  const nextPrefix = `${pad4(nextYm.year)}-${pad2(nextYm.month)}-`;

  const cells: RawCalendarDayCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    if (i < leadingCount) {
      const day = prevMonthDays - leadingCount + 1 + i;
      cells.push({
        iso: `${prevPrefix}${pad2(day)}`,
        year: prevYm.year,
        month: prevYm.month,
        day,
        outside: true,
      });
    } else if (i < rawTotal) {
      const day = i - leadingCount + 1;
      cells.push({
        iso: `${curPrefix}${pad2(day)}`,
        year,
        month,
        day,
        outside: false,
      });
    } else {
      const day = i - rawTotal + 1;
      cells.push({
        iso: `${nextPrefix}${pad2(day)}`,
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
