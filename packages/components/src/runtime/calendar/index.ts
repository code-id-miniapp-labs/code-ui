import type { MiniAppEventLike } from "@code-id-labs/utils";
import { computedBehavior, createComponentOptions } from "../_shared/base";
import {
  createMachineBehavior,
  createProperties,
  getApi,
} from "../_shared/machine";
import { createAppThemeBehavior } from "@code-id-labs/miniapp/behaviors/theme";
import {
  calendarMachine,
  connectCalendar,
  defaultCalendarProps,
  formatCalendarHeading,
  getDecadeStart,
  pad2,
  resolveCalendarLabels,
  resolveCellSelectionState,
  type CalendarColor,
  type CalendarDateMeta,
  type CalendarFormatterInput,
  type CalendarLabels,
  type CalendarMonthSlide,
  type CalendarRangePhase,
  type CalendarRangeValue,
  type CalendarSelectionMode,
  type CalendarSize,
  type CalendarVariant,
} from "@code-id-labs/calendar";
import themeConfig from "virtual:cui/theme/calendar";
import { resolveSlots } from "../../utils/ui";
import { tv } from "../../utils/variants";

const calendarTheme = tv(themeConfig);

const EMPTY_CELL_META: Record<string, never> = {};
const EMPTY_LIST: readonly never[] = [];
const EMPTY_RANGE_DISPLAY = { startText: "", endText: "" };

const ROW_HEIGHT_BY_SIZE: Record<CalendarSize, number> = {
  xs: 36,
  sm: 40,
  md: 44,
  lg: 48,
  xl: 56,
};

function resolveTextColorClass(color?: CalendarColor | "muted"): string {
  if (!color) return "";
  if (color === "muted") return "text-muted";
  if (color === "neutral") return "text-highlighted";
  return `text-${color}`;
}

function resolveDotColorClass(dot?: boolean | CalendarColor): string {
  if (!dot || dot === true) return "";
  if (dot === "neutral") return "bg-inverted";
  return `bg-${dot}`;
}

const calendarBehavior = createMachineBehavior({
  machine: calendarMachine,
  connect: connectCalendar,
  key: "calendar",
  exportApi: true,
  exportApiKeys: [
    "view",
    "value",
    "viewYear",
    "viewMonth",
    "yearPageStart",
    "yearPageEnd",
    "disabled",
    "readOnly",
    "todayIso",
    "selectDate",
    "selectMonth",
    "selectYear",
    "prevMonth",
    "nextMonth",
    "prevYear",
    "nextYear",
    "cycleView",
    "setView",
    "setValue",
    "clearValue",
    "resetValue",
    "goToDate",
    "goToToday",
    "setRangePhase",
  ],
});

const appThemeBehavior =
  typeof Behavior !== "undefined" ? createAppThemeBehavior() : ({} as any);

Component(
  createComponentOptions({
    behaviors: [appThemeBehavior, calendarBehavior, computedBehavior],

    slots: {
      header: false,
      heading: false,
      headerExtra: false,
      footer: false,
      prevMonthIcon: false,
      nextMonthIcon: false,
      prevYearIcon: false,
      nextYearIcon: false,
    },

    properties: createProperties(defaultCalendarProps, {
      color: {
        type: String,
        value: "primary",
      },
      variant: {
        type: String,
        value: "solid",
      },
      size: {
        type: String,
        value: "md",
      },
      swipeDirection: {
        type: String,
        value: "vertical",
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
      dayFormatter: {
        type: null,
        value: null,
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
      prevMonthIcon: {
        type: String,
        value: "chevronLeft",
      },
      nextMonthIcon: {
        type: String,
        value: "chevronRight",
      },
      prevYearIcon: {
        type: String,
        value: "chevronsLeft",
      },
      nextYearIcon: {
        type: String,
        value: "chevronsRight",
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
      resolvedSize(): CalendarSize {
        return (this.data.size || "md") as CalendarSize;
      },

      resolvedLabels() {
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

      resolvedMonthNames(): string[] {
        return this.data.resolvedLabels.months;
      },

      resolvedShortMonthNames(): string[] {
        return this.data.resolvedLabels.shortMonths;
      },

      resolvedWeekdays(): string[] {
        return this.data.resolvedLabels.weekdays;
      },

      resolvedRangeStartTitle(): string {
        return this.data.resolvedLabels.rangeStartTitle;
      },

      resolvedRangeEndTitle(): string {
        return this.data.resolvedLabels.rangeEndTitle;
      },

      headingText(): string {
        const api = this.data.calendar;
        const view = api?.view ?? "day";
        const year = api?.viewYear ?? 2026;
        const month = api?.viewMonth ?? 1;
        if (view === "year") {
          const start = api?.yearPageStart ?? getDecadeStart(year);
          return `${start} - ${start + 11}`;
        }
        if (view === "month") {
          return String(year);
        }
        const names = this.data.resolvedMonthNames as string[];
        const monthLabel = names[month - 1] ?? pad2(month);
        return formatCalendarHeading(
          monthLabel,
          year,
          this.data.resolvedLabels.headingFormat,
        );
      },

      hasSubtext(): boolean {
        return Boolean(
          this.data.dates ||
            typeof this.data.dayFormatter === "function" ||
            this.data.todayText ||
            this.data.rangeStartLabel ||
            this.data.rangeEndLabel ||
            this.data.rangeSameDayLabel,
        );
      },

      resolvedGridHeight(): number {
        if (this.data.navigation !== "swiper") return 0;
        const explicit = Number(this.data.gridHeight);
        if (Number.isFinite(explicit) && explicit > 0) return explicit;
        const size = this.data.resolvedSize as CalendarSize;
        const baseRow = this.data.hasSubtext
          ? Math.max(56, ROW_HEIGHT_BY_SIZE[size] ?? 44)
          : (ROW_HEIGHT_BY_SIZE[size] ?? 44);
        const firstSlide = this.data.calendar?.slides?.[0];
        const cellCount = firstSlide?.days?.length ?? 42;
        const rows = Math.max(4, Math.ceil(cellCount / 7));
        return rows * baseRow;
      },

      resolvedOutsideDays(): string {
        return this.data.navigation === "scroll"
          ? "hide"
          : (this.data.outsideDays ?? "show");
      },

      slideTitles(): string[] {
        if (this.data.navigation !== "scroll") {
          return EMPTY_LIST as unknown as string[];
        }
        const rawSlides = (this.data.calendar?.slides ??
          EMPTY_LIST) as CalendarMonthSlide[];
        if (rawSlides.length === 0) {
          return EMPTY_LIST as unknown as string[];
        }
        const names = this.data.resolvedMonthNames as string[];
        const fmt = this.data.resolvedLabels.headingFormat;
        return rawSlides.map((slide) =>
          formatCalendarHeading(
            names[slide.month - 1] ?? pad2(slide.month),
            slide.year,
            fmt,
          ),
        );
      },

      cellMeta(): Record<
        string,
        {
          t?: string;
          b?: string;
          tc?: string;
          bc?: string;
          dc?: string;
          dot?: boolean;
          c?: string;
        }
      > {
        const datesMap = (this.data.dates ?? null) as Record<
          string,
          CalendarDateMeta
        > | null;
        const formatter =
          typeof this.data.dayFormatter === "function"
            ? (this.data.dayFormatter as (
                cell: CalendarFormatterInput,
              ) => Partial<CalendarDateMeta> | void)
            : null;
        const showToday = this.data.showToday !== false;
        const todayText = String(this.data.todayText ?? "");
        const todayIso = this.data.calendar?.todayIso ?? "";

        if (!datesMap && !formatter && (!showToday || !todayText || !todayIso)) {
          return EMPTY_CELL_META;
        }

        const out: Record<
          string,
          {
            t?: string;
            b?: string;
            tc?: string;
            bc?: string;
            dc?: string;
            dot?: boolean;
            c?: string;
          }
        > = {};

        const applyMeta = (
          iso: string,
          meta: Partial<CalendarDateMeta> | undefined,
          isToday: boolean,
        ) => {
          const topText =
            meta?.topText ?? (showToday && isToday && todayText ? todayText : "");
          const bottomText = meta?.bottomText ?? "";
          const dot = meta?.dot ?? false;
          const extraClass = meta?.className ?? "";
          if (!topText && !bottomText && !dot && !extraClass) return;

          const entry: {
            t?: string;
            b?: string;
            tc?: string;
            bc?: string;
            dc?: string;
            dot?: boolean;
            c?: string;
          } = {};
          if (topText) {
            entry.t = topText;
            const tc = resolveTextColorClass(meta?.topColor);
            if (tc) entry.tc = tc;
          }
          if (bottomText) {
            entry.b = bottomText;
            const bc = resolveTextColorClass(meta?.bottomColor);
            if (bc) entry.bc = bc;
          }
          if (dot) {
            entry.dot = true;
            const dc = resolveDotColorClass(dot);
            if (dc) entry.dc = dc;
          }
          if (extraClass) entry.c = extraClass;
          out[iso] = entry;
        };

        if (formatter) {
          const api = this.data.calendar;
          const rawSlides = (api?.slides ?? EMPTY_LIST) as CalendarMonthSlide[];
          const currentVal = api?.value ?? null;
          const selMode = (this.data.selectionMode || "single") as CalendarSelectionMode;
          for (let s = 0; s < rawSlides.length; s++) {
            const days = rawSlides[s]?.days ?? [];
            for (let i = 0; i < days.length; i++) {
              const cell = days[i];
              if (!cell) continue;
              const mapMeta = datesMap?.[cell.iso];
              const fmtMeta = formatter({
                iso: cell.iso,
                year: Number(cell.iso.slice(0, 4)),
                month: Number(cell.iso.slice(5, 7)),
                day: cell.day,
                selState: resolveCellSelectionState(
                  cell.iso,
                  currentVal,
                  selMode,
                ),
                today: Boolean(cell.today),
                outside: Boolean(cell.outside),
                disabled: Boolean(cell.disabled),
                unavailable: Boolean(cell.unavailable),
              });
              const merged: Partial<CalendarDateMeta> | undefined = fmtMeta
                ? { ...mapMeta, ...fmtMeta }
                : mapMeta;
              applyMeta(cell.iso, merged, Boolean(cell.today));
            }
          }
          return out;
        }

        if (datesMap) {
          for (const iso in datesMap) {
            if (Object.prototype.hasOwnProperty.call(datesMap, iso)) {
              applyMeta(iso, datesMap[iso], iso === todayIso);
            }
          }
        }
        if (showToday && todayText && todayIso && !out[todayIso]) {
          applyMeta(todayIso, undefined, true);
        }
        return out;
      },

      resolvedMonthItems() {
        const api = this.data.calendar;
        const items = api?.monthItems;
        if (!items || items.length === 0) return EMPTY_LIST;
        const shortNames = this.data.resolvedShortMonthNames as string[];
        return items.map((item: any) => ({
          month: item.month,
          iso: item.iso,
          label: shortNames[item.month - 1] ?? pad2(item.month),
          selected: item.selected,
          current: item.current,
          disabled: item.disabled,
        }));
      },

      nativeRangeDisplay(): { startText: string; endText: string } {
        if (this.data.mode !== "native" || this.data.selectionMode !== "range") {
          return EMPTY_RANGE_DISPLAY;
        }
        const val = this.data.calendar?.value;
        const range =
          val && typeof val === "object" && !Array.isArray(val)
            ? (val as CalendarRangeValue)
            : null;
        const empty = this.data.resolvedLabels.selectPlaceholder;
        return {
          startText: range?.start || empty,
          endText: range?.end || empty,
        };
      },

      resolvedPickerColumns() {
        if (this.data.mode !== "native") return EMPTY_LIST;
        const api = this.data.calendar;
        const cols = api?.pickerColumns;
        if (!cols || cols.length === 0) return EMPTY_LIST;
        const shortNames = this.data.resolvedShortMonthNames as string[];
        const granularity = this.data.granularity ?? "day";
        return cols.map((col: any[], colIdx: number) => {
          if (colIdx === 1 && granularity !== "year") {
            return col.map((opt) => ({
              value: opt.value,
              label: shortNames[opt.value - 1] ?? opt.label,
              disabled: opt.disabled,
            }));
          }
          return col;
        });
      },

      pickerViewHeight(): number {
        if (this.data.mode !== "native") return 0;
        const h = Number(this.data.itemHeight);
        return Math.max(120, (Number.isFinite(h) && h > 0 ? h : 44) * 5);
      },

      pickerMaskStyle(): string {
        if (this.data.mode !== "native") return "";
        const stop =
          this.data.themeMode === "dark" ? "24, 24, 27" : "255, 255, 255";
        return `background-image: linear-gradient(180deg, rgba(${stop}, 0.94), rgba(${stop}, 0.45)), linear-gradient(0deg, rgba(${stop}, 0.94), rgba(${stop}, 0.45));`;
      },

      pickerIndicatorStyle(): string {
        if (this.data.mode !== "native") return "";
        const h = Number(this.data.itemHeight);
        const height = Number.isFinite(h) && h > 0 ? h : 44;
        const borderColor =
          this.data.themeMode === "dark"
            ? "rgba(255, 255, 255, 0.12)"
            : "rgba(0, 0, 0, 0.08)";
        return `height: ${height}px; border-top: 1px solid ${borderColor}; border-bottom: 1px solid ${borderColor}; box-sizing: border-box;`;
      },

      classes() {
        const themeFns = calendarTheme({
          color: (this.data.color || "primary") as CalendarColor,
          variant: (this.data.variant || "solid") as CalendarVariant,
          size: this.data.resolvedSize,
          disabled: Boolean(this.data.disabled),
          subtext: Boolean(this.data.hasSubtext),
        });
        return resolveSlots(themeFns, this.data.ui, this.data.className);
      },
    },

    methods: {
      handleDayTap(e: MiniAppEventLike) {
        const iso = e?.currentTarget?.dataset?.iso;
        if (typeof iso === "string" && iso) {
          getApi(this, "calendar")?.selectDate?.(iso);
        }
      },

      handleMonthTap(e: MiniAppEventLike) {
        const month = Number(e?.currentTarget?.dataset?.month);
        if (Number.isFinite(month) && month >= 1 && month <= 12) {
          getApi(this, "calendar")?.selectMonth?.(month);
        }
      },

      handleYearTap(e: MiniAppEventLike) {
        const year = Number(e?.currentTarget?.dataset?.year);
        if (Number.isFinite(year) && year > 0) {
          getApi(this, "calendar")?.selectYear?.(year);
        }
      },

      handlePrevMonth() {
        getApi(this, "calendar")?.prevMonth?.();
      },

      handleNextMonth() {
        getApi(this, "calendar")?.nextMonth?.();
      },

      handlePrevYear() {
        getApi(this, "calendar")?.prevYear?.();
      },

      handleNextYear() {
        getApi(this, "calendar")?.nextYear?.();
      },

      handleHeadingTap() {
        if (this.data.viewControl !== false) {
          getApi(this, "calendar")?.cycleView?.();
        }
      },

      handleSwiperChange(e: MiniAppEventLike<{ current?: number; source?: string }>) {
        const current = Number(e?.detail?.current);
        const source = String(e?.detail?.source ?? "");
        if (Number.isFinite(current)) {
          getApi(this, "calendar")?.handleSwiperChange?.(current, source);
        }
      },

      handleSwiperAnimationFinish(e: MiniAppEventLike<{ current?: number }>) {
        const current = Number(e?.detail?.current);
        if (Number.isFinite(current)) {
          getApi(this, "calendar")?.handleSwiperAnimationFinish?.(current);
        }
      },

      handlePickerChange(e: MiniAppEventLike<{ value?: number[] }>) {
        const val = e?.detail?.value;
        if (!Array.isArray(val)) return;
        const incoming = val.map(Number);
        const prev = this.data.calendar?.pickerIndices;
        getApi(this, "calendar")?.handlePickerChange?.(incoming);
        const next = getApi(this, "calendar")?.pickerIndices;
        if (!Array.isArray(next)) return;

        // When the machine clamps/rejects a disabled year, month, or boundary day back to
        // the exact same indices, diffSnapshot skips setData — re-sync the native picker wheel.
        const unchanged =
          Array.isArray(prev) &&
          prev.length === next.length &&
          prev.every((n: number, i: number) => n === next[i]);
        const rejected =
          incoming.length !== next.length ||
          next.some((n: number, i: number) => n !== incoming[i]);
        if (unchanged && rejected) {
          this.setData({ "calendar.pickerIndices": [...next] });
        }
      },

      handleRangePhaseTap(e: MiniAppEventLike) {
        const phase = e?.currentTarget?.dataset?.phase;
        if (phase === "start" || phase === "end") {
          getApi(this, "calendar")?.setRangePhase?.(phase as CalendarRangePhase);
        }
      },

      handlePickerStart() {
        this.triggerEvent("pickstart");
      },

      handlePickerEnd() {
        this.triggerEvent("pickend");
      },
    },
  }),
);
