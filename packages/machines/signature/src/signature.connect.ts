import { dom } from "./signature.dom";
import {
  exportSignatureDataUrl,
  exportSignatureTempFilePath,
} from "./signature.machine";
import type {
  SignatureApi,
  SignatureExportFormat,
  SignatureExportOptions,
  SignaturePointerInput,
  SignatureService,
  SignatureState,
} from "./signature.types";
import { pointsToSvgPath } from "./signature.utils";

export function connectSignature(service: SignatureService): SignatureApi {
  const { state, send, context, computed, refs, prop, scope } = service;

  const currentState = state.get() as SignatureState;
  const drawing = currentState === "drawing";
  const paths = context.get("paths");
  const safePaths = Array.isArray(paths) ? paths : [];
  const currentPoints = refs.get("currentPoints");

  return {
    state: currentState,
    empty: computed("isEmpty"),
    drawing,
    ready: context.get("ready"),
    disabled: computed("isDisabled"),
    readOnly: computed("isReadOnly"),
    invalid: computed("isInvalid"),
    required: Boolean(prop("required")),
    interactive: computed("isInteractive"),
    strokeCount: computed("strokeCount"),
    canUndo: computed("canUndo"),
    canRedo: computed("canRedo"),
    paths: safePaths,
    currentPath:
      drawing && currentPoints.length > 0 ? pointsToSvgPath(currentPoints) : "",

    rootProps: {
      id: dom.getRootId(scope),
    },
    labelProps: {
      id: dom.getLabelId(scope),
    },
    canvasProps: {
      id: dom.getCanvasId(scope),
    },
    undoTriggerProps: {
      id: dom.getUndoTriggerId(scope),
    },
    clearTriggerProps: {
      id: dom.getClearTriggerId(scope),
    },

    handleTouchStart(point?: SignaturePointerInput | null) {
      if (!point) return;
      send({ type: "POINTER_DOWN", point });
    },

    handleTouchMove(point?: SignaturePointerInput | null) {
      if (!point) return;
      send({ type: "POINTER_MOVE", point });
    },

    handleTouchEnd(point?: SignaturePointerInput | null) {
      send({ type: "POINTER_UP", point: point ?? undefined });
    },

    handleTouchCancel(point?: SignaturePointerInput | null) {
      send({ type: "POINTER_UP", point: point ?? undefined, cancel: true });
    },

    handleUndoTap() {
      send({ type: "UNDO", triggerSource: "view" });
    },

    handleClearTap() {
      send({ type: "CLEAR", triggerSource: "view" });
    },

    handleCanvasError(err?: unknown) {
      const msg =
        err && typeof err === "object" && "errMsg" in err
          ? String((err as { errMsg?: unknown }).errMsg)
          : err instanceof Error
            ? err.message
            : "Canvas error";
      send({ type: "CANVAS_ERROR", message: msg, err });
    },

    clear() {
      send({ type: "CLEAR" });
    },

    undo() {
      send({ type: "UNDO" });
    },

    redo() {
      send({ type: "REDO" });
    },

    setPaths(nextPaths: string[]) {
      send({ type: "SET_PATHS", paths: nextPaths });
    },

    resize() {
      send({ type: "RESIZE" });
    },

    redraw() {
      send({ type: "REDRAW" });
    },

    getDataUrl(
      optionsOrType?: SignatureExportOptions | SignatureExportFormat,
      quality?: number,
    ): Promise<string> {
      return exportSignatureDataUrl(service, optionsOrType, quality);
    },

    toTempFilePath(options?: SignatureExportOptions): Promise<string> {
      return exportSignatureTempFilePath(service, options);
    },
  };
}
