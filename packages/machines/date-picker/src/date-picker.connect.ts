import { dom } from "./date-picker.dom";
import type {
  CalendarChangeDetails,
  CalendarSelectDetails,
  CalendarValueInput,
  DatePickerApi,
  DatePickerService,
} from "./date-picker.types";

export function connectDatePicker(service: DatePickerService): DatePickerApi {
  const { state, send, context, computed, scope } = service;

  const currentState = state.get();
  const open = computed("isOpen");
  const visible = computed("isVisible");
  const value = context.get("value");
  const draftValue = context.get("draftValue");
  const calendarValue = computed("calendarValue");
  const changeDetails = computed("changeDetails");
  const hasValue = computed("hasValue");
  const confirmable = computed("isConfirmable");
  const canConfirm = computed("canConfirm");
  const disabled = computed("isDisabled");
  const readOnly = computed("isReadOnly");
  const invalid = computed("isInvalid");
  const isClearable = computed("isClearable");

  return {
    state: currentState,
    open,
    visible,
    value,
    draftValue,
    calendarValue,
    dates: changeDetails.dates,
    hasValue,
    complete: changeDetails.complete,
    confirmable,
    canConfirm,
    disabled,
    readOnly,
    invalid,
    isClearable,

    rootProps: {
      id: dom.getRootId(scope),
    },

    triggerProps: {
      id: dom.getTriggerId(scope),
    },

    openPicker() {
      send({ type: "OPEN" });
    },

    closePicker() {
      send({ type: "CLOSE" });
    },

    toggle() {
      send({ type: "TOGGLE" });
    },

    setOpen(nextOpen: boolean) {
      send({ type: nextOpen ? "OPEN" : "CLOSE" });
    },

    setValue(nextVal: CalendarValueInput) {
      send({ type: "SET_VALUE", value: nextVal });
    },

    clearValue() {
      send({ type: "CLEAR_VALUE" });
    },

    resetValue() {
      send({ type: "RESET_VALUE" });
    },

    confirm() {
      send({ type: "CONFIRM" });
    },

    cancel(trigger?: string) {
      send({ type: "CANCEL", trigger });
    },

    handleBackdropTap() {
      send({ type: "BACKDROP.TAP" });
    },

    handleCalendarChange(details: CalendarChangeDetails) {
      send({ type: "CALENDAR.CHANGE", details });
    },

    handleCalendarSelect(details: CalendarSelectDetails) {
      send({ type: "CALENDAR.SELECT", details });
    },
  };
}
