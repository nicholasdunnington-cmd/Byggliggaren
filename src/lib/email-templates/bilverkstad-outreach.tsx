import { OutreachMedia } from "./_outreach-media";
import * as React from "react";
import { Button, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

const TRACKED_URL = `${BRAND.siteUrl}/personalliggare-for/fordonsservice/fordonsverkstad?utm_source=email&utm_medium=outreach&utm_campaign=bilverkstad-autoexperten`;

interface BilverkstadOutreachProps {
  ctaUrl?: string;
}

const BilverkstadOutreach = ({ ctaUrl = TRACKED_URL }: BilverkstadOutreachProps) => (
  <BrandLayout preview="Är ni nöjda med er personalliggare i verkstaden?" hideHeader>
    <Text style={styles.text}>Hej!</Text>
    <Text style={styles.text}>Är ni nöjda med er nuvarande personalliggare i verkstaden?</Text>
    <Text style={styles.text}>
      Bilverkstäder omfattas av Skatteverkets krav på personalliggare, och vid en oanmäld kontroll
      ska liggaren stämma med vem som står i verkstaden. Vi har gjort det så enkelt som möjligt:
      mekanikerna checkar in och ut med mobilen via en QR-kod vid porten. Ni kan också ha
      personalliggaren direkt på en gemensam dator i verkstaden, så att alla enkelt kan checka in
      och ut där.
    </Text>
    <Text style={styles.text}>
      Flera verkstäder inom Autoexperten använder redan Byggliggaren, och vi får väldigt bra
      feedback. Priset är 299 kr exkl. moms per månad, utan bindningstid.
    </Text>
    <Text style={styles.text}>
      Vill ni testa? Med koden TESTA20 får ni 20 % rabatt första månaden.
    </Text>
    <OutreachMedia brand="byggliggaren" />
    <Section style={{ margin: "0 0 24px" }}>
      <Button style={styles.button} href={ctaUrl}>
        Läs mer om personalliggare för verkstäder
      </Button>
    </Section>
    <Text style={styles.text}>Hur sköter ni liggaren idag?</Text>
    <Text style={styles.smallNote}>
      / Nicholas
      <br />
      Byggliggaren.com
    </Text>
  </BrandLayout>
);

export const template = {
  component: BilverkstadOutreach,
  subject: "Nöjda med er personalliggare i verkstaden?",
  displayName: "Utskick – Bilverkstäder (Autoexperten)",
  from: "Nicholas – Byggliggaren <info@byggliggaren.com>",
  previewData: { ctaUrl: TRACKED_URL },
} satisfies TemplateEntry;

export default BilverkstadOutreach;
