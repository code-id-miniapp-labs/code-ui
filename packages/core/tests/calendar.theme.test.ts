import { describe, expect, it } from "vitest";
import { calendarTheme } from "../src";

describe("calendarTheme (@code-id-labs/core)", () => {
  it("provides custom grid, panel, and native picker-view slots", () => {
    const theme = calendarTheme();
    expect(theme.slots).toHaveProperty("root");
    expect(theme.slots).toHaveProperty("header");
    expect(theme.slots).toHaveProperty("heading");
    expect(theme.slots).toHaveProperty("swiper");
    expect(theme.slots).toHaveProperty("scrollView");
    expect(theme.slots).toHaveProperty("grid");
    expect(theme.slots).toHaveProperty("cell");
    expect(theme.slots).toHaveProperty("cellTrigger");
    expect(theme.slots).toHaveProperty("cellSelected");
    expect(theme.slots).toHaveProperty("cellRangeStart");
    expect(theme.slots).toHaveProperty("cellRangeMiddle");
    expect(theme.slots).toHaveProperty("cellRangeEnd");
    expect(theme.slots).toHaveProperty("cellUnavailable");
    expect(theme.slots).toHaveProperty("panelGrid");
    expect(theme.slots).toHaveProperty("panelTrigger");
    expect(theme.slots).toHaveProperty("nativeRangeTabs");
    expect(theme.slots).toHaveProperty("pickerView");
  });

  it("exposes expected variants, sizes, defaultVariants, and neutral/color compound variants", () => {
    const theme = calendarTheme();
    expect(theme.defaultVariants).toEqual({
      color: "primary",
      variant: "solid",
      size: "md",
      disabled: false,
      subtext: false,
    });
    expect(Object.keys(theme.variants.variant)).toEqual([
      "solid",
      "outline",
      "soft",
      "subtle",
    ]);
    expect(Object.keys(theme.variants.size)).toEqual([
      "xs",
      "sm",
      "md",
      "lg",
      "xl",
    ]);
    expect(theme.variants.color).toHaveProperty("primary");
    expect(theme.variants.color).toHaveProperty("neutral");
    expect(theme.compoundVariants.length).toBeGreaterThanOrEqual(28);
  });
});
