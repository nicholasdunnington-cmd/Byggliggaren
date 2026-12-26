import { describe, expect, it } from "vitest";
import { isHiddenAppleEmail, mergeContact, missingContactPatch, needsContactEmail, ownerContactLine } from "./account-contact";

const relay = "4ctmmvfvth@privaterelay.appleid.com";

describe("hidden Apple addresses", () => {
  it("recognises the relay domain only", () => {
    expect(isHiddenAppleEmail(relay)).toBe(true);
    expect(isHiddenAppleEmail(" ABC@PrivateRelay.AppleID.com ")).toBe(true);
    expect(isHiddenAppleEmail("anna@icloud.com")).toBe(false);
    expect(isHiddenAppleEmail(null)).toBe(false);
  });

  it("never shows a relay address on the paused check-in page", () => {
    expect(ownerContactLine({ fullName: "", loginEmail: relay })).toBeNull();
    expect(ownerContactLine({ fullName: "Anna Berg", loginEmail: relay })).toBe("Anna Berg");
    expect(ownerContactLine({ fullName: "", receiptEmail: relay, loginEmail: relay })).toBeNull();
  });

  it("prefers the saved contact address, then the receipt address, then the sign-in address", () => {
    expect(ownerContactLine({ fullName: "Anna Berg", contactEmail: "anna@krogen.se", receiptEmail: "kvitto@krogen.se", loginEmail: relay })).toBe("Anna Berg (anna@krogen.se)");
    expect(ownerContactLine({ receiptEmail: "kvitto@krogen.se", loginEmail: relay })).toBe("kvitto@krogen.se");
    expect(ownerContactLine({ fullName: "Anna Berg", loginEmail: "anna@gmail.com" })).toBe("Anna Berg (anna@gmail.com)");
  });

  it("reminds only when the sign-in address is hidden and no real one is saved", () => {
    expect(needsContactEmail(relay, "", null)).toBe(true);
    expect(needsContactEmail(relay, "", "erik@bergsbygg.se")).toBe(false);
    expect(needsContactEmail("anna@gmail.com", "")).toBe(false);
  });
});

describe("one set of contact details", () => {
  it("fills empty fields from the firm details and keeps the account's own answers", () => {
    expect(mergeContact({ full_name: "", contact_email: "egen@firma.se", contact_phone: "" }, { firm_contact: "Erik Berg", firm_email: "erik@bergsbygg.se", firm_phone: "070-123 45 67" }))
      .toEqual({ full_name: "Erik Berg", contact_email: "egen@firma.se", contact_phone: "070-123 45 67" });
  });

  it("writes back only what is still missing", () => {
    expect(missingContactPatch({ full_name: "Anna", contact_email: "", contact_phone: "" }, { full_name: "Erik Berg", contact_email: "erik@bergsbygg.se", contact_phone: "" }))
      .toEqual({ contact_email: "erik@bergsbygg.se" });
    expect(missingContactPatch({ full_name: "Anna", contact_email: "a@b.se", contact_phone: "1" }, { full_name: "X", contact_email: "x@y.se", contact_phone: "2" })).toEqual({});
  });
});
