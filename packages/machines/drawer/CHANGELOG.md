# @code-id-labs/drawer

## 0.0.9

### Patch Changes

- 764ce01: perf(drawer,app): optimize stacked `<c-drawer>` and `<c-app>` rendering and `setData` performance

  - **Deferred cold-start (`@code-id-labs/miniapp`)**: Apply waking prop patches before connecting deferred machine behaviors so overlays open in a single `setData` instead of flushing `"closed"` followed by `"open"`.
  - **App host & scaling (`@code-id-labs/miniapp`, `@code-id-labs/core`, `@code-id-labs/components`)**: Prevent repeated `detectCustomBars()` `SelectorQuery` layout flushes in `applyHostState`, deduplicate `requestAppScale` / `releaseAppScale` and `withAppScale` notifications, remove non-composited `transition-colors` from `app` `root`, and resolve `scaleWrapperStyle` Y offsets numerically without `calc(var(...))`.
  - **Stacked drawer visuals & runtime (`@code-id-labs/drawer`, `@code-id-labs/core`, `@code-id-labs/components`)**: Coordinate active drawer stack visuals (`isTopmost`, `behind`, `showBackdrop`, `animateBackdrop`) to eliminate double full-screen backdrop overdraw and demote underlying drawer shadows/3D layers, replace `shadow-2xl` with `shadow-lg`, render a lightweight `<view>` + `<c-icon>` for the default boolean close trigger, omit unused `*Props` objects from `setData`, gate `<scroll-view enhanced>` on `scrollY`, and scope `drawer-gesture.wxs` drag state per instance.

- Updated dependencies [a7321e4]
- Updated dependencies [764ce01]
  - @code-id-labs/core@0.3.0

## 0.0.8

### Patch Changes

- Updated dependencies [1fec551]
- Updated dependencies [45f4ee1]
  - @code-id-labs/core@0.2.0

## 0.0.7

### Patch Changes

- Updated dependencies [ff19b1b]
  - @code-id-labs/utils@0.0.3
  - @code-id-labs/core@0.1.2

## 0.0.6

### Patch Changes

- Updated dependencies [02d0828]
  - @code-id-labs/utils@0.0.2
  - @code-id-labs/core@0.1.1

## 0.0.5

### Patch Changes

- Updated dependencies [710e4f9]
- Updated dependencies [5210f42]
  - @code-id-labs/core@0.1.0

## 0.0.4

### Patch Changes

- Updated dependencies [23a0e14]
  - @code-id-labs/core@0.0.3

## 0.0.3

### Patch Changes

- 4973e8f: Scope virtual keyboard height updates to only the topmost open `<c-drawer>` when drawers are stacked:

  - `@code-id-labs/drawer`: Replace per-drawer `wx.onKeyboardHeightChange` listeners with a single shared listener backed by an active drawer stack so only the topmost open drawer receives `KEYBOARD_CHANGE` events, preventing underlying stacked drawers from lifting simultaneously or triggering redundant `setData` calls.
  - `@code-id-labs/drawer` / `@code-id-labs/components`: Store WXS keyboard height in per-instance `instance.getState()` instead of a shared module variable so stacked drawers never overwrite each other's WXS keyboard offset.

## 0.0.2

### Patch Changes

- 97e4768: Fix virtual keyboard positioning in `<c-drawer>` using WXS and add `adjustPosition` to `<c-pin-input>`:

  - `@code-id-labs/drawer`: Move bottom drawer keyboard lift from JS `padding-bottom` to view-thread WXS `change:keyboardHeight` using GPU-composited `transform: translate3d(0, -<height>px, 0)` that composes cleanly with swipe-to-dismiss drag gestures.
  - `@code-id-labs/core`: Remove layout-thrashing `transition-[padding-bottom]` from `drawer` theme `root` slot.
  - `@code-id-labs/components`: Bind `keyboardHeight` / `change:keyboardHeight` on `<c-drawer>` content and add `adjustPosition` (`adjust-position`) property to `<c-pin-input>` so inputs inside `<c-drawer>` can disable native viewport shifting (`adjust-position="{{ false }}"`) and avoid double-offsetting.

- Updated dependencies [97e4768]
  - @code-id-labs/core@0.0.2
