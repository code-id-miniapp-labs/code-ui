---
title: Code UI
description: The intuitive Tailwind CSS v4 component library for WeChat MiniProgram.
---

::u-page-hero{class="dark:bg-gradient-to-b from-neutral-900 to-neutral-950"}
---
description: Build accessible WeChat MiniProgram interfaces with Tailwind CSS v4, finite state machines, and compile-time WXML optimization.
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
  label: 45+ MiniProgram Components
  color: neutral
  variant: outline
  size: xs
  to: /components/element/button
  trailingIcon: i-lucide-arrow-right
  class: rounded-full
  ---
  :::

#title
The Intuitive [MiniProgram]{.text-primary .font-lexend} UI Library
::

::u-page-section{class="border-t border-default dark:bg-neutral-950"}
---
title: Built for WeChat MiniProgram
description: Designed around native WXML, style isolation, and MiniProgram bundle limits from day one.
ui:
  description: max-w-2xl mx-auto
features:
  - icon: i-lucide-blocks
    title: 45+ Components
    description: Buttons, forms, overlays, navigation, calendars, and Canvas 2D signatures ready to use.
  - icon: i-lucide-cpu
    title: Finite State Machines
    description: Interactive logic lives in pure TypeScript machines with batched setData updates.
  - icon: i-lucide-palette
    title: Tailwind CSS v4
    description: Semantic design tokens, slot-level variants, and automatic light and dark modes.
  - icon: i-lucide-zap
    title: Auto-Imported
    description: Scans WXML at build time to inject usingComponents and prune unused styles.
  - icon: i-lucide-sliders-horizontal
    title: Compile-Time Slots
    description: Detects named slots statically so components switch cleanly between props and slot content.
  - icon: i-lucide-code-2
    title: Native Runtime
    description: Runs directly on WXML, WXSS, and TypeScript with no Vue or React overhead.
---
::

::u-page-section{class="border-t border-default dark:bg-neutral-950"}
---
orientation: horizontal
headline: Theming
title: Design system ready
description: Define semantic palettes, defaults, and slot overrides once in your config, or customize any slot per instance.
features:
  - icon: i-lucide-swatch-book
    title: Semantic color tokens
    description: Configure primary, neutral, and status palettes with CSS variables that inherit across root-portal overlays.
  - icon: i-lucide-layers
    title: Slot-level overrides
    description: Customize any internal part globally in cui.config.ts or locally with the ui prop.
links:
  - label: Learn about theming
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
headline: Developer Experience
title: Native WXML, less boilerplate
description: Write templates with typed camelCase props while the Vite plugin handles imports, slot detection, and theme compilation.
features:
  - icon: i-lucide-file-code
    title: Zero manual registration
    description: Skip maintaining usingComponents maps in every page and component JSON file.
  - icon: i-lucide-check-square
    title: Unified form controls
    description: Validation, size inheritance, disabled state, and async loading work across every field.
links:
  - label: Explore components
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
  title: Start building with Code UI
  description: Scaffold a new MiniProgram with our CLI or add Code UI to your existing weapp-vite project.
  variant: subtle
  class: dark:bg-neutral-950
  links:
    - label: Get started
      to: /getting-started/installation
      trailingIcon: i-lucide-arrow-right
    - label: Browse components
      to: /components/element/button
      color: neutral
      variant: outline
  ---

  :stars-bg
  :::
::
