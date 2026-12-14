import { OutreachMedia } from "./_outreach-media";
import * as React from "react";
import { Button, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

const TRACKED_URL = `${BRAND.siteUrl}/personalliggare-for/fordonsservice?utm_source=email&utm_medium=outreach&utm_campaign=fordonsservice-personalliggare`;

interface FordonsserviceOutreachProps {
  /** Tracked link to the fordonsservice landing page. */
  ctaUrl?: string;
}

const FordonsserviceOutreach = ({ ctaUrl = TRACKED_URL }: FordonsserviceOutreachProps) => (
  <BrandLayout
    preview="Krav på personalliggare för fordonsservice – så löser ni det enkelt"
    hideHeader
  >
    <Text style={styles.text}>Hej!</Text>
    <Text style={styles.text}>
      Däckskiftarsäsongen närmar sig – den period när flest extrahänder,
      säsongspersonal och inhyrd hjälp rör sig i verkstaden. Det är också då
      Skatteverkets kontroller av personalliggare blir som mest kännbara.
    </Text>
    <Text style={styles.text}>
      Visste du att fordonsservice är en av de branscher som omfattas av kravet
      på personalliggare? Sedan reglerna utökades 2018 gäller det reparation och
      underhåll av motorfordon – bilverkstad, däckservice, rekond, lackering,
      plåtarbeten, bilglas och tvätt.
    </Text>
    <Text style={styles.text}>
      Det innebär att <strong style={{ color: BRAND.foreground }}>
        varje person som är verksam i verkstaden
      </strong>{" "}
      ska registreras i en liggare vid varje arbetsställe – även
      säsongspersonal, lärlingar och inhyrda underentreprenörer som hjälper till
      under däckbytessäsongen.
    </Text>
    <Text style={styles.text}>
      Skatteverket kommer oanmält och vill se liggaren i verkstaden direkt.
      Saknas den, eller stämmer den inte med vem som står vid lyftarna, kan
      kontrollavgift tas ut:{" "}
      <strong style={{ color: BRAND.foreground }}>
        12 500 kr per kontroll plus 2 500 kr
      </strong>{" "}
      för varje person som är verksam men inte dokumenterad.
    </Text>
    <Text style={styles.text}>
      Med <strong style={{ color: BRAND.foreground }}>Byggliggaren</strong>{" "}
      löser ni detta på några minuter. Det är en digital personalliggare som
      uppfyller Skatteverkets krav – mekanikerna checkar in och ut med mobilen
      via en QR-kod vid verkstadsporten, och du får en realtidsvy att visa direkt
      vid en kontroll.
    </Text>
    <Text style={styles.text}>
      Incheckningen finns på{" "}
      <strong style={{ color: BRAND.foreground }}>över 20 språk</strong>, så även
      säsongspersonal och inhyrd hjälp kan checka in rätt från första dagen. Allt
      som behövs för att möta lagkraven finns med.
    </Text>
    <Text style={styles.text}>
      Enkelt och utan bindningstid:{" "}
      <strong style={{ color: BRAND.foreground }}>
        299 kr exkl. moms per månad och projekt
      </strong>
      . App och webblösning ingår båda i priset.
    </Text>
    <OutreachMedia brand="byggliggaren" />
    <Section style={{ margin: "0 0 24px" }}>
      <Button style={styles.button} href={ctaUrl}>
        Läs mer om personalliggare för fordonsservice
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
  component: FordonsserviceOutreach,
  subject: "Krav på personalliggare för fordonsservice – så löser ni det enkelt",
  displayName: "Utskick – Personalliggare fordonsservice",
  from: "Nicholas – Byggliggaren <info@byggliggaren.com>",
  previewData: { ctaUrl: TRACKED_URL },
} satisfies TemplateEntry;

export default FordonsserviceOutreach;
