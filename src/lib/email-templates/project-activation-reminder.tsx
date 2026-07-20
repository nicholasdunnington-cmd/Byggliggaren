import * as React from "react";
import { Button, Heading, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface ProjectActivationReminderProps {
  firstName?: string;
  projectName?: string;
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

const ProjectActivationReminder = ({
  firstName,
  projectName,
  ctaUrl = `${BRAND.siteUrl}/projekt`,
}: ProjectActivationReminderProps) => {
  const greeting = firstName ? `Hej ${firstName}!` : "Hej!";
  const projectLabel = projectName ? `"${projectName}"` : "ditt projekt";
  return (
    <BrandLayout preview="Aktivera ditt projekt så medarbetare kan checka in">
      <Heading style={styles.h1}>Aktivera projektet så in- och utcheckning fungerar 🔓</Heading>
      <Text style={styles.text}>{greeting}</Text>
      <Text style={styles.text}>
        Du skapade projektet {projectLabel} för ett par dagar sedan — men det
        är inte aktiverat än. Innan projektet är aktiverat kan{" "}
        <strong>medarbetare inte checka in eller ut</strong> via QR-koden, och
        personalliggaren registrerar ingen närvaro.
      </Text>
      <Section style={{ margin: "0 0 24px" }}>
        <Text style={stepRow}>
          <span style={stepNum}>1</span> Öppna projektet i Byggliggaren.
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
          Aktivera projektet
        </Button>
      </Section>
      <Text style={styles.smallNote}>
        Behöver du hjälp? Svara bara på det här mejlet — vi finns här.
      </Text>
    </BrandLayout>
  );
};

export const template = {
  component: ProjectActivationReminder,
  subject: "Aktivera ditt projekt så medarbetare kan checka in",
  displayName: "Project activation reminder (48h)",
  previewData: {
    firstName: "Roger",
    projectName: "Kv. Björken 12",
    ctaUrl: "https://byggliggaren.com/projekt",
  },
} satisfies TemplateEntry;

export default ProjectActivationReminder;
