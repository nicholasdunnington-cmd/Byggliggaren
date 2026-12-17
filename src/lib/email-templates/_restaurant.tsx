import * as React from "react";
import { Body, Container, Head, Html, Img, Link, Preview, Section, Text } from "@react-email/components";

import { RESTAURANT_ORIGIN, RESTAURANT_WORDMARK_URL } from "@/lib/email/restaurant-email-logo";
import { COMPANY_LINE } from "./_brand";
import { ActionButton, SpecTable, Steps, type PartsTheme } from "./_parts";

/**
 * Restaurangbokens egen mejlmall: samma uppbyggnad som Byggliggarens (ram, logga, en knapp med
 * reservlänk, specifikation, diskret sidfot) men med Restaurangbokens logga och dova gröna färger.
 * Värdena här ska inte sammanfalla med Byggliggarens, så att omfärgningen i
 * loggen-brand.server.ts lämnar dessa mejl orörda.
 */
export const RESTAURANT_COLORS = {
  ink: "#1F241D",
  text: "#3F463C",
  muted: "#6F756A",
  subtle: "#8A8F85",
  border: "#E4E2DA",
  band: "#0C0D11",
  button: "#343D31",
  accent: "#788873",
  surface: "#F6F5F1",
} as const;

export const RESTAURANT_CONTACT_EMAIL = "info@restaurangboken.se";
export const RESTAURANT_TAGLINE = "Restaurangboken – schema, tidrapportering och personalliggare";

const C = RESTAURANT_COLORS;
const FONT = "Helvetica, Arial, sans-serif";

export const rs = {
  main: { backgroundColor: "#ffffff", fontFamily: FONT, margin: 0, padding: "24px 12px" },
  container: {
    backgroundColor: "#ffffff",
    border: `1px solid ${C.border}`,
    borderRadius: "12px",
    margin: "0 auto",
    width: "100%",
    maxWidth: "600px",
    textAlign: "left",
  },
  header: { padding: "24px", backgroundColor: "#ffffff", borderBottom: `3px solid ${C.accent}`, borderRadius: "12px 12px 0 0" },
  logoBand: { backgroundColor: C.band, borderRadius: "6px", padding: "14px 18px", display: "inline-block" },
  logo: { display: "block", width: "190px", height: "27px", maxWidth: "100%", border: "0" },
  body: { padding: "32px 24px 28px" },
  h1: { fontFamily: FONT, fontSize: "22px", fontWeight: 600, color: C.ink, lineHeight: "30px", margin: "0 0 16px" },
  h2: { fontFamily: FONT, fontSize: "16px", fontWeight: 600, color: C.ink, lineHeight: "24px", margin: "8px 0 12px" },
  text: { fontFamily: FONT, fontSize: "16px", color: C.text, lineHeight: "24px", margin: "0 0 16px" },
  buttonRow: { padding: "8px 0 16px" },
  button: {
    backgroundColor: C.button,
    color: "#ffffff",
    fontFamily: FONT,
    fontSize: "16px",
    fontWeight: 600,
    lineHeight: "20px",
    borderRadius: "8px",
    padding: "14px 28px",
    textDecoration: "none",
    display: "inline-block",
  },
  fallback: { fontFamily: FONT, fontSize: "12px", color: C.muted, lineHeight: "18px", margin: "0 0 24px", wordBreak: "break-all" },
  fallbackLink: { color: C.muted, textDecoration: "underline" },
  code: {
    fontFamily: "Menlo, Consolas, monospace",
    fontSize: "26px",
    fontWeight: 700,
    letterSpacing: "0.18em",
    color: C.ink,
    backgroundColor: C.surface,
    border: `1px solid ${C.border}`,
    borderRadius: "8px",
    padding: "14px 20px",
    display: "inline-block",
    margin: "8px 0 24px",
  },
  specTable: { margin: "8px 0 24px", borderTop: `1px solid ${C.border}` },
  specLabel: { fontFamily: FONT, fontSize: "14px", color: C.muted, lineHeight: "20px", padding: "10px 12px 10px 0", borderBottom: `1px solid ${C.border}`, verticalAlign: "top" },
  specValue: { fontFamily: FONT, fontSize: "14px", color: C.ink, lineHeight: "20px", padding: "10px 0", borderBottom: `1px solid ${C.border}`, textAlign: "right", verticalAlign: "top" },
  specTotalLabel: { fontFamily: FONT, fontSize: "15px", fontWeight: 700, color: C.ink, lineHeight: "24px", padding: "14px 12px 14px 0", borderBottom: `2px solid ${C.ink}`, verticalAlign: "bottom" },
  specTotalValue: { fontFamily: FONT, fontSize: "22px", fontWeight: 700, color: C.ink, lineHeight: "28px", padding: "14px 0", borderBottom: `2px solid ${C.ink}`, textAlign: "right", verticalAlign: "bottom", whiteSpace: "nowrap" },
  stepNumber: { fontFamily: FONT, fontSize: "16px", fontWeight: 700, color: C.ink, lineHeight: "24px", padding: "0 12px 10px 0", verticalAlign: "top", width: "20px" },
  stepText: { fontFamily: FONT, fontSize: "16px", color: C.text, lineHeight: "24px", padding: "0 0 10px", verticalAlign: "top" },
  note: { fontFamily: FONT, fontSize: "13px", color: C.muted, lineHeight: "20px", margin: "8px 0 0" },
  footer: { padding: "20px 24px 24px", borderTop: `1px solid ${C.border}` },
  footerText: { fontFamily: FONT, fontSize: "12px", color: C.muted, lineHeight: "18px", margin: "0 0 6px" },
  footerLink: { color: C.muted, textDecoration: "underline" },
  footerCompany: { fontFamily: FONT, fontSize: "11px", color: C.subtle, lineHeight: "18px", margin: "10px 0 0" },
} satisfies PartsTheme & Record<string, React.CSSProperties>;

/** Ramen som alla Restaurangbokens egna mejl delar. */
export const RestaurantLayout = ({ preview, children }: { preview: string; children: React.ReactNode }) => (
  <Html lang="sv" dir="ltr">
    <Head>
      <meta name="color-scheme" content="light dark" />
      <meta name="supported-color-schemes" content="light dark" />
      <style>{`@media (prefers-color-scheme: dark) { .mail-white { background-color: #ffffff !important; } }`}</style>
    </Head>
    <Preview>{preview}</Preview>
    <Body className="mail-white" style={rs.main}>
      <Container className="mail-white" style={rs.container}>
        <Section className="mail-white" style={rs.header}>
          <div style={rs.logoBand}>
            <Img src={RESTAURANT_WORDMARK_URL} alt="Restaurangboken" width="190" height="27" style={rs.logo} />
          </div>
        </Section>
        <Section style={rs.body}>{children}</Section>
        <Section style={rs.footer}>
          <Text style={rs.footerText}>{RESTAURANT_TAGLINE}</Text>
          <Text style={{ ...rs.footerText, margin: 0 }}>
            <Link href={RESTAURANT_ORIGIN} style={rs.footerLink}>restaurangboken.se</Link>
            {" · "}
            <Link href={`mailto:${RESTAURANT_CONTACT_EMAIL}`} style={rs.footerLink}>{RESTAURANT_CONTACT_EMAIL}</Link>
          </Text>
          <Text style={rs.footerCompany}>{COMPANY_LINE}</Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

type ButtonProps = Omit<React.ComponentProps<typeof ActionButton>, "theme">;
type SpecProps = Omit<React.ComponentProps<typeof SpecTable>, "theme">;
type StepsProps = Omit<React.ComponentProps<typeof Steps>, "theme">;

export const RestaurantButton = (props: ButtonProps) => <ActionButton {...props} theme={rs} />;
export const RestaurantSpec = (props: SpecProps) => <SpecTable {...props} theme={rs} />;
export const RestaurantSteps = (props: StepsProps) => <Steps {...props} theme={rs} />;
