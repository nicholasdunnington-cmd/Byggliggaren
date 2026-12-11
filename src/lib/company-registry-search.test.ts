import { it } from "node:test";
import assert from "node:assert/strict";
import { searchRegisteredCompanies } from "./company-registry.server";

it("searches the SCB legal-entity name prefix endpoint and returns selectable identities", async () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env["SCB_AFR_API_KEY"];
  process.env["SCB_AFR_API_KEY"] = "test-only-key";
  let calls = 0;
  globalThis.fetch = (async (input, options) => {
    calls++;
    assert.equal(String(input), "https://apiafr.scb.se/v1/juridiskaenheter/namn/Bygg%20%26%20AB?limit=50");
    assert.equal(new Headers(options?.headers).get("X-API-Key"), "test-only-key");
    return Response.json({ jes: [{ namn: "Bygg & AB", orgNr: "5595731869", postAdress: { postOrt: "Borås" } }] });
  }) as typeof fetch;
  try {
    const results = await searchRegisteredCompanies(" Bygg & AB ", "test-scb-prefix");
    assert.deepEqual(results, [{ name: "Bygg & AB", city: "Borås", orgNr: "559573-1869" }]);
    assert.deepEqual(await searchRegisteredCompanies("Bygg & AB", "test-scb-prefix"), results);
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env["SCB_AFR_API_KEY"];
    else process.env["SCB_AFR_API_KEY"] = originalKey;
  }
});