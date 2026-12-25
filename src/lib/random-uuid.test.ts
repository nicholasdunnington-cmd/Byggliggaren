import { afterEach, describe, expect, it, vi } from "vitest";
import { randomUuid } from "./random-uuid";

afterEach(() => vi.unstubAllGlobals());

describe("secure mobile UUID compatibility", () => {
  it("uses the native method when available", () => {
    const native = vi.fn(() => "12345678-1234-4234-8234-123456789abc");
    vi.stubGlobal("crypto", { randomUUID: native });
    expect(randomUuid()).toBe("12345678-1234-4234-8234-123456789abc");
    expect(native).toHaveBeenCalledOnce();
  });

  it("creates a UUID v4 without randomUUID, retaining secure random bytes", () => {
    const getRandomValues = vi.fn((bytes: Uint8Array) => {
      bytes.set(Array.from({ length: 16 }, (_, i) => i));
      return bytes;
    });
    vi.stubGlobal("crypto", { getRandomValues });
    expect(randomUuid()).toBe("00010203-0405-4607-8809-0a0b0c0d0e0f");
    expect(getRandomValues).toHaveBeenCalledOnce();
  });

  it("generates distinct compatible IDs on repeated mobile calls", () => {
    const secureCrypto = globalThis.crypto;
    vi.stubGlobal("crypto", { getRandomValues: secureCrypto.getRandomValues.bind(secureCrypto) });
    const ids = Array.from({ length: 100 }, () => randomUuid());
    expect(new Set(ids).size).toBe(100);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("never substitutes insecure randomness when crypto is absent", () => {
    vi.stubGlobal("crypto", undefined);
    expect(() => randomUuid()).toThrow("Säker slumpgenerator saknas");
  });
});