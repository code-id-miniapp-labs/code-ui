# DatePicker (`<c-date-picker>`)

## Overview & Tier

- **Purpose**: Form-integrated date picker control for WeChat MiniProgram that pairs a Nuxt UI v4-inspired input trigger (or custom `trigger` slot) with `<c-calendar>` inside a mobile bottom sheet, an anchored `<c-popover>` dropdown, or a bottom-sheet native `<picker-view>` wheel selector. Supports single date, date range, and multiple date selection, day/month/year granularity, display formatting, clear button, draft/confirm staging, and full `<c-form>` / `<c-form-field>` validation integration.
- **Architecture Tier**: **Tier 3 — Domain Form Control**
  - State machine & connect layer: `@code-id-labs/date-picker` (`packages/machines/date-picker`), reusing date normalization and formatting primitives from `@code-id-labs/calendar`.
  - MiniProgram runtime: `packages/components/src/runtime/date-picker` using `../_shared/base`, `../_shared/machine`, `withFormField` from `@code-id-labs/miniapp/behaviors/form`, `withPresence` from `@code-id-labs/miniapp/behaviors/presence`, and `createAppThemeBehavior` from `@code-id-labs/miniapp/behaviors/theme`.
- **Related Components**:
  - `<c-calendar>` — renders the interactive calendar grid (`mode="default"`) or native wheel selector (`mode="native"`).
  - `<c-popover>` — renders the floating anchored overlay when `mode="popover"`.
  - `<c-icon>` — renders leading, trailing, clear, close, and loading icons.
  - `<c-form>` / `<c-form-field>` — provides parent form registration, validation (`name`, `form`, `rules`, `validateOn`), error state (`invalid`), disabled propagation (`fieldDisabled`), and size inheritance (`fieldSize`).
- **Presentation Modes (`mode`)**:
  - `"sheet"` *(default)*: Mobile-first bottom sheet rendered inside `<root-portal>` hosting `<c-calendar mode="default">`.
  - `"popover"`: Anchored floating `<c-popover>` hosting `<c-calendar mode="default">`.
  - `"native"`: Bottom sheet rendered inside `<root-portal>` hosting `<c-calendar mode="native">` (`<picker-view>` date wheels) with Cancel/Confirm header actions.

---

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `CalendarValueInput` | `null` | Controlled selected value (`"YYYY-MM-DD"`, `{ start, end }`, `string[]`, `Date`, timestamp, or `null`). |
| `defaultValue` | `CalendarValueInput` | `null` | Initial uncontrolled value. |
| `open` | `boolean \| null` | `null` | Controlled open state (`null` for uncontrolled). |
| `defaultOpen` | `boolean` | `false` | Initial open state when uncontrolled. |
| `mode` | `"sheet" \| "popover" \| "native"` | `"sheet"` | Overlay and picker presentation mode. |
| `selectionMode` | `"single" \| "multiple" \| "range"` | `"single"` | Selection behavior forwarded to `<c-calendar>`. |
| `granularity` | `"day" \| "month" \| "year"` | `"day"` | Minimum selection granularity forwarded to `<c-calendar>`. |
| `confirmable` | `boolean \| null` | `null` | Stages edits in a draft until Confirm is tapped (`null` resolves to `true` in `mode="native"` and `false` otherwise). |
| `closeOnSelect` | `boolean \| null` | `null` | Auto-closes the overlay when a complete value is selected and not `confirmable` (`null` resolves to `true` for `"single"` and complete `"range"`, `false` for `"multiple"`). |
| `closeOnBackdropClick` | `boolean` | `true` | Closes the sheet or popover when tapping the backdrop. |
| `clearable` | `boolean` | `false` | Displays a clear button in the trailing area when a value is selected and interactive. |
| `placeholder` | `string` | `""` | Placeholder text displayed in the default trigger when no value is selected. |
| `displayFormat` | `string` | `""` | Token format template for trigger display (`YYYY`, `YY`, `MMMM`, `MMM`, `MM`, `M`, `DD`, `D`). Empty string displays normalized ISO value (`YYYY-MM-DD`, `YYYY-MM`, or `YYYY`). |
| `valueFormatter` | `(value: CalendarValue, dates: string[]) => string \| null` | `null` | Custom display text formatter overriding `displayFormat`. |
| `rangeSeparator` | `string` | `" – "` | Separator joined between start and end dates in range display. |
| `multipleSeparator` | `string` | `", "` | Separator joined between dates in multiple selection display. |
| `maxDisplayDates` | `number` | `2` | Maximum formatted dates shown before summarizing overflow (`+N`) in `"multiple"` mode (`0` shows all). |
| `disabled` | `boolean` | `false` | Disables trigger and picker interaction. |
| `readOnly` | `boolean` | `false` | Marks the control as read-only (prevents opening and clearing). |
| `required` | `boolean` | `false` | Marks the field as required for form metadata. |
| `invalid` | `boolean \| null` | `null` | Controlled invalid state (`null` defers to `<c-form>` validation). |
| `fieldDisabled` | `boolean` | `false` | Disabled state inherited from parent `<c-form-field>`. |
| `name` | `string` | `""` | Form field name. |
| `form` | `string` | `""` | Target `<c-form>` id or name. |
| `rules` | `FormRule[]` | `[]` | Field-level form validation rules. |
| `validateOn` | `FormValidateOn \| null` | `null` | Field-level override for form validation triggers. |
| `variant` | `"outline" \| "soft" \| "subtle" \| "ghost" \| "none"` | `"outline"` | Visual style variant of the default trigger. |
| `color` | `DatePickerColor` | `"primary"` | Accent color for open/highlight rings, confirm button, and embedded `<c-calendar>`. |
| `size` | `"xs" \| "sm" \| "md" \| "lg" \| "xl" \| ""` | `""` | Trigger size; falls back to `fieldSize` from `<c-form-field>` or `"md"` when empty. |
| `highlight` | `boolean` | `false` | Highlights the trigger border and ring with `color`. |
| `icon` | `string` | `""` | Icon alias passed to the trigger icon resolver. |
| `leading` | `boolean` | `false` | Shows the leading icon/slot container on the trigger. |
| `leadingIcon` | `string` | `""` | Leading icon alias on the trigger. |
| `trailing` | `boolean` | `true` | Shows the trailing icon/slot container on the trigger. |
| `trailingIcon` | `string` | `"calendar"` | Trailing icon alias on the trigger. |
| `clearIcon` | `string` | `"close"` | Icon alias for the clear button when `clearable` is active. |
| `loading` | `boolean` | `false` | Shows a loading spinner in the trailing area of the trigger. |
| `loadingIcon` | `string` | `"loading"` | Icon alias shown when `loading` is `true`. |
| `title` | `string` | `""` | Header title shown in `"sheet"` and `"native"` modes when the `header` slot is not provided. |
| `header` | `boolean` | `true` | Shows or hides the top header bar in `"sheet"` and `"native"` modes. |
| `cancelBtn` | `string \| boolean \| null` | `"Cancel"` | Cancel button text when `confirmable` is active (`false`, `null`, or `""` hides it). |
| `confirmBtn` | `string \| boolean \| null` | `"Confirm"` | Confirm button text when `confirmable` is active (`false`, `null`, or `""` hides it). |
| `closeIcon` | `string` | `"close"` | Close icon alias in the non-confirmable sheet header. |
| `portal` | `boolean \| null` | `null` | Renders the overlay in `<root-portal>` (`null` defaults to `true` for `"sheet"` / `"native"` and `false` for `"popover"`). |
| `arrow` | `boolean` | `false` | Displays a directional arrow in `mode="popover"`. |
| `content` | `DatePickerContentConfig` | `{}` | Popover placement and sizing config (`side`, `align`, `sideOffset`, `alignOffset`, `collisionPadding`, `avoidCollisions`, `matchTriggerWidth`, `maxHeight`, `block`). |
| `duration` | `number` | `300` | Close transition duration in `ms`. |
| `calendarPlaceholder` | `CalendarDateInput` | `null` | Controlled visible month/year anchor forwarded to `<c-calendar placeholder>`. |
| `minDate` | `CalendarDateInput` | `null` | Earliest selectable date. |
| `maxDate` | `CalendarDateInput` | `null` | Latest selectable date. |
| `today` | `CalendarDateInput` | `null` | Optional override for today's ISO date. |
| `navigation` | `"swiper" \| "scroll" \| "none"` | `"swiper"` | Month browsing mechanism forwarded to `<c-calendar>`. |
| `swipeDirection` | `"vertical" \| "horizontal"` | `"horizontal"` | Swipe axis forwarded to `<c-calendar>` when `navigation="swiper"`. |
| `weekStartsOn` | `number` | `0` | First day of week (`0` = Sunday .. `6` = Saturday). |
| `fixedWeeks` | `boolean` | `true` | Always render 6 week rows per month in `<c-calendar>`. |
| `outsideDays` | `"show" \| "hide"` | `"show"` | Whether leading/trailing days from adjacent months are rendered or hidden. |
| `dates` | `Record<string, CalendarDateMeta> \| null` | `null` | Per-date metadata map forwarded to `<c-calendar>`. |
| `disabledDates` | `string[]` | `[]` | Array of `"YYYY-MM-DD"` strings to disable. |
| `disabledWeekdays` | `number[]` | `[]` | Array of weekday indices (`0..6`) to disable. |
| `isDateDisabled` | `(iso: string) => boolean \| null` | `null` | Predicate callback disabling specific dates. |
| `dayFormatter` | `(cell: CalendarFormatterInput) => Partial<CalendarDateMeta> \| void \| null` | `null` | Per-cell display formatter forwarded to `<c-calendar>`. |
| `minRange` | `number \| null` | `null` | Minimum inclusive days required when `selectionMode="range"`. |
| `maxRange` | `number \| null` | `null` | Maximum inclusive days allowed when `selectionMode="range"`. |
| `allowSameDay` | `boolean` | `true` | Allows selecting the same date for start and end in `"range"` mode. |
| `allowDisabledInRange` | `boolean` | `false` | Allows a range to span across disabled/unavailable dates. |
| `maxSelect` | `number \| null` | `null` | Maximum dates selectable in `"multiple"` mode. |
| `numberOfMonths` | `number` | `12` | Number of months rendered in `<c-calendar>` when `navigation="scroll"`. |
| `viewControl` | `boolean` | `true` | Enables header Day → Month → Year switching in `<c-calendar>`. |
| `monthControls` | `boolean` | `true` | Shows previous/next month arrows in `<c-calendar>`. |
| `yearControls` | `boolean` | `false` | Shows previous/next year double-arrows in `<c-calendar>`. |
| `showToday` | `boolean` | `true` | Highlights today's cell in `<c-calendar>`. |
| `todayText` | `string` | `""` | Optional top label displayed on today's cell in `<c-calendar>`. |
| `rangeStartLabel` | `string` | `""` | Bottom label shown on the range start cell. |
| `rangeEndLabel` | `string` | `""` | Bottom label shown on the range end cell. |
| `rangeSameDayLabel` | `string` | `""` | Bottom label shown when range start equals range end. |
| `rangeStartTitle` | `string` | `""` | Start segment title in `mode="native"` range mode. |
| `rangeEndTitle` | `string` | `""` | End segment title in `mode="native"` range mode. |
| `labels` | `CalendarLabels \| null` | `null` | Unified localization config shared by trigger display formatting and `<c-calendar>`. |
| `headingFormat` | `string` | `""` | Header format template forwarded to `<c-calendar>`. |
| `monthNames` | `string[] \| null` | `null` | Custom 12 full month names (`Jan..Dec`). |
| `shortMonthNames` | `string[] \| null` | `null` | Custom 12 short month names (`Jan..Dec`). |
| `weekdayLabels` | `string[] \| null` | `null` | Custom 7 weekday labels (Sun..Sat). |
| `itemHeight` | `number` | `44` | Wheel row height in `px` when `mode="native"`. |
| `gridHeight` | `number` | `0` | Explicit `<swiper>` height in `px` forwarded to `<c-calendar>`. |
| `scrollHeight` | `number` | `360` | Scrollable feed height in `px` forwarded to `<c-calendar>` when `navigation="scroll"`. |
| `swiperDuration` | `number` | `260` | Swiper transition duration in `ms`. |
| `calendarVariant` | `"solid" \| "outline" \| "soft" \| "subtle"` | `"solid"` | Selection visual style forwarded to `<c-calendar variant>`. |
| `calendarSize` | `"xs" \| "sm" \| "md" \| "lg" \| "xl" \| ""` | `""` | Calendar cell size forwarded to `<c-calendar size>` (defaults to resolved `size`). |
| `calendarUi` | `CalendarUI` | `{}` | Slot class overrides forwarded to `<c-calendar ui>`. |
| `ui` | `DatePickerUI` | `{}` | Per-slot class overrides merged over theme slot classes (supports optional `popover` sub-overrides in `"popover"` mode). |
| `className` | `string` | `""` | Additional root classes. |

---

## Slots

All slots are statically declared in `Component` (`slots` map) and conditionally rendered using `wx:if` / `wx:elif` / `wx:else` (since WeChat `<slot>` does not support scoped slots or fallback default children).

| Slot | Default | Description |
| --- | --- | --- |
| `trigger` | `false` | Replaces the default input-style trigger button with custom trigger markup. |
| `leading` | `false` | Custom leading content inside the default trigger (falls back to `<c-icon>` using `leadingIcon`). |
| `value` | `false` | Custom value/display content inside the default trigger (falls back to formatted `displayLabel` or `placeholder`). |
| `loadingIcon` | `false` | Custom loading spinner inside the trailing area when `loading` is `true`. |
| `trailing` | `false` | Custom trailing content inside the default trigger when not loading and not showing the clear button (falls back to `<c-icon>` using `trailingIcon`). |
| `header` | `false` | Replaces the center title in the `"sheet"` / `"native"` header bar, or renders a top header block inside `"popover"` mode. |
| `headerExtra` | `false` | Renders directly above `<c-calendar>` (e.g. booking legend or selected range summary). |
| `footer` | `false` | Renders at the bottom of the sheet or popover (overrides default confirm footer in `"popover"` mode when `confirmable` is `true`). |

---

## Events

| Event | Detail Payload | Description |
| --- | --- | --- |
| `bind:change` | `{ value, dates, complete }` | Emitted when the committed date value changes (immediately on selection when not `confirmable`, on Confirm when `confirmable`, or on clear). |
| `bind:select` | `{ date, value, phase }` | Emitted when a user taps a date cell or scrolls a wheel inside `<c-calendar>`. |
| `bind:openchange` | `{ open: boolean }` | Emitted when the picker sheet or popover opens or closes. |
| `bind:exitcomplete` | `void` | Emitted after the close animation completes and the overlay unmounts. |
| `bind:confirm` | `{ value, dates, complete }` | Emitted when Confirm is tapped while `confirmable` is active. |
| `bind:cancel` | `{ trigger: string }` | Emitted when the picker is dismissed via Cancel button (`"cancel"`) or backdrop tap (`"backdrop"`) while `confirmable` is active. |
| `bind:clear` | `{}` | Emitted when the clear button is tapped. |
| `bind:monthchange` | `{ year, month, viewDate }` | Forwarded from `<c-calendar>` when the visible month changes. |
| `bind:viewchange` | `{ view }` | Forwarded from `<c-calendar>` when switching Day / Month / Year views. |
| `bind:rangeerror` | `{ reason, date, minRange, maxRange, maxSelect }` | Forwarded from `<c-calendar>` when range/multiple limits are violated. |
| `bind:pickstart` | `void` | Forwarded from `<c-calendar>` `<picker-view>` when wheel scrolling starts in `mode="native"`. |
| `bind:pickend` | `void` | Forwarded from `<c-calendar>` `<picker-view>` when wheel scrolling ends in `mode="native"`. |

---

## Theme

Defined in `packages/core/src/theme/definitions/date-picker.ts`:

- **Slots**: `root`, `trigger`, `base`, `leading`, `leadingIcon`, `value`, `placeholder`, `trailing`, `trailingIcon`, `iconInner`, `loadingIcon`, `content`, `header`, `headerExtra`, `popoverBody`, `footer`, `sheetRoot`, `sheetBackdrop`, `sheetContent`, `sheetHeader`, `sheetCancel`, `sheetTitle`, `sheetConfirm`, `sheetConfirmDisabled`, `sheetClose`, `sheetBody`, `sheetFooter`.
- **Variants**: `color` (`primary`, `secondary`, `danger`, `success`, `warning`, `info`, `neutral`), `variant` (`outline`, `soft`, `subtle`, `ghost`, `none`), `size` (`xs`, `sm`, `md`, `lg`, `xl`), `open` (`true`, `false`), `highlight` (`true`, `false`), `disabled` (`true`, `false`), `invalid` (`true`, `false`).
- **Default Variants**: `variant: "outline"`, `color: "primary"`, `size: "md"`, `open: false`, `highlight: false`, `disabled: false`, `invalid: false`.

---

## Examples

### Basic Bottom-Sheet DatePicker

```wxml
<c-date-picker
  placeholder="Select a date"
  title="Choose Date"
  displayFormat="DD MMM YYYY"
  clearable="{{true}}"
  value="{{selectedDate}}"
  bind:change="onDateChange"
/>
```

### Date Range with Scroll & Confirm

```wxml
<c-date-picker
  selectionMode="range"
  navigation="scroll"
  title="Travel Dates"
  placeholder="Check-in – Check-out"
  confirmable="{{true}}"
  rangeStartLabel="In"
  rangeEndLabel="Out"
  value="{{dateRange}}"
  bind:confirm="onRangeConfirm"
/>
```

### Native Wheel Mode (`mode="native"`) inside `<c-form>`

```wxml
<c-form-field name="birthday" label="Date of Birth" required="{{true}}">
  <c-date-picker
    name="birthday"
    mode="native"
    title="Select Birthday"
    placeholder="YYYY-MM-DD"
    maxDate="{{today}}"
    rules="{{birthdayRules}}"
  />
</c-form-field>
```

### Floating Popover Mode (`mode="popover"`)

```wxml
<c-date-picker
  mode="popover"
  placeholder="Pick a meeting day"
  value="{{meetingDate}}"
  bind:change="onMeetingDateChange"
/>
```
