---
"@code-id-labs/utils": patch
---

Optimize `diffSnapshot` with recursive zero-allocation diffing, copy-on-write `stripUndefined`, unsafe path-key handling (`.`, `[`, `]`), bulk array mutation fallback, and proper deletion handling for WeChat MiniProgram `setData` patches.
