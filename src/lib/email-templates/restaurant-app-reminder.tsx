import * as React from "react";
import { Button, Heading, Link, Section, Text } from "@react-email/components";

import { RESTAURANGBOKEN_STORE_LINKS } from "@/lib/app-store-links";
import { RESTAURANT_ORIGIN } from "@/lib/email/restaurant-email-logo";
import { RestaurantLayout, rs } from "./_restaurant";
import type { TemplateEntry } from "./registry";

interface Props {
  firstName?: string;
  projectName?: string;
}

const APP_STORE = RESTAURANGBOKEN_STORE_LINKS.appStore ?? RESTAURANT_ORIGIN;
const GOOGLE_PLAY = RESTAURANGBOKEN_STORE_LINKS.googlePlay ?? RESTAURANT_ORIGIN;
const storeButton = { ...rs.button, margin: "0 8px 10px 0", padding: "14px 22px" } as const;
const lead = { fontWeight: 600, color: rs.h2.color } as const;

/** Skickas dagen efter att verksamheten skapats: påminner om appen för mobil och surfplatta. */
const RestaurantAppReminder = ({ firstName, projectName }: Props) => (
  <RestaurantLayout preview="Appen ingår – ladda ner den till mobilen och surfplattan">
    <Heading style={rs.h1}>Ladda ner appen till mobilen och surfplattan</Heading>
    <Text style={rs.text}>
      {firstName ? `Hej ${firstName}!` : "Hej!"}{" "}
      {projectName ? `${projectName} är igång i Restaurangboken.` : "Din verksamhet är igång i Restaurangboken."}{" "}
      Appen ingår och du loggar in med samma uppgifter som på webben.
    </Text>
    <Section style={{ padding: "4px 0 0" }}>
      <Button href={APP_STORE} style={storeButton}>App Store – iPhone och iPad</Button>
    </Section>
    <Section style={{ padding: "0 0 6px" }}>
      <Button href={GOOGLE_PLAY} style={storeButton}>Google Play – Android</Button>
    </Section>
    <Text style={rs.fallback}>
      Fungerar inte knapparna? Kopiera länken:
      <br />
      App Store: <Link href={APP_STORE} style={rs.fallbackLink}>{APP_STORE}</Link>
      <br />
      Google Play: <Link href={GOOGLE_PLAY} style={rs.fallbackLink}>{GOOGLE_PLAY}</Link>
    </Text>
    <Text style={rs.h2}>Så används appen</Text>
    <Text style={rs.text}>
      <span style={lead}>Du som ansvarig</span> ser vem som är på plats och godkänner arbetade tider, var du än är.
    </Text>
    <Text style={rs.text}>
      <span style={lead}>Personalen</span> ser sina tider och tar lediga pass under Mina pass.
    </Text>
    <Text style={rs.text}>
      <span style={lead}>En surfplatta vid personalingången</span> fungerar som gemensam in- och utcheckning.
    </Text>
    <Text style={rs.note}>
      Appen är frivillig för personalen – QR-skylten och surfplattan räcker alltid för den som inte vill
      ladda ner något. Allt fungerar också i webbläsaren på{" "}
      <Link href={`${RESTAURANT_ORIGIN}/projekt`} style={rs.fallbackLink}>restaurangboken.se</Link>.
    </Text>
  </RestaurantLayout>
);

export const template = {
  component: RestaurantAppReminder,
  subject: "Ladda ner Restaurangboken till mobilen och surfplattan",
  displayName: "restaurangboken.se – ladda ner appen (dagen efter start)",
  previewData: { firstName: "Linnea", projectName: "Café Linnea" },
} satisfies TemplateEntry;

export default RestaurantAppReminder;
