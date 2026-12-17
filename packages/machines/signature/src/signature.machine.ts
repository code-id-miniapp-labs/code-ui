import { createMachine } from "@code-id-labs/core";
import {
  cleanupFormFieldSync,
  createFormFieldComputed,
  hasFormFieldErrors,
  setupFormFieldSync,
} from "@code-id-labs/form/context";
import { isEqual, isNotEmpty, isNotNull } from "@code-id-labs/utils";
import { dom } from "./signature.dom";
import { defaultSignatureProps } from "./signature.props";
import type {
  CanvasInitParams,
  SignatureCanvas2DContextLike,
  SignatureCanvasNodeLike,
  SignatureExportFormat,
  SignatureExportOptions,
  SignatureHitRect,
  SignatureMachine,
  SignaturePoint,
  SignaturePointerInput,
  SignatureRefs,
  SignatureSchema,
  SignatureService,
  SignatureStroke,
  SignatureTriggerKind,
  SignatureTriggerSource,
} from "./signature.types";
import {
  DEFAULT_DARK_INK,
  DEFAULT_LIGHT_INK,
  DEFAULT_MIN_DISTANCE,
  DEFAULT_SMOOTHING,
  DEFAULT_STROKE_WIDTH,
  DEFAULT_THINNING,
  buildSvgDataUrl,
  clampNumber,
  clearCanvasSurface,
  computeStrokeWidth,
  drawDot,
  drawLineSegment,
  drawQuadraticSegment,
  drawStroke,
  getMidpoint,
  getPointDistance,
  normalizeExportFormat,
  pointsToSvgPath,
} from "./signature.utils";

declare const wx: Record<string, any> | undefined;

const getWx = (): any =>
  typeof wx !== "undefined" && wx
    ? wx
    : (globalThis as Record<string, unknown>).wx;

function getDevicePixelRatio(wxApi: any): number {
  try {
    if (typeof wxApi?.getWindowInfo === "function") {
      const info = wxApi.getWindowInfo();
      if (typeof info?.pixelRatio === "number" && info.pixelRatio > 0) {
        return info.pixelRatio;
      }
    }
    if (typeof wxApi?.getSystemInfoSync === "function") {
      const info = wxApi.getSystemInfoSync();
      if (typeof info?.pixelRatio === "number" && info.pixelRatio > 0) {
        return info.pixelRatio;
      }
    }
  } catch {
    // Fallback outside miniapp runtime
  }
  return 1;
}

function normalizePointerPoint(
  input: SignaturePointerInput,
  refs: { get<K extends keyof SignatureRefs>(key: K): SignatureRefs[K] },
): SignaturePoint | null {
  if (!input || !Number.isFinite(input.x) || !Number.isFinite(input.y)) {
    return null;
  }
  const rect = refs.get("rect");
  const isRelative = input.relative !== false;
  const x = isRelative || !rect ? input.x : input.x - rect.left;
  const y = isRelative || !rect ? input.y : input.y - rect.top;
  return {
    x,
    y,
    pressure: input.pressure,
    time:
      typeof input.time === "number" && Number.isFinite(input.time)
        ? input.time
        : Date.now(),
  };
}

function createExternalStroke(
  path: string,
  color: string,
  usesDefaultColor: boolean,
  size: number,
  simulatePressure: boolean,
  thinning: number,
  smoothing: number,
): SignatureStroke {
  return {
    points: [],
    path,
    color,
    usesDefaultColor,
    size,
    simulatePressure,
    thinning,
    smoothing,
  };
}

function reconcileStrokesWithPaths(
  paths: readonly string[],
  existingStrokes: readonly SignatureStroke[],
  defaults: {
    color: string;
    usesDefaultColor: boolean;
    size: number;
    simulatePressure: boolean;
    thinning: number;
    smoothing: number;
  },
): SignatureStroke[] {
  const next: SignatureStroke[] = [];
  for (let i = 0; i < paths.length; i++) {
    const path = paths[i];
    if (typeof path !== "string" || path.length === 0) continue;
    const prev = existingStrokes[i];
    if (prev && prev.path === path) {
      next.push(prev);
    } else {
      next.push(
        createExternalStroke(
          path,
          defaults.color,
          defaults.usesDefaultColor,
          defaults.size,
          defaults.simulatePressure,
          defaults.thinning,
          defaults.smoothing,
        ),
      );
    }
  }
  return next;
}

function applyCanvasDprTransform(
  ctx: SignatureCanvas2DContextLike,
  dpr: number,
  allowBareScale = false,
): void {
  if (typeof ctx.setTransform === "function") {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  } else if (typeof ctx.resetTransform === "function") {
    ctx.resetTransform();
    if (typeof ctx.scale === "function") ctx.scale(dpr, dpr);
  } else if (allowBareScale && typeof ctx.scale === "function") {
    ctx.scale(dpr, dpr);
  }
}

function repaintCanvas(
  ctx: SignatureCanvas2DContextLike | null,
  width: number,
  height: number,
  dpr: number,
  strokes: readonly SignatureStroke[],
  activePoints: readonly SignaturePoint[],
  activeMeta: SignatureRefs["currentStrokeMeta"],
  defaultInk: string,
): void {
  if (!ctx || width <= 0 || height <= 0) return;
  // Re-apply idempotent DPR transform in case Skyline reset canvas context state on setData.
  applyCanvasDprTransform(ctx, dpr, false);
  // Keep on-screen canvas background transparent so placeholder & guide sit behind
  // canvas in DOM order without blocking touch events; backgroundColor is rendered
  // via CSS on the control container and composited underneath during export.
  clearCanvasSurface(ctx, width, height);
  for (let i = 0; i < strokes.length; i++) {
    const stroke = strokes[i];
    if (stroke) drawStroke(ctx, stroke, defaultInk);
  }
  if (activePoints.length > 0 && activeMeta) {
    drawStroke(
      ctx,
      {
        points: [...activePoints],
        path: "",
        color: activeMeta.color,
        usesDefaultColor: activeMeta.usesDefaultColor,
        size: activeMeta.size,
        simulatePressure: activeMeta.simulatePressure,
        thinning: activeMeta.thinning,
        smoothing: activeMeta.smoothing,
      },
      defaultInk,
    );
  }
}

const ON_DRAW_THROTTLE_MS = 80;

function schedulePostRenderRepaint(
  flush: ((fn: VoidFunction) => void) | undefined,
  component: any,
  refs: CanvasInitParams["refs"],
  computed: CanvasInitParams["computed"],
): void {
  if (refs.get("disposed") || refs.get("repaintPending")) return;
  refs.set("repaintPending", true);

  const doRepaint = () => {
    refs.set("repaintPending", false);
    if (refs.get("disposed")) return;
    const ctx = refs.get("ctx");
    repaintCanvas(
      ctx,
      refs.get("width"),
      refs.get("height"),
      refs.get("dpr"),
      refs.get("strokes"),
      refs.get("currentPoints"),
      refs.get("currentStrokeMeta"),
      computed("themeInkColor"),
    );
    // Re-prime live stroke style if user is actively mid-stroke so appendPoint
    // can draw incrementally without resetting strokeStyle/lineCap/lineJoin per move.
    const meta = refs.get("currentStrokeMeta");
    if (ctx && meta) {
      ctx.strokeStyle = meta.color;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }
  };

  const commitRepaint = () => {
    if (refs.get("disposed")) {
      refs.set("repaintPending", false);
      return;
    }
    const canvas = refs.get("canvas");
    const runOnce = () => {
      if (canvas && typeof canvas.requestAnimationFrame === "function") {
        canvas.requestAnimationFrame(doRepaint);
      } else {
        doRepaint();
      }
    };

    // Enqueue a single coalesced zero-diff setData barrier behind connectToComponent's
    // microtask setData so repaint runs ONCE strictly AFTER view-layer commit.
    if (component && typeof component.setData === "function") {
      try {
        component.setData({}, runOnce);
        return;
      } catch {
        // Fall through to direct repaint if component setData throws
      }
    }
    runOnce();
  };

  const runAfterMicrotask = () => {
    if (refs.get("disposed")) {
      refs.set("repaintPending", false);
      return;
    }
    if (typeof flush === "function") {
      flush(commitRepaint);
    } else {
      commitRepaint();
    }
  };

  if (typeof queueMicrotask === "function") {
    queueMicrotask(runAfterMicrotask);
  } else {
    runAfterMicrotask();
  }
}

function createScopedSelectorQuery(component: any, wxApi: any): any {
  if (component && typeof component.createSelectorQuery === "function") {
    return component.createSelectorQuery();
  }
  if (wxApi && typeof wxApi.createSelectorQuery === "function") {
    const q = wxApi.createSelectorQuery();
    return component && typeof q.in === "function" ? q.in(component) : q;
  }
  return null;
}

const MAX_INIT_RETRIES = 3;

function scheduleCanvasInitRetry(params: CanvasInitParams): void {
  const { refs } = params;
  if (refs.get("disposed")) return;
  const count = refs.get("initRetryCount");
  if (count >= MAX_INIT_RETRIES) return;
  const prevTimer = refs.get("initRetryTimer");
  if (prevTimer !== undefined) clearTimeout(prevTimer);
  refs.set("initRetryCount", count + 1);
  const timer = setTimeout(() => {
    refs.set("initRetryTimer", undefined);
    if (refs.get("disposed")) return;
    acquireCanvasNode(params);
  }, 60);
  refs.set("initRetryTimer", timer);
}

const TRIGGER_SELECTOR = ".cui-sig-trigger";
const TRIGGER_DUAL_HIT_SLOP = 3;
const TRIGGER_SINGLE_HIT_SLOP = 6;
const TRIGGER_DRAG_SLOP = 16;
const TRIGGER_TAP_MAX_DIST = 10;
const TRIGGER_DEDUPE_MS = 180;

function toRelativeHitRect(
  item: any,
  canvasLeft: number,
  canvasTop: number,
  canvasWidth: number,
  canvasHeight: number,
): SignatureHitRect | null {
  if (
    !item ||
    typeof item.left !== "number" ||
    typeof item.top !== "number" ||
    typeof item.width !== "number" ||
    typeof item.height !== "number" ||
    !Number.isFinite(item.left) ||
    !Number.isFinite(item.top) ||
    item.width <= 0 ||
    item.height <= 0
  ) {
    return null;
  }
  // Ignore degenerate full-canvas rect responses from simple selector mocks.
  if (
    canvasWidth > 0 &&
    canvasHeight > 0 &&
    item.width >= canvasWidth - 1 &&
    item.height >= canvasHeight - 1
  ) {
    return null;
  }
  const left = item.left - canvasLeft;
  const top = item.top - canvasTop;
  const right = left + item.width;
  const bottom = top + item.height;
  // Reject rects belonging to a different component instance outside this canvas.
  if (
    canvasWidth > 0 &&
    canvasHeight > 0 &&
    (left < -16 ||
      top < -16 ||
      right > canvasWidth + 16 ||
      bottom > canvasHeight + 16)
  ) {
    return null;
  }
  return { left, top, right, bottom };
}

function extractTriggerHitRects(
  rawSlices: readonly any[],
  undoTriggerId: string | undefined,
  clearTriggerId: string | undefined,
  canvasLeft: number,
  canvasTop: number,
  canvasWidth: number,
  canvasHeight: number,
): {
  undoRect: SignatureHitRect | null;
  clearRect: SignatureHitRect | null;
  hasData: boolean;
} {
  let undoRect: SignatureHitRect | null = null;
  let clearRect: SignatureHitRect | null = null;
  let hasData = false;

  const flat: any[] = [];
  for (let i = 0; i < rawSlices.length; i++) {
    const entry = rawSlices[i];
    if (Array.isArray(entry)) {
      hasData = true;
      for (let j = 0; j < entry.length; j++) flat.push(entry[j]);
    } else if (entry !== undefined) {
      hasData = true;
      flat.push(entry);
    }
  }

  for (let i = 0; i < flat.length; i++) {
    const item = flat[i];
    if (!item || typeof item !== "object") continue;
    const part = item.dataset?.part;
    const itemId = item.id;
    const isUndo =
      part === "undo-trigger" ||
      (Boolean(undoTriggerId) && itemId === undoTriggerId);
    const isClear =
      part === "clear-trigger" ||
      (Boolean(clearTriggerId) && itemId === clearTriggerId);

    if (!isUndo && !isClear) continue;
    const rel = toRelativeHitRect(
      item,
      canvasLeft,
      canvasTop,
      canvasWidth,
      canvasHeight,
    );
    if (!rel) continue;
    if (isUndo && !undoRect) undoRect = rel;
    if (isClear && !clearRect) clearRect = rel;
  }

  // Fallback for legacy mocks without item.id / item.dataset when exactly 2 slots were returned.
  if (!undoRect && !clearRect && rawSlices.length === 2) {
    const rawUndo = rawSlices[0];
    const rawClear = rawSlices[1];
    if (rawUndo && !Array.isArray(rawUndo) && !rawUndo.dataset && !rawUndo.id) {
      undoRect = toRelativeHitRect(
        rawUndo,
        canvasLeft,
        canvasTop,
        canvasWidth,
        canvasHeight,
      );
    }
    if (
      rawClear &&
      !Array.isArray(rawClear) &&
      !rawClear.dataset &&
      !rawClear.id
    ) {
      clearRect = toRelativeHitRect(
        rawClear,
        canvasLeft,
        canvasTop,
        canvasWidth,
        canvasHeight,
      );
    }
  }

  return { undoRect, clearRect, hasData };
}

function isPointInHitRect(
  x: number,
  y: number,
  rect: SignatureHitRect | null,
  slop = 0,
): boolean {
  if (!rect) return false;
  return (
    x >= rect.left - slop &&
    x <= rect.right + slop &&
    y >= rect.top - slop &&
    y <= rect.bottom + slop
  );
}

function hitTestTrigger(
  x: number,
  y: number,
  undoRect: SignatureHitRect | null,
  clearRect: SignatureHitRect | null,
): SignatureTriggerKind | null {
  if (isPointInHitRect(x, y, clearRect, 0)) return "clear";
  if (isPointInHitRect(x, y, undoRect, 0)) return "undo";
  const slop =
    undoRect && clearRect ? TRIGGER_DUAL_HIT_SLOP : TRIGGER_SINGLE_HIT_SLOP;
  if (isPointInHitRect(x, y, clearRect, slop)) return "clear";
  if (isPointInHitRect(x, y, undoRect, slop)) return "undo";
  return null;
}

function isTapSizedPoints(points: readonly SignaturePoint[]): boolean {
  if (points.length === 0 || points.length > 4) return false;
  const first = points[0];
  if (!first) return false;
  for (let i = 1; i < points.length; i++) {
    const pt = points[i];
    if (pt && getPointDistance(first, pt) > TRIGGER_TAP_MAX_DIST) {
      return false;
    }
  }
  return true;
}

function shouldDeduplicateTrigger(
  refs: CanvasInitParams["refs"],
  triggerSource: SignatureTriggerSource | undefined,
): boolean {
  if (!triggerSource) return false;
  const now = Date.now();
  const prevSource = refs.get("lastTriggerSource");
  const prevAt = refs.get("lastTriggerAt");
  if (
    prevSource !== null &&
    prevSource !== triggerSource &&
    now - prevAt < TRIGGER_DEDUPE_MS
  ) {
    return true;
  }
  refs.set("lastTriggerSource", triggerSource);
  refs.set("lastTriggerAt", now);
  return false;
}

function refreshCanvasRectForStroke(params: {
  component: any;
  canvasId: string;
  undoTriggerId?: string | undefined;
  clearTriggerId?: string | undefined;
  strokeSeq: number;
  refs: CanvasInitParams["refs"];
  context: CanvasInitParams["context"];
  computed: CanvasInitParams["computed"];
  send: (event: SignatureSchema["event"]) => void;
}): void {
  const {
    component,
    canvasId,
    undoTriggerId,
    clearTriggerId,
    strokeSeq,
    refs,
    context,
    computed,
    send,
  } = params;
  if (refs.get("disposed")) return;
  const wxApi = getWx();
  const query = createScopedSelectorQuery(component, wxApi);
  if (!query || typeof query.select !== "function") return;
  const nodeRef = query.select(`#${canvasId}`);
  if (!nodeRef || typeof nodeRef.boundingClientRect !== "function") return;

  try {
    let execTarget = nodeRef.boundingClientRect();
    const useSelectAll = typeof execTarget?.selectAll === "function";
    const canChainSelect =
      !useSelectAll &&
      typeof execTarget?.select === "function" &&
      Boolean(undoTriggerId) &&
      Boolean(clearTriggerId);
    if (useSelectAll) {
      execTarget = execTarget.selectAll(TRIGGER_SELECTOR).boundingClientRect();
    } else if (canChainSelect) {
      execTarget = execTarget
        .select(`#${undoTriggerId}`)
        .boundingClientRect()
        .select(`#${clearTriggerId}`)
        .boundingClientRect();
    }

    execTarget.exec((res: any[]) => {
      if (refs.get("disposed")) return;
      const rectItem = Array.isArray(res) ? res[0] : res;
      if (
        !rectItem ||
        typeof rectItem.left !== "number" ||
        typeof rectItem.top !== "number"
      ) {
        return;
      }

      const prevRect = refs.get("rect");
      const prevWidth = refs.get("width");
      const prevHeight = refs.get("height");
      const nextWidth =
        typeof rectItem.width === "number" && rectItem.width > 0
          ? rectItem.width
          : prevWidth;
      const nextHeight =
        typeof rectItem.height === "number" && rectItem.height > 0
          ? rectItem.height
          : prevHeight;

      refs.set("rect", {
        left: rectItem.left,
        top: rectItem.top,
        width: nextWidth,
        height: nextHeight,
      });

      const hadTriggersBefore = Boolean(
        refs.get("undoRect") || refs.get("clearRect"),
      );
      if ((useSelectAll || canChainSelect) && Array.isArray(res) && res.length > 1) {
        const extracted = extractTriggerHitRects(
          res.slice(1),
          undoTriggerId,
          clearTriggerId,
          rectItem.left,
          rectItem.top,
          nextWidth,
          nextHeight,
        );
        if (extracted.hasData) {
          refs.set("undoRect", extracted.undoRect);
          refs.set("clearRect", extracted.clearRect);
        }
      }

      const canvas = refs.get("canvas");
      const ctx = refs.get("ctx");
      const dpr = refs.get("dpr");
      const sizeChanged =
        nextWidth > 0 &&
        nextHeight > 0 &&
        (Math.abs(nextWidth - prevWidth) > 1 ||
          Math.abs(nextHeight - prevHeight) > 1);

      if (sizeChanged && canvas && ctx) {
        canvas.width = Math.max(1, Math.round(nextWidth * dpr));
        canvas.height = Math.max(1, Math.round(nextHeight * dpr));
        applyCanvasDprTransform(ctx, dpr, true);
        refs.set("width", nextWidth);
        refs.set("height", nextHeight);
      }

      const oldLeft = prevRect ? prevRect.left : 0;
      const oldTop = prevRect ? prevRect.top : 0;
      const dx = oldLeft - rectItem.left;
      const dy = oldTop - rectItem.top;
      const newlyDiscoveredTriggers =
        !hadTriggersBefore &&
        Boolean(refs.get("undoRect") || refs.get("clearRect"));

      if (dx === 0 && dy === 0 && !newlyDiscoveredTriggers) {
        if (sizeChanged) {
          repaintCanvas(
            ctx,
            nextWidth,
            nextHeight,
            dpr,
            refs.get("strokes"),
            refs.get("currentPoints"),
            refs.get("currentStrokeMeta"),
            computed("themeInkColor"),
          );
        }
        return;
      }

      const themeInk = computed("themeInkColor");
      const undoRect = refs.get("undoRect");
      const clearRect = refs.get("clearRect");
      const controlsWereVisible = refs.get("controlsVisibleAtStrokeStart");

      // Re-project points collected during this stroke before the fresh rect arrived.
      if (refs.get("activeStrokeSeq") === strokeSeq) {
        const pts = refs.get("currentPoints");
        if (pts.length > 0) {
          for (let i = 0; i < pts.length; i++) {
            const pt = pts[i];
            if (pt) {
              pt.x += dx;
              pt.y += dy;
            }
          }
          const firstPt = pts[0];
          const shiftedHit =
            controlsWereVisible && firstPt && isTapSizedPoints(pts)
              ? hitTestTrigger(firstPt.x, firstPt.y, undoRect, clearRect)
              : null;
          if (shiftedHit) {
            refs.set("currentPoints", []);
            refs.set("pendingRawPoints", []);
            refs.set("currentStrokeMeta", null);
            repaintCanvas(
              refs.get("ctx"),
              refs.get("width"),
              refs.get("height"),
              refs.get("dpr"),
              refs.get("strokes"),
              [],
              null,
              themeInk,
            );
            send({
              type: shiftedHit === "undo" ? "UNDO" : "CLEAR",
              triggerSource: "canvas",
            });
            return;
          }
          repaintCanvas(
            refs.get("ctx"),
            refs.get("width"),
            refs.get("height"),
            refs.get("dpr"),
            refs.get("strokes"),
            pts,
            refs.get("currentStrokeMeta"),
            themeInk,
          );
          return;
        }
      }

      // If POINTER_UP already committed this stroke before the async rect callback fired,
      // shift the committed stroke in-place and repaint so it lands accurately inside canvas.
      const strokes = refs.get("strokes");
      const idx = strokes.findIndex((s) => s.seq === strokeSeq);
      if (idx >= 0) {
        const target = strokes[idx];
        if (target && target.points.length > 0) {
          const shiftedPoints = target.points.map((pt) => ({
            ...pt,
            x: pt.x + dx,
            y: pt.y + dy,
          }));
          const firstPt = shiftedPoints[0];
          const shiftedHit =
            controlsWereVisible && firstPt && isTapSizedPoints(shiftedPoints)
              ? hitTestTrigger(firstPt.x, firstPt.y, undoRect, clearRect)
              : null;
          if (shiftedHit) {
            const cleanedStrokes = strokes.filter((_, i) => i !== idx);
            const currentPaths = context.get("paths");
            const cleanedPaths = Array.isArray(currentPaths)
              ? currentPaths.filter((_, i) => i !== idx)
              : [];
            refs.set("strokes", cleanedStrokes);
            refs.set("lastDrawnPaths", cleanedPaths);
            repaintCanvas(
              refs.get("ctx"),
              refs.get("width"),
              refs.get("height"),
              refs.get("dpr"),
              cleanedStrokes,
              refs.get("currentPoints"),
              refs.get("currentStrokeMeta"),
              themeInk,
            );
            context.set("paths", cleanedPaths);
            send({
              type: shiftedHit === "undo" ? "UNDO" : "CLEAR",
              triggerSource: "canvas",
            });
            return;
          }

          const shiftedPath = pointsToSvgPath(shiftedPoints);
          const nextStrokes = [...strokes];
          nextStrokes[idx] = {
            ...target,
            points: shiftedPoints,
            path: shiftedPath,
          };
          const currentPaths = context.get("paths");
          const nextPaths = Array.isArray(currentPaths) ? [...currentPaths] : [];
          if (idx < nextPaths.length) {
            nextPaths[idx] = shiftedPath;
          }
          refs.set("strokes", nextStrokes);
          refs.set("lastDrawnPaths", nextPaths);
          repaintCanvas(
            refs.get("ctx"),
            refs.get("width"),
            refs.get("height"),
            refs.get("dpr"),
            nextStrokes,
            refs.get("currentPoints"),
            refs.get("currentStrokeMeta"),
            themeInk,
          );
          context.set("paths", nextPaths);
        }
      }
    });
  } catch {
    // Ignore rect refresh errors outside runtime
  }
}

function acquireCanvasNode(params: CanvasInitParams): void {
  const {
    component,
    canvasId,
    undoTriggerId,
    clearTriggerId,
    refs,
    context,
    computed,
    prop,
    flush,
    force,
  } = params;
  if (refs.get("disposed")) return;
  if (!force && refs.get("initInFlight")) return;

  const wxApi = getWx();
  const query = createScopedSelectorQuery(component, wxApi);

  const flushWaiters = () => {
    const waiters = refs.get("initWaiters");
    if (waiters.length > 0) {
      refs.set("initWaiters", []);
      for (const resolve of waiters) resolve();
    }
  };

  if (!query || typeof query.select !== "function") {
    flushWaiters();
    return;
  }

  refs.set("initInFlight", true);

  try {
    const fieldsQuery = query
      .select(`#${canvasId}`)
      .fields({ node: true, size: true });

    // Chain boundingClientRect separately because combining node:true + rect:true
    // in a single .fields() call omits left/top on some WeChat/Skyline versions.
    let execTarget =
      typeof fieldsQuery?.select === "function"
        ? fieldsQuery.select(`#${canvasId}`).boundingClientRect()
        : fieldsQuery;

    const useSelectAll = typeof execTarget?.selectAll === "function";
    const queryTriggers =
      !useSelectAll &&
      typeof execTarget?.select === "function" &&
      Boolean(undoTriggerId) &&
      Boolean(clearTriggerId);
    if (useSelectAll) {
      execTarget = execTarget.selectAll(TRIGGER_SELECTOR).boundingClientRect();
    } else if (queryTriggers) {
      execTarget = execTarget
        .select(`#${undoTriggerId}`)
        .boundingClientRect()
        .select(`#${clearTriggerId}`)
        .boundingClientRect();
    }

    execTarget.exec((res: any[]) => {
      refs.set("initInFlight", false);
      if (refs.get("disposed")) {
        flushWaiters();
        return;
      }

      const item = Array.isArray(res) ? res[0] : null;
      const rectItem = Array.isArray(res) && res.length > 1 ? res[1] : item;
      const node = item?.node as SignatureCanvasNodeLike | undefined;
      const width =
        typeof item?.width === "number" && item.width > 0
          ? item.width
          : typeof rectItem?.width === "number"
            ? rectItem.width
            : 0;
      const height =
        typeof item?.height === "number" && item.height > 0
          ? item.height
          : typeof rectItem?.height === "number"
            ? rectItem.height
            : 0;

      if (!node || typeof node.getContext !== "function") {
        scheduleCanvasInitRetry(params);
        flushWaiters();
        return;
      }
      if (width <= 0 || height <= 0) {
        scheduleCanvasInitRetry(params);
        flushWaiters();
        return;
      }

      const prevTimer = refs.get("initRetryTimer");
      if (prevTimer !== undefined) {
        clearTimeout(prevTimer);
        refs.set("initRetryTimer", undefined);
      }
      refs.set("initRetryCount", 0);

      const ctx = node.getContext("2d");
      if (!ctx) {
        prop("onError")?.({
          message: "Unable to acquire Canvas 2D context",
        });
        flushWaiters();
        return;
      }

      const dpr = getDevicePixelRatio(wxApi);
      const targetPixelW = Math.max(1, Math.round(width * dpr));
      const targetPixelH = Math.max(1, Math.round(height * dpr));
      const prevCanvas = refs.get("canvas");
      const prevWidth = refs.get("width");
      const prevHeight = refs.get("height");
      const prevDpr = refs.get("dpr");
      const needsResize =
        prevCanvas !== node ||
        prevWidth !== width ||
        prevHeight !== height ||
        prevDpr !== dpr ||
        node.width !== targetPixelW ||
        node.height !== targetPixelH;

      if (needsResize) {
        node.width = targetPixelW;
        node.height = targetPixelH;
        applyCanvasDprTransform(ctx, dpr, true);
      } else {
        applyCanvasDprTransform(ctx, dpr, false);
      }

      const left =
        typeof rectItem?.left === "number"
          ? rectItem.left
          : typeof item?.left === "number"
            ? item.left
            : 0;
      const top =
        typeof rectItem?.top === "number"
          ? rectItem.top
          : typeof item?.top === "number"
            ? item.top
            : 0;

      const hadPrevRect = Boolean(refs.get("rect"));
      refs.set("canvas", node);
      refs.set("ctx", ctx);
      refs.set("dpr", dpr);
      refs.set("width", width);
      refs.set("height", height);
      refs.set("rect", { left, top, width, height });

      if ((useSelectAll || queryTriggers) && Array.isArray(res) && res.length > 2) {
        const extracted = extractTriggerHitRects(
          res.slice(2),
          undoTriggerId,
          clearTriggerId,
          left,
          top,
          width,
          height,
        );
        if (extracted.hasData) {
          refs.set("undoRect", extracted.undoRect);
          refs.set("clearRect", extracted.clearRect);
        }
      }

      // Flush any raw touch points buffered while waiting for initial canvas/rect.
      const pendingRaw = refs.get("pendingRawPoints");
      if (pendingRaw.length > 0) {
        const minDist = computed("resolvedMinDistance");
        const converted = refs.get("currentPoints");
        for (let i = 0; i < pendingRaw.length; i++) {
          const rawPt = pendingRaw[i];
          if (!rawPt) continue;
          const pt = normalizePointerPoint(rawPt, refs);
          if (!pt) continue;
          const prev = converted[converted.length - 1];
          if (!prev || getPointDistance(prev, pt) >= minDist) {
            converted.push(pt);
          }
        }
        refs.set("pendingRawPoints", []);
        refs.set("currentPoints", converted);
      }

      const paths = context.get("paths");
      const themeInk = computed("themeInkColor");
      const ink = computed("resolvedInkColor");
      const bg = prop("backgroundColor") || "";
      let strokes = reconcileStrokesWithPaths(paths, refs.get("strokes"), {
        color: ink,
        usesDefaultColor: computed("usesDefaultInk"),
        size: computed("resolvedStrokeWidth"),
        simulatePressure: computed("resolvedSimulatePressure"),
        thinning: computed("resolvedThinning"),
        smoothing: computed("resolvedSmoothing"),
      });

      // If any viewport-based stroke was committed before the initial rect resolved,
      // shift its coordinates into canvas-local space now that rect is known.
      let resolvedPaths = paths;
      if (!hadPrevRect && (left !== 0 || top !== 0)) {
        let shiftedAny = false;
        const nextPaths = Array.isArray(paths) ? [...paths] : [];
        strokes = strokes.map((stroke, idx) => {
          if (!stroke.unprojected || stroke.points.length === 0) return stroke;
          shiftedAny = true;
          const shiftedPoints = stroke.points.map((pt) => ({
            ...pt,
            x: pt.x - left,
            y: pt.y - top,
          }));
          const shiftedPath = pointsToSvgPath(shiftedPoints);
          if (idx < nextPaths.length) {
            nextPaths[idx] = shiftedPath;
          }
          return {
            ...stroke,
            points: shiftedPoints,
            path: shiftedPath,
            unprojected: false,
          };
        });
        if (shiftedAny) {
          resolvedPaths = nextPaths;
        }
      }

      refs.set("strokes", strokes);
      refs.set("lastDrawnPaths", resolvedPaths);
      refs.set("lastDrawnInk", themeInk);
      refs.set("lastDrawnBg", bg);
      if (resolvedPaths !== paths) {
        context.set("paths", resolvedPaths);
      }

      const currentPoints = refs.get("currentPoints");
      repaintCanvas(
        ctx,
        width,
        height,
        dpr,
        strokes,
        currentPoints,
        refs.get("currentStrokeMeta"),
        themeInk,
      );
      if (currentPoints.length > 0 && refs.get("lastWidth") < 0) {
        refs.set("lastWidth", Math.abs(refs.get("lastWidth")));
      }

      const wasReady = context.get("ready");
      if (!wasReady) {
        context.set("ready", true);
      }
      if (
        (!wasReady || needsResize) &&
        (strokes.length > 0 || currentPoints.length > 0)
      ) {
        schedulePostRenderRepaint(flush, component, refs, computed);
      }
      if (!wasReady || needsResize) {
        prop("onReady")?.({ width, height, dpr });
      }

      flushWaiters();
    });
  } catch (err) {
    refs.set("initInFlight", false);
    prop("onError")?.({
      message:
        err instanceof Error ? err.message : "Failed to initialize canvas",
      err,
    });
    flushWaiters();
  }
}

function ensureCanvasReady(service: SignatureService): Promise<boolean> {
  const { refs, context, computed, prop, scope } = service;
  if (refs.get("disposed")) return Promise.resolve(false);
  if (refs.get("canvas") && refs.get("ctx") && refs.get("width") > 0) {
    return Promise.resolve(true);
  }
  const component = prop("component") ?? scope.component;
  const wxApi = getWx();
  const canQuery =
    Boolean(component && typeof component.createSelectorQuery === "function") ||
    Boolean(wxApi && typeof wxApi.createSelectorQuery === "function");
  if (!canQuery) return Promise.resolve(false);

  return new Promise<boolean>((resolve) => {
    const waiters = refs.get("initWaiters");
    waiters.push(() => {
      resolve(Boolean(refs.get("canvas") && refs.get("ctx")));
    });
    refs.set("initWaiters", waiters);
    acquireCanvasNode({
      component,
      canvasId: dom.getCanvasId(scope),
      undoTriggerId: dom.getUndoTriggerId(scope),
      clearTriggerId: dom.getClearTriggerId(scope),
      refs,
      context,
      computed,
      prop,
    });
  });
}

function applyTemporaryExportBackground(
  service: SignatureService,
  exportBg: string | undefined,
): (() => void) | null {
  if (!exportBg) return null;

  const ctx = service.refs.get("ctx");
  const width = service.refs.get("width");
  const height = service.refs.get("height");
  if (!ctx || width <= 0 || height <= 0) return null;

  const prevComposite = ctx.globalCompositeOperation;
  if (typeof ctx.save === "function") ctx.save();
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = exportBg;
  ctx.fillRect(0, 0, width, height);
  if (typeof ctx.restore === "function") {
    ctx.restore();
  } else if (prevComposite !== undefined) {
    ctx.globalCompositeOperation = prevComposite;
  }

  return () => {
    repaintCanvas(
      service.refs.get("ctx"),
      service.refs.get("width"),
      service.refs.get("height"),
      service.refs.get("dpr"),
      service.refs.get("strokes"),
      service.refs.get("currentPoints"),
      service.refs.get("currentStrokeMeta"),
      service.computed("themeInkColor"),
    );
  };
}

export async function exportSignatureDataUrl(
  service: SignatureService,
  optionsOrType?: SignatureExportOptions | SignatureExportFormat,
  qualityArg?: number,
): Promise<string> {
  const opts: SignatureExportOptions =
    typeof optionsOrType === "string"
      ? { type: optionsOrType, quality: qualityArg }
      : (optionsOrType ?? {});

  const paths = service.context.get("paths");
  if (paths.length === 0 && service.refs.get("currentPoints").length === 0) {
    return "";
  }

  const format = normalizeExportFormat(
    opts.type,
    service.prop("exportType") ?? "png",
  );
  const quality = clampNumber(
    opts.quality ?? service.prop("exportQuality") ?? 1,
    0,
    1,
  );
  const exportBg =
    opts.backgroundColor ?? (service.prop("backgroundColor") || undefined);

  if (format.isSvg) {
    return buildSvgDataUrl(paths, {
      width: service.refs.get("width") || 300,
      height: service.refs.get("height") || 150,
      strokeColor: service.computed("resolvedInkColor"),
      strokeWidth: service.computed("resolvedStrokeWidth"),
      backgroundColor: exportBg,
      strokes: service.refs.get("strokes"),
      defaultInkColor: service.computed("themeInkColor"),
    });
  }

  const hasCanvas = await ensureCanvasReady(service);
  const canvas = service.refs.get("canvas");
  if (!hasCanvas || !canvas) return "";

  const effectiveBg =
    exportBg ?? (format.wxFileType === "jpg" ? "#ffffff" : undefined);
  const restore = applyTemporaryExportBackground(service, effectiveBg);

  try {
    if (typeof canvas.toDataURL === "function") {
      try {
        const dataUrl = canvas.toDataURL(format.mimeType, quality);
        if (typeof dataUrl === "string" && dataUrl.startsWith("data:")) {
          return dataUrl;
        }
      } catch {
        // Fallback to wx.canvasToTempFilePath + readFile below
      }
    }

    const wxApi = getWx();
    if (
      !wxApi ||
      typeof wxApi.canvasToTempFilePath !== "function" ||
      typeof wxApi.getFileSystemManager !== "function"
    ) {
      return "";
    }

    const tempPath = await new Promise<string>((resolve, reject) => {
      wxApi.canvasToTempFilePath({
        canvas,
        fileType: format.wxFileType,
        quality,
        ...(opts.destWidth ? { destWidth: opts.destWidth } : {}),
        ...(opts.destHeight ? { destHeight: opts.destHeight } : {}),
        success: (res: { tempFilePath?: string }) =>
          resolve(res?.tempFilePath ?? ""),
        fail: (err: unknown) => reject(err),
      });
    });

    if (!tempPath) return "";

    const fs = wxApi.getFileSystemManager();
    if (!fs || typeof fs.readFile !== "function") return "";

    const base64 = await new Promise<string>((resolve, reject) => {
      fs.readFile({
        filePath: tempPath,
        encoding: "base64",
        success: (res: { data?: string | ArrayBuffer }) =>
          resolve(typeof res?.data === "string" ? res.data : ""),
        fail: (err: unknown) => reject(err),
      });
    });

    return base64 ? `data:${format.mimeType};base64,${base64}` : "";
  } catch (err) {
    service.prop("onError")?.({
      message:
        err instanceof Error ? err.message : "Failed to export signature image",
      err,
    });
    return "";
  } finally {
    restore?.();
  }
}

export async function exportSignatureTempFilePath(
  service: SignatureService,
  options?: SignatureExportOptions,
): Promise<string> {
  const opts = options ?? {};
  const paths = service.context.get("paths");
  if (paths.length === 0 && service.refs.get("currentPoints").length === 0) {
    return "";
  }

  const hasCanvas = await ensureCanvasReady(service);
  const canvas = service.refs.get("canvas");
  if (!hasCanvas || !canvas) return "";

  const wxApi = getWx();
  if (!wxApi || typeof wxApi.canvasToTempFilePath !== "function") {
    return "";
  }

  const format = normalizeExportFormat(
    opts.type,
    service.prop("exportType") ?? "png",
  );
  const quality = clampNumber(
    opts.quality ?? service.prop("exportQuality") ?? 1,
    0,
    1,
  );
  const effectiveBg =
    opts.backgroundColor ??
    (service.prop("backgroundColor") ||
      (format.wxFileType === "jpg" ? "#ffffff" : undefined));

  const restore = applyTemporaryExportBackground(service, effectiveBg);

  try {
    const tempFilePath = await new Promise<string>((resolve, reject) => {
      wxApi.canvasToTempFilePath({
        canvas,
        fileType: format.wxFileType,
        quality,
        ...(opts.destWidth ? { destWidth: opts.destWidth } : {}),
        ...(opts.destHeight ? { destHeight: opts.destHeight } : {}),
        success: (res: { tempFilePath?: string }) =>
          resolve(res?.tempFilePath ?? ""),
        fail: (err: unknown) => reject(err),
      });
    });
    return tempFilePath;
  } catch (err) {
    service.prop("onError")?.({
      message:
        err instanceof Error
          ? err.message
          : "Failed to export signature temporary file",
      err,
    });
    throw err;
  } finally {
    restore?.();
  }
}

export const signatureMachine: SignatureMachine =
  createMachine<SignatureSchema>({
    props: ({ props }) => ({
      ...defaultSignatureProps,
      ...props,
    }),

    initialState: () => "idle",

    refs: ({ prop }) => ({
      canvas: null,
      ctx: null,
      dpr: 1,
      width: 0,
      height: 0,
      rect: null,
      initInFlight: false,
      initRetryCount: 0,
      initRetryTimer: undefined,
      initWaiters: [],
      activeStrokeSeq: 0,
      currentStrokeRelative: true,
      pendingRawPoints: [],
      repaintPending: false,
      lastDrawEmitAt: 0,
      undoRect: null,
      clearRect: null,
      pendingTrigger: null,
      controlsVisibleAtStrokeStart: false,
      lastTriggerSource: null,
      lastTriggerAt: 0,
      strokes: [],
      redoStack: [],
      currentPoints: [],
      currentStrokeMeta: null,
      lastVelocity: 0,
      lastWidth: DEFAULT_STROKE_WIDTH,
      lastDrawnPaths: null,
      lastDrawnInk: "",
      lastDrawnBg: "",
      initialPaths: Array.isArray(prop("paths"))
        ? [...(prop("paths") as string[])]
        : Array.isArray(prop("defaultPaths"))
          ? [...(prop("defaultPaths") as string[])]
          : [],
      formField: undefined,
      disposed: false,
    }),

    context: ({ prop, bindable, getRefs }) => ({
      paths: bindable<string[]>(() => {
        const controlled = prop("paths");
        const defaultVal = prop("defaultPaths");
        return {
          value: isNotNull(controlled) ? controlled : undefined,
          defaultValue: Array.isArray(controlled)
            ? controlled
            : Array.isArray(defaultVal)
              ? defaultVal
              : [],
          isEqual,
          onChange: (nextPaths) => {
            const safePaths = Array.isArray(nextPaths) ? nextPaths : [];
            const empty = safePaths.length === 0;
            prop("onChange")?.({
              value: safePaths,
              paths: safePaths,
              strokeCount: safePaths.length,
              empty,
            });
            const formField = getRefs().get("formField");
            if (formField) {
              formField.emitInput(safePaths);
              formField.emitChange(safePaths);
            }
          },
        };
      }),

      redoCount: bindable<number>(() => ({
        defaultValue: 0,
      })),

      ready: bindable<boolean>(() => ({
        defaultValue: false,
      })),

      invalid: bindable<boolean>(() => {
        const rawInvalid = prop("invalid");
        return {
          value: isNotEmpty(rawInvalid) ? Boolean(rawInvalid) : undefined,
          defaultValue: false,
        };
      }),
    }),

    computed: {
      ...createFormFieldComputed("signature"),

      isInvalid: ({ prop, refs, context, scope }) =>
        Boolean(
          context.get("invalid") ||
          hasFormFieldErrors(prop, refs, scope, "signature"),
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

      strokeCount: ({ context }) => {
        const paths = context.get("paths");
        return Array.isArray(paths) ? paths.length : 0;
      },

      isEmpty: ({ computed, state }) =>
        computed("strokeCount") === 0 && !state.matches("drawing"),

      canUndo: ({ computed }) => computed("strokeCount") > 0,

      canRedo: ({ context }) => context.get("redoCount") > 0,

      usesDefaultInk: ({ prop }) => {
        const explicit = prop("strokeColor") || prop("drawing")?.fill || "";
        return explicit.trim().length === 0;
      },

      themeInkColor: ({ prop }) => {
        const bg = (prop("backgroundColor") || "").trim();
        if (bg) return DEFAULT_LIGHT_INK;
        return prop("themeMode") === "dark"
          ? DEFAULT_DARK_INK
          : DEFAULT_LIGHT_INK;
      },

      resolvedInkColor: ({ prop, computed }) => {
        const explicit = (
          prop("strokeColor") ||
          prop("drawing")?.fill ||
          ""
        ).trim();
        if (explicit) return explicit;
        return computed("themeInkColor");
      },

      resolvedStrokeWidth: ({ prop }) => {
        const flat = prop("strokeWidth");
        if (typeof flat === "number" && Number.isFinite(flat) && flat > 0) {
          return flat;
        }
        const opt = prop("drawing")?.size;
        if (typeof opt === "number" && Number.isFinite(opt) && opt > 0) {
          return opt;
        }
        return DEFAULT_STROKE_WIDTH;
      },

      resolvedSimulatePressure: ({ prop }) => {
        const flat = prop("simulatePressure");
        if (typeof flat === "boolean") return flat;
        const opt = prop("drawing")?.simulatePressure;
        if (typeof opt === "boolean") return opt;
        return true;
      },

      resolvedThinning: ({ prop }) => {
        const opt = prop("drawing")?.thinning;
        return typeof opt === "number" && Number.isFinite(opt)
          ? clampNumber(opt, 0, 1)
          : DEFAULT_THINNING;
      },

      resolvedSmoothing: ({ prop }) => {
        const opt = prop("drawing")?.smoothing;
        return typeof opt === "number" && Number.isFinite(opt)
          ? clampNumber(opt, 0, 1)
          : DEFAULT_SMOOTHING;
      },

      resolvedMinDistance: ({ prop }) => {
        const opt = prop("drawing")?.minDistance;
        return typeof opt === "number" && Number.isFinite(opt) && opt >= 0
          ? opt
          : DEFAULT_MIN_DISTANCE;
      },
    },

    effects: ["syncCanvasVisuals"],
    entry: ["setupFormField"],
    exit: ["markDisposed", "clearActiveStroke", "cleanupFormField"],

    on: {
      READY: {
        actions: ["initCanvas"],
      },
      RESIZE: {
        actions: ["resizeCanvas"],
      },
      REDRAW: {
        actions: ["redrawCanvas"],
      },
      CLEAR: {
        guard: "hasStrokes",
        target: "idle",
        actions: ["clearPaths"],
      },
      UNDO: {
        guard: "canUndo",
        target: "idle",
        actions: ["undoStroke"],
      },
      REDO: {
        guard: "canRedo",
        target: "idle",
        actions: ["redoStroke"],
      },
      SET_PATHS: {
        target: "idle",
        actions: ["setPaths"],
      },
      CANVAS_ERROR: {
        actions: ["emitCanvasError"],
      },
    },

    states: {
      idle: {
        tags: ["idle"],
        entry: ["clearActiveStroke"],
        on: {
          POINTER_DOWN: [
            {
              guard: "isInteractiveAndHitsTrigger",
              actions: ["captureTriggerPress"],
            },
            {
              guard: "isInteractive",
              target: "drawing",
              actions: ["startStroke"],
            },
          ],
          POINTER_MOVE: {
            guard: "hasPendingTrigger",
            actions: ["updateTriggerPress"],
          },
          POINTER_UP: {
            guard: "hasPendingTrigger",
            actions: ["commitTriggerPress"],
          },
        },
      },

      drawing: {
        tags: ["drawing"],
        on: {
          POINTER_MOVE: {
            actions: ["appendPoint"],
          },
          POINTER_UP: {
            target: "idle",
            actions: ["endStroke"],
          },
        },
      },
    },

    implementations: {
      guards: {
        isInteractive: ({ computed }) => computed("isInteractive"),
        isInteractiveAndHitsTrigger: ({ event, refs, computed }) => {
          if (event.type !== "POINTER_DOWN") return false;
          if (!computed("isInteractive") || computed("strokeCount") === 0) {
            return false;
          }
          const undoRect = refs.get("undoRect");
          const clearRect = refs.get("clearRect");
          if (!undoRect && !clearRect) return false;
          const pt = normalizePointerPoint(event.point, refs);
          if (!pt) return false;
          return hitTestTrigger(pt.x, pt.y, undoRect, clearRect) !== null;
        },
        hasPendingTrigger: ({ refs }) => refs.get("pendingTrigger") !== null,
        hasStrokes: ({ computed, state }) =>
          computed("isInteractive") &&
          (computed("strokeCount") > 0 || state.matches("drawing")),
        canUndo: ({ computed }) =>
          computed("isInteractive") && computed("canUndo"),
        canRedo: ({ computed }) =>
          computed("isInteractive") && computed("canRedo"),
      },

      effects: {
        syncCanvasVisuals: ({
          context,
          computed,
          prop,
          refs,
          scope,
          flush,
          track,
        }) => {
          track(
            [
              () => {
                const p = context.get("paths");
                return Array.isArray(p) ? p.join("\n") : "";
              },
              () => computed("themeInkColor"),
              () => prop("backgroundColor"),
            ],
            () => {
              if (refs.get("disposed")) return;
              const paths = context.get("paths");
              const safePaths = Array.isArray(paths) ? paths : [];
              const themeInk = computed("themeInkColor");
              const ink = computed("resolvedInkColor");
              const bg = prop("backgroundColor") || "";

              const sameAsDrawn =
                refs.get("lastDrawnPaths") === safePaths &&
                refs.get("lastDrawnInk") === themeInk &&
                refs.get("lastDrawnBg") === bg;
              if (sameAsDrawn) return;

              const strokes = reconcileStrokesWithPaths(
                safePaths,
                refs.get("strokes"),
                {
                  color: ink,
                  usesDefaultColor: computed("usesDefaultInk"),
                  size: computed("resolvedStrokeWidth"),
                  simulatePressure: computed("resolvedSimulatePressure"),
                  thinning: computed("resolvedThinning"),
                  smoothing: computed("resolvedSmoothing"),
                },
              );
              refs.set("strokes", strokes);
              refs.set("lastDrawnPaths", safePaths);
              refs.set("lastDrawnInk", themeInk);
              refs.set("lastDrawnBg", bg);

              const ctx = refs.get("ctx");
              repaintCanvas(
                ctx,
                refs.get("width"),
                refs.get("height"),
                refs.get("dpr"),
                strokes,
                refs.get("currentPoints"),
                refs.get("currentStrokeMeta"),
                themeInk,
              );
              if (ctx && strokes.length > 0) {
                schedulePostRenderRepaint(
                  flush,
                  prop("component") ?? scope.component,
                  refs,
                  computed,
                );
              }
            },
          );
        },
      },

      actions: {
        setupFormField: ({ prop, context, computed, refs, scope }) => {
          setupFormFieldSync(
            {
              component: prop("component") ?? scope.component,
              getHost: () => prop("formContext"),
              id: scope.id ?? "signature",
              rootId: dom.getRootId(scope),
              getFormId: () => prop("form") || "",
              getName: () => prop("name") || "",
              getValue: () => context.get("paths"),
              setValue: (val) => {
                const next = Array.isArray(val)
                  ? val.filter((v): v is string => typeof v === "string")
                  : [];
                refs.set("redoStack", []);
                if (context.get("redoCount") !== 0) context.set("redoCount", 0);
                context.set("paths", next);
              },
              resetValue: () => {
                const init = refs.get("initialPaths");
                refs.set("redoStack", []);
                if (context.get("redoCount") !== 0) context.set("redoCount", 0);
                context.set("paths", [...init]);
              },
              getRules: () => prop("rules") ?? [],
              getValidateOn: () => prop("validateOn"),
              isDisabled: () => computed("isDisabled"),
            },
            refs,
          );
        },

        cleanupFormField: ({ refs }) => {
          cleanupFormFieldSync(refs);
        },

        markDisposed: ({ refs }) => {
          refs.set("disposed", true);
          refs.set("repaintPending", false);
          const timer = refs.get("initRetryTimer");
          if (timer !== undefined) {
            clearTimeout(timer);
            refs.set("initRetryTimer", undefined);
          }
          const waiters = refs.get("initWaiters");
          if (waiters.length > 0) {
            refs.set("initWaiters", []);
            for (const resolve of waiters) resolve();
          }
          refs.set("canvas", null);
          refs.set("ctx", null);
        },

        initCanvas: ({ prop, refs, context, computed, scope, flush }) => {
          acquireCanvasNode({
            component: prop("component") ?? scope.component,
            canvasId: dom.getCanvasId(scope),
            undoTriggerId: dom.getUndoTriggerId(scope),
            clearTriggerId: dom.getClearTriggerId(scope),
            refs,
            context,
            computed,
            prop,
            flush,
          });
        },

        resizeCanvas: ({ prop, refs, context, computed, scope, flush }) => {
          acquireCanvasNode({
            component: prop("component") ?? scope.component,
            canvasId: dom.getCanvasId(scope),
            undoTriggerId: dom.getUndoTriggerId(scope),
            clearTriggerId: dom.getClearTriggerId(scope),
            refs,
            context,
            computed,
            prop,
            flush,
            force: true,
          });
        },

        redrawCanvas: ({ refs, context, computed, prop }) => {
          const paths = context.get("paths");
          const safePaths = Array.isArray(paths) ? paths : [];
          const themeInk = computed("themeInkColor");
          const ink = computed("resolvedInkColor");
          const bg = prop("backgroundColor") || "";
          const strokes = reconcileStrokesWithPaths(
            safePaths,
            refs.get("strokes"),
            {
              color: ink,
              usesDefaultColor: computed("usesDefaultInk"),
              size: computed("resolvedStrokeWidth"),
              simulatePressure: computed("resolvedSimulatePressure"),
              thinning: computed("resolvedThinning"),
              smoothing: computed("resolvedSmoothing"),
            },
          );
          refs.set("strokes", strokes);
          refs.set("lastDrawnPaths", safePaths);
          refs.set("lastDrawnInk", themeInk);
          refs.set("lastDrawnBg", bg);
          repaintCanvas(
            refs.get("ctx"),
            refs.get("width"),
            refs.get("height"),
            refs.get("dpr"),
            strokes,
            refs.get("currentPoints"),
            refs.get("currentStrokeMeta"),
            themeInk,
          );
        },

        captureTriggerPress: ({ event, refs }) => {
          if (event.type !== "POINTER_DOWN") return;
          const pt = normalizePointerPoint(event.point, refs);
          if (!pt) {
            refs.set("pendingTrigger", null);
            return;
          }
          refs.set("currentStrokeRelative", event.point.relative !== false);
          refs.set(
            "pendingTrigger",
            hitTestTrigger(
              pt.x,
              pt.y,
              refs.get("undoRect"),
              refs.get("clearRect"),
            ),
          );
        },

        updateTriggerPress: ({ event, refs }) => {
          if (event.type !== "POINTER_MOVE") return;
          const pending = refs.get("pendingTrigger");
          if (!pending) return;
          const pt = normalizePointerPoint(event.point, refs);
          if (!pt) return;
          const targetRect =
            pending === "undo" ? refs.get("undoRect") : refs.get("clearRect");
          if (!isPointInHitRect(pt.x, pt.y, targetRect, TRIGGER_DRAG_SLOP)) {
            refs.set("pendingTrigger", null);
          }
        },

        commitTriggerPress: ({ event, refs, send }) => {
          if (event.type !== "POINTER_UP") return;
          const pending = refs.get("pendingTrigger");
          refs.set("pendingTrigger", null);
          if (!pending || event.cancel) return;

          if (
            event.point &&
            (event.point.relative !== false) ===
              refs.get("currentStrokeRelative")
          ) {
            const pt = normalizePointerPoint(event.point, refs);
            const targetRect =
              pending === "undo" ? refs.get("undoRect") : refs.get("clearRect");
            if (
              pt &&
              !isPointInHitRect(pt.x, pt.y, targetRect, TRIGGER_DRAG_SLOP)
            ) {
              return;
            }
          }

          send({
            type: pending === "undo" ? "UNDO" : "CLEAR",
            triggerSource: "canvas",
          });
        },

        startStroke: ({
          event,
          refs,
          context,
          computed,
          prop,
          scope,
          flush,
          send,
        }) => {
          if (event.type !== "POINTER_DOWN") return;

          const nextSeq = refs.get("activeStrokeSeq") + 1;
          refs.set("activeStrokeSeq", nextSeq);
          const isRelative = event.point.relative !== false;
          refs.set("currentStrokeRelative", isRelative);
          refs.set("pendingTrigger", null);
          refs.set("controlsVisibleAtStrokeStart", computed("strokeCount") > 0);

          const component = prop("component") ?? scope.component;
          const canvasId = dom.getCanvasId(scope);
          const undoTriggerId = dom.getUndoTriggerId(scope);
          const clearTriggerId = dom.getClearTriggerId(scope);
          const needsInit = !refs.get("ctx") || refs.get("width") <= 0;

          if (needsInit) {
            acquireCanvasNode({
              component,
              canvasId,
              undoTriggerId,
              clearTriggerId,
              refs,
              context,
              computed,
              prop,
              flush,
            });
          } else if (!isRelative) {
            refreshCanvasRectForStroke({
              component,
              canvasId,
              undoTriggerId,
              clearTriggerId,
              strokeSeq: nextSeq,
              refs,
              context,
              computed,
              send,
            });
          }

          if (refs.get("redoStack").length > 0) {
            refs.set("redoStack", []);
            if (context.get("redoCount") !== 0) {
              context.set("redoCount", 0);
            }
          }

          const minDist = computed("resolvedMinDistance");
          const meta = {
            color: computed("resolvedInkColor"),
            usesDefaultColor: computed("usesDefaultInk"),
            size: computed("resolvedStrokeWidth"),
            simulatePressure: computed("resolvedSimulatePressure"),
            thinning: computed("resolvedThinning"),
            smoothing: computed("resolvedSmoothing"),
            minDistanceSq: minDist * minDist,
          };

          // If viewport coordinates arrived while canvas/rect is still acquiring asynchronously,
          // buffer the raw point so we convert it using the real rect once acquired.
          if (!isRelative && !refs.get("rect") && refs.get("initInFlight")) {
            refs.set("currentStrokeMeta", meta);
            refs.set("currentPoints", []);
            refs.set("pendingRawPoints", [event.point]);
            refs.set("lastVelocity", 0);
            refs.set("lastWidth", -meta.size);
            return;
          }

          const pt = normalizePointerPoint(event.point, refs);
          if (!pt) return;

          const ctx = refs.get("ctx");
          let drewDot = false;
          if (ctx) {
            applyCanvasDprTransform(ctx, refs.get("dpr"), false);
            drawDot(ctx, pt, meta.size, meta.color);
            // Prime stroke styles once per stroke so 120Hz appendPoint only updates lineWidth.
            ctx.strokeStyle = meta.color;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            drewDot = true;
          }

          refs.set("currentStrokeMeta", meta);
          refs.set("currentPoints", [pt]);
          refs.set("pendingRawPoints", []);
          refs.set("lastVelocity", 0);
          refs.set("lastWidth", drewDot ? meta.size : -meta.size);
          refs.set("lastDrawEmitAt", pt.time ?? Date.now());

          // Repaint once after startStroke's setData commits (drawing: false -> true)
          // so Skyline/WebView canvas textures invalidated by class changes never go blank.
          if (ctx) {
            schedulePostRenderRepaint(flush, component, refs, computed);
          }

          const onDraw = prop("onDraw");
          if (onDraw) {
            const paths = context.get("paths");
            onDraw({
              paths,
              currentPath: pointsToSvgPath([pt]),
              strokeCount: paths.length,
              empty: false,
            });
          }
        },

        appendPoint: ({ event, refs, context, prop }) => {
          if (event.type !== "POINTER_MOVE") return;
          const meta = refs.get("currentStrokeMeta");
          if (!meta) return;

          if (
            event.point.relative === false &&
            !refs.get("rect") &&
            refs.get("initInFlight")
          ) {
            refs.get("pendingRawPoints").push(event.point);
            return;
          }

          const pt = normalizePointerPoint(event.point, refs);
          if (!pt) return;

          const points = refs.get("currentPoints");
          const lenBefore = points.length;
          const prev = lenBefore > 0 ? points[lenBefore - 1] : undefined;
          let distSq = 0;
          if (prev) {
            const dx = pt.x - prev.x;
            const dy = pt.y - prev.y;
            distSq = dx * dx + dy * dy;
            if (distSq < meta.minDistanceSq) {
              return;
            }
          }

          points.push(pt);
          const len = lenBefore + 1;
          const ctx = refs.get("ctx");

          if (ctx) {
            if (len === 2) {
              const p0 = points[0];
              const p1 = points[1];
              if (p0 && p1) {
                ctx.lineWidth = Math.max(0.5, meta.size);
                ctx.beginPath();
                ctx.moveTo(p0.x, p0.y);
                ctx.lineTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
                ctx.stroke();
              }
            } else if (len >= 3) {
              const pPrev = points[len - 3];
              const pCtrl = points[len - 2];
              const pCurr = points[len - 1];
              if (pPrev && pCtrl && pCurr) {
                const fromMidX = (pPrev.x + pCtrl.x) / 2;
                const fromMidY = (pPrev.y + pCtrl.y) / 2;
                const toMidX = (pCtrl.x + pCurr.x) / 2;
                const toMidY = (pCtrl.y + pCurr.y) / 2;
                const dt = (pCurr.time ?? 16) - (pCtrl.time ?? 0);
                const prevW = Math.abs(refs.get("lastWidth"));
                const res = computeStrokeWidth({
                  baseSize: meta.size,
                  simulatePressure: meta.simulatePressure,
                  thinning: meta.thinning,
                  prevWidth: prevW,
                  prevVelocity: refs.get("lastVelocity"),
                  dist: Math.sqrt(distSq),
                  dt,
                  pressure: pCurr.pressure,
                });
                refs.set("lastWidth", res.width);
                refs.set("lastVelocity", res.velocity);
                ctx.lineWidth = Math.max(0.5, res.width);
                ctx.beginPath();
                ctx.moveTo(fromMidX, fromMidY);
                ctx.quadraticCurveTo(pCtrl.x, pCtrl.y, toMidX, toMidY);
                ctx.stroke();
              }
            }
          }

          // Throttle onDraw bridge emissions (~12Hz max) and avoid O(N^2) SVG string
          // serialization at 120Hz touchmove sampling rates.
          const now = pt.time ?? Date.now();
          if (now - refs.get("lastDrawEmitAt") >= ON_DRAW_THROTTLE_MS) {
            const onDraw = prop("onDraw");
            if (onDraw) {
              refs.set("lastDrawEmitAt", now);
              const paths = context.get("paths");
              onDraw({
                paths,
                currentPath: pointsToSvgPath(points),
                strokeCount: paths.length,
                empty: false,
              });
            }
          }
        },

        endStroke: ({ event, refs, context, computed, prop, scope, flush }) => {
          if (event.type !== "POINTER_UP") return;

          const points = refs.get("currentPoints");
          const meta = refs.get("currentStrokeMeta");
          const pendingRaw = refs.get("pendingRawPoints");

          if (pendingRaw.length > 0 && meta) {
            const minDist = computed("resolvedMinDistance");
            for (let i = 0; i < pendingRaw.length; i++) {
              const rawPt = pendingRaw[i];
              if (!rawPt) continue;
              const pt = normalizePointerPoint(rawPt, refs);
              if (!pt) continue;
              const prev = points[points.length - 1];
              if (!prev || getPointDistance(prev, pt) >= minDist) {
                points.push(pt);
              }
            }
            refs.set("pendingRawPoints", []);
          }

          let appendedOnEnd = false;
          const endPointMatchesSpace =
            event.point &&
            ((event.point.relative !== false) ===
              refs.get("currentStrokeRelative") ||
              points.length === 0);

          if (event.point && meta && endPointMatchesSpace) {
            const endPt = normalizePointerPoint(event.point, refs);
            if (endPt) {
              const prev = points[points.length - 1];
              if (
                !prev ||
                getPointDistance(prev, endPt) >= computed("resolvedMinDistance")
              ) {
                points.push(endPt);
                appendedOnEnd = true;
              }
            }
          }

          if (!meta || points.length === 0) {
            refs.set("currentPoints", []);
            refs.set("pendingRawPoints", []);
            refs.set("currentStrokeMeta", null);
            return;
          }

          const ctx = refs.get("ctx");
          const len = points.length;
          const rawLastWidth = refs.get("lastWidth");
          const width = Math.abs(rawLastWidth) || meta.size;

          if (ctx) {
            applyCanvasDprTransform(ctx, refs.get("dpr"), false);
            if (len === 1) {
              const p0 = points[0];
              if (p0 && rawLastWidth < 0) {
                drawDot(ctx, p0, meta.size, meta.color);
              }
            } else if (len === 2) {
              const p0 = points[0];
              const p1 = points[1];
              if (p0 && p1) {
                if (appendedOnEnd) {
                  drawLineSegment(ctx, p0, p1, width, meta.color);
                } else {
                  const mid = getMidpoint(p0, p1);
                  drawLineSegment(ctx, mid, p1, width, meta.color);
                }
              }
            } else {
              const pPrevPrev = points[len - 3];
              const pPrev = points[len - 2];
              const pLast = points[len - 1];
              if (pPrev && pLast) {
                const lastMid = getMidpoint(pPrev, pLast);
                if (appendedOnEnd && pPrevPrev) {
                  const prevMid = getMidpoint(pPrevPrev, pPrev);
                  drawQuadraticSegment(
                    ctx,
                    prevMid,
                    pPrev,
                    lastMid,
                    width,
                    meta.color,
                  );
                }
                drawLineSegment(ctx, lastMid, pLast, width, meta.color);
              }
            }
          }

          const committedPoints = [...points];
          const path = pointsToSvgPath(committedPoints);
          const wasUnprojected =
            !refs.get("currentStrokeRelative") && !refs.get("rect");
          const committedStroke: SignatureStroke = {
            points: committedPoints,
            path,
            color: meta.color,
            usesDefaultColor: meta.usesDefaultColor,
            size: meta.size,
            simulatePressure: meta.simulatePressure,
            thinning: meta.thinning,
            smoothing: meta.smoothing,
            seq: refs.get("activeStrokeSeq"),
            ...(wasUnprojected ? { unprojected: true } : {}),
          };

          refs.set("currentPoints", []);
          refs.set("pendingRawPoints", []);
          refs.set("currentStrokeMeta", null);

          const prevPaths = context.get("paths");
          const safePrevPaths = Array.isArray(prevPaths) ? prevPaths : [];
          const nextPaths = [...safePrevPaths, path];

          const prevStrokes = reconcileStrokesWithPaths(
            safePrevPaths,
            refs.get("strokes"),
            meta,
          );
          refs.set("strokes", [...prevStrokes, committedStroke]);
          refs.set("lastDrawnPaths", nextPaths);
          refs.set("lastDrawnInk", computed("themeInkColor"));
          refs.set("lastDrawnBg", prop("backgroundColor") || "");

          context.set("paths", nextPaths);

          // Repaint once after endStroke's setData commits so Skyline/WebView never
          // leaves the first or custom-color stroke blank after drawing state updates.
          if (ctx) {
            schedulePostRenderRepaint(
              flush,
              prop("component") ?? scope.component,
              refs,
              computed,
            );
          }

          prop("onDrawEnd")?.({
            paths: nextPaths,
            strokeCount: nextPaths.length,
            empty: nextPaths.length === 0,
          });
        },

        clearActiveStroke: ({ refs }) => {
          refs.set("currentPoints", []);
          refs.set("pendingRawPoints", []);
          refs.set("currentStrokeMeta", null);
          refs.set("pendingTrigger", null);
          refs.set("lastVelocity", 0);
        },

        clearPaths: ({ event, refs, context, computed, prop, scope, flush }) => {
          if (
            event.type === "CLEAR" &&
            shouldDeduplicateTrigger(refs, event.triggerSource)
          ) {
            return;
          }
          refs.set("currentPoints", []);
          refs.set("pendingRawPoints", []);
          refs.set("currentStrokeMeta", null);
          refs.set("pendingTrigger", null);
          refs.set("strokes", []);
          refs.set("redoStack", []);
          if (context.get("redoCount") !== 0) {
            context.set("redoCount", 0);
          }

          const emptyPaths: string[] = [];
          const themeInk = computed("themeInkColor");
          const bg = prop("backgroundColor") || "";
          refs.set("lastDrawnPaths", emptyPaths);
          refs.set("lastDrawnInk", themeInk);
          refs.set("lastDrawnBg", bg);

          const ctx = refs.get("ctx");
          repaintCanvas(
            ctx,
            refs.get("width"),
            refs.get("height"),
            refs.get("dpr"),
            [],
            [],
            null,
            themeInk,
          );

          context.set("paths", emptyPaths);
          if (ctx) {
            schedulePostRenderRepaint(
              flush,
              prop("component") ?? scope.component,
              refs,
              computed,
            );
          }
          prop("onClear")?.({ paths: emptyPaths, empty: true });
        },

        undoStroke: ({ event, refs, context, computed, prop, scope, flush }) => {
          if (
            event.type === "UNDO" &&
            shouldDeduplicateTrigger(refs, event.triggerSource)
          ) {
            return;
          }
          const currentPaths = context.get("paths");
          if (!Array.isArray(currentPaths) || currentPaths.length === 0) return;

          const themeInk = computed("themeInkColor");
          const ink = computed("resolvedInkColor");
          const bg = prop("backgroundColor") || "";
          const strokes = reconcileStrokesWithPaths(
            currentPaths,
            refs.get("strokes"),
            {
              color: ink,
              usesDefaultColor: computed("usesDefaultInk"),
              size: computed("resolvedStrokeWidth"),
              simulatePressure: computed("resolvedSimulatePressure"),
              thinning: computed("resolvedThinning"),
              smoothing: computed("resolvedSmoothing"),
            },
          );

          const popped = strokes[strokes.length - 1];
          const nextStrokes = strokes.slice(0, -1);
          const nextPaths = currentPaths.slice(0, -1);

          if (popped) {
            const redoStack = [...refs.get("redoStack"), popped];
            refs.set("redoStack", redoStack);
            context.set("redoCount", redoStack.length);
          }

          refs.set("strokes", nextStrokes);
          refs.set("lastDrawnPaths", nextPaths);
          refs.set("lastDrawnInk", themeInk);
          refs.set("lastDrawnBg", bg);

          const ctx = refs.get("ctx");
          repaintCanvas(
            ctx,
            refs.get("width"),
            refs.get("height"),
            refs.get("dpr"),
            nextStrokes,
            [],
            null,
            themeInk,
          );

          context.set("paths", nextPaths);
          if (ctx && nextStrokes.length > 0) {
            schedulePostRenderRepaint(
              flush,
              prop("component") ?? scope.component,
              refs,
              computed,
            );
          }
          prop("onUndo")?.({
            paths: nextPaths,
            strokeCount: nextPaths.length,
            empty: nextPaths.length === 0,
          });
        },

        redoStroke: ({ refs, context, computed, prop, scope, flush }) => {
          const redoStack = refs.get("redoStack");
          if (redoStack.length === 0) return;

          const restored = redoStack[redoStack.length - 1];
          if (!restored) return;

          const nextRedoStack = redoStack.slice(0, -1);
          refs.set("redoStack", nextRedoStack);
          context.set("redoCount", nextRedoStack.length);

          const currentPaths = context.get("paths");
          const safePaths = Array.isArray(currentPaths) ? currentPaths : [];
          const themeInk = computed("themeInkColor");
          const ink = computed("resolvedInkColor");
          const bg = prop("backgroundColor") || "";
          const currentStrokes = reconcileStrokesWithPaths(
            safePaths,
            refs.get("strokes"),
            {
              color: ink,
              usesDefaultColor: computed("usesDefaultInk"),
              size: computed("resolvedStrokeWidth"),
              simulatePressure: computed("resolvedSimulatePressure"),
              thinning: computed("resolvedThinning"),
              smoothing: computed("resolvedSmoothing"),
            },
          );

          const nextStrokes = [...currentStrokes, restored];
          const nextPaths = [...safePaths, restored.path];

          refs.set("strokes", nextStrokes);
          refs.set("lastDrawnPaths", nextPaths);
          refs.set("lastDrawnInk", themeInk);
          refs.set("lastDrawnBg", bg);

          const ctx = refs.get("ctx");
          repaintCanvas(
            ctx,
            refs.get("width"),
            refs.get("height"),
            refs.get("dpr"),
            nextStrokes,
            [],
            null,
            themeInk,
          );

          context.set("paths", nextPaths);
          if (ctx) {
            schedulePostRenderRepaint(
              flush,
              prop("component") ?? scope.component,
              refs,
              computed,
            );
          }
          prop("onRedo")?.({
            paths: nextPaths,
            strokeCount: nextPaths.length,
            empty: nextPaths.length === 0,
          });
        },

        setPaths: ({ event, refs, context }) => {
          if (event.type !== "SET_PATHS") return;
          const nextPaths = Array.isArray(event.paths)
            ? event.paths.filter(
                (p): p is string => typeof p === "string" && p.length > 0,
              )
            : [];
          const currentPaths = context.get("paths");
          if (isEqual(currentPaths, nextPaths)) return;

          refs.set("redoStack", []);
          if (context.get("redoCount") !== 0) {
            context.set("redoCount", 0);
          }
          context.set("paths", nextPaths);
        },

        emitCanvasError: ({ event, prop }) => {
          if (event.type !== "CANVAS_ERROR") return;
          prop("onError")?.({
            message: event.message,
            err: event.err,
          });
        },
      },
    },
  });
