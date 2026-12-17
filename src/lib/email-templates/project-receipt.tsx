import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import { ActionButton, SpecTable } from "./_parts";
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
      <Text style={styles.text}>
        Tack för din betalning. {projectName ? `Projektet ${projectName}` : "Ditt projekt"} är aktiverat
        och personalliggaren är klar att användas, både i webbläsaren och i appen.
      </Text>

      <SpecTable
        rows={[
          ["Projekt", projectName],
          ["Adress", projectAddress],
          ["Ort", projectCity],
          ["Period", periodLabel],
          ["Belopp exkl. moms", netLabel],
          ["Moms (25 %)", vatLabel],
        ]}
        total={amountLabel ? ["Totalt betalt", amountLabel] : null}
      />

      <ActionButton href={url}>Hämta kvitto och faktura (PDF)</ActionButton>

      <Text style={styles.validity}>
        {attached ? "Kvittot finns även bifogat som PDF i det här mejlet. " : ""}
        Kvittot finns alltid sparat under Kvitton när du är inloggad. Abonnemanget förnyas automatiskt
        varje månad tills projektet avaktiveras.
      </Text>


      <Text style={styles.smallNote}>
        Har du frågor om kvittot? Svara på det här mejlet så hjälper vi dig.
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
