# Signature (`<c-signature>`)

## Overview & Tier

- **Purpose**: Touch-driven handwritten signature pad rendered natively with WeChat MiniProgram `<canvas type="2d">`. Supports smooth quadratic Bezier ink rendering, velocity-based simulated pen pressure, high-DPI (DPR) scaling, undo/redo history, SVG path serialization & replay, form validation, and PNG/JPEG export (`getDataUrl` / `toTempFilePath`).
- **Architecture Tier**: Tier 3 (Domain Form Control) — FSM machine in `packages/machines/signature` (`@code-id-labs/signature`), Form integration via `withFormField()` (`@code-id-labs/miniapp/behaviors/form`), and automatic light/dark default ink adaptation via `createAppThemeBehavior()`.
- **Rendering & Performance**: All stroke rasterization happens directly on the native `<canvas type="2d">` 2D context at 60/120fps with zero `setData` calls during `touchmove`. Heavy SVG path strings (`paths`, `currentPath`) are omitted from `setData` snapshots while remaining live on the exported component API and event payloads. `bind:draw` updates are throttled (~80ms) during active moves, repaints batch consecutive segments into minimal `ctx.stroke()` submissions, and post-`setData` repaints are coalesced to a single vsync frame.
- **Layering & In-Box Triggers**: `placeholder` and `guide` sit behind `<canvas type="2d">` (`z-0` vs `z-10`) with a transparent on-screen backing store so they never block touch events; `backgroundColor` is rendered via CSS on `control` and composited underneath (`destination-over`) during export. Floating corner `controls` (`undoTrigger` / `clearTrigger`) stay mounted with `opacity` + `pointer-events` and use machine-side canvas-relative hit-testing (`.cui-sig-trigger` via `selectAll`) with cross-source deduplication so taps work reliably even when native `<canvas>` intercepts touches on WebView / DevTools.

## Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `paths` | `string[] \| null` | `null` | Controlled array of SVG path strings representing committed strokes. |
| `defaultPaths` | `string[]` | `[]` | Initial uncontrolled array of SVG path strings. |
| `drawing` | `SignatureDrawingOptions \| null` | `null` | Drawing configuration (`fill`, `size`, `simulatePressure`, `thinning`, `smoothing`, `minDistance`). |
| `strokeColor` | `string` | `""` | Shorthand ink color (CSS hex/rgb) for new strokes without recoloring existing strokes. Overrides `drawing.fill`. Defaults to theme-aware ink (`#0f172a` light / `#f8fafc` dark when `backgroundColor` is empty). |
| `strokeWidth` | `number` | `0` | Shorthand base stroke width in logical px (`> 0` overrides `drawing.size`; default `3`). |
| `backgroundColor` | `string` | `""` | Optional solid background color rendered via CSS on `control` on-screen and composited underneath during PNG/JPEG/SVG export. Empty keeps the surface transparent. |
| `simulatePressure` | `boolean \| null` | `null` | Shorthand toggle for velocity-based variable stroke width. Overrides `drawing.simulatePressure` (default `true`). |
| `exportType` | `"png" \| "jpg"` | `"png"` | Default image format used by `getDataUrl()` and `toTempFilePath()`. |
| `exportQuality` | `number` | `1` | Default JPEG/PNG export quality (`0` to `1`). |
| `disabled` | `boolean` | `false` | Disables drawing and action triggers. |
| `readOnly` | `boolean` | `false` | Displays existing strokes without allowing new drawing or clearing. |
| `required` | `boolean` | `false` | Marks the signature pad as required for accessibility and form semantics. |
| `invalid` | `boolean \| null` | `null` | Forces invalid visual styling (also auto-derived from `<c-form>` validation errors). |
| `name` | `string` | `""` | Field name for `<c-form>` registration and validation. |
| `form` | `string` | `""` | Optional explicit `<c-form>` ID to associate with. |
| `rules` | `FormRule[]` | `[]` | Form validation rules when used inside `<c-form>`. |
| `validateOn` | `FormValidateOn` | `undefined` | Validation trigger override for `<c-form>`. |
| `label` | `string` | `""` | Optional visible label rendered above the signature surface. |
| `placeholder` | `string` | `"Sign here"` | Centered hint text displayed while the pad is empty and idle. |
| `showGuide` | `boolean` | `true` | Renders the dashed horizontal baseline guide near the bottom of the pad. |
| `showClear` | `boolean` | `true` | Shows the built-in clear button when strokes exist and the pad is interactive. |
| `showUndo` | `boolean` | `false` | Shows the built-in undo button when strokes exist and the pad is interactive. |
| `clearLabel` | `string` | `""` | Optional text label displayed alongside the clear trigger icon. |
| `undoLabel` | `string` | `""` | Optional text label displayed alongside the undo trigger icon. |
| `clearIcon` | `string` | `"rotateCcw"` | Icon name for the clear trigger button. |
| `undoIcon` | `string` | `"undo"` | Icon name for the undo trigger button. |
| `width` | `string \| number` | `""` | Optional explicit CSS width for the signature control (numbers default to `px`, e.g. `320` or `"100%"`). |
| `height` | `string \| number` | `""` | Optional explicit CSS height for the signature control (numbers default to `px`, e.g. `200` or `"360rpx"`). |
| `color` | `SignatureColor` | `"primary"` | Accent color (`primary`, `secondary`, `success`, `info`, `warning`, `danger`, `neutral`) used for active drawing ring and highlight state. |
| `variant` | `"outline" \| "soft" \| "subtle" \| "none"` | `"outline"` | Surface visual style. |
| `size` | `"xs" \| "sm" \| "md" \| "lg" \| "xl"` | `""` | Surface height and trigger scale (inherits `fieldSize` from `<c-form-field>`, fallback `"md"`). |
| `highlight` | `boolean` | `false` | Emphasizes the control border with the active `color`. |
| `ariaLabel` | `string` | `"Signature pad"` | Accessible label for screen readers on the drawing surface. |
| `ui` | `SignatureUI` | `{}` | Slot class overrides. |
| `className` | `string` | `""` | Additional root classes. |

## Slots

All slot names are camelCase and compiled via `@code-id-labs/compiler`:

| Slot | Default | Description |
|---|---|---|
| `label` | `false` | Replaces the text `label` above the signature pad. |
| `placeholder` | `false` | Replaces the centered `placeholder` text shown when empty and idle. |
| `guide` | `false` | Replaces the built-in dashed baseline guide element. |
| `clearTrigger` | `false` | Replaces the built-in clear button inside the corner controls toolbar. |
| `clearIcon` | `false` | Replaces only the icon inside the built-in clear button. |
| `undoTrigger` | `false` | Replaces the built-in undo button inside the corner controls toolbar. |
| `undoIcon` | `false` | Replaces only the icon inside the built-in undo button. |
| `footer` | `false` | Optional footer region below the canvas surface (e.g. custom Undo/Clear/Save action buttons). |

> [!NOTE]
> Because WeChat MiniProgram `<slot>` does not support inline fallback markup, every built-in element uses conditional `wx:if` / `wx:else` rendering driven by `slots.<key>` detected at build time.

## Events

| Event | Detail Payload | Description |
|---|---|---|
| `bind:draw` | `{ paths: string[]; currentPath: string; strokeCount: number; empty: boolean }` | Emitted when a stroke starts and throttled (~80ms) during active drawing moves. |
| `bind:drawend` | `{ paths: string[]; strokeCount: number; empty: boolean }` | Emitted when a stroke finishes (`touchend` / `touchcancel`). |
| `bind:change` | `{ value: string[]; paths: string[]; strokeCount: number; empty: boolean }` | Emitted whenever committed strokes change (draw end, clear, undo, redo, or `setPaths`). |
| `bind:clear` | `{ paths: string[]; empty: true }` | Emitted when the signature pad is cleared. |
| `bind:undo` | `{ paths: string[]; strokeCount: number; empty: boolean }` | Emitted after undoing the latest stroke. |
| `bind:redo` | `{ paths: string[]; strokeCount: number; empty: boolean }` | Emitted after redoing an undone stroke. |
| `bind:ready` | `{ width: number; height: number; dpr: number }` | Emitted once the `<canvas type="2d">` node is initialized and sized. |
| `bind:error` | `{ message: string; err?: unknown }` | Emitted when `<canvas>` initialization or export encounters an error. |

## Exported Imperative API (`selectComponent` / `useComponentRef`)

Whitelisted via `exportApiKeys`:

- `empty`: `boolean` — `true` when there are no strokes.
- `drawing`: `boolean` — `true` while a pointer stroke is active.
- `ready`: `boolean` — `true` after `<canvas type="2d">` initialization succeeds.
- `strokeCount`: `number` — Number of committed strokes.
- `canUndo`: `boolean` — Whether `undo()` is available.
- `canRedo`: `boolean` — Whether `redo()` is available.
- `paths`: `string[]` — Current committed SVG path strings.
- `clear()`: Clears all strokes and resets the canvas.
- `undo()`: Removes the last committed stroke and pushes it to the redo stack.
- `redo()`: Restores the most recently undone stroke.
- `setPaths(paths: string[])`: Programmatically sets SVG path strings and redraws the canvas.
- `resize()`: Re-measures the canvas node dimensions/DPR and redraws (useful when revealed inside a drawer/modal/tab).
- `redraw()`: Repaints the canvas from current strokes and background settings.
- `getDataUrl(optionsOrType?, quality?)`: `Promise<string>` — Exports the signature as a base64 Data URL (`data:image/png;base64,...`), or `""` if empty.
- `toTempFilePath(options?)`: `Promise<string>` — Exports the signature to a WeChat temporary file path via `wx.canvasToTempFilePath`, or `""` if empty.

## Theme

- **Slots**: `root`, `label`, `control`, `canvas`, `placeholder`, `guide`, `controls`, `undoTrigger`, `clearTrigger`, `triggerIcon`, `footer`.
- **Variants**: `color` (`primary`, `secondary`, `success`, `info`, `warning`, `danger`, `neutral`), `variant` (`outline`, `soft`, `subtle`, `none`), `size` (`xs`, `sm`, `md`, `lg`, `xl`), `drawing` (`true`, `false`), `highlight` (`true`, `false`), `disabled` (`true`, `false`), `readOnly` (`true`, `false`), `invalid` (`true`, `false`).
- **Default Variants**: `color: "primary"`, `variant: "outline"`, `size: "md"`, `drawing: false`, `highlight: false`, `disabled: false`, `readOnly: false`, `invalid: false`.

## Examples

### Basic Signature Pad with Export

```wxml
<c-signature
  id="sig"
  label="Customer Signature"
  placeholder="Sign inside the box"
  showUndo="{{true}}"
  bind:drawend="onDrawEnd"
  bind:clear="onClear"
/>
<c-button label="Save PNG" bind:tap="onSave" />
```

```ts
Page({
  async onSave() {
    const sig = this.selectComponent("#sig");
    if (!sig || sig.empty) return;
    const tempFilePath = await sig.toTempFilePath({ backgroundColor: "#ffffff" });
    wx.previewImage({ urls: [tempFilePath] });
  },
});
```

### Inside `<c-form>` with Validation & Custom Drawing Options

```wxml
<c-form id="agreementForm" bind:submit="onSubmit">
  <c-form-field name="signature" label="Applicant Signature" required="{{true}}">
    <c-signature
      name="signature"
      strokeColor="#1d4ed8"
      strokeWidth="{{3.5}}"
      backgroundColor="#ffffff"
      rules="{{signatureRules}}"
    />
  </c-form-field>
</c-form>
```
