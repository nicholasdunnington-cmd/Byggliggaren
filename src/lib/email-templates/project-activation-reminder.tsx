import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import { ActionButton, Steps } from "./_parts";
import type { TemplateEntry } from "./registry";

interface ProjectActivationReminderProps {
  firstName?: string;
  projectName?: string;
  ctaUrl?: string;
}


const ProjectActivationReminder = ({
  firstName,
  projectName,
  ctaUrl = `${BRAND.siteUrl}/projekt`,
}: ProjectActivationReminderProps) => {
  const greeting = firstName ? `Hej ${firstName}!` : "Hej!";
  const projectLabel = projectName ? `"${projectName}"` : "ditt projekt";
  return (
    <BrandLayout preview="Aktivera ditt projekt så medarbetare kan checka in">
      <Heading style={styles.h1}>Aktivera projektet så in- och utcheckning fungerar</Heading>
      <Text style={styles.text}>{greeting}</Text>
      <Text style={styles.text}>
        Du skapade projektet {projectLabel} för ett par dagar sedan – men det
        är inte aktiverat än. Innan projektet är aktiverat kan{" "}
        <strong>medarbetare inte checka in eller ut</strong> via QR-koden, och
        personalliggaren registrerar ingen närvaro.
      </Text>
      <Steps
        items={[
          "Öppna projektet i Byggliggaren.",
          "Aktivera för 299 kr/månad – säg upp när du vill.",
          "Sätt upp QR-koden på bygget – klart för in- och utcheckning.",
        ]}
      />
      <ActionButton href={ctaUrl}>Aktivera projektet</ActionButton>
      <Text style={styles.smallNote}>
        Behöver du hjälp? Svara bara på det här mejlet – vi finns här.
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
