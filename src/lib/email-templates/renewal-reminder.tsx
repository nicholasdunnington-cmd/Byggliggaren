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

interface RenewalReminderProps {
  firstName?: string;
  projectName?: string;
  renewalDate?: string; // formatted e.g. "18 juli 2026"
  daysLeft?: number;
  manageUrl?: string;
}

const RenewalReminder = ({
  firstName,
  projectName,
  renewalDate,
  daysLeft = 3,
  manageUrl = `${BRAND.siteUrl}/dashboard`,
}: RenewalReminderProps) => {
  const greeting = firstName ? `Hej ${firstName}!` : "Hej!";
  const projectLabel = projectName ? `"${projectName}"` : "ditt projekt";
  const previewText = `Påminnelse: ${projectLabel} förnyas om ${daysLeft} dagar`;

  return (
    <Html lang="sv" dir="ltr">
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={styles.main}>
        <Container style={styles.container}>
          <Section style={styles.body}>
            <Heading style={styles.h1}>Dags att förnya {projectLabel} 👷</Heading>
            <Text style={styles.text}>{greeting}</Text>
            <Text style={styles.text}>
              Tack för att du använder Byggliggaren! Det här är en vänlig
              påminnelse om att din personalliggare för {projectLabel}
              {renewalDate ? ` förnyas ${renewalDate}` : " snart behöver förnyas"}
              {typeof daysLeft === "number" ? ` (om ca ${daysLeft} dagar)` : ""}.
            </Text>
            <Text style={styles.text}>
              Vill du fortsätta använda projektet utan avbrott behöver du teckna
              en ny prenumeration nu — det tar bara någon minut. Då blir QR-koden
              och in-/utcheckningar aktiva direkt.
            </Text>
            <Section style={{ margin: "8px 0 24px" }}>
              <Button style={styles.button} href={manageUrl}>
                Förnya projektet
              </Button>
            </Section>
            <Hr style={{ border: "none", borderTop: `1px solid ${BRAND.border}`, margin: "24px 0" }} />
            <Text style={styles.smallNote}>
              Vad händer om jag inte förnyar? Projektet inaktiveras automatiskt
              och QR-koden slutar fungera, men all data sparas enligt
              Skatteverkets arkiveringsregel i 2 år så du alltid kan exportera
              den vid en eventuell tillsyn.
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
  component: RenewalReminder,
  subject: (data: Record<string, any>) => {
    const proj = data?.projectName ? `"${data.projectName}"` : "ditt projekt";
    const days = typeof data?.daysLeft === "number" ? data.daysLeft : 3;
    return `Påminnelse: ${proj} förnyas om ${days} dagar`;
  },
  displayName: "Renewal reminder",
  previewData: {
    firstName: "Roger",
    projectName: "Jula Etapp 6",
    renewalDate: "18 juli 2026",
    daysLeft: 3,
    manageUrl: "https://byggliggaren.com/dashboard",
  },
} satisfies TemplateEntry;
