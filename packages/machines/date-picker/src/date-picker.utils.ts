import {
  DEFAULT_MONTH_NAMES,
  DEFAULT_SHORT_MONTH_NAMES,
  clampIso,
  formatByGranularity,
  getTodayIso,
  pad2,
  pad4,
  parseIsoDate,
  toIsoDate,
  type CalendarDateInput,
  type CalendarGranularity,
  type CalendarRangeValue,
  type CalendarSelectionMode,
  type CalendarValue,
  type ResolvedCalendarLabels,
} from "@code-id-labs/calendar";
import { isNotNull } from "@code-id-labs/utils";
import type { DatePickerMode } from "./date-picker.types";

const DISPLAY_TOKEN_RE = /YYYY|YY|MMMM|MMM|MM|M|DD|D/g;

export function resolveConfirmable(
  confirmable: boolean | null | undefined,
  mode: DatePickerMode,
): boolean {
  if (isNotNull(confirmable)) return Boolean(confirmable);
  return mode === "native";
}

export function isRangeIncomplete(
  value: CalendarValue,
  selectionMode: CalendarSelectionMode,
): boolean {
  if (selectionMode !== "range") return false;
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const range = value as CalendarRangeValue;
  return Boolean(range.start && !range.end);
}

export function isValueComplete(
  value: CalendarValue,
  selectionMode: CalendarSelectionMode,
): boolean {
  if (!value) return false;
  if (selectionMode === "single") {
    return typeof value === "string" && value.length > 0;
  }
  if (selectionMode === "multiple") {
    return Array.isArray(value) && value.length > 0;
  }
  if (typeof value === "object" && !Array.isArray(value)) {
    return Boolean(value.start && value.end);
  }
  return false;
}

export function resolveShouldCloseOnSelect(
  closeOnSelect: boolean | null | undefined,
  selectionMode: CalendarSelectionMode,
  complete: boolean,
): boolean {
  if (closeOnSelect === false) return false;
  if (selectionMode === "range") {
    return complete;
  }
  if (selectionMode === "multiple") {
    return closeOnSelect === true;
  }
  return complete;
}

export interface ResolveNativeFallbackInput {
  draftValue: CalendarValue;
  selectionMode: CalendarSelectionMode;
  granularity: CalendarGranularity;
  minDate: CalendarDateInput;
  maxDate: CalendarDateInput;
  today: CalendarDateInput;
  calendarPlaceholder: CalendarDateInput;
}

/**
 * Resolves the active wheel value when Confirm is tapped in `mode="native"`
 * before the user has scrolled any column (or when a range only has `start`).
 */
export function resolveNativeFallbackValue(
  input: ResolveNativeFallbackInput,
): CalendarValue {
  const {
    draftValue,
    selectionMode,
    granularity,
    minDate,
    maxDate,
    today,
    calendarPlaceholder,
  } = input;

  if (isValueComplete(draftValue, selectionMode)) {
    return draftValue;
  }

  const todayIso = getTodayIso(today);
  const minIso = toIsoDate(minDate);
  const maxIso = toIsoDate(maxDate);
  const anchorIso = toIsoDate(calendarPlaceholder) ?? todayIso;
  const clampedIso = clampIso(anchorIso, minIso, maxIso);
  const formatted = formatByGranularity(clampedIso, granularity) ?? clampedIso;

  if (selectionMode === "single") {
    return formatted;
  }
  if (selectionMode === "multiple") {
    return [formatted];
  }

  const range =
    draftValue && typeof draftValue === "object" && !Array.isArray(draftValue)
      ? (draftValue as CalendarRangeValue)
      : null;
  if (range?.start) {
    return { start: range.start, end: range.end ?? range.start };
  }
  return { start: formatted, end: formatted };
}

/**
 * Formats an ISO date/month/year string using lightweight tokens:
 * `YYYY`, `YY`, `MMMM`, `MMM`, `MM`, `M`, `DD`, `D`.
 * Uses single-pass replacement so month names containing token letters are safe.
 */
export function formatDateToken(
  iso: string,
  format: string,
  labels?: Pick<ResolvedCalendarLabels, "months" | "shortMonths"> | null,
): string {
  if (!iso || !format) return iso;
  const parts = parseIsoDate(iso);
  if (!parts) return iso;

  const months = labels?.months ?? DEFAULT_MONTH_NAMES;
  const shortMonths = labels?.shortMonths ?? DEFAULT_SHORT_MONTH_NAMES;

  return format.replace(DISPLAY_TOKEN_RE, (token) => {
    switch (token) {
      case "YYYY":
        return pad4(parts.year);
      case "YY":
        return pad2(parts.year % 100);
      case "MMMM":
        return months[parts.month - 1] ?? pad2(parts.month);
      case "MMM":
        return shortMonths[parts.month - 1] ?? pad2(parts.month);
      case "MM":
        return pad2(parts.month);
      case "M":
        return String(parts.month);
      case "DD":
        return pad2(parts.day);
      case "D":
        return String(parts.day);
      default:
        return token;
    }
  });
}

export interface FormatDatePickerDisplayOptions {
  value: CalendarValue;
  dates: readonly string[];
  selectionMode: CalendarSelectionMode;
  displayFormat?: string | undefined;
  valueFormatter?:
    | ((value: CalendarValue, dates: string[]) => string)
    | null
    | undefined;
  rangeSeparator?: string | undefined;
  multipleSeparator?: string | undefined;
  maxDisplayDates?: number | undefined;
  labels?: Pick<ResolvedCalendarLabels, "months" | "shortMonths"> | null;
}

export function formatDatePickerDisplay(
  options: FormatDatePickerDisplayOptions,
): string {
  const {
    value,
    dates,
    selectionMode,
    displayFormat = "",
    valueFormatter,
    rangeSeparator = " – ",
    multipleSeparator = ", ",
    maxDisplayDates = 2,
    labels,
  } = options;

  if (typeof valueFormatter === "function") {
    const custom = valueFormatter(value, [...dates]);
    if (typeof custom === "string") return custom;
  }

  if (!value) return "";

  const fmt = (iso: string) =>
    displayFormat ? formatDateToken(iso, displayFormat, labels) : iso;

  if (selectionMode === "single") {
    return typeof value === "string" ? fmt(value) : "";
  }

  if (selectionMode === "range") {
    if (typeof value !== "object" || Array.isArray(value)) return "";
    const { start, end } = value;
    if (!start && !end) return "";
    if (start && end) return `${fmt(start)}${rangeSeparator}${fmt(end)}`;
    return fmt(start ?? end ?? "");
  }

  const list = Array.isArray(value) ? value : [];
  if (list.length === 0) return "";

  const limit =
    typeof maxDisplayDates === "number" && maxDisplayDates > 0
      ? Math.trunc(maxDisplayDates)
      : 0;
  if (limit > 0 && list.length > limit) {
    const visible = list.slice(0, limit).map(fmt).join(multipleSeparator);
    return `${visible} +${list.length - limit}`;
  }
  return list.map(fmt).join(multipleSeparator);
}
