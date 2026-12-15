import { useToast } from "@code-id-labs/composables";
import type {
  CalendarChangeDetails,
  CalendarRangeErrorDetails,
  CalendarRangeValue,
} from "@code-id-labs/calendar";

interface FormRef {
  submit?: () => Promise<{ valid: boolean; values: Record<string, any> }>;
  reset?: (name?: string | string[]) => void;
}

const toast = useToast();

const TODAY = "2026-12-15";

Page({
  data: {
    today: TODAY,
    basicDate: TODAY as string | null,
    popoverDate: "2026-12-20" as string | null,
    rangeValue: {
      start: "2026-12-18",
      end: "2026-12-22",
    } as CalendarRangeValue | null,
    multipleDates: ["2026-12-15", "2026-12-18", "2026-12-25"] as string[],
    nativeBirthday: "1996-08-17" as string | null,
    nativeMonth: "2026-12" as string | null,
    customStay: {
      start: "2026-12-24",
      end: "2026-12-27",
    } as CalendarRangeValue | null,
    customStayLabel: "2026-12-24 → 2026-12-27",
    formRules: [
      { required: true, message: "Please select a departure date" },
    ],
    formSubmittedText: "",
  },

  onBasicChange(e: WechatMiniprogram.CustomEvent<CalendarChangeDetails>) {
    this.setData({ basicDate: (e.detail.value as string | null) ?? null });
  },

  onPopoverChange(e: WechatMiniprogram.CustomEvent<CalendarChangeDetails>) {
    this.setData({ popoverDate: (e.detail.value as string | null) ?? null });
  },

  onRangeConfirm(e: WechatMiniprogram.CustomEvent<CalendarChangeDetails>) {
    this.setData({
      rangeValue: (e.detail.value as CalendarRangeValue | null) ?? null,
    });
    toast.add({
      title: "Travel dates updated",
      description: e.detail.dates.join(" → "),
      color: "success",
      variant: "soft",
      duration: 1800,
    });
  },

  onRangeError(e: WechatMiniprogram.CustomEvent<CalendarRangeErrorDetails>) {
    const reason = e.detail?.reason;
    const msg =
      reason === "min"
        ? `Select at least ${e.detail.minRange} days`
        : reason === "max"
          ? `Maximum ${e.detail.maxRange} days allowed`
          : reason === "same-day"
            ? "Check-out must be after check-in"
            : "Selection limit reached";
    toast.add({
      title: "Invalid range",
      description: msg,
      color: "warning",
      variant: "soft",
      duration: 1800,
    });
  },

  onMultipleChange(e: WechatMiniprogram.CustomEvent<CalendarChangeDetails>) {
    this.setData({
      multipleDates: Array.isArray(e.detail.value) ? e.detail.value : [],
    });
  },

  onNativeBirthdayConfirm(
    e: WechatMiniprogram.CustomEvent<CalendarChangeDetails>,
  ) {
    this.setData({
      nativeBirthday: (e.detail.value as string | null) ?? null,
    });
  },

  onNativeMonthConfirm(e: WechatMiniprogram.CustomEvent<CalendarChangeDetails>) {
    this.setData({
      nativeMonth: (e.detail.value as string | null) ?? null,
    });
  },

  onCustomStayChange(e: WechatMiniprogram.CustomEvent<CalendarChangeDetails>) {
    const val = (e.detail.value as CalendarRangeValue | null) ?? null;
    const label =
      val?.start && val?.end
        ? `${val.start} → ${val.end}`
        : val?.start || "Select stay dates";
    this.setData({
      customStay: val,
      customStayLabel: label,
    });
  },

  getDpForm(): FormRef | null {
    return this.selectComponent("#dpForm") as FormRef | null;
  },

  async onSubmitForm() {
    const result = await this.getDpForm()?.submit?.();
    if (result?.valid) {
      this.setData({
        formSubmittedText: JSON.stringify(result.values),
      });
      toast.add({
        title: "Form submitted",
        description: `Departure: ${result.values.departure}`,
        color: "success",
        variant: "soft",
        duration: 2000,
      });
    }
  },

  onResetForm() {
    this.getDpForm()?.reset?.();
    this.setData({ formSubmittedText: "" });
  },
});
