import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { transformWxmlSlots } from "@code-id-labs/compiler";
import { signatureTheme as createSignatureTheme } from "@code-id-labs/core";
import {
  MiniappMachine,
  connectToComponent,
  setupComputed,
} from "@code-id-labs/miniapp";
import {
  connectSignature,
  signatureMachine,
  type SignatureColor,
  type SignatureSize,
  type SignatureVariant,
} from "@code-id-labs/signature";
import { resolveSlots } from "../src/utils/ui";
import { tv } from "../src/utils/variants";

const RUNTIME_DIR = resolve(__dirname, "../src/runtime");
const signatureTheme = tv(createSignatureTheme());

const flush = () =>
  new Promise<void>((done) =>
    queueMicrotask(() => queueMicrotask(() => queueMicrotask(done))),
  );

describe("@code-id-labs/components signature runtime integration", () => {
  it("resolves theme slots across variants, sizes, drawing, invalid, and disabled states", () => {
    const base = resolveSlots(
      signatureTheme({
        color: "primary" as SignatureColor,
        variant: "outline" as SignatureVariant,
        size: "md" as SignatureSize,
        drawing: false,
        highlight: false,
        disabled: false,
        readOnly: false,
        invalid: false,
      }),
      {},
      "custom-root",
    );
    expect(base.root).toContain("custom-root");
    expect(base.control).toContain("h-44");
    expect(base.control).toContain("bg-default");
    expect(base.canvas).toContain("w-full");

    const active = resolveSlots(
      signatureTheme({
        color: "primary" as SignatureColor,
        variant: "outline" as SignatureVariant,
        size: "lg" as SignatureSize,
        drawing: true,
        highlight: false,
        disabled: false,
        readOnly: false,
        invalid: false,
      }),
      { control: "rounded-xl" },
      "",
    );
    expect(active.control).toContain("h-56");
    expect(active.control).toContain("border-primary");
    expect(active.control).toContain("rounded-xl");

    const invalidSlots = resolveSlots(
      signatureTheme({
        color: "primary" as SignatureColor,
        variant: "soft" as SignatureVariant,
        size: "sm" as SignatureSize,
        drawing: false,
        highlight: false,
        disabled: false,
        readOnly: false,
        invalid: true,
      }),
      {},
      "",
    );
    expect(invalidSlots.control).toContain("border-danger");
  });

  it("detects camelCase slots on <c-signature> via compiler transformWxmlSlots", () => {
    const input = `<c-signature showUndo="{{true}}">
  <text slot="label">Signature</text>
  <view slot="placeholder">Draw here</view>
  <view slot="clearTrigger">Clear</view>
  <view slot="footer">Actions</view>
</c-signature>`;
    const { code } = transformWxmlSlots(input);
    expect(code).toContain("label: true");
    expect(code).toContain("placeholder: true");
    expect(code).toContain("clearTrigger: true");
    expect(code).toContain("footer: true");
  });

  it("binds native <canvas type=\"2d\"> and every theme slot cleanly in WXML", () => {
    const wxml = readFileSync(resolve(RUNTIME_DIR, "signature/index.wxml"), "utf8");
    const theme = createSignatureTheme();

    expect(wxml).toContain("<canvas");
    expect(wxml).toContain('type="2d"');
    expect(wxml).toContain('id="cui-sig-canvas"');
    expect(wxml).toContain(
      'disable-scroll="{{!disabled && !readOnly && signature.interactive !== false}}"',
    );
    expect(wxml).toContain('bindtouchstart="handleTouchStart"');
    expect(wxml).toContain('bindtouchmove="handleTouchMove"');
    expect(wxml).toContain('bindtouchend="handleTouchEnd"');
    expect(wxml).toContain('bindtouchcancel="handleTouchCancel"');
    expect(wxml.indexOf('data-part="placeholder"')).toBeLessThan(
      wxml.indexOf("<canvas"),
    );
    // Floating triggers stay inside control with scoped class + unique per-instance IDs
    // for canvas-relative hit-testing (no cross-instance ID collision with virtualHost).
    expect(wxml).toContain('class="cui-sig-trigger');
    expect(wxml).toContain('id="{{signature.undoTriggerProps.id}}"');
    expect(wxml).toContain('id="{{signature.clearTriggerProps.id}}"');
    expect(wxml.indexOf('data-part="controls"')).toBeLessThan(
      wxml.indexOf('data-part="footer"'),
    );

    for (const slot of Object.keys(theme.slots)) {
      expect(wxml, `Missing theme slot binding classes.${slot}`).toContain(
        `classes.${slot}`,
      );
    }
  });

  it("omits heavy paths from setData and emits zero setData calls during touchmove", async () => {
    const calls: Array<{ bytes: number; payload: Record<string, any> }> = [];
    const data: Record<string, any> = {
      color: "primary",
      variant: "outline",
      size: "md",
      highlight: false,
      ui: {},
      className: "",
    };

    const instance: any = {
      data,
      properties: data,
      setData: vi.fn((patch: Record<string, any>) => {
        for (const [k, v] of Object.entries(patch)) {
          if (k === "signature" && v && typeof v === "object") {
            data.signature = { ...v };
          } else if (k.startsWith("signature.") && data.signature) {
            data.signature[k.slice("signature.".length)] = v;
          } else {
            data[k] = v;
          }
        }
        calls.push({
          bytes: Buffer.byteLength(JSON.stringify(patch), "utf8"),
          payload: patch,
        });
      }),
      triggerEvent: vi.fn(),
    };

    setupComputed(
      instance,
      {
        classes() {
          const api = this.data.signature;
          return resolveSlots(
            signatureTheme({
              color: this.data.color,
              variant: this.data.variant,
              size: this.data.size,
              drawing: Boolean(api?.drawing),
              highlight: Boolean(this.data.highlight),
              disabled: Boolean(api?.disabled),
              readOnly: Boolean(api?.readOnly),
              invalid: Boolean(api?.invalid),
            }),
            this.data.ui,
            this.data.className,
          );
        },
      },
      { immediate: true },
    );
    calls.length = 0;

    const machine = new MiniappMachine(signatureMachine, { id: "sig-perf" });
    machine.start();
    const dispose = connectToComponent(
      machine,
      instance,
      connectSignature,
      "signature",
      { omitKeys: ["paths", "currentPath"] },
    );

    expect(calls.length).toBe(1);
    expect(calls[0]?.payload.signature?.paths).toBeUndefined();
    expect(calls[0]?.payload.signature?.currentPath).toBeUndefined();
    expect(instance.__codeUiApi.paths).toEqual([]);
    calls.length = 0;

    // 1. Touch start -> 1 compact setData delta (state + drawing + empty)
    instance.__codeUiApi.handleTouchStart({ x: 10, y: 10, time: 0 });
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.payload["signature.drawing"]).toBe(true);
    expect(calls[0]?.payload["signature.empty"]).toBe(false);
    calls.length = 0;

    // 2. High-frequency touch moves -> ZERO setData calls!
    for (let i = 1; i <= 30; i++) {
      instance.__codeUiApi.handleTouchMove({
        x: 10 + i * 5,
        y: 10 + Math.sin(i) * 15,
        time: i * 16,
      });
    }
    await flush();
    expect(calls.length).toBe(0);

    // 3. Touch end -> 1 compact setData delta without SVG path strings
    instance.__codeUiApi.handleTouchEnd();
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.payload["signature.drawing"]).toBe(false);
    expect(calls[0]?.payload["signature.strokeCount"]).toBe(1);
    expect(calls[0]?.payload["signature.paths"]).toBeUndefined();
    expect(instance.__codeUiApi.paths).toHaveLength(1);

    dispose();
    machine.stop();
  });
});
