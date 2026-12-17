import * as React from "react";
import { Button, Heading, Section, Text } from "@react-email/components";

import { BRAND, legacyStyles as styles } from "./_brand";
import { LegacyBrandLayout as BrandLayout } from "./_layout-legacy";
import type { TemplateEntry } from "./registry";

interface Props {
  projectName?: string;
  freeUntilLabel?: string;
  priceLabel?: string;
}

const row: React.CSSProperties = { fontSize: "15px", color: BRAND.foreground, lineHeight: 1.6, margin: "0 0 6px" };

const LoggenFreeStart = ({ projectName, freeUntilLabel, priceLabel }: Props) => (
  <BrandLayout preview="Din gratismånad har börjat">
    <Heading style={styles.h1}>Din gratismånad har börjat</Heading>
    <Text style={styles.text}>
      {projectName ? `${projectName} är nu aktiverad` : "Din verksamhet är nu aktiverad"} och
      schema, tiduppföljning och personalliggare är klara att användas. Första månaden är gratis –
      inget har dragits från ditt kort.
    </Text>
    <Section style={{ margin: "0 0 24px" }}>
      {projectName && <Text style={row}>Verksamhet: {projectName}</Text>}
      <Text style={row}>Betalt i dag: 0 kr</Text>
      {freeUntilLabel && <Text style={row}>Gratis till och med: {freeUntilLabel}</Text>}
      {priceLabel && <Text style={row}>Därefter: {priceLabel}</Text>}
    </Section>
    <Section style={{ margin: "0 0 20px" }}>
      <Button href={`${BRAND.siteUrl}/projekt`} style={styles.button}>
        Gå till verksamheten
      </Button>
    </Section>
    <Text style={styles.smallNote}>
      Vill du inte fortsätta kan du avsluta när som helst före {freeUntilLabel ?? "gratisperiodens slut"} utan
      att något dras. Du får ett kvitto via mejl vid varje betalning.
    </Text>
  </BrandLayout>
);

export const template = {
  component: LoggenFreeStart,
  subject: "Din gratismånad har börjat",
  displayName: "restaurangboken.se – gratismånad startad",
  previewData: { projectName: "Café Linnea", freeUntilLabel: "2026-11-17", priceLabel: "849 kr/mån exkl. moms (1 061,25 kr inkl. moms)" },
} satisfies TemplateEntry;

export default LoggenFreeStart;
