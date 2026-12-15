# Calendar (`<c-calendar>`)

## Overview & Tier

- **Purpose**: Standalone, zero-dependency calendar component for displaying dates and selecting a single date, multiple dates, or a date range. Designed to work inline inside pages or inside user-provided `<c-drawer>` / `<c-modal>` containers without managing its own popup overlay.
- **Architecture Tier**: Tier 2 (Interactive Element) — FSM machine in `packages/machines/calendar` (`@code-id-labs/calendar`) with light/dark theme awareness (`createAppThemeBehavior()`). Form field integration (`name`, `rules`, validation) belongs to a higher-level DatePicker component.
- **Navigation Modes**:
  - `"swiper"` *(default)*: Smooth 60/120fps native 5-slide circular `<swiper>` (`swipeDirection="vertical"` by default, or `"horizontal"` for scroll-safe inline embedding).
  - `"scroll"`: Native `<scroll-view scroll-y>` multi-month continuous feed for cross-month booking ranges.
  - `"none"`: Static single-month grid (auto height, navigated via header arrows or month/year switcher).
- **Presentation Modes**:
  - `"default"` *(default)*: Custom Nuxt UI v4-inspired calendar grid with interactive header view switching (Day -> Month -> Year).
  - `"native"`: Inline WeChat `<picker-view>` wheel selector with adaptive Year/Month/Day columns and inline Start/End range tabs when `selectionMode="range"`.

## Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | `string \| { start: string \| null; end: string \| null } \| string[] \| null` | `null` | Controlled value (`"YYYY-MM-DD"`, `{ start, end }` range object, or array of ISO strings). Also normalizes `[start, end]` tuples in range mode. |
| `defaultValue` | `string \| { start: string \| null; end: string \| null } \| string[] \| null` | `null` | Initial uncontrolled value. |
| `mode` | `"default" \| "native"` | `"default"` | Visual presentation mode (`"default"` custom calendar grid, `"native"` inline `<picker-view>` wheels). |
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
| `outsideDays` | `"show" \| "hide"` | `"show"` | Whether leading/trailing days from adjacent months are rendered or hidden. |
| `dates` | `Record<string, CalendarDateMeta> \| null` | `null` | Per-date metadata map keyed by `"YYYY-MM-DD"` (`topText`, `bottomText`, `dot`, `disabled`, `unavailable`, `topColor`, `bottomColor`, `className`). |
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
| `rangeStartLabel` | `string` | `""` | Bottom label shown on the range start cell (e.g., `"Check-in"`). |
| `rangeEndLabel` | `string` | `""` | Bottom label shown on the range end cell (e.g., `"Check-out"`). |
| `rangeSameDayLabel` | `string` | `""` | Bottom label shown when range start equals range end. |
| `rangeStartTitle` | `string` | `"Start"` | Segment tab label for start date in `mode="native"` range mode. |
| `rangeEndTitle` | `string` | `"End"` | Segment tab label for end date in `mode="native"` range mode. |
| `labels` | `CalendarLabels \| null` | `null` | Unified localization config (`weekdays`, `months`, `shortMonths`, `headingFormat`, `selectPlaceholder`, `rangeStartTitle`, `rangeEndTitle`). Flat props override `labels.*`. |
| `headingFormat` | `string` | `"{month} {year}"` | Format template for Day-view header and scroll month titles. |
| `monthNames` | `string[] \| null` | `null` | Custom 12 full month names (`Jan..Dec`). |
| `shortMonthNames` | `string[] \| null` | `null` | Custom 12 short month names (used in Month view & native wheels; auto-derived via `slice(0, 3)` from `monthNames`/`labels.months` when omitted). |
| `weekdayLabels` | `string[] \| null` | `null` | Custom 7 weekday labels in Sun..Sat order (automatically rotated by `weekStartsOn`). |
| `prevMonthIcon` | `string` | `"chevronLeft"` | Icon name for previous month button. |
| `nextMonthIcon` | `string` | `"chevronRight"` | Icon name for next month button. |
| `prevYearIcon` | `string` | `"chevronsLeft"` | Icon name for previous year button. |
| `nextYearIcon` | `string` | `"chevronsRight"` | Icon name for next year button. |
| `gridHeight` | `number` | `0` | Explicit `<swiper>` container height in px (`0` computes automatic height from `size` and subtext). |
| `scrollHeight` | `number` | `360` | Container height in px when `navigation="scroll"`. |
| `swiperDuration` | `number` | `260` | Swiper transition duration in ms. |
| `itemHeight` | `number` | `44` | Wheel row height in px when `mode="native"`. |
| `color` | `CalendarColor` | `"primary"` | Accent color (`primary`, `secondary`, `success`, `info`, `warning`, `error`, `neutral`). |
| `variant` | `"solid" \| "outline" \| "soft" \| "subtle"` | `"solid"` | Visual selection style. |
| `size` | `"xs" \| "sm" \| "md" \| "lg" \| "xl"` | `"md"` | Calendar size scale. |
| `disabled` | `boolean` | `false` | Disables all interactions. |
| `readOnly` | `boolean` | `false` | Prevents changing selection while preserving navigation. |
| `ui` | `CalendarUI` | `{}` | Slot class overrides. |
| `className` | `string` | `""` | Additional root classes. |

## Slots

All slot names are camelCase and compiled via `@code-id-labs/compiler`:

| Slot | Default | Description |
|---|---|---|
| `header` | `false` | Replaces the entire header navigation bar. |
| `heading` | `false` | Replaces the tappable center heading label (`December 2026`). |
| `headerExtra` | `false` | Renders below the header (e.g., booking legend or selected range summary). |
| `footer` | `false` | Renders at the bottom of the calendar (e.g., quick presets or summary actions). |
| `prevMonthIcon` | `false` | Replaces the previous-month button icon. |
| `nextMonthIcon` | `false` | Replaces the next-month button icon. |
| `prevYearIcon` | `false` | Replaces the previous-year button icon. |
| `nextYearIcon` | `false` | Replaces the next-year button icon. |

## Events

| Event | Detail Payload | Description |
|---|---|---|
| `bind:change` | `{ value, dates, nights, complete }` | Emitted when the calendar value updates. |
| `bind:select` | `{ date, value, phase }` | Emitted when a user taps a day, month, or year cell. |
| `bind:monthchange` | `{ year, month, viewDate }` | Emitted when the visible month/year changes via swipe, arrows, or picker. |
| `bind:viewchange` | `{ view }` | Emitted when switching between `"day"`, `"month"`, and `"year"` views. |
| `bind:rangeerror` | `{ reason, date, minRange, maxRange, maxSelect }` | Emitted when a tap violates `minRange`, `maxRange`, `allowSameDay`, `allowDisabledInRange`, or `maxSelect`. |
| `bind:pickstart` | `void` | Forwarded from `<picker-view>` when scrolling starts in `mode="native"`. |
| `bind:pickend` | `void` | Forwarded from `<picker-view>` when scrolling ends in `mode="native"`. |

## Theme

- **Slots**: `root`, `header`, `headerNav`, `navButton`, `navButtonDisabled`, `navIcon`, `heading`, `headerExtra`, `body`, `weekdays`, `headCell`, `swiper`, `scrollView`, `monthSection`, `monthTitle`, `grid`, `cell`, `cellTrigger`, `cellDay`, `cellTop`, `cellBottom`, `cellDot`, `cellSelected`, `cellRangeStart`, `cellRangeMiddle`, `cellRangeEnd`, `cellToday`, `cellOutside`, `cellDisabled`, `cellUnavailable`, `panelGrid`, `panelCell`, `panelTrigger`, `panelTriggerSelected`, `panelTriggerToday`, `panelTriggerDisabled`, `nativeRangeTabs`, `nativeRangeTab`, `nativeRangeTabActive`, `nativeRangeLabel`, `nativeRangeValue`, `pickerView`, `pickerColumn`, `pickerItem`, `pickerItemDisabled`, `footer`.
- **Variants**: `color` (`primary`, `secondary`, `success`, `info`, `warning`, `error`, `neutral`), `variant` (`solid`, `outline`, `soft`, `subtle`), `size` (`xs`, `sm`, `md`, `lg`, `xl`), `disabled` (`true`, `false`).
- **Default Variants**: `color: "primary"`, `variant: "solid"`, `size: "md"`, `disabled: false`.

## Examples

### Basic Single Date (Vertical Swiper + Month/Year Header Switch)

```wxml
<c-calendar
  value="{{selectedDate}}"
  year-controls="{{true}}"
  bind:change="onDateChange"
/>
```

### Hotel Booking Range Calendar (Scrollable Feed + Prices & Sold-Out Dates)

```wxml
<c-calendar
  selection-mode="range"
  navigation="scroll"
  min-date="{{today}}"
  min-range="{{2}}"
  max-range="{{14}}"
  allow-same-day="{{false}}"
  dates="{{priceMap}}"
  range-start-label="Check-in"
  range-end-label="Check-out"
  bind:change="onRangeChange"
  bind:monthchange="onLoadMonthPrices"
  bind:rangeerror="onRangeError"
>
  <view slot="headerExtra" class="flex items-center justify-between text-xs text-muted">
    <text>Prices per night (USD)</text>
    <text>Min 2 nights</text>
  </view>
</c-calendar>
```

### Inline Native Picker-View Mode (`mode="native"`)

```wxml
<c-calendar
  mode="native"
  selection-mode="range"
  range-start-title="Check-in"
  range-end-title="Check-out"
  value="{{rangeValue}}"
  bind:change="onRangeChange"
/>
```
