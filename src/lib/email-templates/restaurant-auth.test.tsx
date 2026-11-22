import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { render } from "@react-email/components";

import { RESTAURANT_AUTH_SUBJECTS, RESTAURANT_AUTH_TEMPLATES, isRestaurantAuthUrl } from "./restaurant-auth";
import { MagicLinkEmail } from "./magic-link";
import { loggenBrandEmail } from "../email/loggen-brand.server";

const verifyUrl = "https://example.test/auth/v1/verify?token=x&type=magiclink&redirect_to=https%3A%2F%2Frestaurangboken.se%2Flogin";

describe("Restaurangbokens mejl", () => {
  it("känner igen inloggningar som startade på Restaurangboken men inte Byggliggaren", () => {
    assert.equal(isRestaurantAuthUrl(verifyUrl), true);
    assert.equal(isRestaurantAuthUrl("https://example.test/verify?redirect_to=https%3A%2F%2Fbyggliggaren.com%2Flogin"), false);
    assert.equal(isRestaurantAuthUrl("https://restaurangboken.se.evil.test/x"), false);
  });

  it("inloggningsmejlet har den uppladdade loggan, svensk ämnesrad och inga säljfraser", async () => {
    const Tpl = RESTAURANT_AUTH_TEMPLATES["magiclink"]!;
    const branded = loggenBrandEmail({
      from: "Byggliggaren <noreply@byggliggaren.com>",
      subject: RESTAURANT_AUTH_SUBJECTS["magiclink"]!,
      html: await render(React.createElement(Tpl, { confirmationUrl: verifyUrl })),
    });
    assert.equal(branded.subject, "Din inloggningslänk till Restaurangboken");
    assert.match(branded.html!, /restaurangboken-wordmark\.jpg/);
    assert.doesNotMatch(branded.html!, /personalloggen-email-logo|Byggliggaren|Enkelt, snabbt och säkert/);
  });

  it("registreringsmejlet nämner inte bygget", async () => {
    const html = await render(React.createElement(RESTAURANT_AUTH_TEMPLATES["signup"]!, { confirmationUrl: verifyUrl, recipient: "a@b.se" }));
    assert.doesNotMatch(html, /bygg/i);
  });

  it("övriga restaurangmejl byter till den uppladdade loggan, aldrig den gamla ikonen", async () => {
    const html = await render(React.createElement(MagicLinkEmail, { siteName: "Byggliggaren", confirmationUrl: verifyUrl }));
    const branded = loggenBrandEmail({ html });
    assert.match(branded.html!, /restaurangboken-wordmark\.jpg/);
    assert.doesNotMatch(branded.html!, /personalloggen-email-logo/);
  });
});
