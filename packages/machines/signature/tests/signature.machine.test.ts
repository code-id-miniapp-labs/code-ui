import { afterEach, describe, expect, it, vi } from "vitest";
import { MiniappMachine } from "@code-id-labs/miniapp";
import { diffSnapshot } from "@code-id-labs/utils";
import {
  connectSignature,
  signatureMachine,
  type SignatureCanvas2DContextLike,
  type SignatureCanvasNodeLike,
} from "../src";

const flush = () =>
  new Promise<void>((resolve) =>
    queueMicrotask(() => queueMicrotask(() => queueMicrotask(resolve))),
  );

function toWxmlSnap(snap: ReturnType<typeof connectSignature>) {
  const { paths: _p, currentPath: _c, ...rest } = snap;
  return rest;
}

function createMockCanvasEnv(options?: {
  width?: number;
  height?: number;
  left?: number;
  top?: number;
  dpr?: number;
  dataUrl?: string;
  undoRect?: { left: number; top: number; width: number; height: number } | null;
  clearRect?: { left: number; top: number; width: number; height: number } | null;
}) {
  const width = options?.width ?? 300;
  const height = options?.height ?? 180;
  const left = options?.left ?? 20;
  const top = options?.top ?? 100;
  const dpr = options?.dpr ?? 2;

  const ctx: SignatureCanvas2DContextLike = {
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    globalCompositeOperation: "source-over",
    scale: vi.fn(),
    setTransform: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
  };

  const canvas: SignatureCanvasNodeLike = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ctx),
    toDataURL: vi.fn(
      (mime?: string) =>
        options?.dataUrl ?? `data:${mime ?? "image/png"};base64,MOCK_SIGNATURE`,
    ),
  };

  const rectState = { left, top, width, height };
  const triggerRectState = {
    undo: options?.undoRect ?? null,
    clear: options?.clearRect ?? null,
  };

  const createQueryObj = () => {
    const ops: Array<{ op: "fields" | "rect" | "rectAll"; selector: string }> =
      [];
    let lastSelector = "";
    let lastIsAll = false;
    const queryObj: any = {
      select: vi.fn((selector: string) => {
        lastSelector = selector;
        lastIsAll = false;
        selectCalls.push(selector);
        return queryObj;
      }),
      selectAll: vi.fn((selector: string) => {
        lastSelector = selector;
        lastIsAll = true;
        selectCalls.push(selector);
        return queryObj;
      }),
      fields: vi.fn(() => {
        ops.push({ op: "fields", selector: lastSelector });
        return queryObj;
      }),
      boundingClientRect: vi.fn(() => {
        ops.push({
          op: lastIsAll ? "rectAll" : "rect",
          selector: lastSelector,
        });
        return queryObj;
      }),
      exec: vi.fn((cb: (res: any[]) => void) => {
        const res = ops.map(({ op, selector }) => {
          if (op === "fields") {
            return {
              node: canvas,
              width: rectState.width,
              height: rectState.height,
            };
          }
          if (op === "rectAll" && selector === ".cui-sig-trigger") {
            const list: any[] = [];
            const u = triggerRectState.undo;
            if (u) {
              list.push({
                dataset: { part: "undo-trigger" },
                left: u.left,
                top: u.top,
                width: u.width,
                height: u.height,
              });
            }
            const c = triggerRectState.clear;
            if (c) {
              list.push({
                dataset: { part: "clear-trigger" },
                left: c.left,
                top: c.top,
                width: c.width,
                height: c.height,
              });
            }
            return list;
          }
          if (selector.endsWith("-u")) {
            const u = triggerRectState.undo;
            return u
              ? {
                  dataset: { part: "undo-trigger" },
                  left: u.left,
                  top: u.top,
                  width: u.width,
                  height: u.height,
                }
              : null;
          }
          if (selector.endsWith("-c")) {
            const c = triggerRectState.clear;
            return c
              ? {
                  dataset: { part: "clear-trigger" },
                  left: c.left,
                  top: c.top,
                  width: c.width,
                  height: c.height,
                }
              : null;
          }
          return {
            left: rectState.left,
            top: rectState.top,
            width: rectState.width,
            height: rectState.height,
          };
        });
        cb(res);
      }),
    };
    return queryObj;
  };
  const selectCalls: string[] = [];
  const createSelectorQuery = vi.fn(() => createQueryObj());

  const component: any = {
    id: "sig-test",
    createSelectorQuery,
    triggerEvent: vi.fn(),
  };

  const wxMock = {
    getWindowInfo: vi.fn(() => ({ pixelRatio: dpr })),
    canvasToTempFilePath: vi.fn((cfg: any) => {
      cfg.success?.({ tempFilePath: "wxfile://tmp_signature.png" });
    }),
    getFileSystemManager: vi.fn(() => ({
      readFile: vi.fn((cfg: any) => {
        cfg.success?.({ data: "FALLBACK_BASE64" });
      }),
    })),
  };

  return {
    canvas,
    ctx,
    component,
    wxMock,
    createSelectorQuery,
    selectCalls,
    rectState,
    triggerRectState,
  };
}

describe("@code-id-labs/signature machine", () => {
  const prevWx = (globalThis as Record<string, unknown>).wx;

  afterEach(() => {
    (globalThis as Record<string, unknown>).wx = prevWx;
    vi.restoreAllMocks();
  });

  it("initializes in idle empty state and initializes Canvas 2D with DPR on READY", async () => {
    const env = createMockCanvasEnv({ width: 320, height: 160, dpr: 2 });
    (globalThis as Record<string, unknown>).wx = env.wxMock;
    const onReady = vi.fn();

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig1",
      component: env.component,
      onReady,
    });
    machine.start();

    let api = connectSignature(machine.service);
    expect(api.state).toBe("idle");
    expect(api.empty).toBe(true);
    expect(api.drawing).toBe(false);
    expect(api.ready).toBe(false);
    expect(api.strokeCount).toBe(0);
    expect(api.canUndo).toBe(false);
    expect(api.canRedo).toBe(false);

    machine.send({ type: "READY" });
    await flush();

    api = connectSignature(machine.service);
    expect(api.ready).toBe(true);
    expect(api.canvasProps.id).toBe("cui-sig-canvas");
    expect(env.selectCalls).toContain("#cui-sig-canvas");
    expect(env.canvas.width).toBe(640);
    expect(env.canvas.height).toBe(320);
    expect(env.ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(onReady).toHaveBeenCalledWith({ width: 320, height: 160, dpr: 2 });

    machine.stop();
  });

  it("repaints after setData commits and preserves per-stroke colors when switching strokeColor", async () => {
    const env = createMockCanvasEnv({ width: 300, height: 160, dpr: 2 });
    const setDataCallbacks: Array<() => void> = [];
    const rafCallbacks: Array<() => void> = [];
    env.component.setData = vi.fn((_patch: Record<string, any>, cb?: () => void) => {
      if (cb) setDataCallbacks.push(cb);
    });
    env.canvas.requestAnimationFrame = vi.fn((cb: () => void) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    (globalThis as Record<string, unknown>).wx = env.wxMock;

    const strokeColorHistory: string[] = [];
    const origStroke = env.ctx.stroke;
    env.ctx.stroke = vi.fn(() => {
      strokeColorHistory.push(env.ctx.strokeStyle);
      origStroke();
    });

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-custom-color",
      component: env.component,
      themeMode: "light",
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    // 1. First stroke in Auto (default light ink #0f172a)
    const api = connectSignature(machine.service);
    api.handleTouchStart({ x: 10, y: 20, time: 10 });
    api.handleTouchMove({ x: 60, y: 40, time: 26 });
    api.handleTouchEnd();
    await flush();

    // Simulate WeChat/Skyline completing setData -> barrier callback fires and repaints
    expect(setDataCallbacks.length).toBeGreaterThan(0);
    strokeColorHistory.length = 0;
    while (setDataCallbacks.length > 0) setDataCallbacks.shift()?.();
    while (rafCallbacks.length > 0) rafCallbacks.shift()?.();
    expect(strokeColorHistory).toContain("#0f172a");

    // 2. Switch to custom strokeColor (#1d4ed8) and draw second stroke
    machine.updateProps({ strokeColor: "#1d4ed8" });
    await flush();

    const apiBlue = connectSignature(machine.service);
    apiBlue.handleTouchStart({ x: 20, y: 80, time: 50 });
    apiBlue.handleTouchMove({ x: 90, y: 100, time: 66 });
    apiBlue.handleTouchEnd();
    await flush();

    strokeColorHistory.length = 0;
    while (setDataCallbacks.length > 0) setDataCallbacks.shift()?.();
    while (rafCallbacks.length > 0) rafCallbacks.shift()?.();

    // Post-render repaint must preserve Stroke 1 in #0f172a and Stroke 2 in #1d4ed8
    expect(strokeColorHistory).toContain("#0f172a");
    expect(strokeColorHistory).toContain("#1d4ed8");

    // Exported SVG must also preserve both colors independently
    const svgDataUrl = await connectSignature(machine.service).getDataUrl("svg");
    const decodedSvg = decodeURIComponent(svgDataUrl);
    expect(decodedSvg).toContain('stroke="#0f172a"');
    expect(decodedSvg).toContain('stroke="#1d4ed8"');

    machine.stop();
  });

  it("projects viewport coordinates accurately when async init or scroll rect resolves after stroke starts/ends", async () => {
    const env = createMockCanvasEnv({ left: 32, top: 200, width: 300, height: 176, dpr: 2 });
    const pendingExecs: Array<() => void> = [];
    env.component.createSelectorQuery = vi.fn(() => {
      const ops: Array<"fields" | "rect"> = [];
      const q: any = {
        select: vi.fn(() => q),
        fields: vi.fn(() => {
          ops.push("fields");
          return q;
        }),
        boundingClientRect: vi.fn(() => {
          ops.push("rect");
          return q;
        }),
        exec: vi.fn((cb: (res: any[]) => void) => {
          pendingExecs.push(() => {
            const res = ops.map((op) =>
              op === "fields"
                ? {
                    node: env.canvas,
                    width: env.rectState.width,
                    height: env.rectState.height,
                  }
                : {
                    left: env.rectState.left,
                    top: env.rectState.top,
                    width: env.rectState.width,
                    height: env.rectState.height,
                  },
            );
            cb(res);
          });
        }),
      };
      return q;
    });
    (globalThis as Record<string, unknown>).wx = env.wxMock;

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-async-rect",
      component: env.component,
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    // Case A: User starts drawing BEFORE initial READY query resolves
    const api = connectSignature(machine.service);
    api.handleTouchStart({ x: 82, y: 250, relative: false, time: 10 });
    api.handleTouchMove({ x: 132, y: 290, relative: false, time: 26 });
    await flush();

    // Now initial acquireCanvasNode resolves with rect { left: 32, top: 200 }
    while (pendingExecs.length > 0) pendingExecs.shift()?.();
    await flush();

    api.handleTouchEnd();
    await flush();
    expect(connectSignature(machine.service).paths).toEqual([
      "M 50 50 L 100 90",
    ]);

    // Case B: User scrolls down 120px (top: 200 -> 80) and completes a fast stroke
    // BEFORE refreshCanvasRectForStroke resolves
    env.rectState.top = 80;
    api.handleTouchStart({ x: 52, y: 120, relative: false, time: 50 });
    api.handleTouchMove({ x: 92, y: 150, relative: false, time: 66 });
    api.handleTouchEnd();
    await flush();

    // Resolve the async rect refresh AFTER POINTER_UP already committed
    while (pendingExecs.length > 0) pendingExecs.shift()?.();
    await flush();

    expect(connectSignature(machine.service).paths[1]).toBe(
      "M 20 40 L 60 70",
    );

    machine.stop();
  });

  it("ignores mismatched coordinate-space end points on POINTER_UP", async () => {
    const env = createMockCanvasEnv({ left: 32, top: 200, width: 300, height: 176 });
    (globalThis as Record<string, unknown>).wx = env.wxMock;

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-end-guard",
      component: env.component,
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    const api = connectSignature(machine.service);
    api.handleTouchStart({ x: 20, y: 30, relative: true, time: 10 });
    api.handleTouchMove({ x: 60, y: 50, relative: true, time: 26 });
    // Mismatched relative: false end point should be ignored rather than creating a stray line
    api.handleTouchEnd({ x: 300, y: 500, relative: false, time: 40 });
    await flush();

    expect(connectSignature(machine.service).paths).toEqual([
      "M 20 30 L 60 50",
    ]);

    machine.stop();
  });

  it("intercepts canvas-swallowed taps on floating undo/clear triggers without drawing, deduplicates cross-source taps, and lets empty top-right draw", async () => {
    // Canvas at left=20, top=100 (300x180).
    // Floating Undo button at canvas-relative [230..258, 8..36] -> viewport [250..278, 108..136].
    // Floating Clear button at canvas-relative [264..292, 8..36] -> viewport [284..312, 108..136].
    const env = createMockCanvasEnv({
      left: 20,
      top: 100,
      width: 300,
      height: 180,
      undoRect: { left: 250, top: 108, width: 28, height: 28 },
      clearRect: { left: 284, top: 108, width: 28, height: 28 },
    });
    (globalThis as Record<string, unknown>).wx = env.wxMock;

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-trigger-hit",
      component: env.component,
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    // 1. When canvas is empty, tapping the top-right region (where triggers will appear) draws normally
    const api = connectSignature(machine.service);
    api.handleTouchStart({ x: 298, y: 122, relative: false, time: 10 });
    api.handleTouchMove({ x: 290, y: 150, relative: false, time: 26 });
    api.handleTouchEnd();
    await flush();
    expect(connectSignature(machine.service).strokeCount).toBe(1);

    // Draw a second stroke so undo removes stroke 2 and leaves stroke 1
    api.handleTouchStart({ x: 40, y: 140, relative: false, time: 40 });
    api.handleTouchMove({ x: 80, y: 160, relative: false, time: 56 });
    api.handleTouchEnd();
    await flush();
    expect(connectSignature(machine.service).strokeCount).toBe(2);

    // 2. Dragging off the Undo trigger cancels it without drawing or undoing
    api.handleTouchStart({ x: 264, y: 122, relative: false, time: 70 });
    await flush();
    expect(connectSignature(machine.service).drawing).toBe(false);
    api.handleTouchMove({ x: 100, y: 200, relative: false, time: 86 });
    api.handleTouchEnd({ x: 100, y: 200, relative: false, time: 90 });
    await flush();
    expect(connectSignature(machine.service).strokeCount).toBe(2);

    // 3. Canvas-intercepted tap on Undo trigger removes stroke 2 WITHOUT drawing a dot
    api.handleTouchStart({ x: 264, y: 122, relative: false, time: 100 });
    await flush();
    expect(connectSignature(machine.service).drawing).toBe(false);
    api.handleTouchEnd({ x: 264, y: 122, relative: false, time: 110 });
    await flush();
    expect(connectSignature(machine.service).strokeCount).toBe(1);

    // 4. Immediately echoed native view tap from the same physical tap is deduplicated
    api.handleUndoTap();
    await flush();
    expect(connectSignature(machine.service).strokeCount).toBe(1);

    // 5. Canvas-intercepted tap on Clear trigger clears remaining strokes without drawing
    api.handleTouchStart({ x: 298, y: 122, relative: false, time: 130 });
    api.handleTouchEnd({ x: 298, y: 122, relative: false, time: 140 });
    await flush();
    expect(connectSignature(machine.service).empty).toBe(true);
    expect(connectSignature(machine.service).strokeCount).toBe(0);

    machine.stop();
  });

  it("throttles onDraw and avoids redundant setTransform calls during 120Hz POINTER_MOVE", async () => {
    const env = createMockCanvasEnv({ width: 320, height: 180, dpr: 2 });
    (globalThis as Record<string, unknown>).wx = env.wxMock;
    const onDraw = vi.fn();

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-120hz",
      component: env.component,
      onDraw,
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    const api = connectSignature(machine.service);
    api.handleTouchStart({ x: 10, y: 20, time: 0 });
    await flush();

    const setTransformMock = env.ctx.setTransform as ReturnType<typeof vi.fn>;
    setTransformMock.mockClear();
    onDraw.mockClear();

    // Simulate 30 touchmove events at 120Hz (8ms apart = 240ms total)
    for (let i = 1; i <= 30; i++) {
      api.handleTouchMove({
        x: 10 + i * 8,
        y: 20 + Math.sin(i) * 15,
        time: i * 8,
      });
    }
    await flush();

    // Zero redundant setTransform calls during live touchmove
    expect(setTransformMock).not.toHaveBeenCalled();
    // Throttled to <= 4 onDraw bridge emissions over 240ms instead of 30
    expect(onDraw.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(onDraw.mock.calls.length).toBeLessThanOrEqual(4);

    api.handleTouchEnd();
    await flush();
    expect(connectSignature(machine.service).strokeCount).toBe(1);

    machine.stop();
  });

  it("handles clear-only pads (showUndo=false) via selectAll('.cui-sig-trigger') and ignores out-of-bounds trigger rects", async () => {
    // Reproduces Cards 2 & 3 on demo page: only clear trigger exists (undoRect = null)
    const env = createMockCanvasEnv({
      left: 32,
      top: 740,
      width: 311,
      height: 144,
      undoRect: null,
      clearRect: { left: 307, top: 748, width: 28, height: 28 },
    });
    (globalThis as Record<string, unknown>).wx = env.wxMock;

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-clear-only",
      component: env.component,
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    // Scroll down 500px so canvas moves from top=740 to top=240
    env.rectState.top = 240;
    if (env.triggerRectState.clear) env.triggerRectState.clear.top = 248;

    const api = connectSignature(machine.service);
    api.handleTouchStart({ x: 80, y: 300, relative: false, time: 10 });
    api.handleTouchMove({ x: 160, y: 320, relative: false, time: 26 });
    api.handleTouchEnd();
    await flush();
    expect(connectSignature(machine.service).strokeCount).toBe(1);

    // Tap the single Clear button at top-right (including slightly near its border within 6px slop)
    api.handleTouchStart({ x: 320, y: 260, relative: false, time: 50 });
    await flush();
    expect(connectSignature(machine.service).drawing).toBe(false);
    api.handleTouchEnd({ x: 320, y: 260, relative: false, time: 60 });
    await flush();
    expect(connectSignature(machine.service).empty).toBe(true);
    expect(connectSignature(machine.service).strokeCount).toBe(0);

    machine.stop();
  });

  it("refreshes boundingClientRect on POINTER_DOWN after page scroll when using viewport clientX/clientY", async () => {
    const env = createMockCanvasEnv({ left: 20, top: 400, width: 300, height: 160 });
    (globalThis as Record<string, unknown>).wx = env.wxMock;

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-scroll",
      component: env.component,
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    // Simulate user scrolling the page down 250px so canvas top moves from 400 -> 150
    env.rectState.top = 150;

    const api = connectSignature(machine.service);
    api.handleTouchStart({ x: 60, y: 200, relative: false, time: 10 });
    api.handleTouchMove({ x: 100, y: 230, relative: false, time: 26 });
    api.handleTouchEnd();
    await flush();

    // Coordinates should be relative to live top=150 (y=50 -> 80), NOT stale top=400!
    expect(connectSignature(machine.service).paths).toEqual([
      "M 40 50 L 80 80",
    ]);

    machine.stop();
  });

  it("draws smooth strokes with zero snapshot diffs during POINTER_MOVE and emits onDrawEnd/onChange on POINTER_UP", async () => {
    const env = createMockCanvasEnv();
    (globalThis as Record<string, unknown>).wx = env.wxMock;
    const onDraw = vi.fn();
    const onDrawEnd = vi.fn();
    const onChange = vi.fn();

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig2",
      component: env.component,
      strokeColor: "#1d4ed8",
      strokeWidth: 4,
      onDraw,
      onDrawEnd,
      onChange,
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    const apiStart = connectSignature(machine.service);
    apiStart.handleTouchStart({ x: 10, y: 20, time: 100 });
    await flush();

    const duringDrawing = connectSignature(machine.service);
    expect(duringDrawing.state).toBe("drawing");
    expect(duringDrawing.drawing).toBe(true);
    expect(duringDrawing.empty).toBe(false);
    expect(env.ctx.arc).toHaveBeenCalled();

    // Strip non-WXML keys (matching runtime omitDataKeys) to verify zero setData during touchmove
    const beforeMove = toWxmlSnap(duringDrawing);

    duringDrawing.handleTouchMove({ x: 25, y: 35, time: 116 });
    duringDrawing.handleTouchMove({ x: 50, y: 30, time: 132 });
    duringDrawing.handleTouchMove({ x: 80, y: 45, time: 148 });
    await flush();

    const afterMove = toWxmlSnap(connectSignature(machine.service));
    expect(diffSnapshot(beforeMove, afterMove, "signature")).toBeNull();
    expect(env.ctx.quadraticCurveTo).toHaveBeenCalled();
    expect(onDraw).toHaveBeenCalled();

    connectSignature(machine.service).handleTouchEnd();
    await flush();

    const afterEnd = connectSignature(machine.service);
    expect(afterEnd.state).toBe("idle");
    expect(afterEnd.drawing).toBe(false);
    expect(afterEnd.empty).toBe(false);
    expect(afterEnd.strokeCount).toBe(1);
    expect(afterEnd.canUndo).toBe(true);
    expect(afterEnd.paths).toHaveLength(1);
    expect(afterEnd.paths[0]).toContain("M 10 20");
    expect(onDrawEnd).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);

    machine.stop();
  });

  it("supports single-tap dots, viewport clientX/clientY conversion, undo, redo, and clear", async () => {
    const env = createMockCanvasEnv({ left: 20, top: 100 });
    (globalThis as Record<string, unknown>).wx = env.wxMock;
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const onClear = vi.fn();

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig3",
      component: env.component,
      onUndo,
      onRedo,
      onClear,
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    // Stroke 1: single dot using viewport coordinates (relative: false)
    connectSignature(machine.service).handleTouchStart({
      x: 50,
      y: 140,
      relative: false,
      time: 10,
    });
    connectSignature(machine.service).handleTouchEnd();
    await flush();

    let api = connectSignature(machine.service);
    expect(api.paths).toEqual(["M 30 40 L 30.01 40"]);

    // Stroke 2
    api.handleTouchStart({ x: 10, y: 10, time: 20 });
    api.handleTouchMove({ x: 40, y: 40, time: 40 });
    api.handleTouchEnd();
    await flush();

    api = connectSignature(machine.service);
    expect(api.strokeCount).toBe(2);
    expect(api.canUndo).toBe(true);
    expect(api.canRedo).toBe(false);

    // Undo
    api.undo();
    await flush();
    api = connectSignature(machine.service);
    expect(api.strokeCount).toBe(1);
    expect(api.canUndo).toBe(true);
    expect(api.canRedo).toBe(true);
    expect(onUndo).toHaveBeenCalledTimes(1);

    // Redo
    api.redo();
    await flush();
    api = connectSignature(machine.service);
    expect(api.strokeCount).toBe(2);
    expect(api.canRedo).toBe(false);
    expect(onRedo).toHaveBeenCalledTimes(1);

    // Clear
    api.clear();
    await flush();
    api = connectSignature(machine.service);
    expect(api.empty).toBe(true);
    expect(api.strokeCount).toBe(0);
    expect(api.canUndo).toBe(false);
    expect(api.canRedo).toBe(false);
    expect(onClear).toHaveBeenCalledWith({ paths: [], empty: true });

    machine.stop();
  });

  it("emits null delta for no-op transitions (clear/undo/redo when empty, disabled/readOnly draw)", async () => {
    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-noop",
    });
    machine.start();

    const before = connectSignature(machine.service);
    before.clear();
    before.undo();
    before.redo();
    before.setPaths([]);
    await flush();
    expect(diffSnapshot(before, connectSignature(machine.service), "signature")).toBeNull();

    machine.updateProps({ disabled: true });
    await flush();
    const disabledBefore = connectSignature(machine.service);
    expect(disabledBefore.disabled).toBe(true);
    expect(disabledBefore.interactive).toBe(false);
    disabledBefore.handleTouchStart({ x: 10, y: 10 });
    await flush();
    expect(
      diffSnapshot(disabledBefore, connectSignature(machine.service), "signature"),
    ).toBeNull();

    machine.updateProps({ disabled: false, readOnly: true });
    await flush();
    const roBefore = connectSignature(machine.service);
    expect(roBefore.readOnly).toBe(true);
    roBefore.handleTouchStart({ x: 10, y: 10 });
    await flush();
    expect(
      diffSnapshot(roBefore, connectSignature(machine.service), "signature"),
    ).toBeNull();

    machine.stop();
  });

  it("supports controlled paths, defaultPaths, and reactive dark-mode default ink redraw", async () => {
    const env = createMockCanvasEnv();
    (globalThis as Record<string, unknown>).wx = env.wxMock;

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-ctrl",
      component: env.component,
      paths: ["M 0 0 L 50 50"],
      themeMode: "light",
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    expect(connectSignature(machine.service).paths).toEqual(["M 0 0 L 50 50"]);
    expect(env.ctx.strokeStyle).toBe("#0f172a");

    // Switching to dark mode automatically redraws default ink with light contrast
    machine.updateProps({ themeMode: "dark" });
    await flush();
    expect(env.ctx.strokeStyle).toBe("#f8fafc");

    // Controlled updateProps replaces rendered paths
    machine.updateProps({ paths: ["M 5 5 L 20 20", "M 25 25 L 40 40"] });
    await flush();
    expect(connectSignature(machine.service).strokeCount).toBe(2);

    machine.stop();
  });

  it("exports PNG/JPEG/SVG data URLs and WeChat temp file paths", async () => {
    const env = createMockCanvasEnv();
    (globalThis as Record<string, unknown>).wx = env.wxMock;

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-export",
      component: env.component,
      defaultPaths: ["M 10 10 L 90 40"],
    });
    machine.start();
    machine.send({ type: "READY" });
    await flush();

    const api = connectSignature(machine.service);

    const pngUrl = await api.getDataUrl();
    expect(pngUrl).toBe("data:image/png;base64,MOCK_SIGNATURE");

    const jpgUrl = await api.getDataUrl({
      type: "jpg",
      quality: 0.85,
      backgroundColor: "#ffffff",
    });
    expect(jpgUrl).toBe("data:image/jpeg;base64,MOCK_SIGNATURE");
    expect(env.ctx.fillRect).toHaveBeenCalled();

    const svgUrl = await api.getDataUrl("image/svg+xml");
    expect(svgUrl.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);

    const tempPath = await api.toTempFilePath({ backgroundColor: "#ffffff" });
    expect(tempPath).toBe("wxfile://tmp_signature.png");
    expect(env.wxMock.canvasToTempFilePath).toHaveBeenCalledWith(
      expect.objectContaining({
        canvas: env.canvas,
        fileType: "png",
      }),
    );

    // Empty pad returns empty string for exports
    api.clear();
    await flush();
    expect(await connectSignature(machine.service).getDataUrl()).toBe("");
    expect(await connectSignature(machine.service).toTempFilePath()).toBe("");

    machine.stop();
  });

  it("integrates with form host (register, notify, disabled, errors, reset, stop cleanup)", async () => {
    const unregister = vi.fn();
    let registeredField: any = null;
    const formDisabled = false;
    const formErrors: Array<{ name: string; message: string }> = [];

    const host: any = {
      disabled: () => formDisabled,
      readOnly: () => false,
      errors: (name: string) =>
        formErrors.filter((e) => e.name === name),
      fieldState: () => undefined,
      register: vi.fn((field: any) => {
        registeredField = field;
        return unregister;
      }),
      notify: vi.fn(),
    };

    const machine = new MiniappMachine(signatureMachine, {
      id: "sig-form",
      name: "applicantSignature",
      formContext: host,
    });
    machine.start();
    await flush();

    expect(host.register).toHaveBeenCalledTimes(1);
    expect(registeredField?.name).toBe("applicantSignature");
    expect(registeredField?.getValue()).toEqual([]);

    // User draws a stroke -> notifies form host
    const api = connectSignature(machine.service);
    api.handleTouchStart({ x: 10, y: 10 });
    api.handleTouchMove({ x: 30, y: 30 });
    api.handleTouchEnd();
    await flush();

    expect(registeredField?.getValue()).toHaveLength(1);
    expect(host.notify).toHaveBeenCalledWith(
      "input",
      expect.objectContaining({ name: "applicantSignature" }),
    );
    expect(host.notify).toHaveBeenCalledWith(
      "change",
      expect.objectContaining({ name: "applicantSignature" }),
    );

    // Host-driven reset clears signature without echoing notify
    host.notify.mockClear();
    registeredField.resetValue();
    await flush();
    expect(connectSignature(machine.service).empty).toBe(true);
    expect(host.notify).not.toHaveBeenCalled();

    // Stop cleans up form registration
    machine.stop();
    expect(unregister).toHaveBeenCalledTimes(1);
  });
});
