import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { transformWxmlSlots } from "@code-id-labs/compiler";
import { datePickerTheme as createDatePickerTheme } from "@code-id-labs/core";
import {
  MiniappMachine,
  connectToComponent,
  setupComputed,
} from "@code-id-labs/miniapp";
import {
  connectDatePicker,
  datePickerMachine,
  formatDatePickerDisplay,
} from "@code-id-labs/date-picker";
import { resolveSlots } from "../src/utils/ui";
import { tv } from "../src/utils/variants";

const datePickerTheme = tv(createDatePickerTheme());
const RUNTIME_DIR = resolve(__dirname, "../src/runtime");
const flush = () =>
  new Promise<void>((done) => queueMicrotask(() => queueMicrotask(done)));

describe("DatePicker runtime, slots, theme, and setData budget", () => {
  it("resolves theme slots across variants, colors, open/invalid/disabled states, and ui overrides", () => {
    const openedPrimary = resolveSlots(
      datePickerTheme({
        variant: "outline",
        color: "primary",
        size: "md",
        open: true,
        invalid: false,
        disabled: false,
      }),
      { base: "rounded-xl" },
      "booking-dp",
    );
    expect(openedPrimary.root).toContain("booking-dp");
    expect(openedPrimary.root).toContain("z-50");
    expect(openedPrimary.base).toContain("rounded-xl");
    expect(openedPrimary.base).toContain("border-primary");
    expect(openedPrimary.sheetBackdrop).toContain("cui-dp-backdrop-enter");
    expect(openedPrimary.sheetContent).toContain("cui-dp-sheet-open");
    expect(openedPrimary.sheetContent).toContain("cui-dp-sheet-enter");
    expect(openedPrimary.sheetConfirm).toContain("text-primary");

    const invalidClosed = resolveSlots(
      datePickerTheme({
        variant: "soft",
        color: "neutral",
        size: "lg",
        open: false,
        invalid: true,
        disabled: false,
      }),
      {},
      "",
    );
    expect(invalidClosed.base).toContain("border-danger");
    expect(invalidClosed.sheetBackdrop).toContain("cui-dp-backdrop-exit");
    expect(invalidClosed.sheetContent).toContain("cui-dp-sheet-closed");
    expect(invalidClosed.sheetContent).toContain("cui-dp-sheet-exit");
    expect(invalidClosed.sheetConfirm).toContain("text-highlighted");

    const wxss = readFileSync(
      resolve(RUNTIME_DIR, "date-picker/index.wxss"),
      "utf8",
    );
    expect(wxss).toContain("@keyframes cui-dp-slide-down");
    expect(wxss).toContain("@keyframes cui-dp-fade-out");
    expect(wxss).toContain("cubic-bezier(0.32, 0.72, 0, 1)");
    expect(wxss).toContain("will-change: transform");
  });

  it("detects camelCase slots on <c-date-picker> via compiler transformWxmlSlots and leverages <c-calendar>", () => {
    const input = `<c-date-picker mode="sheet" selectionMode="range">
      <view slot="trigger">Pick dates</view>
      <view slot="header-extra">Legend</view>
      <view slot="footer">Custom actions</view>
      <view slot="loading-icon">...</view>
    </c-date-picker>`;
    const output = transformWxmlSlots(input);
    expect(output.hasChanges).toBe(true);
    expect(output.code).toContain("trigger: true");
    expect(output.code).toContain("headerExtra: true");
    expect(output.code).toContain("footer: true");
    expect(output.code).toContain("loadingIcon: true");

    const wxml = readFileSync(
      resolve(RUNTIME_DIR, "date-picker/index.wxml"),
      "utf8",
    );
    expect(wxml).toContain("<c-calendar");
    expect(wxml).toContain("<c-popover");
    expect(wxml).toContain("<root-portal");
    expect(wxml).toContain("slots.trigger");
    expect(wxml).toContain("slots.headerExtra");
    expect(wxml).toContain("slots.footer");
    expect(wxml).toContain('aria-role="combobox"');
    expect(wxml).toContain('aria-role="dialog"');

    const json = JSON.parse(
      readFileSync(resolve(RUNTIME_DIR, "date-picker/index.json"), "utf8"),
    );
    expect(json.usingComponents["c-calendar"]).toBe("../calendar/index");
    expect(json.usingComponents["c-popover"]).toBe("../popover/index");
    expect(json.usingComponents["c-icon"]).toBe("../icon/index");
  });

  it("emits <= 1 granular setData call on open and date selection while omitting draftValue", async () => {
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
        displayLabel() {
          const api = this.data.datePicker;
          return formatDatePickerDisplay({
            value: api?.value ?? null,
            dates: api?.dates ?? [],
            selectionMode: "single",
            displayFormat: "DD MMM YYYY",
          });
        },
        classes() {
          const api = this.data.datePicker;
          return resolveSlots(
            datePickerTheme({
              variant: "outline",
              color: "primary",
              size: "md",
              open: Boolean(api?.open),
            }),
            {},
            "",
          );
        },
      },
      { immediate: true },
    );
    calls.length = 0;

    const machine = new MiniappMachine(datePickerMachine, {
      duration: 0,
      clearable: true,
    });
    machine.start();
    const dispose = connectToComponent(
      machine,
      instance,
      connectDatePicker,
      "datePicker",
      { omitKeys: ["draftValue"] },
    );

    expect(calls.length).toBe(1);
    expect(calls[0]?.payload.datePicker?.draftValue).toBeUndefined();
    calls.length = 0;

    instance.__codeUiApi.openPicker();
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.payload["datePicker.open"]).toBe(true);
    calls.length = 0;

    instance.__codeUiApi.handleCalendarChange({
      value: "2026-12-25",
      dates: ["2026-12-25"],
      complete: true,
    });
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.payload["datePicker.value"]).toBe("2026-12-25");
    expect(calls[0]?.payload.displayLabel).toBe("25 Dec 2026");

    dispose();
    machine.stop();
  });

  it("suppresses redundant setData when applying a range and receiving controlled prop echo", async () => {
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

    const machine = new MiniappMachine(datePickerMachine, {
      mode: "sheet",
      selectionMode: "range",
      confirmable: true,
      duration: 300,
      value: { start: "2026-12-18", end: "2026-12-22" },
    });
    machine.start();
    const dispose = connectToComponent(
      machine,
      instance,
      connectDatePicker,
      "datePicker",
      { omitKeys: ["draftValue"] },
    );

    instance.__codeUiApi.openPicker();
    await flush();
    calls.length = 0;

    // Pick new range draft
    instance.__codeUiApi.handleCalendarChange({
      value: { start: "2026-12-24", end: "2026-12-31" },
      dates: ["2026-12-24", "2026-12-31"],
      complete: true,
    });
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.payload["datePicker.calendarValue.start"]).toBe(
      "2026-12-24",
    );
    calls.length = 0;

    // Confirm and transition to closing
    instance.__codeUiApi.confirm();
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.payload["datePicker.state"]).toBe("closing");
    expect(calls[0]?.payload["datePicker.open"]).toBe(false);
    calls.length = 0;

    // Parent page echoes the same committed range object back via setData
    machine.updateProps({
      value: { start: "2026-12-24", end: "2026-12-31" },
    });
    await flush();
    expect(calls.length).toBe(0);

    dispose();
    machine.stop();
  });

  it("applies themeMode inside <root-portal> even when portal is false to prevent dark-mode media query clobbering", () => {
    for (const rel of [
      "popover/index.wxml",
      "date-picker/index.wxml",
      "drawer/index.wxml",
      "modal/index.wxml",
      "action-sheet/index.wxml",
      "tour/index.wxml",
    ]) {
      const wxml = readFileSync(resolve(RUNTIME_DIR, rel), "utf8");
      expect(wxml, `${rel} should always apply themeMode inside root-portal`).toMatch(
        /'tw-root '\s*\+\s*themeMode\s*:\s*themeMode/,
      );
    }

    const popoverWxml = readFileSync(
      resolve(RUNTIME_DIR, "popover/index.wxml"),
      "utf8",
    );
    expect(popoverWxml).toContain('<root-portal wx:if="{{presence.mounted}}"');

    const dpWxml = readFileSync(
      resolve(RUNTIME_DIR, "date-picker/index.wxml"),
      "utf8",
    );
    expect(dpWxml).toContain('<root-portal wx:if="{{mode !== \'popover\' && presence.mounted}}"');
    expect(dpWxml).toContain('<block wx:if="{{mode === \'popover\' && presence.mounted}}">');
  });
});
