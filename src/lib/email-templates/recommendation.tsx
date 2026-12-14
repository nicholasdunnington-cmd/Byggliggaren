import { OutreachMedia } from "./_outreach-media";
import * as React from "react";
import { Button, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface RecommendationProps {
  senderName?: string;
  ctaUrl?: string;
}

const Recommendation = ({
  senderName = "En kollega",
  ctaUrl = BRAND.siteUrl,
}: RecommendationProps) => (
  <BrandLayout preview={`${senderName} rekommenderar Byggliggaren – digital personalliggare`}>
    <Text style={styles.text}>Hej!</Text>
    <Text style={styles.text}>
      {senderName} använder Byggliggaren för sin personalliggare på bygget och tänkte att det
      kan vara något för dig också.
    </Text>
    <Text style={styles.text}>
      Byggliggaren är en digital personalliggare som uppfyller Skatteverkets krav – incheckning
      med QR-kod, fungerar i webbläsaren och som app.{" "}
      <strong style={{ color: BRAND.foreground }}>299 kr exkl. moms per månad och projekt</strong>,
      ingen bindningstid.
    </Text>
    <OutreachMedia brand="byggliggaren" />
    <Section style={{ margin: "0 0 24px" }}>
      <Button style={styles.button} href={ctaUrl}>
        Läs mer på Byggliggaren.com
      </Button>
    </Section>
    <Text style={styles.smallNote}>
      Du får detta mail eftersom {senderName} valde att rekommendera Byggliggaren till dig.
    </Text>
  </BrandLayout>
);

export const template = {
  component: Recommendation,
  subject: (data: Record<string, any>) =>
    `${data?.senderName || "En kollega"} rekommenderar Byggliggaren`,
  displayName: "Rekommendation från kund",
  previewData: { senderName: "Anna Andersson", ctaUrl: BRAND.siteUrl },
} satisfies TemplateEntry;

export default Recommendation;
