import { describe, expect, it } from "vitest";
import { customerDelivery, deliveryChannel, emailLink, emailText, validCustomerEmail } from "./ek-delivery";

const input = { kind: "avtal" as const, firmName: "Testfirman AB", customerName: "Anna Test", address: "Storgatan 1", url: "https://entreprenadkoll.se/a/token" };
describe("Entreprenadkolls kundkontakt", () => {
  it("öppnar mejl när kunden bara har e-post", () => {
    const result = customerDelivery({ customer_email: "anna+offert@test.se" }, input);
    expect(result.channel).toBe("email");
    const url = new URL(result.href!);
    expect(decodeURIComponent(url.pathname)).toBe("anna+offert@test.se");
    expect(url.searchParams.get("subject")).toBe("Offert och avtalsbekräftelse - Storgatan 1");
    expect(url.searchParams.get("body")).toContain(input.url);
    expect(url.searchParams.get("body")).toContain("Testfirman AB");
  });
  it("låter hantverkaren välja SMS eller mejl när båda finns", () => {
    const contact = { customer_phone: "070-123 45 67", customer_email: "anna@test.se" };
    expect(customerDelivery(contact, input, "sms").href).toMatch(/^sms:0701234567/);
    expect(customerDelivery(contact, input, "email").href).toMatch(/^mailto:/);
  });
  it("behåller SMS och kopiering utan e-post", () => {
    expect(deliveryChannel({ customer_phone: "0701234567" }, "email")).toBe("sms");
    expect(customerDelivery({}, input).href).toBeNull();
    expect(customerDelivery({}, input).text).toContain(input.url);
  });
  it("e-post är frivillig men måste ha giltigt format när den anges", () => {
    expect(validCustomerEmail("")).toBe(true);
    expect(validCustomerEmail(" anna+jobb@test.se ")).toBe(true);
    expect(validCustomerEmail("anna@" )).toBe(false);
    expect(validCustomerEmail("anna@test.se\r\nBcc: annan@test.se")).toBe(false);
  });
  it("kodar ämne och text utan att skapa extra mejlmottagare", () => {
    const link = new URL(emailLink("anna@test.se", "Offert & klart?", "Hej\nBcc: bara text"));
    expect(link.searchParams.get("subject")).toBe("Offert & klart?");
    expect(link.searchParams.get("bcc")).toBeNull();
    expect(link.searchParams.get("body")).toBe("Hej\r\nBcc: bara text");
  });
  it("använder tilläggets egen länk och ämne", () => {
    const result = customerDelivery({ customer_email: "anna@test.se" }, { ...input, kind: "tillagg", url: "https://entreprenadkoll.se/a/change" });
    const url = new URL(result.href!);
    expect(url.searchParams.get("subject")).toBe("Tillägg till offert - Storgatan 1");
    expect(url.searchParams.get("body")).toContain("/a/change");
  });
  it("skriver mejllänken så att Outlook får mottagare, ämne och radbrytningar", () => {
    const href = customerDelivery({ customer_email: "anna@test.se" }, input).href!;
    expect(href.startsWith("mailto:anna@test.se?subject=")).toBe(true);
    expect(href).not.toContain("%40test.se?");
    expect(href).toContain("%0D%0A");
    expect(href).not.toMatch(/[^D]%0A/);
    expect(href).not.toContain("%E2%80%93");
    const lines = emailText(input).split("\n");
    expect(lines).toContain(input.url);
    expect(lines[0]).toBe("Hej Anna!");
  });
});
