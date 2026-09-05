import * as React from "react";
import { Button, Heading, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface PaymentFailedFinalProps {
  firstName?: string;
  projectName?: string;
  amountLabel?: string;
  updateUrl?: string;
}

const PaymentFailedFinalEmail = ({
  firstName,
  projectName,
  amountLabel = "311,25 kr inkl. moms",
  updateUrl = `${BRAND.siteUrl}/projekt`,
}: PaymentFailedFinalProps) => {
  const greeting = firstName ? `Hej ${firstName}!` : "Hej!";
  const projectLabel = projectName ? `"${projectName}"` : "ditt projekt";

  return (
    <BrandLayout preview={`Sista påminnelsen – betalningen för ${projectLabel}`}>
      <span style={styles.accentBar} />
      <Heading style={styles.h1}>
        Sista <span style={styles.highlight}>påminnelsen</span>
      </Heading>
      <Text style={styles.text}>{greeting}</Text>
      <Text style={styles.text}>
        Betalningen för personalliggaren {projectLabel} på {amountLabel} har
        fortfarande inte kunnat dras. För att projektet ska hållas aktivt behöver
        betalningen genomföras nu.
      </Text>
      <Text style={styles.text}>
        Om betalningen inte går igenom pausas projektet. Ingen kan då checka in
        eller ut, men all historik finns kvar och kan hämtas ut, till exempel
        filen till Skatteverket. Vid en senare återaktivering gäller det
        ordinarie månadspriset som står på hemsidan.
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
  component: PaymentFailedFinalEmail,
  subject: (data: Record<string, any>) =>
    data?.projectName
      ? `Sista påminnelsen: betalningen för "${data.projectName}"`
      : "Sista påminnelsen: betalningen för din personalliggare",
  displayName: "Betalning misslyckades – sista påminnelsen",
  previewData: {
    firstName: "Anders",
    projectName: "Jula Etapp 6",
    amountLabel: "311,25 kr inkl. moms",
    updateUrl: "https://byggliggaren.com/projekt",
  },
} satisfies TemplateEntry;

export default PaymentFailedFinalEmail;
