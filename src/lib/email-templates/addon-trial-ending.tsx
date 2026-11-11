import * as React from "react";
import { Button, Heading, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface AddonTrialEndingProps {
  projectName?: string;
  chargeDate?: string;
  manageUrl?: string;
}

const AddonTrialEnding = ({ projectName, chargeDate, manageUrl }: AddonTrialEndingProps) => {
  const url = manageUrl || `${BRAND.siteUrl}/projekt`;
  return (
    <BrandLayout preview="Din gratis provperiod för Arbetsmiljö & Dokument tar snart slut">
      <Heading style={styles.h1}>Provperioden tar snart slut</Heading>
      <span style={styles.accentBar} />
      <Text style={styles.text}>
        Den gratis provperioden för tillägget Arbetsmiljö &amp; Dokument
        {projectName ? ` i projektet ${projectName}` : ""} tar slut
        {chargeDate ? ` ${chargeDate}` : " om några dagar"}. Då dras första månaden, 149 kr exkl. moms
        (186,25 kr inkl. moms), och därefter samma belopp varje månad.
      </Text>
      <Text style={styles.text}>
        Vill du behålla tillägget behöver du inte göra något. Vill du inte fortsätta kan du säga upp det
        med ett klick under Arbetsmiljö &amp; Dokument i projektet innan dess, så dras inget.
      </Text>
      <Text style={styles.text}>
        Tillägget är ett eget abonnemang. Personalliggaren för projektet fortsätter som vanligt oavsett vad
        du väljer.
      </Text>
      <Section style={{ margin: "0 0 20px" }}>
        <Button href={url} style={styles.button}>Hantera tillägget</Button>
      </Section>
      <Text style={styles.smallNote}>
        Har du frågor är det bara att svara på det här mejlet.
      </Text>
    </BrandLayout>
  );
};

export const template = {
  component: AddonTrialEnding,
  subject: "Provperioden för Arbetsmiljö & Dokument tar snart slut",
  displayName: "Provperiod tillägg tar slut",
  previewData: {
    projectName: "Jula Etapp 6",
    chargeDate: "25 november 2026",
    manageUrl: "https://byggliggaren.com/projects/123/dokument",
  },
} satisfies TemplateEntry;
