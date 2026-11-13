import * as React from "react";
import { Button, Heading, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface MonthlyReceiptProps {
  projectName?: string;
  receiptNumber?: string;
  amountLabel?: string;
  periodLabel?: string;
  receiptUrl?: string;
  attached?: boolean;
}

const MonthlyReceipt = ({ projectName, receiptNumber, amountLabel, periodLabel, receiptUrl, attached }: MonthlyReceiptProps) => {
  const url = receiptUrl || `${BRAND.siteUrl}/kvitton`;
  return (
    <BrandLayout preview="Månadens kvitto från Byggliggaren">
      <Heading style={styles.h1}>Månadens kvitto</Heading>
      <span style={styles.accentBar} />
      <Text style={styles.text}>
        Här är kvittot för månadens förnyelse{projectName ? ` av projektet ${projectName}` : ""}.
        {receiptNumber ? ` Kvittonummer ${receiptNumber}.` : ""}
        {amountLabel ? ` Belopp ${amountLabel} inkl. moms.` : ""}
        {periodLabel ? ` Period ${periodLabel}.` : ""}
        {attached ? " Kvittot finns bifogat som PDF i det här mejlet." : ""}
      </Text>
      <Section style={{ margin: "0 0 20px" }}>
        <Button href={url} style={styles.button}>Ladda ner kvitto (PDF)</Button>
      </Section>
      <Text style={styles.smallNote}>
        Vill du inte få kvittot via mejl varje månad? Stäng av det i projektet under
        Inställningar → Abonnemang. Kvittona finns alltid kvar under Kvitton när du är inloggad.
      </Text>
    </BrandLayout>
  );
};

export const template = {
  component: MonthlyReceipt,
  subject: "Månadens kvitto",
  displayName: "Månadens kvitto (Byggliggaren)",
  previewData: { projectName: "Kv. Björken 12", receiptNumber: "A1042", amountLabel: "373,75 SEK", periodLabel: "2026-10-24 – 2026-11-24" },
} satisfies TemplateEntry;

export default MonthlyReceipt;
