import type { DrawerApi, DrawerService } from "./drawer.types";
import * as dom from "./drawer.dom";

export function connectDrawer(service: DrawerService): DrawerApi {
  const { state, send, computed, context, scope } = service;

  const open = computed("isOpen");
  const visible = computed("isVisible");
  const currentState = state.get();
  const placement = computed("placement");
  const keyboardHeight = context.get("keyboardHeight");
  const keyboardOpen = keyboardHeight > 0;
  const isTopmost = context.get("isTopmost");
  const hasUnderlying = context.get("hasUnderlying");
  const behind = open && !isTopmost;
  const showBackdrop = open ? isTopmost : visible && !hasUnderlying;
  const animateBackdrop = open && isTopmost && context.get("animateBackdrop");
  const rootId = dom.getRootId(scope);
  const backdropId = dom.getBackdropId(scope);
  const contentId = dom.getContentId(scope);
  const rootStyle = keyboardOpen ? `--keyboard-height: ${keyboardHeight}px;` : "";

  return {
    open,
    visible,
    state: currentState,
    keyboardHeight,
    keyboardOpen,
    isTopmost,
    behind,
    showBackdrop,
    animateBackdrop,
    rootId,
    backdropId,
    contentId,
    rootStyle,

    setOpen(nextOpen: boolean) {
      send({ type: nextOpen ? "OPEN" : "CLOSE" });
    },

    openDrawer() {
      send({ type: "OPEN" });
    },

    closeDrawer() {
      send({ type: "CLOSE" });
    },

    handleBackdropTap() {
      send({ type: "BACKDROP.TAP" });
    },

    handleCloseTriggerTap() {
      send({ type: "CLOSE_TRIGGER.TAP" });
    },

    handleDragStart(data) {
      send({ type: "DRAG_START", data });
    },

    handleDragMove(data) {
      send({ type: "DRAG_MOVE", data });
    },

    handleDragEnd(passed, data) {
      send({ type: "DRAG_END", passed, data });
    },

    rootProps: {
      id: rootId,
      "data-state": currentState,
      "data-placement": placement,
      "data-keyboard-open": String(keyboardOpen),
      "data-keyboard-height": keyboardHeight,
      hidden: !visible,
      style: rootStyle,
    },

    backdropProps: {
      id: backdropId,
      "data-state": open ? "open" : "closed",
      "data-transition-state": currentState,
      "aria-hidden": true,
      hidden: !showBackdrop,
    },

    contentProps: {
      id: contentId,
      "data-state": currentState,
      "data-placement": placement,
      "data-keyboard-height": keyboardHeight,
      "aria-role": "dialog",
      "aria-modal": true,
      "aria-hidden": !open,
      hidden: !visible,
      style: rootStyle,
    },

    closeTriggerProps: {
      id: dom.getCloseTriggerId(scope),
      "aria-label": "Close",
    },
  };
}
