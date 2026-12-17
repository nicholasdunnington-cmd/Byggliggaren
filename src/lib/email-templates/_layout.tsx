import * as React from "react";
import { Body, Container, Head, Html, Img, Link, Preview, Section, Text } from "@react-email/components";

import { BRAND, COMPANY_LINE, CONTACT_EMAIL, styles } from "./_brand";

interface BrandLayoutProps {
  preview: string;
  children: React.ReactNode;
  /** Personal letters: no logo header and no frame, only the shared footer. */
  hideHeader?: boolean;
  /** Optional override for the footer site link (e.g. a tracked outreach URL). */
  footerHref?: string;
  /** Optional override for the base font stack (e.g. a plain Arial mail look). */
  fontFamily?: string;
  /** Kept for existing callers; the footer is always discreet now. */
  footerBold?: boolean;
}

/** The one layout every Byggliggaren mail shares: white, logo, orange rule, discreet company footer. */
export const BrandLayout = ({ preview, children, hideHeader = false, footerHref = BRAND.siteUrl, fontFamily }: BrandLayoutProps) => {
  const font = fontFamily ? { fontFamily } : {};
  return (
    <Html lang="sv" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style>{`@media (prefers-color-scheme: dark) { .mail-white { background-color: #ffffff !important; } }`}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body className="mail-white" style={{ ...styles.main, ...font }}>
        <Container className="mail-white" style={hideHeader ? styles.letter : styles.container}>
          {!hideHeader && (
            <Section className="mail-white" style={styles.header}>
              <Img src={BRAND.logoUrl} alt="Byggliggaren" width="200" height="77" style={styles.logo} />
            </Section>
          )}
          <Section style={hideHeader ? styles.letterBody : styles.body}>{children}</Section>
          <Section style={hideHeader ? styles.letterFooter : styles.footer}>
            <Text style={{ ...styles.footerText, ...font }}>Den smidiga personalliggaren – i webbläsare eller app</Text>
            <Text style={{ ...styles.footerText, ...font, margin: 0 }}>
              <Link href={footerHref} style={styles.footerLink}>byggliggaren.com</Link>
              {" · "}
              <Link href={`mailto:${CONTACT_EMAIL}`} style={styles.footerLink}>{CONTACT_EMAIL}</Link>
            </Text>
            <Text style={{ ...styles.footerCompany, ...font }}>{COMPANY_LINE}</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
};

export default BrandLayout;
