import type { MiniAppEventLike } from "@code-id-labs/utils";
import { computedBehavior, createComponentOptions } from "../_shared/base";
import {
  createMachineBehavior,
  createProperties,
  getApi,
} from "../_shared/machine";
import { withFormField } from "@code-id-labs/miniapp/behaviors/form";
import { withPresence } from "@code-id-labs/miniapp/behaviors/presence";
import { createAppThemeBehavior } from "@code-id-labs/miniapp/behaviors/theme";
import {
  DEFAULT_RESOLVED_CALENDAR_LABELS,
  resolveCalendarLabels,
  type CalendarChangeDetails,
  type CalendarLabels,
  type CalendarSelectDetails,
  type CalendarSize,
} from "@code-id-labs/calendar";
import {
  connectDatePicker,
  datePickerMachine,
  defaultDatePickerProps,
  formatDatePickerDisplay,
  type DatePickerColor,
  type DatePickerContentConfig,
  type DatePickerSize,
  type DatePickerVariant,
} from "@code-id-labs/date-picker";
import themeConfig from "virtual:cui/theme/date-picker";
import { useComponentIcons } from "../../utils/component-icons";
import { resolveSlots } from "../../utils/ui";
import { tv } from "../../utils/variants";

const datePickerTheme = tv(themeConfig);

const EMPTY_UI: Record<string, string> = {};
const DEFAULT_POPOVER_CONFIG: Required<DatePickerContentConfig> = {
  block: true,
  side: "bottom",
  align: "start",
  sideOffset: 4,
  alignOffset: 0,
  collisionPadding: 8,
  avoidCollisions: true,
  matchTriggerWidth: false,
  maxHeight: 420,
};

interface DatePickerClassesCacheEntry {
  key: string;
  ui: unknown;
  className: string;
  value: Record<string, string>;
}

const classesCache = new WeakMap<object, DatePickerClassesCacheEntry>();

const datePickerBehavior = createMachineBehavior({
  machine: datePickerMachine,
  connect: connectDatePicker,
  key: "datePicker",
  omitDataKeys: ["draftValue"],
  syncProps: ["rules", "validateOn"],
  plugins: [withFormField(), withPresence({ key: "presence" })],
  exportApi: true,
  exportApiKeys: [
    "open",
    "visible",
    "value",
    "dates",
    "hasValue",
    "complete",
    "disabled",
    "readOnly",
    "invalid",
    "openPicker",
    "closePicker",
    "toggle",
    "setOpen",
    "setValue",
    "clearValue",
    "resetValue",
    "confirm",
    "cancel",
  ],
});

const appThemeBehavior =
  typeof Behavior !== "undefined" ? createAppThemeBehavior() : ({} as any);

function resolveButtonText(raw: unknown, fallback: string): string {
  if (raw === false || raw === null || raw === "") return "";
  if (raw === true || raw === undefined) return fallback;
  return String(raw);
}

Component(
  createComponentOptions({
    behaviors: [appThemeBehavior, datePickerBehavior, computedBehavior],

    slots: {
      trigger: false,
      leading: false,
      value: false,
      trailing: false,
      loadingIcon: false,
      header: false,
      headerExtra: false,
      footer: false,
    },

    properties: createProperties(defaultDatePickerProps, {
      rules: {
        type: Array,
        value: [],
      },
      validateOn: {
        type: null,
        value: null,
      },
      variant: {
        type: String,
        value: "outline",
      },
      color: {
        type: String,
        value: "primary",
      },
      size: {
        type: String,
        value: "",
      },
      highlight: {
        type: Boolean,
        value: false,
      },
      placeholder: {
        type: String,
        value: "",
      },
      displayFormat: {
        type: String,
        value: "",
      },
      valueFormatter: {
        type: null,
        value: null,
      },
      rangeSeparator: {
        type: String,
        value: " – ",
      },
      multipleSeparator: {
        type: String,
        value: ", ",
      },
      maxDisplayDates: {
        type: Number,
        value: 2,
      },
      icon: {
        type: String,
        value: "",
      },
      leading: {
        type: Boolean,
        value: false,
      },
      leadingIcon: {
        type: String,
        value: "",
      },
      trailing: {
        type: Boolean,
        value: true,
      },
      trailingIcon: {
        type: String,
        value: "calendar",
      },
      clearIcon: {
        type: String,
        value: "close",
      },
      loading: {
        type: Boolean,
        value: false,
      },
      loadingIcon: {
        type: String,
        value: "loading",
      },
      title: {
        type: String,
        value: "",
      },
      header: {
        type: Boolean,
        value: true,
      },
      cancelBtn: {
        type: null,
        value: "Cancel",
      },
      confirmBtn: {
        type: null,
        value: "Confirm",
      },
      closeIcon: {
        type: String,
        value: "close",
      },
      portal: {
        type: null,
        value: null,
      },
      arrow: {
        type: Boolean,
        value: false,
      },
      content: {
        type: Object,
        value: {},
      },
      navigation: {
        type: String,
        value: "swiper",
      },
      swipeDirection: {
        type: String,
        value: "horizontal",
      },
      weekStartsOn: {
        type: Number,
        value: 0,
      },
      fixedWeeks: {
        type: Boolean,
        value: true,
      },
      outsideDays: {
        type: String,
        value: "show",
      },
      dates: {
        type: null,
        value: null,
      },
      disabledDates: {
        type: Array,
        value: [],
      },
      disabledWeekdays: {
        type: Array,
        value: [],
      },
      isDateDisabled: {
        type: null,
        value: null,
      },
      dayFormatter: {
        type: null,
        value: null,
      },
      minRange: {
        type: null,
        value: null,
      },
      maxRange: {
        type: null,
        value: null,
      },
      allowSameDay: {
        type: Boolean,
        value: true,
      },
      allowDisabledInRange: {
        type: Boolean,
        value: false,
      },
      maxSelect: {
        type: null,
        value: null,
      },
      numberOfMonths: {
        type: Number,
        value: 12,
      },
      viewControl: {
        type: Boolean,
        value: true,
      },
      monthControls: {
        type: Boolean,
        value: true,
      },
      yearControls: {
        type: Boolean,
        value: false,
      },
      showToday: {
        type: Boolean,
        value: true,
      },
      todayText: {
        type: String,
        value: "",
      },
      rangeStartLabel: {
        type: String,
        value: "",
      },
      rangeEndLabel: {
        type: String,
        value: "",
      },
      rangeSameDayLabel: {
        type: String,
        value: "",
      },
      rangeStartTitle: {
        type: String,
        value: "",
      },
      rangeEndTitle: {
        type: String,
        value: "",
      },
      labels: {
        type: null,
        value: null,
      },
      headingFormat: {
        type: String,
        value: "",
      },
      monthNames: {
        type: null,
        value: null,
      },
      shortMonthNames: {
        type: null,
        value: null,
      },
      weekdayLabels: {
        type: null,
        value: null,
      },
      itemHeight: {
        type: Number,
        value: 44,
      },
      gridHeight: {
        type: Number,
        value: 0,
      },
      scrollHeight: {
        type: Number,
        value: 360,
      },
      swiperDuration: {
        type: Number,
        value: 260,
      },
      calendarVariant: {
        type: String,
        value: "solid",
      },
      calendarSize: {
        type: String,
        value: "",
      },
      calendarUi: {
        type: Object,
        value: {},
      },
      ui: {
        type: Object,
        value: {},
      },
      className: {
        type: String,
        value: "",
      },
    }),

    computed: {
      resolvedSize(): DatePickerSize {
        return (this.data.size ||
          this.data.fieldSize ||
          "md") as DatePickerSize;
      },

      resolvedCalendarSize(): CalendarSize {
        if (this.data.calendarSize) {
          return this.data.calendarSize as CalendarSize;
        }
        if (this.data.mode === "popover" && !this.data.size && !this.data.fieldSize) {
          return "sm";
        }
        return this.data.resolvedSize as CalendarSize;
      },

      resolvedCalendarMode(): "default" | "native" {
        return this.data.mode === "native" ? "native" : "default";
      },

      resolvedPortal(): boolean {
        if (this.data.portal !== null && this.data.portal !== undefined) {
          return Boolean(this.data.portal);
        }
        return this.data.mode !== "popover";
      },

      resolvedLabels() {
        const fmt = this.data.displayFormat;
        if (!fmt || !fmt.includes("MMM")) {
          return DEFAULT_RESOLVED_CALENDAR_LABELS;
        }
        return resolveCalendarLabels({
          labels: this.data.labels as CalendarLabels | null | undefined,
          monthNames: this.data.monthNames,
          shortMonthNames: this.data.shortMonthNames,
          weekdayLabels: this.data.weekdayLabels,
          weekStartsOn: Number(this.data.weekStartsOn) || 0,
          headingFormat: this.data.headingFormat,
          rangeStartTitle: this.data.rangeStartTitle,
          rangeEndTitle: this.data.rangeEndTitle,
        });
      },

      displayLabel(): string {
        const api = this.data.datePicker;
        return formatDatePickerDisplay({
          value: api?.value ?? null,
          dates: api?.dates ?? [],
          selectionMode: this.data.selectionMode ?? "single",
          displayFormat: this.data.displayFormat,
          valueFormatter:
            typeof this.data.valueFormatter === "function"
              ? this.data.valueFormatter
              : null,
          rangeSeparator: this.data.rangeSeparator,
          multipleSeparator: this.data.multipleSeparator,
          maxDisplayDates: this.data.maxDisplayDates,
          labels: this.data.resolvedLabels,
        });
      },

      icons() {
        return useComponentIcons({
          icon: this.data.icon,
          leading: Boolean(this.data.leading),
          leadingIcon: this.data.leadingIcon,
          trailing: Boolean(this.data.trailing),
          trailingIcon: this.data.trailingIcon,
          defaultTrailingIcon: "calendar",
          loading: Boolean(this.data.loading),
          loadingIcon: this.data.loadingIcon,
          loadingPlacement: "trailing",
          slots: this.data.slots,
        });
      },

      popoverConfig(): Required<DatePickerContentConfig> {
        if (this.data.mode !== "popover") return DEFAULT_POPOVER_CONFIG;
        const cfg = this.data.content as
          | DatePickerContentConfig
          | null
          | undefined;
        if (!cfg || Object.keys(cfg).length === 0) {
          return DEFAULT_POPOVER_CONFIG;
        }
        return {
          block: cfg.block ?? true,
          side: cfg.side ?? "bottom",
          align: cfg.align ?? "start",
          sideOffset: cfg.sideOffset ?? 4,
          alignOffset: cfg.alignOffset ?? 0,
          collisionPadding: cfg.collisionPadding ?? 8,
          avoidCollisions: cfg.avoidCollisions ?? true,
          matchTriggerWidth: cfg.matchTriggerWidth ?? false,
          maxHeight: cfg.maxHeight ?? 420,
        };
      },

      popoverUi() {
        if (this.data.mode !== "popover") return EMPTY_UI;
        const ui = this.data.ui as
          | { content?: string; popover?: Record<string, string> }
          | undefined;
        const contentFn = datePickerTheme().content;
        const contentClass =
          typeof contentFn === "function"
            ? ui?.content
              ? contentFn({ class: ui.content })
              : contentFn()
            : ui?.content ?? "";
        return ui?.popover
          ? { content: contentClass, ...ui.popover }
          : { content: contentClass };
      },

      resolvedCancelBtn(): string {
        return resolveButtonText(this.data.cancelBtn, "Cancel");
      },

      resolvedConfirmBtn(): string {
        return resolveButtonText(this.data.confirmBtn, "Confirm");
      },

      sheetThemeStyle(): string {
        return this.data.themeCssVars || "";
      },

      classes() {
        const api = this.data.datePicker;
        const variant = (this.data.variant || "outline") as DatePickerVariant;
        const color = (this.data.color || "primary") as DatePickerColor;
        const size = this.data.resolvedSize;
        const open = Boolean(api?.open);
        const highlight = Boolean(this.data.highlight);
        const invalid = Boolean(api?.invalid);
        const disabled = Boolean(api?.disabled);
        const ui = this.data.ui;
        const className = this.data.className;

        const cacheKey = `${variant}|${color}|${size}|${open ? 1 : 0}|${highlight ? 1 : 0}|${invalid ? 1 : 0}|${disabled ? 1 : 0}`;
        const cached = classesCache.get(this);
        if (
          cached &&
          cached.key === cacheKey &&
          cached.ui === ui &&
          cached.className === className
        ) {
          return cached.value;
        }

        const themeFns = datePickerTheme({
          variant,
          color,
          size,
          open,
          highlight,
          invalid,
          disabled,
        });
        const resolved = resolveSlots(themeFns, ui, className);
        classesCache.set(this, {
          key: cacheKey,
          ui,
          className,
          value: resolved,
        });
        return resolved;
      },
    },

    methods: {
      noop() {},

      handleTriggerTap() {
        getApi(this, "datePicker")?.toggle?.();
      },

      handleClear() {
        getApi(this, "datePicker")?.clearValue?.();
      },

      handlePopoverOpenChange(e: MiniAppEventLike<{ open?: boolean }>) {
        if (e?.detail && e.detail.open === false) {
          getApi(this, "datePicker")?.closePicker?.();
        }
      },

      handleCalendarChange(e: MiniAppEventLike<CalendarChangeDetails>) {
        if (e?.detail) {
          getApi(this, "datePicker")?.handleCalendarChange?.(e.detail);
        }
      },

      handleCalendarSelect(e: MiniAppEventLike<CalendarSelectDetails>) {
        if (e?.detail) {
          getApi(this, "datePicker")?.handleCalendarSelect?.(e.detail);
        }
      },

      handleCalendarMonthChange(e: MiniAppEventLike) {
        this.triggerEvent("monthchange", e?.detail);
      },

      handleCalendarViewChange(e: MiniAppEventLike) {
        this.triggerEvent("viewchange", e?.detail);
      },

      handleCalendarRangeError(e: MiniAppEventLike) {
        this.triggerEvent("rangeerror", e?.detail);
      },

      handlePickerStart() {
        this.triggerEvent("pickstart");
      },

      handlePickerEnd() {
        this.triggerEvent("pickend");
      },

      handleConfirm() {
        getApi(this, "datePicker")?.confirm?.();
      },

      handleCancel() {
        getApi(this, "datePicker")?.cancel?.("cancel");
      },

      handleClose() {
        getApi(this, "datePicker")?.closePicker?.();
      },

      handleBackdropTap() {
        getApi(this, "datePicker")?.handleBackdropTap?.();
      },
    },
  }),
);
