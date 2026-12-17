import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { MiniappMachine } from "@code-id-labs/miniapp";
import { drawerMachine } from "../src/drawer.machine";
import { connectDrawer } from "../src/drawer.connect";

function flush(): Promise<void> {
  return new Promise((resolve) => queueMicrotask(resolve));
}

describe("Drawer Machine", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe("Initialization & Default Props", () => {
    it("initializes in closed state by default", () => {
      const machine = new MiniappMachine(drawerMachine, {});
      machine.start();

      expect(machine.state.get()).toBe("closed");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(false);
      expect(machine.computed("placement")).toBe("bottom");

      const api = connectDrawer(machine.service);
      expect(api.open).toBe(false);
      expect(api.visible).toBe(false);
      expect(api.state).toBe("closed");

      machine.stop();
    });

    it("initializes in open state when defaultOpen is true", () => {
      const machine = new MiniappMachine(drawerMachine, { defaultOpen: true });
      machine.start();

      expect(machine.state.get()).toBe("open");
      expect(machine.computed("isOpen")).toBe(true);
      expect(machine.computed("isVisible")).toBe(true);

      const api = connectDrawer(machine.service);
      expect(api.open).toBe(true);
      expect(api.visible).toBe(true);
      expect(api.state).toBe("open");

      machine.stop();
    });

    it("initializes in open state when controlled open is true", () => {
      const machine = new MiniappMachine(drawerMachine, { open: true });
      machine.start();

      expect(machine.state.get()).toBe("open");
      expect(machine.computed("isOpen")).toBe(true);
      expect(machine.computed("isVisible")).toBe(true);

      machine.stop();
    });

    it("respects custom placement prop", () => {
      const machine = new MiniappMachine(drawerMachine, { placement: "top" });
      machine.start();

      expect(machine.computed("placement")).toBe("top");
      const api = connectDrawer(machine.service);
      expect(api.rootProps["data-placement"]).toBe("top");

      machine.stop();
    });
  });

  describe("Open & Close Transitions", () => {
    it("opens via OPEN event and closes via CLOSE event with animation effect", async () => {
      const machine = new MiniappMachine(drawerMachine, { duration: 250 });
      machine.start();

      expect(machine.state.get()).toBe("closed");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(false);

      // Open
      machine.send({ type: "OPEN" });
      await flush();

      expect(machine.state.get()).toBe("open");
      expect(machine.computed("isOpen")).toBe(true);
      expect(machine.computed("isVisible")).toBe(true);

      // Close -> enters closing state
      machine.send({ type: "CLOSE" });
      await flush();

      expect(machine.state.get()).toBe("closing");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(true);

      // Animation timer finishes
      vi.advanceTimersByTime(250);
      await flush();

      expect(machine.state.get()).toBe("closed");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(false);

      machine.stop();
    });

    it("toggles open and closed states with TOGGLE event", async () => {
      const machine = new MiniappMachine(drawerMachine, { duration: 200 });
      machine.start();

      // Closed -> Open
      machine.send({ type: "TOGGLE" });
      await flush();
      expect(machine.state.get()).toBe("open");
      expect(machine.computed("isOpen")).toBe(true);
      expect(machine.computed("isVisible")).toBe(true);

      // Open -> Closing
      machine.send({ type: "TOGGLE" });
      await flush();
      expect(machine.state.get()).toBe("closing");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(true);

      // Closing -> Closed
      vi.advanceTimersByTime(200);
      await flush();
      expect(machine.state.get()).toBe("closed");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(false);

      machine.stop();
    });

    it("closes on CLOSE_TRIGGER.TAP", async () => {
      const machine = new MiniappMachine(drawerMachine, { defaultOpen: true });
      machine.start();

      expect(machine.state.get()).toBe("open");

      machine.send({ type: "CLOSE_TRIGGER.TAP" });
      await flush();

      expect(machine.state.get()).toBe("closing");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(true);

      machine.stop();
    });

    it("closes on BACKDROP.TAP when closeOnBackdropClick is true", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
        closeOnBackdropClick: true,
      });
      machine.start();

      machine.send({ type: "BACKDROP.TAP" });
      await flush();

      expect(machine.state.get()).toBe("closing");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(true);

      machine.stop();
    });

    it("ignores BACKDROP.TAP when closeOnBackdropClick is false", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
        closeOnBackdropClick: false,
      });
      machine.start();

      machine.send({ type: "BACKDROP.TAP" });
      await flush();

      expect(machine.state.get()).toBe("open");
      expect(machine.computed("isOpen")).toBe(true);
      expect(machine.computed("isVisible")).toBe(true);

      machine.stop();
    });

    it("allows re-opening while in closing state", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
        duration: 500,
      });
      machine.start();

      machine.send({ type: "CLOSE" });
      await flush();
      expect(machine.state.get()).toBe("closing");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(true);

      // Re-open before animation finishes
      machine.send({ type: "OPEN" });
      await flush();
      expect(machine.state.get()).toBe("open");
      expect(machine.computed("isOpen")).toBe(true);
      expect(machine.computed("isVisible")).toBe(true);

      machine.stop();
    });
  });

  describe("Dragging & Gesture Handling", () => {
    it("transitions to dragging state on DRAG_START when dismissible", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
        dismissible: true,
      });
      machine.start();

      machine.send({ type: "DRAG_START" });
      await flush();

      expect(machine.state.get()).toBe("dragging");
      expect(machine.service.state.hasTag("open")).toBe(true);
      expect(machine.service.state.hasTag("dragging")).toBe(true);
      expect(machine.computed("isOpen")).toBe(true);
      expect(machine.computed("isVisible")).toBe(true);

      machine.stop();
    });

    it("blocks DRAG_START when dismissible is false", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
        dismissible: false,
      });
      machine.start();

      machine.send({ type: "DRAG_START" });
      await flush();

      expect(machine.state.get()).toBe("open");
      expect(machine.computed("isOpen")).toBe(true);

      machine.stop();
    });

    it("transitions from dragging to closing when drag passed threshold", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
      });
      machine.start();

      machine.send({ type: "DRAG_START" });
      await flush();
      expect(machine.state.get()).toBe("dragging");

      machine.send({ type: "DRAG_END", passed: true } as any);
      await flush();

      expect(machine.state.get()).toBe("closing");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(true);

      machine.stop();
    });

    it("snaps back to open when drag does not pass threshold", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
      });
      machine.start();

      machine.send({ type: "DRAG_START" });
      await flush();
      expect(machine.state.get()).toBe("dragging");

      machine.send({ type: "DRAG_END", passed: false } as any);
      await flush();

      expect(machine.state.get()).toBe("open");
      expect(machine.computed("isOpen")).toBe(true);
      expect(machine.computed("isVisible")).toBe(true);

      machine.stop();
    });

    it("can be closed directly during dragging", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
      });
      machine.start();

      machine.send({ type: "DRAG_START" });
      await flush();
      expect(machine.state.get()).toBe("dragging");

      machine.send({ type: "CLOSE" });
      await flush();

      expect(machine.state.get()).toBe("closing");
      expect(machine.computed("isOpen")).toBe(false);
      expect(machine.computed("isVisible")).toBe(true);

      machine.stop();
    });
  });

  describe("Callbacks (onOpenChange & onClose)", () => {
    it("invokes onOpenChange when opening", async () => {
      const onOpenChange = vi.fn();
      const machine = new MiniappMachine(drawerMachine, { onOpenChange });
      machine.start();

      machine.send({ type: "OPEN" });
      await flush();

      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith({ open: true });

      machine.stop();
    });

    it("invokes onOpenChange and onClose when closing via CLOSE event", async () => {
      const onOpenChange = vi.fn();
      const onClose = vi.fn();
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
        onOpenChange,
        onClose,
      });
      machine.start();

      machine.send({ type: "CLOSE" });
      await flush();

      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith({ open: false });
      expect(onClose).toHaveBeenCalledTimes(1);

      machine.stop();
    });

    it("invokes onOpenChange and onClose on successful drag close", async () => {
      const onOpenChange = vi.fn();
      const onClose = vi.fn();
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
        onOpenChange,
        onClose,
      });
      machine.start();

      machine.send({ type: "DRAG_START" });
      await flush();
      machine.send({ type: "DRAG_END", passed: true } as any);
      await flush();

      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith({ open: false });
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(machine.state.get()).toBe("closing");

      machine.stop();
    });

    it("does not invoke onClose when drag snaps back to open", async () => {
      const onClose = vi.fn();
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
        onClose,
      });
      machine.start();

      machine.send({ type: "DRAG_START" });
      await flush();
      machine.send({ type: "DRAG_END", passed: false } as any);
      await flush();

      expect(onClose).not.toHaveBeenCalled();
      expect(machine.state.get()).toBe("open");

      machine.stop();
    });
  });

  describe("Keyboard Height Tracking", () => {
    it("updates keyboardHeight in open and dragging states and resets on closed", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
        duration: 100,
      });
      machine.start();

      expect(machine.context.get("keyboardHeight")).toBe(0);

      // In open state
      machine.send({ type: "KEYBOARD_CHANGE", height: 280 } as any);
      await flush();
      expect(machine.context.get("keyboardHeight")).toBe(280);

      // In dragging state
      machine.send({ type: "DRAG_START" });
      await flush();

      machine.send({ type: "KEYBOARD_CHANGE", height: 150 } as any);
      await flush();
      expect(machine.context.get("keyboardHeight")).toBe(150);

      // Close and wait for animation to complete -> enters closed state
      machine.send({ type: "CLOSE" });
      await flush();
      vi.advanceTimersByTime(100);
      await flush();

      expect(machine.state.get()).toBe("closed");
      expect(machine.context.get("keyboardHeight")).toBe(0);

      machine.stop();
    });
  });

  describe("Keyboard Listener Scoping & onExitComplete", () => {
    afterEach(() => {
      delete (globalThis as Record<string, unknown>).wx;
    });

    it("does not subscribe to wx.onKeyboardHeightChange while closed and unsubscribes on close/stop", async () => {
      const onKeyboardHeightChange = vi.fn();
      const offKeyboardHeightChange = vi.fn();
      (globalThis as Record<string, unknown>).wx = {
        onKeyboardHeightChange,
        offKeyboardHeightChange,
      };

      const machine = new MiniappMachine(drawerMachine, {
        open: false,
        duration: 200,
      });
      machine.start();

      // Closed drawer must not register a keyboard listener
      expect(onKeyboardHeightChange).not.toHaveBeenCalled();

      // Opening subscribes once
      machine.send({ type: "OPEN" });
      await flush();
      expect(onKeyboardHeightChange).toHaveBeenCalledTimes(1);
      const registeredHandler = onKeyboardHeightChange.mock.calls[0]?.[0];

      // Closing unsubscribes immediately (does not wait for animation end)
      machine.send({ type: "CLOSE" });
      await flush();
      expect(offKeyboardHeightChange).toHaveBeenCalledTimes(1);
      expect(offKeyboardHeightChange).toHaveBeenCalledWith(registeredHandler);

      // Reopen then detach while open -> unsubscribes cleanly
      machine.send({ type: "OPEN" });
      await flush();
      expect(onKeyboardHeightChange).toHaveBeenCalledTimes(2);
      const secondHandler = onKeyboardHeightChange.mock.calls[1]?.[0];

      machine.stop();
      expect(offKeyboardHeightChange).toHaveBeenCalledTimes(2);
      expect(offKeyboardHeightChange).toHaveBeenLastCalledWith(secondHandler);
    });

    it("only dispatches keyboardHeight to the topmost open drawer when drawers are stacked", async () => {
      let registeredHandler: ((res: { height?: number }) => void) | undefined;
      const onKeyboardHeightChange = vi.fn((cb) => {
        registeredHandler = cb;
      });
      const offKeyboardHeightChange = vi.fn();
      (globalThis as Record<string, unknown>).wx = {
        onKeyboardHeightChange,
        offKeyboardHeightChange,
      };

      const drawerA = new MiniappMachine(drawerMachine, {
        id: "drawer-a",
        open: false,
        duration: 200,
      });
      const drawerB = new MiniappMachine(drawerMachine, {
        id: "drawer-b",
        open: false,
        duration: 200,
      });
      drawerA.start();
      drawerB.start();

      // Open Drawer A, then stack Drawer B on top
      drawerA.send({ type: "OPEN" });
      await flush();
      drawerB.send({ type: "OPEN" });
      await flush();

      // Only ONE shared wx.onKeyboardHeightChange listener should be registered
      expect(onKeyboardHeightChange).toHaveBeenCalledTimes(1);

      // Keyboard opens while Drawer B is topmost -> ONLY Drawer B lifts
      registeredHandler?.({ height: 300 });
      await flush();
      expect(drawerA.context.get("keyboardHeight")).toBe(0);
      expect(drawerB.context.get("keyboardHeight")).toBe(300);

      // Close Drawer B -> Drawer A becomes topmost again and listener stays active
      drawerB.send({ type: "CLOSE" });
      await flush();
      expect(offKeyboardHeightChange).not.toHaveBeenCalled();

      // Keyboard opens now for Drawer A -> Drawer A lifts
      registeredHandler?.({ height: 260 });
      await flush();
      expect(drawerA.context.get("keyboardHeight")).toBe(260);

      // Close Drawer A -> shared listener unsubscribed
      drawerA.send({ type: "CLOSE" });
      await flush();
      expect(offKeyboardHeightChange).toHaveBeenCalledTimes(1);

      drawerA.stop();
      drawerB.stop();
    });

    it("coordinates stack visuals (showBackdrop, animateBackdrop, behind) across stacked drawers", async () => {
      const drawerA = new MiniappMachine(drawerMachine, {
        id: "stack-a",
        open: false,
        duration: 200,
      });
      const drawerB = new MiniappMachine(drawerMachine, {
        id: "stack-b",
        open: false,
        duration: 200,
      });
      drawerA.start();
      drawerB.start();

      // 1. Single drawer A opens -> shows and animates backdrop normally
      drawerA.send({ type: "OPEN" });
      await flush();
      let apiA = connectDrawer(drawerA.service);
      expect(apiA.isTopmost).toBe(true);
      expect(apiA.behind).toBe(false);
      expect(apiA.showBackdrop).toBe(true);
      expect(apiA.animateBackdrop).toBe(true);

      // 2. Stacked drawer B opens on top -> A hides backdrop & goes behind;
      //    B renders backdrop immediately without fade-in animation
      drawerB.send({ type: "OPEN" });
      await flush();
      await flush();
      apiA = connectDrawer(drawerA.service);
      let apiB = connectDrawer(drawerB.service);

      expect(apiA.isTopmost).toBe(false);
      expect(apiA.behind).toBe(true);
      expect(apiA.showBackdrop).toBe(false);
      expect(apiA.animateBackdrop).toBe(false);

      expect(apiB.isTopmost).toBe(true);
      expect(apiB.behind).toBe(false);
      expect(apiB.showBackdrop).toBe(true);
      expect(apiB.animateBackdrop).toBe(false);

      // 3. Dragging B keeps A behind and B topmost with backdrop mounted
      drawerB.send({ type: "DRAG_START" });
      await flush();
      await flush();
      apiA = connectDrawer(drawerA.service);
      apiB = connectDrawer(drawerB.service);
      expect(apiA.behind).toBe(true);
      expect(apiA.showBackdrop).toBe(false);
      expect(apiB.showBackdrop).toBe(true);

      // 4. Closing B while A stays open -> B hides backdrop immediately,
      //    A reclaims topmost + backdrop without re-playing initial fade-in
      drawerB.send({ type: "CLOSE" });
      await flush();
      await flush();
      apiA = connectDrawer(drawerA.service);
      apiB = connectDrawer(drawerB.service);
      expect(apiB.state).toBe("closing");
      expect(apiB.showBackdrop).toBe(false);
      expect(apiA.isTopmost).toBe(true);
      expect(apiA.behind).toBe(false);
      expect(apiA.showBackdrop).toBe(true);
      expect(apiA.animateBackdrop).toBe(false);

      vi.advanceTimersByTime(200);
      await flush();
      expect(drawerB.state.get()).toBe("closed");

      // 5. Closing A as the sole remaining drawer keeps backdrop for fade-out
      drawerA.send({ type: "CLOSE" });
      await flush();
      apiA = connectDrawer(drawerA.service);
      expect(apiA.state).toBe("closing");
      expect(apiA.showBackdrop).toBe(true);

      vi.advanceTimersByTime(200);
      await flush();
      expect(drawerA.state.get()).toBe("closed");

      // 6. Reopening A starts fresh with animateBackdrop=true
      drawerA.send({ type: "OPEN" });
      await flush();
      apiA = connectDrawer(drawerA.service);
      expect(apiA.showBackdrop).toBe(true);
      expect(apiA.animateBackdrop).toBe(true);

      drawerA.stop();
      drawerB.stop();
    });

    it("fires onExitComplete (and bind:exitcomplete) only after closing animation completes", async () => {
      const onExitComplete = vi.fn();
      const triggerEvent = vi.fn();
      const machine = new MiniappMachine(drawerMachine, {
        defaultOpen: true,
        duration: 200,
        onExitComplete,
        component: { triggerEvent } as any,
      });
      machine.start();

      // Close then reopen before animation ends -> onExitComplete must not fire
      machine.send({ type: "CLOSE" });
      await flush();
      vi.advanceTimersByTime(100);
      machine.send({ type: "OPEN" });
      await flush();
      vi.advanceTimersByTime(300);
      await flush();
      expect(onExitComplete).not.toHaveBeenCalled();

      // Close completely
      machine.send({ type: "CLOSE" });
      await flush();
      expect(onExitComplete).not.toHaveBeenCalled();

      vi.advanceTimersByTime(200);
      await flush();
      expect(machine.state.get()).toBe("closed");
      expect(onExitComplete).toHaveBeenCalledTimes(1);
      expect(triggerEvent).toHaveBeenCalledWith("exitcomplete", undefined);

      machine.stop();
    });
  });

  describe("Controlled Open Prop (watch)", () => {
    it("syncs state across multiple open -> close -> open cycles via updateProps", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        open: false,
        duration: 200,
      });
      machine.start();

      expect(machine.state.get()).toBe("closed");

      // 1st open
      machine.updateProps({ open: true });
      await flush();

      expect(machine.state.get()).toBe("open");
      expect(machine.computed("isOpen")).toBe(true);

      // 1st close
      machine.updateProps({ open: false });
      await flush();

      expect(machine.state.get()).toBe("closing");
      expect(machine.computed("isOpen")).toBe(false);

      vi.advanceTimersByTime(200);
      await flush();
      expect(machine.state.get()).toBe("closed");

      // 2nd open (re-open)
      machine.updateProps({ open: true });
      await flush();

      expect(machine.state.get()).toBe("open");
      expect(machine.computed("isOpen")).toBe(true);

      machine.stop();
    });

    it("can re-open via controlled prop after closing via backdrop tap or drag", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        open: false,
        duration: 200,
        onClose: () => {
          machine.updateProps({ open: false });
        },
      });
      machine.start();

      // Open
      machine.updateProps({ open: true });
      await flush();
      expect(machine.state.get()).toBe("open");

      // Close via drag
      machine.send({ type: "DRAG_START" });
      await flush();
      expect(machine.state.get()).toBe("dragging");

      machine.send({ type: "DRAG_END", passed: true } as any);
      await flush();
      expect(machine.state.get()).toBe("closing");

      vi.advanceTimersByTime(200);
      await flush();
      expect(machine.state.get()).toBe("closed");

      // Re-open
      machine.updateProps({ open: true });
      await flush();
      expect(machine.state.get()).toBe("open");

      machine.stop();
    });
  });

  describe("Connected API Props & Anatomy", () => {
    it("provides connected methods and DOM attribute bindings in closed state", () => {
      const machine = new MiniappMachine(drawerMachine, {
        id: "payment-sheet",
        placement: "bottom",
        threshold: 100,
        duration: 400,
      });
      machine.start();

      const api = connectDrawer(machine.service);

      expect(api.open).toBe(false);
      expect(api.visible).toBe(false);
      expect(api.state).toBe("closed");

      expect(api.rootProps.id).toBe("dr-payment-sheet-r");
      expect(api.rootProps["data-state"]).toBe("closed");
      expect(api.rootProps["data-placement"]).toBe("bottom");
      expect(api.rootProps.hidden).toBe(true);

      expect(api.backdropProps.id).toBe("dr-payment-sheet-bd");
      expect(api.backdropProps["data-state"]).toBe("closed");
      expect(api.backdropProps["data-transition-state"]).toBe("closed");
      expect(api.backdropProps["aria-hidden"]).toBe(true);
      expect(api.backdropProps.hidden).toBe(true);

      expect(api.contentProps.id).toBe("dr-payment-sheet-c");
      expect(api.contentProps["aria-role"]).toBe("dialog");
      expect(api.contentProps["aria-modal"]).toBe(true);
      expect(api.contentProps["aria-hidden"]).toBe(true);
      expect(api.contentProps.hidden).toBe(true);
      expect(api.contentProps["data-keyboard-height"]).toBe(0);

      expect(api.closeTriggerProps.id).toBeUndefined();
      expect(api.closeTriggerProps["aria-label"]).toBe("Close");

      machine.stop();
    });

    it("updates attributes when opened, closed, and during keyboard change", async () => {
      const machine = new MiniappMachine(drawerMachine, {
        id: "sheet",
        duration: 300,
      });
      machine.start();

      const api = connectDrawer(machine.service);

      // openDrawer via API
      api.openDrawer();
      await flush();

      const openApi = connectDrawer(machine.service);
      expect(openApi.open).toBe(true);
      expect(openApi.visible).toBe(true);
      expect(openApi.state).toBe("open");
      expect(openApi.rootProps["data-state"]).toBe("open");
      expect(openApi.rootProps.hidden).toBe(false);
      expect(openApi.backdropProps["data-state"]).toBe("open");
      expect(openApi.backdropProps["data-transition-state"]).toBe("open");
      expect(openApi.backdropProps["aria-hidden"]).toBe(true);
      expect(openApi.backdropProps.hidden).toBe(false);
      expect(openApi.contentProps["aria-hidden"]).toBe(false);
      expect(openApi.contentProps.hidden).toBe(false);

      // Keyboard change while open
      machine.send({ type: "KEYBOARD_CHANGE", height: 260 } as any);
      await flush();
      const kbApi = connectDrawer(machine.service);
      expect(kbApi.keyboardHeight).toBe(260);
      expect(kbApi.keyboardOpen).toBe(true);
      expect(kbApi.rootProps["data-keyboard-open"]).toBe("true");
      expect(kbApi.rootProps["data-keyboard-height"]).toBe(260);
      expect(kbApi.rootProps.style).toBe("--keyboard-height: 260px;");
      expect(kbApi.contentProps["data-keyboard-height"]).toBe(260);
      expect(kbApi.contentProps.style).toBe("--keyboard-height: 260px;");

      // closeDrawer via API
      openApi.closeDrawer();
      await flush();

      const closingApi = connectDrawer(machine.service);
      expect(closingApi.state).toBe("closing");
      expect(closingApi.open).toBe(false);
      expect(closingApi.visible).toBe(true);
      expect(closingApi.backdropProps["data-state"]).toBe("closed");
      expect(closingApi.backdropProps["data-transition-state"]).toBe("closing");
      expect(closingApi.rootProps.style).toBe("--keyboard-height: 260px;");
      expect(closingApi.contentProps.style).toBe("--keyboard-height: 260px;");

      // setOpen via API
      api.setOpen(true);
      await flush();
      expect(machine.state.get()).toBe("open");

      api.setOpen(false);
      await flush();
      expect(machine.state.get()).toBe("closing");

      machine.stop();
    });
  });
});
