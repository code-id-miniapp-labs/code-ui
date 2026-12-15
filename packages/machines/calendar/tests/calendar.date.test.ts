import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  addYears,
  buildMonthDays,
  buildScrollMonths,
  daysInMonth,
  diffDays,
  getDecadeStart,
  isLeapYear,
  parseIsoDate,
  toIsoDate,
} from "../src";

describe("calendar.date (zero-dependency Gregorian engine)", () => {
  it("handles leap years and daysInMonth accurately", () => {
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2100)).toBe(false);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it("parses valid date inputs and rejects invalid dates", () => {
    expect(parseIsoDate("2026-12-15")).toEqual({
      year: 2026,
      month: 12,
      day: 15,
    });
    expect(parseIsoDate("2026-02")).toEqual({ year: 2026, month: 2, day: 1 });
    expect(parseIsoDate("2026")).toEqual({ year: 2026, month: 1, day: 1 });
    expect(toIsoDate(new Date(2026, 5, 9))).toBe("2026-06-09");
    expect(toIsoDate(new Date(2026, 0, 5).getTime())).toBe("2026-01-05");
    expect(parseIsoDate("2026-02-30")).toBeNull();
    expect(parseIsoDate("2025-02-29")).toBeNull();
    expect(parseIsoDate("")).toBeNull();
    expect(parseIsoDate(null)).toBeNull();
  });

  it("adds months and years cleanly across year boundaries", () => {
    expect(addMonths({ year: 2026, month: 12 }, 1)).toEqual({
      year: 2027,
      month: 1,
    });
    expect(addMonths({ year: 2026, month: 1 }, -1)).toEqual({
      year: 2025,
      month: 12,
    });
    expect(addMonths({ year: 2026, month: 3 }, -15)).toEqual({
      year: 2024,
      month: 12,
    });
    expect(addYears({ year: 2026, month: 6 }, -2)).toEqual({
      year: 2024,
      month: 6,
    });
  });

  it("computes diffDays and addDays using UTC without DST drift", () => {
    // Across US spring-forward and fall-back DST windows
    expect(diffDays("2026-03-07", "2026-03-09")).toBe(2);
    expect(addDays("2026-03-07", 2)).toBe("2026-03-09");
    expect(diffDays("2026-10-31", "2026-11-03")).toBe(3);
    expect(addDays("2026-10-31", 3)).toBe("2026-11-03");
  });

  it("builds 42-cell fixed grids and variable grids for Sun vs Mon week start", () => {
    const fixedSun = buildMonthDays(2026, 12, 0, true);
    expect(fixedSun).toHaveLength(42);
    // Dec 1, 2026 is Tuesday -> with Sunday start, index 0 = Nov 29 (outside), index 2 = Dec 1
    expect(fixedSun[0]?.iso).toBe("2026-11-29");
    expect(fixedSun[0]?.outside).toBe(true);
    expect(fixedSun[2]?.iso).toBe("2026-12-01");
    expect(fixedSun[2]?.outside).toBe(false);

    const fixedMon = buildMonthDays(2026, 12, 1, true);
    expect(fixedMon).toHaveLength(42);
    // With Monday start, index 0 = Nov 30, index 1 = Dec 1
    expect(fixedMon[0]?.iso).toBe("2026-11-30");
    expect(fixedMon[1]?.iso).toBe("2026-12-01");

    // Feb 2026 starts on Sunday (day 1) with 28 days -> exact 4 rows (28 cells) when fixedWeeks=false
    const varFeb = buildMonthDays(2026, 2, 0, false);
    expect(varFeb).toHaveLength(28);
  });

  it("builds scroll months clamped to min/max and capped at 24 months", () => {
    const capped = buildScrollMonths({ year: 2026, month: 1 }, null, null, 60);
    expect(capped).toHaveLength(24);
    expect(capped[0]).toEqual({ year: 2026, month: 1 });
    expect(capped[23]).toEqual({ year: 2027, month: 12 });

    const bounded = buildScrollMonths(
      { year: 2026, month: 1 },
      { year: 2026, month: 11 },
      { year: 2027, month: 2 },
      12,
    );
    expect(bounded).toEqual([
      { year: 2026, month: 11 },
      { year: 2026, month: 12 },
      { year: 2027, month: 1 },
      { year: 2027, month: 2 },
    ]);

    expect(getDecadeStart(2026)).toBe(2016);
    expect(getDecadeStart(2028)).toBe(2028);
  });
});
