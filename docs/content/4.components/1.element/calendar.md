---
title: Calendar
description: Display dates and pick a single date, multiple dates, or a date range in grid or native wheel mode.
---

## Overview

`c-calendar` renders an inline calendar without its own popup overlay. Use it directly inside a page, or place it inside `<c-drawer>` or `<c-modal>` when you want a sheet or dialog picker.

Two presentation modes are available:

- **`mode="default"` (default)**: Custom calendar grid with Day, Month, and Year views (tap the heading to switch) and three month-navigation options:
  - `navigation="swiper"` *(default)*: 5-slide circular `<swiper>` (`swipeDirection="vertical"` by default, or `"horizontal"` inside scrollable pages).
  - `navigation="scroll"`: Continuous multi-month vertical `<scroll-view>`, suited for cross-month ranges.
  - `navigation="none"`: Single-month grid navigated via header arrows or the Month/Year view switcher.
- **`mode="native"`**: Inline WeChat `<picker-view>` wheels with Year/Month/Day columns, Start/End tabs when `selectionMode="range"`, and automatic snapping past disabled dates and out-of-bounds months.

Related components:

- `c-drawer` / `c-modal`: Wrap `c-calendar` inside an overlay for a popup picker.
- `c-icon`: Renders the default header navigation arrows.

## Usage

### Basic

Bind `value` and `bind:change` for controlled state, or use `defaultValue` for uncontrolled state. Tap the month/year heading to switch between Day, Month, and Year views.

::code-group

```html [index.wxml]
<c-calendar
  value="{{selectedDate}}"
  yearControls="{{true}}"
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

Use `navigation` and `swipeDirection` to switch between vertical swiper, horizontal swiper, multi-month scroll, and static single-month mode.

::code-group

```html [index.wxml]
<!-- Vertical swiper (default) -->
<c-calendar
  navigation="swiper"
  swipeDirection="vertical"
  value="{{date}}"
  bind:change="onChange"
/>

<!-- Horizontal swiper (better inside scrollable pages) -->
<c-calendar
  navigation="swiper"
  swipeDirection="horizontal"
  value="{{date}}"
  bind:change="onChange"
/>

<!-- Multi-month vertical scroll list -->
<c-calendar
  navigation="scroll"
  numberOfMonths="{{6}}"
  scrollHeight="{{360}}"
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

Set `selectionMode` to `"single"` (default), `"multiple"`, or `"range"`.

#### Multiple Dates & Event Dots

Set `selectionMode="multiple"` with `maxSelect` to cap how many dates can be picked. Pass `dates` with `{ dot: true }` to display indicators on specific dates.

::code-group

```html [index.wxml]
<c-calendar
  selectionMode="multiple"
  navigation="none"
  maxSelect="{{4}}"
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

#### Date Range

Set `selectionMode="range"` and use `minRange`, `maxRange`, `allowSameDay`, and `allowDisabledInRange` to restrict valid ranges.

::code-group

```html [index.wxml]
<c-calendar
  selectionMode="range"
  minRange="{{2}}"
  maxRange="{{7}}"
  allowSameDay="{{false}}"
  allowDisabledInRange="{{false}}"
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
      dates: string[];
      complete: boolean;
    }>,
  ) {
    this.setData({ range: e.detail.value });
    if (e.detail.complete) {
      console.log("Selected range:", e.detail.dates);
    }
  },
  onRangeError(e: WechatMiniprogram.CustomEvent<{ reason: string }>) {
    wx.showToast({ title: `Invalid range: ${e.detail.reason}`, icon: "none" });
  },
});
```

::

### Booking Calendar (Prices & Sold-Out Dates)

Combine `navigation="scroll"`, `selectionMode="range"`, per-date `dates` metadata (prices, badges, sold-out flags), `rangeStartLabel` / `rangeEndLabel`, and the `headerExtra` / `footer` slots. Set `value` to `null` to clear a controlled selection.

::code-group

```html [index.wxml]
<c-calendar
  selectionMode="range"
  navigation="scroll"
  numberOfMonths="{{4}}"
  scrollHeight="{{340}}"
  minDate="{{today}}"
  minRange="{{2}}"
  maxRange="{{7}}"
  allowSameDay="{{false}}"
  dates="{{priceMap}}"
  todayText="Today"
  rangeStartLabel="In"
  rangeEndLabel="Out"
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
    e: WechatMiniprogram.CustomEvent<{ value: CalendarRangeValue; complete: boolean }>,
  ) {
    const { start, end } = e.detail.value ?? {};
    const nights =
      start && end
        ? Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000))
        : 0;
    this.setData({
      bookingRange: e.detail.value,
      nights,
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

Set `granularity` to `"day"` (`"YYYY-MM-DD"`), `"month"` (`"YYYY-MM"`), or `"year"` (`"YYYY"`).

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

Set `mode="native"` to render inline WeChat `<picker-view>` wheels. Supports `single` and `range` selection (with Start/End tabs), `day` / `month` / `year` granularity, and disabled dates/weekdays that snap to the next enabled date in the scroll direction.

::code-group

```html [index.wxml]
<!-- Native single date with disabled weekends and blackout dates -->
<c-calendar
  mode="native"
  minDate="2026-12-15"
  disabledWeekdays="{{[0, 6]}}"
  disabledDates="{{['2026-12-25', '2026-12-31']}}"
  value="{{nativeDate}}"
  bind:change="onNativeDateChange"
/>

<!-- Native range picker -->
<c-calendar
  mode="native"
  selectionMode="range"
  rangeStartTitle="Departure"
  rangeEndTitle="Return"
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

Pass `labels` to customize weekday names, month names, short month names, heading format, and native range placeholders. Provide `weekdays` in **Sunday–Saturday** order; `weekStartsOn` rotates the list automatically. If `shortMonths` is omitted, 3-character short names are derived from `months` (e.g. `Desember` → `Des`, `Mei` → `Mei`).

Flat props (`weekdayLabels`, `monthNames`, `shortMonthNames`, `headingFormat`, `rangeStartTitle`, `rangeEndTitle`) override individual keys in `labels`.

::code-group

```html [index.wxml]
<c-calendar
  navigation="none"
  weekStartsOn="{{1}}"
  labels="{{idLabels}}"
  todayText="Hari ini"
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

Configure styling with `variant` (`"solid" | "outline" | "soft" | "subtle"`), `color` (`"primary" | "secondary" | "success" | "info" | "warning" | "error" | "neutral"`), and `size` (`"xs" | "sm" | "md" | "lg" | "xl"`).

```html [index.wxml]
<c-calendar
  selectionMode="range"
  navigation="none"
  variant="soft"
  color="success"
  size="sm"
  defaultValue="{{ { start: '2026-12-10', end: '2026-12-15' } }}"
/>
```

### Slots

Override the header, heading, navigation icons, or add extra header/footer content using named slots (`header`, `heading`, `headerExtra`, `footer`, `prevMonthIcon`, `nextMonthIcon`, `prevYearIcon`, `nextYearIcon`).

```html [index.wxml]
<c-calendar navigation="none" yearControls="{{true}}" defaultValue="2026-12-15">
  <text slot="prevMonthIcon" class="text-xs font-semibold">Prev</text>
  <text slot="nextMonthIcon" class="text-xs font-semibold">Next</text>
  <view slot="headerExtra" class="text-xs text-muted text-center">
    Select a delivery date
  </view>
  <view slot="footer" class="flex justify-end">
    <c-button size="xs" variant="soft" label="Confirm" />
  </view>
</c-calendar>
```

### Inside a Drawer

Wrap `<c-calendar>` inside `<c-drawer>` (or `<c-modal>`) to use it as a popup picker.

::code-group

```html [index.wxml]
<c-button label="Pick Date" bind:tap="onOpenDrawer" />

<c-drawer
  open="{{drawerOpen}}"
  title="Choose a Date"
  description="Select an appointment date"
  bind:openchange="onDrawerOpenChange"
>
  <c-calendar
    navigation="swiper"
    swipeDirection="horizontal"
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
| `value` | `string \| CalendarRangeValue \| string[] \| null` | `null` | Controlled value (`"YYYY-MM-DD"`, `{ start, end }`, or ISO array). Pass `null` to clear. `[start, end]` tuples are also accepted in range mode. |
| `defaultValue` | `string \| CalendarRangeValue \| string[] \| null` | `null` | Initial value when uncontrolled. |
| `mode` | `"default" \| "native"` | `"default"` | `"default"` renders the grid; `"native"` renders inline `<picker-view>` wheels. |
| `selectionMode` | `"single" \| "multiple" \| "range"` | `"single"` | Selection mode. |
| `granularity` | `"day" \| "month" \| "year"` | `"day"` | Unit selected by the calendar (`"YYYY-MM-DD"`, `"YYYY-MM"`, or `"YYYY"`). |
| `navigation` | `"swiper" \| "scroll" \| "none"` | `"swiper"` | How months are navigated in `mode="default"`. |
| `swipeDirection` | `"vertical" \| "horizontal"` | `"vertical"` | Swipe axis when `navigation="swiper"`. |
| `placeholder` | `string \| number \| Date \| null` | `null` | Controlled visible month/year (`"YYYY-MM-DD"` or `"YYYY-MM"`). |
| `defaultPlaceholder` | `string \| number \| Date \| null` | `null` | Initial visible month/year when uncontrolled. |
| `minDate` | `string \| number \| Date \| null` | `null` | Earliest selectable date. |
| `maxDate` | `string \| number \| Date \| null` | `null` | Latest selectable date. |
| `weekStartsOn` | `number` | `0` | First day of week (`0` = Sunday .. `6` = Saturday). |
| `fixedWeeks` | `boolean` | `true` | Always render 6 week rows (42 cells) per month for steady height. |
| `outsideDays` | `"show" \| "hide"` | `"show"` | Show or hide adjacent-month days (always `"hide"` in `navigation="scroll"`). |
| `dates` | `Record<string, CalendarDateMeta> \| null` | `null` | Per-date metadata map keyed by `"YYYY-MM-DD"`. |
| `disabledDates` | `string[]` | `[]` | List of `"YYYY-MM-DD"` dates to disable. |
| `disabledWeekdays` | `number[]` | `[]` | Weekday indices (`0..6`) to disable. |
| `isDateDisabled` | `(iso: string) => boolean \| null` | `null` | Callback returning `true` for dates that should be disabled. |
| `dayFormatter` | `(cell: CalendarFormatterInput) => Partial<CalendarDateMeta> \| void \| null` | `null` | Callback returning display metadata (`topText`, `bottomText`, `dot`, colors, `className`) per cell. |
| `minRange` | `number \| null` | `null` | Minimum inclusive days when `selectionMode="range"`. |
| `maxRange` | `number \| null` | `null` | Maximum inclusive days when `selectionMode="range"`. |
| `allowSameDay` | `boolean` | `true` | Allow picking the same date for start and end (`false` for overnight stays). |
| `allowDisabledInRange` | `boolean` | `false` | Allow ranges to span across `disabled` or `unavailable` dates. |
| `maxSelect` | `number \| null` | `null` | Maximum selected dates when `selectionMode="multiple"`. |
| `numberOfMonths` | `number` | `12` | Months rendered when `navigation="scroll"` (max `24`). |
| `viewControl` | `boolean` | `true` | Allow tapping the heading to cycle Day → Month → Year views. |
| `monthControls` | `boolean` | `true` | Show previous/next month arrows. |
| `yearControls` | `boolean` | `false` | Show previous/next year arrows. |
| `showToday` | `boolean` | `true` | Highlight today's date. |
| `todayText` | `string` | `""` | Top label shown on today's cell. |
| `rangeStartLabel` | `string` | `""` | Bottom label on the range start cell (e.g. `"Check-in"`). |
| `rangeEndLabel` | `string` | `""` | Bottom label on the range end cell (e.g. `"Check-out"`). |
| `rangeSameDayLabel` | `string` | `""` | Bottom label when range start equals range end. |
| `rangeStartTitle` | `string` | `"Start"` | Start tab label in `mode="native"` range mode. |
| `rangeEndTitle` | `string` | `"End"` | End tab label in `mode="native"` range mode. |
| `labels` | `CalendarLabels \| null` | `null` | Localization strings (`weekdays`, `months`, `shortMonths`, `headingFormat`, `selectPlaceholder`, `rangeStartTitle`, `rangeEndTitle`). Flat props override `labels.*`. |
| `headingFormat` | `string` | `"{month} {year}"` | Template for the Day-view heading and scroll month titles. |
| `monthNames` | `string[] \| null` | `null` | 12 full month names (`Jan..Dec`). |
| `shortMonthNames` | `string[] \| null` | `null` | 12 short month names (defaults to `slice(0, 3)` of `monthNames` / `labels.months`). |
| `weekdayLabels` | `string[] \| null` | `null` | 7 weekday labels in Sun..Sat order (rotated by `weekStartsOn`). |
| `prevMonthIcon` | `string` | `"chevronLeft"` | Icon name for the previous month button. |
| `nextMonthIcon` | `string` | `"chevronRight"` | Icon name for the next month button. |
| `prevYearIcon` | `string` | `"chevronsLeft"` | Icon name for the previous year button. |
| `nextYearIcon` | `string` | `"chevronsRight"` | Icon name for the next year button. |
| `gridHeight` | `number` | `0` | Fixed `<swiper>` height in `px` (`0` calculates height automatically). |
| `scrollHeight` | `number` | `360` | Container height in `px` when `navigation="scroll"`. |
| `swiperDuration` | `number` | `260` | Swiper transition duration in `ms`. |
| `itemHeight` | `number` | `44` | Row height in `px` for `mode="native"` wheels. |
| `color` | `"primary" \| "secondary" \| "success" \| "info" \| "warning" \| "error" \| "neutral"` | `"primary"` | Accent color for selected dates and dots. |
| `variant` | `"solid" \| "outline" \| "soft" \| "subtle"` | `"solid"` | Selection style variant. |
| `size` | `"xs" \| "sm" \| "md" \| "lg" \| "xl"` | `"md"` | Calendar size. |
| `disabled` | `boolean` | `false` | Disables all interaction. |
| `readOnly` | `boolean` | `false` | Prevents changing selection while allowing month navigation. |
| `ui` | `Record<string, string>` | `{}` | Per-slot class overrides. |
| `className` | `string` | `""` | Extra classes on the `root` slot. |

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

| Slot | Description |
| --- | --- |
| `header` | Replaces the header bar. |
| `heading` | Replaces the center heading button (`December 2026`). |
| `headerExtra` | Renders below the header (e.g. price legend or selected range summary). |
| `footer` | Renders at the bottom of the calendar (e.g. total price and action buttons). |
| `prevMonthIcon` | Replaces the previous-month icon. |
| `nextMonthIcon` | Replaces the next-month icon. |
| `prevYearIcon` | Replaces the previous-year icon. |
| `nextYearIcon` | Replaces the next-year icon. |

### Events

| Event | Detail Payload | Description |
| --- | --- | --- |
| `bind:change` | `{ value, dates, complete }` | Fired when the selected value changes. |
| `bind:select` | `{ date, value, phase }` | Fired when a day, month, or year cell is tapped. |
| `bind:monthchange` | `{ year, month, viewDate }` | Fired when the visible month/year changes. |
| `bind:viewchange` | `{ view }` | Fired when switching between `"day"`, `"month"`, and `"year"` views. |
| `bind:rangeerror` | `{ reason, date, minRange, maxRange, maxSelect }` | Fired when a selection breaks `minRange`, `maxRange`, `allowSameDay`, `allowDisabledInRange`, or `maxSelect`. |
| `bind:pickstart` | — | Forwarded from `<picker-view>` when scrolling starts in `mode="native"`. |
| `bind:pickend` | — | Forwarded from `<picker-view>` when scrolling ends in `mode="native"`. |

## Theme

Customize `c-calendar` globally in `cui.config.ts` or per instance via the `ui` prop:

```ts [cui.config.ts]
import { defineConfig } from "@code-id-labs/plugin-vite";

export default defineConfig({
  components: {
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
