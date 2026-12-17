import {
  DEFAULT_THEME_COLORS,
  defineTheme,
  type ThemeOptions,
} from "../../theme";

export default function signatureTheme(options: ThemeOptions = {}) {
  const colors = (options.colors ?? DEFAULT_THEME_COLORS) as readonly string[];
  const errorColor = options.errorColor ?? "danger";

  return defineTheme({
    slots: {
      root: "relative flex flex-col gap-1.5 w-full",
      label: "font-medium text-highlighted",
      control:
        "relative w-full overflow-hidden rounded-md border transition-colors select-none",
      canvas: "relative z-10 block w-full h-full",
      placeholder:
        "pointer-events-none absolute inset-0 z-0 flex items-center justify-center px-4 text-center text-dimmed select-none",
      guide:
        "pointer-events-none absolute inset-x-4 bottom-6 z-0 border-b border-dashed border-accented",
      controls:
        "absolute top-2 right-2 z-20 flex items-center gap-1.5 transition-opacity",
      undoTrigger:
        "inline-flex items-center justify-center rounded-md border border-default bg-default/90 text-muted active:bg-elevated transition-colors",
      clearTrigger:
        "inline-flex items-center justify-center rounded-md border border-default bg-default/90 text-muted active:bg-elevated transition-colors",
      triggerIcon: "shrink-0",
      footer: "flex items-center justify-between gap-2",
    },
    variants: {
      color: Object.assign(
        Object.fromEntries(colors.map((color) => [color, {}])),
        { neutral: {} },
      ),
      variant: {
        outline: {
          control: "bg-default border-default",
        },
        soft: {
          control: "bg-elevated border-transparent",
        },
        subtle: {
          control: "bg-elevated border-default",
        },
        none: {
          control: "bg-transparent border-transparent",
        },
      },
      size: {
        xs: {
          label: "text-xs",
          control: "h-28",
          placeholder: "text-xs",
          guide: "bottom-4 inset-x-3",
          undoTrigger: "h-6 px-1.5 text-2xs gap-1",
          clearTrigger: "h-6 px-1.5 text-2xs gap-1",
          triggerIcon: "w-3 h-3",
        },
        sm: {
          label: "text-xs",
          control: "h-36",
          placeholder: "text-xs",
          guide: "bottom-5 inset-x-3.5",
          undoTrigger: "h-7 px-2 text-xs gap-1",
          clearTrigger: "h-7 px-2 text-xs gap-1",
          triggerIcon: "w-3.5 h-3.5",
        },
        md: {
          label: "text-sm",
          control: "h-44",
          placeholder: "text-sm",
          guide: "bottom-6 inset-x-4",
          undoTrigger: "h-7 px-2 text-xs gap-1",
          clearTrigger: "h-7 px-2 text-xs gap-1",
          triggerIcon: "w-3.5 h-3.5",
        },
        lg: {
          label: "text-sm",
          control: "h-56",
          placeholder: "text-base",
          guide: "bottom-7 inset-x-5",
          undoTrigger: "h-8 px-2.5 text-xs gap-1.5",
          clearTrigger: "h-8 px-2.5 text-xs gap-1.5",
          triggerIcon: "w-4 h-4",
        },
        xl: {
          label: "text-base",
          control: "h-72",
          placeholder: "text-base",
          guide: "bottom-8 inset-x-6",
          undoTrigger: "h-8 px-2.5 text-sm gap-1.5",
          clearTrigger: "h-8 px-2.5 text-sm gap-1.5",
          triggerIcon: "w-4 h-4",
        },
      },
      drawing: {
        true: {},
        false: {},
      },
      highlight: {
        true: {},
        false: {},
      },
      disabled: {
        true: {
          root: "opacity-60 cursor-not-allowed",
          control: "bg-elevated cursor-not-allowed",
        },
        false: {},
      },
      readOnly: {
        true: {
          control: "bg-muted",
        },
        false: {},
      },
      invalid: {
        true: {
          control: `border-${errorColor} ring-2 ring-${errorColor}/20`,
        },
        false: {},
      },
    },
    compoundVariants: [
      ...colors.map((color) => ({
        color,
        drawing: true as const,
        invalid: false as const,
        class: {
          control: `border-${color} ring-2 ring-${color}/20`,
        },
      })),
      {
        color: "neutral" as const,
        drawing: true as const,
        invalid: false as const,
        class: {
          control: "border-inverted ring-2 ring-inverted/20",
        },
      },
      ...colors.map((color) => ({
        color,
        highlight: true as const,
        invalid: false as const,
        class: {
          control: `border-${color} ring-2 ring-${color}/20`,
        },
      })),
      {
        color: "neutral" as const,
        highlight: true as const,
        invalid: false as const,
        class: {
          control: "border-inverted ring-2 ring-inverted/20",
        },
      },
    ],
    defaultVariants: {
      color: "primary",
      variant: "outline",
      size: "md",
      drawing: false,
      highlight: false,
      disabled: false,
      readOnly: false,
      invalid: false,
    },
  });
}
