import { OutreachMedia } from "./_outreach-media";
import * as React from "react";
import { Button, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

const TRACKED_URL = `${BRAND.siteUrl}/personalliggare-for/fordonsservice/fordonsverkstad?utm_source=email&utm_medium=outreach&utm_campaign=bilverkstad-autoexperten-paminnelse`;

interface BilverkstadReminderProps {
  ctaUrl?: string;
  senderPerson?: "Thomas" | "Nicholas";
}

const BilverkstadReminder = ({ ctaUrl = TRACKED_URL, senderPerson = "Nicholas" }: BilverkstadReminderProps) => (
  <BrandLayout preview="En kort uppföljning om personalliggaren i verkstaden" hideHeader>
    <Text style={styles.text}>Hej igen!</Text>
    <Text style={styles.text}>
      Jag skrev till er för en tid sedan om personalliggaren i verkstaden och ville bara höra av
      mig en gång till, ifall mejlet försvann i inkorgen.
    </Text>
    <Text style={styles.text}>
      Kort sagt: mekanikerna checkar in och ut med mobilen via en QR-kod vid porten, eller på en
      gemensam dator i verkstaden. Liggaren möter Skatteverkets krav och är klar att visa vid en
      oanmäld kontroll. Flera Autoexperten-verkstäder använder redan Byggliggaren.
    </Text>
    <Text style={styles.text}>
      Priset är 299 kr exkl. moms per månad, utan bindningstid. Med koden TESTA20 får ni 20 %
      rabatt första månaden.
    </Text>
    <Text style={styles.text}>Skulle det här vara intressant för er?</Text>
    <OutreachMedia brand="byggliggaren" />
    <Section style={{ margin: "0 0 24px" }}>
      <Button style={styles.button} href={ctaUrl}>
        Läs mer om personalliggare för verkstäder
      </Button>
    </Section>
    <Text style={styles.text}>
      Ett kort svar räcker, även om det är ett nej – då hör jag inte av mig igen.
    </Text>
    <Text style={styles.smallNote}>
      / {senderPerson}
      <br />
      Byggliggaren.com
    </Text>
  </BrandLayout>
);

export const template = {
  component: BilverkstadReminder,
  subject: "Re: Nöjda med er personalliggare i verkstaden?",
  displayName: "Påminnelse – Bilverkstäder (Autoexperten)",
  from: "Nicholas – Byggliggaren <info@byggliggaren.com>",
  previewData: { ctaUrl: TRACKED_URL },
} satisfies TemplateEntry;

export default BilverkstadReminder;
