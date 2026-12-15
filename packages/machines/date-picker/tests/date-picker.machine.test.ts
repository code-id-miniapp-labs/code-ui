import { afterEach, describe, expect, it, vi } from "vitest";
import { MiniappMachine } from "@code-id-labs/miniapp";
import { diffSnapshot } from "@code-id-labs/utils";
import { connectForm, formMachine } from "@code-id-labs/form";
import { connectDatePicker, datePickerMachine } from "../src";

const flush = () =>
  new Promise<void>((resolve) => queueMicrotask(() => queueMicrotask(resolve)));

describe("datePickerMachine (@code-id-labs/date-picker)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("handles initial state, open/close lifecycle, and close animation timer cleanup", async () => {
    vi.useFakeTimers();
    const onOpenChange = vi.fn();
    const machine = new MiniappMachine(datePickerMachine, {
      defaultValue: "2026-12-15",
      duration: 200,
      onOpenChange,
    });

    try {
      machine.start();
      let api = connectDatePicker(machine.service);
      expect(api.state).toBe("closed");
      expect(api.open).toBe(false);
      expect(api.visible).toBe(false);
      expect(api.value).toBe("2026-12-15");
      expect(api.dates).toEqual(["2026-12-15"]);
      expect(api.hasValue).toBe(true);
      expect(api.complete).toBe(true);

      api.openPicker();
      await flush();
      api = connectDatePicker(machine.service);
      expect(api.state).toBe("open");
      expect(api.open).toBe(true);
      expect(api.visible).toBe(true);
      expect(onOpenChange).toHaveBeenLastCalledWith({ open: true });

      api.closePicker();
      await flush();
      api = connectDatePicker(machine.service);
      expect(api.state).toBe("closing");
      expect(api.open).toBe(false);
      expect(api.visible).toBe(true);
      expect(onOpenChange).toHaveBeenLastCalledWith({ open: false });
      expect(vi.getTimerCount()).toBe(1);

      vi.advanceTimersByTime(200);
      await flush();
      api = connectDatePicker(machine.service);
      expect(api.state).toBe("closed");
      expect(api.visible).toBe(false);

      // Re-open, begin closing, then stop() before timer fires -> zero leaked timers
      api.openPicker();
      await flush();
      api.closePicker();
      await flush();
      expect(vi.getTimerCount()).toBe(1);
      machine.stop();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      machine.stop();
    }
  });

  it("syncs controlled open and controlled value props via updateProps", async () => {
    const machine = new MiniappMachine(datePickerMachine, {
      open: false,
      value: "2026-12-10",
    });
    machine.start();

    expect(connectDatePicker(machine.service).state).toBe("closed");
    expect(connectDatePicker(machine.service).value).toBe("2026-12-10");

    machine.updateProps({ open: true, value: "2026-12-20" });
    await flush();

    let api = connectDatePicker(machine.service);
    expect(api.state).toBe("open");
    expect(api.value).toBe("2026-12-20");
    expect(api.calendarValue).toBe("2026-12-20");

    // Controlled clear back to null works because hasControlledValue is true
    machine.updateProps({ value: null, open: false });
    await flush();

    api = connectDatePicker(machine.service);
    expect(api.state).toBe("closing");
    expect(api.value).toBeNull();
    expect(api.hasValue).toBe(false);

    machine.stop();
  });

  it("commits immediately and auto-closes on single date selection when not confirmable", async () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    const onOpenChange = vi.fn();
    const machine = new MiniappMachine(datePickerMachine, {
      mode: "sheet",
      selectionMode: "single",
      onChange,
      onSelect,
      onOpenChange,
    });
    machine.start();

    let api = connectDatePicker(machine.service);
    api.openPicker();
    await flush();

    api = connectDatePicker(machine.service);
    api.handleCalendarSelect({
      date: "2026-12-18",
      value: "2026-12-18",
      phase: "single",
    });
    api.handleCalendarChange({
      value: "2026-12-18",
      dates: ["2026-12-18"],
      complete: true,
    });
    await flush();

    const next = connectDatePicker(machine.service);
    expect(next.value).toBe("2026-12-18");
    expect(next.state).toBe("closing");
    expect(onSelect).toHaveBeenCalledWith({
      date: "2026-12-18",
      value: "2026-12-18",
      phase: "single",
    });
    expect(onChange).toHaveBeenCalledWith({
      value: "2026-12-18",
      dates: ["2026-12-18"],
      complete: true,
    });
    expect(onOpenChange).toHaveBeenLastCalledWith({ open: false });
    machine.stop();
  });

  it("stages incomplete range start without corrupting committed value, then commits & closes on end date", async () => {
    const onChange = vi.fn();
    const machine = new MiniappMachine(datePickerMachine, {
      mode: "sheet",
      selectionMode: "range",
      defaultValue: { start: "2026-12-01", end: "2026-12-05" },
      onChange,
    });
    machine.start();

    let api = connectDatePicker(machine.service);
    api.openPicker();
    await flush();

    // Tap 1: start date (incomplete) -> calendarValue shows start, committed value stays intact
    api.handleCalendarChange({
      value: { start: "2026-12-15", end: null },
      dates: ["2026-12-15"],
      complete: false,
    });
    await flush();
    api = connectDatePicker(machine.service);
    expect(api.state).toBe("open");
    expect(api.calendarValue).toEqual({ start: "2026-12-15", end: null });
    expect(api.value).toEqual({ start: "2026-12-01", end: "2026-12-05" });
    expect(onChange).not.toHaveBeenCalled();

    // Closing mid-range discards incomplete draft and keeps committed range
    api.closePicker();
    await flush();
    api = connectDatePicker(machine.service);
    expect(api.value).toEqual({ start: "2026-12-01", end: "2026-12-05" });
    expect(api.calendarValue).toEqual({ start: "2026-12-01", end: "2026-12-05" });

    // Re-open, select start, then select end -> commits range & closes
    api.openPicker();
    await flush();
    api.handleCalendarChange({
      value: { start: "2026-12-15", end: null },
      dates: ["2026-12-15"],
      complete: false,
    });
    await flush();
    api.handleCalendarChange({
      value: { start: "2026-12-15", end: "2026-12-20" },
      dates: ["2026-12-15", "2026-12-20"],
      complete: true,
    });
    await flush();
    api = connectDatePicker(machine.service);
    expect(api.state).toBe("closing");
    expect(api.value).toEqual({ start: "2026-12-15", end: "2026-12-20" });
    expect(api.complete).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith({
      value: { start: "2026-12-15", end: "2026-12-20" },
      dates: ["2026-12-15", "2026-12-20"],
      complete: true,
    });

    machine.stop();
  });

  it("stages draft edits in confirmable mode, supports confirm and cancel/backdrop discard", async () => {
    const onChange = vi.fn();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const machine = new MiniappMachine(datePickerMachine, {
      mode: "sheet",
      confirmable: true,
      defaultValue: "2026-12-10",
      onChange,
      onConfirm,
      onCancel,
    });
    machine.start();

    let api = connectDatePicker(machine.service);
    expect(api.confirmable).toBe(true);
    api.openPicker();
    await flush();

    api.handleCalendarChange({
      value: "2026-12-22",
      dates: ["2026-12-22"],
      complete: true,
    });
    await flush();
    api = connectDatePicker(machine.service);
    expect(api.state).toBe("open");
    expect(api.value).toBe("2026-12-10");
    expect(api.calendarValue).toBe("2026-12-22");
    expect(onChange).not.toHaveBeenCalled();

    // Cancel discards draft
    api.cancel("cancel");
    await flush();
    api = connectDatePicker(machine.service);
    expect(api.state).toBe("closing");
    expect(api.value).toBe("2026-12-10");
    expect(api.calendarValue).toBe("2026-12-10");
    expect(onCancel).toHaveBeenCalledWith({ trigger: "cancel" });
    expect(onChange).not.toHaveBeenCalled();

    // Re-open, stage new date, and confirm
    api.openPicker();
    await flush();
    api.handleCalendarChange({
      value: "2026-12-25",
      dates: ["2026-12-25"],
      complete: true,
    });
    await flush();
    api.confirm();
    await flush();
    api = connectDatePicker(machine.service);
    expect(api.state).toBe("closing");
    expect(api.value).toBe("2026-12-25");
    expect(onConfirm).toHaveBeenCalledWith({
      value: "2026-12-25",
      dates: ["2026-12-25"],
      complete: true,
    });
    expect(onChange).toHaveBeenCalledWith({
      value: "2026-12-25",
      dates: ["2026-12-25"],
      complete: true,
    });

    // Backdrop tap in confirmable mode emits cancel(backdrop)
    api.openPicker();
    await flush();
    api.handleBackdropTap();
    await flush();
    expect(onCancel).toHaveBeenLastCalledWith({ trigger: "backdrop" });

    machine.stop();
  });

  it("commits clamped fallback date on immediate Confirm in mode='native' when value is empty", async () => {
    const onConfirm = vi.fn();
    const onChange = vi.fn();
    const machine = new MiniappMachine(datePickerMachine, {
      mode: "native",
      today: "2026-12-15",
      minDate: "2026-12-20",
      onConfirm,
      onChange,
    });
    machine.start();

    let api = connectDatePicker(machine.service);
    expect(api.confirmable).toBe(true);
    api.openPicker();
    await flush();
    expect(connectDatePicker(machine.service).canConfirm).toBe(true);

    api.confirm();
    await flush();
    api = connectDatePicker(machine.service);
    expect(api.value).toBe("2026-12-20");
    expect(onConfirm).toHaveBeenCalledWith({
      value: "2026-12-20",
      dates: ["2026-12-20"],
      complete: true,
    });
    expect(onChange).toHaveBeenCalledWith({
      value: "2026-12-20",
      dates: ["2026-12-20"],
      complete: true,
    });

    machine.stop();
  });

  it("handles clearable, setValue, disabled, and readOnly guards", async () => {
    const onClear = vi.fn();
    const machine = new MiniappMachine(datePickerMachine, {
      selectionMode: "range",
      clearable: true,
      onClear,
    });
    machine.start();

    let api = connectDatePicker(machine.service);
    api.setValue({ start: "2026-12-19", end: "2026-12-20" });
    await flush();
    api = connectDatePicker(machine.service);
    expect(api.value).toEqual({ start: "2026-12-19", end: "2026-12-20" });
    expect(api.isClearable).toBe(true);

    // Clear resets value
    api.clearValue();
    await flush();
    api = connectDatePicker(machine.service);
    expect(api.value).toBeNull();
    expect(api.hasValue).toBe(false);
    expect(api.isClearable).toBe(false);
    expect(onClear).toHaveBeenCalledTimes(1);

    // Disabled & readOnly prevent opening
    machine.updateProps({ disabled: true });
    await flush();
    connectDatePicker(machine.service).openPicker();
    await flush();
    expect(connectDatePicker(machine.service).open).toBe(false);

    machine.updateProps({ disabled: false, readOnly: true });
    await flush();
    connectDatePicker(machine.service).openPicker();
    await flush();
    expect(connectDatePicker(machine.service).open).toBe(false);

    machine.stop();
  });

  it("integrates with @code-id-labs/form for validation, setValue, and reset", async () => {
    const form = new MiniappMachine(formMachine, { id: "booking-form" });
    form.start();
    const formHost = form.service.refs.get("hostContext");

    const picker = new MiniappMachine(datePickerMachine, {
      name: "checkIn",
      formContext: formHost,
      rules: [{ required: true, message: "Check-in date is required" }],
    });
    picker.start();
    await flush();

    // Validate empty form -> picker becomes invalid
    const formApi = connectForm(form.service);
    const emptyResult = await formApi.validate();
    expect(emptyResult.valid).toBe(false);
    await flush();
    expect(connectDatePicker(picker.service).invalid).toBe(true);

    // Select a date -> form receives value and validation passes
    connectDatePicker(picker.service).setValue("2026-12-20");
    await flush();
    const filledResult = await formApi.validate();
    expect(filledResult.valid).toBe(true);
    await flush();
    expect(connectDatePicker(picker.service).invalid).toBe(false);
    expect(filledResult.values.checkIn).toBe("2026-12-20");

    // Form reset clears date picker back to initial value
    formApi.reset();
    await flush();
    expect(connectDatePicker(picker.service).value).toBeNull();

    picker.stop();
    form.stop();
  });

  it("emits a null diffSnapshot delta on no-op events", async () => {
    const machine = new MiniappMachine(datePickerMachine, {
      defaultValue: "2026-12-15",
    });
    machine.start();
    const before = connectDatePicker(machine.service);
    before.setValue("2026-12-15");
    await flush();
    const after = connectDatePicker(machine.service);
    expect(diffSnapshot(before, after, "datePicker")).toBeNull();
    machine.stop();
  });
});
