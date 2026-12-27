import { describe, expect, it } from "vitest";
import { appInvitationLinks } from "./app-recommend";

describe("Apparnas personliga tips", () => {
  it("delar Byggliggarens egen länk med ett kodat personligt meddelande", () => {
    const links = appInvitationLinks(false, "+46 70-1234567", "van@example.com", "Hej & tack!");
    expect(links.body).toBe("Hej & tack!\n\nhttps://byggliggaren.com");
    expect(links.sms).toBe(`sms:+46701234567?body=${encodeURIComponent(links.body)}`);
    expect(links.email).toContain(`body=${encodeURIComponent(links.body)}`);
  });
  it("använder enbart Restaurangbokens namn och länk i restaurangtips", () => {
    const links = appInvitationLinks(true, "", " van@example.com ", "");
    expect(links.body).toContain("Restaurangboken");
    expect(links.body).toContain("https://restaurangboken.se");
    expect(links.body).not.toContain("Byggliggaren");
    expect(links.email).toContain("mailto:van%40example.com?");
  });
});