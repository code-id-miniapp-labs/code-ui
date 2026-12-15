import { diffSnapshot } from "@code-id-labs/utils";
import { MiniappMachine } from "@code-id-labs/miniapp";
import { describe, expect, it, vi } from "vitest";
import { calendarMachine, connectCalendar } from "../src";

const flush = () =>
  new Promise<void>((resolve) => queueMicrotask(() => queueMicrotask(resolve)));

describe("calendarMachine (@code-id-labs/calendar)", () => {
  it("supports single selection and shifts viewDate when picking an outside day", async () => {
    const onChange = vi.fn();
    const machine = new MiniappMachine(calendarMachine, {
      today: "2026-12-15",
      defaultPlaceholder: "2026-12-01",
      onChange,
    });
    machine.start();

    let api = connectCalendar(machine.service);
    expect(api.view).toBe("day");
    expect(api.viewYear).toBe(2026);
    expect(api.viewMonth).toBe(12);
    expect(api.slides).toHaveLength(5);

    api.selectDate("2026-12-20");
    await flush();
    api = connectCalendar(machine.service);
    expect(api.value).toBe("2026-12-20");
    expect(onChange).toHaveBeenLastCalledWith({
      value: "2026-12-20",
      dates: ["2026-12-20"],
      nights: 0,
      complete: true,
    });

    // Picking a leading/trailing outside date from adjacent month shifts viewDate
    api.selectDate("2027-01-02");
    await flush();
    api = connectCalendar(machine.service);
    expect(api.value).toBe("2027-01-02");
    expect(api.viewYear).toBe(2027);
    expect(api.viewMonth).toBe(1);
    machine.stop();
  });

  it("supports multiple selection with sorting and maxSelect guard", async () => {
    const onRangeError = vi.fn();
    const machine = new MiniappMachine(calendarMachine, {
      selectionMode: "multiple",
      maxSelect: 2,
      defaultPlaceholder: "2026-12-01",
      onRangeError,
    });
    machine.start();

    let api = connectCalendar(machine.service);
    api.selectDate("2026-12-20");
    api.selectDate("2026-12-05");
    await flush();
    api = connectCalendar(machine.service);
    expect(api.value).toEqual(["2026-12-05", "2026-12-20"]);

    // Exceeds maxSelect
    api.selectDate("2026-12-25");
    await flush();
    expect(onRangeError).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: "max-select",
        date: "2026-12-25",
        maxSelect: 2,
      }),
    );
    expect(connectCalendar(machine.service).value).toEqual([
      "2026-12-05",
      "2026-12-20",
    ]);

    // Toggle off
    api.selectDate("2026-12-05");
    await flush();
    expect(connectCalendar(machine.service).value).toEqual(["2026-12-20"]);
    machine.stop();
  });

  it("handles booking range selection, min/max nights, same-day, disabled-in-range, and tuple input", async () => {
    const onChange = vi.fn();
    const onRangeError = vi.fn();
    const machine = new MiniappMachine(calendarMachine, {
      selectionMode: "range",
      defaultValue: ["2026-12-08", "2026-12-05"] as any,
      minRange: 2,
      maxRange: 5,
      allowSameDay: false,
      allowDisabledInRange: false,
      dates: {
        "2026-12-16": {
          unavailable: true,
          bottomText: "Sold",
          topText: "Full",
          dot: "error",
          className: "sold-cell",
        },
        "2026-12-15": {
          bottomText: "$120",
        },
      },
      onChange,
      onRangeError,
    });
    machine.start();

    let api = connectCalendar(machine.service);
    // Tuple normalized in ascending order
    expect(api.value).toEqual({ start: "2026-12-05", end: "2026-12-08" });

    // Confirm connectCalendar never echoes visual metadata (Rule 11)
    const activeSlide = api.slides[api.swiperIndex];
    const dec16Cell = activeSlide?.days.find((d) => d.iso === "2026-12-16");
    expect(dec16Cell?.disabled).toBe(true);
    expect(dec16Cell?.unavailable).toBe(true);
    expect((dec16Cell as any).bottomText).toBeUndefined();
    expect((dec16Cell as any).topText).toBeUndefined();
    expect((dec16Cell as any).className).toBeUndefined();

    // Tapping unavailable date is ignored
    api.selectDate("2026-12-16");
    await flush();
    expect(connectCalendar(machine.service).value).toEqual({
      start: "2026-12-05",
      end: "2026-12-08",
    });

    // Pick new start
    api.selectDate("2026-12-14");
    await flush();
    expect(connectCalendar(machine.service).value).toEqual({
      start: "2026-12-14",
      end: null,
    });

    // Same-day rejected
    api.selectDate("2026-12-14");
    await flush();
    expect(onRangeError).toHaveBeenLastCalledWith(
      expect.objectContaining({ reason: "same-day" }),
    );

    // Spanning across Dec 16 unavailable rejected
    api.selectDate("2026-12-18");
    await flush();
    expect(onRangeError).toHaveBeenLastCalledWith(
      expect.objectContaining({ reason: "disabled-in-range" }),
    );

    // Pick earlier start resets start cleanly
    api.selectDate("2026-12-10");
    await flush();
    expect(connectCalendar(machine.service).value).toEqual({
      start: "2026-12-10",
      end: null,
    });

    // Exceeding maxRange (10..15 = 6 days > 5) rejected
    api.selectDate("2026-12-15");
    await flush();
    expect(onRangeError).toHaveBeenLastCalledWith(
      expect.objectContaining({ reason: "max" }),
    );

    // Valid booking range 10..13 (4 days / 3 nights)
    api.selectDate("2026-12-13");
    await flush();
    api = connectCalendar(machine.service);
    expect(api.value).toEqual({ start: "2026-12-10", end: "2026-12-13" });
    expect(onChange).toHaveBeenLastCalledWith({
      value: { start: "2026-12-10", end: "2026-12-13" },
      dates: ["2026-12-10", "2026-12-13"],
      nights: 3,
      complete: true,
    });
    machine.stop();
  });

  it("cycles header views Day -> Month -> Year -> Day and respects granularity", async () => {
    const onViewChange = vi.fn();
    const machine = new MiniappMachine(calendarMachine, {
      defaultPlaceholder: "2026-12-01",
      onViewChange,
    });
    machine.start();

    let api = connectCalendar(machine.service);
    expect(api.view).toBe("day");

    api.cycleView();
    await flush();
    api = connectCalendar(machine.service);
    expect(api.view).toBe("month");
    expect(api.monthItems).toHaveLength(12);
    expect(api.slides).toHaveLength(0);

    api.cycleView();
    await flush();
    api = connectCalendar(machine.service);
    expect(api.view).toBe("year");
    expect(api.yearItems).toHaveLength(12);
    expect(api.yearPageStart).toBe(2016);
    expect(api.yearPageEnd).toBe(2027);

    api.selectYear(2027);
    await flush();
    api = connectCalendar(machine.service);
    expect(api.view).toBe("month");
    expect(api.viewYear).toBe(2027);

    api.selectMonth(3);
    await flush();
    api = connectCalendar(machine.service);
    expect(api.view).toBe("day");
    expect(api.viewYear).toBe(2027);
    expect(api.viewMonth).toBe(3);

    // Cycle back to year and tap heading -> returns to day view
    api.cycleView();
    api.cycleView();
    await flush();
    expect(connectCalendar(machine.service).view).toBe("year");
    api.cycleView();
    await flush();
    expect(connectCalendar(machine.service).view).toBe("day");
    machine.stop();

    // Standalone granularity="month"
    const monthOnly = new MiniappMachine(calendarMachine, {
      granularity: "month",
      defaultPlaceholder: "2026-06-01",
    });
    monthOnly.start();
    expect(connectCalendar(monthOnly.service).view).toBe("month");
    connectCalendar(monthOnly.service).selectMonth(8);
    await flush();
    expect(connectCalendar(monthOnly.service).value).toBe("2026-08");
    expect(connectCalendar(monthOnly.service).view).toBe("month");
    monthOnly.stop();
  });

  it("manages 5-slide circular swiper ring buffer including skip-month jumps (Dec -> Feb) and boundary bounce-back", async () => {
    const onMonthChange = vi.fn();
    const machine = new MiniappMachine(calendarMachine, {
      defaultPlaceholder: "2026-12-01",
      minDate: "2026-10-01",
      maxDate: "2027-02-28",
      onMonthChange,
    });
    machine.start();

    let api = connectCalendar(machine.service);
    expect(api.swiperIndex).toBe(2);
    expect(api.slides).toHaveLength(5);
    expect(api.slides[0]?.month).toBe(10); // Oct 2026 (prev2)
    expect(api.slides[1]?.month).toBe(11); // Nov 2026 (prev1)
    expect(api.slides[2]?.month).toBe(12); // Dec 2026 (active)
    expect(api.slides[3]?.month).toBe(1); // Jan 2027 (next1)
    expect(api.slides[4]?.month).toBe(2); // Feb 2027 (next2)

    // Ignore non-touch programmatic swiper events
    api.handleSwiperChange(3, "");
    await flush();
    expect(connectCalendar(machine.service).viewMonth).toBe(12);

    // Direct +2 skip-month swipe (slot 2 -> slot 4): Dec 2026 -> Feb 2027 without stopping at Jan
    api.handleSwiperChange(4, "touch");
    await flush();
    api = connectCalendar(machine.service);
    expect(api.viewYear).toBe(2027);
    expect(api.viewMonth).toBe(2);
    expect(api.swiperIndex).toBe(2);
    // Ring buffer rotated around anchor 4 (Feb 2027):
    expect(api.slides[4]?.month).toBe(2); // Feb 2027 (active)
    expect(api.slides[0]?.month).toBe(3); // Mar 2027 (next1)
    expect(api.slides[1]?.month).toBe(4); // Apr 2027 (next2)
    expect(api.slides[3]?.month).toBe(1); // Jan 2027 (prev1)
    expect(api.slides[2]?.month).toBe(12); // Dec 2026 (prev2)

    // Direct -2 skip-month swipe back (slot 4 -> slot 2): Feb 2027 -> Dec 2026
    api.handleSwiperChange(2, "touch");
    await flush();
    api = connectCalendar(machine.service);
    expect(api.viewYear).toBe(2026);
    expect(api.viewMonth).toBe(12);

    // Move to maxDate (Feb 2027 at slot 4), then swipe past maxDate (slot 4 -> slot 0 = Mar 2027): snaps back to 4
    api.handleSwiperChange(4, "touch");
    await flush();
    api.handleSwiperChange(0, "touch");
    await flush();
    api = connectCalendar(machine.service);
    expect(api.viewYear).toBe(2027);
    expect(api.viewMonth).toBe(2);
    expect(api.swiperIndex).toBe(0);

    api.handleSwiperAnimationFinish(0);
    await flush();
    api = connectCalendar(machine.service);
    expect(api.swiperIndex).toBe(4);
    machine.stop();
  });

  it("supports scroll navigation with scrollIntoViewId on programmatic month changes", async () => {
    const machine = new MiniappMachine(calendarMachine, {
      navigation: "scroll",
      defaultPlaceholder: "2026-01-01",
      numberOfMonths: 6,
    });
    machine.start();

    let api = connectCalendar(machine.service);
    expect(api.slides).toHaveLength(6);
    expect(api.slides[0]?.month).toBe(1);
    expect(api.slides[5]?.month).toBe(6);

    api.goToDate("2026-04-10");
    await flush();
    api = connectCalendar(machine.service);
    expect(api.viewMonth).toBe(4);
    expect(api.scrollIntoViewId).toContain("-m-2026-04");
    machine.stop();
  });

  it("supports native picker-view mode with leap-year clamping and range tabs", async () => {
    const machine = new MiniappMachine(calendarMachine, {
      mode: "native",
      today: "2026-12-15",
      minDate: "2024-01-01",
      maxDate: "2026-12-31",
      defaultValue: "2024-02-29",
    });
    machine.start();

    let api = connectCalendar(machine.service);
    expect(api.slides).toHaveLength(0);
    expect(api.pickerColumns).toHaveLength(3);
    expect(api.pickerColumns[0]?.map((y) => y.value)).toEqual([2024, 2025, 2026]);
    expect(api.pickerIndices).toEqual([0, 1, 28]); // Feb 29, 2024

    // Change year wheel from 2024 -> 2025 while on Feb 29 -> clamps to Feb 28, 2025
    api.handlePickerChange([1, 1, 28]);
    await flush();
    api = connectCalendar(machine.service);
    expect(api.value).toBe("2025-02-28");
    machine.stop();

    // Native range mode with Start / End phase switcher
    const rangeNative = new MiniappMachine(calendarMachine, {
      mode: "native",
      selectionMode: "range",
      minDate: "2026-01-01",
      maxDate: "2026-12-31",
      defaultValue: { start: "2026-06-10", end: "2026-06-15" },
    });
    rangeNative.start();
    let rApi = connectCalendar(rangeNative.service);
    expect(rApi.rangePhase).toBe("start");
    expect(rApi.pickerIndices).toEqual([0, 5, 9]); // June 10

    rApi.setRangePhase("end");
    await flush();
    rApi = connectCalendar(rangeNative.service);
    expect(rApi.rangePhase).toBe("end");
    expect(rApi.pickerIndices).toEqual([0, 5, 14]); // June 15

    // Pick new end date June 20
    rApi.handlePickerChange([0, 5, 19]);
    await flush();
    expect(connectCalendar(rangeNative.service).value).toEqual({
      start: "2026-06-10",
      end: "2026-06-20",
    });
    rangeNative.stop();
  });

  it("dims disabled days and snaps in scroll direction in native picker-view mode", async () => {
    const machine = new MiniappMachine(calendarMachine, {
      mode: "native",
      minDate: "2026-12-01",
      maxDate: "2026-12-31",
      defaultValue: "2026-12-14",
      disabledDates: ["2026-12-15", "2026-12-31"],
      dates: {
        "2026-12-16": { unavailable: true },
      },
    });
    machine.start();

    let api = connectCalendar(machine.service);
    const dayCol = api.pickerColumns[2] ?? [];
    expect(dayCol[13]?.disabled).toBe(false); // Dec 14
    expect(dayCol[14]?.disabled).toBe(true); // Dec 15 (disabledDates)
    expect(dayCol[15]?.disabled).toBe(true); // Dec 16 (unavailable)
    expect(dayCol[16]?.disabled).toBe(false); // Dec 17

    // Scroll forward from 14 -> 15 (disabled) & 16 (unavailable) -> snaps forward to 17
    api.handlePickerChange([0, 11, 14]);
    await flush();
    api = connectCalendar(machine.service);
    expect(api.value).toBe("2026-12-17");
    expect(api.pickerIndices).toEqual([0, 11, 16]);

    // Scroll backward from 17 -> 16 (unavailable) -> snaps backward to 14
    api.handlePickerChange([0, 11, 15]);
    await flush();
    api = connectCalendar(machine.service);
    expect(api.value).toBe("2026-12-14");
    expect(api.pickerIndices).toEqual([0, 11, 13]);

    // Scroll forward to Dec 31 (disabled, no enabled day ahead) -> falls back to Dec 30
    api.handlePickerChange([0, 11, 30]);
    await flush();
    expect(connectCalendar(machine.service).value).toBe("2026-12-30");
    machine.stop();
  });

  it("syncs controlled value, placeholder, disabled, and programmatic null clearing", async () => {
    const machine = new MiniappMachine(calendarMachine, {
      value: "2026-12-10",
      defaultPlaceholder: "2026-12-01",
    });
    machine.start();
    await flush();

    expect(connectCalendar(machine.service).value).toBe("2026-12-10");

    // Controlled updates
    machine.updateProps({
      value: "2027-02-14",
      placeholder: "2027-02-01",
      disabled: true,
    });
    await flush();

    const api = connectCalendar(machine.service);
    expect(api.value).toBe("2027-02-14");
    expect(api.viewYear).toBe(2027);
    expect(api.viewMonth).toBe(2);
    expect(api.disabled).toBe(true);

    // Programmatically clearing controlled value back to null must clear selection
    machine.updateProps({ value: null });
    await flush();
    expect(connectCalendar(machine.service).value).toBeNull();

    machine.stop();
  });

  it("emits a null diffSnapshot delta on no-op interactions", async () => {
    const machine = new MiniappMachine(calendarMachine, {
      defaultPlaceholder: "2026-12-01",
      defaultValue: "2026-12-15",
      disabledDates: ["2026-12-25"],
    });
    machine.start();

    const before = connectCalendar(machine.service);
    before.selectDate("2026-12-15"); // already selected single date
    before.selectDate("2026-12-25"); // disabled date
    await flush();
    const after = connectCalendar(machine.service);

    expect(diffSnapshot(before, after, "calendar")).toBeNull();
    machine.stop();
  });
});
