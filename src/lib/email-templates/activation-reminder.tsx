import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import { ActionButton, Steps } from "./_parts";
import type { TemplateEntry } from "./registry";

interface ActivationReminderProps {
  firstName?: string;
  ctaUrl?: string;
}


const ActivationReminder = ({
  firstName,
  ctaUrl = `${BRAND.siteUrl}/projects`,
}: ActivationReminderProps) => {
  const greeting = firstName ? `Hej ${firstName}!` : "Hej!";
  return (
    <BrandLayout preview="Kom igång med din personalliggare på 2 minuter">
      <Heading style={styles.h1}>Kom igång på 2 minuter</Heading>
      <Text style={styles.text}>{greeting}</Text>
      <Text style={styles.text}>
        Du har skapat ett konto på Byggliggaren – men har inte aktiverat något
        projekt än. Så här kommer du igång:
      </Text>
      <Steps
        items={[
          "Skapa projektet med adress och byggherre.",
          "Aktivera för 299 kr/månad – säg upp när du vill.",
          "Sätt upp QR-koden på bygget – klart för in- och utcheckning.",
        ]}
      />
      <ActionButton href={ctaUrl}>Aktivera mitt projekt</ActionButton>
      <Text style={styles.smallNote}>
        Behöver du hjälp? Svara bara på det här mejlet – vi finns här.
      </Text>
    </BrandLayout>
  );
};

export const template = {
  component: ActivationReminder,
  subject: "Kom igång – aktivera ditt projekt på 2 minuter",
  displayName: "Activation reminder (24h)",
  previewData: {
    firstName: "Roger",
    ctaUrl: "https://byggliggaren.com/projects",
  },
} satisfies TemplateEntry;

export default ActivationReminder;
