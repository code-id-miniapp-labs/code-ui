import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  __resetAppRegistry,
  createAppHostBehavior,
  cuiAppChildBehavior,
  cuiAppParentBehavior,
  getPageAppSignals,
  isAppScaled,
  linkAppChildToParent,
  notifyScaleGestureDragEnd,
  notifyScaleGestureDragMove,
  notifyScaleGestureDragStart,
  registerAppHost,
  releaseAppScale,
  requestAppScale,
  setupAppRelations,
  unlinkAppChildFromParent,
  withAppBannerInset,
  withAppInset,
  withAppScale,
} from "../src/behaviors/app";

// Mock global Behavior for Node test environment
(globalThis as any).Behavior = vi.fn((config: any) => ({
  ...config,
  __isMockBehavior: true,
}));

let pageStack: any[] = [];

function createHost(pageId: string) {
  const instance = { getPageId: () => pageId };
  const onChange = vi.fn();
  registerAppHost(instance, { onChange });
  return { instance, onChange };
}

beforeEach(() => {
  __resetAppRegistry();
  pageStack = [];
  (globalThis as any).getCurrentPages = () => pageStack;
});

afterEach(() => {
  delete (globalThis as any).getCurrentPages;
  delete (globalThis as any).wx;
});

describe("setupAppRelations", () => {
  it("configures cuiAppChild descendant relation on parent", () => {
    const rels: Record<string, any> = {};
    setupAppRelations(rels, "parent");
    expect(rels.cuiAppChild).toBeDefined();
    expect(rels.cuiAppChild.type).toBe("descendant");
    expect(rels.cuiAppChild.target).toBe(cuiAppChildBehavior);
    expect(typeof rels.cuiAppChild.linked).toBe("function");
    expect(typeof rels.cuiAppChild.unlinked).toBe("function");
  });

  it("configures cuiAppParent ancestor relation on child", () => {
    const rels: Record<string, any> = {};
    setupAppRelations(rels, "child");
    expect(rels.cuiAppParent).toBeDefined();
    expect(rels.cuiAppParent.type).toBe("ancestor");
    expect(rels.cuiAppParent.target).toBe(cuiAppParentBehavior);
    expect(typeof rels.cuiAppParent.linked).toBe("function");
    expect(typeof rels.cuiAppParent.unlinked).toBe("function");
  });

  it("links child to parent and syncs scale status", () => {
    const host = createHost("p1");
    const parent = host.instance;
    const child: any = {
      __cuiScaled: true,
      __cuiScaleId: "drawer:1",
      __cuiScaleFactor: 0.9,
      __cuiScaleBackground: "bg-black",
    };

    linkAppChildToParent(parent, child);
    expect(child.__cuiAppParent).toBe(parent);
    expect(isAppScaled(child)).toBe(true);

    unlinkAppChildFromParent(parent, child);
    expect(child.__cuiAppParent).toBeUndefined();
    expect(isAppScaled(parent)).toBe(false);
  });
});

describe("withAppScale plugin", () => {
  it("scales and un-scales background on machine state and prop changes", () => {
    pageStack = [{ getPageId: () => "p1" }];
    const host = createHost("p1");
    const plugin = withAppScale({ idPrefix: "test-scale" });

    const instance: any = {
      data: {
        shouldScaleBackground: true,
        scaleFactor: 0.92,
        scaleBackground: "bg-neutral-950",
      },
      getPageId: () => "p1",
    };

    plugin.onAttached?.(instance, {});
    expect(instance.__cuiScaleId).toBe("test-scale:1");
    expect(isAppScaled(instance)).toBe(false);

    let subscriber: ((service: any) => void) | undefined;
    let currentState: any = { hasTag: (t: string) => t === "closed", value: "closed" };

    const mockMachine: any = {
      service: {
        get state() {
          return currentState;
        },
      },
      subscribe(fn: any) {
        subscriber = fn;
        return vi.fn();
      },
    };

    instance.__codeUiMachine = mockMachine;
    plugin.onMachineStarted?.(instance, mockMachine);
    expect(isAppScaled(instance)).toBe(false);

    // Open drawer
    currentState = { hasTag: (t: string) => t === "open", value: "open" };
    subscriber?.(mockMachine.service);

    expect(isAppScaled(instance)).toBe(true);
    expect(host.onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        scale: {
          scaled: true,
          factor: 0.92,
          background: "bg-neutral-950",
        },
      }),
    );

    // Close drawer
    currentState = { hasTag: (t: string) => t === "closed", value: "closed" };
    subscriber?.(mockMachine.service);

    expect(isAppScaled(instance)).toBe(false);
    expect(host.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        scale: {
          scaled: false,
          factor: 1,
        },
      }),
    );

    // Detach cleans up
    plugin.onDetached?.(instance);
    expect(isAppScaled(instance)).toBe(false);
  });
});

describe("withAppInset behavior", () => {
  it("registers and unregisters layout insets", () => {
    pageStack = [{ getPageId: () => "p1" }];
    const host = createHost("p1");
    const signals = getPageAppSignals(host.instance);
    const behaviorDef = withAppInset({ edge: "top", idPrefix: "banner" });

    const instance: any = {
      data: { mode: "stack" },
      getPageId: () => "p1",
    };

    behaviorDef.lifetimes.attached.call(instance);
    expect(instance.__cuiInsetId).toBe("banner:1");

    // Register 48px
    behaviorDef.methods.setAppInset.call(instance, 48);
    expect(signals.insets().top).toBe(48);

    // Switch to overlay mode -> unregisters
    instance.data.mode = "overlay";
    behaviorDef.methods.setAppInset.call(instance, 48);
    expect(signals.insets().top).toBe(0);

    // Back to stack and detach
    instance.data.mode = "stack";
    behaviorDef.methods.setAppInset.call(instance, 48);
    expect(signals.insets().top).toBe(48);

    behaviorDef.lifetimes.detached.call(instance);
    expect(signals.insets().top).toBe(0);
  });
});

describe("withAppBannerInset plugin", () => {
  it("registers layout insets when banner is open with height and unregisters on close", () => {
    pageStack = [{ getPageId: () => "p1" }];
    const host = createHost("p1");
    const signals = getPageAppSignals(host.instance);
    const plugin = withAppBannerInset({ idPrefix: "test-banner" });

    let subscriber: (() => void) | undefined;
    const mockMachine: any = {
      service: {
        state: {
          matches: (s: string) => s === "open",
          hasTag: (t: string) => t === "open",
        },
      },
      subscribe(fn: () => void) {
        subscriber = fn;
        return () => {
          subscriber = undefined;
        };
      },
    };

    const instance: any = {
      data: {
        open: true,
        placement: "top",
        mode: "fixed",
        autoInset: true,
      },
      getPageId: () => "p1",
      __codeUiMachine: mockMachine,
    };

    plugin.onAttached?.(instance, {});
    expect(instance.__cuiBannerInsetId).toBe("test-banner:1");

    instance.__cuiBannerHeight = 54;
    plugin.onMachineStarted?.(instance, mockMachine);
    expect(signals.insets().top).toBe(54);

    // When placement changes to bottom
    instance.data.placement = "bottom";
    subscriber?.();
    expect(signals.insets().top).toBe(0);
    expect(signals.insets().bottom).toBe(54);

    // When banner is dismissed / closed
    mockMachine.service.state.matches = (s: string) => s === "closed";
    mockMachine.service.state.hasTag = () => false;
    subscriber?.();
    expect(signals.insets().bottom).toBe(0);

    plugin.onDetached?.(instance);
    expect(signals.insets().bottom).toBe(0);
  });

  it("restores last known height immediately upon rapid toggle without layout mismatch", () => {
    pageStack = [{ getPageId: () => "p1" }];
    const host = createHost("p1");
    const signals = getPageAppSignals(host.instance);
    const plugin = withAppBannerInset({ idPrefix: "rapid-banner" });

    let subscriber: (() => void) | undefined;
    let isOpenState = true;
    const mockMachine: any = {
      service: {
        state: {
          matches: (s: string) => (isOpenState ? s === "open" : s === "closed"),
          hasTag: (t: string) => (isOpenState ? t === "open" : false),
        },
      },
      subscribe(fn: () => void) {
        subscriber = fn;
        return () => {
          subscriber = undefined;
        };
      },
    };

    const instance: any = {
      data: {
        open: true,
        placement: "top",
        mode: "fixed",
        autoInset: true,
      },
      getPageId: () => "p1",
      __codeUiMachine: mockMachine,
    };

    plugin.onAttached?.(instance, {});
    instance.__cuiBannerHeight = 72;
    instance.__cuiLastKnownHeight = 72;
    plugin.onMachineStarted?.(instance, mockMachine);

    expect(signals.insets().top).toBe(72);

    // 1. User toggles open = false (hide banner)
    instance.data.open = false;
    isOpenState = false;
    plugin.onPropChanged?.(instance, "open", false);
    subscriber?.();
    expect(signals.insets().top).toBe(0);

    // 2. User rapidly toggles open = true (show banner again)
    instance.data.open = true;
    isOpenState = true;
    plugin.onPropChanged?.(instance, "open", true);
    subscriber?.();

    // Inset must be restored immediately to last known height (72px)
    expect(signals.insets().top).toBe(72);

    // 3. Toggle off and on again
    instance.data.open = false;
    isOpenState = false;
    plugin.onPropChanged?.(instance, "open", false);
    expect(signals.insets().top).toBe(0);

    instance.data.open = true;
    isOpenState = true;
    plugin.onPropChanged?.(instance, "open", true);
    expect(signals.insets().top).toBe(72);

    plugin.onDetached?.(instance);
    expect(signals.insets().top).toBe(0);
  });
});

describe("Hybrid host resolution (relations + fallback)", () => {
  it("resolves host directly via getRelationNodes when inside template", () => {
    const hostInstance = { id: "host-1", getPageId: () => "p1" };
    registerAppHost(hostInstance);

    const childInstance = {
      id: "child-1",
      getRelationNodes(type: string) {
        if (type === "cuiAppParent") return [hostInstance];
        return [];
      },
      getPageId: () => "different-or-undefined-page",
    };

    requestAppScale(childInstance, {
      id: "drawer:1",
      factor: 0.9,
      background: "bg-black",
    });

    expect(isAppScaled(childInstance)).toBe(true);
    expect(getPageAppSignals(hostInstance).scale().scaled).toBe(true);

    releaseAppScale(childInstance, "drawer:1");
    expect(isAppScaled(childInstance)).toBe(false);
    expect(getPageAppSignals(hostInstance).scale().scaled).toBe(false);
  });

  it("updates scale3d transform during drawer drag without mutating border-radius", () => {
    pageStack = [{ getPageId: () => "p1" }];
    const hostBehaviorDef: any = createAppHostBehavior({
      detectBars: () => {},
      extractTopBarHeight: () => 0,
      extractBottomBarHeight: () => 0,
    });

    const hostData: Record<string, any> = {
      scaled: true,
      hostScaleFactor: 0.94,
      scaleFactor: 0.94,
      gestureScaleStyle: "",
    };
    const setData = vi.fn((patch: Record<string, any>) => {
      Object.assign(hostData, patch);
    });
    const hostInstance: any = {
      data: hostData,
      setData,
      getPageId: () => "p1",
      startScaleGesture: hostBehaviorDef.methods.startScaleGesture,
      applyScaleProgress: hostBehaviorDef.methods.applyScaleProgress,
      endScaleGesture: hostBehaviorDef.methods.endScaleGesture,
    };
    hostBehaviorDef.lifetimes.attached.call(hostInstance);

    const drawerInstance: any = {
      data: { shouldScaleBackground: true, threshold: 80 },
      getPageId: () => "p1",
    };

    notifyScaleGestureDragStart(drawerInstance);
    notifyScaleGestureDragMove(drawerInstance, 0);
    expect(setData).not.toHaveBeenCalled();

    notifyScaleGestureDragMove(drawerInstance, 60);
    expect(setData).toHaveBeenCalledTimes(1);
    expect(hostData.gestureScaleStyle).toContain("scale3d(0.97, 0.97, 1)");
    expect(hostData.gestureScaleStyle).not.toContain("border-radius");

    notifyScaleGestureDragEnd(drawerInstance, false);
    expect(hostData.gestureScaleStyle).toBe("");
    expect(hostData.scaled).toBe(true);

    notifyScaleGestureDragEnd(drawerInstance, true);
    expect(hostData.scaled).toBe(false);
    hostBehaviorDef.lifetimes.detached.call(hostInstance);
  });

  it("deduplicates stacked scale requests and avoids repeated detectCustomBars in applyHostState", () => {
    pageStack = [{ getPageId: () => "p1" }];
    const detectBars = vi.fn((_inst: any, cb: any) => {
      cb({ topRect: null, bottomRect: null });
    });
    const hostBehaviorDef: any = createAppHostBehavior({
      detectBars,
      extractTopBarHeight: () => 0,
      extractBottomBarHeight: () => 0,
    });

    const hostData: Record<string, any> = {
      autoDetectBars: true,
      detectedTopBarHeight: 0,
      detectedBottomBarHeight: 0,
      scaled: false,
      hostScaleFactor: 0.94,
      hostScaleBackground: "",
      topInset: 0,
      bottomInset: 0,
    };
    const setData = vi.fn((patch: Record<string, any>) => {
      Object.assign(hostData, patch);
    });
    const hostInstance: any = {
      data: hostData,
      setData,
      getPageId: () => "p1",
      detectCustomBars: hostBehaviorDef.methods.detectCustomBars,
      applyHostState: hostBehaviorDef.methods.applyHostState,
    };
    (globalThis as any).wx = { createSelectorQuery: vi.fn() };

    hostBehaviorDef.lifetimes.attached.call(hostInstance);
    // Initial attach triggers one bar probe (before ready)
    expect(detectBars).toHaveBeenCalledTimes(1);

    const drawer1: any = { getPageId: () => "p1" };
    const drawer2: any = { getPageId: () => "p1" };

    setData.mockClear();
    detectBars.mockClear();

    // Drawer 1 scales -> host updates once, does NOT re-run detectBars
    requestAppScale(drawer1, {
      id: "drawer:1",
      factor: 0.94,
      background: "bg-black",
    });
    expect(setData).toHaveBeenCalledTimes(1);
    expect(detectBars).not.toHaveBeenCalled();

    // Drawer 2 requests identical scale while stacked -> zero host updates
    requestAppScale(drawer2, {
      id: "drawer:2",
      factor: 0.94,
      background: "bg-black",
    });
    expect(setData).toHaveBeenCalledTimes(1);
    expect(detectBars).not.toHaveBeenCalled();

    // Drawer 2 releases while Drawer 1 still scaled -> zero host updates
    releaseAppScale(drawer2, "drawer:2");
    expect(setData).toHaveBeenCalledTimes(1);
    expect(hostData.scaled).toBe(true);

    // Drawer 1 releases -> unscales once
    releaseAppScale(drawer1, "drawer:1");
    expect(setData).toHaveBeenCalledTimes(2);
    expect(hostData.scaled).toBe(false);
    expect(detectBars).not.toHaveBeenCalled();

    hostBehaviorDef.lifetimes.detached.call(hostInstance);
  });
});
