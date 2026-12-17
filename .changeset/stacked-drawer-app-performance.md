---
"@code-id-labs/core": patch
"@code-id-labs/miniapp": patch
"@code-id-labs/drawer": patch
"@code-id-labs/components": patch
---

perf(drawer,app): optimize stacked `<c-drawer>` and `<c-app>` rendering and `setData` performance

- **Deferred cold-start (`@code-id-labs/miniapp`)**: Apply waking prop patches before connecting deferred machine behaviors so overlays open in a single `setData` instead of flushing `"closed"` followed by `"open"`.
- **App host & scaling (`@code-id-labs/miniapp`, `@code-id-labs/core`, `@code-id-labs/components`)**: Prevent repeated `detectCustomBars()` `SelectorQuery` layout flushes in `applyHostState`, deduplicate `requestAppScale` / `releaseAppScale` and `withAppScale` notifications, remove non-composited `transition-colors` from `app` `root`, and resolve `scaleWrapperStyle` Y offsets numerically without `calc(var(...))`.
- **Stacked drawer visuals & runtime (`@code-id-labs/drawer`, `@code-id-labs/core`, `@code-id-labs/components`)**: Coordinate active drawer stack visuals (`isTopmost`, `behind`, `showBackdrop`, `animateBackdrop`) to eliminate double full-screen backdrop overdraw and demote underlying drawer shadows/3D layers, replace `shadow-2xl` with `shadow-lg`, render a lightweight `<view>` + `<c-icon>` for the default boolean close trigger, omit unused `*Props` objects from `setData`, gate `<scroll-view enhanced>` on `scrollY`, and scope `drawer-gesture.wxs` drag state per instance.
