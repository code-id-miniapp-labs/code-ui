import type { Machine, MachineSchema, Service } from "@code-id-labs/core";
import type {
  BoundFormField,
  FormHostContext,
} from "@code-id-labs/form/context";
import type { FormRule, FormValidateOn } from "@code-id-labs/form";
import type { MiniAppComponent } from "@code-id-labs/utils";

/* -----------------------------------------------------------------------------
 * Visual / Theme Type Aliases (consumed by runtime & JSX; not in SignatureProps)
 * ----------------------------------------------------------------------------- */

export type SignatureColor =
  | "primary"
  | "secondary"
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "neutral"
  | (string & {});

export type SignatureVariant = "outline" | "soft" | "subtle" | "none";

export type SignatureSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface SignatureUI {
  root?: string | undefined;
  label?: string | undefined;
  control?: string | undefined;
  canvas?: string | undefined;
  placeholder?: string | undefined;
  guide?: string | undefined;
  controls?: string | undefined;
  undoTrigger?: string | undefined;
  clearTrigger?: string | undefined;
  triggerIcon?: string | undefined;
  footer?: string | undefined;
}

/* -----------------------------------------------------------------------------
 * Drawing, Geometry & Export Types
 * ----------------------------------------------------------------------------- */

export type SignatureExportFormat =
  | "png"
  | "jpg"
  | "jpeg"
  | "svg"
  | "image/png"
  | "image/jpeg"
  | "image/svg+xml";

export interface SignatureDrawingOptions {
  /** Ink stroke color (CSS hex/rgb; Canvas 2D does not resolve CSS variables). */
  fill?: string | undefined;
  /** Base stroke width in logical px. @default 3 */
  size?: number | undefined;
  /** Dynamically adjust stroke width based on pointer velocity. @default true */
  simulatePressure?: boolean | undefined;
  /** Sensitivity of stroke width to velocity/pressure (0..1). @default 0.5 */
  thinning?: number | undefined;
  /** Curve point smoothing factor (0..1). @default 0.5 */
  smoothing?: number | undefined;
  /** Minimum logical pixel distance between sampled points. @default 2 */
  minDistance?: number | undefined;
}

export interface SignaturePoint {
  x: number;
  y: number;
  /** Optional hardware stylus/3D-touch pressure in [0, 1]. */
  pressure?: number | undefined;
  /** Timestamp in milliseconds used for velocity pressure simulation. */
  time?: number | undefined;
}

export interface SignaturePointerInput extends SignaturePoint {
  /**
   * Whether `x` and `y` are already relative to the canvas top-left corner.
   * Defaults to `true` (matching WeChat Canvas `touch.x` / `touch.y`).
   * Set `false` when providing viewport `clientX` / `clientY` coordinates.
   */
  relative?: boolean | undefined;
}

export interface SignatureStroke {
  points: SignaturePoint[];
  path: string;
  color: string;
  usesDefaultColor: boolean;
  size: number;
  simulatePressure: boolean;
  thinning: number;
  smoothing: number;
  seq?: number | undefined;
  /** True if committed from viewport coordinates before initial canvas rect was resolved. */
  unprojected?: boolean | undefined;
}

export interface SignatureCanvasRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SignatureHitRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type SignatureTriggerKind = "undo" | "clear";
export type SignatureTriggerSource = "canvas" | "view";

export interface SignatureCanvas2DContextLike {
  strokeStyle: string;
  fillStyle: string;
  lineWidth: number;
  lineCap: string;
  lineJoin: string;
  globalCompositeOperation?: string | undefined;
  scale(x: number, y: number): void;
  resetTransform?: () => void;
  setTransform?: (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
  ) => void;
  save?: () => void;
  restore?: () => void;
  clearRect(x: number, y: number, w: number, h: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  closePath?: () => void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  bezierCurveTo?: (
    cp1x: number,
    cp1y: number,
    cp2x: number,
    cp2y: number,
    x: number,
    y: number,
  ) => void;
  arc(
    x: number,
    y: number,
    radius: number,
    startAngle: number,
    endAngle: number,
  ): void;
  stroke(): void;
  fill(): void;
}

export interface SignatureCanvasNodeLike {
  width: number;
  height: number;
  getContext(type: "2d"): SignatureCanvas2DContextLike | null;
  toDataURL?: (type?: string, encoderOptions?: number) => string;
  requestAnimationFrame?: (callback: () => void) => number;
}

export interface SignatureExportOptions {
  /** Image format (`"png"`, `"jpg"`, `"image/png"`, `"image/jpeg"`, `"image/svg+xml"`). */
  type?: SignatureExportFormat | undefined;
  /** Output quality between `0` and `1` (used for JPEG). */
  quality?: number | undefined;
  /** Optional export-only background fill color (e.g. `"#ffffff"`). */
  backgroundColor?: string | undefined;
  /** Optional output width in pixels for `wx.canvasToTempFilePath`. */
  destWidth?: number | undefined;
  /** Optional output height in pixels for `wx.canvasToTempFilePath`. */
  destHeight?: number | undefined;
}

/* -----------------------------------------------------------------------------
 * Callback Detail Payloads
 * ----------------------------------------------------------------------------- */

export interface SignatureDrawDetails {
  paths: string[];
  currentPath: string;
  strokeCount: number;
  empty: boolean;
}

export interface SignatureDrawEndDetails {
  paths: string[];
  strokeCount: number;
  empty: boolean;
}

export interface SignatureChangeDetails {
  value: string[];
  paths: string[];
  strokeCount: number;
  empty: boolean;
}

export interface SignatureClearDetails {
  paths: string[];
  empty: true;
}

export interface SignatureReadyDetails {
  width: number;
  height: number;
  dpr: number;
}

export interface SignatureErrorDetails {
  message: string;
  err?: unknown;
}

/* -----------------------------------------------------------------------------
 * Machine Props, Schema, Service & API
 * ----------------------------------------------------------------------------- */

export interface SignatureElementIds {
  root?: string | undefined;
  label?: string | undefined;
  control?: string | undefined;
  canvas?: string | undefined;
  clearTrigger?: string | undefined;
  undoTrigger?: string | undefined;
}

export interface SignatureProps {
  id?: string | undefined;
  ids?: SignatureElementIds | undefined;
  component?: MiniAppComponent | undefined;

  /** Controlled array of SVG path strings. */
  paths?: string[] | null | undefined;
  /** Initial uncontrolled array of SVG path strings. */
  defaultPaths?: string[] | undefined;

  /** Zag.js-style drawing options (`fill`, `size`, `simulatePressure`, `thinning`, `smoothing`, `minDistance`). */
  drawing?: SignatureDrawingOptions | null | undefined;
  /** Shorthand ink stroke color (overrides `drawing.fill`). */
  strokeColor?: string | undefined;
  /** Shorthand base stroke width in logical px (`> 0` overrides `drawing.size`). */
  strokeWidth?: number | undefined;
  /** Optional solid canvas background color (empty keeps canvas transparent). */
  backgroundColor?: string | undefined;
  /** Shorthand pressure simulation toggle (overrides `drawing.simulatePressure` when non-null). */
  simulatePressure?: boolean | null | undefined;
  /** Default export image format (`"png"` or `"jpg"`). */
  exportType?: "png" | "jpg" | undefined;
  /** Default export quality (`0..1`). */
  exportQuality?: number | undefined;

  /** Resolved app color mode synced from `createAppThemeBehavior()` for default ink contrast. */
  themeMode?: "light" | "dark" | undefined;

  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  invalid?: boolean | null | undefined;

  /** Form integration props */
  name?: string | undefined;
  form?: string | undefined;
  rules?: FormRule[] | undefined;
  validateOn?: FormValidateOn | undefined;
  formContext?: FormHostContext | null | undefined;
  fieldDisabled?: boolean | undefined;

  /** Event callbacks (bridged to WeChat `bind:*` by `createMachinePropGetter`) */
  onDraw?: ((details: SignatureDrawDetails) => void) | undefined;
  onDrawEnd?: ((details: SignatureDrawEndDetails) => void) | undefined;
  onChange?: ((details: SignatureChangeDetails) => void) | undefined;
  onClear?: ((details: SignatureClearDetails) => void) | undefined;
  onUndo?: ((details: SignatureDrawEndDetails) => void) | undefined;
  onRedo?: ((details: SignatureDrawEndDetails) => void) | undefined;
  onReady?: ((details: SignatureReadyDetails) => void) | undefined;
  onError?: ((details: SignatureErrorDetails) => void) | undefined;
}

export interface SignatureResolvedProps {
  id: string;
  ids: SignatureElementIds | undefined;
  component: MiniAppComponent | undefined;
  paths: string[] | null;
  defaultPaths: string[];
  drawing: SignatureDrawingOptions | null;
  strokeColor: string;
  strokeWidth: number;
  backgroundColor: string;
  simulatePressure: boolean | null;
  exportType: "png" | "jpg";
  exportQuality: number;
  themeMode: "light" | "dark";
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  invalid: boolean | null;
  name: string;
  form: string;
  rules: FormRule[];
  validateOn: FormValidateOn | undefined;
  formContext: FormHostContext | null | undefined;
  fieldDisabled: boolean;
  onDraw: ((details: SignatureDrawDetails) => void) | undefined;
  onDrawEnd: ((details: SignatureDrawEndDetails) => void) | undefined;
  onChange: ((details: SignatureChangeDetails) => void) | undefined;
  onClear: ((details: SignatureClearDetails) => void) | undefined;
  onUndo: ((details: SignatureDrawEndDetails) => void) | undefined;
  onRedo: ((details: SignatureDrawEndDetails) => void) | undefined;
  onReady: ((details: SignatureReadyDetails) => void) | undefined;
  onError: ((details: SignatureErrorDetails) => void) | undefined;
}

export interface SignatureRefs {
  canvas: SignatureCanvasNodeLike | null;
  ctx: SignatureCanvas2DContextLike | null;
  dpr: number;
  width: number;
  height: number;
  rect: SignatureCanvasRect | null;
  initInFlight: boolean;
  initRetryCount: number;
  initRetryTimer: ReturnType<typeof setTimeout> | undefined;
  initWaiters: Array<() => void>;
  activeStrokeSeq: number;
  currentStrokeRelative: boolean;
  pendingRawPoints: SignaturePointerInput[];
  repaintPending: boolean;
  lastDrawEmitAt: number;
  undoRect: SignatureHitRect | null;
  clearRect: SignatureHitRect | null;
  pendingTrigger: SignatureTriggerKind | null;
  controlsVisibleAtStrokeStart: boolean;
  lastTriggerSource: SignatureTriggerSource | null;
  lastTriggerAt: number;
  strokes: SignatureStroke[];
  redoStack: SignatureStroke[];
  currentPoints: SignaturePoint[];
  currentStrokeMeta: {
    color: string;
    usesDefaultColor: boolean;
    size: number;
    simulatePressure: boolean;
    thinning: number;
    smoothing: number;
    minDistanceSq: number;
  } | null;
  lastVelocity: number;
  lastWidth: number;
  lastDrawnPaths: string[] | null;
  lastDrawnInk: string;
  lastDrawnBg: string;
  initialPaths: string[];
  formField: BoundFormField | undefined;
  disposed: boolean;
}

export interface SignatureContext {
  paths: string[];
  redoCount: number;
  ready: boolean;
  invalid: boolean;
}

export interface SignatureComputed {
  formDisabled: boolean;
  formReadOnly: boolean;
  fieldDisabled: boolean;
  isDisabled: boolean;
  isReadOnly: boolean;
  isInvalid: boolean;
  isInteractive: boolean;
  isEmpty: boolean;
  strokeCount: number;
  canUndo: boolean;
  canRedo: boolean;
  themeInkColor: string;
  resolvedInkColor: string;
  usesDefaultInk: boolean;
  resolvedStrokeWidth: number;
  resolvedSimulatePressure: boolean;
  resolvedThinning: number;
  resolvedSmoothing: number;
  resolvedMinDistance: number;
}

export type SignatureState = "idle" | "drawing";
export type SignatureTag = "idle" | "drawing";

export type SignatureEvent =
  | { type: "READY" }
  | { type: "RESIZE" }
  | { type: "REDRAW" }
  | { type: "POINTER_DOWN"; point: SignaturePointerInput }
  | { type: "POINTER_MOVE"; point: SignaturePointerInput }
  | {
      type: "POINTER_UP";
      point?: SignaturePointerInput | undefined;
      cancel?: boolean | undefined;
    }
  | { type: "CLEAR"; triggerSource?: SignatureTriggerSource | undefined }
  | { type: "UNDO"; triggerSource?: SignatureTriggerSource | undefined }
  | { type: "REDO" }
  | { type: "SET_PATHS"; paths: string[] }
  | { type: "CANVAS_ERROR"; message: string; err?: unknown };

export type SignatureAction =
  | "setupFormField"
  | "cleanupFormField"
  | "markDisposed"
  | "initCanvas"
  | "resizeCanvas"
  | "redrawCanvas"
  | "startStroke"
  | "appendPoint"
  | "endStroke"
  | "captureTriggerPress"
  | "updateTriggerPress"
  | "commitTriggerPress"
  | "clearActiveStroke"
  | "clearPaths"
  | "undoStroke"
  | "redoStroke"
  | "setPaths"
  | "emitCanvasError";

export type SignatureGuard =
  | "isInteractive"
  | "isInteractiveAndHitsTrigger"
  | "hasPendingTrigger"
  | "hasStrokes"
  | "canUndo"
  | "canRedo";

export type SignatureEffect = "syncCanvasVisuals";

export interface SignatureSchema extends MachineSchema {
  props: SignatureProps;
  context: SignatureContext;
  refs: SignatureRefs;
  computed: SignatureComputed;
  state: SignatureState;
  tag: SignatureTag;
  event: SignatureEvent;
  action: SignatureAction;
  guard: SignatureGuard;
  effect: SignatureEffect;
}

export type SignatureMachine = Machine<SignatureSchema>;
export type SignatureService = Service<SignatureSchema>;

export interface SignatureApi {
  state: SignatureState;
  empty: boolean;
  drawing: boolean;
  ready: boolean;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  required: boolean;
  interactive: boolean;
  strokeCount: number;
  canUndo: boolean;
  canRedo: boolean;
  /** Omitted from `setData` via `omitDataKeys`; live on exported API & callbacks. */
  paths: string[];
  /** Omitted from `setData` via `omitDataKeys`; live SVG path of active stroke. */
  currentPath: string;

  rootProps: {
    id: string;
  };
  labelProps: {
    id: string;
  };
  canvasProps: {
    id: string;
  };
  undoTriggerProps: {
    id: string;
  };
  clearTriggerProps: {
    id: string;
  };

  handleTouchStart(point?: SignaturePointerInput | null): void;
  handleTouchMove(point?: SignaturePointerInput | null): void;
  handleTouchEnd(point?: SignaturePointerInput | null): void;
  handleTouchCancel(point?: SignaturePointerInput | null): void;
  handleCanvasError(err?: unknown): void;
  handleUndoTap(): void;
  handleClearTap(): void;

  clear(): void;
  undo(): void;
  redo(): void;
  setPaths(paths: string[]): void;
  resize(): void;
  redraw(): void;
  getDataUrl(
    optionsOrType?: SignatureExportOptions | SignatureExportFormat,
    quality?: number,
  ): Promise<string>;
  toTempFilePath(options?: SignatureExportOptions): Promise<string>;
}

export interface CanvasInitParams {
  component: any;
  canvasId: string;
  undoTriggerId?: string | undefined;
  clearTriggerId?: string | undefined;
  refs: {
    get<K extends keyof SignatureRefs>(key: K): SignatureRefs[K];
    set<K extends keyof SignatureRefs>(key: K, value: SignatureRefs[K]): void;
  };
  context: {
    get<K extends keyof SignatureSchema["context"]>(
      key: K,
    ): SignatureSchema["context"][K];
    set<K extends keyof SignatureSchema["context"]>(
      key: K,
      value: SignatureSchema["context"][K],
    ): void;
  };
  computed: <K extends keyof SignatureSchema["computed"]>(
    key: K,
  ) => SignatureSchema["computed"][K];
  prop: <K extends keyof SignatureSchema["props"]>(
    key: K,
  ) => SignatureSchema["props"][K];
  flush?: ((fn: VoidFunction) => void) | undefined;
  force?: boolean | undefined;
}
