import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { render } from "@react-email/components";

import { COMPANY_LINE } from "./_brand";
import { TEMPLATES } from "./registry";
import { RESTAURANT_AUTH_TEMPLATES } from "./restaurant-auth";
import { loggenBrandEmail } from "../email/loggen-brand.server";

const loginUrl = "https://example.test/auth/v1/verify?token=x&type=magiclink&redirect_to=https%3A%2F%2Frestaurangboken.se%2Flogin";
const el = (name: string) => {
  const t = TEMPLATES[name]!;
  return React.createElement(t.component, t.previewData ?? {});
};
const own = () => [
  React.createElement(RESTAURANT_AUTH_TEMPLATES["magiclink"]!, { confirmationUrl: loginUrl }),
  React.createElement(RESTAURANT_AUTH_TEMPLATES["signup"]!, { confirmationUrl: loginUrl, recipient: "a@b.se" }),
  el("loggen-free-start"),
  el("loggen-payment-receipt"),
  el("restaurant-shift-published"),
  el("restaurant-app-reminder"),
  el("restaurant-staff-welcome"),
];

describe("Restaurangbokens gemensamma mejlmall", () => {
  it("har Restaurangbokens logga och företagsnamn med organisationsnummer i sidfoten på alla egna mejl", async () => {
    for (const element of own()) {
      const html = await render(element);
      assert.match(html, /restaurangboken-wordmark\.jpg/);
      assert.ok(html.includes(COMPANY_LINE));
      assert.ok(html.includes("mailto:info@restaurangboken.se"));
      assert.doesNotMatch(html, /Byggliggaren|byggliggaren\.com|#f59332|#0f172a|border-radius:999px/i);
    }
  });

  it("omfärgningen för delade mejl lämnar de egna mejlen orörda", async () => {
    for (const element of own()) {
      const html = await render(element);
      assert.equal(loggenBrandEmail({ html }).html, html);
    }
  });

  it("visar knappens länk i klartext", async () => {
    const text = await render(own()[0]!, { plainText: true });
    assert.ok(text.includes(`Kopiera länken till webbläsaren:\n${loginUrl}`));
  });

  it("kvittot listar 849 kr, moms och totalen 1 061,25 sist, även i textversionen", async () => {
    const text = await render(el("loggen-payment-receipt"), { plainText: true });
    const lines = text.split("\n").map((l) => l.replace(/\u00a0/g, " ").trim());
    assert.ok(lines.includes("Belopp exkl. moms 849,00 SEK"));
    assert.ok(lines.includes("Moms (25 %) 212,25 SEK"));
    assert.ok(lines.indexOf("Totalt betalt 1 061,25 SEK") > lines.indexOf("Moms (25 %) 212,25 SEK"));
  });

  it("gratismånaden visar att inget är betalt i dag", async () => {
    const text = await render(el("loggen-free-start"), { plainText: true });
    const lines = text.split("\n").map((l) => l.replace(/\u00a0/g, " ").trim());
    assert.ok(lines.includes("Betalt i dag 0 kr"));
    assert.ok(lines.includes("Gratis till och med 2026-11-17"));
  });

  it("delade mejl till restaurangkunder får samma färger som de egna mejlen", async () => {
    const branded = loggenBrandEmail({ html: await render(el("payment-failed")) }).html!;
    assert.match(branded, /border-bottom:3px solid #788873/);
    assert.match(branded, /background-color:#343D31;color:#ffffff;font-size:16px/);
    assert.doesNotMatch(branded, /#0f172a|#334155|#e2e8f0|#f59332/i);
  });

  it("appmejlet länkar till Restaurangbokens app i App Store och Google Play, även i textversionen", async () => {
    const text = await render(el("restaurant-app-reminder"), { plainText: true });
    assert.ok(text.includes("https://apps.apple.com/se/app/restaurangboken/id6845194628"));
    assert.ok(text.includes("https://play.google.com/store/apps/details?id=se.restaurangboken.app"));
    assert.doesNotMatch(text, /com\.byggliggaren\.app|byggliggaren-personalliggare/);
  });

  it("välkomstmejlet till ny personal nämner arbetsplatsen, inloggningsadressen och båda butikerna, även i textversionen", async () => {
    const t = TEMPLATES["restaurant-staff-welcome"]!;
    const element = React.createElement(t.component, { firstName: "Alex", projectName: "Café Linnea", email: "alex@example.se" });
    for (const out of [await render(element), await render(element, { plainText: true })]) {
      assert.ok(out.includes("Café Linnea"));
      assert.ok(out.includes("alex@example.se"));
      assert.ok(out.includes("apps.apple.com/se/app/restaurangboken"));
      assert.ok(out.includes("play.google.com/store/apps/details?id=se.restaurangboken.app"));
      assert.ok(out.includes("restaurangboken.se/mina-pass"));
    }
  });
});
