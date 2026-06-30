import * as React from "react";
import { Button, Heading, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface ActivationReminderProps {
  firstName?: string;
  ctaUrl?: string;
}

const stepRow: React.CSSProperties = {
  fontSize: "15px",
  color: BRAND.foreground,
  lineHeight: 1.55,
  margin: "0 0 10px",
};

const stepNum: React.CSSProperties = {
  display: "inline-block",
  width: "22px",
  height: "22px",
  lineHeight: "22px",
  textAlign: "center",
  borderRadius: "999px",
  backgroundColor: BRAND.primary,
  color: "#ffffff",
  fontSize: "12px",
  fontWeight: 700,
  marginRight: "10px",
  verticalAlign: "middle",
};

const ActivationReminder = ({
  firstName,
  ctaUrl = `${BRAND.siteUrl}/projects`,
}: ActivationReminderProps) => {
  const greeting = firstName ? `Hej ${firstName}!` : "Hej!";
  return (
    <BrandLayout preview="Kom igång med din personalliggare på 2 minuter">
      <Heading style={styles.h1}>Kom igång på 2 minuter 👷</Heading>
      <Text style={styles.text}>{greeting}</Text>
      <Text style={styles.text}>
        Du har skapat ett konto på Byggliggaren — men har inte aktiverat något
        projekt än. Så här kommer du igång:
      </Text>
      <Section style={{ margin: "0 0 24px" }}>
        <Text style={stepRow}>
          <span style={stepNum}>1</span> Skapa projektet med adress och
          byggherre.
        </Text>
        <Text style={stepRow}>
          <span style={stepNum}>2</span> Aktivera för 249 kr/månad — säg upp
          när du vill.
        </Text>
        <Text style={stepRow}>
          <span style={stepNum}>3</span> Sätt upp QR-koden på bygget — klart
          för in- och utcheckning.
        </Text>
      </Section>
      <Section style={{ margin: "0 0 24px" }}>
        <Button style={styles.button} href={ctaUrl}>
          Aktivera mitt projekt
        </Button>
      </Section>
      <Text style={styles.smallNote}>
        Behöver du hjälp? Svara bara på det här mejlet — vi finns här.
      </Text>
    </BrandLayout>
  );
};

export const template = {
  component: ActivationReminder,
  subject: "Kom igång — aktivera ditt projekt på 2 minuter",
  displayName: "Activation reminder (24h)",
  previewData: {
    firstName: "Roger",
    ctaUrl: "https://byggliggaren.com/projects",
  },
} satisfies TemplateEntry;

export default ActivationReminder;
