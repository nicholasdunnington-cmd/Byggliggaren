import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { render } from "@react-email/components";

import { EK_AUTH_SUBJECTS, EK_AUTH_TEMPLATES } from "./entreprenadkoll-auth";
import { isEntreprenadkollAuthUrl, isEntreprenadkollMail } from "../email/entreprenadkoll-mail";
import { isRestaurantAuthUrl } from "./restaurant-auth";
import { loggenBrandEmail } from "../email/loggen-brand.server";
import { pizzaBrandEmail } from "../email/pizza-brand.server";

const verify = (back: string) => `https://example.test/auth/v1/verify?token=x&type=magiclink&redirect_to=${encodeURIComponent(back)}`;
const ekUrl = verify("https://entreprenadkoll.se/logga-in");

describe("Entreprenadkolls inloggningsmejl", () => {
  it("känner igen inloggningar som startade på Entreprenadkoll, aldrig de andra sajternas", () => {
    assert.equal(isEntreprenadkollAuthUrl(ekUrl), true);
    assert.equal(isEntreprenadkollAuthUrl(verify("https://www.entreprenadkoll.se/logga-in")), true);
    assert.equal(isEntreprenadkollAuthUrl(verify("https://id-preview--abc.lovable.app/logga-in")), true);
    assert.equal(isEntreprenadkollAuthUrl(verify("https://id-preview--abc.lovable.app/login")), false);
    assert.equal(isEntreprenadkollAuthUrl(verify("https://byggliggaren.com/login")), false);
    assert.equal(isEntreprenadkollAuthUrl(verify("https://restaurangboken.se/login")), false);
    assert.equal(isEntreprenadkollAuthUrl(verify("https://byggliggaren.com/logga-in")), false);
    assert.equal(isEntreprenadkollAuthUrl(verify("https://entreprenadkoll.se.evil.test/logga-in")), false);
    assert.equal(isRestaurantAuthUrl(ekUrl), false);
  });

  it("alla sex mejl har den gula loggan och nämner inget annat varumärke", async () => {
    for (const type of ["signup", "invite", "magiclink", "recovery", "email_change", "reauthentication"]) {
      const Tpl = EK_AUTH_TEMPLATES[type]!;
      const html = await render(React.createElement(Tpl, { confirmationUrl: ekUrl, recipient: "a@b.se", token: "123456" }));
      assert.match(html, /entreprenadkoll-email-logo\.png/, type);
      assert.match(html, /Valverick AB · org\.nr 559573-1869 · Stockholm/, type);
      assert.doesNotMatch(html, /Byggliggaren|byggliggaren|Restaurangboken|restaurangboken|Pizza|personalliggare/, type);
      assert.ok(EK_AUTH_SUBJECTS[type], type);
    }
    assert.equal(EK_AUTH_SUBJECTS["magiclink"], "Din inloggningslänk till Entreprenadkoll");
  });

  it("omfärgningen för andra varumärken ändrar inte utseendet", async () => {
    const html = await render(React.createElement(EK_AUTH_TEMPLATES["magiclink"]!, { confirmationUrl: ekUrl }));
    assert.equal(loggenBrandEmail({ html }).html, html);
    assert.equal(pizzaBrandEmail({ html }).html, html);
  });

  it("bara mejl med Entreprenadkoll som avsändarnamn räknas som dess egna", () => {
    assert.equal(isEntreprenadkollMail("Entreprenadkoll <noreply@byggliggaren.com>"), true);
    assert.equal(isEntreprenadkollMail("Byggliggaren <noreply@byggliggaren.com>"), false);
    assert.equal(isEntreprenadkollMail(undefined), false);
  });
});
