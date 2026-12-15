---
title: DatePicker
description: Pick a single date, multiple dates, or a date range from a bottom sheet, floating popover, or native picker-view wheel.
---

## Overview

`c-date-picker` pairs an input-style trigger (or custom `trigger` slot) with `c-calendar` and integrates with `c-form` and `c-form-field`.

Three presentation modes are available:

- **`mode="sheet"` (default)**: Bottom sheet rendered inside `<root-portal>` hosting `c-calendar` in grid mode. Mounted on demand and unmounted after the close animation completes.
- **`mode="popover"`**: Floating `c-popover` dropdown anchored to the trigger, hosting `c-calendar` in grid mode.
- **`mode="native"`**: Bottom sheet hosting `c-calendar` in WeChat `<picker-view>` wheel mode (`confirmable` defaults to `true`).

Related components:

- `c-calendar`: Renders the underlying date grid, Month/Year views, scroll feed, or native wheels.
- `c-popover`: Anchored floating container used when `mode="popover"`.
- `c-form` / `c-form-field`: Provides validation, `fieldSize`, `fieldDisabled`, and error states.

## Usage

### Basic

By default `mode="sheet"` opens a bottom sheet and closes as soon as a date is picked. Use `displayFormat` to format the trigger text and `clearable` to show a clear button when a value is set.

::code-group

```html [index.wxml]
<c-date-picker
  title="Select Date"
  placeholder="Choose a date"
  displayFormat="DD MMM YYYY"
  clearable="{{true}}"
  value="{{selectedDate}}"
  bind:change="onDateChange"
/>
```

```ts [index.ts]
Page({
  data: {
    selectedDate: "2026-12-15" as string | null,
  },
  onDateChange(e: WechatMiniprogram.CustomEvent<{ value: string | null }>) {
    this.setData({ selectedDate: e.detail.value });
  },
});
```

::

### Presentation Modes

Switch `mode` between `"sheet"`, `"popover"`, and `"native"`.

#### Popover Mode

Use `mode="popover"` to anchor the calendar below (or above, with automatic collision flipping) the trigger. Customize placement and viewport bounds with `content`.

::code-group

```html [index.wxml]
<c-date-picker
  mode="popover"
  placeholder="Pick a meeting day"
  displayFormat="MMM D, YYYY"
  clearable="{{true}}"
  content="{{popoverContent}}"
  value="{{meetingDate}}"
  bind:change="onMeetingChange"
/>
```

```ts [index.ts]
import type { DatePickerContentConfig } from "@code-id-labs/components";

Page({
  data: {
    meetingDate: "2026-12-20" as string | null,
    popoverContent: {
      side: "bottom",
      align: "start",
      sideOffset: 4,
      collisionPadding: 8,
    } as DatePickerContentConfig,
  },
  onMeetingChange(e: WechatMiniprogram.CustomEvent<{ value: string | null }>) {
    this.setData({ meetingDate: e.detail.value });
  },
});
```

::

#### Native Wheel Mode

Set `mode="native"` to render WeChat `<picker-view>` wheels inside a bottom sheet. `confirmable` automatically defaults to `true`, so changes commit on Confirm and revert on Cancel.

::code-group

```html [index.wxml]
<c-date-picker
  mode="native"
  title="Date of Birth"
  placeholder="Select birthday"
  minDate="1950-01-01"
  maxDate="2026-12-15"
  value="{{birthday}}"
  bind:confirm="onBirthdayConfirm"
/>
```

```ts [index.ts]
Page({
  data: {
    birthday: "1996-08-17" as string | null,
  },
  onBirthdayConfirm(e: WechatMiniprogram.CustomEvent<{ value: string | null }>) {
    this.setData({ birthday: e.detail.value });
  },
});
```

::

### Selection Modes

Set `selectionMode` to `"single"` (default), `"range"`, or `"multiple"`.

#### Date Range

Combine `selectionMode="range"` with `navigation="scroll"` and `confirmable="{{true}}"` for multi-month range picking with a review step before committing.

::code-group

```html [index.wxml]
<c-date-picker
  selectionMode="range"
  navigation="scroll"
  numberOfMonths="{{4}}"
  title="Travel Dates"
  placeholder="Check-in – Check-out"
  displayFormat="DD MMM"
  confirmable="{{true}}"
  clearable="{{true}}"
  minRange="{{2}}"
  maxRange="{{14}}"
  allowSameDay="{{false}}"
  rangeStartLabel="In"
  rangeEndLabel="Out"
  value="{{travelRange}}"
  bind:confirm="onRangeConfirm"
  bind:rangeerror="onRangeError"
/>
```

```ts [index.ts]
import type { CalendarRangeValue } from "@code-id-labs/components";

Page({
  data: {
    travelRange: { start: "2026-12-18", end: "2026-12-22" } as CalendarRangeValue | null,
  },
  onRangeConfirm(
    e: WechatMiniprogram.CustomEvent<{
      value: CalendarRangeValue | null;
      dates: string[];
      complete: boolean;
    }>,
  ) {
    this.setData({ travelRange: e.detail.value });
  },
  onRangeError(e: WechatMiniprogram.CustomEvent<{ reason: string }>) {
    wx.showToast({ title: e.detail.reason, icon: "none" });
  },
});
```

::

#### Multiple Dates

Set `selectionMode="multiple"` to pick several dates. Use `maxSelect` to cap selection count and `maxDisplayDates` to collapse overflow into `+N` in the trigger (`0` displays every date).

::code-group

```html [index.wxml]
<c-date-picker
  selectionMode="multiple"
  title="Blackout Dates"
  placeholder="Select up to 5 dates"
  displayFormat="MMM D"
  maxSelect="{{5}}"
  maxDisplayDates="{{2}}"
  clearable="{{true}}"
  value="{{blackoutDates}}"
  bind:change="onBlackoutChange"
/>
```

```ts [index.ts]
Page({
  data: {
    blackoutDates: ["2026-12-15", "2026-12-20", "2026-12-25"] as string[],
  },
  onBlackoutChange(e: WechatMiniprogram.CustomEvent<{ value: string[] }>) {
    this.setData({ blackoutDates: e.detail.value });
  },
});
```

::

### Display Formatting

Use `displayFormat` with any combination of `YYYY`, `YY`, `MMMM`, `MMM`, `MM`, `M`, `DD`, and `D`, or pass a `valueFormatter` function for custom output.

::code-group

```html [index.wxml]
<c-date-picker
  selectionMode="range"
  placeholder="Select stay"
  value="{{stayRange}}"
  valueFormatter="{{formatStay}}"
  bind:change="onStayChange"
/>
```

```ts [index.ts]
import type { CalendarRangeValue, DatePickerValueFormatter } from "@code-id-labs/components";

Page({
  data: {
    stayRange: { start: "2026-12-18", end: "2026-12-22" } as CalendarRangeValue | null,
    formatStay: ((value) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) return "";
      if (!value.start) return "";
      if (!value.end) return `${value.start} → …`;
      const nights = Math.round(
        (new Date(value.end).getTime() - new Date(value.start).getTime()) / 86400000,
      );
      return `${value.start} → ${value.end} (${nights} nights)`;
    }) as DatePickerValueFormatter,
  },
  onStayChange(e: WechatMiniprogram.CustomEvent<{ value: CalendarRangeValue | null }>) {
    this.setData({ stayRange: e.detail.value });
  },
});
```

::

### Custom Trigger & Slots

Use `slot="trigger"` to replace the default input trigger, and `slot="headerExtra"` or `slot="footer"` to add custom quick-pick shortcuts or summaries above/below the calendar.

::code-group

```html [index.wxml]
<c-date-picker
  id="stayPicker"
  selectionMode="range"
  title="Stay Dates"
  value="{{stayRange}}"
  bind:change="onStayChange"
>
  <view
    slot="trigger"
    class="rounded-xl border border-default bg-default px-4 py-3 flex items-center justify-between"
  >
    <view>
      <text class="block text-xs text-muted">Check-in → Check-out</text>
      <text class="block text-sm font-semibold text-highlighted">
        {{stayLabel}}
      </text>
    </view>
    <c-icon name="calendar" className="size-4 text-primary" />
  </view>

  <view slot="headerExtra" class="flex items-center gap-2">
    <c-button size="xs" variant="soft" label="This Weekend" bind:tap="onPickWeekend" />
    <c-button size="xs" variant="soft" label="Next 7 Days" bind:tap="onPickWeek" />
  </view>
</c-date-picker>
```

```ts [index.ts]
import type { CalendarRangeValue } from "@code-id-labs/components";

Page({
  data: {
    stayRange: null as CalendarRangeValue | null,
    stayLabel: "Select dates",
  },
  onStayChange(e: WechatMiniprogram.CustomEvent<{ value: CalendarRangeValue | null }>) {
    const range = e.detail.value;
    const stayLabel =
      range?.start && range?.end ? `${range.start} – ${range.end}` : "Select dates";
    this.setData({ stayRange: range, stayLabel });
  },
  onPickWeekend() {
    this.selectComponent("#stayPicker")?.setValue({
      start: "2026-12-19",
      end: "2026-12-20",
    });
  },
  onPickWeek() {
    this.selectComponent("#stayPicker")?.setValue({
      start: "2026-12-15",
      end: "2026-12-21",
    });
  },
});
```

::

### Form Integration

Place `c-date-picker` inside `c-form` and `c-form-field` to participate in validation, form reset, and inherited `fieldSize` / `fieldDisabled` / error states.

::code-group

```html [index.wxml]
<c-form id="tripForm" bind:submit="onSubmit">
  <c-form-field name="departure" label="Departure Date" required="{{true}}">
    <c-date-picker
      name="departure"
      title="Departure Date"
      placeholder="Select departure"
      minDate="{{today}}"
      clearable="{{true}}"
      rules="{{departureRules}}"
    />
  </c-form-field>

  <view class="flex items-center gap-2 mt-3">
    <c-button size="sm" variant="outline" label="Reset" bind:tap="onReset" />
    <c-button size="sm" variant="solid" label="Submit" bind:tap="onSubmitTap" />
  </view>
</c-form>
```

```ts [index.ts]
Page({
  data: {
    today: "2026-12-15",
    departureRules: [
      { required: true, message: "Please select a departure date" },
    ],
  },
  onSubmitTap() {
    this.selectComponent("#tripForm")?.submit();
  },
  onReset() {
    this.selectComponent("#tripForm")?.reset();
  },
  onSubmit(e: WechatMiniprogram.CustomEvent) {
    console.log("Form submitted:", e.detail);
  },
});
```

::

### Programmatic Control

Grab the component instance via `this.selectComponent("#id")` to open, close, update, confirm, or reset the picker imperatively.

```ts [index.ts]
const picker = this.selectComponent("#myDatePicker");
picker?.openPicker();
picker?.setValue("2026-12-25");
picker?.clearValue();
picker?.closePicker();
```

## API

### Props

#### Value & Selection

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `CalendarValueInput` | `null` | Controlled value (`"YYYY-MM-DD"`, `{ start, end }`, `string[]`, `Date`, timestamp, or `null`). |
| `defaultValue` | `CalendarValueInput` | `null` | Initial uncontrolled value. |
| `open` | `boolean \| null` | `null` | Controlled open state (`null` for uncontrolled). |
| `defaultOpen` | `boolean` | `false` | Initial open state when uncontrolled. |
| `mode` | `"sheet" \| "popover" \| "native"` | `"sheet"` | Overlay and picker presentation mode. |
| `selectionMode` | `"single" \| "multiple" \| "range"` | `"single"` | Selection behavior forwarded to `c-calendar`. |
| `granularity` | `"day" \| "month" \| "year"` | `"day"` | Minimum selection unit forwarded to `c-calendar`. |
| `confirmable` | `boolean \| null` | `null` | Stages edits until Confirm is tapped (`null` defaults to `true` in `"native"` mode, `false` otherwise). |
| `closeOnSelect` | `boolean \| null` | `null` | Closes automatically after a complete selection when not `confirmable` (`null` defaults to `true` for single/range, `false` for multiple). |
| `closeOnBackdropClick` | `boolean` | `true` | Closes the sheet or popover when the backdrop is tapped. |
| `clearable` | `boolean` | `false` | Shows a clear button in the trigger trailing area when a value is set. |
| `minDate` | `CalendarDateInput` | `null` | Earliest selectable date. |
| `maxDate` | `CalendarDateInput` | `null` | Latest selectable date. |
| `today` | `CalendarDateInput` | `null` | Override for today's date (`"YYYY-MM-DD"`, `Date`, or timestamp). |
| `calendarPlaceholder` | `CalendarDateInput` | `null` | Initial visible month anchor forwarded to `<c-calendar placeholder>`. |

#### Trigger & Formatting

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `placeholder` | `string` | `""` | Placeholder text shown in the default trigger when empty. |
| `displayFormat` | `string` | `""` | Format string using tokens `YYYY`, `YY`, `MMMM`, `MMM`, `MM`, `M`, `DD`, `D`. |
| `valueFormatter` | `DatePickerValueFormatter \| null` | `null` | Custom formatter `(value, dates) => string \| null`. |
| `rangeSeparator` | `string` | `" – "` | Separator between range start and end dates in the trigger. |
| `multipleSeparator` | `string` | `", "` | Separator between dates in `"multiple"` mode. |
| `maxDisplayDates` | `number` | `2` | Max dates shown in `"multiple"` mode before appending `+N` (`0` shows all). |
| `variant` | `"outline" \| "soft" \| "subtle" \| "ghost" \| "none"` | `"outline"` | Trigger visual variant. |
| `color` | `"primary" \| "secondary" \| "success" \| "info" \| "warning" \| "danger" \| "neutral"` | `"primary"` | Accent color for focus ring, confirm button, and embedded `c-calendar`. |
| `size` | `"xs" \| "sm" \| "md" \| "lg" \| "xl" \| ""` | `""` | Trigger size (`""` inherits `fieldSize` or falls back to `"md"`). |
| `highlight` | `boolean` | `false` | Always highlights the trigger border with `color`. |
| `icon` | `string` | `""` | Shorthand icon name (places icon on leading or trailing side based on `leading`/`trailing`). |
| `leading` | `boolean` | `false` | Shows the leading icon area inside the trigger. |
| `leadingIcon` | `string` | `""` | Icon name rendered in the leading area. |
| `trailing` | `boolean` | `true` | Shows the trailing icon area inside the trigger. |
| `trailingIcon` | `string` | `"calendar"` | Icon name rendered in the trailing area. |
| `clearIcon` | `string` | `"close"` | Icon name for the clear button when `clearable` is `true`. |
| `loading` | `boolean` | `false` | Shows a loading spinner in the trailing area. |
| `loadingIcon` | `string` | `"loading"` | Icon name for the loading spinner. |

#### Overlay & Sheet

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | `""` | Header title shown in `"sheet"` and `"native"` modes. |
| `header` | `boolean` | `true` | Shows or hides the sheet header bar. |
| `cancelBtn` | `string \| boolean \| null` | `"Cancel"` | Cancel button text in confirmable mode (`false` or `""` hides it). |
| `confirmBtn` | `string \| boolean \| null` | `"Confirm"` | Confirm button text in confirmable mode (`false` or `""` hides it). |
| `closeIcon` | `string` | `"close"` | Close button icon name in non-confirmable sheet headers. |
| `portal` | `boolean \| null` | `null` | Renders overlay inside `<root-portal>` (`null` defaults to `true` for sheet/native, `false` for popover). |
| `arrow` | `boolean` | `false` | Shows the popover arrow when `mode="popover"`. |
| `content` | `DatePickerContentConfig` | `{}` | Placement and collision options forwarded to `c-popover` when `mode="popover"`. |
| `duration` | `number` | `300` | Close animation duration in `ms` before unmounting `<root-portal>`. |

#### Calendar Forwarding

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `navigation` | `"swiper" \| "scroll" \| "none"` | `"swiper"` | Month navigation style forwarded to `c-calendar`. |
| `swipeDirection` | `"horizontal" \| "vertical"` | `"horizontal"` | Swiper axis when `navigation="swiper"`. |
| `calendarVariant` | `"solid" \| "outline" \| "soft" \| "subtle"` | `"solid"` | Selection variant forwarded to `c-calendar`. |
| `calendarSize` | `"xs" \| "sm" \| "md" \| "lg" \| "xl" \| ""` | `""` | Size forwarded to `c-calendar` (`""` defaults to `"sm"` in popover mode, otherwise matches trigger size). |
| `calendarUi` | `Record<string, string>` | `{}` | Slot class overrides forwarded to `c-calendar`'s `ui` prop. |

All remaining `c-calendar` customization props (`weekStartsOn`, `fixedWeeks`, `outsideDays`, `dates`, `disabledDates`, `disabledWeekdays`, `isDateDisabled`, `dayFormatter`, `minRange`, `maxRange`, `allowSameDay`, `allowDisabledInRange`, `maxSelect`, `numberOfMonths`, `viewControl`, `monthControls`, `yearControls`, `showToday`, `todayText`, `rangeStartLabel`, `rangeEndLabel`, `rangeSameDayLabel`, `rangeStartTitle`, `rangeEndTitle`, `labels`, `headingFormat`, `monthNames`, `shortMonthNames`, `weekdayLabels`, `itemHeight`, `gridHeight`, `scrollHeight`, `swiperDuration`) are forwarded directly to the embedded `c-calendar`. See [Calendar](/components/element/calendar#props) for their details.

#### State, Form & Styling

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `disabled` | `boolean` | `false` | Disables opening and editing. |
| `readOnly` | `boolean` | `false` | Prevents opening and clearing while keeping normal visual styling. |
| `required` | `boolean` | `false` | Marks the field as required. |
| `invalid` | `boolean \| null` | `null` | Forces invalid border styling (`null` inherits form validation state). |
| `name` | `string` | `""` | Field name registered with parent `c-form`. |
| `form` | `string` | `""` | Target form ID when linking outside a `c-form` ancestor. |
| `rules` | `FormRule[]` | `[]` | Validation rules passed to `c-form`. |
| `validateOn` | `FormValidateTrigger \| FormValidateTrigger[] \| null` | `null` | Events that trigger field validation. |
| `ui` | `Record<string, string>` | `{}` | Per-slot utility class overrides. Pass `ui.popover` to override inner `c-popover` slots. |
| `className` | `string` | `""` | Extra classes applied to the `root` slot. |

### Types

```ts
export interface DatePickerContentConfig {
  block?: boolean;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  avoidCollisions?: boolean;
  matchTriggerWidth?: boolean;
  maxHeight?: number;
}

export type DatePickerValueFormatter = (
  value: CalendarValue,
  dates: string[],
) => string | null;
```

### Slots

| Slot | Description |
| --- | --- |
| `trigger` | Replaces the default input trigger. |
| `leading` | Custom leading content inside the default trigger. |
| `value` | Custom value display inside the default trigger. |
| `loadingIcon` | Custom loading spinner inside the trailing container when `loading` is `true`. |
| `trailing` | Custom trailing content inside the default trigger when not loading and not showing the clear button. |
| `header` | Replaces the sheet title in `"sheet"` / `"native"` mode, or renders a top header inside `"popover"` mode. |
| `headerExtra` | Content rendered directly above `c-calendar` (for example, quick-pick buttons or legends). |
| `footer` | Custom footer rendered below `c-calendar`. |

### Events

| Event | Detail Payload | Description |
| --- | --- | --- |
| `bind:change` | `{ value, dates, complete }` | Fired when the committed value changes. |
| `bind:select` | `{ date, value, phase }` | Fired when a date cell or wheel value is interacted with. |
| `bind:openchange` | `{ open }` | Fired when the overlay opens or closes. |
| `bind:exitcomplete` | — | Fired after the close animation completes and the overlay unmounts. |
| `bind:confirm` | `{ value, dates, complete }` | Fired when Confirm is tapped in confirmable mode. |
| `bind:cancel` | `{ trigger }` | Fired when Cancel or backdrop dismisses a confirmable overlay. |
| `bind:clear` | `{}` | Fired when the clear button is tapped. |
| `bind:monthchange` | `{ year, month, viewDate }` | Forwarded from `c-calendar` when the visible month changes. |
| `bind:viewchange` | `{ view }` | Forwarded from `c-calendar` when switching Day / Month / Year views. |
| `bind:rangeerror` | `{ reason, date, minRange, maxRange, maxSelect }` | Forwarded from `c-calendar` on range or selection-limit violations. |
| `bind:pickstart` | — | Forwarded from `<picker-view>` when wheel scrolling starts in `mode="native"`. |
| `bind:pickend` | — | Forwarded from `<picker-view>` when wheel scrolling ends in `mode="native"`. |

### Exposed API

Methods and properties available on the instance returned by `this.selectComponent("#id")`:

| Member | Type | Description |
| --- | --- | --- |
| `open` | `boolean` | Whether the overlay is currently open. |
| `visible` | `boolean` | Whether the overlay is open or running its close animation. |
| `value` | `CalendarValue` | Current committed value. |
| `dates` | `string[]` | Flattened ISO date list for the committed value. |
| `hasValue` | `boolean` | Whether a value is currently selected. |
| `complete` | `boolean` | Whether the committed value is complete (for range mode, both `start` and `end` are set). |
| `disabled` / `readOnly` / `invalid` | `boolean` | Effective interactive and validation flags. |
| `openPicker()` | `() => void` | Opens the sheet or popover. |
| `closePicker()` | `() => void` | Closes the sheet or popover. |
| `toggle()` | `() => void` | Toggles the open state. |
| `setOpen(open)` | `(open: boolean) => void` | Explicitly sets the open state. |
| `setValue(value)` | `(value: CalendarValueInput) => void` | Sets the committed value programmatically. |
| `clearValue()` | `() => void` | Clears the value and emits `clear` + `change`. |
| `resetValue()` | `() => void` | Resets to `defaultValue` (used by `c-form.reset()`). |
| `confirm()` | `() => void` | Commits the staged draft value and closes. |
| `cancel(trigger?)` | `(trigger?: "cancel" \| "backdrop" \| "api") => void` | Discards staged edits and closes. |

## Theme

Customize `c-date-picker` globally in `cui.config.ts` or per instance via the `ui` prop:

```ts [cui.config.ts]
import { defineConfig } from "@code-id-labs/plugin-vite";

export default defineConfig({
  components: {
    datePicker: {
      slots: {
        root: "relative w-full",
        trigger: "w-full cursor-pointer select-none",
        base: "relative w-full min-h-0 flex items-center justify-between overflow-hidden box-border rounded-md border text-highlighted transition-colors cursor-pointer select-none focus:outline-none",
        leading: "shrink-0 flex items-center justify-center text-dimmed",
        leadingIcon: "inline-flex items-center justify-center shrink-0 leading-none",
        value: "flex-1 min-w-0 truncate text-left text-inherit",
        placeholder: "flex-1 min-w-0 truncate text-left text-dimmed",
        trailing: "shrink-0 flex items-center justify-center gap-1 text-dimmed",
        trailingIcon: "inline-flex items-center justify-center shrink-0 leading-none",
        iconInner: "w-full h-full block",
        loadingIcon: "w-full h-full block animate-spin",
        content: "w-[320px] max-w-[92vw] p-0 overflow-hidden",
        header: "px-3 py-2 border-b border-muted box-border",
        headerExtra: "px-3 pt-2 box-border",
        popoverBody: "w-full p-2 box-border",
        footer: "px-3 py-2 border-t border-muted flex items-center justify-end gap-2 box-border",
        sheetRoot: "fixed inset-0 z-picker flex items-end justify-center overflow-hidden overscroll-contain box-border",
        sheetBackdrop: "fixed inset-0 bg-black/40",
        sheetContent: "relative z-10 flex flex-col w-full bg-default rounded-t-xl shadow-lg box-border overflow-hidden pb-[env(safe-area-inset-bottom)]",
        sheetHeader: "flex items-center justify-between px-4 py-3 border-b border-muted shrink-0 box-border w-full",
        sheetCancel: "text-sm text-muted px-1 py-0.5 cursor-pointer select-none active:opacity-70 shrink-0",
        sheetTitle: "flex-1 min-w-0 text-center text-base font-semibold text-highlighted truncate px-2",
        sheetConfirm: "text-sm font-semibold px-1 py-0.5 cursor-pointer select-none active:opacity-70 shrink-0",
        sheetConfirmDisabled: "opacity-40 pointer-events-none",
        sheetClose: "inline-flex items-center justify-center size-7 rounded-md text-muted cursor-pointer select-none active:bg-elevated shrink-0",
        sheetBody: "w-full bg-default px-3 py-2 box-border overflow-hidden",
        sheetFooter: "px-4 py-3 border-t border-muted shrink-0 box-border w-full",
      },
      defaultVariants: {
        variant: "outline",
        color: "primary",
        size: "md",
        open: false,
        highlight: false,
        disabled: false,
        invalid: false,
      },
    },
  },
});
```
