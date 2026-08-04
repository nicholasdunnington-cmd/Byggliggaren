import React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { BRAND, styles } from "./_brand";

interface EndDateReminderProps {
  firstName?: string;
  projectName?: string;
  endDate?: string; // formatted e.g. "18 juli 2026"
  daysLeft?: number;
  manageUrl?: string;
}

const EndDateReminder = ({
  firstName,
  projectName,
  endDate,
  daysLeft = 3,
  manageUrl = `${BRAND.siteUrl}/projekt`,
}: EndDateReminderProps) => {
  const greeting = firstName ? `Hej ${firstName}!` : "Hej!";
  const projectLabel = projectName ? `"${projectName}"` : "ditt projekt";
  const expired = typeof daysLeft === "number" && daysLeft <= 0;
  const previewText = expired
    ? `Slutdatumet för ${projectLabel} har passerats`
    : `Slutdatumet för ${projectLabel} närmar sig (om ${daysLeft} dagar)`;

  return (
    <Html lang="sv" dir="ltr">
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={styles.main}>
        <Container style={styles.container}>
          <Section style={styles.body}>
            <Heading style={styles.h1}>
              {expired
                ? `Slutdatumet har passerats för ${projectLabel}`
                : `Slutdatumet närmar sig för ${projectLabel}`}
            </Heading>
            <Text style={styles.text}>{greeting}</Text>
            <Text style={styles.text}>
              {expired ? (
                <>
                  Slutdatumet för din personalliggare {projectLabel}
                  {endDate ? ` var ${endDate}` : ""} och har nu passerats.
                  Projektet avslutas därför och QR-koden slutar fungera.
                </>
              ) : (
                <>
                  Slutdatumet för din personalliggare {projectLabel}
                  {endDate ? ` är ${endDate}` : " närmar sig"}
                  {typeof daysLeft === "number" ? ` (om ca ${daysLeft} dagar)` : ""}.
                  När slutdatumet passeras avslutas projektet och QR-koden
                  slutar fungera.
                </>
              )}
            </Text>
            <Text style={styles.text}>
              Ska projektet fortlöpa behöver du antingen ändra slutdatumet till
              ett senare datum eller aktivera projektet igen — det tar bara
              någon minut. Då är QR-koden och in-/utcheckningar aktiva direkt.
            </Text>
            <Section style={{ margin: "8px 0 24px" }}>
              <Button style={styles.button} href={manageUrl}>
                {expired ? "Aktivera projektet igen" : "Ändra slutdatum eller aktivera"}
              </Button>
            </Section>
            <Hr style={{ border: "none", borderTop: `1px solid ${BRAND.border}`, margin: "24px 0" }} />
            <Text style={styles.smallNote}>
              Är projektet färdigt behöver du inte göra något. All data sparas
              enligt Skatteverkets arkiveringsregel i 2 år, så du kan alltid
              exportera personalliggaren vid en eventuell tillsyn.
            </Text>
            <Text style={styles.smallNote}>
              Har du frågor är det bara att svara på det här mejlet — vi finns
              här för att hjälpa till.
            </Text>
            <Text style={{ ...styles.smallNote, marginTop: "16px" }}>
              Vänliga hälsningar,
              <br />
              Byggliggaren-teamet
            </Text>
          </Section>
          <Section style={styles.footer}>
            <Text style={styles.footerText}>
              Byggliggaren · Personalliggare för byggprojekt ·{" "}
              <Link href={BRAND.siteUrl} style={{ color: BRAND.subtle }}>
                byggliggaren.com
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
};

export const template = {
  component: EndDateReminder,
  subject: (data: Record<string, any>) => {
    const proj = data?.projectName ? `"${data.projectName}"` : "ditt projekt";
    const days = typeof data?.daysLeft === "number" ? data.daysLeft : 3;
    return days <= 0
      ? `Slutdatumet för ${proj} har passerats – aktivera för att fortsätta`
      : `Slutdatum om ${days} dagar för ${proj} – ändra datum eller aktivera`;
  },
  displayName: "Slutdatum-påminnelse",
  previewData: {
    firstName: "Roger",
    projectName: "Jula Etapp 6",
    endDate: "18 juli 2026",
    daysLeft: 3,
    manageUrl: "https://byggliggaren.com/projekt",
  },
} satisfies TemplateEntry;
