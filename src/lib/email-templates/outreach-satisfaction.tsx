import { OutreachMedia } from "./_outreach-media";
import * as React from "react";
import { Button, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface OutreachSatisfactionProps {
  /** Tracked link to the site (utm params let you see the visit in besöksstatistiken). */
  ctaUrl?: string;
}

const TRACKED_URL = `${BRAND.siteUrl}/?utm_source=email&utm_medium=outreach&utm_campaign=nojda-personalliggare`;

const OutreachSatisfaction = ({ ctaUrl = TRACKED_URL }: OutreachSatisfactionProps) => (
  <BrandLayout preview="Är ni nöjda med er nuvarande digitala personalliggare?" hideHeader>
    <Text style={styles.text}>Hej!</Text>
    <Text style={styles.text}>
      Är ni nöjda med er nuvarande digitala personalliggare för bygg?
    </Text>
    <Text style={styles.text}>
      På Byggliggaren.com har vi idag drygt 230 kunder som använder vår tjänst, med väldigt bra
      feedback. Vårt mål är enkelt – att göra personalliggaren så smidig som möjligt och minska
      komplexiteten för både företag och personal.
    </Text>
    <Text style={styles.text}>
      Och priset är enkelt: <strong style={{ color: BRAND.foreground }}>299 kr exkl. moms per månad.</strong>
    </Text>
    <Text style={styles.text}>
      Nyfikna? Kika gärna in på{" "}
      <a href={ctaUrl} style={styles.link}>
        Byggliggaren.com
      </a>{" "}
      och utmana er nuvarande lösning.
    </Text>
    <OutreachMedia brand="byggliggaren" />
    <Section style={{ margin: "0 0 24px" }}>
      <Button style={styles.button} href={ctaUrl}>
        Besök Byggliggaren.com
      </Button>
    </Section>
    <Text style={styles.text}>Välkomna!</Text>
    <Text style={styles.smallNote}>
      / Nicholas
      <br />
      Byggliggaren.com
    </Text>
  </BrandLayout>
);

export const template = {
  component: OutreachSatisfaction,
  subject: "Nöjda med er personalliggare?",
  displayName: "Utskick – Nöjda med er personalliggare?",
  from: "Nicholas – Byggliggaren <info@byggliggaren.com>",
  previewData: { ctaUrl: TRACKED_URL },
} satisfies TemplateEntry;

export default OutreachSatisfaction;
