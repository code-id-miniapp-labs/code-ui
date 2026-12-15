import type { Machine, MachineSchema, PropFn, Service } from "@code-id-labs/core";
import type {
  CalendarDateInput,
  CalendarYearMonth,
} from "./calendar.date";

export type CalendarColor =
  | "primary"
  | "secondary"
  | "success"
  | "info"
  | "warning"
  | "error"
  | "neutral"
  | (string & {});

export type CalendarVariant = "solid" | "outline" | "soft" | "subtle";
export type CalendarSize = "xs" | "sm" | "md" | "lg" | "xl";
export type CalendarMode = "default" | "native";
export type CalendarSelectionMode = "single" | "multiple" | "range";
export type CalendarGranularity = "day" | "month" | "year";
export type CalendarView = "day" | "month" | "year";
export type CalendarNavigation = "swiper" | "scroll" | "none";
export type CalendarSwipeDirection = "vertical" | "horizontal";
export type CalendarOutsideDays = "show" | "hide";

export type CalendarCellSelectionState =
  | ""
  | "selected"
  | "start"
  | "middle"
  | "end"
  | "start-end";

export interface CalendarRangeValue {
  start: string | null;
  end: string | null;
}

export type CalendarValue = string | CalendarRangeValue | string[] | null;

export type CalendarValueInput =
  | string
  | number
  | Date
  | CalendarRangeValue
  | readonly string[]
  | null
  | undefined;

export interface CalendarDateMeta {
  topText?: string | undefined;
  bottomText?: string | undefined;
  dot?: boolean | CalendarColor | undefined;
  disabled?: boolean | undefined;
  unavailable?: boolean | undefined;
  topColor?: CalendarColor | "muted" | undefined;
  bottomColor?: CalendarColor | "muted" | undefined;
  className?: string | undefined;
}

export interface CalendarLabels {
  /** 7 weekday labels in Sun..Sat order (rotated automatically by `weekStartsOn`) */
  weekdays?: readonly string[] | undefined;
  /** 12 full month names (Jan..Dec) */
  months?: readonly string[] | undefined;
  /** 12 short month names (Jan..Dec); auto-derived from `months` if omitted */
  shortMonths?: readonly string[] | undefined;
  /** Heading format template (default: "{month} {year}") */
  headingFormat?: string | undefined;
  /** Empty placeholder in mode="native" range tabs (default: "Select") */
  selectPlaceholder?: string | undefined;
  /** Default range start tab title in mode="native" */
  rangeStartTitle?: string | undefined;
  /** Default range end tab title in mode="native" */
  rangeEndTitle?: string | undefined;
}

export interface CalendarFormatterInput {
  iso: string;
  year: number;
  month: number;
  day: number;
  selState: CalendarCellSelectionState;
  today: boolean;
  outside: boolean;
  disabled: boolean;
  unavailable: boolean;
}

export interface CalendarUI {
  root?: string | undefined;
  header?: string | undefined;
  headerNav?: string | undefined;
  navButton?: string | undefined;
  navButtonDisabled?: string | undefined;
  navIcon?: string | undefined;
  heading?: string | undefined;
  headerExtra?: string | undefined;
  body?: string | undefined;
  weekdays?: string | undefined;
  headCell?: string | undefined;
  swiper?: string | undefined;
  scrollView?: string | undefined;
  monthSection?: string | undefined;
  monthTitle?: string | undefined;
  grid?: string | undefined;
  cell?: string | undefined;
  cellTrigger?: string | undefined;
  cellDay?: string | undefined;
  cellTop?: string | undefined;
  cellBottom?: string | undefined;
  cellDot?: string | undefined;
  cellSelected?: string | undefined;
  cellRangeStart?: string | undefined;
  cellRangeMiddle?: string | undefined;
  cellRangeEnd?: string | undefined;
  cellToday?: string | undefined;
  cellOutside?: string | undefined;
  cellDisabled?: string | undefined;
  cellUnavailable?: string | undefined;
  panelGrid?: string | undefined;
  panelCell?: string | undefined;
  panelTrigger?: string | undefined;
  panelTriggerSelected?: string | undefined;
  panelTriggerToday?: string | undefined;
  panelTriggerDisabled?: string | undefined;
  nativeRangeTabs?: string | undefined;
  nativeRangeTab?: string | undefined;
  nativeRangeTabActive?: string | undefined;
  nativeRangeLabel?: string | undefined;
  nativeRangeValue?: string | undefined;
  pickerView?: string | undefined;
  pickerColumn?: string | undefined;
  pickerItem?: string | undefined;
  pickerItemDisabled?: string | undefined;
  footer?: string | undefined;
}

export interface CalendarChangeDetails {
  value: CalendarValue;
  dates: string[];
  complete: boolean;
}

export interface CalendarSelectDetails {
  date: string;
  value: CalendarValue;
  phase: "single" | "multiple" | "start" | "end";
}

export interface CalendarMonthChangeDetails {
  year: number;
  month: number;
  viewDate: string;
}

export interface CalendarViewChangeDetails {
  view: CalendarView;
}

export type CalendarRangeErrorReason =
  | "min"
  | "max"
  | "disabled-in-range"
  | "same-day"
  | "max-select";

export interface CalendarRangeErrorDetails {
  reason: CalendarRangeErrorReason;
  date: string;
  minRange: number | null;
  maxRange: number | null;
  maxSelect: number | null;
}

export interface CalendarDayCell {
  iso: string;
  day: number;
  selState?: CalendarCellSelectionState | undefined;
  today?: boolean | undefined;
  outside?: boolean | undefined;
  disabled?: boolean | undefined;
  unavailable?: boolean | undefined;
}

export interface CalendarMonthSlide {
  key: string;
  year: number;
  month: number;
  domId?: string | undefined;
  days: CalendarDayCell[];
}

export interface CalendarMonthPanelItem {
  month: number;
  iso: string;
  selected: boolean;
  current: boolean;
  disabled: boolean;
}

export interface CalendarYearPanelItem {
  year: number;
  iso: string;
  selected: boolean;
  current: boolean;
  disabled: boolean;
}

export interface CalendarPickerOption {
  value: number;
  label: string;
  disabled: boolean;
}

export type CalendarRangePhase = "start" | "end";

export interface CalendarProps {
  id?: string | undefined;
  value?: CalendarValueInput;
  defaultValue?: CalendarValueInput;
  selectionMode?: CalendarSelectionMode | undefined;
  granularity?: CalendarGranularity | undefined;
  mode?: CalendarMode | undefined;
  navigation?: CalendarNavigation | undefined;
  placeholder?: CalendarDateInput;
  defaultPlaceholder?: CalendarDateInput;
  minDate?: CalendarDateInput;
  maxDate?: CalendarDateInput;
  weekStartsOn?: number | undefined;
  fixedWeeks?: boolean | undefined;
  outsideDays?: CalendarOutsideDays | undefined;
  disabledDates?: readonly string[] | undefined;
  disabledWeekdays?: readonly number[] | undefined;
  isDateDisabled?: ((iso: string) => boolean) | null | undefined;
  dates?: Record<string, CalendarDateMeta> | null | undefined;
  minRange?: number | null | undefined;
  maxRange?: number | null | undefined;
  allowSameDay?: boolean | undefined;
  allowDisabledInRange?: boolean | undefined;
  maxSelect?: number | null | undefined;
  numberOfMonths?: number | undefined;
  viewControl?: boolean | undefined;
  today?: CalendarDateInput;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  onChange?: ((details: CalendarChangeDetails) => void) | undefined;
  onSelect?: ((details: CalendarSelectDetails) => void) | undefined;
  onMonthChange?: ((details: CalendarMonthChangeDetails) => void) | undefined;
  onViewChange?: ((details: CalendarViewChangeDetails) => void) | undefined;
  onRangeError?: ((details: CalendarRangeErrorDetails) => void) | undefined;
}

export interface CalendarResolvedProps {
  id?: string | undefined;
  value: CalendarValueInput;
  defaultValue: CalendarValueInput;
  selectionMode: CalendarSelectionMode;
  granularity: CalendarGranularity;
  mode: CalendarMode;
  navigation: CalendarNavigation;
  placeholder: CalendarDateInput;
  defaultPlaceholder: CalendarDateInput;
  minDate: CalendarDateInput;
  maxDate: CalendarDateInput;
  weekStartsOn: number;
  fixedWeeks: boolean;
  outsideDays: CalendarOutsideDays;
  disabledDates: readonly string[];
  disabledWeekdays: readonly number[];
  isDateDisabled: ((iso: string) => boolean) | null;
  dates: Record<string, CalendarDateMeta> | null;
  minRange: number | null;
  maxRange: number | null;
  allowSameDay: boolean;
  allowDisabledInRange: boolean;
  maxSelect: number | null;
  numberOfMonths: number;
  viewControl: boolean;
  today: CalendarDateInput;
  disabled: boolean;
  readOnly: boolean;
  onChange?: ((details: CalendarChangeDetails) => void) | undefined;
  onSelect?: ((details: CalendarSelectDetails) => void) | undefined;
  onMonthChange?: ((details: CalendarMonthChangeDetails) => void) | undefined;
  onViewChange?: ((details: CalendarViewChangeDetails) => void) | undefined;
  onRangeError?: ((details: CalendarRangeErrorDetails) => void) | undefined;
}

export interface CalendarNativePickerData {
  columns: CalendarPickerOption[][];
  indices: number[];
  activeIso: string;
}

export interface CalendarSelectionSnapshot {
  selStart: string;
  selEnd: string;
  selKey: string;
  selMap: Record<string, true>;
}

export interface CalendarContext {
  value: CalendarValue;
  viewDate: CalendarYearMonth;
  swiperIndex: number;
  swiperAnchor: number;
  rangePhase: CalendarRangePhase;
  yearPageStart: number;
  scrollIntoViewId: string;
}

export type CalendarEvent =
  | { type: "SELECT_DATE"; iso: string }
  | { type: "SELECT_MONTH"; month: number }
  | { type: "SELECT_YEAR"; year: number }
  | { type: "PREV_MONTH" }
  | { type: "NEXT_MONTH" }
  | { type: "PREV_YEAR" }
  | { type: "NEXT_YEAR" }
  | { type: "CYCLE_VIEW" }
  | { type: "SET_VIEW"; view: CalendarView }
  | { type: "SWIPER_CHANGE"; index: number; source: string }
  | { type: "SWIPER_ANIMATION_FINISH"; index: number }
  | { type: "NATIVE_PICKER_CHANGE"; indices: number[] }
  | { type: "SET_RANGE_PHASE"; phase: CalendarRangePhase }
  | { type: "GO_TO_DATE"; date: CalendarDateInput }
  | { type: "GO_TO_TODAY" }
  | { type: "SET_VALUE"; value: CalendarValueInput }
  | { type: "CLEAR_VALUE" }
  | { type: "RESET_VALUE" };

export interface CalendarSchema extends MachineSchema {
  props: CalendarResolvedProps;
  context: CalendarContext;
  event: CalendarEvent;
  state: CalendarView;
  refs: {
    initialValue: CalendarValue;
    swiperSnapPending: boolean;
    slideCache: Map<string, CalendarMonthSlide>;
    slideCacheRulesKey: string;
    slideCacheDatesRef: Record<string, CalendarDateMeta> | null;
  };
  computed: {
    isDisabled: boolean;
    isReadOnly: boolean;
    todayIso: string;
    minIso: string | null;
    maxIso: string | null;
    minYearMonth: CalendarYearMonth | null;
    maxYearMonth: CalendarYearMonth | null;
    disabledDateSet: Set<string>;
    canGoPrev: boolean;
    canGoNext: boolean;
    canGoPrevYear: boolean;
    canGoNextYear: boolean;
    baseSlides: CalendarMonthSlide[];
    slides: CalendarMonthSlide[];
    selection: CalendarSelectionSnapshot;
    monthItems: CalendarMonthPanelItem[];
    yearItems: CalendarYearPanelItem[];
    nativePicker: CalendarNativePickerData;
  };
  action: string;
  guard: string;
  effect: string;
  tag: "day" | "month" | "year";
}

export type CalendarService = Service<CalendarSchema>;
export type CalendarMachine = Machine<CalendarSchema>;
export type CalendarPropGetter = PropFn<CalendarSchema>;

export interface CalendarApi {
  state: CalendarView;
  view: CalendarView;
  value: CalendarValue;
  selStart: string;
  selEnd: string;
  selKey: string;
  selMap: Record<string, true>;
  viewYear: number;
  viewMonth: number;
  yearPageStart: number;
  yearPageEnd: number;
  swiperIndex: number;
  scrollIntoViewId: string;
  rangePhase: CalendarRangePhase;
  canGoPrev: boolean;
  canGoNext: boolean;
  canGoPrevYear: boolean;
  canGoNextYear: boolean;
  disabled: boolean;
  readOnly: boolean;
  todayIso: string;
  slides: CalendarMonthSlide[];
  monthItems: CalendarMonthPanelItem[];
  yearItems: CalendarYearPanelItem[];
  pickerColumns: CalendarPickerOption[][];
  pickerIndices: number[];
  rootProps: {
    id: string;
  };
  selectDate: (iso: string) => void;
  selectMonth: (month: number) => void;
  selectYear: (year: number) => void;
  prevMonth: () => void;
  nextMonth: () => void;
  prevYear: () => void;
  nextYear: () => void;
  cycleView: () => void;
  setView: (view: CalendarView) => void;
  setValue: (value: CalendarValueInput) => void;
  clearValue: () => void;
  resetValue: () => void;
  goToDate: (date: CalendarDateInput) => void;
  goToToday: () => void;
  setRangePhase: (phase: CalendarRangePhase) => void;
  handleSwiperChange: (current: number, source: string) => void;
  handleSwiperAnimationFinish: (current: number) => void;
  handlePickerChange: (indices: number[]) => void;
}
