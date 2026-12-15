import { useToast } from "@code-id-labs/composables";
import type {
  CalendarColor,
  CalendarDateMeta,
  CalendarGranularity,
  CalendarLabels,
  CalendarNavigation,
  CalendarRangeErrorDetails,
  CalendarRangeValue,
  CalendarSwipeDirection,
  CalendarVariant,
  CalendarView,
} from "@code-id-labs/calendar";

const toast = useToast();

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function toLocalIso(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function addLocalDays(base: Date, delta: number): string {
  const next = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + delta,
  );
  return toLocalIso(next);
}

function daysBetween(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const [ey, em, ed] = endIso.split("-").map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return 0;
  const s = Date.UTC(sy, sm - 1, sd);
  const e = Date.UTC(ey, em - 1, ed);
  return Math.max(0, Math.round((e - s) / 86_400_000));
}

const SHORT_MONTHS = [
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

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "Select date";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${SHORT_MONTHS[m - 1] ?? m} ${d}`;
}

function buildBookingShowcaseData(now: Date) {
  const todayIso = toLocalIso(now);
  const priceMap: Record<string, number> = {};
  const dates: Record<string, CalendarDateMeta> = {};

  const samplePrices = [125, 139, 99, 145, 165, 189, 119];
  for (let i = 0; i < 60; i++) {
    const iso = addLocalDays(now, i);
    if (i === 5 || i === 14 || i === 26 || i === 38) {
      dates[iso] = {
        unavailable: true,
        bottomText: "Sold",
        bottomColor: "muted",
      };
      continue;
    }

    const price = samplePrices[i % samplePrices.length] ?? 129;
    priceMap[iso] = price;
    const isLowest = price <= 119;
    dates[iso] = {
      topText: i === 0 ? "Today" : undefined,
      topColor: "primary",
      bottomText: `$${price}`,
      bottomColor: isLowest ? "success" : "muted",
    };
  }

  const eventDates: Record<string, CalendarDateMeta> = {
    [addLocalDays(now, 1)]: { dot: "primary", topText: "Sync" },
    [addLocalDays(now, 4)]: { dot: "success", topText: "Ship" },
    [addLocalDays(now, 7)]: { dot: "warning", topText: "Demo" },
    [addLocalDays(now, 11)]: { dot: "error", topText: "Due" },
  };

  const defaultStart = addLocalDays(now, 1);
  const defaultEnd = addLocalDays(now, 4);

  return {
    todayIso,
    bookingDates: dates,
    priceMap,
    eventDates,
    defaultStart,
    defaultEnd,
  };
}

const SHOWCASE = buildBookingShowcaseData(new Date());

function computeBookingTotal(
  range: CalendarRangeValue | null,
  priceMap: Record<string, number>,
): number {
  if (!range?.start || !range?.end) return 0;
  const nights = daysBetween(range.start, range.end);
  const [y, m, d] = range.start.split("-").map(Number);
  if (!y || !m || !d) return 0;
  let total = 0;
  for (let i = 0; i < nights; i++) {
    const iso = toLocalIso(new Date(y, m - 1, d + i));
    total += priceMap[iso] ?? 129;
  }
  return total;
}

const initialBookingRange: CalendarRangeValue = {
  start: SHOWCASE.defaultStart,
  end: SHOWCASE.defaultEnd,
};

const ID_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const LOCALE_PRESETS: Record<
  "en" | "id-short" | "id-full",
  {
    weekStartsOn: number;
    todayText: string;
    labels: CalendarLabels | null;
  }
> = {
  en: {
    weekStartsOn: 0,
    todayText: "Today",
    labels: null,
  },
  "id-short": {
    weekStartsOn: 1,
    todayText: "Hari ini",
    labels: {
      weekdays: ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"],
      months: ID_MONTHS,
      selectPlaceholder: "Pilih tanggal",
      rangeStartTitle: "Mulai",
      rangeEndTitle: "Selesai",
    },
  },
  "id-full": {
    weekStartsOn: 1,
    todayText: "Hari ini",
    labels: {
      weekdays: [
        "Minggu",
        "Senin",
        "Selasa",
        "Rabu",
        "Kamis",
        "Jumat",
        "Sabtu",
      ],
      months: ID_MONTHS,
      selectPlaceholder: "Pilih tanggal",
      rangeStartTitle: "Mulai",
      rangeEndTitle: "Selesai",
    },
  },
};

Page({
  data: {
    // 1. Default interactive calendar
    basicValue: SHOWCASE.todayIso,
    basicNavigation: "swiper" as CalendarNavigation,
    basicSwipeDir: "vertical" as CalendarSwipeDirection,
    basicView: "day" as CalendarView,
    basicMonthLabel: SHOWCASE.todayIso.slice(0, 7),
    swipeDirOptions: ["vertical", "horizontal"] as CalendarSwipeDirection[],
    navOptions: ["swiper", "scroll", "none"] as CalendarNavigation[],

    // 2. Booking range calendar
    bookingMinDate: SHOWCASE.todayIso,
    bookingDates: SHOWCASE.bookingDates,
    bookingRange: initialBookingRange as CalendarRangeValue | null,
    bookingStartLabel: formatShortDate(SHOWCASE.defaultStart),
    bookingEndLabel: formatShortDate(SHOWCASE.defaultEnd),
    bookingNights: daysBetween(SHOWCASE.defaultStart, SHOWCASE.defaultEnd),
    bookingTotalPrice: computeBookingTotal(initialBookingRange, SHOWCASE.priceMap),
    bookingAvgPrice: Math.round(
      computeBookingTotal(initialBookingRange, SHOWCASE.priceMap) /
        Math.max(1, daysBetween(SHOWCASE.defaultStart, SHOWCASE.defaultEnd)),
    ),

    // 3. Multiple selection & Month/Year granularity
    multiValue: [SHOWCASE.defaultStart, SHOWCASE.defaultEnd],
    eventDates: SHOWCASE.eventDates,
    granularity: "day" as CalendarGranularity,
    granularityValue: SHOWCASE.todayIso as any,
    granularityOptions: ["day", "month", "year"] as CalendarGranularity[],

    // 4. Native picker-view mode
    nativeSingleValue: SHOWCASE.todayIso,
    nativeRangeValue: initialBookingRange as CalendarRangeValue | null,
    nativeRangeText: `${SHOWCASE.defaultStart} → ${SHOWCASE.defaultEnd}`,
    nativeDisabledValue: SHOWCASE.todayIso,
    nativeDisabledWeekdays: [0, 6],
    nativeDisabledDates: [
      addLocalDays(new Date(), 2),
      addLocalDays(new Date(), 3),
    ],
    nativeDisabledDatesLabel: `${addLocalDays(new Date(), 2)}, ${addLocalDays(new Date(), 3)}`,

    // 5. Styling variants & drawer integration
    activeVariant: "solid" as CalendarVariant,
    activeColor: "primary" as CalendarColor,
    variantOptions: ["solid", "outline", "soft", "subtle"] as CalendarVariant[],
    colorOptions: [
      "primary",
      "secondary",
      "success",
      "warning",
      "error",
      "neutral",
    ] as CalendarColor[],
    styledRange: initialBookingRange as CalendarRangeValue | null,
    drawerOpen: false,
    drawerValue: SHOWCASE.todayIso,

    // 6. Localization (Bahasa Indonesia / Custom Labels)
    localePreset: "id-short" as "en" | "id-short" | "id-full",
    localeOptions: [
      { id: "id-short", label: "ID (Sen..Min)" },
      { id: "id-full", label: "ID (Senin..Minggu)" },
      { id: "en", label: "English" },
    ],
    localeWeekStartsOn: LOCALE_PRESETS["id-short"].weekStartsOn,
    localeTodayText: LOCALE_PRESETS["id-short"].todayText,
    localeLabels: LOCALE_PRESETS["id-short"].labels as CalendarLabels | null,
    localeValue: SHOWCASE.todayIso,
  },

  // --- Section 1 ---
  onBasicChange(e: WechatMiniprogram.CustomEvent<{ value: string | null }>) {
    this.setData({ basicValue: e.detail?.value ?? "" });
  },

  onBasicMonthChange(
    e: WechatMiniprogram.CustomEvent<{ viewDate: string }>,
  ) {
    if (e.detail?.viewDate) {
      this.setData({ basicMonthLabel: e.detail.viewDate });
    }
  },

  onBasicViewChange(
    e: WechatMiniprogram.CustomEvent<{ view: CalendarView }>,
  ) {
    if (e.detail?.view) {
      this.setData({ basicView: e.detail.view });
    }
  },

  onSelectSwipeDir(e: WechatMiniprogram.TouchEvent) {
    const dir = e.currentTarget.dataset?.dir as
      | CalendarSwipeDirection
      | undefined;
    if (dir) {
      this.setData({ basicSwipeDir: dir });
    }
  },

  onSelectNav(e: WechatMiniprogram.TouchEvent) {
    const nav = e.currentTarget.dataset?.nav as CalendarNavigation | undefined;
    if (nav) {
      this.setData({ basicNavigation: nav });
    }
  },

  // --- Section 2 ---
  onBookingChange(
    e: WechatMiniprogram.CustomEvent<{
      value: CalendarRangeValue | null;
      complete: boolean;
    }>,
  ) {
    const val = e.detail?.value ?? null;
    const nights =
      val?.start && val?.end ? Math.max(0, daysBetween(val.start, val.end)) : 0;
    const total = computeBookingTotal(val, SHOWCASE.priceMap);
    this.setData({
      bookingRange: val,
      bookingNights: nights,
      bookingStartLabel: formatShortDate(val?.start),
      bookingEndLabel: val?.end
        ? formatShortDate(val.end)
        : val?.start
          ? "Pick check-out"
          : "Select date",
      bookingTotalPrice: total,
      bookingAvgPrice: nights > 0 ? Math.round(total / nights) : 0,
    });
  },

  onBookingRangeError(
    e: WechatMiniprogram.CustomEvent<CalendarRangeErrorDetails>,
  ) {
    const detail = e.detail;
    let message = "Invalid date range";
    if (detail.reason === "same-day") {
      message = "Check-out must be after check-in (min 1 night).";
    } else if (detail.reason === "min") {
      message = `Minimum stay is ${(detail.minRange ?? 2) - 1} nights.`;
    } else if (detail.reason === "max") {
      message = `Maximum stay is ${(detail.maxRange ?? 8) - 1} nights.`;
    } else if (detail.reason === "disabled-in-range") {
      message = "Selected range includes sold-out dates.";
    }
    toast.add({
      title: "Booking rule",
      description: message,
      color: "warning",
      variant: "soft",
      duration: 2200,
    });
  },

  onClearBooking() {
    this.setData({
      bookingRange: null,
      bookingNights: 0,
      bookingTotalPrice: 0,
      bookingAvgPrice: 0,
      bookingStartLabel: "Select date",
      bookingEndLabel: "Select date",
    });
  },

  onConfirmBooking() {
    if (!this.data.bookingRange?.start || !this.data.bookingRange?.end) {
      toast.add({
        title: "Select stay dates",
        description: "Pick both check-in and check-out dates first.",
        color: "info",
        variant: "soft",
        duration: 1800,
      });
      return;
    }
    toast.add({
      title: "Stay selected",
      description: `${this.data.bookingStartLabel} → ${this.data.bookingEndLabel} (${this.data.bookingNights} nights · $${this.data.bookingTotalPrice})`,
      color: "success",
      variant: "soft",
      duration: 2400,
    });
  },

  // --- Section 3 ---
  onMultiChange(e: WechatMiniprogram.CustomEvent<{ value: string[] }>) {
    this.setData({ multiValue: e.detail?.value ?? [] });
  },

  onMultiRangeError() {
    toast.add({
      title: "Selection limit",
      description: "You can select up to 4 dates.",
      color: "info",
      variant: "soft",
      duration: 2000,
    });
  },

  onSelectGranularity(e: WechatMiniprogram.TouchEvent) {
    const gran = e.currentTarget.dataset?.gran as
      | CalendarGranularity
      | undefined;
    if (!gran) return;
    this.setData({
      granularity: gran,
      granularityValue: null,
    });
  },

  onGranularityChange(e: WechatMiniprogram.CustomEvent<{ value: any }>) {
    this.setData({ granularityValue: e.detail?.value ?? "" });
  },

  // --- Section 4 ---
  onNativeSingleChange(
    e: WechatMiniprogram.CustomEvent<{ value: string | null }>,
  ) {
    this.setData({ nativeSingleValue: e.detail?.value ?? "" });
  },

  onNativeRangeChange(
    e: WechatMiniprogram.CustomEvent<{ value: CalendarRangeValue | null }>,
  ) {
    const val = e.detail?.value ?? null;
    const text = val?.start
      ? val.end
        ? `${val.start} → ${val.end}`
        : val.start
      : "None";
    this.setData({
      nativeRangeValue: val,
      nativeRangeText: text,
    });
  },

  onNativeDisabledChange(
    e: WechatMiniprogram.CustomEvent<{ value: string | null }>,
  ) {
    this.setData({ nativeDisabledValue: e.detail?.value ?? "" });
  },

  // --- Section 5 ---
  onSelectVariant(e: WechatMiniprogram.TouchEvent) {
    const variant = e.currentTarget.dataset?.variant as
      | CalendarVariant
      | undefined;
    if (variant) this.setData({ activeVariant: variant });
  },

  onSelectColor(e: WechatMiniprogram.TouchEvent) {
    const color = e.currentTarget.dataset?.color as CalendarColor | undefined;
    if (color) this.setData({ activeColor: color });
  },

  onStyledChange(
    e: WechatMiniprogram.CustomEvent<{ value: CalendarRangeValue | null }>,
  ) {
    this.setData({ styledRange: e.detail?.value ?? null });
  },

  onOpenDrawer() {
    this.setData({ drawerOpen: true });
  },

  onDrawerOpenChange(e: WechatMiniprogram.CustomEvent<{ open: boolean }>) {
    this.setData({ drawerOpen: Boolean(e.detail?.open) });
  },

  onDrawerCalendarChange(
    e: WechatMiniprogram.CustomEvent<{ value: string | null }>,
  ) {
    if (e.detail?.value) {
      this.setData({ drawerValue: e.detail.value });
    }
  },

  onConfirmDrawer() {
    this.setData({ drawerOpen: false });
    toast.add({
      title: "Date confirmed",
      description: `Selected ${this.data.drawerValue}`,
      color: "success",
      variant: "soft",
      duration: 1800,
    });
  },

  // --- Section 6 ---
  onSelectLocalePreset(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset?.locale as
      | "en"
      | "id-short"
      | "id-full"
      | undefined;
    if (!id || !LOCALE_PRESETS[id]) return;
    const preset = LOCALE_PRESETS[id];
    this.setData({
      localePreset: id,
      localeWeekStartsOn: preset.weekStartsOn,
      localeTodayText: preset.todayText,
      localeLabels: preset.labels,
    });
  },

  onLocaleCalendarChange(
    e: WechatMiniprogram.CustomEvent<{ value: string | null }>,
  ) {
    this.setData({ localeValue: e.detail?.value ?? "" });
  },
});
