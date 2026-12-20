import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { EK_MAIL_FROM_NAME } from "@/lib/email/entreprenadkoll-mail";
import { approvalHeading, type EkApprovalNotice } from "@/lib/ek-approval-notice";
import { SpecTable } from "./_parts";
import { EkMailButton, EkMailLayout, es as s } from "./_entreprenadkoll";
import type { TemplateEntry } from "./registry";

/** Till hantverkaren när kunden har lämnat sitt klartecken, i Entreprenadkolls egen utformning. */
const Email = ({ kind = "avtal", customerName = "", address = "", price = "", jobUrl = "https://entreprenadkoll.se/jobb" }: Partial<EkApprovalNotice>) => {
  const heading = approvalHeading({ kind, customerName });
  return <EkMailLayout preview={`${heading}${address ? ` – ${address}` : ""}`}>
    <Heading style={s.h1}>{heading}</Heading>
    <Text style={s.text}>{kind === "avtal" ? "Kundens klartecken är sparat med tidpunkt. Jobbet ligger nu under Pågående." : "Kundens klartecken är sparat med tidpunkt och tillägget räknas med i fakturaunderlaget."}</Text>
    <SpecTable theme={s} rows={[["Kund", customerName], ["Adress", address], ["Pris", price]]} />
    <EkMailButton href={jobUrl}>Öppna jobbet</EkMailButton>
  </EkMailLayout>;
};

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => `${approvalHeading({ kind: data["kind"] === "tillagg" ? "tillagg" : "avtal", customerName: typeof data["customerName"] === "string" ? data["customerName"] : "" })}${typeof data["address"] === "string" && data["address"].trim() ? ` – ${data["address"].trim()}` : ""}`,
  displayName: "Entreprenadkoll: kunden har godkänt",
  from: `${EK_MAIL_FROM_NAME} <noreply@byggliggaren.com>`,
  previewData: { kind: "avtal", customerName: "Anna Berg", address: "Storgatan 1, Nacka", price: "Fast pris 12 500 kr inkl. moms", jobUrl: "https://entreprenadkoll.se/jobb/exempel" },
} satisfies TemplateEntry;
