import { optPartId, partId, type Scope } from "@code-id-labs/core";

export const dom = {
  getRootId(scope: Scope): string {
    return partId(scope, "sig", "root", "r");
  },

  getLabelId(scope: Scope): string {
    return partId(scope, "sig", "label", "l");
  },

  getControlId(scope: Scope): string | undefined {
    return optPartId(scope, "control");
  },

  getCanvasId(scope: Scope): string {
    return optPartId(scope, "canvas") ?? "cui-sig-canvas";
  },

  getClearTriggerId(scope: Scope): string {
    return partId(scope, "sig", "clearTrigger", "c");
  },

  getUndoTriggerId(scope: Scope): string {
    return partId(scope, "sig", "undoTrigger", "u");
  },
};
