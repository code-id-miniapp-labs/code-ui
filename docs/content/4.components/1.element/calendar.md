---
title: Calendar
description: A standalone, zero-dependency calendar component for WeChat MiniProgram supporting single, multiple, and range date selection, booking metadata, localization, and inline native picker-view wheels.
---

## Overview

`c-calendar` is a standalone, zero-dependency calendar component for WeChat MiniProgram designed to render inline inside pages or inside your own `<c-drawer>` / `<c-modal>` containers without managing its own popup overlay.

It supports two presentation modes:

- **Default mode (`mode="default"`)**: Custom Nuxt UI v4-inspired calendar grid with interactive header view switching (Day → Month → Year) and three month-browsing engines:
  - **`navigation="swiper"` *(default)***: Smooth native 5-slide circular `<swiper>` (`swipeDirection="vertical"` by default, or `"horizontal"` for scroll-safe inline embedding).
  - **`navigation="scroll"`**: Native `<scroll-view scroll-y>` continuous multi-month feed for cross-month booking ranges.
  - **`navigation="none"`**: Static single-month grid with auto height, navigated via header arrows or the Month/Year view switcher.
- **Native mode (`mode="native"`)**: Inline WeChat `<picker-view>` wheel selector with adaptive Year/Month/Day columns, inline Start/End segment tabs for range selection, and direction-aware auto-snapping past disabled dates and out-of-bounds months.

Related components:

- `c-drawer` / `c-modal`: Wrap `c-calendar` inside an overlay when you want a popup date picker.
- `c-icon`: Renders header navigation arrows when custom icon slots are not provided.

## Usage

### Basic

Use `value` and `bind:change` for controlled state, or `defaultValue` for uncontrolled initial selection. Tap the month/year heading to switch between Day, Month, and Year views.

::code-group

```html [index.wxml]
<c-calendar
  value="{{selectedDate}}"
  year-controls="{{true}}"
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

### Navigation Modes

Switch between `"swiper"` (vertical or horizontal), `"scroll"`, and `"none"` using `navigation` and `swipe-direction`.

::code-group

```html [index.wxml]
<!-- Vertical swiper (default) -->
<c-calendar
  navigation="swiper"
  swipe-direction="vertical"
  value="{{date}}"
  bind:change="onChange"
/>

<!-- Horizontal swiper (recommended inside scrollable pages) -->
<c-calendar
  navigation="swiper"
  swipe-direction="horizontal"
  value="{{date}}"
  bind:change="onChange"
/>

<!-- Multi-month continuous vertical scroll feed -->
<c-calendar
  navigation="scroll"
  number-of-months="{{6}}"
  scroll-height="{{360}}"
  value="{{date}}"
  bind:change="onChange"
/>

<!-- Static single-month grid -->
<c-calendar
  navigation="none"
  value="{{date}}"
  bind:change="onChange"
/>
```

```ts [index.ts]
Page({
  data: {
    date: "2026-12-15",
  },
  onChange(e: WechatMiniprogram.CustomEvent<{ value: string | null }>) {
    this.setData({ date: e.detail.value });
  },
});
```

::

### Selection Modes

Set `selection-mode` to `"single"` (default), `"multiple"`, or `"range"`.

#### Multiple Selection & Event Dots

Use `selection-mode="multiple"` with `max-select` to cap selections, and pass `dates` with `{ dot: true }` to mark event indicators.

::code-group

```html [index.wxml]
<c-calendar
  selection-mode="multiple"
  navigation="none"
  max-select="{{4}}"
  dates="{{eventDates}}"
  value="{{selectedDates}}"
  color="secondary"
  variant="soft"
  bind:change="onMultiChange"
  bind:rangeerror="onRangeError"
/>
```

```ts [index.ts]
import type { CalendarDateMeta } from "@code-id-labs/components";

Page({
  data: {
    selectedDates: ["2026-12-15", "2026-12-18"],
    eventDates: {
      "2026-12-15": { dot: true },
      "2026-12-20": { dot: true, bottomText: "Event" },
      "2026-12-25": { dot: true, bottomText: "Holiday", bottomColor: "text-error" },
    } as Record<string, CalendarDateMeta>,
  },
  onMultiChange(e: WechatMiniprogram.CustomEvent<{ value: string[] }>) {
    this.setData({ selectedDates: e.detail.value });
  },
  onRangeError(e: WechatMiniprogram.CustomEvent<{ reason: string; maxSelect?: number }>) {
    wx.showToast({ title: `Max ${e.detail.maxSelect} dates`, icon: "none" });
  },
});
```

::

#### Range Selection

Use `selection-mode="range"` with `min-range`, `max-range`, `allow-same-day`, and `allow-disabled-in-range` to enforce booking constraints.

::code-group

```html [index.wxml]
<c-calendar
  selection-mode="range"
  min-range="{{2}}"
  max-range="{{7}}"
  allow-same-day="{{false}}"
  allow-disabled-in-range="{{false}}"
  value="{{range}}"
  bind:change="onRangeChange"
  bind:rangeerror="onRangeError"
/>
```

```ts [index.ts]
import type { CalendarRangeValue } from "@code-id-labs/components";

Page({
  data: {
    range: { start: "2026-12-15", end: "2026-12-19" } as CalendarRangeValue,
  },
  onRangeChange(
    e: WechatMiniprogram.CustomEvent<{
      value: CalendarRangeValue;
      nights: number;
      complete: boolean;
    }>,
  ) {
    this.setData({ range: e.detail.value });
    if (e.detail.complete) {
      console.log(`Selected ${e.detail.nights} nights`);
    }
  },
  onRangeError(e: WechatMiniprogram.CustomEvent<{ reason: string }>) {
    wx.showToast({ title: `Invalid range: ${e.detail.reason}`, icon: "none" });
  },
});
```

::

### Hotel & Booking Calendar

Combine `navigation="scroll"`, `selection-mode="range"`, per-date `dates` metadata (nightly prices, promo labels, sold-out flags), `range-start-label` / `range-end-label`, and `headerExtra` + `footer` slots for full booking workflows. Pass `null` to `value` to programmatically clear the selection.

::code-group

```html [index.wxml]
<c-calendar
  selection-mode="range"
  navigation="scroll"
  number-of-months="{{4}}"
  scroll-height="{{340}}"
  min-date="{{today}}"
  min-range="{{2}}"
  max-range="{{7}}"
  allow-same-day="{{false}}"
  dates="{{priceMap}}"
  today-text="Today"
  range-start-label="In"
  range-end-label="Out"
  value="{{bookingRange}}"
  bind:change="onBookingChange"
  bind:rangeerror="onBookingError"
>
  <view slot="headerExtra" class="flex items-center justify-between text-xs text-muted">
    <text>Green = lowest fare · Strikethrough = sold out</text>
    <text>USD / night</text>
  </view>
  <view slot="footer" class="flex items-center justify-between pt-1">
    <view class="flex flex-col">
      <text class="text-base font-bold text-highlighted">${{totalPrice}} total</text>
      <text class="text-xs text-muted">{{nights}} nights</text>
    </view>
    <view class="flex items-center gap-2">
      <c-button size="sm" variant="ghost" color="neutral" label="Clear" bind:tap="onClear" />
      <c-button size="sm" variant="solid" color="primary" label="Book Stay" bind:tap="onConfirm" />
    </view>
  </view>
</c-calendar>
```

```ts [index.ts]
import type { CalendarDateMeta, CalendarRangeValue } from "@code-id-labs/components";

Page({
  data: {
    today: "2026-12-15",
    bookingRange: { start: "2026-12-15", end: "2026-12-19" } as CalendarRangeValue | null,
    totalPrice: 508,
    nights: 4,
    priceMap: {
      "2026-12-15": { bottomText: "$125" },
      "2026-12-16": { bottomText: "$139" },
      "2026-12-17": { topText: "Deal", bottomText: "$99", topColor: "text-success", bottomColor: "text-success" },
      "2026-12-18": { bottomText: "$145" },
      "2026-12-19": { bottomText: "$165" },
      "2026-12-20": { bottomText: "Sold", unavailable: true },
    } as Record<string, CalendarDateMeta>,
  },
  onBookingChange(
    e: WechatMiniprogram.CustomEvent<{ value: CalendarRangeValue; nights: number }>,
  ) {
    this.setData({
      bookingRange: e.detail.value,
      nights: e.detail.nights,
    });
  },
  onBookingError(e: WechatMiniprogram.CustomEvent<{ reason: string }>) {
    wx.showToast({ title: e.detail.reason, icon: "none" });
  },
  onClear() {
    this.setData({ bookingRange: null, nights: 0, totalPrice: 0 });
  },
  onConfirm() {
    wx.showToast({ title: "Stay confirmed!", icon: "success" });
  },
});
```

::

### Granularity (Day, Month & Year)

Set `granularity` to `"day"` (default, returns `"YYYY-MM-DD"`), `"month"` (returns `"YYYY-MM"`), or `"year"` (returns `"YYYY"`).

::code-group

```html [index.wxml]
<!-- Month picker -->
<c-calendar
  granularity="month"
  navigation="none"
  value="{{selectedMonth}}"
  bind:change="onMonthChange"
/>

<!-- Year picker -->
<c-calendar
  granularity="year"
  navigation="none"
  value="{{selectedYear}}"
  bind:change="onYearChange"
/>
```

```ts [index.ts]
Page({
  data: {
    selectedMonth: "2026-12",
    selectedYear: "2026",
  },
  onMonthChange(e: WechatMiniprogram.CustomEvent<{ value: string | null }>) {
    this.setData({ selectedMonth: e.detail.value });
  },
  onYearChange(e: WechatMiniprogram.CustomEvent<{ value: string | null }>) {
    this.setData({ selectedYear: e.detail.value });
  },
});
```

::

### Native Picker-View Mode

Set `mode="native"` to render inline WeChat `<picker-view>` wheels without modals. Supports `single` and `range` (with inline Start/End segment tabs), `granularity` (`day` / `month` / `year`), and disabled dates/weekdays that automatically snap to the nearest enabled date in the user's scroll direction.

::code-group

```html [index.wxml]
<!-- Native Single Date with Disabled Weekends & Blackout Dates -->
<c-calendar
  mode="native"
  min-date="2026-12-15"
  disabled-weekdays="{{[0, 6]}}"
  disabled-dates="{{['2026-12-25', '2026-12-31']}}"
  value="{{nativeDate}}"
  bind:change="onNativeDateChange"
/>

<!-- Native Range Picker -->
<c-calendar
  mode="native"
  selection-mode="range"
  range-start-title="Departure"
  range-end-title="Return"
  value="{{nativeRange}}"
  bind:change="onNativeRangeChange"
/>
```

```ts [index.ts]
import type { CalendarRangeValue } from "@code-id-labs/components";

Page({
  data: {
    nativeDate: "2026-12-16",
    nativeRange: { start: "2026-12-15", end: "2026-12-22" } as CalendarRangeValue,
  },
  onNativeDateChange(e: WechatMiniprogram.CustomEvent<{ value: string | null }>) {
    this.setData({ nativeDate: e.detail.value ?? "" });
  },
  onNativeRangeChange(e: WechatMiniprogram.CustomEvent<{ value: CalendarRangeValue }>) {
    this.setData({ nativeRange: e.detail.value });
  },
});
```

::

### Localization & Custom Labels

Pass a `labels` object to customize weekday names, month names, short month names, heading format, and native range placeholders. Weekday arrays are passed in **Sunday–Saturday** order and automatically rotated by `week-starts-on`. When `shortMonths` is omitted, 3-character short names are automatically derived from `months` (e.g. `Desember` → `Des`, `Mei` → `Mei`).

Flat props (`weekday-labels`, `month-names`, `short-month-names`, `heading-format`, `range-start-title`, `range-end-title`) override individual keys in `labels`.

::code-group

```html [index.wxml]
<c-calendar
  navigation="none"
  week-starts-on="{{1}}"
  labels="{{idLabels}}"
  today-text="Hari ini"
  value="{{selectedDate}}"
  bind:change="onChange"
/>
```

```ts [index.ts]
import type { CalendarLabels } from "@code-id-labs/components";

Page({
  data: {
    selectedDate: "2026-12-15",
    idLabels: {
      weekdays: ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"],
      months: [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember",
      ],
      headingFormat: "{month} {year}",
      selectPlaceholder: "Pilih tanggal",
      rangeStartTitle: "Mulai",
      rangeEndTitle: "Selesai",
    } as CalendarLabels,
  },
  onChange(e: WechatMiniprogram.CustomEvent<{ value: string | null }>) {
    this.setData({ selectedDate: e.detail.value ?? "" });
  },
});
```

::

### Variants, Colors & Sizes

Customize appearance using `variant` (`"solid" | "outline" | "soft" | "subtle"`), `color` (`"primary" | "secondary" | "success" | "info" | "warning" | "error" | "neutral"`), and `size` (`"xs" | "sm" | "md" | "lg" | "xl"`).

```html [index.wxml]
<c-calendar
  selection-mode="range"
  navigation="none"
  variant="soft"
  color="success"
  size="sm"
  default-value="{{ { start: '2026-12-10', end: '2026-12-15' } }}"
/>
```

### Slots

Use named camelCase slots (`header`, `heading`, `headerExtra`, `footer`, `prevMonthIcon`, `nextMonthIcon`, `prevYearIcon`, `nextYearIcon`) to customize chrome and icons.

```html [index.wxml]
<c-calendar navigation="none" year-controls="{{true}}" default-value="2026-12-15">
  <text slot="prevMonthIcon" class="text-xs font-semibold">Prev</text>
  <text slot="nextMonthIcon" class="text-xs font-semibold">Next</text>
  <view slot="headerExtra" class="text-xs text-muted text-center">
    Select your preferred delivery date
  </view>
  <view slot="footer" class="flex justify-end">
    <c-button size="xs" variant="soft" label="Confirm" />
  </view>
</c-calendar>
```

### Composing Inside a Drawer

Because `c-calendar` does not render its own overlay, wrap it inside `<c-drawer>` (or `<c-modal>`) for bottom-sheet date picking.

::code-group

```html [index.wxml]
<c-button label="Pick Date" bind:tap="onOpenDrawer" />

<c-drawer
  open="{{drawerOpen}}"
  title="Choose a Date"
  description="Select your preferred appointment date"
  bind:openchange="onDrawerOpenChange"
>
  <c-calendar
    navigation="swiper"
    swipe-direction="horizontal"
    value="{{selectedDate}}"
    bind:change="onDrawerDateChange"
  />
</c-drawer>
```

```ts [index.ts]
Page({
  data: {
    drawerOpen: false,
    selectedDate: "2026-12-15",
  },
  onOpenDrawer() {
    this.setData({ drawerOpen: true });
  },
  onDrawerOpenChange(e: WechatMiniprogram.CustomEvent<{ open: boolean }>) {
    this.setData({ drawerOpen: e.detail.open });
  },
  onDrawerDateChange(e: WechatMiniprogram.CustomEvent<{ value: string | null }>) {
    this.setData({
      selectedDate: e.detail.value ?? "",
      drawerOpen: false,
    });
  },
});
```

::

## API

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| CalendarRangeValue \| string[] \| null` | `null` | Controlled value (`"YYYY-MM-DD"`, `{ start, end }` range object, or array of ISO strings). Passing `null` clears the controlled value. Also normalizes `[start, end]` tuples in range mode. |
| `defaultValue` | `string \| CalendarRangeValue \| string[] \| null` | `null` | Initial uncontrolled value. |
| `mode` | `"default" \| "native"` | `"default"` | Visual presentation mode (`"default"` custom grid, `"native"` inline `<picker-view>` wheels). |
| `selectionMode` | `"single" \| "multiple" \| "range"` | `"single"` | Selection behavior (`"single"`, `"multiple"`, or `"range"`). |
| `granularity` | `"day" \| "month" \| "year"` | `"day"` | Minimum selection granularity (`"day"`, `"month"`, or `"year"`). |
| `navigation` | `"swiper" \| "scroll" \| "none"` | `"swiper"` | Month browsing mechanism in `mode="default"`. |
| `swipeDirection` | `"vertical" \| "horizontal"` | `"vertical"` | Swipe axis when `navigation="swiper"`. |
| `placeholder` | `string \| number \| Date \| null` | `null` | Controlled visible month/year anchor (`"YYYY-MM-DD"` or `"YYYY-MM"`). |
| `defaultPlaceholder` | `string \| number \| Date \| null` | `null` | Initial uncontrolled month/year anchor. |
| `minDate` | `string \| number \| Date \| null` | `null` | Earliest selectable date. |
| `maxDate` | `string \| number \| Date \| null` | `null` | Latest selectable date. |
| `weekStartsOn` | `number` | `0` | First day of week (`0` = Sunday .. `6` = Saturday). |
| `fixedWeeks` | `boolean` | `true` | Always render 6 week rows (42 cells) per month for constant swiper height. |
| `outsideDays` | `"show" \| "hide"` | `"show"` | Whether leading/trailing days from adjacent months are rendered or hidden (automatically `"hide"` in `navigation="scroll"`). |
| `dates` | `Record<string, CalendarDateMeta> \| null` | `null` | Per-date metadata map keyed by `"YYYY-MM-DD"`. |
| `disabledDates` | `string[]` | `[]` | Array of `"YYYY-MM-DD"` strings to disable. |
| `disabledWeekdays` | `number[]` | `[]` | Array of weekday indices (`0..6`) to disable. |
| `isDateDisabled` | `(iso: string) => boolean \| null` | `null` | Predicate callback to disable specific dates. |
| `dayFormatter` | `(cell: CalendarFormatterInput) => Partial<CalendarDateMeta> \| void \| null` | `null` | Display formatter callback returning per-cell `topText`, `bottomText`, `dot`, `topColor`, `bottomColor`, or `className`. |
| `minRange` | `number \| null` | `null` | Minimum inclusive days required when `selectionMode="range"`. |
| `maxRange` | `number \| null` | `null` | Maximum inclusive days allowed when `selectionMode="range"`. |
| `allowSameDay` | `boolean` | `true` | Allow picking the same date as both range start and end (`false` for overnight booking). |
| `allowDisabledInRange` | `boolean` | `false` | Whether a range can span across `disabled` or `unavailable` dates. |
| `maxSelect` | `number \| null` | `null` | Maximum number of dates selectable when `selectionMode="multiple"`. |
| `numberOfMonths` | `number` | `12` | Number of months rendered when `navigation="scroll"` (capped at `24`). |
| `viewControl` | `boolean` | `true` | Allow tapping the header heading to cycle between Day, Month, and Year views. |
| `monthControls` | `boolean` | `true` | Show previous/next month arrows in header. |
| `yearControls` | `boolean` | `false` | Show previous/next year double-arrows in header. |
| `showToday` | `boolean` | `true` | Highlight today's date cell. |
| `todayText` | `string` | `""` | Optional top label displayed on today's cell. |
| `rangeStartLabel` | `string` | `""` | Bottom label shown on the range start cell (e.g. `"Check-in"`). |
| `rangeEndLabel` | `string` | `""` | Bottom label shown on the range end cell (e.g. `"Check-out"`). |
| `rangeSameDayLabel` | `string` | `""` | Bottom label shown when range start equals range end. |
| `rangeStartTitle` | `string` | `"Start"` | Segment tab label for start date in `mode="native"` range mode. |
| `rangeEndTitle` | `string` | `"End"` | Segment tab label for end date in `mode="native"` range mode. |
| `labels` | `CalendarLabels \| null` | `null` | Unified localization config (`weekdays`, `months`, `shortMonths`, `headingFormat`, `selectPlaceholder`, `rangeStartTitle`, `rangeEndTitle`). Flat props override `labels.*`. |
| `headingFormat` | `string` | `"{month} {year}"` | Format template for Day-view header and scroll month titles. |
| `monthNames` | `string[] \| null` | `null` | Custom 12 full month names (`Jan..Dec`). |
| `shortMonthNames` | `string[] \| null` | `null` | Custom 12 short month names (used in Month view & native wheels; auto-derived via `slice(0, 3)` when omitted). |
| `weekdayLabels` | `string[] \| null` | `null` | Custom 7 weekday labels in Sun..Sat order (automatically rotated by `weekStartsOn`). |
| `prevMonthIcon` | `string` | `"chevronLeft"` | Icon name for previous month button. |
| `nextMonthIcon` | `string` | `"chevronRight"` | Icon name for next month button. |
| `prevYearIcon` | `string` | `"chevronsLeft"` | Icon name for previous year button. |
| `nextYearIcon` | `string` | `"chevronsRight"` | Icon name for next year button. |
| `gridHeight` | `number` | `0` | Explicit `<swiper>` container height in `px` (`0` computes automatic height from `size` and subtext). |
| `scrollHeight` | `number` | `360` | Container height in `px` when `navigation="scroll"`. |
| `swiperDuration` | `number` | `260` | Swiper transition duration in `ms`. |
| `itemHeight` | `number` | `44` | Wheel row height in `px` when `mode="native"`. |
| `color` | `"primary" \| "secondary" \| "success" \| "info" \| "warning" \| "error" \| "neutral"` | `"primary"` | Accent color for selected dates and indicators. |
| `variant` | `"solid" \| "outline" \| "soft" \| "subtle"` | `"solid"` | Visual selection style. |
| `size` | `"xs" \| "sm" \| "md" \| "lg" \| "xl"` | `"md"` | Calendar size scale. |
| `disabled` | `boolean` | `false` | Disables all interactions. |
| `readOnly` | `boolean` | `false` | Prevents changing selection while preserving navigation. |
| `ui` | `Record<string, string>` | `{}` | Per-slot class overrides merged over theme slot classes. |
| `className` | `string` | `""` | Additional class string applied to the `root` slot. |

### Types

```ts
export interface CalendarDateMeta {
  topText?: string;
  bottomText?: string;
  dot?: boolean;
  disabled?: boolean;
  unavailable?: boolean;
  topColor?: string;
  bottomColor?: string;
  dotColor?: string;
  className?: string;
}

export interface CalendarLabels {
  weekdays?: string[];       // 7 labels in Sun..Sat order
  months?: string[];         // 12 full month names
  shortMonths?: string[];    // 12 short month names (auto-derived from months if omitted)
  headingFormat?: string;    // e.g. "{month} {year}" or "{year}年{month}"
  selectPlaceholder?: string;
  rangeStartTitle?: string;
  rangeEndTitle?: string;
}

export interface CalendarRangeValue {
  start: string | null;
  end: string | null;
}
```

### Slots

All slot names are camelCase and compiled via `@code-id-labs/compiler`:

| Slot | Description |
| --- | --- |
| `header` | Replaces the entire header navigation bar. |
| `heading` | Replaces the tappable center heading label (`December 2026`). |
| `headerExtra` | Renders below the header (e.g., booking legend or selected range summary). |
| `footer` | Renders at the bottom of the calendar (e.g., quick presets or summary actions). |
| `prevMonthIcon` | Replaces the previous-month button icon. |
| `nextMonthIcon` | Replaces the next-month button icon. |
| `prevYearIcon` | Replaces the previous-year button icon. |
| `nextYearIcon` | Replaces the next-year button icon. |

### Events

| Event | Detail Payload | Description |
| --- | --- | --- |
| `bind:change` | `{ value, dates, nights, complete }` | Emitted when the calendar value updates. |
| `bind:select` | `{ date, value, phase }` | Emitted when a user taps a day, month, or year cell. |
| `bind:monthchange` | `{ year, month, viewDate }` | Emitted when the visible month/year changes via swipe, arrows, or picker. |
| `bind:viewchange` | `{ view }` | Emitted when switching between `"day"`, `"month"`, and `"year"` views. |
| `bind:rangeerror` | `{ reason, date, minRange, maxRange, maxSelect }` | Emitted when a tap violates `minRange`, `maxRange`, `allowSameDay`, `allowDisabledInRange`, or `maxSelect`. |
| `bind:pickstart` | — | Forwarded from `<picker-view>` when scrolling starts in `mode="native"`. |
| `bind:pickend` | — | Forwarded from `<picker-view>` when scrolling ends in `mode="native"`. |

## Theme

Customize `c-calendar` globally in your theme config or per-instance via the `ui` prop:

```ts [app.config.ts]
export default defineAppConfig({
  ui: {
    calendar: {
      slots: {
        root: "w-full bg-default text-default box-border select-none",
        header: "flex items-center justify-between gap-2 pb-2",
        headerNav: "flex items-center gap-1 shrink-0",
        navButton: "inline-flex items-center justify-center rounded-md text-highlighted transition-colors cursor-pointer active:bg-elevated",
        navButtonDisabled: "opacity-35 pointer-events-none",
        navIcon: "shrink-0",
        heading: "flex-1 min-w-0 inline-flex items-center justify-center gap-1 font-semibold text-highlighted text-center truncate cursor-pointer active:opacity-70",
        headerExtra: "pb-2 border-b border-muted mb-2",
        body: "w-full box-border",
        weekdays: "grid grid-cols-7 pb-1.5 border-b border-muted/60 mb-1",
        headCell: "text-center font-medium text-muted py-1 min-w-0 truncate px-0.5",
        swiper: "w-full overflow-hidden",
        scrollView: "w-full",
        monthSection: "pb-3",
        monthTitle: "font-semibold text-highlighted px-1 pt-2.5 pb-1.5",
        grid: "grid grid-cols-7 w-full box-border",
        cell: "relative flex items-center justify-center py-0.5 px-0 box-border",
        cellTrigger: "relative flex flex-col items-center justify-center rounded-lg font-medium transition-colors cursor-pointer box-border",
        cellDay: "leading-none",
        cellTop: "leading-none text-[9px] font-medium truncate max-w-full",
        cellBottom: "leading-none text-[10px] truncate max-w-full",
        cellDot: "w-1 h-1 rounded-full mt-0.5",
        cellSelected: "",
        cellRangeStart: "",
        cellRangeMiddle: "",
        cellRangeEnd: "",
        cellToday: "font-semibold",
        cellOutside: "text-dimmed opacity-45",
        cellDisabled: "opacity-35 pointer-events-none",
        cellUnavailable: "line-through opacity-45 pointer-events-none",
        panelGrid: "grid grid-cols-3 gap-2 py-2",
        panelCell: "flex items-center justify-center",
        panelTrigger: "w-full inline-flex items-center justify-center rounded-md font-medium text-default transition-colors cursor-pointer active:bg-elevated",
        panelTriggerSelected: "",
        panelTriggerToday: "border border-accented bg-elevated/50 text-highlighted font-semibold",
        panelTriggerDisabled: "opacity-35 pointer-events-none",
        nativeRangeTabs: "grid grid-cols-2 gap-2 p-1 rounded-lg bg-elevated mb-2 box-border",
        nativeRangeTab: "flex flex-col items-center justify-center py-1.5 px-2 rounded-md text-center cursor-pointer transition-colors",
        nativeRangeTabActive: "bg-default shadow-xs",
        nativeRangeLabel: "text-2xs text-muted",
        nativeRangeValue: "text-sm font-medium text-highlighted truncate max-w-full",
        pickerView: "w-full",
        pickerColumn: "",
        pickerItem: "flex items-center justify-center text-sm text-highlighted truncate px-2 text-center",
        pickerItemDisabled: "flex items-center justify-center text-sm text-dimmed opacity-40 truncate px-2 text-center",
        footer: "pt-2 mt-2 border-t border-muted",
      },
      defaultVariants: {
        color: "primary",
        variant: "solid",
        size: "md",
        disabled: false,
        subtext: false,
      },
    },
  },
});
```
