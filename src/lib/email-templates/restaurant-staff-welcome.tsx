import * as React from "react";
import { Button, Heading, Link, Section, Text } from "@react-email/components";

import { RESTAURANGBOKEN_STORE_LINKS } from "@/lib/app-store-links";
import { RESTAURANT_ORIGIN } from "@/lib/email/restaurant-email-logo";
import { RestaurantLayout, RestaurantSteps, rs } from "./_restaurant";
import type { TemplateEntry } from "./registry";

interface Props {
  firstName?: string;
  projectName?: string;
  email?: string;
}

const APP_STORE = RESTAURANGBOKEN_STORE_LINKS.appStore ?? RESTAURANT_ORIGIN;
const GOOGLE_PLAY = RESTAURANGBOKEN_STORE_LINKS.googlePlay ?? RESTAURANT_ORIGIN;
const MY_SHIFTS = `${RESTAURANT_ORIGIN}/mina-pass`;
const storeButton = { ...rs.button, margin: "0 8px 10px 0", padding: "14px 22px" } as const;

/** Skickas en gång när en ansvarig lägger till en medarbetare med e-postadress under Personal. */
const RestaurantStaffWelcome = ({ firstName, projectName, email }: Props) => (
  <RestaurantLayout preview={projectName ? `Du är tillagd som personal på ${projectName}` : "Du är tillagd som personal"}>
    <Heading style={rs.h1}>{projectName ? `Välkommen till ${projectName}` : "Välkommen"}</Heading>
    <Text style={rs.text}>
      {firstName ? `Hej ${firstName}!` : "Hej!"}{" "}
      {projectName ? `${projectName} använder` : "Din arbetsplats använder"} Restaurangboken för schema och
      stämpling. Du är nu tillagd som personal och kommer igång så här:
    </Text>
    <RestaurantSteps
      items={[
        "Ladda ner appen Restaurangboken till din mobil.",
        email ? `Logga in med den här e-postadressen: ${email}` : "Logga in med e-postadressen som det här mejlet kom till.",
        "Öppna Mina pass – där ser du ditt schema, tar lediga pass och följer dina arbetade timmar.",
      ]}
    />
    <Section style={{ padding: "4px 0 0" }}>
      <Button href={APP_STORE} style={storeButton}>App Store – iPhone</Button>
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
    <Text style={rs.note}>
      Appen är frivillig. Samma sak finns i webbläsaren på{" "}
      <Link href={MY_SHIFTS} style={rs.fallbackLink}>restaurangboken.se/mina-pass</Link>. Känner du inte igen
      arbetsplatsen kan du bortse från mejlet.
    </Text>
  </RestaurantLayout>
);

export const template = {
  component: RestaurantStaffWelcome,
  subject: (data: Record<string, any>) =>
    data["projectName"] ? `Välkommen till ${data["projectName"]} – kom igång med Restaurangboken` : "Välkommen – kom igång med Restaurangboken",
  displayName: "Restaurangboken – välkomstmejl till ny personal",
  from: "Restaurangboken <noreply@byggliggaren.com>",
  previewData: { firstName: "Alex", projectName: "Café Linnea", email: "alex@example.se" },
} satisfies TemplateEntry;

export default RestaurantStaffWelcome;
