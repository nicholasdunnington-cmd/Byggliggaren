import { describe, expect, it } from "bun:test";
import { emailLoginRedirect, restaurantLinkError } from "./login-callback";

describe("email login callback", () => {
  it("hydrates restaurant sessions on a public page on the same origin", () => {
    expect(emailLoginRedirect("https://restaurangboken.se", "personalloggen", false)).toBe("https://restaurangboken.se/login");
    expect(emailLoginRedirect("https://www.restaurangboken.se", "personalloggen", false)).toBe("https://www.restaurangboken.se/login");
  });
  it("leaves Byggliggaren and pizza destinations unchanged", () => {
    expect(emailLoginRedirect("https://byggliggaren.com", "byggliggaren", false)).toBe("https://byggliggaren.com/projekt");
    expect(emailLoginRedirect("https://pizzaregistret.se", "pizza", false)).toBe("https://pizzaregistret.se/projekt");
  });
  it("preserves Fortnox intent", () => {
    expect(emailLoginRedirect("https://restaurangboken.se", "personalloggen", true)).toBe("https://restaurangboken.se/login?next=fortnox");
  });
  it("recognizes rejected tokens without treating a valid session as an error", () => {
    expect(restaurantLinkError("#error=access_denied&error_code=otp_expired")).not.toBeNull();
    expect(restaurantLinkError("#access_token=example&type=magiclink")).toBeNull();
  });
});