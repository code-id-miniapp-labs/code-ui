# @code-id-labs/utils

## 0.0.2

### Patch Changes

- 02d0828: Optimize `diffSnapshot` with recursive zero-allocation diffing, copy-on-write `stripUndefined`, unsafe path-key handling (`.`, `[`, `]`), bulk array mutation fallback, and proper deletion handling for WeChat MiniProgram `setData` patches.
