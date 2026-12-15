import { describe, expect, it } from "vitest";
import { datePickerTheme, getIcon } from "../src";

describe("datePickerTheme & calendar icon (@code-id-labs/core)", () => {
  it("provides trigger, popover, and sheet slots", () => {
    const theme = datePickerTheme();
    expect(theme.slots).toHaveProperty("root");
    expect(theme.slots).toHaveProperty("trigger");
    expect(theme.slots).toHaveProperty("base");
    expect(theme.slots).toHaveProperty("value");
    expect(theme.slots).toHaveProperty("placeholder");
    expect(theme.slots).toHaveProperty("content");
    expect(theme.slots).toHaveProperty("sheetRoot");
    expect(theme.slots).toHaveProperty("sheetBackdrop");
    expect(theme.slots).toHaveProperty("sheetContent");
    expect(theme.slots).toHaveProperty("sheetHeader");
    expect(theme.slots).toHaveProperty("sheetConfirm");
    expect(theme.slots).toHaveProperty("sheetBody");
  });

  it("exposes expected variants, sizes, defaultVariants, and compoundVariants", () => {
    const theme = datePickerTheme();
    expect(theme.defaultVariants).toEqual({
      variant: "outline",
      color: "primary",
      size: "md",
      open: false,
      highlight: false,
      disabled: false,
      invalid: false,
    });
    expect(Object.keys(theme.variants.variant)).toEqual([
      "outline",
      "soft",
      "subtle",
      "ghost",
      "none",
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
    expect(theme.compoundVariants.length).toBeGreaterThanOrEqual(15);
  });

  it("resolves built-in calendar icon preset", () => {
    expect(getIcon("calendar")).toBe("i-lucide-calendar");
  });
});
