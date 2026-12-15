import type {
  AnatomyPartName,
  ComponentUI,
  ResolvedUI,
} from "@code-id-labs/anatomy";
import type {
  CalendarChangeDetails,
  CalendarDateInput,
  CalendarDateMeta,
  CalendarFormatterInput,
  CalendarGranularity,
  CalendarLabels,
  CalendarMonthChangeDetails,
  CalendarNavigation,
  CalendarOutsideDays,
  CalendarRangeErrorDetails,
  CalendarRangeValue,
  CalendarSelectDetails,
  CalendarSelectionMode,
  CalendarSize,
  CalendarSwipeDirection,
  CalendarUI,
  CalendarValue,
  CalendarValueInput,
  CalendarVariant,
  CalendarViewChangeDetails,
} from "@code-id-labs/calendar";
import type { Machine, MachineSchema, PropFn, Service } from "@code-id-labs/core";
import type {
  BoundFormField,
  FormHostContext,
  FormRule,
  FormValidateOn,
} from "@code-id-labs/form";
import type { PopoverContentConfig } from "@code-id-labs/popover";
import type { MiniAppComponent } from "@code-id-labs/utils";
import type { anatomy } from "./date-picker.anatomy";

export type {
  CalendarChangeDetails,
  CalendarDateInput,
  CalendarDateMeta,
  CalendarFormatterInput,
  CalendarGranularity,
  CalendarLabels,
  CalendarMonthChangeDetails,
  CalendarNavigation,
  CalendarOutsideDays,
  CalendarRangeErrorDetails,
  CalendarRangeValue,
  CalendarSelectDetails,
  CalendarSelectionMode,
  CalendarSize,
  CalendarSwipeDirection,
  CalendarUI,
  CalendarValue,
  CalendarValueInput,
  CalendarVariant,
  CalendarViewChangeDetails,
};

export type DatePickerState = "closed" | "open" | "closing";
export type DatePickerTag = "closed" | "open" | "closing";

export type DatePickerMode = "sheet" | "popover" | "native";
export type DatePickerVariant = "outline" | "soft" | "subtle" | "ghost" | "none";
export type DatePickerColor =
  | "primary"
  | "secondary"
  | "neutral"
  | "danger"
  | "success"
  | "warning"
  | "info"
  | (string & {});
export type DatePickerSize = "xs" | "sm" | "md" | "lg" | "xl";

export type DatePickerAnatomyPart = AnatomyPartName<typeof anatomy>;
export type DatePickerUI = ComponentUI<typeof anatomy> & {
  popover?: Record<string, string> | undefined;
};
export type DatePickerResolvedUI = ResolvedUI<typeof anatomy>;

export interface DatePickerContentConfig extends PopoverContentConfig {}

export interface DatePickerOpenChangeDetails {
  open: boolean;
}

export interface DatePickerCancelDetails {
  trigger: string;
}

export interface DatePickerProps {
  id?: string | undefined;
  value?: CalendarValueInput;
  defaultValue?: CalendarValueInput;
  open?: boolean | null | undefined;
  defaultOpen?: boolean | undefined;
  mode?: DatePickerMode | undefined;
  selectionMode?: CalendarSelectionMode | undefined;
  granularity?: CalendarGranularity | undefined;
  confirmable?: boolean | null | undefined;
  closeOnSelect?: boolean | null | undefined;
  closeOnBackdropClick?: boolean | undefined;
  clearable?: boolean | undefined;
  minDate?: CalendarDateInput;
  maxDate?: CalendarDateInput;
  today?: CalendarDateInput;
  calendarPlaceholder?: CalendarDateInput;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  invalid?: boolean | null | undefined;
  fieldDisabled?: boolean | undefined;
  name?: string | undefined;
  form?: string | undefined;
  rules?: FormRule[] | undefined;
  validateOn?: FormValidateOn | null | undefined;
  duration?: number | undefined;
  component?: MiniAppComponent | undefined;
  formContext?: FormHostContext | null | undefined;
  onChange?: ((details: CalendarChangeDetails) => void) | undefined;
  onSelect?: ((details: CalendarSelectDetails) => void) | undefined;
  onOpenChange?: ((details: DatePickerOpenChangeDetails) => void) | undefined;
  onExitComplete?: (() => void) | undefined;
  onConfirm?: ((details: CalendarChangeDetails) => void) | undefined;
  onCancel?: ((details: DatePickerCancelDetails) => void) | undefined;
  onClear?: ((details: Record<string, never>) => void) | undefined;
}

export interface DatePickerResolvedProps {
  id?: string | undefined;
  value: CalendarValueInput;
  defaultValue: CalendarValueInput;
  open: boolean | null;
  defaultOpen: boolean;
  mode: DatePickerMode;
  selectionMode: CalendarSelectionMode;
  granularity: CalendarGranularity;
  confirmable: boolean | null;
  closeOnSelect: boolean | null;
  closeOnBackdropClick: boolean;
  clearable: boolean;
  minDate: CalendarDateInput;
  maxDate: CalendarDateInput;
  today: CalendarDateInput;
  calendarPlaceholder: CalendarDateInput;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  invalid: boolean | null;
  fieldDisabled: boolean;
  name: string;
  form: string;
  rules: FormRule[];
  validateOn: FormValidateOn | null;
  duration: number;
  component?: MiniAppComponent | undefined;
  formContext?: FormHostContext | null | undefined;
  onChange?: ((details: CalendarChangeDetails) => void) | undefined;
  onSelect?: ((details: CalendarSelectDetails) => void) | undefined;
  onOpenChange?: ((details: DatePickerOpenChangeDetails) => void) | undefined;
  onExitComplete?: (() => void) | undefined;
  onConfirm?: ((details: CalendarChangeDetails) => void) | undefined;
  onCancel?: ((details: DatePickerCancelDetails) => void) | undefined;
  onClear?: ((details: Record<string, never>) => void) | undefined;
}

export interface DatePickerContext {
  value: CalendarValue;
  draftValue: CalendarValue;
  invalid: boolean;
}

export type DatePickerEvent =
  | { type: "OPEN" }
  | { type: "CLOSE" }
  | { type: "TOGGLE" }
  | { type: "BACKDROP.TAP" }
  | { type: "ANIMATION_END" }
  | { type: "CALENDAR.CHANGE"; details: CalendarChangeDetails }
  | { type: "CALENDAR.SELECT"; details: CalendarSelectDetails }
  | { type: "CONFIRM" }
  | { type: "CANCEL"; trigger?: string | undefined }
  | { type: "SET_VALUE"; value: CalendarValueInput }
  | { type: "CLEAR_VALUE" }
  | { type: "RESET_VALUE" };

export interface DatePickerSchema extends MachineSchema {
  props: DatePickerResolvedProps;
  context: DatePickerContext;
  event: DatePickerEvent;
  state: DatePickerState;
  tag: DatePickerTag;
  refs: {
    initialValue: CalendarValue;
    formField: BoundFormField | undefined;
  };
  computed: {
    formDisabled: boolean;
    formReadOnly: boolean;
    fieldDisabled: boolean;
    isInvalid: boolean;
    isDisabled: boolean;
    isReadOnly: boolean;
    isInteractive: boolean;
    isOpen: boolean;
    isVisible: boolean;
    isConfirmable: boolean;
    changeDetails: CalendarChangeDetails;
    hasValue: boolean;
    isComplete: boolean;
    calendarValue: CalendarValue;
    canConfirm: boolean;
    isClearable: boolean;
  };
  action: string;
  guard: string;
  effect: string;
}

export type DatePickerService = Service<DatePickerSchema>;
export type DatePickerMachine = Machine<DatePickerSchema>;
export type DatePickerPropGetter = PropFn<DatePickerSchema>;

export interface DatePickerApi {
  state: DatePickerState;
  open: boolean;
  visible: boolean;
  value: CalendarValue;
  draftValue: CalendarValue;
  calendarValue: CalendarValue;
  dates: string[];
  hasValue: boolean;
  complete: boolean;
  confirmable: boolean;
  canConfirm: boolean;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  isClearable: boolean;
  rootProps: {
    id: string;
  };
  triggerProps: {
    id: string;
  };
  openPicker: () => void;
  closePicker: () => void;
  toggle: () => void;
  setOpen: (open: boolean) => void;
  setValue: (value: CalendarValueInput) => void;
  clearValue: () => void;
  resetValue: () => void;
  confirm: () => void;
  cancel: (trigger?: string) => void;
  handleBackdropTap: () => void;
  handleCalendarChange: (details: CalendarChangeDetails) => void;
  handleCalendarSelect: (details: CalendarSelectDetails) => void;
}
