import * as React from "react";
import { Body, Container, Head, Html, Img, Link, Preview, Section, Text } from "@react-email/components";

import { EK_MAIL_LOGO_URL, EK_ORIGIN } from "@/lib/email/entreprenadkoll-mail";
import { COMPANY_LINE } from "./_brand";
import { ActionButton, type PartsTheme } from "./_parts";

/**
 * Entreprenadkolls egen mejlmall: samma uppbyggnad som de andra sajternas (ram, logga, en knapp
 * med reservlänk, diskret sidfot) men med den helgula loggan, grafit och varmvitt. Värdena ska
 * inte sammanfalla med Byggliggarens, så att omfärgningen för andra varumärken aldrig träffar dem.
 */
export const EK_MAIL_COLORS = {
  yellow: "#FFC400",
  ink: "#17191C",
  text: "#3A3D42",
  muted: "#6B6E73",
  subtle: "#8C8F94",
  border: "#E6E3DA",
  surface: "#F5F3EE",
} as const;

export const EK_MAIL_TAGLINE = "Entreprenadkoll – avtal, tillägg och kundens klartecken i mobilen";

const C = EK_MAIL_COLORS;
const FONT = "Helvetica, Arial, sans-serif";
const cell = { fontFamily: FONT, fontSize: "14px", lineHeight: "20px", padding: "10px 0", borderBottom: `1px solid ${C.border}`, verticalAlign: "top" } as const;

export const es = {
  main: { backgroundColor: "#ffffff", fontFamily: FONT, margin: 0, padding: "24px 12px" },
  container: { backgroundColor: "#ffffff", border: `1px solid ${C.border}`, borderRadius: "12px", margin: "0 auto", width: "100%", maxWidth: "600px", textAlign: "left" },
  header: { padding: "24px", backgroundColor: "#ffffff", borderBottom: `3px solid ${C.yellow}`, borderRadius: "12px 12px 0 0" },
  logo: { display: "block", width: "220px", height: "40px", maxWidth: "100%", border: "0" },
  body: { padding: "32px 24px 28px" },
  h1: { fontFamily: FONT, fontSize: "23px", fontWeight: 700, color: C.ink, lineHeight: "31px", margin: "0 0 16px" },
  text: { fontFamily: FONT, fontSize: "16px", color: C.text, lineHeight: "24px", margin: "0 0 16px" },
  buttonRow: { padding: "8px 0 16px" },
  button: { backgroundColor: C.yellow, color: C.ink, fontFamily: FONT, fontSize: "16px", fontWeight: 700, lineHeight: "20px", borderRadius: "8px", padding: "14px 28px", textDecoration: "none", display: "inline-block" },
  fallback: { fontFamily: FONT, fontSize: "12px", color: C.muted, lineHeight: "18px", margin: "0 0 24px", wordBreak: "break-all" },
  fallbackLink: { color: C.muted, textDecoration: "underline" },
  code: { fontFamily: "Menlo, Consolas, monospace", fontSize: "26px", fontWeight: 700, letterSpacing: "0.18em", color: C.ink, backgroundColor: C.surface, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "14px 20px", display: "inline-block", margin: "8px 0 24px" },
  specTable: { margin: "8px 0 24px", borderTop: `1px solid ${C.border}` },
  specLabel: { ...cell, color: C.muted, padding: "10px 12px 10px 0" },
  specValue: { ...cell, color: C.ink, textAlign: "right" },
  specTotalLabel: { ...cell, fontSize: "15px", fontWeight: 700, color: C.ink, borderBottom: `2px solid ${C.ink}`, padding: "14px 12px 14px 0" },
  specTotalValue: { ...cell, fontSize: "22px", fontWeight: 700, color: C.ink, borderBottom: `2px solid ${C.ink}`, textAlign: "right", whiteSpace: "nowrap" },
  stepNumber: { fontFamily: FONT, fontSize: "16px", fontWeight: 700, color: C.ink, lineHeight: "24px", padding: "0 12px 10px 0", verticalAlign: "top", width: "20px" },
  stepText: { fontFamily: FONT, fontSize: "16px", color: C.text, lineHeight: "24px", padding: "0 0 10px", verticalAlign: "top" },
  note: { fontFamily: FONT, fontSize: "13px", color: C.muted, lineHeight: "20px", margin: "8px 0 0" },
  footer: { padding: "20px 24px 24px", borderTop: `1px solid ${C.border}` },
  footerText: { fontFamily: FONT, fontSize: "12px", color: C.muted, lineHeight: "18px", margin: "0 0 6px" },
  footerLink: { color: C.muted, textDecoration: "underline" },
  footerCompany: { fontFamily: FONT, fontSize: "11px", color: C.subtle, lineHeight: "18px", margin: "10px 0 0" },
} satisfies PartsTheme & Record<string, React.CSSProperties>;

/** Ramen som Entreprenadkolls egna mejl delar. */
export const EkMailLayout = ({ preview, children }: { preview: string; children: React.ReactNode }) => (
  <Html lang="sv" dir="ltr">
    <Head>
      <meta name="color-scheme" content="light dark" />
      <meta name="supported-color-schemes" content="light dark" />
      <style>{`@media (prefers-color-scheme: dark) { .mail-white { background-color: #ffffff !important; } }`}</style>
    </Head>
    <Preview>{preview}</Preview>
    <Body className="mail-white" style={es.main}>
      <Container className="mail-white" style={es.container}>
        <Section className="mail-white" style={es.header}>
          <Img src={EK_MAIL_LOGO_URL} alt="Entreprenadkoll.se" width="220" height="40" style={es.logo} />
        </Section>
        <Section style={es.body}>{children}</Section>
        <Section style={es.footer}>
          <Text style={es.footerText}>{EK_MAIL_TAGLINE}</Text>
          <Text style={{ ...es.footerText, margin: 0 }}>
            <Link href={EK_ORIGIN} style={es.footerLink}>entreprenadkoll.se</Link>
          </Text>
          <Text style={es.footerCompany}>{COMPANY_LINE}</Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

export const EkMailButton = (props: Omit<React.ComponentProps<typeof ActionButton>, "theme">) => <ActionButton {...props} theme={es} />;
