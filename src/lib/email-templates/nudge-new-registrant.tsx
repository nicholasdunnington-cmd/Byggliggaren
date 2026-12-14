import { OutreachMedia } from "./_outreach-media";
import * as React from "react";
import { Button, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface NudgeNewRegistrantProps {
  /** Tracked link to the site. */
  ctaUrl?: string;
}

const TRACKED_URL = `${BRAND.siteUrl}/?utm_source=email&utm_medium=outreach&utm_campaign=ny-registrering`;

const NudgeNewRegistrant = ({ ctaUrl = TRACKED_URL }: NudgeNewRegistrantProps) => (
  <BrandLayout preview="Ni registrerade er nyligen hos Byggliggaren – dags att utmana er personalliggare?" hideHeader>
    <Text style={styles.text}>Hej!</Text>
    <Text style={styles.text}>
      Ni registrerade er nyligen hos Byggliggaren – kul att ni hittade hit!
    </Text>
    <Text style={styles.text}>
      Vårt fokus är
      enkelt: att göra personalliggaren så smidig som möjligt för både företag och personal – i
      webbläsaren eller i appen.
    </Text>
    <Text style={styles.text}>
      Priset är lika enkelt:{" "}
      <strong style={{ color: BRAND.foreground }}>299 kr exkl. moms per månad och projekt.</strong>
    </Text>
    <Text style={styles.text}>
      Är det inte dags att utmana er nuvarande personalliggare? Skapa ert första projekt och testa
      själva.
    </Text>
    <OutreachMedia brand="byggliggaren" />
    <Section style={{ margin: "0 0 24px" }}>
      <Button style={styles.button} href={ctaUrl}>
        Kom igång på Byggliggaren.com
      </Button>
    </Section>
    <Text style={styles.smallNote}>
      / Nicholas
      <br />
      Byggliggaren.com
    </Text>
  </BrandLayout>
);

export const template = {
  component: NudgeNewRegistrant,
  subject: "Ni registrerade er nyligen – dags att utmana er personalliggare?",
  displayName: "Utskick – Ny registrering utan projekt",
  from: "Nicholas – Byggliggaren <info@byggliggaren.com>",
  previewData: { ctaUrl: TRACKED_URL },
} satisfies TemplateEntry;

export default NudgeNewRegistrant;
