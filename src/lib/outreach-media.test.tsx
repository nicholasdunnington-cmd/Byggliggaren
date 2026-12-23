import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { render } from "@react-email/components";
import { OUTREACH_MEDIA, type OutreachBrand } from "./outreach-media";
import { FOLLOWUP_SOURCE_KEYS, followupEmail, followupHtml, leadMailHtml, originalEmail, toLeadItem } from "./lead-followups";
import { mailHtml, mailtoHref, scbHelpEmail } from "./scb-restaurants";
import { MEDIA_PITCHES } from "./media-pitches";
import { TRIVEC_PITCH } from "./partner-pitches";
import { TEMPLATES } from "./email-templates/registry";

const raw = {
  id: "example", cfar_nr: 123, name: "Exempel AB", company_name: "Exempel AB",
  fastighet: "Exempel 1", kommun: "Borås", title: "Bygglov för lager",
  owner_name: "Exempel AB", email: "info@example.se", city: "Borås", role: "ka",
  sni: "43412", invite_token: "a".repeat(32), contacted_at: "2026-12-01T12:00:00Z",
};

function verifyDestinations(body: string, brands: OutreachBrand[]) {
  for (const [brand, media] of Object.entries(OUTREACH_MEDIA)) {
    assert.equal(body.includes(media.appStore), brands.includes(brand as OutreachBrand), `${brand} App Store`);
    assert.equal(body.includes(media.youtube), brands.includes(brand as OutreachBrand), `${brand} YouTube`);
  }
}

describe("outreach links stay brand-specific on every sending path", () => {
  for (const source of FOLLOWUP_SOURCE_KEYS) {
    it(`${source}: first mail, follow-up, mail app and HTML use the right destinations`, () => {
      const item = toLeadItem(source, raw);
      const brands: OutreachBrand[] = source === "hantverkare" ? [] : source === "redovisning" ? ["byggliggaren", "restaurangboken"]
        : source === "restaurang" || source === "restaurang_befintlig" || source === "restaurang_maps" ? ["restaurangboken"] : ["byggliggaren"];
      for (const mail of [originalEmail(item), followupEmail(item)]) {
        verifyDestinations(mail.body, brands);
        const href = mailtoHref(item.email, mail);
        assert.equal(new URL(href).searchParams.get("body")?.replace(/\r\n/g, "\n"), mail.body);
        for (const html of [mailHtml(mail.body), leadMailHtml(mail.body)]) {
          for (const brand of brands) {
            const media = OUTREACH_MEDIA[brand];
            assert.ok(html.includes(`href="${media.appStore}"`));
            assert.ok(html.includes(`href="${media.youtube}"`));
          }
        }
      }
      verifyDestinations(followupHtml(item), brands);
    });
  }

  it("restaurant help and partnership use only the restaurant links", () => {
    for (const stage of ["sidan", "inloggning", "sparande"] as const) {
      verifyDestinations(scbHelpEmail(raw, stage).body, ["restaurangboken"]);
    }
    verifyDestinations(TRIVEC_PITCH.body, ["restaurangboken"]);
  });

  it("all prepared media pitches use only the construction links", () => {
    for (const pitch of MEDIA_PITCHES) verifyDestinations(pitch.body, ["byggliggaren"]);
  });

  for (const name of ["outreach-satisfaction", "fordonsservice-outreach", "redovisningsbyra-outreach", "bilverkstad-outreach", "bilverkstad-reminder", "nudge-new-registrant", "recommendation"]) {
    it(`${name}: rendered email contains working App Store and YouTube destinations`, async () => {
      const template = TEMPLATES[name];
      assert.ok(template);
      const html = await render(createElement(template.component, template.previewData));
      verifyDestinations(html, ["byggliggaren"]);
    });
  }
});