import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { RestaurantButton, RestaurantLayout as RestaurantAuthLayout, rs as s } from "./_restaurant";

/**
 * Restaurangbokens egna inloggnings- och kontomejl. Sakliga texter i Restaurangbokens
 * gemensamma mejlmall. Används bara när inloggningen startade på Restaurangbokens
 * domän – Byggliggaren påverkas inte.
 */

interface AuthProps {
  confirmationUrl?: string;
  recipient?: string;
  oldEmail?: string;
  newEmail?: string;
  token?: string;
}

export const RestaurantMagicLinkEmail = ({ confirmationUrl }: AuthProps) => (
  <RestaurantAuthLayout preview="Din inloggningslänk till Restaurangboken">
    <Heading style={s.h1}>Logga in på Restaurangboken</Heading>
    <Text style={s.text}>Klicka på knappen nedan för att logga in på ditt konto.</Text>
    <RestaurantButton href={confirmationUrl ?? ""}>Logga in</RestaurantButton>
    <Text style={s.note}>
      Länken gäller i 60 minuter och kan bara användas en gång. Om du inte har begärt den här
      länken kan du bortse från mejlet.
    </Text>
  </RestaurantAuthLayout>
);

export const RestaurantSignupEmail = ({ confirmationUrl, recipient }: AuthProps) => (
  <RestaurantAuthLayout preview="Bekräfta din e-postadress för Restaurangboken">
    <Heading style={s.h1}>Bekräfta din e-postadress</Heading>
    <Text style={s.text}>
      Tack för att du har registrerat dig hos Restaurangboken. Bekräfta att{" "}
      {recipient ?? "den här adressen"} är din e-postadress för att aktivera kontot.
    </Text>
    <RestaurantButton href={confirmationUrl ?? ""}>Bekräfta e-postadress</RestaurantButton>
    <Text style={s.note}>
      Länken gäller i 24 timmar. Om du inte har skapat något konto kan du bortse från mejlet.
    </Text>
  </RestaurantAuthLayout>
);

export const RestaurantRecoveryEmail = ({ confirmationUrl }: AuthProps) => (
  <RestaurantAuthLayout preview="Återställ ditt lösenord för Restaurangboken">
    <Heading style={s.h1}>Återställ ditt lösenord</Heading>
    <Text style={s.text}>
      Vi har tagit emot en begäran om att återställa lösenordet för ditt konto hos
      Restaurangboken. Klicka på knappen nedan för att välja ett nytt lösenord.
    </Text>
    <RestaurantButton href={confirmationUrl ?? ""}>Välj nytt lösenord</RestaurantButton>
    <Text style={s.note}>
      Om du inte har begärt detta kan du bortse från mejlet. Ditt nuvarande lösenord fortsätter
      att gälla.
    </Text>
  </RestaurantAuthLayout>
);

export const RestaurantInviteEmail = ({ confirmationUrl }: AuthProps) => (
  <RestaurantAuthLayout preview="Du har bjudits in till Restaurangboken">
    <Heading style={s.h1}>Du har bjudits in till Restaurangboken</Heading>
    <Text style={s.text}>
      Klicka på knappen nedan för att acceptera inbjudan och skapa ditt konto.
    </Text>
    <RestaurantButton href={confirmationUrl ?? ""}>Acceptera inbjudan</RestaurantButton>
    <Text style={s.note}>Om du inte väntade dig den här inbjudan kan du bortse från mejlet.</Text>
  </RestaurantAuthLayout>
);

export const RestaurantEmailChangeEmail = ({ confirmationUrl, oldEmail, newEmail }: AuthProps) => (
  <RestaurantAuthLayout preview="Bekräfta din nya e-postadress för Restaurangboken">
    <Heading style={s.h1}>Bekräfta din nya e-postadress</Heading>
    <Text style={s.text}>
      Du har begärt att e-postadressen för ditt konto hos Restaurangboken ändras
      {oldEmail ? ` från ${oldEmail}` : ""}{newEmail ? ` till ${newEmail}` : ""}. Bekräfta ändringen med
      knappen nedan.
    </Text>
    <RestaurantButton href={confirmationUrl ?? ""}>Bekräfta ändringen</RestaurantButton>
    <Text style={s.note}>
      Om du inte har begärt ändringen bör du byta lösenord så snart som möjligt.
    </Text>
  </RestaurantAuthLayout>
);

export const RestaurantReauthenticationEmail = ({ token }: AuthProps) => (
  <RestaurantAuthLayout preview="Din verifieringskod för Restaurangboken">
    <Heading style={s.h1}>Din verifieringskod</Heading>
    <Text style={s.text}>Ange koden nedan för att bekräfta att det är du.</Text>
    <Text style={s.code}>{token}</Text>
    <Text style={s.note}>
      Koden gäller en kort tid. Om du inte har begärt koden kan du bortse från mejlet.
    </Text>
  </RestaurantAuthLayout>
);

export const RESTAURANT_AUTH_TEMPLATES: Record<string, React.ComponentType<AuthProps>> = {
  signup: RestaurantSignupEmail,
  invite: RestaurantInviteEmail,
  magiclink: RestaurantMagicLinkEmail,
  recovery: RestaurantRecoveryEmail,
  email_change: RestaurantEmailChangeEmail,
  reauthentication: RestaurantReauthenticationEmail,
};

export const RESTAURANT_AUTH_SUBJECTS: Record<string, string> = {
  signup: "Bekräfta din e-postadress",
  invite: "Du har bjudits in till Restaurangboken",
  magiclink: "Din inloggningslänk till Restaurangboken",
  recovery: "Återställ ditt lösenord",
  email_change: "Bekräfta din nya e-postadress",
  reauthentication: "Din verifieringskod",
};

/** Inloggningen startade på Restaurangbokens domän (länken pekar tillbaka dit). */
export function isRestaurantAuthUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  let decoded = url;
  try {
    decoded = decodeURIComponent(url);
  } catch {
    /* behåll originalet */
  }
  return /\/\/(www\.)?(restaurangboken|personalloggen)\.se(?=[/:?#&]|$)/i.test(decoded);
}
