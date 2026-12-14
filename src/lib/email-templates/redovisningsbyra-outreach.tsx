import { OutreachMedia } from "./_outreach-media";
import * as React from "react";
import { Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

const TRACKED_URL = `${BRAND.siteUrl}/elektronisk-personalliggare?utm_source=email&utm_medium=outreach&utm_campaign=redovisningsbyra-personalliggare`;

/** Standard web-safe stack so the mail renders like a normal Outlook/Gmail message. */
const MAIL_FONT = "Arial, 'Helvetica Neue', Helvetica, sans-serif";

const text = { ...styles.text, fontFamily: MAIL_FONT, margin: "0 0 18px" } as const;
const signature = { ...styles.smallNote, fontFamily: MAIL_FONT } as const;

interface RedovisningsbyraOutreachProps {
  /** Tracked link to the landing page. */
  ctaUrl?: string;
}

const RedovisningsbyraOutreach = ({ ctaUrl = TRACKED_URL }: RedovisningsbyraOutreachProps) => (
  <BrandLayout
    preview="Ett enklare alternativ för vissa av era kunder?"
    hideHeader
    fontFamily={MAIL_FONT}
    footerHref={ctaUrl}
    footerBold={false}
  >
    <Text style={text}>Hej!</Text>
    <Text style={text}>
      Jag heter Nicholas och driver Byggliggaren. Jag kontaktar er för att
      många av era kunder har krav på sig att föra personalliggare, och att
      majoriteten av lösningarna på marknaden är betydligt krångligare och
      dyrare än vad behovet motiverar.
    </Text>
    <Text style={text}>
      Det vi vill erbjuda er är därför ett enklare och prisvärt alternativ:
      personalen checkar in och ut med mobilen via en QR-kod, utan kortläsare
      eller startavgift, för 299 kr per månad och projekt innan moms. Incheckningen
      finns på över 20 språk och liggaren visas direkt vid en oanmäld kontroll.
      Inom bygg ska liggaren vara elektronisk, och för restaurang, frisör,
      fordonsservice, tvätteri och livsmedelsgrossist finns krav på
      personalliggare utan samma krav på elektronisk lösning.
    </Text>
    <Text style={text}>
      För en redovisningsbyrå är nog kopplingen till redovisningssystemet det
      mest intressanta. Arbetade timmar per person och projekt går vidare till
      bokföring och lön utan manuell inmatning, och vi har färdiga kopplingar
      mot både Fortnox och Bokio.
    </Text>
    <Text style={text}>
      Ser du något behov bland era kunder, och kan vi vara ett enklare
      alternativ för några av dem?
    </Text>
    <OutreachMedia brand="byggliggaren" />
    <Section>
      <Text style={signature}>
        Bästa hälsningar,
        <br />
        Nicholas
        <br />
        Byggliggaren.com
      </Text>
    </Section>
  </BrandLayout>
);

export const template = {
  component: RedovisningsbyraOutreach,
  subject: "Kan vi vara ett enklare alternativ för några av era kunder?",
  displayName: "Utskick – Redovisningsbyrå",
  from: "Nicholas – Byggliggaren <info@byggliggaren.com>",
  previewData: { ctaUrl: TRACKED_URL },
} satisfies TemplateEntry;

export default RedovisningsbyraOutreach;
