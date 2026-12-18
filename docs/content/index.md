---
title: Code UI
description: Native WeChat MiniProgram components styled with Tailwind CSS v4.
---

::u-page-hero{class="dark:bg-gradient-to-b from-neutral-900 to-neutral-950"}
---
description: Native WXML components styled with Tailwind CSS v4, backed by TypeScript state machines and build-time Vite plugins.
ui:
  container: py-24 sm:py-32 lg:py-36
  wrapper: max-w-4xl mx-auto
  headline: flex justify-center
  description: max-w-2xl mx-auto
links:
  - label: Get started
    to: /getting-started
    trailingIcon: i-lucide-arrow-right
  - label: GitHub
    to: https://github.com/code-id-miniapp-labs/code-ui
    target: _blank
    icon: i-simple-icons-github
    color: neutral
    variant: subtle
---
#top
:hero-background
:stars-bg

#headline
  :::u-button
  ---
  label: 42 Components
  color: neutral
  variant: outline
  size: xs
  to: /components/element/button
  trailingIcon: i-lucide-arrow-right
  class: rounded-full
  ---
  :::

#title
UI Components for [MiniProgram]{.text-primary .font-lexend}
::

::u-page-section{class="border-t border-default dark:bg-neutral-950"}
---
title: How it works
description: Native WXML components with build-time CSS generation, slot detection, and scoped state machines.
ui:
  description: max-w-2xl mx-auto
features:
  - icon: i-lucide-blocks
    title: 42 Components
    description: Elements, forms, overlays, navigation, data display, and feedback components for MiniProgram.
  - icon: i-lucide-cpu
    title: State Machines
    description: Interactive components keep state logic in TypeScript machines with batched setData diffs.
  - icon: i-lucide-palette
    title: Tailwind CSS v4
    description: Semantic color tokens, slot-level variants, and light or dark mode via CSS variables.
  - icon: i-lucide-zap
    title: Auto-Import
    description: Scans WXML templates at build time to populate usingComponents and strip unused CSS.
  - icon: i-lucide-sliders-horizontal
    title: Slot Detection
    description: Checks which named slots are passed at compile time so prop fallbacks work in WXML.
  - icon: i-lucide-code-2
    title: Native WXML
    description: Runs directly on MiniProgram WXML, WXSS, and TypeScript with no frontend framework layer.
---
::

::u-page-section{class="border-t border-default dark:bg-neutral-950"}
---
orientation: horizontal
headline: Theming
title: Global tokens, per-slot overrides
description: Set color palettes, default variants, and slot classes once in cui.config.ts, or override individual slots on any instance.
features:
  - icon: i-lucide-swatch-book
    title: Semantic palettes
    description: Map primary, neutral, and status roles to Tailwind palettes or hex values that inherit into root-portal overlays.
  - icon: i-lucide-layers
    title: Slot transforms
    description: Override slot classes directly or transform defaults with a function in cui.config.ts or the ui prop.
links:
  - label: Theming guide
    to: /theme/theming
    color: neutral
    variant: subtle
    trailingIcon: i-lucide-arrow-right
---
#default
```ts [cui.config.ts]
import { defineConfig } from "@code-id-labs/plugin-vite";

export default defineConfig({
  prefix: "c",
  ui: {
    colors: {
      primary: "red",
      neutral: "slate",
    },
    colorMode: "system",
  },
  components: {
    button: {
      defaultVariants: {
        size: "md",
        variant: "solid",
      },
      slots: {
        root: "rounded-full",
      },
    },
  },
});
```
::

::u-page-section{class="border-t border-default dark:bg-neutral-950"}
---
orientation: horizontal
reverse: true
headline: Templates
title: Direct WXML authoring
description: Use components in WXML while the Vite plugin handles registration, slot flags, and CSS injection.
features:
  - icon: i-lucide-check-square
    title: Form coordination
    description: Validation rules, error states, inherited sizes, and async submit loading work across form controls.
  - icon: i-lucide-terminal
    title: Typed composables
    description: Control toasts, color mode, tours, presence transitions, and child component refs from TypeScript.
links:
  - label: Browse components
    to: /components/element/button
    color: neutral
    variant: subtle
    trailingIcon: i-lucide-arrow-right
---
#default
```html [index.wxml]
<c-form id="signupForm" bind:submit="onSubmit">
  <c-form-field name="email" label="Email" required="{{true}}">
    <c-input
      placeholder="you@company.com"
      leadingIcon="mail"
    />
  </c-form-field>

  <c-form-field name="signature" label="Signature">
    <c-signature size="sm" showUndo="{{true}}" />
  </c-form-field>

  <c-button
    label="Submit"
    color="primary"
    block="{{true}}"
    formType="submit"
    loadingAuto="{{true}}"
  />
</c-form>
```
::

::u-page-section{class="border-t border-default dark:bg-gradient-to-b from-neutral-950 to-neutral-900"}
---
ui:
  container: py-16 sm:py-24 lg:py-24
---
  :::u-page-c-t-a
  ---
  title: Get started with Code UI
  description: Create a new project with @code-id-labs/cli or add the Vite plugin to an existing weapp-vite setup.
  variant: subtle
  class: dark:bg-neutral-950
  links:
    - label: Installation
      to: /getting-started/installation
      trailingIcon: i-lucide-arrow-right
    - label: Components
      to: /components/element/button
      color: neutral
      variant: outline
  ---

  :stars-bg
  :::
::
