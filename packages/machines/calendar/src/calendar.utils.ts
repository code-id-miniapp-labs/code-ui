import { isNotEmpty, isNotNull } from "@code-id-labs/utils";
import {
  compareIso,
  compareYearMonth,
  formatIsoDate,
  formatIsoMonth,
  getDayOfWeek,
  pad4,
  parseIsoDate,
  type CalendarDateInput,
  type CalendarYearMonth,
} from "./calendar.date";
import type {
  CalendarCellSelectionState,
  CalendarChangeDetails,
  CalendarDateMeta,
  CalendarGranularity,
  CalendarLabels,
  CalendarRangeValue,
  CalendarSelectionMode,
  CalendarValue,
  CalendarValueInput,
} from "./calendar.types";

export function resolveCellSelectionState(
  key: string,
  value: CalendarValue,
  selectionMode: CalendarSelectionMode,
): CalendarCellSelectionState {
  if (!value) return "";
  if (selectionMode === "single") {
    return value === key ? "selected" : "";
  }
  if (selectionMode === "multiple") {
    return Array.isArray(value) && value.includes(key) ? "selected" : "";
  }
  const range =
    typeof value === "object" && !Array.isArray(value)
      ? (value as CalendarRangeValue)
      : null;
  if (!range?.start) return "";
  if (!range.end) {
    return key === range.start ? "start" : "";
  }
  if (key === range.start && key === range.end) return "start-end";
  if (key === range.start) return "start";
  if (key === range.end) return "end";
  if (compareIso(key, range.start) > 0 && compareIso(key, range.end) < 0) {
    return "middle";
  }
  return "";
}

export function formatByGranularity(
  input: CalendarDateInput,
  granularity: CalendarGranularity,
): string | null {
  const parts = parseIsoDate(input);
  if (!parts) return null;
  if (granularity === "year") return pad4(parts.year);
  if (granularity === "month") return formatIsoMonth(parts.year, parts.month);
  return formatIsoDate(parts.year, parts.month, parts.day);
}

export function normalizeCalendarValue(
  raw: CalendarValueInput,
  selectionMode: CalendarSelectionMode,
  granularity: CalendarGranularity,
): CalendarValue {
  if (!isNotNull(raw) || raw === "") {
    return selectionMode === "multiple" ? [] : null;
  }

  if (selectionMode === "single") {
    if (Array.isArray(raw)) {
      return raw.length > 0 ? formatByGranularity(raw[0], granularity) : null;
    }
    if (typeof raw === "object" && !(raw instanceof Date) && "start" in raw) {
      return formatByGranularity(raw.start, granularity);
    }
    return formatByGranularity(raw as CalendarDateInput, granularity);
  }

  if (selectionMode === "multiple") {
    const arr = Array.isArray(raw) ? raw : [raw];
    const set = new Set<string>();
    for (let i = 0; i < arr.length; i++) {
      const formatted = formatByGranularity(
        arr[i] as CalendarDateInput,
        granularity,
      );
      if (formatted) set.add(formatted);
    }
    const list = Array.from(set);
    list.sort();
    return list;
  }

  // Range mode: accept { start, end } object OR [start, end] tuple
  let startRaw: CalendarDateInput = null;
  let endRaw: CalendarDateInput = null;
  if (Array.isArray(raw)) {
    startRaw = raw[0] as CalendarDateInput;
    endRaw = raw[1] as CalendarDateInput;
  } else if (typeof raw === "object" && !(raw instanceof Date) && "start" in raw) {
    startRaw = (raw as CalendarRangeValue).start;
    endRaw = (raw as CalendarRangeValue).end;
  } else {
    startRaw = raw as CalendarDateInput;
  }

  let start = formatByGranularity(startRaw, granularity);
  let end = formatByGranularity(endRaw, granularity);

  if (!start && !end) return null;
  if (!start && end) {
    start = end;
    end = null;
  }
  if (start && end && compareIso(start, end) > 0) {
    const tmp = start;
    start = end;
    end = tmp;
  }

  return { start, end };
}

export function parseYearMonth(input: CalendarDateInput): CalendarYearMonth | null {
  const parts = parseIsoDate(input);
  if (!parts) return null;
  return { year: parts.year, month: parts.month };
}

export function extractAnchorIso(value: CalendarValue): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0] ?? null;
  return value.start ?? value.end ?? null;
}

export function buildChangeDetails(
  value: CalendarValue,
  selectionMode: CalendarSelectionMode,
): CalendarChangeDetails {
  if (selectionMode === "single") {
    const str = typeof value === "string" ? value : null;
    return {
      value: str,
      dates: str ? [str] : [],
      complete: Boolean(str),
    };
  }

  if (selectionMode === "multiple") {
    const arr = Array.isArray(value) ? [...value] : [];
    return {
      value: arr,
      dates: arr,
      complete: arr.length > 0,
    };
  }

  const range =
    value && typeof value === "object" && !Array.isArray(value)
      ? value
      : null;
  if (!range || !range.start) {
    return { value: null, dates: [], complete: false };
  }
  if (!range.end) {
    return {
      value: { start: range.start, end: null },
      dates: [range.start],
      complete: false,
    };
  }
  return {
    value: { start: range.start, end: range.end },
    dates: [range.start, range.end],
    complete: true,
  };
}

export function hasCalendarValue(value: CalendarValue): boolean {
  if (!value) return false;
  if (typeof value === "string") return isNotEmpty(value);
  if (Array.isArray(value)) return value.length > 0;
  return Boolean(value.start || value.end);
}

export interface DateDisableRules {
  minIso: string | null;
  maxIso: string | null;
  disabledWeekdays: readonly number[];
  disabledDateSet: Set<string>;
  dates: Record<string, CalendarDateMeta> | null;
  isDateDisabled: ((iso: string) => boolean) | null;
}

const CHECK_OK = { disabled: false, unavailable: false };
const CHECK_DISABLED = { disabled: true, unavailable: false };
const CHECK_UNAVAILABLE = { disabled: true, unavailable: true };

export function checkDateDisabled(
  iso: string,
  year: number,
  month: number,
  day: number,
  rules: DateDisableRules,
): { disabled: boolean; unavailable: boolean } {
  const meta = rules.dates?.[iso];
  if (meta) {
    if (meta.unavailable) return CHECK_UNAVAILABLE;
    if (meta.disabled) return CHECK_DISABLED;
  }
  if (rules.minIso && compareIso(iso, rules.minIso) < 0) {
    return CHECK_DISABLED;
  }
  if (rules.maxIso && compareIso(iso, rules.maxIso) > 0) {
    return CHECK_DISABLED;
  }
  if (rules.disabledDateSet.size > 0 && rules.disabledDateSet.has(iso)) {
    return CHECK_DISABLED;
  }
  if (rules.disabledWeekdays.length > 0) {
    const dow = getDayOfWeek(year, month, day);
    if (rules.disabledWeekdays.includes(dow)) {
      return CHECK_DISABLED;
    }
  }
  if (rules.isDateDisabled && rules.isDateDisabled(iso)) {
    return CHECK_DISABLED;
  }
  return CHECK_OK;
}

export function isMonthWithinBounds(
  ym: CalendarYearMonth,
  minYm: CalendarYearMonth | null,
  maxYm: CalendarYearMonth | null,
): boolean {
  if (minYm && compareYearMonth(ym, minYm) < 0) return false;
  if (maxYm && compareYearMonth(ym, maxYm) > 0) return false;
  return true;
}

export function isYearWithinBounds(
  year: number,
  minYm: CalendarYearMonth | null,
  maxYm: CalendarYearMonth | null,
): boolean {
  if (minYm && year < minYm.year) return false;
  if (maxYm && year > maxYm.year) return false;
  return true;
}

export const DEFAULT_MONTH_NAMES: readonly string[] = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const DEFAULT_SHORT_MONTH_NAMES: readonly string[] = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const DEFAULT_WEEKDAY_LABELS: readonly string[] = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
];

export interface ResolveCalendarLabelsInput {
  labels?: CalendarLabels | null | undefined;
  monthNames?: readonly string[] | null | undefined;
  shortMonthNames?: readonly string[] | null | undefined;
  weekdayLabels?: readonly string[] | null | undefined;
  weekStartsOn?: number | undefined;
  headingFormat?: string | undefined;
  rangeStartTitle?: string | undefined;
  rangeEndTitle?: string | undefined;
}

export interface ResolvedCalendarLabels {
  months: string[];
  shortMonths: string[];
  weekdays: string[];
  headingFormat: string;
  selectPlaceholder: string;
  rangeStartTitle: string;
  rangeEndTitle: string;
}

export const DEFAULT_RESOLVED_CALENDAR_LABELS: ResolvedCalendarLabels = {
  months: [...DEFAULT_MONTH_NAMES],
  shortMonths: [...DEFAULT_SHORT_MONTH_NAMES],
  weekdays: [...DEFAULT_WEEKDAY_LABELS],
  headingFormat: "{month} {year}",
  selectPlaceholder: "Select",
  rangeStartTitle: "Start",
  rangeEndTitle: "End",
};

export function resolveCalendarLabels(
  input: ResolveCalendarLabelsInput,
): ResolvedCalendarLabels {
  const labels = input.labels ?? null;
  const start = (((Number(input.weekStartsOn) || 0) % 7) + 7) % 7;

  if (
    !labels &&
    !input.monthNames &&
    !input.shortMonthNames &&
    !input.weekdayLabels &&
    start === 0 &&
    !input.headingFormat &&
    !input.rangeStartTitle &&
    !input.rangeEndTitle
  ) {
    return DEFAULT_RESOLVED_CALENDAR_LABELS;
  }

  const customMonths =
    Array.isArray(input.monthNames) && input.monthNames.length === 12
      ? input.monthNames.map(String)
      : Array.isArray(labels?.months) && labels.months.length === 12
        ? labels.months.map(String)
        : null;

  const months = customMonths ?? [...DEFAULT_MONTH_NAMES];

  const shortMonths =
    Array.isArray(input.shortMonthNames) && input.shortMonthNames.length === 12
      ? input.shortMonthNames.map(String)
      : Array.isArray(labels?.shortMonths) && labels.shortMonths.length === 12
        ? labels.shortMonths.map(String)
        : customMonths
          ? customMonths.map((m) => m.slice(0, 3))
          : [...DEFAULT_SHORT_MONTH_NAMES];

  const baseWeekdays =
    Array.isArray(input.weekdayLabels) && input.weekdayLabels.length === 7
      ? input.weekdayLabels.map(String)
      : Array.isArray(labels?.weekdays) && labels.weekdays.length === 7
        ? labels.weekdays.map(String)
        : [...DEFAULT_WEEKDAY_LABELS];

  const weekdays =
    start === 0
      ? baseWeekdays
      : [...baseWeekdays.slice(start), ...baseWeekdays.slice(0, start)];

  return {
    months,
    shortMonths,
    weekdays,
    headingFormat: input.headingFormat || labels?.headingFormat || "{month} {year}",
    selectPlaceholder: labels?.selectPlaceholder || "Select",
    rangeStartTitle: input.rangeStartTitle || labels?.rangeStartTitle || "Start",
    rangeEndTitle: input.rangeEndTitle || labels?.rangeEndTitle || "End",
  };
}

export function formatCalendarHeading(
  monthLabel: string,
  year: number,
  format = "{month} {year}",
): string {
  return format
    .replace("{month}", monthLabel)
    .replace("{year}", String(year));
}
