import * as React from "react";
import { Button, Heading, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface PaymentFailedProps {
  firstName?: string;
  projectName?: string;
  amountLabel?: string;
  updateUrl?: string;
}

const PaymentFailedEmail = ({
  firstName,
  projectName,
  amountLabel = "311,25 kr inkl. moms",
  updateUrl = `${BRAND.siteUrl}/projekt`,
}: PaymentFailedProps) => {
  const greeting = firstName ? `Hej ${firstName}!` : "Hej!";
  const projectLabel = projectName ? `"${projectName}"` : "ditt projekt";

  return (
    <BrandLayout preview={`Kortbetalningen för ${projectLabel} gick inte igenom`}>
      <span style={styles.accentBar} />
      <Heading style={styles.h1}>
        Betalningen <span style={styles.highlight}>gick inte igenom</span>
      </Heading>
      <Text style={styles.text}>{greeting}</Text>
      <Text style={styles.text}>
        Vi försökte förnya månadsprenumerationen för personalliggaren{" "}
        {projectLabel} på {amountLabel}, men banken nekade kortet. Det brukar
        bero på att kortet har gått ut, saknar täckning eller är spärrat för
        återkommande betalningar.
      </Text>
      <Text style={styles.text}>
        Uppdatera kortuppgifterna så dras beloppet automatiskt och projektet
        fortsätter som vanligt.
      </Text>
      <Button style={styles.button} href={updateUrl}>
        Uppdatera kortuppgifter
      </Button>
      <Text style={styles.smallNote}>
        Har du redan bytt kort kan du bortse från det här mejlet. Frågor? Svara
        bara på mejlet – vi hjälper dig.
      </Text>
    </BrandLayout>
  );
};

export const template = {
  component: PaymentFailedEmail,
  subject: (data: Record<string, any>) =>
    data?.projectName
      ? `Betalningen för "${data.projectName}" gick inte igenom`
      : "Betalningen för din personalliggare gick inte igenom",
  displayName: "Betalning misslyckades",
  previewData: {
    firstName: "Anders",
    projectName: "Jula Etapp 6",
    amountLabel: "311,25 kr inkl. moms",
    updateUrl: "https://byggliggaren.com/projekt",
  },
} satisfies TemplateEntry;

export default PaymentFailedEmail;
