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
    preview="Har era kunder krav på personalliggare? Enkel digital lösning med full integration"
    hideHeader
  >
    <Text style={styles.text}>Hej!</Text>
    <Text style={styles.text}>
      Jag hör av mig till er som redovisningsbyrå, då ni ofta är en viktig
      rådgivare när era kunder har frågor om kraven på{" "}
      <strong style={{ color: BRAND.foreground }}>personalliggare</strong>{" "}
      – något som gäller för företag inom bygg, fordonsservice, restaurang,
      frisör, tvätteri och livsmedelsgrossist.
    </Text>
    <Text style={styles.text}>
      <strong style={{ color: BRAND.foreground }}>Finns det ett behov hos era kunder?</strong>{" "}
      Svara gärna direkt på detta mail med en rad om hur många av era kunder som
      omfattas av kravet i dag – då återkommer jag med ett förslag som passar er
      kundstock.
    </Text>
    <Text style={styles.text}>
      <strong style={{ color: BRAND.foreground }}>Byggliggaren</strong> är den
      enklare och mer prisvärda vägen: personalen checkar in och ut med mobilen
      via en QR-kod, incheckningen finns på över 20 språk och liggaren kan visas
      direkt vid en oanmäld kontroll. Inga kortläsare, ingen bindningstid.
    </Text>
    <Text style={styles.text}>
      För er del är integrationen det viktigaste:{" "}
      <strong style={{ color: BRAND.foreground }}>
        full integration mot redovisningssystem
      </strong>{" "}
      för fakturaunderlag och löneunderlag – arbetade timmar per person och
      projekt går vidare till bokföring och lön utan manuell inmatning. Vi har
      färdiga integrationer mot Fortnox och Bokio.
    </Text>
    <Text style={styles.text}>
      Priset är{" "}
      <strong style={{ color: BRAND.foreground }}>
        299 kr exkl. moms per månad och projekt
      </strong>
      . App och webblösning ingår båda, och allt som behövs för att möta
      lagkraven finns med.
    </Text>
    <Section style={{ margin: "0 0 24px" }}>
      <Button style={styles.button} href={ctaUrl}>
        Se hur Byggliggaren fungerar
      </Button>
    </Section>
    <Text style={styles.text}>
      Hör gärna av er om ni vill att jag visar det på tio minuter, eller om ni
      vill diskutera ett upplägg för era kunder.
    </Text>
    <Text style={styles.smallNote}>
      / Nicholas
      <br />
      Byggliggaren.com
    </Text>
  </BrandLayout>
);

export const template = {
  component: RedovisningsbyraOutreach,
  subject: "Har era kunder krav på personalliggare?",
  displayName: "Utskick – Redovisningsbyrå",
  from: "Nicholas – Byggliggaren <info@byggliggaren.com>",
  previewData: { ctaUrl: TRACKED_URL },
} satisfies TemplateEntry;

export default RedovisningsbyraOutreach;
