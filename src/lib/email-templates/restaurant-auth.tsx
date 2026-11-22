import * as React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components";

import { RESTAURANT_WORDMARK_URL } from "@/lib/email/restaurant-email-logo";

/**
 * Restaurangbokens egna inloggnings- och kontomejl. Sakliga texter, uppladdad
 * logga (vit text på mörk platta) och företagsuppgifter i sidfoten. Används bara
 * när inloggningen startade på Restaurangbokens domän – Byggliggaren påverkas inte.
 */

const C = {
  ink: "#1F241D",
  text: "#3F463C",
  muted: "#6F756A",
  border: "#E4E2DA",
  band: "#0C0D11",
  button: "#343D31",
};

const font = "Helvetica, Arial, sans-serif";

const s = {
  main: { backgroundColor: "#ffffff", fontFamily: font, margin: 0, padding: "24px 0" },
  container: { maxWidth: "560px", margin: "0 auto", backgroundColor: "#ffffff" },
  header: { padding: "0 32px" },
  logoBand: { backgroundColor: C.band, borderRadius: "6px", padding: "14px 18px", display: "inline-block" },
  logo: { display: "block", width: "190px", maxWidth: "100%", height: "auto", border: "0" },
  body: { padding: "32px 32px 8px" },
  h1: { fontFamily: font, fontSize: "20px", fontWeight: 600, color: C.ink, margin: "0 0 16px", lineHeight: 1.3 },
  text: { fontFamily: font, fontSize: "15px", color: C.text, lineHeight: 1.6, margin: "0 0 20px" },
  button: {
    backgroundColor: C.button,
    color: "#ffffff",
    fontFamily: font,
    fontSize: "15px",
    fontWeight: 600,
    borderRadius: "6px",
    padding: "12px 24px",
    textDecoration: "none",
    display: "inline-block",
  },
  note: { fontFamily: font, fontSize: "13px", color: C.muted, lineHeight: 1.6, margin: "20px 0 0" },
  code: {
    fontFamily: "Menlo, Consolas, monospace",
    fontSize: "24px",
    fontWeight: 700,
    letterSpacing: "0.16em",
    color: C.ink,
    border: `1px solid ${C.border}`,
    borderRadius: "6px",
    padding: "12px 18px",
    display: "inline-block",
    margin: "0 0 8px",
  },
  footer: { padding: "24px 0 8px", borderTop: `1px solid ${C.border}`, margin: "32px 32px 0" },
  footerText: { fontFamily: font, fontSize: "12px", color: C.muted, lineHeight: 1.6, margin: "0 0 4px" },
} satisfies Record<string, React.CSSProperties>;

const RestaurantAuthLayout = ({ preview, children }: { preview: string; children: React.ReactNode }) => (
  <Html lang="sv" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={s.main}>
      <Container style={s.container}>
        <Section style={s.header}>
          <div style={s.logoBand}>
            <Img src={RESTAURANT_WORDMARK_URL} alt="Restaurangboken" width="190" style={s.logo} />
          </div>
        </Section>
        <Section style={s.body}>{children}</Section>
        <Section style={s.footer}>
          <Text style={s.footerText}>Restaurangboken – schema, tidrapportering och personalliggare</Text>
          <Text style={s.footerText}>Valverick AB · org.nr 559573-1869 · Stockholm</Text>
          <Text style={s.footerText}>Frågor? Svara på det här mejlet så hjälper vi dig.</Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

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
    <Button style={s.button} href={confirmationUrl}>Logga in</Button>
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
    <Button style={s.button} href={confirmationUrl}>Bekräfta e-postadress</Button>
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
    <Button style={s.button} href={confirmationUrl}>Välj nytt lösenord</Button>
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
    <Button style={s.button} href={confirmationUrl}>Acceptera inbjudan</Button>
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
    <Button style={s.button} href={confirmationUrl}>Bekräfta ändringen</Button>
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
