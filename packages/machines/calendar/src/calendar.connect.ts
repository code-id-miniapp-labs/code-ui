import type { CalendarDateInput } from "./calendar.date";
import { dom } from "./calendar.dom";
import type {
  CalendarApi,
  CalendarRangePhase,
  CalendarService,
  CalendarValueInput,
  CalendarView,
} from "./calendar.types";

export function connectCalendar(service: CalendarService): CalendarApi {
  const { state, send, context, computed, scope } = service;

  const currentView = state.get() as CalendarView;
  const viewDate = context.get("viewDate");
  const yearPageStart = context.get("yearPageStart");
  const nativePicker = computed("nativePicker");
  const selection = computed("selection");

  return {
    state: currentView,
    view: currentView,
    value: context.get("value"),
    selStart: selection.selStart,
    selEnd: selection.selEnd,
    selKey: selection.selKey,
    selMap: selection.selMap,
    viewYear: viewDate.year,
    viewMonth: viewDate.month,
    yearPageStart,
    yearPageEnd: yearPageStart + 11,
    swiperIndex: context.get("swiperIndex"),
    scrollIntoViewId: context.get("scrollIntoViewId"),
    rangePhase: context.get("rangePhase"),
    canGoPrev: computed("canGoPrev"),
    canGoNext: computed("canGoNext"),
    canGoPrevYear: computed("canGoPrevYear"),
    canGoNextYear: computed("canGoNextYear"),
    disabled: computed("isDisabled"),
    readOnly: computed("isReadOnly"),
    todayIso: computed("todayIso"),
    slides: computed("slides"),
    monthItems: computed("monthItems"),
    yearItems: computed("yearItems"),
    pickerColumns: nativePicker.columns,
    pickerIndices: nativePicker.indices,
    rootProps: {
      id: dom.getRootId(scope),
    },

    selectDate(iso: string) {
      send({ type: "SELECT_DATE", iso });
    },
    selectMonth(month: number) {
      send({ type: "SELECT_MONTH", month });
    },
    selectYear(year: number) {
      send({ type: "SELECT_YEAR", year });
    },
    prevMonth() {
      send({ type: "PREV_MONTH" });
    },
    nextMonth() {
      send({ type: "NEXT_MONTH" });
    },
    prevYear() {
      send({ type: "PREV_YEAR" });
    },
    nextYear() {
      send({ type: "NEXT_YEAR" });
    },
    cycleView() {
      send({ type: "CYCLE_VIEW" });
    },
    setView(view: CalendarView) {
      send({ type: "SET_VIEW", view });
    },
    setValue(value: CalendarValueInput) {
      send({ type: "SET_VALUE", value });
    },
    clearValue() {
      send({ type: "CLEAR_VALUE" });
    },
    resetValue() {
      send({ type: "RESET_VALUE" });
    },
    goToDate(date: CalendarDateInput) {
      send({ type: "GO_TO_DATE", date });
    },
    goToToday() {
      send({ type: "GO_TO_TODAY" });
    },
    setRangePhase(phase: CalendarRangePhase) {
      send({ type: "SET_RANGE_PHASE", phase });
    },
    handleSwiperChange(index: number, source: string) {
      send({ type: "SWIPER_CHANGE", index, source });
    },
    handleSwiperAnimationFinish(index: number) {
      send({ type: "SWIPER_ANIMATION_FINISH", index });
    },
    handlePickerChange(indices: number[]) {
      send({ type: "NATIVE_PICKER_CHANGE", indices });
    },
  };
}
