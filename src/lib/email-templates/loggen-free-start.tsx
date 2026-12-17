import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { RESTAURANT_ORIGIN } from "@/lib/email/restaurant-email-logo";
import { RestaurantButton, RestaurantLayout, RestaurantSpec, RestaurantSteps, rs } from "./_restaurant";
import type { TemplateEntry } from "./registry";

interface Props {
  projectName?: string;
  freeUntilLabel?: string;
  priceLabel?: string;
}

const LoggenFreeStart = ({ projectName, freeUntilLabel, priceLabel }: Props) => (
  <RestaurantLayout preview="Din gratismånad har börjat">
    <Heading style={rs.h1}>Din gratismånad har börjat</Heading>
    <Text style={rs.text}>
      {projectName ? `${projectName} är nu aktiverad` : "Din verksamhet är nu aktiverad"} och
      schema, tiduppföljning och personalliggare är klara att användas. Första månaden är gratis –
      inget har dragits från ditt kort.
    </Text>
    <RestaurantSpec
      rows={[
        ["Verksamhet", projectName],
        ["Gratis till och med", freeUntilLabel],
        ["Därefter", priceLabel],
      ]}
      total={["Betalt i dag", "0 kr"]}
    />
    <Text style={rs.h2}>Kom igång i tre steg</Text>
    <RestaurantSteps
      items={[
        "Lägg till din personal.",
        "Lägg upp schemat – personalen ser sina pass under Mina pass.",
        "Välj hur personalen checkar in: egen mobil, gemensam surfplatta eller båda.",
      ]}
    />
    <RestaurantButton href={`${RESTAURANT_ORIGIN}/projekt`}>Gå till verksamheten</RestaurantButton>
    <Text style={rs.note}>
      Vill du inte fortsätta kan du avsluta när som helst före {freeUntilLabel ?? "gratisperiodens slut"} utan
      att något dras. Du får ett kvitto via mejl vid varje betalning.
    </Text>
  </RestaurantLayout>
);

export const template = {
  component: LoggenFreeStart,
  subject: "Din gratismånad har börjat",
  displayName: "restaurangboken.se – gratismånad startad",
  previewData: { projectName: "Café Linnea", freeUntilLabel: "2026-11-17", priceLabel: "849 kr/mån exkl. moms (1 061,25 kr inkl. moms)" },
} satisfies TemplateEntry;

export default LoggenFreeStart;
