import * as React from "react";
import { Body, Button, Container, Head, Heading, Html, Img, Link, Preview, Section, Text } from "@react-email/components";
import { BRAND } from "./_brand";
import type { TemplateEntry } from "./registry";

// Draft only: existing email templates keep their current layout until approved.
const colors = { navy: BRAND.foreground, orange: BRAND.accent, muted: BRAND.muted, border: BRAND.border };
const fontFamily = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function EmailLayoutPreview({ preview, children }: { preview: string; children: React.ReactNode }) {
  return (
    <Html lang="sv" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style>{`@media (prefers-color-scheme: dark) { .mail-white { background-color: #ffffff !important; } }`}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body className="mail-white" style={{ margin: 0, padding: "24px 0", backgroundColor: "#ffffff", fontFamily }}>
        <Container className="mail-white" style={{ width: "100%", maxWidth: "600px", margin: "0 auto", backgroundColor: "#ffffff", textAlign: "left" }}>
          <Section className="mail-white" style={{ padding: "24px", backgroundColor: "#ffffff", borderBottom: `3px solid ${colors.orange}` }}>
            <Img src={BRAND.logoUrl} alt="Byggliggaren" width="200" height="77" style={{ display: "block", width: "200px", height: "77px", maxWidth: "100%" }} />
          </Section>
          <Section style={{ padding: "32px 24px" }}>{children}</Section>
          <Section style={{ padding: "20px 24px 24px", borderTop: `1px solid ${colors.border}` }}>
            <Text style={{ margin: "0 0 8px", fontSize: "12px", lineHeight: "18px", color: colors.muted }}>
              Den smidiga personalliggaren – i webbläsare eller app
            </Text>
            <Text style={{ margin: 0, fontSize: "12px", lineHeight: "20px", color: colors.muted }}>
              <Link href={BRAND.siteUrl} style={{ color: colors.muted, textDecoration: "underline" }}>byggliggaren.com</Link>
              {" · "}
              <Link href="mailto:info@byggliggaren.com" style={{ color: colors.muted, textDecoration: "underline" }}>info@byggliggaren.com</Link>
            </Text>
            <Text style={{ margin: "12px 0 0", fontSize: "11px", lineHeight: "18px", color: "#64748b", fontWeight: 400 }}>
              Valverick AB · org.nr 559573-1869 · Stockholm
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export function EmailPreviewExample() {
  const url = `${BRAND.siteUrl}/login`;
  return (
    <EmailLayoutPreview preview="Din inloggningslänk till Byggliggaren.">
      <Heading style={{ fontSize: "24px", fontWeight: 600, lineHeight: "32px", margin: "0 0 20px", color: colors.navy }}>Logga in på Byggliggaren</Heading>
      <Text style={{ fontSize: "16px", lineHeight: "24px", margin: 0, color: colors.muted }}>Klicka på knappen för att logga in.</Text>
      <Section style={{ padding: "24px 0" }}>
        <Button href={url} style={{ backgroundColor: colors.navy, color: "#ffffff", fontSize: "16px", fontWeight: 600, lineHeight: "24px", padding: "12px 24px", borderRadius: "8px", textDecoration: "none" }}>Logga in</Button>
      </Section>
      <Text style={{ fontSize: "12px", lineHeight: "18px", margin: "0 0 24px", color: colors.muted, overflowWrap: "anywhere" }}>
        Om knappen inte fungerar, öppna länken:<br />
        <Link href={url} style={{ color: colors.navy, textDecoration: "underline" }}>{url}</Link>
      </Text>
      <Text style={{ fontSize: "14px", lineHeight: "21px", margin: 0, color: colors.muted }}>Begärde du inte länken kan du bortse från mejlet.</Text>
    </EmailLayoutPreview>
  );
}

export const template: TemplateEntry = {
  component: EmailPreviewExample,
  subject: "Förhandsvisning – Byggliggarens gemensamma mejlmall",
  displayName: "Ny gemensam mejlmall – endast förhandsvisning",
  previewData: {},
};