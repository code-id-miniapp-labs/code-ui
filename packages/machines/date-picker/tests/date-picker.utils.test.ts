import { describe, expect, it } from "vitest";
import { resolveCalendarLabels } from "@code-id-labs/calendar";
import {
  formatDatePickerDisplay,
  formatDateToken,
  isRangeIncomplete,
  isValueComplete,
  resolveConfirmable,
  resolveNativeFallbackValue,
  resolveShouldCloseOnSelect,
} from "../src";

describe("date-picker utils", () => {
  it("resolves confirmable and closeOnSelect defaults by mode and selectionMode", () => {
    expect(resolveConfirmable(null, "sheet")).toBe(false);
    expect(resolveConfirmable(null, "popover")).toBe(false);
    expect(resolveConfirmable(null, "native")).toBe(true);
    expect(resolveConfirmable(true, "sheet")).toBe(true);
    expect(resolveConfirmable(false, "native")).toBe(false);

    expect(resolveShouldCloseOnSelect(null, "single", true)).toBe(true);
    expect(resolveShouldCloseOnSelect(null, "single", false)).toBe(false);
    expect(resolveShouldCloseOnSelect(null, "range", false)).toBe(false);
    expect(resolveShouldCloseOnSelect(null, "range", true)).toBe(true);
    expect(resolveShouldCloseOnSelect(null, "multiple", true)).toBe(false);
    expect(resolveShouldCloseOnSelect(true, "multiple", true)).toBe(true);
    expect(resolveShouldCloseOnSelect(false, "single", true)).toBe(false);
  });

  it("checks completeness and incomplete ranges", () => {
    expect(isValueComplete("2026-12-15", "single")).toBe(true);
    expect(isValueComplete(null, "single")).toBe(false);
    expect(isValueComplete(["2026-12-15"], "multiple")).toBe(true);
    expect(isValueComplete([], "multiple")).toBe(false);
    expect(
      isValueComplete({ start: "2026-12-15", end: "2026-12-20" }, "range"),
    ).toBe(true);
    expect(isValueComplete({ start: "2026-12-15", end: null }, "range")).toBe(
      false,
    );
    expect(
      isRangeIncomplete({ start: "2026-12-15", end: null }, "range"),
    ).toBe(true);
    expect(
      isRangeIncomplete({ start: "2026-12-15", end: "2026-12-20" }, "range"),
    ).toBe(false);
  });

  it("resolves native wheel fallback value respecting minDate, maxDate, placeholder, and granularity", () => {
    expect(
      resolveNativeFallbackValue({
        draftValue: null,
        selectionMode: "single",
        granularity: "day",
        minDate: "2026-12-20",
        maxDate: "2027-01-31",
        today: "2026-12-15",
        calendarPlaceholder: null,
      }),
    ).toBe("2026-12-20");

    expect(
      resolveNativeFallbackValue({
        draftValue: null,
        selectionMode: "single",
        granularity: "month",
        minDate: null,
        maxDate: null,
        today: "2026-12-15",
        calendarPlaceholder: "2027-03-01",
      }),
    ).toBe("2027-03");

    expect(
      resolveNativeFallbackValue({
        draftValue: { start: "2026-12-18", end: null },
        selectionMode: "range",
        granularity: "day",
        minDate: null,
        maxDate: null,
        today: "2026-12-15",
        calendarPlaceholder: null,
      }),
    ).toEqual({ start: "2026-12-18", end: "2026-12-18" });
  });

  it("formats dates with tokens in a single pass without corrupting month names", () => {
    // "December" contains "D" and "May" contains "M" — single-pass avoids double replacement
    expect(formatDateToken("2026-12-05", "DD MMM YYYY")).toBe("05 Dec 2026");
    expect(formatDateToken("2026-05-09", "MMMM D, YY")).toBe("May 9, 26");
    expect(formatDateToken("2026-03-04", "YYYY/MM/DD")).toBe("2026/03/04");
    expect(formatDateToken("2026-03-04", "D/M/YYYY")).toBe("4/3/2026");

    const idLabels = resolveCalendarLabels({
      labels: {
        months: [
          "Januari",
          "Februari",
          "Maret",
          "April",
          "Mei",
          "Juni",
          "Juli",
          "Agustus",
          "September",
          "Oktober",
          "November",
          "Desember",
        ],
      },
    });
    expect(formatDateToken("2026-12-15", "DD MMMM YYYY", idLabels)).toBe(
      "15 Desember 2026",
    );
  });

  it("formats single, range, multiple, overflow, and custom valueFormatter displays", () => {
    expect(
      formatDatePickerDisplay({
        value: "2026-12-15",
        dates: ["2026-12-15"],
        selectionMode: "single",
        displayFormat: "MMM D, YYYY",
      }),
    ).toBe("Dec 15, 2026");

    expect(
      formatDatePickerDisplay({
        value: { start: "2026-12-15", end: "2026-12-20" },
        dates: ["2026-12-15", "2026-12-20"],
        selectionMode: "range",
        displayFormat: "DD MMM",
        rangeSeparator: " → ",
      }),
    ).toBe("15 Dec → 20 Dec");

    expect(
      formatDatePickerDisplay({
        value: ["2026-12-01", "2026-12-05", "2026-12-10", "2026-12-15"],
        dates: ["2026-12-01", "2026-12-05", "2026-12-10", "2026-12-15"],
        selectionMode: "multiple",
        maxDisplayDates: 2,
      }),
    ).toBe("2026-12-01, 2026-12-05 +2");

    expect(
      formatDatePickerDisplay({
        value: ["2026-12-01", "2026-12-05"],
        dates: ["2026-12-01", "2026-12-05"],
        selectionMode: "multiple",
        valueFormatter: (_v, dates) => `${dates.length} dates chosen`,
      }),
    ).toBe("2 dates chosen");
  });
});
