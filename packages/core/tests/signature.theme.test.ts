import { describe, expect, it } from "vitest";
import { getIcon, signatureTheme } from "../src";

describe("signatureTheme (@code-id-labs/core)", () => {
  it("provides all expected signature pad slots", () => {
    const theme = signatureTheme();
    expect(Object.keys(theme.slots)).toEqual([
      "root",
      "label",
      "control",
      "canvas",
      "placeholder",
      "guide",
      "controls",
      "undoTrigger",
      "clearTrigger",
      "triggerIcon",
      "footer",
    ]);
  });

  it("exposes expected variants, sizes, defaultVariants, and compoundVariants", () => {
    const theme = signatureTheme();
    expect(theme.defaultVariants).toEqual({
      color: "primary",
      variant: "outline",
      size: "md",
      drawing: false,
      highlight: false,
      disabled: false,
      readOnly: false,
      invalid: false,
    });
    expect(Object.keys(theme.variants.variant)).toEqual([
      "outline",
      "soft",
      "subtle",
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
    expect(theme.compoundVariants.length).toBeGreaterThanOrEqual(14);
  });

  it("resolves undo and rotateCcw default icon presets", () => {
    expect(getIcon("undo")).toBe("i-lucide-undo-2");
    expect(getIcon("rotateCcw")).toBe("i-lucide-rotate-ccw");
  });
});
