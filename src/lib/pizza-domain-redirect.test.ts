import { test } from "node:test";
import assert from "node:assert/strict";
import { pizzaDomainRedirect } from "./pizza-domain-redirect";

test("pizzadomänernas startsidor leder direkt till Restaurangboken", () => {
  for (const host of ["pizzaregistret.se", "www.pizzaregistret.se", "pizzeriaregistret.se", "www.pizzeriaregistret.se"]) {
    assert.equal(pizzaDomainRedirect(new URL(`https://${host}/`), "GET"), "https://restaurangboken.se/");
  }
});
test("befintliga sidlänkar och deras parametrar bevaras", () => {
  assert.equal(pizzaDomainRedirect(new URL("https://pizzaregistret.se/checkin/abc?lang=sv"), "GET"), "https://restaurangboken.se/checkin/abc?lang=sv");
});
test("andra tjänster och falska domänsuffix påverkas inte", () => {
  for (const host of ["byggliggaren.com", "restaurangboken.se", "entreprenadkoll.se", "localhost:8080", "pizzaregistret.se.evil.com"]) {
    assert.equal(pizzaDomainRedirect(new URL(`https://${host}/`), "GET"), null);
  }
});
test("sändningar och driftanrop omdirigeras inte till en annan tjänst", () => {
  assert.equal(pizzaDomainRedirect(new URL("https://pizzaregistret.se/"), "POST"), null);
  for (const path of ["/api/public/hook", "/_serverFn/abc", "/lovable/email", "/email/unsubscribe", "/unsubscribe"]) {
    assert.equal(pizzaDomainRedirect(new URL(`https://pizzaregistret.se${path}`), "GET"), null);
  }
});