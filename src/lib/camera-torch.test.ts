import { describe, expect, it, vi } from "vitest";
import { setTorch, torchSupported } from "./camera-torch";

describe("telefonens lampa vid skanning", () => {
  it("visas bara när kameran säger att lampan går att styra", () => {
    const apply = vi.fn(async () => undefined);
    expect(torchSupported({ applyConstraints: apply, getCapabilities: () => ({ torch: true }) as MediaTrackCapabilities })).toBe(true);
    expect(torchSupported({ applyConstraints: apply, getCapabilities: () => ({}) })).toBe(false);
    expect(torchSupported({ applyConstraints: apply })).toBe(false);
    expect(torchSupported(null)).toBe(false);
  });

  it("behåller läget när telefonen nekar", async () => {
    expect(await setTorch({ applyConstraints: async () => undefined }, true, false)).toBe(true);
    expect(await setTorch({ applyConstraints: async () => { throw new Error("nej"); } }, true, false)).toBe(false);
    expect(await setTorch(null, true, false)).toBe(false);
  });
});
