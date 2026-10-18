import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { emailLoginRedirect, restaurantLinkError } from "./login-callback";

describe("email login callback", () => {
  it("hydrates restaurant sessions on a public page on the same origin", () => {
    assert.equal(emailLoginRedirect("https://restaurangboken.se", "personalloggen", false), "https://restaurangboken.se/login");
    assert.equal(emailLoginRedirect("https://www.restaurangboken.se", "personalloggen", false), "https://www.restaurangboken.se/login");
  });
  it("leaves Byggliggaren and pizza destinations unchanged", () => {
    assert.equal(emailLoginRedirect("https://byggliggaren.com", "byggliggaren", false), "https://byggliggaren.com/projekt");
    assert.equal(emailLoginRedirect("https://pizzaregistret.se", "pizza", false), "https://pizzaregistret.se/projekt");
  });
  it("preserves Fortnox intent", () => {
    assert.equal(emailLoginRedirect("https://restaurangboken.se", "personalloggen", true), "https://restaurangboken.se/login?next=fortnox");
  });
  it("recognizes rejected tokens without treating a valid session as an error", () => {
    assert.notEqual(restaurantLinkError("#error=access_denied&error_code=otp_expired"), null);
    assert.equal(restaurantLinkError("#access_token=example&type=magiclink"), null);
  });
});