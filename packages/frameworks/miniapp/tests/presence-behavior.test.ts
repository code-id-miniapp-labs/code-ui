import { describe, expect, it, vi } from "vitest";
import { createMachine } from "@code-id-labs/core";
import { MiniappMachine, connectToComponent } from "../src";
import {
  createPresenceController,
  withPresence,
} from "../src/behaviors/presence";

const flush = () =>
  new Promise<void>((done) => queueMicrotask(() => queueMicrotask(done)));

const overlayMachine = createMachine<any>({
  props: ({ props }) => ({
    defaultOpen: false,
    onExitComplete: undefined,
    ...props,
  }),
  initialState: ({ prop }) => (prop("defaultOpen") ? "open" : "closed"),
  states: {
    closed: {
      tags: ["closed"],
      on: {
        OPEN: { target: "open" },
      },
    },
    open: {
      tags: ["open"],
      on: {
        CLOSE: { target: "closing" },
        RESET: { target: "closed" },
      },
    },
    closing: {
      tags: ["closing"],
      on: {
        ANIMATION_END: {
          target: "closed",
          actions: ["notifyExit"],
        },
        OPEN: { target: "open" },
      },
    },
  },
  implementations: {
    actions: {
      notifyExit: ({ prop }) => {
        prop("onExitComplete")?.();
      },
    },
  },
});

const connectOverlay = (service: any) => ({
  state: service.state.get(),
  open: service.state.hasTag("open"),
  visible: service.state.hasTag("open") || service.state.hasTag("closing"),
});

describe("presence behavior & withPresence plugin", () => {
  it("keeps presence unmounted initially and batches mount/exit/unmount atomically with connectToComponent", async () => {
    const calls: Array<Record<string, any>> = [];
    const data: Record<string, any> = {
      presence: createPresenceController().getState(),
    };
    const instance: any = {
      data,
      properties: data,
      setData(patch: Record<string, any>) {
        Object.assign(data, patch);
        calls.push(patch);
      },
    };

    const plugin = withPresence({ key: "presence" });
    const machine = new MiniappMachine(overlayMachine, { defaultOpen: false });
    plugin.onMachineStarted?.(instance, machine);
    machine.start();
    const dispose = connectToComponent(
      machine,
      instance,
      connectOverlay,
      "overlay",
    );

    // Closed on mount: presence stays unmounted (no root-portal rendered)
    expect(instance.data.presence).toEqual({
      present: false,
      open: false,
      mounted: false,
      state: "unmounted",
    });
    calls.length = 0;

    // Open -> single atomic setData mounting presence + overlay.open together
    machine.send({ type: "OPEN" });
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.presence).toEqual({
      present: true,
      open: true,
      mounted: true,
      state: "open",
    });
    expect(calls[0]?.["overlay.open"]).toBe(true);

    // Close -> single atomic setData transitioning to exiting while keeping mounted: true
    calls.length = 0;
    machine.send({ type: "CLOSE" });
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.presence).toEqual({
      present: false,
      open: false,
      mounted: true,
      state: "exiting",
    });
    expect(calls[0]?.["overlay.open"]).toBe(false);

    // Exit animation complete -> single atomic setData unmounting root-portal
    calls.length = 0;
    machine.send({ type: "ANIMATION_END" });
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.presence).toEqual({
      present: false,
      open: false,
      mounted: false,
      state: "unmounted",
    });
    expect(calls[0]?.["overlay.state"]).toBe("closed");

    // Direct open -> closed reset (e.g. form reset) unmounts immediately
    machine.send({ type: "OPEN" });
    await flush();
    expect(instance.data.presence.mounted).toBe(true);
    calls.length = 0;

    machine.send({ type: "RESET" });
    await flush();
    expect(calls.length).toBe(1);
    expect(calls[0]?.presence).toEqual({
      present: false,
      open: false,
      mounted: false,
      state: "unmounted",
    });

    plugin.onDetached?.(instance);
    dispose();
    machine.stop();
  });

  it("mounts immediately when initial machine state is open (defaultOpen: true)", () => {
    const data: Record<string, any> = {
      presence: createPresenceController().getState(),
    };
    const instance: any = {
      data,
      properties: data,
      setData: vi.fn((patch: Record<string, any>) => {
        Object.assign(data, patch);
      }),
    };

    const plugin = withPresence({ key: "presence" });
    const machine = new MiniappMachine(overlayMachine, { defaultOpen: true });
    plugin.onMachineStarted?.(instance, machine);
    machine.start();

    expect(instance.data.presence).toEqual({
      present: true,
      open: true,
      mounted: true,
      state: "open",
    });

    plugin.onDetached?.(instance);
    machine.stop();
  });
});
