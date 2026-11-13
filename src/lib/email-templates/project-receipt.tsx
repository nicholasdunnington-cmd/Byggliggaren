import * as React from "react";
import { Button, Heading, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface ProjectReceiptProps {
  projectName?: string;
  projectAddress?: string;
  projectCity?: string;
  amountLabel?: string;
  vatLabel?: string;
  netLabel?: string;
  periodLabel?: string;
  receiptUrl?: string;
  attached?: boolean;
}

const row: React.CSSProperties = {
  fontSize: "15px",
  color: BRAND.foreground,
  lineHeight: 1.6,
  margin: "0 0 6px",
};

const ProjectReceipt = ({
  projectName,
  projectAddress,
  projectCity,
  amountLabel,
  vatLabel,
  netLabel,
  periodLabel,
  receiptUrl,
  attached,
}: ProjectReceiptProps) => {
  const url = receiptUrl || `${BRAND.siteUrl}/kvitton`;
  return (
    <BrandLayout preview="Bekräftelse och kvitto på aktiverat projekt">
      <Heading style={styles.h1}>Ditt projekt är aktiverat</Heading>
      <span style={styles.accentBar} />
      <Text style={styles.text}>
        Tack för din betalning! {projectName ? `Projektet ${projectName}` : "Ditt projekt"} är nu
        aktiverat och personalliggaren är klar att användas – både i webbläsaren och i appen.
      </Text>

      <Section style={{ margin: "0 0 24px" }}>
        {projectName && <Text style={row}><strong>Projekt:</strong> {projectName}</Text>}
        {projectAddress && <Text style={row}><strong>Adress:</strong> {projectAddress}</Text>}
        {projectCity && <Text style={row}><strong>Ort:</strong> {projectCity}</Text>}
        {netLabel && <Text style={row}><strong>Belopp exkl. moms:</strong> {netLabel}</Text>}
        {vatLabel && <Text style={row}><strong>Moms (25 %):</strong> {vatLabel}</Text>}
        {amountLabel && <Text style={row}><strong>Totalt betalt:</strong> {amountLabel}</Text>}
        {periodLabel && <Text style={row}><strong>Period:</strong> {periodLabel}</Text>}
      </Section>

      <Section style={{ margin: "0 0 20px" }}>
        <Button href={url} style={styles.button}>
          Hämta kvitto och faktura (PDF)
        </Button>
      </Section>

      <Text style={styles.validity}>
        {attached ? "Kvittot finns även bifogat som PDF i det här mejlet. " : ""}
        Knappen ovan laddar ner fakturan/kvittot som PDF direkt. Den finns också alltid sparad under
        Kvitton när du är inloggad. Prenumerationen förnyas automatiskt varje månad tills projektet
        avaktiveras.
      </Text>


      <Text style={styles.smallNote}>
        Har du frågor om fakturan? Svara på det här mailet och vi hjälper dig.
      </Text>
    </BrandLayout>
  );
};

export const template = {
  component: ProjectReceipt,
  subject: "Bekräftelse och kvitto på aktiverat projekt",
  displayName: "Bekräftelse och kvitto (aktiverat projekt)",
  previewData: {
    projectName: "Kv. Björken 12",
    projectAddress: "Storgatan 1",
    projectCity: "Falun",
    netLabel: "299,00 SEK",
    vatLabel: "62,25 SEK",
    amountLabel: "373,75 SEK",
    periodLabel: "2026-08-20 – 2026-09-20",
  },
} satisfies TemplateEntry;

export default ProjectReceipt;
