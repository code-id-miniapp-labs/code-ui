import {
  DEFAULT_THEME_COLORS,
  defineTheme,
  type ThemeOptions,
} from "../../theme";

export default function calendarTheme(options: ThemeOptions = {}) {
  const colors = (options.colors ?? DEFAULT_THEME_COLORS) as readonly string[];

  return defineTheme({
    slots: {
      root: "w-full bg-default text-default box-border select-none",
      header: "flex items-center justify-between gap-2 pb-2",
      headerNav: "flex items-center gap-1 shrink-0",
      navButton:
        "inline-flex items-center justify-center rounded-md text-highlighted transition-colors cursor-pointer active:bg-elevated",
      navButtonDisabled: "opacity-35 pointer-events-none",
      navIcon: "shrink-0",
      heading:
        "flex-1 min-w-0 inline-flex items-center justify-center gap-1 font-semibold text-highlighted text-center truncate cursor-pointer active:opacity-70",
      headerExtra: "pb-2 border-b border-muted mb-2",
      body: "w-full box-border",
      weekdays: "grid grid-cols-7 pb-1.5 border-b border-muted/60 mb-1",
      headCell: "text-center font-medium text-muted py-1 min-w-0 truncate px-0.5",
      swiper: "w-full overflow-hidden",
      scrollView: "w-full",
      monthSection: "pb-3",
      monthTitle: "font-semibold text-highlighted px-1 pt-2.5 pb-1.5",
      grid: "grid grid-cols-7 w-full box-border",
      cell: "relative flex items-center justify-center py-0.5 px-0 box-border",
      cellTrigger:
        "relative flex flex-col items-center justify-center rounded-lg font-medium transition-colors cursor-pointer box-border",
      cellDay: "leading-none",
      cellTop: "leading-none text-[9px] font-medium truncate max-w-full",
      cellBottom: "leading-none text-[10px] truncate max-w-full",
      cellDot: "w-1 h-1 rounded-full mt-0.5",
      cellSelected: "",
      cellRangeStart: "",
      cellRangeMiddle: "",
      cellRangeEnd: "",
      cellToday: "font-semibold",
      cellOutside: "text-dimmed opacity-45",
      cellDisabled: "opacity-35 pointer-events-none",
      cellUnavailable: "line-through opacity-45 pointer-events-none",
      panelGrid: "grid grid-cols-3 gap-2 py-2",
      panelCell: "flex items-center justify-center",
      panelTrigger:
        "w-full inline-flex items-center justify-center rounded-md font-medium text-default transition-colors cursor-pointer active:bg-elevated",
      panelTriggerSelected: "",
      panelTriggerToday:
        "border border-accented bg-elevated/50 text-highlighted font-semibold",
      panelTriggerDisabled: "opacity-35 pointer-events-none",
      nativeRangeTabs:
        "grid grid-cols-2 gap-2 p-1 rounded-lg bg-elevated mb-2 box-border",
      nativeRangeTab:
        "flex flex-col items-center justify-center py-1.5 px-2 rounded-md text-center cursor-pointer transition-colors",
      nativeRangeTabActive: "bg-default shadow-xs",
      nativeRangeLabel: "text-2xs text-muted",
      nativeRangeValue: "text-sm font-medium text-highlighted truncate max-w-full",
      pickerView: "w-full",
      pickerColumn: "",
      pickerItem:
        "flex items-center justify-center text-sm text-highlighted truncate px-2 text-center",
      pickerItemDisabled:
        "flex items-center justify-center text-sm text-dimmed opacity-40 truncate px-2 text-center",
      footer: "pt-2 mt-2 border-t border-muted",
    },

    variants: {
      color: Object.assign(
        Object.fromEntries(
          colors.map((color) => [
            color,
            {
              cellDot: `bg-${color}`,
            },
          ]),
        ),
        {
          neutral: {
            cellDot: "bg-inverted",
          },
        },
      ),

      variant: {
        solid: {},
        outline: {},
        soft: {},
        subtle: {},
      },

      size: {
        xs: {
          root: "p-2",
          navButton: "size-6",
          navIcon: "size-3.5",
          heading: "text-xs",
          headCell: "text-2xs",
          monthTitle: "text-xs",
          cell: "h-9",
          cellTrigger: "size-7 text-xs gap-0.5",
          panelTrigger: "h-8 text-xs",
        },
        sm: {
          root: "p-2.5",
          navButton: "size-7",
          navIcon: "size-4",
          heading: "text-sm",
          headCell: "text-xs",
          monthTitle: "text-xs",
          cell: "h-10",
          cellTrigger: "size-8 text-xs gap-0.5",
          panelTrigger: "h-9 text-xs",
        },
        md: {
          root: "p-3",
          navButton: "size-8",
          navIcon: "size-4",
          heading: "text-sm",
          headCell: "text-xs",
          monthTitle: "text-sm",
          cell: "h-11",
          cellTrigger: "size-9 text-sm gap-0.5",
          panelTrigger: "h-10 text-sm",
        },
        lg: {
          root: "p-3.5",
          navButton: "size-9",
          navIcon: "size-5",
          heading: "text-base",
          headCell: "text-sm",
          monthTitle: "text-base",
          cell: "h-12",
          cellTrigger: "size-10 text-base gap-0.5",
          panelTrigger: "h-11 text-base",
        },
        xl: {
          root: "p-4",
          navButton: "size-10",
          navIcon: "size-5",
          heading: "text-lg",
          headCell: "text-sm",
          monthTitle: "text-lg",
          cell: "h-14",
          cellTrigger: "size-11 text-base gap-1",
          panelTrigger: "h-12 text-lg",
        },
      },

      disabled: {
        true: {
          root: "opacity-60 pointer-events-none",
        },
        false: {},
      },

      subtext: {
        true: {
          cell: "h-14",
          cellTrigger: "w-11 h-12 py-0.5 px-0.5",
        },
        false: {},
      },
    },

    compoundVariants: [
      ...colors.map((color) => ({
        color,
        variant: "solid" as const,
        class: {
          cellSelected: `bg-${color} text-inverted`,
          cellRangeStart: `bg-${color} text-inverted min-w-full rounded-r-none`,
          cellRangeEnd: `bg-${color} text-inverted min-w-full rounded-l-none`,
          cellRangeMiddle: `bg-${color}/15 text-${color} min-w-full rounded-none`,
          cellToday: `text-${color}`,
          panelTriggerSelected: `bg-${color} text-inverted`,
          nativeRangeTabActive: `ring-1 ring-${color}`,
        },
      })),
      {
        color: "neutral" as const,
        variant: "solid" as const,
        class: {
          cellSelected: "bg-inverted text-inverted",
          cellRangeStart: "bg-inverted text-inverted min-w-full rounded-r-none",
          cellRangeEnd: "bg-inverted text-inverted min-w-full rounded-l-none",
          cellRangeMiddle: "bg-elevated text-highlighted min-w-full rounded-none",
          cellToday: "text-highlighted underline",
          panelTriggerSelected: "bg-inverted text-inverted",
          nativeRangeTabActive: "ring-1 ring-accented",
        },
      },

      ...colors.map((color) => ({
        color,
        variant: "outline" as const,
        class: {
          cellSelected: `ring-1 ring-inset ring-${color} text-${color} font-semibold`,
          cellRangeStart: `ring-1 ring-inset ring-${color} bg-${color}/10 text-${color} min-w-full rounded-r-none font-semibold`,
          cellRangeEnd: `ring-1 ring-inset ring-${color} bg-${color}/10 text-${color} min-w-full rounded-l-none font-semibold`,
          cellRangeMiddle: `bg-${color}/10 text-${color} min-w-full rounded-none`,
          cellToday: `text-${color}`,
          panelTriggerSelected: `ring-1 ring-inset ring-${color} text-${color}`,
          nativeRangeTabActive: `ring-1 ring-${color}`,
        },
      })),
      {
        color: "neutral" as const,
        variant: "outline" as const,
        class: {
          cellSelected:
            "ring-1 ring-inset ring-accented text-highlighted font-semibold",
          cellRangeStart:
            "ring-1 ring-inset ring-accented bg-elevated text-highlighted min-w-full rounded-r-none font-semibold",
          cellRangeEnd:
            "ring-1 ring-inset ring-accented bg-elevated text-highlighted min-w-full rounded-l-none font-semibold",
          cellRangeMiddle: "bg-elevated text-highlighted min-w-full rounded-none",
          cellToday: "text-highlighted underline",
          panelTriggerSelected: "ring-1 ring-inset ring-accented text-highlighted",
          nativeRangeTabActive: "ring-1 ring-accented",
        },
      },

      ...colors.map((color) => ({
        color,
        variant: "soft" as const,
        class: {
          cellSelected: `bg-${color}/15 text-${color} font-semibold`,
          cellRangeStart: `bg-${color}/20 text-${color} min-w-full rounded-r-none font-semibold`,
          cellRangeEnd: `bg-${color}/20 text-${color} min-w-full rounded-l-none font-semibold`,
          cellRangeMiddle: `bg-${color}/10 text-${color} min-w-full rounded-none`,
          cellToday: `text-${color}`,
          panelTriggerSelected: `bg-${color}/15 text-${color}`,
          nativeRangeTabActive: `ring-1 ring-${color}`,
        },
      })),
      {
        color: "neutral" as const,
        variant: "soft" as const,
        class: {
          cellSelected: "bg-elevated text-highlighted font-semibold",
          cellRangeStart: "bg-elevated text-highlighted min-w-full rounded-r-none font-semibold",
          cellRangeEnd: "bg-elevated text-highlighted min-w-full rounded-l-none font-semibold",
          cellRangeMiddle: "bg-elevated/60 text-highlighted min-w-full rounded-none",
          cellToday: "text-highlighted underline",
          panelTriggerSelected: "bg-elevated text-highlighted",
          nativeRangeTabActive: "ring-1 ring-accented",
        },
      },

      ...colors.map((color) => ({
        color,
        variant: "subtle" as const,
        class: {
          cellSelected: `bg-${color}/15 text-${color} border border-${color} font-semibold`,
          cellRangeStart: `bg-${color}/20 text-${color} border border-${color} min-w-full rounded-r-none font-semibold`,
          cellRangeEnd: `bg-${color}/20 text-${color} border border-${color} min-w-full rounded-l-none font-semibold`,
          cellRangeMiddle: `bg-${color}/10 text-${color} min-w-full rounded-none`,
          cellToday: `text-${color}`,
          panelTriggerSelected: `bg-${color}/15 text-${color} border border-${color}`,
          nativeRangeTabActive: `ring-1 ring-${color}`,
        },
      })),
      {
        color: "neutral" as const,
        variant: "subtle" as const,
        class: {
          cellSelected:
            "bg-elevated text-highlighted ring-1 ring-inset ring-accented font-semibold",
          cellRangeStart:
            "bg-elevated text-highlighted ring-1 ring-inset ring-accented min-w-full rounded-r-none font-semibold",
          cellRangeEnd:
            "bg-elevated text-highlighted ring-1 ring-inset ring-accented min-w-full rounded-l-none font-semibold",
          cellRangeMiddle: "bg-elevated/60 text-highlighted min-w-full rounded-none",
          cellToday: "text-highlighted underline",
          panelTriggerSelected:
            "bg-elevated text-highlighted ring-1 ring-inset ring-accented",
          nativeRangeTabActive: "ring-1 ring-accented",
        },
      },
    ],

    defaultVariants: {
      color: "primary",
      variant: "solid",
      size: "md",
      disabled: false,
      subtext: false,
    },
  });
}
