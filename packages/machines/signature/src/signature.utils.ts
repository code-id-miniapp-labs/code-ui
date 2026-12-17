import type {
  SignatureCanvas2DContextLike,
  SignatureExportFormat,
  SignaturePoint,
  SignatureStroke,
} from "./signature.types";

export const DEFAULT_LIGHT_INK = "#0f172a";
export const DEFAULT_DARK_INK = "#f8fafc";
export const DEFAULT_STROKE_WIDTH = 3;
export const DEFAULT_THINNING = 0.5;
export const DEFAULT_SMOOTHING = 0.5;
export const DEFAULT_MIN_DISTANCE = 2;

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function getPointDistance(
  a: Pick<SignaturePoint, "x" | "y">,
  b: Pick<SignaturePoint, "x" | "y">,
): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function getMidpoint(
  a: Pick<SignaturePoint, "x" | "y">,
  b: Pick<SignaturePoint, "x" | "y">,
): { x: number; y: number } {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  };
}

export interface StrokeWidthParams {
  baseSize: number;
  simulatePressure: boolean;
  thinning: number;
  prevWidth: number;
  prevVelocity: number;
  dist: number;
  dt: number;
  pressure?: number | undefined;
}

export function computeStrokeWidth(params: StrokeWidthParams): {
  width: number;
  velocity: number;
} {
  const baseSize = Math.max(0.5, params.baseSize);
  const thinning = clampNumber(params.thinning, 0, 1);

  if (!params.simulatePressure) {
    if (
      typeof params.pressure === "number" &&
      Number.isFinite(params.pressure) &&
      params.pressure > 0 &&
      params.pressure <= 1
    ) {
      const pressureWidth = baseSize * (1 - thinning * (1 - params.pressure));
      return {
        width: Math.max(0.5, pressureWidth),
        velocity: 0,
      };
    }
    return { width: baseSize, velocity: 0 };
  }

  const rawVelocity = params.dist / Math.max(1, params.dt);
  const velocity = rawVelocity * 0.7 + params.prevVelocity * 0.3;
  const minWidth = Math.max(0.5, baseSize * (1 - thinning * 0.65));
  const maxWidth = baseSize * (1 + thinning * 0.35);
  const targetWidth = clampNumber(
    maxWidth / (velocity * 0.6 + 1),
    minWidth,
    maxWidth,
  );
  const width = params.prevWidth * 0.6 + targetWidth * 0.4;

  return {
    width: Math.max(0.5, width),
    velocity,
  };
}

export function drawDot(
  ctx: SignatureCanvas2DContextLike,
  point: Pick<SignaturePoint, "x" | "y">,
  width: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(point.x, point.y, Math.max(0.5, width / 2), 0, Math.PI * 2);
  ctx.fill();
}

export function drawLineSegment(
  ctx: SignatureCanvas2DContextLike,
  from: Pick<SignaturePoint, "x" | "y">,
  to: Pick<SignaturePoint, "x" | "y">,
  width: number,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.5, width);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

export function drawQuadraticSegment(
  ctx: SignatureCanvas2DContextLike,
  from: Pick<SignaturePoint, "x" | "y">,
  ctrl: Pick<SignaturePoint, "x" | "y">,
  to: Pick<SignaturePoint, "x" | "y">,
  width: number,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.5, width);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, to.x, to.y);
  ctx.stroke();
}

/**
 * Converts a sequence of sampled pointer coordinates into a smooth SVG path
 * string (`M`, `L`, `Q`) compatible with Zag.js `paths` and Canvas 2D replay.
 */
export function pointsToSvgPath(points: readonly SignaturePoint[]): string {
  const len = points.length;
  if (len === 0) return "";

  const first = points[0];
  if (!first) return "";

  const x0 = round2(first.x);
  const y0 = round2(first.y);

  if (len === 1) {
    return `M ${x0} ${y0} L ${round2(x0 + 0.01)} ${y0}`;
  }

  const second = points[1];
  if (!second) {
    return `M ${x0} ${y0} L ${round2(x0 + 0.01)} ${y0}`;
  }

  if (len === 2) {
    return `M ${x0} ${y0} L ${round2(second.x)} ${round2(second.y)}`;
  }

  const firstMid = getMidpoint(first, second);
  const parts: string[] = [
    `M ${x0} ${y0}`,
    `L ${round2(firstMid.x)} ${round2(firstMid.y)}`,
  ];

  for (let i = 1; i < len - 1; i++) {
    const ctrl = points[i];
    const next = points[i + 1];
    if (!ctrl || !next) continue;
    const mid = getMidpoint(ctrl, next);
    parts.push(
      `Q ${round2(ctrl.x)} ${round2(ctrl.y)} ${round2(mid.x)} ${round2(mid.y)}`,
    );
  }

  const last = points[len - 1];
  if (last) {
    parts.push(`L ${round2(last.x)} ${round2(last.y)}`);
  }

  return parts.join(" ");
}

const SVG_CMD_TOKEN_RE =
  /[MmLlHhVvQqCcZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;

function isSvgCommand(token: string | undefined): boolean {
  return Boolean(token && /^[MmLlHhVvQqCcZz]$/.test(token));
}

/**
 * Lightweight zero-dependency SVG path renderer onto a Canvas 2D context.
 * Avoids `new Path2D(d)` compatibility gaps across older WeChat base libraries.
 */
export function drawSvgPath(
  ctx: SignatureCanvas2DContextLike,
  pathData: string,
  color: string,
  width: number,
): void {
  if (!pathData || typeof pathData !== "string") return;
  const tokens = pathData.match(SVG_CMD_TOKEN_RE);
  if (!tokens || tokens.length === 0) return;

  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.5, width);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();

  let cmd = "";
  let i = 0;
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;

  const nextNum = (): number => {
    const raw = tokens[i++];
    const num = raw !== undefined ? Number(raw) : NaN;
    return Number.isFinite(num) ? num : 0;
  };

  while (i < tokens.length) {
    const tok = tokens[i];
    if (isSvgCommand(tok)) {
      cmd = tok as string;
      i++;
    } else if (!cmd) {
      i++;
      continue;
    }

    switch (cmd) {
      case "M": {
        cx = nextNum();
        cy = nextNum();
        sx = cx;
        sy = cy;
        ctx.moveTo(cx, cy);
        cmd = "L";
        break;
      }
      case "m": {
        cx += nextNum();
        cy += nextNum();
        sx = cx;
        sy = cy;
        ctx.moveTo(cx, cy);
        cmd = "l";
        break;
      }
      case "L": {
        cx = nextNum();
        cy = nextNum();
        ctx.lineTo(cx, cy);
        break;
      }
      case "l": {
        cx += nextNum();
        cy += nextNum();
        ctx.lineTo(cx, cy);
        break;
      }
      case "H": {
        cx = nextNum();
        ctx.lineTo(cx, cy);
        break;
      }
      case "h": {
        cx += nextNum();
        ctx.lineTo(cx, cy);
        break;
      }
      case "V": {
        cy = nextNum();
        ctx.lineTo(cx, cy);
        break;
      }
      case "v": {
        cy += nextNum();
        ctx.lineTo(cx, cy);
        break;
      }
      case "Q": {
        const cpx = nextNum();
        const cpy = nextNum();
        cx = nextNum();
        cy = nextNum();
        ctx.quadraticCurveTo(cpx, cpy, cx, cy);
        break;
      }
      case "q": {
        const cpx = cx + nextNum();
        const cpy = cy + nextNum();
        cx += nextNum();
        cy += nextNum();
        ctx.quadraticCurveTo(cpx, cpy, cx, cy);
        break;
      }
      case "C": {
        const cp1x = nextNum();
        const cp1y = nextNum();
        const cp2x = nextNum();
        const cp2y = nextNum();
        cx = nextNum();
        cy = nextNum();
        if (typeof ctx.bezierCurveTo === "function") {
          ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, cx, cy);
        } else {
          ctx.lineTo(cx, cy);
        }
        break;
      }
      case "c": {
        const cp1x = cx + nextNum();
        const cp1y = cy + nextNum();
        const cp2x = cx + nextNum();
        const cp2y = cy + nextNum();
        cx += nextNum();
        cy += nextNum();
        if (typeof ctx.bezierCurveTo === "function") {
          ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, cx, cy);
        } else {
          ctx.lineTo(cx, cy);
        }
        break;
      }
      case "Z":
      case "z": {
        ctx.closePath?.();
        cx = sx;
        cy = sy;
        cmd = "";
        break;
      }
      default: {
        i++;
        break;
      }
    }
  }

  ctx.stroke();
}

export function drawStroke(
  ctx: SignatureCanvas2DContextLike,
  stroke: SignatureStroke,
  defaultInkColor: string,
): void {
  const color = stroke.usesDefaultColor ? defaultInkColor : stroke.color;
  const pts = stroke.points;
  const len = pts.length;

  if (len === 0) {
    drawSvgPath(ctx, stroke.path, color, stroke.size);
    return;
  }

  const p0 = pts[0];
  if (!p0) return;

  if (len === 1) {
    drawDot(ctx, p0, stroke.size, color);
    return;
  }

  const p1 = pts[1];
  if (!p1) {
    drawDot(ctx, p0, stroke.size, color);
    return;
  }

  // Configure stroke styles once per stroke instead of once per segment
  // to minimize native Canvas 2D binding calls during repaints.
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  let prevWidth = stroke.size;
  let prevVelocity = 0;

  if (len === 2) {
    const dt = (p1.time ?? 16) - (p0.time ?? 0);
    const { width } = computeStrokeWidth({
      baseSize: stroke.size,
      simulatePressure: stroke.simulatePressure,
      thinning: stroke.thinning,
      prevWidth,
      prevVelocity,
      dist: getPointDistance(p0, p1),
      dt,
      pressure: p1.pressure,
    });
    ctx.lineWidth = Math.max(0.5, width);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
    return;
  }

  // Batch consecutive curve segments whose width stays within 0.2px into a single
  // Canvas 2D path submission (cuts GPU draw calls by 5x-100x on 120Hz devices).
  const WIDTH_BATCH_EPSILON = 0.2;
  let prevMidX = (p0.x + p1.x) / 2;
  let prevMidY = (p0.y + p1.y) / 2;
  let batchWidth = Math.max(0.5, stroke.size);

  ctx.lineWidth = batchWidth;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(prevMidX, prevMidY);

  for (let i = 1; i < len - 1; i++) {
    const ctrl = pts[i];
    const next = pts[i + 1];
    if (!ctrl || !next) continue;
    const nextMidX = (ctrl.x + next.x) / 2;
    const nextMidY = (ctrl.y + next.y) / 2;
    const dx = next.x - ctrl.x;
    const dy = next.y - ctrl.y;
    const dt = (next.time ?? i * 16 + 16) - (ctrl.time ?? i * 16);
    const res = computeStrokeWidth({
      baseSize: stroke.size,
      simulatePressure: stroke.simulatePressure,
      thinning: stroke.thinning,
      prevWidth,
      prevVelocity,
      dist: Math.hypot(dx, dy),
      dt,
      pressure: next.pressure,
    });
    prevWidth = res.width;
    prevVelocity = res.velocity;

    const segWidth = Math.max(0.5, res.width);
    if (Math.abs(segWidth - batchWidth) >= WIDTH_BATCH_EPSILON) {
      ctx.stroke();
      batchWidth = segWidth;
      ctx.lineWidth = batchWidth;
      ctx.beginPath();
      ctx.moveTo(prevMidX, prevMidY);
    }

    ctx.quadraticCurveTo(ctrl.x, ctrl.y, nextMidX, nextMidY);
    prevMidX = nextMidX;
    prevMidY = nextMidY;
  }

  const last = pts[len - 1];
  if (last) {
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
}

export function clearCanvasSurface(
  ctx: SignatureCanvas2DContextLike,
  width: number,
  height: number,
  backgroundColor?: string,
): void {
  ctx.clearRect(0, 0, width, height);
  if (backgroundColor) {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }
}

export interface NormalizedExportFormat {
  mimeType: "image/png" | "image/jpeg" | "image/svg+xml";
  wxFileType: "png" | "jpg";
  isSvg: boolean;
}

export function normalizeExportFormat(
  input?: SignatureExportFormat,
  fallback: "png" | "jpg" = "png",
): NormalizedExportFormat {
  const raw = (input ?? fallback).toLowerCase();
  if (raw === "svg" || raw === "image/svg+xml") {
    return {
      mimeType: "image/svg+xml",
      wxFileType: "png",
      isSvg: true,
    };
  }
  if (raw === "jpg" || raw === "jpeg" || raw === "image/jpeg") {
    return {
      mimeType: "image/jpeg",
      wxFileType: "jpg",
      isSvg: false,
    };
  }
  return {
    mimeType: "image/png",
    wxFileType: "png",
    isSvg: false,
  };
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function buildSvgDataUrl(
  paths: readonly string[],
  options: {
    width: number;
    height: number;
    strokeColor: string;
    strokeWidth: number;
    backgroundColor?: string | undefined;
    strokes?: readonly SignatureStroke[] | undefined;
    defaultInkColor?: string | undefined;
  },
): string {
  const w = Math.max(1, Math.round(options.width || 300));
  const h = Math.max(1, Math.round(options.height || 150));
  const defaultInk = options.defaultInkColor ?? options.strokeColor;
  const bgRect = options.backgroundColor
    ? `<rect width="${w}" height="${h}" fill="${escapeXmlAttr(options.backgroundColor)}" />`
    : "";

  const pathElements = paths
    .filter((d) => typeof d === "string" && d.length > 0)
    .map((d, idx) => {
      const strokeMeta = options.strokes?.[idx];
      const color = strokeMeta
        ? strokeMeta.usesDefaultColor
          ? defaultInk
          : strokeMeta.color
        : options.strokeColor;
      const width = strokeMeta?.size ?? options.strokeWidth;
      return `<path d="${escapeXmlAttr(d)}" fill="none" stroke="${escapeXmlAttr(color)}" stroke-width="${round2(width)}" stroke-linecap="round" stroke-linejoin="round" />`;
    })
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bgRect}${pathElements}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
