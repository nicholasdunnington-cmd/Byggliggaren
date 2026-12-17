import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import { ActionButton } from "./_parts";
import type { TemplateEntry } from "./registry";
import { addonBillingLabel } from "../construction-addon";

interface AddonTrialEndingProps {
  projectName?: string;
  chargeDate?: string;
  manageUrl?: string;
  grossOre?: number;
}

const AddonTrialEnding = ({ projectName, chargeDate, manageUrl, grossOre }: AddonTrialEndingProps) => {
  const url = manageUrl || `${BRAND.siteUrl}/projekt`;
  return (
    <BrandLayout preview="Din gratis provperiod för Arbetsmiljö & Entreprenaddagbok tar snart slut">
      <Heading style={styles.h1}>Provperioden tar snart slut</Heading>
      <Text style={styles.text}>
        Den gratis provperioden för tillägget Arbetsmiljö &amp; Entreprenaddagbok
        {projectName ? ` i projektet ${projectName}` : ""} tar slut
        {chargeDate ? ` ${chargeDate}` : " om några dagar"}. Därefter debiteras tillägget månadsvis.
        {grossOre != null ? ` ${addonBillingLabel(grossOre)}.` : " Ditt avtalade pris gäller."}
      </Text>
      <Text style={styles.text}>
        Vill du behålla tillägget behöver du inte göra något. Vill du inte fortsätta kan du säga upp det
        med ett klick under Arbetsmiljö &amp; Entreprenaddagbok i projektet innan dess, så dras inget.
      </Text>
      <Text style={styles.text}>
        Tillägget är ett eget abonnemang. Personalliggaren för projektet fortsätter som vanligt oavsett vad
        du väljer.
      </Text>
      <ActionButton href={url}>Hantera tillägget</ActionButton>
      <Text style={styles.smallNote}>
        Har du frågor är det bara att svara på det här mejlet.
      </Text>
    </BrandLayout>
  );
};

export const template = {
  component: AddonTrialEnding,
  subject: "Provperioden för Arbetsmiljö & Entreprenaddagbok tar snart slut",
  displayName: "Provperiod tillägg tar slut",
  previewData: {
    projectName: "Jula Etapp 6",
    chargeDate: "25 november 2026",
    manageUrl: "https://byggliggaren.com/projects/123/dokument",
  },
} satisfies TemplateEntry;
