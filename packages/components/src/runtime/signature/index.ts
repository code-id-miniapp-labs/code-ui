import { computedBehavior, createComponentOptions } from "../_shared/base";
import {
  createMachineBehavior,
  createProperties,
  getApi,
} from "../_shared/machine";
import { withFormField } from "@code-id-labs/miniapp/behaviors/form";
import { createAppThemeBehavior } from "@code-id-labs/miniapp/behaviors/theme";
import {
  signatureMachine,
  connectSignature,
  defaultSignatureProps,
  type SignatureApi,
  type SignaturePointerInput,
  type SignatureSize,
} from "@code-id-labs/signature";
import themeConfig from "virtual:cui/theme/signature";
import { resolveSlots } from "../../utils/ui";
import { tv } from "../../utils/variants";

interface RawTouchItem {
  x?: number;
  y?: number;
  clientX?: number;
  clientY?: number;
  pageX?: number;
  pageY?: number;
  force?: number;
}

interface RawSignatureTouchEvent {
  touches?: RawTouchItem[];
  changedTouches?: RawTouchItem[];
  detail?: {
    x?: number;
    y?: number;
    touches?: RawTouchItem[];
    changedTouches?: RawTouchItem[];
    errMsg?: string;
  };
  timeStamp?: number;
}

function isFiniteNum(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function extractTouchPoint(
  e?: RawSignatureTouchEvent,
  preferChanged = false,
): SignaturePointerInput | null {
  if (!e) return null;
  const primary = preferChanged
    ? e.changedTouches?.length
      ? e.changedTouches
      : e.touches?.length
        ? e.touches
        : e.detail?.changedTouches?.length
          ? e.detail.changedTouches
          : e.detail?.touches
    : e.touches?.length
      ? e.touches
      : e.changedTouches?.length
        ? e.changedTouches
        : e.detail?.touches?.length
          ? e.detail.touches
          : e.detail?.changedTouches;
  const touch = primary?.[0];
  const time =
    isFiniteNum(e.timeStamp) && e.timeStamp > 0 ? e.timeStamp : Date.now();

  if (touch) {
    const hasClient = isFiniteNum(touch.clientX) && isFiniteNum(touch.clientY);
    if (hasClient) {
      return {
        x: touch.clientX as number,
        y: touch.clientY as number,
        relative: false,
        pressure: isFiniteNum(touch.force) ? touch.force : undefined,
        time,
      };
    }
    const hasXY = isFiniteNum(touch.x) && isFiniteNum(touch.y);
    if (hasXY) {
      return {
        x: touch.x as number,
        y: touch.y as number,
        relative: true,
        pressure: isFiniteNum(touch.force) ? touch.force : undefined,
        time,
      };
    }
    if (isFiniteNum(touch.pageX) && isFiniteNum(touch.pageY)) {
      return {
        x: touch.pageX,
        y: touch.pageY,
        relative: false,
        pressure: isFiniteNum(touch.force) ? touch.force : undefined,
        time,
      };
    }
  }

  if (isFiniteNum(e.detail?.x) && isFiniteNum(e.detail?.y)) {
    return {
      x: e.detail.x,
      y: e.detail.y,
      relative: false,
      time,
    };
  }

  return null;
}

function formatCssDimension(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return `${value}px`;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "";
    return /^\d+(?:\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
  }
  return "";
}

const signatureTheme = tv(themeConfig);

const signatureBehavior = createMachineBehavior({
  machine: signatureMachine,
  connect: connectSignature,
  key: "signature",
  omitDataKeys: ["paths", "currentPath"],
  syncProps: ["themeMode"],
  plugins: [withFormField()],
  exportApi: true,
  exportApiKeys: [
    "empty",
    "drawing",
    "ready",
    "strokeCount",
    "canUndo",
    "canRedo",
    "paths",
    "clear",
    "undo",
    "redo",
    "setPaths",
    "resize",
    "redraw",
    "getDataUrl",
    "toTempFilePath",
  ],
});

const appThemeBehavior =
  typeof Behavior !== "undefined" ? createAppThemeBehavior() : ({} as any);

Component(
  createComponentOptions({
    behaviors: [appThemeBehavior, signatureBehavior, computedBehavior],

    slots: {
      label: false,
      placeholder: false,
      guide: false,
      clearTrigger: false,
      clearIcon: false,
      undoTrigger: false,
      undoIcon: false,
      footer: false,
    },

    properties: createProperties(defaultSignatureProps, {
      label: {
        type: String,
        value: "",
      },
      placeholder: {
        type: String,
        value: "Sign here",
      },
      showGuide: {
        type: Boolean,
        value: true,
      },
      showClear: {
        type: Boolean,
        value: true,
      },
      showUndo: {
        type: Boolean,
        value: false,
      },
      clearLabel: {
        type: String,
        value: "",
      },
      undoLabel: {
        type: String,
        value: "",
      },
      clearIcon: {
        type: String,
        value: "rotateCcw",
      },
      undoIcon: {
        type: String,
        value: "undo",
      },
      width: {
        type: String,
        optionalTypes: [Number],
        value: "",
      },
      height: {
        type: String,
        optionalTypes: [Number],
        value: "",
      },
      color: {
        type: String,
        value: "primary",
      },
      variant: {
        type: String,
        value: "outline",
      },
      size: {
        type: String,
        value: "",
      },
      highlight: {
        type: Boolean,
        value: false,
      },
      ariaLabel: {
        type: String,
        value: "Signature pad",
      },
      ui: {
        type: Object,
        value: {},
      },
      className: {
        type: String,
        value: "",
      },
    }),

    computed: {
      resolvedSize(): SignatureSize {
        return (this.data.size || this.data.fieldSize || "md") as SignatureSize;
      },

      controlStyle(): string {
        const parts: string[] = [];
        const width = formatCssDimension(this.data.width);
        const height = formatCssDimension(this.data.height);
        const bg =
          typeof this.data.backgroundColor === "string"
            ? this.data.backgroundColor.trim()
            : "";
        if (width) parts.push(`width: ${width}`);
        if (height) parts.push(`height: ${height}`);
        if (bg) parts.push(`background-color: ${bg}`);
        return parts.join("; ");
      },

      classes() {
        const api = this.data.signature;
        const themeFns = signatureTheme({
          color: this.data.color,
          variant: this.data.variant,
          size: this.data.resolvedSize,
          drawing: Boolean(api?.drawing),
          highlight: Boolean(this.data.highlight),
          disabled: Boolean(api?.disabled ?? this.data.disabled),
          readOnly: Boolean(api?.readOnly ?? this.data.readOnly),
          invalid: Boolean(api?.invalid ?? this.data.invalid),
        });
        return resolveSlots(themeFns, this.data.ui, this.data.className);
      },
    },

    methods: {
      handleTouchStart(e?: RawSignatureTouchEvent) {
        const pt = extractTouchPoint(e, false);
        if (pt) {
          getApi<SignatureApi>(this, "signature")?.handleTouchStart(pt);
        }
      },

      handleTouchMove(e?: RawSignatureTouchEvent) {
        const pt = extractTouchPoint(e, false);
        if (pt) {
          getApi<SignatureApi>(this, "signature")?.handleTouchMove(pt);
        }
      },

      handleTouchEnd(e?: RawSignatureTouchEvent) {
        const pt = extractTouchPoint(e, true);
        getApi<SignatureApi>(this, "signature")?.handleTouchEnd(pt);
      },

      handleTouchCancel(e?: RawSignatureTouchEvent) {
        const pt = extractTouchPoint(e, true);
        getApi<SignatureApi>(this, "signature")?.handleTouchCancel(pt);
      },

      handleCanvasError(e?: RawSignatureTouchEvent) {
        getApi<SignatureApi>(this, "signature")?.handleCanvasError(
          e?.detail ?? e,
        );
      },

      handleClear() {
        getApi<SignatureApi>(this, "signature")?.handleClearTap();
      },

      handleUndo() {
        getApi<SignatureApi>(this, "signature")?.handleUndoTap();
      },
    },
  }),
);
