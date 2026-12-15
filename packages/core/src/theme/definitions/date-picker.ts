import {
  DEFAULT_THEME_COLORS,
  defineTheme,
  type ThemeOptions,
} from "../../theme";

export default function datePickerTheme(options: ThemeOptions = {}) {
  const colors = (options.colors ?? DEFAULT_THEME_COLORS) as readonly string[];
  const errorColor = options.errorColor ?? "danger";

  return defineTheme({
    slots: {
      root: "relative w-full",
      trigger: "w-full cursor-pointer select-none",
      base: "relative w-full min-h-0 flex items-center justify-between overflow-hidden box-border rounded-md border text-highlighted transition-colors cursor-pointer select-none focus:outline-none",
      leading: "shrink-0 flex items-center justify-center text-dimmed",
      leadingIcon:
        "inline-flex items-center justify-center shrink-0 leading-none",
      value: "flex-1 min-w-0 truncate text-left text-inherit",
      placeholder: "flex-1 min-w-0 truncate text-left text-dimmed",
      trailing: "shrink-0 flex items-center justify-center gap-1 text-dimmed",
      trailingIcon:
        "inline-flex items-center justify-center shrink-0 leading-none",
      iconInner: "w-full h-full block",
      loadingIcon: "w-full h-full block animate-spin",
      content: "w-[320px] max-w-[92vw] p-0 overflow-hidden",
      header: "px-3 py-2 border-b border-muted box-border",
      headerExtra: "px-3 pt-2 box-border",
      popoverBody: "w-full p-2 box-border",
      footer:
        "px-3 py-2 border-t border-muted flex items-center justify-end gap-2 box-border",
      sheetRoot:
        "fixed inset-0 z-picker flex items-end justify-center overflow-hidden overscroll-contain box-border",
      sheetBackdrop: "fixed inset-0 bg-black/40",
      sheetContent:
        "relative z-10 flex flex-col w-full bg-default rounded-t-xl shadow-lg box-border overflow-hidden pb-[env(safe-area-inset-bottom)]",
      sheetHeader:
        "flex items-center justify-between px-4 py-3 border-b border-muted shrink-0 box-border w-full",
      sheetCancel:
        "text-sm text-muted px-1 py-0.5 cursor-pointer select-none active:opacity-70 shrink-0",
      sheetTitle:
        "flex-1 min-w-0 text-center text-base font-semibold text-highlighted truncate px-2",
      sheetConfirm:
        "text-sm font-semibold px-1 py-0.5 cursor-pointer select-none active:opacity-70 shrink-0",
      sheetConfirmDisabled: "opacity-40 pointer-events-none",
      sheetClose:
        "inline-flex items-center justify-center size-7 rounded-md text-muted cursor-pointer select-none active:bg-elevated shrink-0",
      sheetBody: "w-full bg-default px-3 py-2 box-border overflow-hidden",
      sheetFooter:
        "px-4 py-3 border-t border-muted shrink-0 box-border w-full",
    },
    variants: {
      color: Object.assign(
        Object.fromEntries(
          colors.map((color) => [
            color,
            {
              sheetConfirm: `text-${color}`,
            },
          ]),
        ),
        {
          neutral: {
            sheetConfirm: "text-highlighted",
          },
        },
      ),
      variant: {
        outline: {
          base: "bg-default text-highlighted border-accented",
        },
        soft: {
          base: "bg-elevated text-highlighted border-transparent",
        },
        subtle: {
          base: "bg-elevated text-highlighted border-accented",
        },
        ghost: {
          base: "bg-transparent text-highlighted border-transparent",
        },
        none: {
          base: "bg-transparent text-highlighted border-0",
        },
      },
      size: {
        xs: {
          base: "h-7 text-xs px-2 gap-1",
          leadingIcon: "size-3",
          trailingIcon: "size-3",
        },
        sm: {
          base: "h-8 text-xs px-2.5 gap-1.5",
          leadingIcon: "size-4",
          trailingIcon: "size-4",
        },
        md: {
          base: "h-9 text-sm px-3 gap-1.5",
          leadingIcon: "size-4",
          trailingIcon: "size-4",
        },
        lg: {
          base: "h-10 text-base px-3.5 gap-2",
          leadingIcon: "size-5",
          trailingIcon: "size-5",
        },
        xl: {
          base: "h-11 text-lg px-4 gap-2",
          leadingIcon: "size-5",
          trailingIcon: "size-5",
        },
      },
      open: {
        true: {
          root: "z-50",
          sheetBackdrop: "cui-dp-backdrop-enter opacity-100 pointer-events-auto",
          sheetContent: "cui-dp-sheet-open cui-dp-sheet-enter",
        },
        false: {
          sheetBackdrop: "cui-dp-backdrop-exit opacity-0 pointer-events-none",
          sheetContent: "cui-dp-sheet-closed cui-dp-sheet-exit",
        },
      },
      highlight: {
        true: {},
        false: {},
      },
      disabled: {
        true: {
          root: "opacity-60 cursor-not-allowed",
          base: "cursor-not-allowed bg-elevated text-dimmed pointer-events-none",
          trigger: "cursor-not-allowed pointer-events-none",
        },
        false: {},
      },
      invalid: {
        true: {},
        false: {},
      },
    },
    compoundVariants: [
      ...colors.map((color) => ({
        color,
        highlight: true as const,
        class: {
          base: `border-${color} ring-2 ring-${color}/20`,
        },
      })),
      {
        color: "neutral" as const,
        highlight: true as const,
        class: {
          base: "border-inverted ring-2 ring-inverted/20",
        },
      },
      ...colors.map((color) => ({
        color,
        open: true as const,
        class: {
          base: `border-${color} ring-2 ring-${color}/20`,
        },
      })),
      {
        color: "neutral" as const,
        open: true as const,
        class: {
          base: "border-inverted ring-2 ring-inverted/20",
        },
      },
      {
        variant: "ghost" as const,
        open: true as const,
        class: {
          base: "border-transparent ring-0",
        },
      },
      {
        variant: "none" as const,
        open: true as const,
        class: {
          base: "border-0 ring-0",
        },
      },
      {
        invalid: true as const,
        class: {
          base: `border-${errorColor} ring-2 ring-${errorColor}/20`,
        },
      },
    ],
    defaultVariants: {
      variant: "outline",
      color: "primary",
      size: "md",
      open: false,
      highlight: false,
      disabled: false,
      invalid: false,
    },
  });
}
