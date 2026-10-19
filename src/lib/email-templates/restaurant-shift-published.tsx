import { Body, Container, Head, Html, Preview, Text, Link } from "@react-email/components";
import type { TemplateEntry } from "./registry";

interface Props { employeeName?: string; projectName?: string; date?: string; start?: string; end?: string; }
const Email = ({ employeeName, projectName, date, start, end }: Props) => (
  <Html lang="sv"><Head /><Preview>Ditt arbetspass har publicerats</Preview>
    <Body style={{ backgroundColor: "#ffffff", fontFamily: "Arial, sans-serif", color: "#343D31", fontWeight: 400 }}>
      <Container style={{ padding: "28px 24px", maxWidth: "560px" }}>
        <Text style={{ fontSize: "22px", fontWeight: 400 }}>Restaurangboken</Text>
        <Text>Hej{employeeName ? ` ${employeeName}` : ""}!</Text>
        <Text>Ett arbetspass för dig har publicerats{projectName ? ` på ${projectName}` : ""}.</Text>
        <Text>{date} · {start}–{end}</Text>
        <Text><Link href="https://restaurangboken.se/mina-pass" style={{ color: "#677663" }}>Se dina pass i Restaurangboken</Link></Text>
      </Container>
    </Body>
  </Html>
);

export const template = {
  component: Email,
  subject: "Ditt arbetspass har publicerats – Restaurangboken",
  displayName: "Restaurangboken – publicerat arbetspass",
  from: "Restaurangboken <noreply@byggliggaren.com>",
  previewData: { employeeName: "Alex", projectName: "Café Linnea", date: "2026-10-20", start: "08:00", end: "16:00" },
} satisfies TemplateEntry;