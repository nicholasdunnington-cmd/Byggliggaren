import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { EkMailButton, EkMailLayout, es as s } from "./_entreprenadkoll";

/**
 * Entreprenadkolls egna inloggnings- och kontomejl. Används bara när inloggningen startade på
 * Entreprenadkoll – Byggliggaren, Restaurangboken och Pizzaregistret påverkas inte.
 */
interface AuthProps {
  confirmationUrl?: string;
  recipient?: string;
  oldEmail?: string;
  newEmail?: string;
  token?: string;
}

type Mail = { subject: string; heading: string; button?: string; note: string; body: (p: AuthProps) => React.ReactNode };

const MAILS: Record<string, Mail> = {
  magiclink: {
    subject: "Din inloggningslänk till Entreprenadkoll",
    heading: "Logga in på Entreprenadkoll",
    button: "Logga in",
    body: () => "Klicka på knappen nedan för att logga in och komma till dina jobb.",
    note: "Länken gäller i 60 minuter och kan bara användas en gång. Om du inte har begärt den här länken kan du bortse från mejlet.",
  },
  signup: {
    subject: "Bekräfta din e-postadress",
    heading: "Bekräfta din e-postadress",
    button: "Bekräfta e-postadress",
    body: ({ recipient }) => `Tack för att du har registrerat dig hos Entreprenadkoll. Bekräfta att ${recipient ?? "den här adressen"} är din e-postadress för att aktivera kontot.`,
    note: "Länken gäller i 24 timmar. Om du inte har skapat något konto kan du bortse från mejlet.",
  },
  recovery: {
    subject: "Återställ ditt lösenord",
    heading: "Återställ ditt lösenord",
    button: "Välj nytt lösenord",
    body: () => "Vi har tagit emot en begäran om att återställa lösenordet för ditt konto hos Entreprenadkoll. Klicka på knappen nedan för att välja ett nytt lösenord.",
    note: "Om du inte har begärt detta kan du bortse från mejlet. Ditt nuvarande lösenord fortsätter att gälla.",
  },
  invite: {
    subject: "Du har bjudits in till Entreprenadkoll",
    heading: "Du har bjudits in till Entreprenadkoll",
    button: "Acceptera inbjudan",
    body: () => "Klicka på knappen nedan för att acceptera inbjudan och skapa ditt konto.",
    note: "Om du inte väntade dig den här inbjudan kan du bortse från mejlet.",
  },
  email_change: {
    subject: "Bekräfta din nya e-postadress",
    heading: "Bekräfta din nya e-postadress",
    button: "Bekräfta ändringen",
    body: ({ oldEmail, newEmail }) => `Du har begärt att e-postadressen för ditt konto hos Entreprenadkoll ändras${oldEmail ? ` från ${oldEmail}` : ""}${newEmail ? ` till ${newEmail}` : ""}. Bekräfta ändringen med knappen nedan.`,
    note: "Om du inte har begärt ändringen bör du byta lösenord så snart som möjligt.",
  },
  reauthentication: {
    subject: "Din verifieringskod",
    heading: "Din verifieringskod",
    body: () => "Ange koden nedan för att bekräfta att det är du.",
    note: "Koden gäller en kort tid. Om du inte har begärt koden kan du bortse från mejlet.",
  },
};

const build = (mail: Mail) => (props: AuthProps) => (
  <EkMailLayout preview={mail.subject}>
    <Heading style={s.h1}>{mail.heading}</Heading>
    <Text style={s.text}>{mail.body(props)}</Text>
    {mail.button ? <EkMailButton href={props.confirmationUrl ?? ""}>{mail.button}</EkMailButton> : <Text style={s.code}>{props.token}</Text>}
    <Text style={s.note}>{mail.note}</Text>
  </EkMailLayout>
);

export const EK_AUTH_TEMPLATES: Record<string, React.ComponentType<AuthProps>> = Object.fromEntries(
  Object.entries(MAILS).map(([type, mail]) => [type, build(mail)]),
);
export const EK_AUTH_SUBJECTS: Record<string, string> = Object.fromEntries(
  Object.entries(MAILS).map(([type, mail]) => [type, mail.subject]),
);
