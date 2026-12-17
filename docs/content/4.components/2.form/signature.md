---
title: Signature
description: Touch-driven Canvas 2D signature pad supporting smooth quadratic Bezier ink, velocity-based pressure simulation, undo/redo history, SVG path replay, PNG/JPEG/SVG export, and form field integration.
---

## Overview

`<c-signature>` is a touch-driven handwritten signature pad rendered natively with WeChat MiniProgram `<canvas type="2d">`. It supports high-DPI (DPR) scaling, smooth quadratic Bezier curves, velocity-based stroke thinning, undo/redo history, SVG path serialization and replay, PNG/JPEG/SVG export, automatic light/dark default ink contrast, and `<c-form>` / `<c-form-field>` integration.

All stroke rendering runs directly on the Canvas 2D context with zero `setData` calls during `touchmove`, batched curve repaints, and throttled `bind:draw` updates (~80 ms). It exposes its imperative API on the component instance (`exportApi: true`) for `selectComponent` / `useComponentRef`.

::callout{type="info"}
`<c-signature>` uses `className` (rather than `class`) as its root CSS class override prop.
::

## Usage

### Basic

Use `<c-signature>` with `label` and `placeholder` for a standard signature pad with a dashed baseline guide and a built-in clear trigger.

```html [index.wxml]
<c-signature
  label="Customer Signature"
  placeholder="Sign here"
/>
```

### Ink Color, Width & Pressure

Customize pen styling using `strokeColor`, `strokeWidth`, `backgroundColor`, and `simulatePressure`, or pass a `drawing` options object (`{ fill, size, simulatePressure, thinning, smoothing, minDistance }`).

Changing `strokeColor` applies only to subsequent strokes while preserving the color of earlier strokes. When `strokeColor` is empty, strokes automatically adapt between dark ink (`#0f172a`) in light mode and light ink (`#f8fafc`) in dark mode.

```html [index.wxml]
<view class="flex flex-col gap-4">
  <c-signature
    label="Blue Ink"
    strokeColor="#1d4ed8"
    strokeWidth="{{4}}"
    backgroundColor="#ffffff"
    simulatePressure="{{true}}"
  />

  <c-signature
    label="Custom Drawing Options"
    drawing="{{ { fill: '#059669', size: 3.5, simulatePressure: true, thinning: 0.6, smoothing: 0.5, minDistance: 2 } }}"
  />
</view>
```

### Action Triggers & History

By default, a built-in clear button appears in the top-right corner once the pad has strokes. Enable `showUndo="{{true}}"` to show an undo trigger alongside clear, customize labels and icons with `clearLabel`, `undoLabel`, `clearIcon`, and `undoIcon`, or hide the dashed guide with `showGuide="{{false}}"`.

```html [index.wxml]
<c-signature
  label="Applicant Signature"
  showUndo="{{true}}"
  showClear="{{true}}"
  showGuide="{{true}}"
  undoLabel="Undo"
  clearLabel="Clear"
  undoIcon="undo"
  clearIcon="rotateCcw"
/>
```

You can also drive history programmatically via `undo()`, `redo()`, and `clear()` on the component instance:

::code-group

```html [index.wxml]
<c-signature id="sig" label="Signature" showUndo="{{true}}" />

<view class="flex gap-2 mt-3">
  <c-button size="xs" variant="outline" label="Undo" bind:tap="onUndo" />
  <c-button size="xs" variant="outline" label="Redo" bind:tap="onRedo" />
  <c-button size="xs" variant="outline" color="danger" label="Clear" bind:tap="onClear" />
</view>
```

```ts [index.ts]
Page({
  onUndo() {
    this.selectComponent("#sig")?.undo();
  },

  onRedo() {
    this.selectComponent("#sig")?.redo();
  },

  onClear() {
    this.selectComponent("#sig")?.clear();
  },
});
```

::

### Exporting Signatures

Call `getDataUrl()` to export a base64 PNG, JPEG, or inline SVG data URL, or `toTempFilePath()` to export a WeChat temporary file path ready for `wx.previewImage` or `wx.uploadFile`. Both return `""` when the pad is empty.

Default export format and quality can also be configured via `exportType` (`"png"` or `"jpg"`) and `exportQuality` (`0` to `1`). Passing `backgroundColor` composites a solid background underneath the strokes during export without altering the transparent on-screen canvas.

::code-group

```html [index.wxml]
<c-signature
  id="exportSig"
  label="Sign & Export"
  exportType="png"
  exportQuality="{{1}}"
/>

<view class="flex gap-2 mt-3">
  <c-button size="sm" label="Save PNG" bind:tap="onExportPng" />
  <c-button size="sm" variant="outline" label="Export SVG" bind:tap="onExportSvg" />
</view>
```

```ts [index.ts]
Page({
  async onExportPng() {
    const sig = this.selectComponent("#exportSig");
    if (!sig || sig.empty) return;

    const tempFilePath = await sig.toTempFilePath({
      type: "png",
      backgroundColor: "#ffffff",
    });
    if (tempFilePath) {
      wx.previewImage({ urls: [tempFilePath] });
    }
  },

  async onExportSvg() {
    const sig = this.selectComponent("#exportSig");
    if (!sig || sig.empty) return;

    const svgDataUrl = await sig.getDataUrl({
      type: "svg",
      backgroundColor: "#ffffff",
    });
    console.log("SVG Data URL:", svgDataUrl);
  },
});
```

::

### Controlled Paths & Read-Only Replay

Bind `paths` alongside `bind:change` for controlled SVG path state, or pass `defaultPaths` with `readOnly="{{true}}"` to replay a previously saved signature without allowing edits. You can also replace strokes imperatively with `setPaths(paths)`.

::code-group

```html [index.wxml]
<c-signature
  label="Controlled Signature"
  paths="{{signaturePaths}}"
  bind:change="onPathsChange"
/>

<c-signature
  label="Saved Signature (Read-only)"
  readOnly="{{true}}"
  defaultPaths="{{savedPaths}}"
/>
```

```ts [index.ts]
Page({
  data: {
    signaturePaths: [] as string[],
    savedPaths: [
      "M 32 92 L 42 74 Q 52 56 64 78 Q 76 100 94 70 L 168 72",
    ],
  },

  onPathsChange(
    e: WechatMiniprogram.CustomEvent<{
      value: string[];
      paths: string[];
      strokeCount: number;
      empty: boolean;
    }>,
  ) {
    this.setData({ signaturePaths: e.detail.paths });
  },
});
```

::

### Color

Use the `color` prop to set the accent border and ring color applied while actively drawing or when `highlight` is enabled (`"primary"`, `"secondary"`, `"success"`, `"info"`, `"warning"`, `"danger"`, or `"neutral"`).

```html [index.wxml]
<view class="flex flex-col gap-4">
  <c-signature color="primary" highlight="{{true}}" />
  <c-signature color="secondary" highlight="{{true}}" />
  <c-signature color="success" highlight="{{true}}" />
  <c-signature color="info" highlight="{{true}}" />
  <c-signature color="warning" highlight="{{true}}" />
  <c-signature color="danger" highlight="{{true}}" />
  <c-signature color="neutral" highlight="{{true}}" />
</view>
```

### Variant

Use the `variant` prop to change the surface style (`"outline"`, `"soft"`, `"subtle"`, or `"none"`).

```html [index.wxml]
<view class="flex flex-col gap-4">
  <c-signature label="Outline" variant="outline" />
  <c-signature label="Soft" variant="soft" />
  <c-signature label="Subtle" variant="subtle" />
  <c-signature label="None" variant="none" />
</view>
```

### Size & Custom Dimensions

Use `size` (`"xs"`, `"sm"`, `"md"`, `"lg"`, or `"xl"`) to scale the pad height and trigger controls. When omitted (`""`), it inherits `fieldSize` from a parent `<c-form-field>` or falls back to `"md"`.

For exact dimensions, pass `width` and/or `height` as numbers (interpreted as `px`) or CSS unit strings (e.g., `"360rpx"`, `"100%"`).

```html [index.wxml]
<view class="flex flex-col gap-4">
  <c-signature label="Extra Small" size="xs" />
  <c-signature label="Small" size="sm" />
  <c-signature label="Medium" size="md" />
  <c-signature label="Large" size="lg" />
  <c-signature label="Extra Large" size="xl" />
  <c-signature label="Custom Size" width="100%" height="360rpx" />
</view>
```

### Highlight, Disabled, Read-only & Invalid

Use `highlight` to emphasize the border with the active `color`, `disabled` to lock interaction with dimmed styling, `readOnly` to display strokes without allowing edits, and `invalid` to force error border styling (when `null`, invalid state is inherited from `<c-form>` validation).

```html [index.wxml]
<view class="flex flex-col gap-4">
  <c-signature label="Highlighted" color="primary" highlight="{{true}}" />
  <c-signature label="Disabled" disabled="{{true}}" placeholder="Signature locked" />
  <c-signature label="Read-only" readOnly="{{true}}" defaultPaths="{{savedPaths}}" />
  <c-signature label="Invalid" invalid="{{true}}" placeholder="Signature required" />
</view>
```

### Events

Listen to `bind:draw`, `bind:drawend`, `bind:change`, `bind:clear`, `bind:undo`, `bind:redo`, `bind:ready`, and `bind:error` to react to drawing, history, and canvas lifecycle updates.

::code-group

```html [index.wxml]
<c-signature
  showUndo="{{true}}"
  bind:ready="onReady"
  bind:draw="onDraw"
  bind:drawend="onDrawEnd"
  bind:change="onChange"
  bind:undo="onUndo"
  bind:redo="onRedo"
  bind:clear="onClear"
  bind:error="onError"
/>
```

```ts [index.ts]
Page({
  onReady(e: WechatMiniprogram.CustomEvent<{ width: number; height: number; dpr: number }>) {
    console.log("Canvas ready:", e.detail);
  },

  onDraw(
    e: WechatMiniprogram.CustomEvent<{
      paths: string[];
      currentPath: string;
      strokeCount: number;
      empty: boolean;
    }>,
  ) {
    console.log("Drawing (throttled):", e.detail.currentPath);
  },

  onDrawEnd(e: WechatMiniprogram.CustomEvent<{ paths: string[]; strokeCount: number; empty: boolean }>) {
    console.log("Stroke finished:", e.detail.strokeCount);
  },

  onChange(
    e: WechatMiniprogram.CustomEvent<{
      value: string[];
      paths: string[];
      strokeCount: number;
      empty: boolean;
    }>,
  ) {
    console.log("Paths changed:", e.detail.paths);
  },

  onUndo(e: WechatMiniprogram.CustomEvent<{ paths: string[]; strokeCount: number; empty: boolean }>) {
    console.log("Undone, remaining:", e.detail.strokeCount);
  },

  onRedo(e: WechatMiniprogram.CustomEvent<{ paths: string[]; strokeCount: number; empty: boolean }>) {
    console.log("Redone, total:", e.detail.strokeCount);
  },

  onClear(e: WechatMiniprogram.CustomEvent<{ paths: string[]; empty: true }>) {
    console.log("Cleared:", e.detail.empty);
  },

  onError(e: WechatMiniprogram.CustomEvent<{ message: string; err?: unknown }>) {
    console.error("Signature error:", e.detail.message);
  },
});
```

::

### Form Integration

Wrap `<c-signature>` in `<c-form-field>` inside `<c-form>` for automatic value binding (`string[]` of SVG paths), required validation, error styling, disabled propagation, and form reset.

::code-group

```html [index.wxml]
<c-form id="agreementForm" validateOn="submit" bind:submit="onSubmit">
  <c-form-field
    name="agreementSignature"
    label="Agreement Signature"
    required="{{true}}"
  >
    <c-signature
      name="agreementSignature"
      size="sm"
      backgroundColor="#ffffff"
      strokeColor="#0f172a"
      rules="{{signatureRules}}"
      placeholder="Sign to accept terms"
    />
  </c-form-field>

  <view class="flex gap-2 mt-3">
    <c-button size="sm" color="primary" label="Submit" bind:tap="submitForm" />
    <c-button size="sm" variant="outline" label="Reset" bind:tap="resetForm" />
  </view>
</c-form>
```

```ts [index.ts]
Page({
  data: {
    signatureRules: [
      { required: true, message: "Please sign before submitting." },
    ],
  },

  submitForm() {
    this.selectComponent("#agreementForm")?.submit();
  },

  resetForm() {
    this.selectComponent("#agreementForm")?.reset();
  },

  onSubmit(
    e: WechatMiniprogram.CustomEvent<{
      valid: boolean;
      values: { agreementSignature?: string[] };
    }>,
  ) {
    if (e.detail.valid) {
      console.log("Submitted paths:", e.detail.values.agreementSignature);
    }
  },
});
```

::

### Inside Modals, Drawers, or Hidden Tabs

When `<c-signature>` mounts inside a hidden container (`width === 0`), call `resize()` after the container becomes visible so the canvas re-measures its layout dimensions, applies DPR scaling, and redraws any existing paths. Use `redraw()` to repaint the canvas from current strokes without resizing.

```ts [index.ts]
Page({
  onDrawerOpen() {
    wx.nextTick(() => {
      this.selectComponent("#drawerSig")?.resize();
    });
  },
});
```

### Slots

Customize any region of `<c-signature>` using its named camelCase slots: `label`, `placeholder`, `guide`, `undoTrigger`, `undoIcon`, `clearTrigger`, `clearIcon`, and `footer`.

```html [index.wxml]
<c-signature showUndo="{{true}}">
  <view slot="label" class="text-sm font-semibold text-highlighted">
    Authorized Signature
  </view>
  <view slot="placeholder" class="text-xs text-muted">
    Draw your signature with your finger
  </view>
  <view slot="footer" class="flex items-center justify-between text-xs text-muted pt-1">
    <text>By signing you agree to the terms.</text>
  </view>
</c-signature>
```

### Custom Styling

Use `ui` to override classes on individual slots (`root`, `label`, `control`, `canvas`, `placeholder`, `guide`, `controls`, `undoTrigger`, `clearTrigger`, `triggerIcon`, `footer`) and `className` to add root-level classes.

```html [index.wxml]
<c-signature
  label="Styled Signature"
  variant="subtle"
  size="lg"
  className="my-4"
  ui="{{ { control: 'rounded-xl', guide: 'border-primary/40' } }}"
/>
```

## Props

| Name | Type | Default | Description |
| :--- | :--- | :--- | :--- |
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
| `invalid` | `boolean \| null` | `null` | Explicit invalid state. When `null`, inherits validation state from `<c-form>`. |
| `name` | `string` | `""` | Field name for `<c-form>` registration and validation. |
| `form` | `string` | `""` | Optional explicit `<c-form>` ID to associate with. |
| `rules` | `FormRule[]` | `[]` | Form validation rules when used inside `<c-form>`. |
| `validateOn` | `FormValidateOn` | `undefined` | Field-level validation trigger override for `<c-form>`. |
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
| `color` | `"primary" \| "secondary" \| "success" \| "info" \| "warning" \| "danger" \| "neutral"` | `"primary"` | Accent color used for active drawing ring and highlight state. |
| `variant` | `"outline" \| "soft" \| "subtle" \| "none"` | `"outline"` | Surface visual style. |
| `size` | `"xs" \| "sm" \| "md" \| "lg" \| "xl" \| ""` | `""` | Surface height and trigger scale. Inherits `fieldSize` from `<c-form-field>` or falls back to `"md"`. |
| `highlight` | `boolean` | `false` | Emphasizes the control border with the active `color`. |
| `ariaLabel` | `string` | `"Signature pad"` | Accessible label for screen readers on the drawing surface. |
| `ui` | `SignatureUI` | `{}` | Per-slot class overrides merged with the resolved theme classes. |
| `className` | `string` | `""` | Additional root class override. |

### `SignatureDrawingOptions`

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `fill` | `string` | — | Ink stroke color (CSS hex/rgb). Overridden by `strokeColor` when non-empty. |
| `size` | `number` | `3` | Base stroke width in logical px. Overridden by `strokeWidth` when `> 0`. |
| `simulatePressure` | `boolean` | `true` | Dynamically adjusts stroke width based on pointer velocity. Overridden by `simulatePressure` prop when non-null. |
| `thinning` | `number` | `0.5` | Sensitivity of stroke width to velocity/pressure (`0` to `1`). |
| `smoothing` | `number` | `0.5` | Curve smoothing factor (`0` to `1`). |
| `minDistance` | `number` | `2` | Minimum logical pixel distance between sampled points. |

### `SignatureExportOptions`

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `type` | `"png" \| "jpg" \| "jpeg" \| "svg" \| "image/png" \| "image/jpeg" \| "image/svg+xml"` | `exportType` | Output format (`"svg"` / `"image/svg+xml"` supported by `getDataUrl`). |
| `quality` | `number` | `exportQuality` | Output quality between `0` and `1` (used for JPEG). |
| `backgroundColor` | `string` | `backgroundColor` | Optional export-only background color composited underneath strokes (defaults to `"#ffffff"` for JPEG). |
| `destWidth` | `number` | — | Optional output width in pixels for `wx.canvasToTempFilePath`. |
| `destHeight` | `number` | — | Optional output height in pixels for `wx.canvasToTempFilePath`. |

## Slots

| Name | Description |
| :--- | :--- |
| `label` | Replaces the text `label` above the signature pad. |
| `placeholder` | Replaces the centered `placeholder` text shown when empty and idle. |
| `guide` | Replaces the built-in dashed baseline guide element. |
| `clearTrigger` | Replaces the built-in clear button inside the corner controls toolbar (tapping triggers clear automatically). |
| `clearIcon` | Replaces only the icon inside the built-in clear button. |
| `undoTrigger` | Replaces the built-in undo button inside the corner controls toolbar (tapping triggers undo automatically). |
| `undoIcon` | Replaces only the icon inside the built-in undo button. |
| `footer` | Optional footer region rendered below the canvas surface. |

## Events

| Event | Detail Payload | Description |
| :--- | :--- | :--- |
| `bind:draw` | `{ paths: string[]; currentPath: string; strokeCount: number; empty: boolean }` | Emitted when a stroke starts and throttled (~80 ms) while actively drawing. |
| `bind:drawend` | `{ paths: string[]; strokeCount: number; empty: boolean }` | Emitted when a stroke finishes (`touchend` / `touchcancel`). |
| `bind:change` | `{ value: string[]; paths: string[]; strokeCount: number; empty: boolean }` | Emitted whenever committed strokes change (draw end, clear, undo, redo, or `setPaths`). |
| `bind:clear` | `{ paths: string[]; empty: true }` | Emitted when the signature pad is cleared. |
| `bind:undo` | `{ paths: string[]; strokeCount: number; empty: boolean }` | Emitted after undoing the latest stroke. |
| `bind:redo` | `{ paths: string[]; strokeCount: number; empty: boolean }` | Emitted after redoing an undone stroke. |
| `bind:ready` | `{ width: number; height: number; dpr: number }` | Emitted once the `<canvas type="2d">` node is initialized and sized. |
| `bind:error` | `{ message: string; err?: unknown }` | Emitted when `<canvas>` initialization or export encounters an error. |

## Exported API

Accessible on the component ref returned by `this.selectComponent("#id")` or `useComponentRef`:

| Member | Type | Description |
| :--- | :--- | :--- |
| `empty` | `boolean` | `true` when no strokes are present. |
| `drawing` | `boolean` | `true` while a pointer stroke is active. |
| `ready` | `boolean` | `true` after `<canvas type="2d">` initialization succeeds. |
| `strokeCount` | `number` | Number of committed strokes. |
| `canUndo` | `boolean` | Whether `undo()` is available. |
| `canRedo` | `boolean` | Whether `redo()` is available. |
| `paths` | `string[]` | Current committed SVG path strings. |
| `clear()` | `() => void` | Clears all strokes and resets the canvas. |
| `undo()` | `() => void` | Removes the latest committed stroke and pushes it to the redo stack. |
| `redo()` | `() => void` | Restores the most recently undone stroke. |
| `setPaths(paths)` | `(paths: string[]) => void` | Programmatically replaces SVG path strings and redraws the canvas. |
| `resize()` | `() => void` | Re-measures canvas layout dimensions and DPR, then redraws. |
| `redraw()` | `() => void` | Repaints the canvas from current strokes. |
| `getDataUrl(optionsOrType?, quality?)` | `Promise<string>` | Exports a PNG, JPEG, or SVG data URL, or `""` when empty. |
| `toTempFilePath(options?)` | `Promise<string>` | Exports a WeChat temporary file path via `wx.canvasToTempFilePath`, or `""` when empty. |

## Theme

Customize the `signature` theme globally in your config or per instance via the `ui` prop.

```ts [cui.config.ts]
export default defineConfig({
  ui: {
    signature: {
      slots: {
        root: "relative flex flex-col gap-1.5 w-full",
        label: "font-medium text-highlighted",
        control:
          "relative w-full overflow-hidden rounded-md border transition-colors select-none",
        canvas: "relative z-10 block w-full h-full",
        placeholder:
          "pointer-events-none absolute inset-0 z-0 flex items-center justify-center px-4 text-center text-dimmed select-none",
        guide:
          "pointer-events-none absolute inset-x-4 bottom-6 z-0 border-b border-dashed border-accented",
        controls:
          "absolute top-2 right-2 z-20 flex items-center gap-1.5 transition-opacity",
        undoTrigger:
          "inline-flex items-center justify-center rounded-md border border-default bg-default/90 text-muted active:bg-elevated transition-colors",
        clearTrigger:
          "inline-flex items-center justify-center rounded-md border border-default bg-default/90 text-muted active:bg-elevated transition-colors",
        triggerIcon: "shrink-0",
        footer: "flex items-center justify-between gap-2",
      },
      variants: {
        variant: {
          outline: { control: "bg-default border-default" },
          soft: { control: "bg-elevated border-transparent" },
          subtle: { control: "bg-elevated border-default" },
          none: { control: "bg-transparent border-transparent" },
        },
        size: {
          xs: {
            label: "text-xs",
            control: "h-28",
            placeholder: "text-xs",
            guide: "bottom-4 inset-x-3",
            undoTrigger: "h-6 px-1.5 text-2xs gap-1",
            clearTrigger: "h-6 px-1.5 text-2xs gap-1",
            triggerIcon: "w-3 h-3",
          },
          sm: {
            label: "text-xs",
            control: "h-36",
            placeholder: "text-xs",
            guide: "bottom-5 inset-x-3.5",
            undoTrigger: "h-7 px-2 text-xs gap-1",
            clearTrigger: "h-7 px-2 text-xs gap-1",
            triggerIcon: "w-3.5 h-3.5",
          },
          md: {
            label: "text-sm",
            control: "h-44",
            placeholder: "text-sm",
            guide: "bottom-6 inset-x-4",
            undoTrigger: "h-7 px-2 text-xs gap-1",
            clearTrigger: "h-7 px-2 text-xs gap-1",
            triggerIcon: "w-3.5 h-3.5",
          },
          lg: {
            label: "text-sm",
            control: "h-56",
            placeholder: "text-base",
            guide: "bottom-7 inset-x-5",
            undoTrigger: "h-8 px-2.5 text-xs gap-1.5",
            clearTrigger: "h-8 px-2.5 text-xs gap-1.5",
            triggerIcon: "w-4 h-4",
          },
          xl: {
            label: "text-base",
            control: "h-72",
            placeholder: "text-base",
            guide: "bottom-8 inset-x-6",
            undoTrigger: "h-8 px-2.5 text-sm gap-1.5",
            clearTrigger: "h-8 px-2.5 text-sm gap-1.5",
            triggerIcon: "w-4 h-4",
          },
        },
        disabled: {
          true: {
            root: "opacity-60 cursor-not-allowed",
            control: "bg-elevated cursor-not-allowed",
          },
          false: {},
        },
        readOnly: {
          true: { control: "bg-muted" },
          false: {},
        },
        invalid: {
          true: { control: "border-danger ring-2 ring-danger/20" },
          false: {},
        },
      },
      defaultVariants: {
        color: "primary",
        variant: "outline",
        size: "md",
        drawing: false,
        highlight: false,
        disabled: false,
        readOnly: false,
        invalid: false,
      },
    },
  },
});
```
