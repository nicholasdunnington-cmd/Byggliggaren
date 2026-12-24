import { Heading, Text } from "@react-email/components";
import { EkMailButton, EkMailLayout, es } from "./_entreprenadkoll";
import { SpecTable } from "./_parts";
import type { TemplateEntry } from "./registry";

export type EkCustomerQuote = { customerName: string; firmName: string; address: string; approvedAt: string; quoteUrl: string };

const Email = ({ customerName = "", firmName = "hantverkaren", address = "", approvedAt = "", quoteUrl = "https://entreprenadkoll.eu" }: Partial<EkCustomerQuote>) => <EkMailLayout preview="Er offert är godkänd och sparad i Entreprenadkoll.">
  <Heading style={es.h1}>Er offert</Heading>
  <Text style={es.text}>Hej{customerName ? ` ${customerName}` : ""}! Du har godkänt offerten från {firmName}. Här finns din offert, villkoren och tidpunkten för ditt godkännande samlade.</Text>
  <SpecTable theme={es} rows={[["Företag", firmName], ["Adress", address], ["Godkänd", approvedAt]]} />
  <EkMailButton href={quoteUrl}>Visa er offert</EkMailButton>
  <Text style={es.note}>På sidan kan du också ladda ner offerten som PDF. Har du frågor om jobbet eller vill ändra något, kontakta {firmName} direkt.</Text>
</EkMailLayout>;

export const template = {
  component: Email,
  subject: "Er offert – Entreprenadkoll.eu",
  displayName: "Entreprenadkoll: kundens godkända offert",
  previewData: { customerName: "Anna Berg", firmName: "Bergs Bygg AB", address: "Storgatan 1", approvedAt: "24 december 2026 kl. 09:30", quoteUrl: "https://entreprenadkoll.eu/a/exempel" },
} satisfies TemplateEntry;
