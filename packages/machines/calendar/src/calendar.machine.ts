import { createMachine } from "@code-id-labs/core";
import { isEqual, isNotNull } from "@code-id-labs/utils";
import {
  addMonths,
  addYears,
  buildMonthDays,
  buildScrollMonths,
  clampIso,
  clampYearMonth,
  compareIso,
  compareYearMonth,
  daysInMonth,
  diffDays,
  eachDateInRange,
  formatIsoDate,
  formatIsoMonth,
  getDecadeStart,
  getTodayIso,
  pad2,
  pad4,
  parseIsoDate,
  toIsoDate,
  type CalendarYearMonth,
} from "./calendar.date";
import { dom } from "./calendar.dom";
import { defaultCalendarProps } from "./calendar.props";
import type {
  CalendarCellSelectionState,
  CalendarDayCell,
  CalendarMachine,
  CalendarMonthPanelItem,
  CalendarMonthSlide,
  CalendarNativePickerData,
  CalendarPickerOption,
  CalendarRangeErrorReason,
  CalendarRangeValue,
  CalendarSchema,
  CalendarValue,
  CalendarView,
  CalendarYearPanelItem,
} from "./calendar.types";
import {
  buildChangeDetails,
  checkDateDisabled,
  extractAnchorIso,
  formatByGranularity,
  isMonthWithinBounds,
  isYearWithinBounds,
  normalizeCalendarValue,
  parseYearMonth,
  type DateDisableRules,
} from "./calendar.utils";

const SHORT_MONTHS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function resolveCellSelectionState(
  key: string,
  value: CalendarValue,
  selectionMode: "single" | "multiple" | "range",
): CalendarCellSelectionState {
  if (!value) return "";
  if (selectionMode === "single") {
    return value === key ? "selected" : "";
  }
  if (selectionMode === "multiple") {
    return Array.isArray(value) && value.includes(key) ? "selected" : "";
  }
  const range =
    typeof value === "object" && !Array.isArray(value)
      ? (value as CalendarRangeValue)
      : null;
  if (!range?.start) return "";
  if (!range.end) {
    return key === range.start ? "start" : "";
  }
  if (key === range.start && key === range.end) return "start-end";
  if (key === range.start) return "start";
  if (key === range.end) return "end";
  if (compareIso(key, range.start) > 0 && compareIso(key, range.end) < 0) {
    return "middle";
  }
  return "";
}

function buildCellKey(
  iso: string,
  year: number,
  month: number,
  granularity: "day" | "month" | "year",
): string {
  if (granularity === "year") return pad4(year);
  if (granularity === "month") return formatIsoMonth(year, month);
  return iso;
}

function emitValueChange(
  nextValue: CalendarValue,
  prop: (k: any) => any,
) {
  const mode = prop("selectionMode") ?? "single";
  const granularity = prop("granularity") ?? "day";
  const details = buildChangeDetails(nextValue, mode, granularity);
  prop("onChange")?.(details);
}

function emitMonth(ym: CalendarYearMonth, prop: (k: any) => any) {
  prop("onMonthChange")?.({
    year: ym.year,
    month: ym.month,
    viewDate: formatIsoMonth(ym.year, ym.month),
  });
}

function emitRangeErr(
  reason: CalendarRangeErrorReason,
  date: string,
  prop: (k: any) => any,
) {
  prop("onRangeError")?.({
    reason,
    date,
    minRange: prop("minRange") ?? null,
    maxRange: prop("maxRange") ?? null,
    maxSelect: prop("maxSelect") ?? null,
  });
}

function resolveNativeSelectedIso(
  value: CalendarValue,
  selectionMode: "single" | "multiple" | "range",
  rangePhase: "start" | "end",
  viewDate: CalendarYearMonth,
  todayIso: string,
): string {
  if (selectionMode === "single" && typeof value === "string" && value) {
    const parsed = parseIsoDate(value);
    if (parsed) return formatIsoDate(parsed.year, parsed.month, parsed.day);
  } else if (selectionMode === "multiple" && Array.isArray(value) && value[0]) {
    const parsed = parseIsoDate(value[0]);
    if (parsed) return formatIsoDate(parsed.year, parsed.month, parsed.day);
  } else if (
    selectionMode === "range" &&
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
  ) {
    const r = value as CalendarRangeValue;
    const rawTarget = rangePhase === "end" ? (r.end ?? r.start) : r.start;
    if (rawTarget) {
      const parsed = parseIsoDate(rawTarget);
      if (parsed) return formatIsoDate(parsed.year, parsed.month, parsed.day);
    }
  }
  const todayParts = parseIsoDate(todayIso);
  if (
    todayParts?.year === viewDate.year &&
    todayParts.month === viewDate.month
  ) {
    return todayIso;
  }
  return formatIsoDate(viewDate.year, viewDate.month, 1);
}

export const calendarMachine: CalendarMachine = createMachine<CalendarSchema>({
  props: ({ props }) => ({
    ...defaultCalendarProps,
    ...props,
  }),

  initialState: ({ prop }) => {
    const granularity = prop("granularity") ?? "day";
    if (granularity === "year") return "year";
    if (granularity === "month") return "month";
    return "day";
  },

  refs: ({ prop }) => {
    const selectionMode = prop("selectionMode") ?? "single";
    const granularity = prop("granularity") ?? "day";
    const rawVal = prop("value");
    const rawDefault = prop("defaultValue");
    const initialValue = isNotNull(rawVal)
      ? normalizeCalendarValue(rawVal, selectionMode, granularity)
      : normalizeCalendarValue(rawDefault, selectionMode, granularity);

    return {
      initialValue,
      swiperSnapPending: false,
      slideCache: new Map<string, CalendarMonthSlide>(),
      slideCacheRulesKey: "",
      slideCacheDatesRef: null,
    };
  },

  context: ({ prop, bindable }) => {
    const todayIso = getTodayIso(prop("today"));
    const minIso = toIsoDate(prop("minDate"));
    const maxIso = toIsoDate(prop("maxDate"));
    const minYm = minIso ? parseYearMonth(minIso) : null;
    const maxYm = maxIso ? parseYearMonth(maxIso) : null;

    const selectionMode = prop("selectionMode") ?? "single";
    const granularity = prop("granularity") ?? "day";
    const rawVal = prop("value");
    const rawDefault = prop("defaultValue");
    const initialRef = isNotNull(rawVal)
      ? normalizeCalendarValue(rawVal, selectionMode, granularity)
      : normalizeCalendarValue(rawDefault, selectionMode, granularity);

    const initialPlaceholder = parseYearMonth(prop("placeholder")) ??
      parseYearMonth(prop("defaultPlaceholder")) ??
      parseYearMonth(extractAnchorIso(initialRef)) ??
      parseYearMonth(todayIso) ?? { year: 2026, month: 1 };
    const clampedInitYm = clampYearMonth(initialPlaceholder, minYm, maxYm);

    let hasControlledValue = isNotNull(rawVal) && rawVal !== "";

    return {
      value: bindable<CalendarValue>(() => {
        const mode = prop("selectionMode") ?? "single";
        const gran = prop("granularity") ?? "day";
        const nextRawVal = prop("value");
        if (isNotNull(nextRawVal) && nextRawVal !== "") {
          hasControlledValue = true;
        }
        const controlledVal = hasControlledValue
          ? normalizeCalendarValue(nextRawVal, mode, gran)
          : undefined;
        const defaultVal = normalizeCalendarValue(
          prop("defaultValue"),
          mode,
          gran,
        );
        return {
          value: controlledVal,
          defaultValue: defaultVal,
          isEqual,
        };
      }),

      viewDate: bindable<CalendarYearMonth>(() => {
        const controlled = parseYearMonth(prop("placeholder"));
        const cMin = parseYearMonth(toIsoDate(prop("minDate")));
        const cMax = parseYearMonth(toIsoDate(prop("maxDate")));
        return {
          value: controlled
            ? clampYearMonth(controlled, cMin, cMax)
            : undefined,
          defaultValue: clampedInitYm,
          isEqual,
        };
      }),

      swiperIndex: bindable<number>(() => ({
        defaultValue: 2,
      })),

      swiperAnchor: bindable<number>(() => ({
        defaultValue: 2,
      })),

      rangePhase: bindable<"start" | "end">(() => ({
        defaultValue: "start",
      })),

      yearPageStart: bindable<number>(() => ({
        defaultValue: getDecadeStart(clampedInitYm.year),
      })),

      scrollIntoViewId: bindable<string>(() => ({
        defaultValue: "",
      })),
    };
  },

  computed: {
    isDisabled: ({ prop }) => Boolean(prop("disabled")),
    isReadOnly: ({ prop }) => Boolean(prop("readOnly")),

    todayIso: ({ prop }) => getTodayIso(prop("today")),
    minIso: ({ prop }) => toIsoDate(prop("minDate")),
    maxIso: ({ prop }) => toIsoDate(prop("maxDate")),

    minYearMonth: ({ computed }) => parseYearMonth(computed("minIso")),
    maxYearMonth: ({ computed }) => parseYearMonth(computed("maxIso")),
    disabledDateSet: ({ prop }) => new Set(prop("disabledDates") ?? []),

    canGoPrev: ({ state, context, computed }) => {
      const minYm = computed("minYearMonth");
      if (!minYm) return true;
      const viewDate = context.get("viewDate");
      if (state.matches("year")) {
        return context.get("yearPageStart") > minYm.year;
      }
      if (state.matches("month")) {
        return viewDate.year > minYm.year;
      }
      return compareYearMonth(viewDate, minYm) > 0;
    },

    canGoNext: ({ state, context, computed }) => {
      const maxYm = computed("maxYearMonth");
      if (!maxYm) return true;
      const viewDate = context.get("viewDate");
      if (state.matches("year")) {
        return context.get("yearPageStart") + 11 < maxYm.year;
      }
      if (state.matches("month")) {
        return viewDate.year < maxYm.year;
      }
      return compareYearMonth(viewDate, maxYm) < 0;
    },

    canGoPrevYear: ({ state, context, computed }) => {
      const minYm = computed("minYearMonth");
      if (!minYm) return true;
      if (state.matches("year")) {
        return context.get("yearPageStart") > minYm.year;
      }
      return context.get("viewDate").year > minYm.year;
    },

    canGoNextYear: ({ state, context, computed }) => {
      const maxYm = computed("maxYearMonth");
      if (!maxYm) return true;
      if (state.matches("year")) {
        return context.get("yearPageStart") + 11 < maxYm.year;
      }
      return context.get("viewDate").year < maxYm.year;
    },

    baseSlides: ({ state, context, computed, prop, scope, refs }) => {
      if (prop("mode") === "native" || !state.matches("day")) {
        return [];
      }

      const navigation = prop("navigation") ?? "swiper";
      const viewDate = context.get("viewDate");
      const weekStartsOn = prop("weekStartsOn") ?? 0;
      const fixedWeeks =
        navigation === "scroll" ? false : (prop("fixedWeeks") ?? true);
      const todayIso = computed("todayIso");
      const minIso = computed("minIso");
      const maxIso = computed("maxIso");
      const minYm = computed("minYearMonth");
      const maxYm = computed("maxYearMonth");
      const disabledWeekdays = prop("disabledWeekdays") ?? [];
      const disabledDates = prop("disabledDates") ?? [];
      const disabledDateSet = computed("disabledDateSet");
      const dates = prop("dates") ?? null;
      const isDateDisabled = prop("isDateDisabled") ?? null;

      // Cache built slides per slot+month so 4 of 5 slides reuse exact object refs on 1-month swipes.
      const cache = refs.get("slideCache");
      const rulesKey = `${navigation}|${weekStartsOn}|${fixedWeeks ? 1 : 0}|${todayIso}|${minIso ?? ""}|${maxIso ?? ""}|${disabledWeekdays.join(",")}|${disabledDates.join(",")}`;
      const canUseCache = !isDateDisabled;
      if (
        !canUseCache ||
        refs.get("slideCacheRulesKey") !== rulesKey ||
        refs.get("slideCacheDatesRef") !== dates
      ) {
        cache.clear();
        refs.set("slideCacheRulesKey", canUseCache ? rulesKey : "");
        refs.set("slideCacheDatesRef", canUseCache ? dates : null);
      }

      const disableRules: DateDisableRules = {
        minIso,
        maxIso,
        disabledWeekdays,
        disabledDateSet,
        dates,
        isDateDisabled,
      };

      const buildBaseSlide = (
        ym: CalendarYearMonth,
        keyOverride?: string,
      ): CalendarMonthSlide => {
        const slotKey = keyOverride ?? formatIsoMonth(ym.year, ym.month);
        const cacheKey = `${slotKey}|${ym.year}-${ym.month}`;
        if (canUseCache) {
          const cached = cache.get(cacheKey);
          if (cached) return cached;
        }

        const rawDays = buildMonthDays(
          ym.year,
          ym.month,
          weekStartsOn,
          fixedWeeks,
        );
        const monthOutOfBounds = !isMonthWithinBounds(ym, minYm, maxYm);
        const days: CalendarDayCell[] = [];
        for (let i = 0; i < rawDays.length; i++) {
          const raw = rawDays[i];
          if (!raw) continue;
          const check = checkDateDisabled(
            raw.iso,
            raw.year,
            raw.month,
            raw.day,
            disableRules,
          );
          const cell: CalendarDayCell = {
            iso: raw.iso,
            day: raw.day,
            selState: "",
          };
          if (raw.iso === todayIso) cell.today = true;
          if (raw.outside) cell.outside = true;
          if (monthOutOfBounds || check.disabled) cell.disabled = true;
          if (check.unavailable) cell.unavailable = true;
          days.push(cell);
        }

        const slide: CalendarMonthSlide =
          navigation === "scroll"
            ? {
                key: slotKey,
                year: ym.year,
                month: ym.month,
                domId: dom.getMonthDomId(scope, ym.year, ym.month),
                days,
              }
            : {
                key: slotKey,
                year: ym.year,
                month: ym.month,
                days,
              };

        if (canUseCache) {
          if (cache.size > 24) cache.clear();
          cache.set(cacheKey, slide);
        }
        return slide;
      };

      if (navigation === "none") {
        return [buildBaseSlide(viewDate)];
      }

      if (navigation === "scroll") {
        const count = prop("numberOfMonths") ?? 12;
        const list = buildScrollMonths(viewDate, minYm, maxYm, count);
        return list.map((ym) => buildBaseSlide(ym));
      }

      const activeIdx = ((context.get("swiperAnchor") % 5) + 5) % 5;
      const ordered: CalendarYearMonth[] = [
        viewDate,
        viewDate,
        viewDate,
        viewDate,
        viewDate,
      ];
      ordered[activeIdx] = viewDate;
      ordered[(activeIdx + 1) % 5] = addMonths(viewDate, 1);
      ordered[(activeIdx + 2) % 5] = addMonths(viewDate, 2);
      ordered[(activeIdx + 3) % 5] = addMonths(viewDate, -2);
      ordered[(activeIdx + 4) % 5] = addMonths(viewDate, -1);

      return ordered.map((ym, slotIdx) =>
        buildBaseSlide(ym, `slot-${slotIdx}`),
      );
    },

    slides: ({ context, computed, prop }) => {
      const baseSlides = computed("baseSlides");
      if (baseSlides.length === 0) return baseSlides;

      const value = context.get("value");
      if (!value || (Array.isArray(value) && value.length === 0)) {
        return baseSlides;
      }

      const selectionMode = prop("selectionMode") ?? "single";
      const granularity = prop("granularity") ?? "day";

      return baseSlides.map((slide) => {
        const firstIso = slide.days[0]?.iso;
        const lastIso = slide.days[slide.days.length - 1]?.iso;

        if (granularity === "day" && firstIso && lastIso) {
          if (selectionMode === "single" && typeof value === "string") {
            if (value < firstIso || value > lastIso) return slide;
          } else if (
            selectionMode === "range" &&
            typeof value === "object" &&
            !Array.isArray(value)
          ) {
            const r = value as CalendarRangeValue;
            if (!r.start) return slide;
            const rEnd = r.end ?? r.start;
            if (rEnd < firstIso || r.start > lastIso) return slide;
          } else if (selectionMode === "multiple" && Array.isArray(value)) {
            const minV = value[0];
            const maxV = value[value.length - 1];
            if (minV && maxV && (maxV < firstIso || minV > lastIso)) {
              return slide;
            }
          }
        }

        let slideChanged = false;
        const nextDays = slide.days.map((baseCell) => {
          const parsed =
            granularity === "day" ? null : parseIsoDate(baseCell.iso);
          const key = parsed
            ? buildCellKey(baseCell.iso, parsed.year, parsed.month, granularity)
            : baseCell.iso;
          const selState = resolveCellSelectionState(key, value, selectionMode);
          if (selState === baseCell.selState) return baseCell;
          slideChanged = true;
          return { ...baseCell, selState };
        });

        if (!slideChanged) return slide;
        return slide.domId
          ? {
              key: slide.key,
              year: slide.year,
              month: slide.month,
              domId: slide.domId,
              days: nextDays,
            }
          : {
              key: slide.key,
              year: slide.year,
              month: slide.month,
              days: nextDays,
            };
      });
    },

    monthItems: ({ state, context, computed, prop }) => {
      if (prop("mode") === "native" || !state.matches("month")) {
        return [];
      }
      const year = context.get("viewDate").year;
      const value = context.get("value");
      const selectionMode = prop("selectionMode") ?? "single";
      const granularity = prop("granularity") ?? "day";
      const todayParts = parseIsoDate(computed("todayIso"));
      const minYm = computed("minYearMonth");
      const maxYm = computed("maxYearMonth");

      const items: CalendarMonthPanelItem[] = [];
      for (let m = 1; m <= 12; m++) {
        const iso = formatIsoMonth(year, m);
        const selected =
          granularity === "month"
            ? resolveCellSelectionState(iso, value, selectionMode) !== ""
            : year === context.get("viewDate").year &&
              m === context.get("viewDate").month;
        items.push({
          month: m,
          iso,
          selected,
          current: Boolean(
            todayParts && todayParts.year === year && todayParts.month === m,
          ),
          disabled: !isMonthWithinBounds({ year, month: m }, minYm, maxYm),
        });
      }
      return items;
    },

    yearItems: ({ state, context, computed, prop }) => {
      if (prop("mode") === "native" || !state.matches("year")) {
        return [];
      }
      const start = context.get("yearPageStart");
      const value = context.get("value");
      const selectionMode = prop("selectionMode") ?? "single";
      const granularity = prop("granularity") ?? "day";
      const todayParts = parseIsoDate(computed("todayIso"));
      const minYm = computed("minYearMonth");
      const maxYm = computed("maxYearMonth");
      const activeYear = context.get("viewDate").year;

      const items: CalendarYearPanelItem[] = [];
      for (let i = 0; i < 12; i++) {
        const y = start + i;
        const iso = pad4(y);
        const selected =
          granularity === "year"
            ? resolveCellSelectionState(iso, value, selectionMode) !== ""
            : y === activeYear;
        items.push({
          year: y,
          iso,
          selected,
          current: Boolean(todayParts?.year === y),
          disabled: !isYearWithinBounds(y, minYm, maxYm),
        });
      }
      return items;
    },

    nativePicker: ({ context, computed, prop }): CalendarNativePickerData => {
      if (prop("mode") !== "native") {
        return { columns: [], indices: [], activeIso: "" };
      }

      const todayIso = computed("todayIso");
      const todayParts = parseIsoDate(todayIso) ?? {
        year: 2026,
        month: 1,
        day: 1,
      };
      const minIso = computed("minIso");
      const maxIso = computed("maxIso");
      const minParts = parseIsoDate(minIso);
      const maxParts = parseIsoDate(maxIso);
      const granularity = prop("granularity") ?? "day";
      const selectionMode = prop("selectionMode") ?? "single";
      const value = context.get("value");
      const rangePhase = context.get("rangePhase");
      const viewDate = context.get("viewDate");

      const activeIso = clampIso(
        resolveNativeSelectedIso(
          value,
          selectionMode,
          rangePhase,
          viewDate,
          todayIso,
        ),
        minIso,
        maxIso,
      );
      const active = parseIsoDate(activeIso) ?? todayParts;

      const startYear = minParts ? minParts.year : todayParts.year - 100;
      const endYear = maxParts
        ? Math.max(startYear, maxParts.year)
        : todayParts.year + 20;

      const yearCol: CalendarPickerOption[] = [];
      for (let y = startYear; y <= endYear; y++) {
        yearCol.push({ value: y, label: String(y), disabled: false });
      }
      const yearIdx = Math.max(
        0,
        Math.min(yearCol.length - 1, active.year - startYear),
      );

      if (granularity === "year") {
        return {
          columns: [yearCol],
          indices: [yearIdx],
          activeIso,
        };
      }

      const minMonth = active.year === minParts?.year ? minParts.month : 1;
      const maxMonth = active.year === maxParts?.year ? maxParts.month : 12;

      const monthCol: CalendarPickerOption[] = [];
      for (let m = 1; m <= 12; m++) {
        monthCol.push({
          value: m,
          label: SHORT_MONTHS_EN[m - 1] ?? pad2(m),
          disabled: m < minMonth || m > maxMonth,
        });
      }
      const clampedMonth = Math.max(minMonth, Math.min(maxMonth, active.month));
      const monthIdx = clampedMonth - 1;

      if (granularity === "month") {
        return {
          columns: [yearCol, monthCol],
          indices: [yearIdx, monthIdx],
          activeIso,
        };
      }

      const totalDays = daysInMonth(active.year, clampedMonth);
      const minDay =
        active.year === minParts?.year && clampedMonth === minParts.month
          ? minParts.day
          : 1;
      const maxDay =
        active.year === maxParts?.year && clampedMonth === maxParts.month
          ? Math.min(totalDays, maxParts.day)
          : totalDays;

      const disableRules: DateDisableRules = {
        minIso,
        maxIso,
        disabledWeekdays: prop("disabledWeekdays") ?? [],
        disabledDateSet: computed("disabledDateSet"),
        dates: prop("dates") ?? null,
        isDateDisabled: prop("isDateDisabled") ?? null,
      };

      const dayCol: CalendarPickerOption[] = [];
      for (let d = 1; d <= totalDays; d++) {
        const dayIso = formatIsoDate(active.year, clampedMonth, d);
        const isBlocked =
          d < minDay ||
          d > maxDay ||
          checkDateDisabled(dayIso, active.year, clampedMonth, d, disableRules)
            .disabled;
        dayCol.push({
          value: d,
          label: pad2(d),
          disabled: isBlocked,
        });
      }
      const clampedDay = Math.max(minDay, Math.min(maxDay, active.day));
      const dayIdx = clampedDay - 1;

      return {
        columns: [yearCol, monthCol, dayCol],
        indices: [yearIdx, monthIdx, dayIdx],
        activeIso,
      };
    },
  },

  watch: ({ prop, state }) => {
    const gran = prop("granularity");
    if (gran === "year" && !state.matches("year")) {
      state.set("year");
    } else if (gran === "month" && state.matches("day")) {
      state.set("month");
    }
  },

  on: {
    PREV_MONTH: {
      guard: "canGoPrev",
      actions: ["goPrev"],
    },
    NEXT_MONTH: {
      guard: "canGoNext",
      actions: ["goNext"],
    },
    PREV_YEAR: {
      guard: "canGoPrevYear",
      actions: ["goPrevYear"],
    },
    NEXT_YEAR: {
      guard: "canGoNextYear",
      actions: ["goNextYear"],
    },
    GO_TO_DATE: {
      actions: ["goToDate"],
    },
    GO_TO_TODAY: {
      actions: ["goToToday"],
    },
    SET_VALUE: {
      actions: ["setValue"],
    },
    CLEAR_VALUE: {
      actions: ["clearValue"],
    },
    RESET_VALUE: {
      actions: ["resetValue"],
    },
    SET_VIEW: {
      actions: ["applyView"],
    },
    SET_RANGE_PHASE: {
      actions: ["setRangePhase"],
    },
    NATIVE_PICKER_CHANGE: {
      guard: "isInteractive",
      actions: ["applyNativePicker"],
    },
  },

  states: {
    day: {
      tags: ["day"],
      entry: ["syncSwiperOnDayEntry"],
      on: {
        CYCLE_VIEW: {
          guard: "canCycleView",
          target: "month",
          actions: ["syncYearPage", "emitViewChange"],
        },
        SELECT_DATE: {
          guard: "isInteractive",
          actions: ["selectDate"],
        },
        SWIPER_CHANGE: {
          actions: ["handleSwiperChange"],
        },
        SWIPER_ANIMATION_FINISH: {
          actions: ["handleSwiperAnimationFinish"],
        },
      },
    },
    month: {
      tags: ["month"],
      on: {
        CYCLE_VIEW: {
          guard: "canCycleView",
          target: "year",
          actions: ["syncYearPage", "emitViewChange"],
        },
        SELECT_MONTH: {
          actions: ["selectMonth"],
        },
      },
    },
    year: {
      tags: ["year"],
      on: {
        CYCLE_VIEW: [
          {
            guard: "canCycleToDay",
            target: "day",
            actions: ["emitViewChange"],
          },
          {
            guard: "canCycleToMonth",
            target: "month",
            actions: ["emitViewChange"],
          },
        ],
        SELECT_YEAR: {
          actions: ["selectYear"],
        },
      },
    },
  },

  implementations: {
    guards: {
      isInteractive: ({ computed }) =>
        !computed("isDisabled") && !computed("isReadOnly"),
      canCycleView: ({ prop }) => prop("viewControl") !== false,
      canCycleToDay: ({ prop }) =>
        prop("viewControl") !== false &&
        (prop("granularity") ?? "day") === "day",
      canCycleToMonth: ({ prop }) =>
        prop("viewControl") !== false && prop("granularity") === "month",
      canGoPrev: ({ computed }) => computed("canGoPrev"),
      canGoNext: ({ computed }) => computed("canGoNext"),
      canGoPrevYear: ({ computed }) => computed("canGoPrevYear"),
      canGoNextYear: ({ computed }) => computed("canGoNextYear"),
    },

    actions: {
      emitViewChange: ({ state, prop }) => {
        prop("onViewChange")?.({ view: state.get() as CalendarView });
      },

      syncYearPage: ({ context }) => {
        const ym = context.get("viewDate");
        context.set("yearPageStart", getDecadeStart(ym.year));
      },

      syncSwiperOnDayEntry: ({ context, refs }) => {
        refs.set("swiperSnapPending", false);
        if (context.get("swiperAnchor") !== 2) {
          context.set("swiperAnchor", 2);
        }
        if (context.get("swiperIndex") !== 2) {
          context.set("swiperIndex", 2);
        }
      },

      applyView: ({ event, prop, state, context }) => {
        if (event.type !== "SET_VIEW") return;
        const granularity = prop("granularity") ?? "day";
        let nextView = event.view;
        if (granularity === "year") nextView = "year";
        else if (granularity === "month" && nextView === "day")
          nextView = "month";

        if (nextView === "year") {
          context.set(
            "yearPageStart",
            getDecadeStart(context.get("viewDate").year),
          );
        }
        if (!state.matches(nextView)) {
          state.set(nextView);
          prop("onViewChange")?.({ view: nextView });
        }
      },

      goPrev: ({ state, context, computed, prop, scope }) => {
        const minYm = computed("minYearMonth");
        const maxYm = computed("maxYearMonth");
        if (state.matches("year")) {
          const nextStart = context.get("yearPageStart") - 12;
          context.set(
            "yearPageStart",
            minYm ? Math.max(getDecadeStart(minYm.year), nextStart) : nextStart,
          );
          return;
        }
        if (state.matches("month")) {
          const nextYm = clampYearMonth(
            addYears(context.get("viewDate"), -1),
            minYm,
            maxYm,
          );
          context.set("viewDate", nextYm);
          emitMonth(nextYm, prop);
          return;
        }
        const nextYm = clampYearMonth(
          addMonths(context.get("viewDate"), -1),
          minYm,
          maxYm,
        );
        const nav = prop("navigation") ?? "swiper";
        if (nav === "swiper") {
          const nextSlot = (((context.get("swiperAnchor") - 1) % 5) + 5) % 5;
          context.set("swiperAnchor", nextSlot);
          context.set("swiperIndex", nextSlot);
        } else if (nav === "scroll") {
          context.set(
            "scrollIntoViewId",
            dom.getMonthDomId(scope, nextYm.year, nextYm.month),
          );
        }
        context.set("viewDate", nextYm);
        emitMonth(nextYm, prop);
      },

      goNext: ({ state, context, computed, prop, scope }) => {
        const minYm = computed("minYearMonth");
        const maxYm = computed("maxYearMonth");
        if (state.matches("year")) {
          const nextStart = context.get("yearPageStart") + 12;
          context.set("yearPageStart", nextStart);
          return;
        }
        if (state.matches("month")) {
          const nextYm = clampYearMonth(
            addYears(context.get("viewDate"), 1),
            minYm,
            maxYm,
          );
          context.set("viewDate", nextYm);
          emitMonth(nextYm, prop);
          return;
        }
        const nextYm = clampYearMonth(
          addMonths(context.get("viewDate"), 1),
          minYm,
          maxYm,
        );
        const nav = prop("navigation") ?? "swiper";
        if (nav === "swiper") {
          const nextSlot = (context.get("swiperAnchor") + 1) % 5;
          context.set("swiperAnchor", nextSlot);
          context.set("swiperIndex", nextSlot);
        } else if (nav === "scroll") {
          context.set(
            "scrollIntoViewId",
            dom.getMonthDomId(scope, nextYm.year, nextYm.month),
          );
        }
        context.set("viewDate", nextYm);
        emitMonth(nextYm, prop);
      },

      goPrevYear: ({ state, context, computed, prop, scope }) => {
        const minYm = computed("minYearMonth");
        const maxYm = computed("maxYearMonth");
        if (state.matches("year")) {
          const nextStart = context.get("yearPageStart") - 12;
          context.set(
            "yearPageStart",
            minYm ? Math.max(getDecadeStart(minYm.year), nextStart) : nextStart,
          );
          return;
        }
        const nextYm = clampYearMonth(
          addYears(context.get("viewDate"), -1),
          minYm,
          maxYm,
        );
        context.set("viewDate", nextYm);
        if ((prop("navigation") ?? "swiper") === "scroll") {
          context.set(
            "scrollIntoViewId",
            dom.getMonthDomId(scope, nextYm.year, nextYm.month),
          );
        }
        emitMonth(nextYm, prop);
      },

      goNextYear: ({ state, context, computed, prop, scope }) => {
        const minYm = computed("minYearMonth");
        const maxYm = computed("maxYearMonth");
        if (state.matches("year")) {
          context.set("yearPageStart", context.get("yearPageStart") + 12);
          return;
        }
        const nextYm = clampYearMonth(
          addYears(context.get("viewDate"), 1),
          minYm,
          maxYm,
        );
        context.set("viewDate", nextYm);
        if ((prop("navigation") ?? "swiper") === "scroll") {
          context.set(
            "scrollIntoViewId",
            dom.getMonthDomId(scope, nextYm.year, nextYm.month),
          );
        }
        emitMonth(nextYm, prop);
      },

      goToDate: ({ event, context, computed, prop, scope }) => {
        if (event.type !== "GO_TO_DATE") return;
        const parsed = parseYearMonth(event.date);
        if (!parsed) return;
        const nextYm = clampYearMonth(
          parsed,
          computed("minYearMonth"),
          computed("maxYearMonth"),
        );
        context.set("viewDate", nextYm);
        context.set("yearPageStart", getDecadeStart(nextYm.year));
        if ((prop("navigation") ?? "swiper") === "scroll") {
          context.set(
            "scrollIntoViewId",
            dom.getMonthDomId(scope, nextYm.year, nextYm.month),
          );
        }
        emitMonth(nextYm, prop);
      },

      goToToday: ({ context, computed, prop, scope }) => {
        const parsed = parseYearMonth(computed("todayIso"));
        if (!parsed) return;
        const nextYm = clampYearMonth(
          parsed,
          computed("minYearMonth"),
          computed("maxYearMonth"),
        );
        context.set("viewDate", nextYm);
        context.set("yearPageStart", getDecadeStart(nextYm.year));
        if ((prop("navigation") ?? "swiper") === "scroll") {
          context.set(
            "scrollIntoViewId",
            dom.getMonthDomId(scope, nextYm.year, nextYm.month),
          );
        }
        emitMonth(nextYm, prop);
      },

      handleSwiperChange: ({ event, context, computed, prop, refs }) => {
        if (event.type !== "SWIPER_CHANGE") return;
        if (event.source !== "touch") return;
        const prevIdx = ((context.get("swiperAnchor") % 5) + 5) % 5;
        const nextIdx = ((event.index % 5) + 5) % 5;
        const deltaRaw = (nextIdx - prevIdx + 5) % 5;
        const delta =
          deltaRaw === 1
            ? 1
            : deltaRaw === 2
              ? 2
              : deltaRaw === 3
                ? -2
                : deltaRaw === 4
                  ? -1
                  : 0;
        if (delta === 0) return;

        const minYm = computed("minYearMonth");
        const maxYm = computed("maxYearMonth");
        const candidate = addMonths(context.get("viewDate"), delta);
        if (!isMonthWithinBounds(candidate, minYm, maxYm)) {
          refs.set("swiperSnapPending", true);
          context.set("swiperIndex", nextIdx);
          return;
        }

        refs.set("swiperSnapPending", false);
        context.set("swiperAnchor", nextIdx);
        context.set("viewDate", candidate);
        emitMonth(candidate, prop);
      },

      handleSwiperAnimationFinish: ({ context, refs }) => {
        if (!refs.get("swiperSnapPending")) return;
        refs.set("swiperSnapPending", false);
        context.set("swiperIndex", context.get("swiperAnchor"));
      },

      selectMonth: ({ event, context, computed, prop, state }) => {
        if (event.type !== "SELECT_MONTH") return;
        const year = context.get("viewDate").year;
        const ym = { year, month: event.month };
        const minYm = computed("minYearMonth");
        const maxYm = computed("maxYearMonth");
        if (!isMonthWithinBounds(ym, minYm, maxYm)) return;

        context.set("viewDate", ym);
        emitMonth(ym, prop);

        const granularity = prop("granularity") ?? "day";
        if (granularity === "month") {
          if (computed("isDisabled") || computed("isReadOnly")) return;
          const selectionMode = prop("selectionMode") ?? "single";
          const iso = formatIsoMonth(ym.year, ym.month);
          const current = context.get("value");

          let nextValue: CalendarValue = iso;
          let phase: "single" | "multiple" | "start" | "end" = "single";

          if (selectionMode === "multiple") {
            phase = "multiple";
            const arr = Array.isArray(current) ? [...current] : [];
            const idx = arr.indexOf(iso);
            if (idx >= 0) {
              arr.splice(idx, 1);
            } else {
              const maxSelect = prop("maxSelect");
              if (isNotNull(maxSelect) && arr.length >= maxSelect) {
                emitRangeErr("max-select", iso, prop);
                return;
              }
              arr.push(iso);
              arr.sort();
            }
            nextValue = arr;
          } else if (selectionMode === "range") {
            const range =
              current && typeof current === "object" && !Array.isArray(current)
                ? (current as CalendarRangeValue)
                : null;
            if (
              !range?.start ||
              range.end ||
              compareIso(iso, range.start) < 0
            ) {
              phase = "start";
              nextValue = { start: iso, end: null };
            } else {
              phase = "end";
              nextValue = { start: range.start, end: iso };
            }
          } else if (current === iso) {
            return;
          }

          context.set("value", nextValue);
          prop("onSelect")?.({ date: iso, value: nextValue, phase });
          emitValueChange(nextValue, prop);
          return;
        }

        state.set("day");
        prop("onViewChange")?.({ view: "day" });
      },

      selectYear: ({ event, context, computed, prop, state }) => {
        if (event.type !== "SELECT_YEAR") return;
        const year = event.year;
        const minYm = computed("minYearMonth");
        const maxYm = computed("maxYearMonth");
        if (!isYearWithinBounds(year, minYm, maxYm)) return;

        const nextYm = clampYearMonth(
          { year, month: context.get("viewDate").month },
          minYm,
          maxYm,
        );
        context.set("viewDate", nextYm);

        const granularity = prop("granularity") ?? "day";
        if (granularity === "year") {
          if (computed("isDisabled") || computed("isReadOnly")) return;
          const selectionMode = prop("selectionMode") ?? "single";
          const iso = pad4(year);
          const current = context.get("value");

          let nextValue: CalendarValue = iso;
          let phase: "single" | "multiple" | "start" | "end" = "single";

          if (selectionMode === "multiple") {
            phase = "multiple";
            const arr = Array.isArray(current) ? [...current] : [];
            const idx = arr.indexOf(iso);
            if (idx >= 0) {
              arr.splice(idx, 1);
            } else {
              const maxSelect = prop("maxSelect");
              if (isNotNull(maxSelect) && arr.length >= maxSelect) {
                emitRangeErr("max-select", iso, prop);
                return;
              }
              arr.push(iso);
              arr.sort();
            }
            nextValue = arr;
          } else if (selectionMode === "range") {
            const range =
              current && typeof current === "object" && !Array.isArray(current)
                ? (current as CalendarRangeValue)
                : null;
            if (
              !range?.start ||
              range.end ||
              compareIso(iso, range.start) < 0
            ) {
              phase = "start";
              nextValue = { start: iso, end: null };
            } else {
              phase = "end";
              nextValue = { start: range.start, end: iso };
            }
          } else if (current === iso) {
            return;
          }

          context.set("value", nextValue);
          prop("onSelect")?.({ date: iso, value: nextValue, phase });
          emitValueChange(nextValue, prop);
          return;
        }

        state.set("month");
        prop("onViewChange")?.({ view: "month" });
      },

      selectDate: ({ event, context, computed, prop }) => {
        if (event.type !== "SELECT_DATE") return;
        const parsed = parseIsoDate(event.iso);
        if (!parsed) return;
        const iso = formatIsoDate(parsed.year, parsed.month, parsed.day);

        const disableRules: DateDisableRules = {
          minIso: computed("minIso"),
          maxIso: computed("maxIso"),
          disabledWeekdays: prop("disabledWeekdays") ?? [],
          disabledDateSet: computed("disabledDateSet"),
          dates: prop("dates") ?? null,
          isDateDisabled: prop("isDateDisabled") ?? null,
        };

        if (
          checkDateDisabled(
            iso,
            parsed.year,
            parsed.month,
            parsed.day,
            disableRules,
          ).disabled
        ) {
          return;
        }

        const selectionMode = prop("selectionMode") ?? "single";
        const current = context.get("value");

        let nextValue: CalendarValue = iso;
        let phase: "single" | "multiple" | "start" | "end" = "single";

        if (selectionMode === "single") {
          if (current === iso) return;
          nextValue = iso;
          const viewDate = context.get("viewDate");
          if (
            viewDate.year !== parsed.year ||
            viewDate.month !== parsed.month
          ) {
            const nextYm = { year: parsed.year, month: parsed.month };
            context.set("viewDate", nextYm);
            emitMonth(nextYm, prop);
          }
        } else if (selectionMode === "multiple") {
          phase = "multiple";
          const arr = Array.isArray(current) ? [...current] : [];
          const idx = arr.indexOf(iso);
          if (idx >= 0) {
            arr.splice(idx, 1);
          } else {
            const maxSelect = prop("maxSelect");
            if (isNotNull(maxSelect) && arr.length >= maxSelect) {
              emitRangeErr("max-select", iso, prop);
              return;
            }
            arr.push(iso);
            arr.sort();
          }
          nextValue = arr;
        } else {
          // selectionMode === "range"
          const range =
            current && typeof current === "object" && !Array.isArray(current)
              ? (current as CalendarRangeValue)
              : null;

          if (!range?.start || range.end || compareIso(iso, range.start) < 0) {
            phase = "start";
            nextValue = { start: iso, end: null };
          } else {
            const allowSameDay = prop("allowSameDay") ?? true;
            if (iso === range.start && !allowSameDay) {
              emitRangeErr("same-day", iso, prop);
              return;
            }

            const daysCount = diffDays(range.start, iso) + 1;
            const minRange = prop("minRange");
            const maxRange = prop("maxRange");
            if (isNotNull(minRange) && daysCount < minRange) {
              emitRangeErr("min", iso, prop);
              return;
            }
            if (isNotNull(maxRange) && daysCount > maxRange) {
              emitRangeErr("max", iso, prop);
              return;
            }

            const allowDisabled = prop("allowDisabledInRange") ?? false;
            if (!allowDisabled) {
              const hasBlocked = eachDateInRange(range.start, iso, (dIso) => {
                const p = parseIsoDate(dIso);
                if (!p) return false;
                return checkDateDisabled(
                  dIso,
                  p.year,
                  p.month,
                  p.day,
                  disableRules,
                ).disabled;
              });
              if (hasBlocked) {
                emitRangeErr("disabled-in-range", iso, prop);
                return;
              }
            }

            phase = "end";
            nextValue = { start: range.start, end: iso };
          }
        }

        context.set("value", nextValue);
        prop("onSelect")?.({ date: iso, value: nextValue, phase });
        emitValueChange(nextValue, prop);
      },

      setRangePhase: ({ event, context }) => {
        if (event.type !== "SET_RANGE_PHASE") return;
        context.set("rangePhase", event.phase);
      },

      applyNativePicker: ({ event, context, computed, prop }) => {
        if (event.type !== "NATIVE_PICKER_CHANGE") return;
        const { columns, activeIso: prevActiveIso } = computed("nativePicker");
        if (columns.length === 0) return;

        const indices = event.indices;
        const yearCol = columns[0] ?? [];
        const yOpt =
          yearCol[Math.max(0, Math.min(yearCol.length - 1, indices[0] ?? 0))];
        if (!yOpt) return;
        let year = yOpt.value;

        const granularity = prop("granularity") ?? "day";
        const minIso = computed("minIso");
        const maxIso = computed("maxIso");
        const minYm = computed("minYearMonth");
        const maxYm = computed("maxYearMonth");

        let month = 1;
        let day = 1;

        if (granularity === "year") {
          if (minYm && year < minYm.year) year = minYm.year;
          if (maxYm && year > maxYm.year) year = maxYm.year;
        } else {
          const monthCol = columns[1] ?? [];
          const mOpt =
            monthCol[
              Math.max(0, Math.min(monthCol.length - 1, indices[1] ?? 0))
            ];
          month = mOpt ? mOpt.value : 1;
          const clampedYm = clampYearMonth({ year, month }, minYm, maxYm);
          year = clampedYm.year;
          month = clampedYm.month;
        }

        if (granularity === "day") {
          const dayCol = columns[2] ?? [];
          const dOpt =
            dayCol[Math.max(0, Math.min(dayCol.length - 1, indices[2] ?? 0))];
          const maxDays = daysInMonth(year, month);
          day = Math.min(maxDays, dOpt ? dOpt.value : 1);
        }

        let rawIso = clampIso(formatIsoDate(year, month, day), minIso, maxIso);

        if (granularity === "day") {
          const clampedParts = parseIsoDate(rawIso);
          if (!clampedParts) return;
          const disableRules: DateDisableRules = {
            minIso,
            maxIso,
            disabledWeekdays: prop("disabledWeekdays") ?? [],
            disabledDateSet: computed("disabledDateSet"),
            dates: prop("dates") ?? null,
            isDateDisabled: prop("isDateDisabled") ?? null,
          };
          const prevParts = parseIsoDate(prevActiveIso);
          const preferForward =
            prevParts &&
            prevParts.year === clampedParts.year &&
            prevParts.month === clampedParts.month
              ? clampedParts.day >= prevParts.day
              : true;

          const total = daysInMonth(clampedParts.year, clampedParts.month);
          const isEnabled = (d: number) =>
            !checkDateDisabled(
              formatIsoDate(clampedParts.year, clampedParts.month, d),
              clampedParts.year,
              clampedParts.month,
              d,
              disableRules,
            ).disabled;

          let snappedDay: number | null = isEnabled(clampedParts.day)
            ? clampedParts.day
            : null;
          if (snappedDay === null) {
            const findForward = () => {
              for (let d = clampedParts.day + 1; d <= total; d++) {
                if (isEnabled(d)) return d;
              }
              return null;
            };
            const findBackward = () => {
              for (let d = clampedParts.day - 1; d >= 1; d--) {
                if (isEnabled(d)) return d;
              }
              return null;
            };
            snappedDay = preferForward
              ? (findForward() ?? findBackward())
              : (findBackward() ?? findForward());
          }
          if (snappedDay === null) return;
          rawIso = formatIsoDate(
            clampedParts.year,
            clampedParts.month,
            snappedDay,
          );
        }

        const formatted = formatByGranularity(rawIso, granularity);
        if (!formatted) return;

        const selectionMode = prop("selectionMode") ?? "single";
        const current = context.get("value");
        let nextValue: CalendarValue = formatted;
        let phase: "single" | "multiple" | "start" | "end" = "single";

        if (selectionMode === "range") {
          const rangePhase = context.get("rangePhase");
          const range =
            current && typeof current === "object" && !Array.isArray(current)
              ? (current as CalendarRangeValue)
              : { start: null, end: null };
          phase = rangePhase;
          let start = range.start;
          let end = range.end;
          if (rangePhase === "start") {
            start = formatted;
            if (end && compareIso(start, end) > 0) {
              end = start;
            }
          } else {
            end = formatted;
            if (!start) {
              start = end;
            } else if (compareIso(end, start) < 0) {
              start = end;
            }
          }
          nextValue = { start, end };
        } else if (selectionMode === "multiple") {
          phase = "multiple";
          const arr = Array.isArray(current) ? [...current] : [];
          if (!arr.includes(formatted)) {
            arr.push(formatted);
            arr.sort();
          }
          nextValue = arr;
        }

        if (isEqual(current, nextValue)) return;

        const finalParts = parseIsoDate(rawIso);
        if (finalParts) {
          context.set("viewDate", {
            year: finalParts.year,
            month: finalParts.month,
          });
        }

        context.set("value", nextValue);
        prop("onSelect")?.({ date: formatted, value: nextValue, phase });
        emitValueChange(nextValue, prop);
      },

      setValue: ({ event, context, prop }) => {
        if (event.type !== "SET_VALUE") return;
        const mode = prop("selectionMode") ?? "single";
        const granularity = prop("granularity") ?? "day";
        const nextVal = normalizeCalendarValue(event.value, mode, granularity);
        if (isEqual(context.get("value"), nextVal)) return;
        context.set("value", nextVal);
        emitValueChange(nextVal, prop);
      },

      clearValue: ({ context, prop }) => {
        const mode = prop("selectionMode") ?? "single";
        const nextVal: CalendarValue = mode === "multiple" ? [] : null;
        if (isEqual(context.get("value"), nextVal)) return;
        context.set("value", nextVal);
        emitValueChange(nextVal, prop);
      },

      resetValue: ({ context, prop, refs }) => {
        const nextVal = refs.get("initialValue");
        if (isEqual(context.get("value"), nextVal)) return;
        context.set("value", nextVal);
        emitValueChange(nextVal, prop);
      },
    },
  },
});
