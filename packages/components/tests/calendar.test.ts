import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { transformWxmlSlots } from "@code-id-labs/compiler";
import { calendarTheme as createCalendarTheme } from "@code-id-labs/core";
import {
  MiniappMachine,
  connectToComponent,
  setupComputed,
} from "@code-id-labs/miniapp";
import {
  calendarMachine,
  connectCalendar,
  formatCalendarHeading,
  resolveCalendarLabels,
} from "@code-id-labs/calendar";
import { resolveSlots } from "../src/utils/ui";
import { tv } from "../src/utils/variants";

const calendarTheme = tv(createCalendarTheme());
const RUNTIME_DIR = resolve(__dirname, "../src/runtime");
const flush = () =>
  new Promise<void>((done) => queueMicrotask(() => queueMicrotask(done)));

describe("Calendar runtime, slots, and theme resolution", () => {
  it("resolves theme slots across variants, colors, sizes, and ui overrides", () => {
    const solidPrimary = resolveSlots(
      calendarTheme({
        color: "primary",
        variant: "solid",
        size: "md",
        disabled: false,
      }),
      { root: "border rounded-xl" },
      "booking-cal",
    );
    expect(solidPrimary.root).toContain("booking-cal");
    expect(solidPrimary.root).toContain("rounded-xl");
    expect(solidPrimary.cellSelected).toContain("bg-primary");
    expect(solidPrimary.cellRangeMiddle).toContain("bg-primary_f15");
    expect(solidPrimary.cellTrigger).not.toContain("transition-colors");

    const softNeutral = resolveSlots(
      calendarTheme({
        color: "neutral",
        variant: "soft",
        size: "lg",
        disabled: true,
      }),
      {},
      "",
    );
    expect(softNeutral.cellSelected).toContain("bg-elevated");
    expect(softNeutral.root).toContain("pointer-events-none");
    expect(softNeutral.cell).toContain("h-12");
  });

  it("detects camelCase slots on <c-calendar> via compiler transformWxmlSlots", () => {
    const input = `<c-calendar selectionMode="range">
      <view slot="header-extra">Legend</view>
      <view slot="footer">Confirm</view>
      <text slot="heading">Custom Heading</text>
      <text slot="prev-month-icon">&lt;</text>
    </c-calendar>`;
    const output = transformWxmlSlots(input);
    expect(output.hasChanges).toBe(true);
    expect(output.code).toContain("headerExtra: true");
    expect(output.code).toContain("footer: true");
    expect(output.code).toContain("heading: true");
    expect(output.code).toContain("prevMonthIcon: true");

    const wxml = readFileSync(resolve(RUNTIME_DIR, "calendar/index.wxml"), "utf8");
    expect(wxml).toContain('slots.headerExtra');
    expect(wxml).toContain('slots.prevMonthIcon');
    expect(wxml).toContain('mode === \'native\'');
    expect(wxml).toContain('<picker-view');
    expect(wxml).toContain('<swiper');
    expect(wxml).toContain('<scroll-view');
    expect(wxml).toContain('resolvedRangeStartTitle');
    expect(wxml).toContain('resolvedRangeEndTitle');
    expect(wxml).not.toContain('<wxs');
    expect(wxml).toContain('calendar.selStart');
    expect(wxml).toContain('calendar.selEnd');
    expect(wxml).toContain('calendar.selKey');
    expect(wxml).toContain('calendar.selMap');
  });

  it("resolves custom week/month labels, Bahasa Indonesia Monday-first rotation, auto-derived short months, and headingFormat", () => {
    const idMonths = [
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
    ];
    const idWeekdays = [
      "Minggu",
      "Senin",
      "Selasa",
      "Rabu",
      "Kamis",
      "Jumat",
      "Sabtu",
    ];

    const resolved = resolveCalendarLabels({
      weekStartsOn: 1,
      labels: {
        weekdays: idWeekdays,
        months: idMonths,
        selectPlaceholder: "Pilih tanggal",
        rangeStartTitle: "Mulai",
        rangeEndTitle: "Selesai",
      },
    });

    expect(resolved.weekdays).toEqual([
      "Senin",
      "Selasa",
      "Rabu",
      "Kamis",
      "Jumat",
      "Sabtu",
      "Minggu",
    ]);
    expect(resolved.months[4]).toBe("Mei");
    expect(resolved.months[11]).toBe("Desember");
    // Auto-derived 3-character short month names when shortMonths is omitted
    expect(resolved.shortMonths).toEqual([
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "Mei",
      "Jun",
      "Jul",
      "Agu",
      "Sep",
      "Okt",
      "Nov",
      "Des",
    ]);
    expect(resolved.selectPlaceholder).toBe("Pilih tanggal");
    expect(resolved.rangeStartTitle).toBe("Mulai");
    expect(resolved.rangeEndTitle).toBe("Selesai");
    expect(
      formatCalendarHeading(resolved.months[11] ?? "", 2026, resolved.headingFormat),
    ).toBe("Desember 2026");

    // Flat props override labels.*
    const overridden = resolveCalendarLabels({
      labels: {
        weekdays: idWeekdays,
        months: idMonths,
        headingFormat: "{month} {year}",
        rangeStartTitle: "Mulai",
      },
      weekdayLabels: ["M", "S", "S", "R", "K", "J", "S"],
      headingFormat: "{year} · {month}",
      rangeStartTitle: "Check-in",
      weekStartsOn: 1,
    });
    expect(overridden.weekdays[0]).toBe("S");
    expect(overridden.rangeStartTitle).toBe("Check-in");
    expect(formatCalendarHeading("Desember", 2026, overridden.headingFormat)).toBe(
      "2026 · Desember",
    );
  });

  it("emits <= 1 granular setData call on date selection", async () => {
    const calls: Array<{ bytes: number; payload: Record<string, any> }> = [];
    const data: Record<string, any> = {};
    const instance: any = {
      data,
      properties: data,
      triggerEvent: vi.fn(),
      setData(patch: Record<string, any>) {
        Object.assign(data, patch);
        calls.push({
          bytes: Buffer.byteLength(JSON.stringify(patch), "utf8"),
          payload: patch,
        });
      },
    };
    setupComputed(
      instance,
      {
        classes() {
          return resolveSlots(
            calendarTheme({
              color: "primary",
              variant: "solid",
              size: "md",
            }),
            {},
            "",
          );
        },
      },
      { immediate: true },
    );
    calls.length = 0;

    const machine = new MiniappMachine(calendarMachine, {
      defaultPlaceholder: "2026-12-01",
    });
    machine.start();
    const dispose = connectToComponent(
      machine,
      instance,
      connectCalendar,
      "calendar",
    );

    expect(calls.length).toBe(1);
    calls.length = 0;

    instance.__codeUiApi.selectDate("2026-12-18");
    await flush();

    expect(calls.length).toBe(1);
    expect(calls[0]?.bytes ?? Infinity).toBeLessThan(256);
    expect(calls[0]?.payload["calendar.value"]).toBe("2026-12-18");

    // 1-month arrow navigation rotates swiperAnchor and only sends 1 of 5 slides (< 3 KB)
    calls.length = 0;
    instance.__codeUiApi.nextMonth();
    await flush();

    expect(calls.length).toBe(1);
    expect(calls[0]?.bytes ?? Infinity).toBeLessThan(3072);
    expect(calls[0]?.payload["calendar.viewMonth"]).toBe(1);
    expect(calls[0]?.payload["calendar.viewYear"]).toBe(2027);
    expect(calls[0]?.payload["calendar.slides"]).toBeUndefined();

    // 1-month touch swipe also only replaces 1 of 5 slides (< 3 KB)
    calls.length = 0;
    instance.__codeUiApi.handleSwiperChange(4, "touch");
    await flush();

    expect(calls.length).toBe(1);
    expect(calls[0]?.bytes ?? Infinity).toBeLessThan(3072);
    expect(calls[0]?.payload["calendar.viewMonth"]).toBe(2);
    expect(calls[0]?.payload["calendar.slides"]).toBeUndefined();

    dispose();
    machine.stop();
  });

  it.each(["swiper", "scroll"] as const)(
    "keeps calendar.slides untouched with tiny O(1) setData payloads on 21-day range selection (%s)",
    async (navigation) => {
      const calls: Array<{ bytes: number; payload: Record<string, any> }> = [];
      const data: Record<string, any> = {};
      const instance: any = {
        data,
        properties: data,
        triggerEvent: vi.fn(),
        setData(patch: Record<string, any>) {
          Object.assign(data, patch);
          calls.push({
            bytes: Buffer.byteLength(JSON.stringify(patch), "utf8"),
            payload: patch,
          });
        },
      };

      const machine = new MiniappMachine(calendarMachine, {
        selectionMode: "range",
        navigation,
        numberOfMonths: 4,
        defaultPlaceholder: "2026-12-01",
      });
      machine.start();
      const dispose = connectToComponent(
        machine,
        instance,
        connectCalendar,
        "calendar",
      );

      const initialSlides = instance.__codeUiApi.slides;
      expect(initialSlides.length).toBeGreaterThan(0);
      calls.length = 0;

      // Tap start date
      instance.__codeUiApi.selectDate("2026-12-05");
      await flush();

      expect(calls.length).toBe(1);
      expect(calls[0]?.bytes ?? Infinity).toBeLessThan(256);
      expect(calls[0]?.payload["calendar.selStart"]).toBe("2026-12-05");
      expect(
        Object.keys(calls[0]?.payload ?? {}).every(
          (k) => !k.startsWith("calendar.slides"),
        ),
      ).toBe(true);
      expect(Object.is(instance.__codeUiApi.slides, initialSlides)).toBe(true);

      // Tap end date 21 days later -> emits primitive calendar.selEnd for Glass-Easel reactivity
      calls.length = 0;
      instance.__codeUiApi.selectDate("2026-12-25");
      await flush();

      expect(calls.length).toBe(1);
      expect(calls[0]?.bytes ?? Infinity).toBeLessThan(256);
      expect(calls[0]?.payload["calendar.selEnd"]).toBe("2026-12-25");
      expect(
        Object.keys(calls[0]?.payload ?? {}).every(
          (k) => !k.startsWith("calendar.slides"),
        ),
      ).toBe(true);
      expect(Object.is(instance.__codeUiApi.slides, initialSlides)).toBe(true);

      // Starting a new range from an existing completed range updates BOTH primitive selStart & selEnd
      calls.length = 0;
      instance.__codeUiApi.selectDate("2026-12-10");
      await flush();

      expect(calls.length).toBe(1);
      expect(calls[0]?.bytes ?? Infinity).toBeLessThan(256);
      expect(calls[0]?.payload["calendar.selStart"]).toBe("2026-12-10");
      expect(calls[0]?.payload["calendar.selEnd"]).toBe("");
      expect(Object.is(instance.__codeUiApi.slides, initialSlides)).toBe(true);

      // Complete again and verify controlled prop echo triggers zero redundant setData
      instance.__codeUiApi.selectDate("2026-12-25");
      await flush();
      calls.length = 0;
      machine.updateProps({
        value: { start: "2026-12-10", end: "2026-12-25" },
      });
      await flush();
      expect(calls.length).toBe(0);

      dispose();
      machine.stop();
    },
  );

  it("emits primitive calendar.selKey and selMap updates in multiple mode without touching slides", async () => {
    const calls: Array<{ bytes: number; payload: Record<string, any> }> = [];
    const data: Record<string, any> = {};
    const instance: any = {
      data,
      properties: data,
      triggerEvent: vi.fn(),
      setData(patch: Record<string, any>) {
        Object.assign(data, patch);
        calls.push({
          bytes: Buffer.byteLength(JSON.stringify(patch), "utf8"),
          payload: patch,
        });
      },
    };

    const machine = new MiniappMachine(calendarMachine, {
      selectionMode: "multiple",
      defaultPlaceholder: "2026-12-01",
      defaultValue: ["2026-12-15", "2026-12-18"],
    });
    machine.start();
    const dispose = connectToComponent(
      machine,
      instance,
      connectCalendar,
      "calendar",
    );

    const initialSlides = instance.__codeUiApi.slides;
    expect(instance.__codeUiApi.selKey).toBe("2026-12-15,2026-12-18");
    expect(instance.__codeUiApi.selMap).toEqual({
      "d2026-12-15": true,
      "d2026-12-18": true,
    });
    calls.length = 0;

    // Add a date
    instance.__codeUiApi.selectDate("2026-12-20");
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.payload["calendar.selKey"]).toBe(
      "2026-12-15,2026-12-18,2026-12-20",
    );
    expect(calls[0]?.payload["calendar.selMap.d2026-12-20"]).toBe(true);
    expect(Object.is(instance.__codeUiApi.slides, initialSlides)).toBe(true);

    // Deselect a date
    calls.length = 0;
    instance.__codeUiApi.selectDate("2026-12-18");
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.payload["calendar.selKey"]).toBe("2026-12-15,2026-12-20");
    expect(calls[0]?.payload["calendar.selMap"]).toEqual({
      "d2026-12-15": true,
      "d2026-12-20": true,
    });
    expect(Object.is(instance.__codeUiApi.slides, initialSlides)).toBe(true);

    dispose();
    machine.stop();
  });

  it("re-syncs native pickerIndices when scrolling to a disabled month, year, or boundary day", async () => {
    const calls: Array<Record<string, any>> = [];
    const data: Record<string, any> = {};
    const instance: any = {
      data,
      properties: data,
      triggerEvent: vi.fn(),
      setData(patch: Record<string, any>) {
        if (patch.calendar && typeof patch.calendar === "object") {
          data.calendar = patch.calendar;
        } else {
          Object.assign(data, patch);
          if (patch["calendar.pickerIndices"] && data.calendar) {
            data.calendar.pickerIndices = patch["calendar.pickerIndices"];
          }
        }
        calls.push(patch);
      },
    };

    const machine = new MiniappMachine(calendarMachine, {
      mode: "native",
      minDate: "2026-12-15",
      maxDate: "2027-03-31",
      defaultValue: "2026-12-15",
    });
    machine.start();
    const dispose = connectToComponent(
      machine,
      instance,
      connectCalendar,
      "calendar",
    );
    calls.length = 0;

    // Simulate runtime handlePickerChange when user scrolls Month to Nov (disabled: idx 10)
    const runPickerChange = (incoming: number[]) => {
      const prev = instance.data.calendar?.pickerIndices;
      instance.__codeUiApi.handlePickerChange(incoming);
      const next = instance.__codeUiApi.pickerIndices;
      const unchanged =
        Array.isArray(prev) &&
        prev.length === next.length &&
        prev.every((n: number, i: number) => n === next[i]);
      const rejected =
        incoming.length !== next.length ||
        next.some((n: number, i: number) => n !== incoming[i]);
      if (unchanged && rejected) {
        instance.setData({ "calendar.pickerIndices": [...next] });
      }
    };

    // 1. Disabled month (Nov -> clamps back to Dec, same indices [0, 11, 14])
    runPickerChange([0, 10, 14]);
    await flush();
    expect(instance.__codeUiApi.value).toBe("2026-12-15");
    expect(calls.length).toBe(1);
    expect(calls[0]?.["calendar.pickerIndices"]).toEqual([0, 11, 14]);

    // 2. Boundary disabled day (Dec 14 -> clamps back to Dec 15, same indices [0, 11, 14])
    calls.length = 0;
    runPickerChange([0, 11, 13]);
    await flush();
    expect(instance.__codeUiApi.value).toBe("2026-12-15");
    expect(calls.length).toBe(1);
    expect(calls[0]?.["calendar.pickerIndices"]).toEqual([0, 11, 14]);

    // 3. Switching Year from 2026 -> 2027 clamps month Dec -> Mar (maxDate = 2027-03-31)
    calls.length = 0;
    runPickerChange([1, 11, 14]);
    await flush();
    expect(instance.__codeUiApi.value).toBe("2027-03-15");
    expect(instance.__codeUiApi.pickerIndices).toEqual([1, 2, 14]);

    dispose();
    machine.stop();
  });
});
