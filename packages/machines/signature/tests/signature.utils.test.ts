import { describe, expect, it, vi } from "vitest";
import {
  buildSvgDataUrl,
  clearCanvasSurface,
  computeStrokeWidth,
  drawStroke,
  drawSvgPath,
  normalizeExportFormat,
  pointsToSvgPath,
  type SignatureCanvas2DContextLike,
} from "../src";

function createMockCtx(): SignatureCanvas2DContextLike & {
  ops: Array<{ op: string; args: unknown[] }>;
} {
  const ops: Array<{ op: string; args: unknown[] }> = [];
  const record =
    (op: string) =>
    (...args: unknown[]) => {
      ops.push({ op, args });
    };
  return {
    ops,
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    scale: vi.fn(record("scale")),
    setTransform: vi.fn(record("setTransform")),
    save: vi.fn(record("save")),
    restore: vi.fn(record("restore")),
    clearRect: vi.fn(record("clearRect")),
    fillRect: vi.fn(record("fillRect")),
    beginPath: vi.fn(record("beginPath")),
    closePath: vi.fn(record("closePath")),
    moveTo: vi.fn(record("moveTo")),
    lineTo: vi.fn(record("lineTo")),
    quadraticCurveTo: vi.fn(record("quadraticCurveTo")),
    bezierCurveTo: vi.fn(record("bezierCurveTo")),
    arc: vi.fn(record("arc")),
    stroke: vi.fn(record("stroke")),
    fill: vi.fn(record("fill")),
  };
}

describe("@code-id-labs/signature utils", () => {
  it("serializes empty, single-point, two-point, and multi-point strokes to SVG paths", () => {
    expect(pointsToSvgPath([])).toBe("");
    expect(pointsToSvgPath([{ x: 10, y: 20 }])).toBe("M 10 20 L 10.01 20");
    expect(
      pointsToSvgPath([
        { x: 10, y: 20 },
        { x: 30, y: 40 },
      ]),
    ).toBe("M 10 20 L 30 40");
    expect(
      pointsToSvgPath([
        { x: 0, y: 0 },
        { x: 10, y: 20 },
        { x: 30, y: 10 },
      ]),
    ).toBe("M 0 0 L 5 10 Q 10 20 20 15 L 30 10");
  });

  it("simulates velocity-sensitive stroke width and respects fixed width mode", () => {
    const slow = computeStrokeWidth({
      baseSize: 4,
      simulatePressure: true,
      thinning: 0.6,
      prevWidth: 4,
      prevVelocity: 0,
      dist: 2,
      dt: 50,
    });
    const fast = computeStrokeWidth({
      baseSize: 4,
      simulatePressure: true,
      thinning: 0.6,
      prevWidth: 4,
      prevVelocity: 0,
      dist: 60,
      dt: 10,
    });
    expect(slow.width).toBeGreaterThan(fast.width);

    const fixed = computeStrokeWidth({
      baseSize: 4,
      simulatePressure: false,
      thinning: 0.5,
      prevWidth: 4,
      prevVelocity: 0,
      dist: 60,
      dt: 10,
    });
    expect(fixed.width).toBe(4);

    const stylus = computeStrokeWidth({
      baseSize: 4,
      simulatePressure: false,
      thinning: 0.5,
      prevWidth: 4,
      prevVelocity: 0,
      dist: 10,
      dt: 10,
      pressure: 0.5,
    });
    expect(stylus.width).toBe(3);
  });

  it("parses and renders absolute and relative SVG path commands onto Canvas 2D", () => {
    const ctx = createMockCtx();
    drawSvgPath(ctx, "M 10 20 L 30 40 Q 40 10 50 30 c 5 5 10 10 15 0 Z", "#111", 2.5);

    expect(ctx.strokeStyle).toBe("#111");
    expect(ctx.lineWidth).toBe(2.5);
    expect(ctx.moveTo).toHaveBeenCalledWith(10, 20);
    expect(ctx.lineTo).toHaveBeenCalledWith(30, 40);
    expect(ctx.quadraticCurveTo).toHaveBeenCalledWith(40, 10, 50, 30);
    expect(ctx.bezierCurveTo).toHaveBeenCalledWith(55, 35, 60, 40, 65, 30);
    expect(ctx.closePath).toHaveBeenCalled();
    expect(ctx.stroke).toHaveBeenCalledTimes(1);
  });

  it("replays single-point and multi-point strokes with theme fallback color", () => {
    const ctx = createMockCtx();
    drawStroke(
      ctx,
      {
        points: [{ x: 12, y: 18 }],
        path: "M 12 18 L 12.01 18",
        color: "#0f172a",
        usesDefaultColor: true,
        size: 4,
        simulatePressure: true,
        thinning: 0.5,
        smoothing: 0.5,
      },
      "#f8fafc",
    );
    expect(ctx.fillStyle).toBe("#f8fafc");
    expect(ctx.arc).toHaveBeenCalledWith(12, 18, 2, 0, Math.PI * 2);
    expect(ctx.fill).toHaveBeenCalledTimes(1);

    const ctx2 = createMockCtx();
    drawStroke(
      ctx2,
      {
        points: [
          { x: 0, y: 0, time: 0 },
          { x: 10, y: 10, time: 16 },
          { x: 25, y: 5, time: 32 },
        ],
        path: "M 0 0 L 5 5 Q 10 10 17.5 7.5 L 25 5",
        color: "#2563eb",
        usesDefaultColor: false,
        size: 3,
        simulatePressure: true,
        thinning: 0.5,
        smoothing: 0.5,
      },
      "#f8fafc",
    );
    expect(ctx2.strokeStyle).toBe("#2563eb");
    expect(ctx2.quadraticCurveTo).toHaveBeenCalledTimes(1);

    // Uniform-width 20-point stroke batches into a single ctx.stroke() GPU submission
    const ctxBatch = createMockCtx();
    const pts = Array.from({ length: 20 }, (_, i) => ({
      x: i * 10,
      y: Math.sin(i) * 20 + 50,
      time: i * 8,
    }));
    drawStroke(
      ctxBatch,
      {
        points: pts,
        path: "",
        color: "#0f172a",
        usesDefaultColor: false,
        size: 3,
        simulatePressure: false,
        thinning: 0.5,
        smoothing: 0.5,
      },
      "#0f172a",
    );
    expect(ctxBatch.stroke).toHaveBeenCalledTimes(1);
    expect(ctxBatch.quadraticCurveTo).toHaveBeenCalledTimes(18);
  });

  it("clears canvas surface with optional background fill", () => {
    const ctx = createMockCtx();
    clearCanvasSurface(ctx, 300, 160, "#ffffff");
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 300, 160);
    expect(ctx.fillStyle).toBe("#ffffff");
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 300, 160);
  });

  it("normalizes export formats and builds valid SVG data URLs", () => {
    expect(normalizeExportFormat("jpg")).toEqual({
      mimeType: "image/jpeg",
      wxFileType: "jpg",
      isSvg: false,
    });
    expect(normalizeExportFormat("image/svg+xml")).toEqual({
      mimeType: "image/svg+xml",
      wxFileType: "png",
      isSvg: true,
    });
    expect(normalizeExportFormat(undefined, "png")).toEqual({
      mimeType: "image/png",
      wxFileType: "png",
      isSvg: false,
    });

    const dataUrl = buildSvgDataUrl(["M 0 0 L 10 10"], {
      width: 200,
      height: 100,
      strokeColor: "#000000",
      strokeWidth: 3,
      backgroundColor: "#ffffff",
    });
    expect(dataUrl.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
    const decoded = decodeURIComponent(dataUrl.slice("data:image/svg+xml;charset=utf-8,".length));
    expect(decoded).toContain('width="200"');
    expect(decoded).toContain('fill="#ffffff"');
    expect(decoded).toContain('d="M 0 0 L 10 10"');
  });
});
