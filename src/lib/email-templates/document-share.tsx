import * as React from "react";
import { Button, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface DocumentShareProps {
  projectName?: string;
  authorityLabel?: string;
  shareUrl?: string;
  expiresLabel?: string;
  documentCount?: number;
}

const DocumentShare = ({
  projectName = "Byggprojekt",
  authorityLabel = "Myndighet",
  shareUrl = BRAND.siteUrl,
  expiresLabel = "",
  documentCount = 0,
}: DocumentShareProps) => (
  <BrandLayout preview={`Obligatoriska dokument för ${projectName}`}>
    <Text style={styles.text}>Hej!</Text>
    <Text style={styles.text}>
      Du har fått läsbehörighet till de obligatoriska dokumenten för projektet{" "}
      <strong style={{ color: BRAND.foreground }}>{projectName}</strong> ({authorityLabel}).
    </Text>
    <Text style={styles.text}>
      Länken visar {documentCount} dokument som de såg ut när delningen skapades. Länken är
      endast läsbar{expiresLabel ? ` och giltig till och med ${expiresLabel}` : ""}.
    </Text>
    <Section style={{ margin: "0 0 24px" }}>
      <Button style={styles.button} href={shareUrl}>
        Öppna dokumenten
      </Button>
    </Section>
    <Text style={styles.smallNote}>
      Länken ger ingen åtkomst till projektets administration och kan inte användas för att ladda
      upp eller ändra dokument.
    </Text>
  </BrandLayout>
);

export const template = {
  component: DocumentShare,
  subject: (data: Record<string, any>) =>
    `Obligatoriska dokument – ${data?.projectName || "byggprojekt"}`,
  displayName: "Delning av obligatoriska dokument",
  previewData: {
    projectName: "Kvarteret Björken",
    authorityLabel: "Skatteverket",
    shareUrl: `${BRAND.siteUrl}/kontroll/exempel`,
    expiresLabel: "2026-09-15",
    documentCount: 4,
  },
} satisfies TemplateEntry;

export default DocumentShare;
