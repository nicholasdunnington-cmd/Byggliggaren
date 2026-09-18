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
    preview="Har era kunder frågor om personalliggare? Enkel digital lösning med full integration"
    hideHeader
  >
    <Text style={styles.text}>Hej!</Text>
    <Text style={styles.text}>
      Jag hör av mig till dig då ni som redovisningsbyrå ofta fungerar som en viktig 
      rådgivare för era kunder i frågor som rör administration och lagkrav. 
      Som du säkert har koll på omfattas många branscher – däribland bygg, 
      fordonsservice, restaurang, frisör, tvätteri och livsmedelsgrossister – av 
      kravet på{" "}
      <strong style={{ color: BRAND.foreground }}>personalliggare</strong>.
    </Text>
    <Text style={styles.text}>
      För byggbranschen är det lagkrav på en elektronisk lösning, men även i 
      andra branscher väljer allt fler att gå över till digitala alternativ för 
      att förenkla vardagen och säkra korrekta underlag inför kontrollbesök.
    </Text>
    <Text style={styles.text}>
      <strong style={{ color: BRAND.foreground }}>Finns det ett behov hos era kunder?</strong>{" "}
      Svara gärna direkt på detta mail med en rad om hur många av era kunder som 
      omfattas av kravet idag, så återkommer jag med ett förslag på hur vi kan 
      hjälpa er att hjälpa dem.
    </Text>
    <Text style={styles.text}>
      <strong style={{ color: BRAND.foreground }}>Byggliggaren</strong> är en 
      smidig och prisvärd väg: personalen checkar in och ut med mobilen 
      via en QR-kod (finns på över 20 språk). Inga kortläsare eller 
      startavgifter behövs.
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
      Hör gärna av dig om du vill att jag visar lösningen på tio minuter, eller 
      om ni vill diskutera ett upplägg för just era kunder.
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
  subject: "Har era kunder frågor om personalliggare?",
  displayName: "Utskick – Redovisningsbyrå",
  from: "Nicholas – Byggliggaren <info@byggliggaren.com>",
  previewData: { ctaUrl: TRACKED_URL },
} satisfies TemplateEntry;

export default RedovisningsbyraOutreach;
