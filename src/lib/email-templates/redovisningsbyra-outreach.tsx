import * as React from "react";
import { Button, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

const TRACKED_URL = `${BRAND.siteUrl}/elektronisk-personalliggare?utm_source=email&utm_medium=outreach&utm_campaign=redovisningsbyra-personalliggare`;

interface RedovisningsbyraOutreachProps {
  /** Tracked link to the landing page. */
  ctaUrl?: string;
}

const RedovisningsbyraOutreach = ({ ctaUrl = TRACKED_URL }: RedovisningsbyraOutreachProps) => (
  <BrandLayout
    preview="Har någon av era kunder behov av en enklare personalliggare?"
    hideHeader
  >
    <Text style={styles.text}>Hej!</Text>
    <Text style={styles.text}>
      Jag heter Nicholas och driver{" "}
      <strong style={{ color: BRAND.foreground }}>Byggliggaren</strong>. Jag hör
      av mig eftersom ni som redovisningsbyrå hjälper företagare att förstå och
      hantera de krav som gäller i deras verksamhet – ibland redan när ett nytt
      uppdrag eller en ny verksamhet planeras.
    </Text>
    <Text style={styles.text}>
      Inom bygg ska personalliggaren vara elektronisk. Krav på personalliggare
      finns även inom fordonsservice, restaurang, kropps- och skönhetsvård,
      tvätteri samt partihandel med livsmedel och tobak. Där finns inte samma
      uttryckliga krav på en elektronisk lösning, men många väljer en digital
      tjänst för att förenkla hanteringen.
    </Text>
    <Text style={styles.text}>
      Där kommer Byggliggaren in som ett enkelt och prisvärt alternativ.
      Personalen checkar in och ut med mobilen via en QR-kod, incheckningen finns
      på över 20 språk och liggaren kan visas direkt vid en oanmäld kontroll.
    </Text>
    <Text style={styles.text}>
      Inga kortläsare eller startavgifter behövs.
    </Text>
    <Text style={styles.text}>
      För er del är integrationen det viktigaste:{" "}
      <strong style={{ color: BRAND.foreground }}>
        full integration mot redovisningssystem
      </strong>{" "}
      för faktura- och löneunderlag. Arbetade timmar per person och projekt går 
      vidare till bokföring och lön utan manuell inmatning. Vi har färdiga 
      kopplingar mot både Fortnox och Bokio.
    </Text>
    <Text style={styles.text}>
      Priset är{" "}
      <strong style={{ color: BRAND.foreground }}>
        299 kr exkl. moms per månad och projekt
      </strong>
      . App och webblösning ingår, och allt som behövs för att möta 
      lagkraven finns på plats.
    </Text>
    <Section style={{ margin: "0 0 24px" }}>
      <Button style={styles.button} href={ctaUrl}>
        Se hur Byggliggaren fungerar
      </Button>
    </Section>
    <Text style={styles.text}>
      <strong style={{ color: BRAND.foreground }}>
        Tror du att någon av era kunder skulle ha nytta av en enklare
        personalliggare?
      </strong>{" "}
      Svara gärna direkt på mailet, även om det bara är ett kort ja. Då berättar
      jag gärna mer eller visar tjänsten på tio minuter – helt förutsättningslöst.
    </Text>
    <Text style={styles.smallNote}>
      Bästa hälsningar,
      <br />
      Nicholas
      <br />
      Byggliggaren.com
    </Text>
  </BrandLayout>
);

export const template = {
  component: RedovisningsbyraOutreach,
  subject: "Har någon av era kunder behov av en enklare personalliggare?",
  displayName: "Utskick – Redovisningsbyrå",
  from: "Nicholas – Byggliggaren <info@byggliggaren.com>",
  previewData: { ctaUrl: TRACKED_URL },
} satisfies TemplateEntry;

export default RedovisningsbyraOutreach;
