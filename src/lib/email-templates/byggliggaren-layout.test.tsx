import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { render } from "@react-email/components";

import { COMPANY_LINE } from "./_brand";
import { TEMPLATES } from "./registry";
import { MagicLinkEmail } from "./magic-link";
import { SignupEmail } from "./signup";
import { pizzaBrandEmail } from "../email/pizza-brand.server";
import { loggenBrandEmail } from "../email/loggen-brand.server";

const loginUrl = "https://byggliggaren.com/auth/callback?token=abc";
const el = (name: string) => {
  const t = TEMPLATES[name]!;
  return React.createElement(t.component, t.previewData ?? {});
};

describe("Byggliggarens gemensamma mejlmall", () => {
  it("har företagsnamn och organisationsnummer i sidfoten på både inloggnings- och kvittomejl", async () => {
    assert.equal(COMPANY_LINE, "Valverick AB · org.nr 559573-1869 · Stockholm");
    const login = await render(React.createElement(MagicLinkEmail, { siteName: "Byggliggaren", confirmationUrl: loginUrl }));
    for (const html of [login, await render(el("project-receipt")), await render(el("monthly-receipt")), await render(el("project-start-reminder"))]) {
      assert.ok(html.includes(COMPANY_LINE));
      assert.ok(html.includes("mailto:info@byggliggaren.com"));
    }
  });

  it("visar knappens länk i klartext och saknar säljfraser och färgade rubrikord", async () => {
    const element = React.createElement(MagicLinkEmail, { siteName: "Byggliggaren", confirmationUrl: loginUrl });
    const html = await render(element);
    const text = await render(element, { plainText: true });
    assert.ok(text.includes(`Kopiera länken till webbläsaren:\n${loginUrl}`));
    assert.doesNotMatch(html, /Enkelt, snabbt och säkert|border-radius:999px|padding:2px 10px/);
  });

  it("kvittot listar beloppen rad för rad med totalen sist, även i textversionen", async () => {
    const text = await render(el("project-receipt"), { plainText: true });
    const lines = text.split("\n").map((l) => l.replace(/\u00a0/g, " ").trim());
    assert.ok(lines.includes("Belopp exkl. moms 299,00 SEK"));
    assert.ok(lines.includes("Moms (25 %) 62,25 SEK"));
    assert.ok(lines.indexOf("Totalt betalt 373,75 SEK") > lines.indexOf("Moms (25 %) 62,25 SEK"));
  });

  it("lämnar inget av Byggliggarens utseende kvar när mejlet går till pizza- eller restaurangkunder", async () => {
    const htmls = [
      await render(React.createElement(SignupEmail, { siteName: "Byggliggaren", siteUrl: "https://byggliggaren.com", recipient: "a@b.se", confirmationUrl: loginUrl })),
      await render(el("payment-failed")),
    ];
    for (const html of htmls) {
      for (const branded of [pizzaBrandEmail({ html }).html!, loggenBrandEmail({ html }).html!]) {
        assert.doesNotMatch(branded, /Byggliggaren|byggliggaren\.com|#f59332|width:200px|email-assets\/logo\.jpeg/);
        assert.doesNotMatch(branded, /background-color:#0f172a/);
      }
    }
  });

  it("pizza- och restaurangmejlens egna mallar behåller sitt tidigare utseende", async () => {
    for (const name of ["pizza-free-start", "pizza-payment-receipt", "loggen-free-start", "loggen-payment-receipt"]) {
      const html = await render(el(name));
      assert.doesNotMatch(html, /border-radius:12px|559573-1869/);
      assert.match(html, /border-radius:999px/);
    }
  });
});
