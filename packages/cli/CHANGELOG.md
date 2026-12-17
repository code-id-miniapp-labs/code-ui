# @code-ui/cli

## 1.9.0

## 1.8.0

## 1.7.0

## 1.6.1

## 1.6.0

## 1.5.1

## 1.5.0

## 1.4.3

## 1.4.2

## 1.4.1

## 1.4.0

## 1.3.0

## 1.2.6

## 1.2.5

## 1.2.4

## 1.2.3

## 1.2.2

## 1.2.1

## 1.2.0

## 1.1.0

## 1.0.8

## 1.0.7

## 1.0.6

## 1.0.5

## 1.0.4

## 1.0.3

### Patch Changes

- ea14f1e: - **cli**: Generate `pnpm-workspace.yaml` (with `allowBuilds` for pnpm v11 and `onlyBuiltDependencies` / `ignoredBuiltDependencies` for pnpm v10) only when using `pnpm` so `pnpm install` and `pnpm dev` work out of the box without `[ERR_PNPM_IGNORED_BUILDS]` (skipped for `npm` and `yarn`).
  - **cli**: Add `tailwindcss` to starter `devDependencies` and use `bind:tap` on the starter button.

## 1.0.2

### Patch Changes

- ac0073d: - **cli**: Generate `pnpm-workspace.yaml` with pre-approved `allowBuilds` (pnpm v11) and `onlyBuiltDependencies` / `ignoredBuiltDependencies` (pnpm v10) so `pnpm install` and `pnpm dev` no longer fail with `[ERR_PNPM_IGNORED_BUILDS]` for `esbuild` / `@swc/core`. `init` also writes it for existing pnpm projects.
  - **cli**: Add `tailwindcss` to starter `devDependencies` and use `bind:tap` on the starter button.

## 1.0.1

## 2.0.0

### Major Changes

- Initial v1.0.0 public release with prebuilt MiniProgram UI components, Vite plugin (with built-in Lucide icons), CLI scaffolding, and composables (useToast, useComponentRef, useColorMode).

## 1.0.0

### Major Changes

- Initial v1.0.0 public release with prebuilt MiniProgram UI components, Vite plugin (with built-in Lucide icons), CLI scaffolding, and composables (useToast, useComponentRef, useColorMode).
