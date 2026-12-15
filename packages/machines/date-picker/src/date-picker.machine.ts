import {
  buildChangeDetails,
  hasCalendarValue,
  normalizeCalendarValue,
  type CalendarValue,
} from "@code-id-labs/calendar";
import { createMachine } from "@code-id-labs/core";
import {
  cleanupFormFieldSync,
  createFormFieldComputed,
  hasFormFieldErrors,
  setupFormFieldSync,
} from "@code-id-labs/form/context";
import { isEqual, isNotEmpty, isNotNull } from "@code-id-labs/utils";
import { defaultDatePickerProps } from "./date-picker.props";
import type {
  DatePickerMachine,
  DatePickerSchema,
} from "./date-picker.types";
import {
  isRangeIncomplete,
  isValueComplete,
  resolveConfirmable,
  resolveNativeFallbackValue,
  resolveShouldCloseOnSelect,
} from "./date-picker.utils";

const DEFAULT_CLOSE_DURATION = 300;

const closedTransitions = {
  OPEN: {
    guard: "isInteractive" as const,
    target: "open" as const,
    actions: ["invokeOnOpen" as const],
  },
  TOGGLE: {
    guard: "isInteractive" as const,
    target: "open" as const,
    actions: ["invokeOnOpen" as const],
  },
};

export const datePickerMachine: DatePickerMachine =
  createMachine<DatePickerSchema>({
    props: ({ props }) => ({
      ...defaultDatePickerProps,
      ...props,
    }),

    initialState: ({ prop }) => {
      const rawOpen = prop("open");
      const isOpen = isNotNull(rawOpen)
        ? Boolean(rawOpen)
        : Boolean(prop("defaultOpen"));
      return isOpen ? "open" : "closed";
    },

    refs: ({ prop }) => {
      const selectionMode = prop("selectionMode") ?? "single";
      const granularity = prop("granularity") ?? "day";
      const rawVal = prop("value");
      const rawDefault = prop("defaultValue");
      const initialValue =
        isNotNull(rawVal) && rawVal !== ""
          ? normalizeCalendarValue(rawVal, selectionMode, granularity)
          : normalizeCalendarValue(rawDefault, selectionMode, granularity);

      return {
        initialValue,
        formField: undefined,
      };
    },

    context: ({ prop, bindable, getRefs }) => {
      const initMode = prop("selectionMode") ?? "single";
      const initGran = prop("granularity") ?? "day";
      const initRawVal = prop("value");
      let hasControlledValue = isNotNull(initRawVal) && initRawVal !== "";
      const initialResolved = hasControlledValue
        ? normalizeCalendarValue(initRawVal, initMode, initGran)
        : normalizeCalendarValue(prop("defaultValue"), initMode, initGran);

      return {
        value: bindable<CalendarValue>(() => {
          const selectionMode = prop("selectionMode") ?? "single";
          const granularity = prop("granularity") ?? "day";
          const nextRawVal = prop("value");
          if (isNotNull(nextRawVal) && nextRawVal !== "") {
            hasControlledValue = true;
          }
          const controlledVal = hasControlledValue
            ? normalizeCalendarValue(nextRawVal, selectionMode, granularity)
            : undefined;
          const defaultVal = hasControlledValue
            ? (controlledVal ?? null)
            : normalizeCalendarValue(
                prop("defaultValue"),
                selectionMode,
                granularity,
              );

          return {
            value: controlledVal,
            defaultValue: defaultVal,
            isEqual,
            onChange: (nextVal) => {
              const mode = prop("selectionMode") ?? "single";
              prop("onChange")?.(buildChangeDetails(nextVal, mode));
              const formField = getRefs().get("formField");
              if (formField) {
                formField.emitInput(nextVal);
                formField.emitChange(nextVal);
              }
            },
          };
        }),

        draftValue: bindable<CalendarValue>(() => ({
          defaultValue: initialResolved,
          isEqual,
        })),

        invalid: bindable<boolean>(() => {
          const rawInvalid = prop("invalid");
          return {
            value: isNotEmpty(rawInvalid) ? Boolean(rawInvalid) : undefined,
            defaultValue: false,
          };
        }),
      };
    },

    computed: {
      ...createFormFieldComputed("date-picker"),
      isInvalid: ({ prop, refs, context, scope }) =>
        Boolean(
          context.get("invalid") ||
            hasFormFieldErrors(prop, refs, scope, "date-picker"),
        ),
      isDisabled: ({ prop, computed }) =>
        Boolean(
          computed("formDisabled") ||
            computed("fieldDisabled") ||
            prop("disabled"),
        ),
      isReadOnly: ({ prop, computed }) =>
        Boolean(prop("readOnly") || computed("formReadOnly")),
      isInteractive: ({ computed }) =>
        !computed("isDisabled") && !computed("isReadOnly"),
      isOpen: ({ state }) => state.hasTag("open"),
      isVisible: ({ state }) =>
        state.hasTag("open") || state.hasTag("closing"),
      isConfirmable: ({ prop }) =>
        resolveConfirmable(prop("confirmable"), prop("mode") ?? "sheet"),
      changeDetails: ({ context, prop }) =>
        buildChangeDetails(
          context.get("value"),
          prop("selectionMode") ?? "single",
        ),
      hasValue: ({ context }) => hasCalendarValue(context.get("value")),
      isComplete: ({ computed }) => computed("changeDetails").complete,
      calendarValue: ({ context, computed, prop }) => {
        const visible = computed("isVisible");
        if (computed("isConfirmable")) {
          return visible ? context.get("draftValue") : context.get("value");
        }
        const draft = context.get("draftValue");
        if (
          visible &&
          isRangeIncomplete(draft, prop("selectionMode") ?? "single")
        ) {
          return draft;
        }
        return context.get("value");
      },
      canConfirm: ({ context, computed, prop }) => {
        if (!computed("isInteractive")) return false;
        if (prop("mode") === "native") return true;
        return isValueComplete(
          context.get("draftValue"),
          prop("selectionMode") ?? "single",
        );
      },
      isClearable: ({ prop, computed }) =>
        Boolean(
          prop("clearable") && computed("isInteractive") && computed("hasValue"),
        ),
    },

    entry: ["setupFormField"],
    exit: ["cleanupFormField"],

    watch: ({ prop, state, track }) => {
      track([() => prop("open")], () => {
        const rawOpen = prop("open");
        if (!isNotNull(rawOpen)) return;

        const shouldBeOpen = Boolean(rawOpen);
        const isCurrentlyOpen = state.hasTag("open");
        if (shouldBeOpen && !isCurrentlyOpen) {
          state.set("open");
        } else if (!shouldBeOpen && isCurrentlyOpen) {
          state.set("closing");
        }
      });
    },

    on: {
      SET_VALUE: {
        guard: "isInteractive",
        actions: ["setValue"],
      },
      CLEAR_VALUE: {
        guard: "isInteractive",
        actions: ["clearValue"],
      },
      RESET_VALUE: {
        target: "closed",
        actions: ["resetValue"],
      },
    },

    states: {
      closed: {
        tags: ["closed"],
        on: closedTransitions,
      },

      open: {
        tags: ["open"],
        entry: ["syncDraft", "emitFocus"],
        on: {
          CLOSE: {
            target: "closing",
            actions: ["restoreDraft", "invokeOnClose", "emitBlur"],
          },
          TOGGLE: {
            target: "closing",
            actions: ["restoreDraft", "invokeOnClose", "emitBlur"],
          },
          "BACKDROP.TAP": {
            target: "closing",
            guard: "closeOnBackdropClick",
            actions: [
              "emitCancelBackdrop",
              "restoreDraft",
              "invokeOnClose",
              "emitBlur",
            ],
          },
          "CALENDAR.SELECT": {
            guard: "isInteractive",
            actions: ["emitCalendarSelect"],
          },
          "CALENDAR.CHANGE": [
            {
              guard: "isInteractiveConfirmable",
              actions: ["updateDraftFromCalendar"],
            },
            {
              guard: "shouldCloseAfterCalendarChange",
              target: "closing",
              actions: ["commitCalendarChange", "invokeOnClose", "emitBlur"],
            },
            {
              guard: "isInteractive",
              actions: ["commitCalendarChange"],
            },
          ],
          CONFIRM: {
            guard: "canConfirm",
            target: "closing",
            actions: ["confirmDraft", "invokeOnClose", "emitBlur"],
          },
          CANCEL: {
            target: "closing",
            actions: [
              "emitCancelAction",
              "restoreDraft",
              "invokeOnClose",
              "emitBlur",
            ],
          },
        },
      },

      closing: {
        tags: ["closing"],
        effects: ["waitForCloseAnimation"],
        on: {
          ANIMATION_END: {
            target: "closed",
            actions: ["invokeOnExitComplete"],
          },
          ...closedTransitions,
        },
      },
    },

    implementations: {
      guards: {
        isInteractive: ({ computed }) => computed("isInteractive"),
        closeOnBackdropClick: ({ prop }) => prop("closeOnBackdropClick"),
        isInteractiveConfirmable: ({ computed }) =>
          computed("isInteractive") && computed("isConfirmable"),
        canConfirm: ({ computed }) => computed("canConfirm"),
        shouldCloseAfterCalendarChange: ({ prop, computed, event }) => {
          if (
            !computed("isInteractive") ||
            computed("isConfirmable") ||
            event.type !== "CALENDAR.CHANGE"
          ) {
            return false;
          }
          return resolveShouldCloseOnSelect(
            prop("closeOnSelect"),
            prop("selectionMode") ?? "single",
            Boolean(event.details?.complete),
          );
        },
      },

      actions: {
        setupFormField: ({ context, prop, refs, scope, computed, action }) => {
          setupFormFieldSync(
            {
              component: prop("component"),
              getHost: () => prop("formContext"),
              id: scope.id ?? "date-picker",
              getFormId: () => prop("form") || "",
              getName: () => prop("name") || "",
              getValue: () => context.get("value"),
              setValue: (rawVal: unknown) => {
                const normalized = normalizeCalendarValue(
                  rawVal as CalendarValue,
                  prop("selectionMode") ?? "single",
                  prop("granularity") ?? "day",
                );
                context.set("value", normalized);
                context.set("draftValue", normalized);
              },
              resetValue: () => {
                action(["resetValue"]);
              },
              getRules: () => prop("rules") ?? [],
              getValidateOn: () => prop("validateOn") ?? undefined,
              isDisabled: () => computed("isDisabled"),
            },
            refs,
          );
        },

        cleanupFormField: ({ refs }) => {
          cleanupFormFieldSync(refs);
        },

        invokeOnOpen: ({ prop }) => {
          prop("onOpenChange")?.({ open: true });
        },

        invokeOnClose: ({ prop }) => {
          prop("onOpenChange")?.({ open: false });
        },

        invokeOnExitComplete: ({ prop }) => {
          prop("onExitComplete")?.();
        },

        emitFocus: ({ context, refs }) => {
          refs.get("formField")?.emitFocus(context.get("value"));
        },

        emitBlur: ({ context, refs }) => {
          refs.get("formField")?.emitBlur(context.get("value"));
        },

        syncDraft: ({ context }) => {
          context.set("draftValue", context.get("value"));
        },

        restoreDraft: ({ context }) => {
          context.set("draftValue", context.get("value"));
        },

        emitCancelBackdrop: ({ prop, computed }) => {
          if (computed("isConfirmable")) {
            prop("onCancel")?.({ trigger: "backdrop" });
          }
        },

        emitCancelAction: ({ prop, event }) => {
          if (event.type === "CANCEL") {
            prop("onCancel")?.({ trigger: event.trigger ?? "cancel" });
          }
        },

        emitCalendarSelect: ({ prop, event }) => {
          if (event.type !== "CALENDAR.SELECT") return;
          prop("onSelect")?.(event.details);
        },

        updateDraftFromCalendar: ({ context, prop, event }) => {
          if (event.type !== "CALENDAR.CHANGE") return;
          const normalized = normalizeCalendarValue(
            event.details?.value,
            prop("selectionMode") ?? "single",
            prop("granularity") ?? "day",
          );
          context.set("draftValue", normalized);
        },

        commitCalendarChange: ({ context, prop, event }) => {
          if (event.type !== "CALENDAR.CHANGE") return;
          const selectionMode = prop("selectionMode") ?? "single";
          const normalized = normalizeCalendarValue(
            event.details?.value,
            selectionMode,
            prop("granularity") ?? "day",
          );
          context.set("draftValue", normalized);
          if (!isRangeIncomplete(normalized, selectionMode)) {
            context.set("value", normalized);
          }
        },

        confirmDraft: ({ context, prop }) => {
          const selectionMode = prop("selectionMode") ?? "single";
          const granularity = prop("granularity") ?? "day";
          const draft = context.get("draftValue");
          const committed =
            prop("mode") === "native"
              ? resolveNativeFallbackValue({
                  draftValue: draft,
                  selectionMode,
                  granularity,
                  minDate: prop("minDate"),
                  maxDate: prop("maxDate"),
                  today: prop("today"),
                  calendarPlaceholder: prop("calendarPlaceholder"),
                })
              : draft;

          context.set("draftValue", committed);
          prop("onConfirm")?.(buildChangeDetails(committed, selectionMode));
          context.set("value", committed);
        },

        setValue: ({ context, prop, event }) => {
          if (event.type !== "SET_VALUE") return;
          const normalized = normalizeCalendarValue(
            event.value,
            prop("selectionMode") ?? "single",
            prop("granularity") ?? "day",
          );
          context.set("draftValue", normalized);
          context.set("value", normalized);
        },

        clearValue: ({ context, prop }) => {
          const empty: CalendarValue =
            prop("selectionMode") === "multiple" ? [] : null;
          context.set("draftValue", empty);
          context.set("value", empty);
          prop("onClear")?.({});
        },

        resetValue: ({ context, prop, refs }) => {
          const initial =
            refs.get("initialValue") ??
            normalizeCalendarValue(
              prop("defaultValue"),
              prop("selectionMode") ?? "single",
              prop("granularity") ?? "day",
            );
          context.set("draftValue", initial);
          context.set("value", initial);
          context.set("invalid", false);
        },
      },

      effects: {
        waitForCloseAnimation: ({ send, prop }) => {
          let cancelled = false;
          const explicitDuration = prop("duration");
          const delay =
            typeof explicitDuration === "number" && explicitDuration >= 0
              ? explicitDuration
              : DEFAULT_CLOSE_DURATION;

          const timer = setTimeout(() => {
            if (!cancelled) {
              send({ type: "ANIMATION_END" });
            }
          }, delay);

          return () => {
            cancelled = true;
            clearTimeout(timer);
          };
        },
      },
    },
  });
