import { describe, expect, it } from "vitest";
import * as React from "react";
import { render } from "@react-email/components";
import { approvalHeading, approvalIsFresh, approvalPrice } from "./ek-approval-notice";
import { template } from "./email-templates/ek-job-approved";
import { isEntreprenadkollMail } from "./email/entreprenadkoll-mail";

describe("mejl till hantverkaren när kunden godkänner", () => {
  it("skickas bara för ett nytt godkännande", () => {
    const now = new Date("2026-12-20T12:00:00Z");
    expect(approvalIsFresh("2026-12-20T11:59:00Z", now)).toBe(true);
    expect(approvalIsFresh("2026-12-19T12:00:00Z", now)).toBe(true);
    expect(approvalIsFresh("2026-12-19T11:59:00Z", now)).toBe(false);
    expect(approvalIsFresh(null, now)).toBe(false);
    expect(approvalIsFresh("inte ett datum", now)).toBe(false);
  });

  it("anger vem som godkänt och priset på en rad", () => {
    expect(approvalHeading({ kind: "avtal", customerName: "Anna Berg" })).toBe("Anna Berg har godkänt avtalet");
    expect(approvalHeading({ kind: "tillagg", customerName: " " })).toBe("Kunden har godkänt tillägget");
    expect(approvalPrice({ price_model: "fast", fixed_price: 12500, hourly_rate: null })).toBe("Fast pris 12 500 kr inkl. moms");
    expect(approvalPrice({ price_model: "lopande", fixed_price: null, hourly_rate: 680 })).toBe("Löpande räkning, 680 kr/timme inkl. moms");
  });

  it("går i Entreprenadkolls egen utformning utan andra varumärken", async () => {
    const data = { kind: "avtal" as const, customerName: "Anna Berg", address: "Storgatan 1", price: "Fast pris 12 500 kr inkl. moms", jobUrl: "https://entreprenadkoll.se/jobb/abc" };
    const html = await render(React.createElement(template.component, data));
    expect(html).toContain("entreprenadkoll-email-logo.png");
    expect(html).toContain("https://entreprenadkoll.se/jobb/abc");
    expect(html).not.toMatch(/Byggliggaren|Restaurangboken|Pizza|personalliggare/);
    expect(template.subject(data)).toBe("Anna Berg har godkänt avtalet – Storgatan 1");
    expect(isEntreprenadkollMail(template.from)).toBe(true);
  });
});
