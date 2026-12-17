import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { RESTAURANT_ORIGIN } from "@/lib/email/restaurant-email-logo";
import { RestaurantButton, RestaurantLayout, RestaurantSpec, rs } from "./_restaurant";
import type { TemplateEntry } from "./registry";

interface Props {
  projectName?: string;
  netLabel?: string;
  vatLabel?: string;
  amountLabel?: string;
  periodLabel?: string;
  receiptUrl?: string;
}

const LoggenPaymentReceipt = ({ projectName, netLabel, vatLabel, amountLabel, periodLabel, receiptUrl }: Props) => (
  <RestaurantLayout preview="Kvitto på din betalning">
    <Heading style={rs.h1}>Tack för din betalning</Heading>
    <Text style={rs.text}>
      Vi har tagit emot betalningen för {projectName ?? "din verksamhet"}. Kvittot finns som PDF nedan.
    </Text>
    <RestaurantSpec
      rows={[
        ["Verksamhet", projectName],
        ["Period", periodLabel],
        ["Belopp exkl. moms", netLabel],
        ["Moms (25 %)", vatLabel],
      ]}
      total={amountLabel ? ["Totalt betalt", amountLabel] : null}
    />
    <RestaurantButton href={receiptUrl || `${RESTAURANT_ORIGIN}/kvitton`}>Hämta kvitto (PDF)</RestaurantButton>
    <Text style={rs.note}>
      Kvittot finns också under Kvitton när du är inloggad. Frågor? Svara på det här mejlet.
    </Text>
  </RestaurantLayout>
);

export const template = {
  component: LoggenPaymentReceipt,
  subject: "Kvitto på din betalning",
  displayName: "restaurangboken.se – kvitto månadsbetalning",
  previewData: { projectName: "Café Linnea", netLabel: "849,00 SEK", vatLabel: "212,25 SEK", amountLabel: "1 061,25 SEK", periodLabel: "2026-11-17 – 2026-12-17" },
} satisfies TemplateEntry;

export default LoggenPaymentReceipt;
