import * as React from "react";
import { Button, Heading, Section, Text } from "@react-email/components";

import { BRAND, legacyStyles as styles } from "./_brand";
import { LegacyBrandLayout as BrandLayout } from "./_layout-legacy";
import type { TemplateEntry } from "./registry";

interface Props {
  projectName?: string;
  netLabel?: string;
  vatLabel?: string;
  amountLabel?: string;
  periodLabel?: string;
  receiptUrl?: string;
}

const row: React.CSSProperties = { fontSize: "15px", color: BRAND.foreground, lineHeight: 1.6, margin: "0 0 6px" };

const LoggenPaymentReceipt = ({ projectName, netLabel, vatLabel, amountLabel, periodLabel, receiptUrl }: Props) => (
  <BrandLayout preview="Kvitto på din betalning">
    <Heading style={styles.h1}>Tack för din betalning</Heading>
    <Text style={styles.text}>
      Vi har tagit emot betalningen för {projectName ?? "din verksamhet"}. Kvittot finns som PDF nedan.
    </Text>
    <Section style={{ margin: "0 0 24px" }}>
      {projectName && <Text style={row}>Verksamhet: {projectName}</Text>}
      {netLabel && <Text style={row}>Belopp exkl. moms: {netLabel}</Text>}
      {vatLabel && <Text style={row}>Moms (25 %): {vatLabel}</Text>}
      {amountLabel && <Text style={row}>Totalt betalt: {amountLabel}</Text>}
      {periodLabel && <Text style={row}>Period: {periodLabel}</Text>}
    </Section>
    <Section style={{ margin: "0 0 20px" }}>
      <Button href={receiptUrl || `${BRAND.siteUrl}/kvitton`} style={styles.button}>
        Hämta kvitto (PDF)
      </Button>
    </Section>
    <Text style={styles.smallNote}>
      Kvittot finns också under Kvitton när du är inloggad. Frågor? Svara på det här mejlet.
    </Text>
  </BrandLayout>
);

export const template = {
  component: LoggenPaymentReceipt,
  subject: "Kvitto på din betalning",
  displayName: "restaurangboken.se – kvitto månadsbetalning",
  previewData: { projectName: "Café Linnea", netLabel: "849,00 SEK", vatLabel: "212,25 SEK", amountLabel: "1 061,25 SEK", periodLabel: "2026-11-17 – 2026-12-17" },
} satisfies TemplateEntry;

export default LoggenPaymentReceipt;
