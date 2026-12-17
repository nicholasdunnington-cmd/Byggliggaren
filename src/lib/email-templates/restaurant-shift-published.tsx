import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { RESTAURANT_ORIGIN } from "@/lib/email/restaurant-email-logo";
import { RestaurantButton, RestaurantLayout, RestaurantSpec, rs } from "./_restaurant";
import type { TemplateEntry } from "./registry";

interface Props { employeeName?: string; projectName?: string; date?: string; start?: string; end?: string; }

const Email = ({ employeeName, projectName, date, start, end }: Props) => (
  <RestaurantLayout preview="Ditt arbetspass har publicerats">
    <Heading style={rs.h1}>Ditt arbetspass har publicerats</Heading>
    <Text style={rs.text}>
      Hej{employeeName ? ` ${employeeName}` : ""}! Ett arbetspass för dig har publicerats{projectName ? ` på ${projectName}` : ""}.
    </Text>
    <RestaurantSpec
      rows={[
        ["Arbetsplats", projectName],
        ["Datum", date],
        ["Tid", start && end ? `${start}–${end}` : start],
      ]}
    />
    <RestaurantButton href={`${RESTAURANT_ORIGIN}/mina-pass`}>Se dina pass</RestaurantButton>
  </RestaurantLayout>
);

export const template = {
  component: Email,
  subject: "Ditt arbetspass har publicerats – Restaurangboken",
  displayName: "Restaurangboken – publicerat arbetspass",
  from: "Restaurangboken <noreply@byggliggaren.com>",
  previewData: { employeeName: "Alex", projectName: "Café Linnea", date: "2026-10-20", start: "08:00", end: "16:00" },
} satisfies TemplateEntry;
