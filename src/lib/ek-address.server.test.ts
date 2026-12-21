import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchEkAddresses } from "./ek-address.server";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const payload = { features: [{ properties: { countrycode: "SE", street: "Sveavägen", housenumber: "10", city: "Stockholm" } }] };
describe("Entreprenadkolls adressanrop", () => {
  it("hämtar svenska förslag med avsändare och endast adressökningen", async () => {
    const request = vi.fn().mockResolvedValue(Response.json(payload));
    vi.stubGlobal("fetch", request);
    expect((await fetchEkAddresses("Sveavägen 10")).suggestions[0]?.address).toBe("Sveavägen 10, Stockholm");
    const [url, options] = request.mock.calls[0]!;
    expect(url.hostname).toBe("photon.komoot.io");
    expect([...url.searchParams.keys()].sort()).toEqual(["countrycode", "limit", "q"]);
    expect(options.headers["User-Agent"]).toContain("Entreprenadkoll");
  });
  it("försöker en gång till efter tillfälligt nätverksfel", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const request = vi.fn().mockRejectedValueOnce(new TypeError("network")).mockResolvedValueOnce(Response.json(payload));
    vi.stubGlobal("fetch", request);
    expect((await fetchEkAddresses("Sveavägen")).status).toBe("ok");
    expect(request).toHaveBeenCalledTimes(2);
  });
  it("försöker en gång till efter 503 och stannar efter två fel", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const request = vi.fn().mockImplementation(() => Promise.resolve(new Response(null, { status: 503 })));
    vi.stubGlobal("fetch", request);
    expect(await fetchEkAddresses("Sveavägen")).toEqual({ status: "unavailable", suggestions: [] });
    expect(request).toHaveBeenCalledTimes(2);
  });
  it("upprepar inte anrop vid leverantörens begränsning", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const request = vi.fn().mockResolvedValue(new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", request);
    expect((await fetchEkAddresses("Sveavägen")).status).toBe("unavailable");
    expect(request).toHaveBeenCalledTimes(1);
  });
});