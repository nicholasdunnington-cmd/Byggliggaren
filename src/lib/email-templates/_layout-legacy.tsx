import * as React from "react";
import {
  Body,
  Container,
  Head,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components";

// Earlier layout, kept only for Pizzaregistret and Restaurangboken templates whose
// brand restyling (pizza-brand.server.ts, loggen-brand.server.ts) matches this markup.
import { BRAND, legacyStyles as styles } from "./_brand";

interface BrandLayoutProps {
  preview: string;
  children: React.ReactNode;
  hideHeader?: boolean;
  /** Optional override for the footer site link (e.g. a tracked outreach URL). */
  footerHref?: string;
  /** Optional override for the base font stack (e.g. a plain Arial mail look). */
  fontFamily?: string;
  /** Set false to render the footer without bold accents. */
  footerBold?: boolean;
}

export const LegacyBrandLayout = ({
  preview,
  children,
  hideHeader = false,
  footerHref = BRAND.siteUrl,
  fontFamily,
  footerBold = true,
}: BrandLayoutProps) => (
  <Html lang="sv" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={fontFamily ? { ...styles.main, fontFamily } : styles.main}>
      <Container style={styles.container}>
        {!hideHeader && (
          <Section style={styles.header}>
            <table cellPadding={0} cellSpacing={0} border={0} style={{ borderCollapse: "collapse" }}>
              <tr>
                <td style={{ verticalAlign: "middle", paddingRight: "12px" }}>
                  <Img src={BRAND.logoUrl} alt="Byggliggaren" style={styles.logo} />
                </td>
                <td style={{ verticalAlign: "middle" }}>
                  <span style={{
                    fontSize: "20px",
                    fontWeight: 800,
                    color: BRAND.primary,
                    letterSpacing: "-0.01em",
                  }}>
                    Byggliggaren
                  </span>
                </td>
              </tr>
            </table>
          </Section>
        )}
        <Section style={styles.body}>{children}</Section>
        <Section style={styles.footer}>
          <Text
            style={
              footerBold
                ? styles.footerTagline
                : { ...styles.footerTagline, fontWeight: 400, fontFamily }
            }
          >
            Den smidiga personalliggaren – i webbläsare eller app.
          </Text>
          <Text style={{ ...styles.footerText, fontFamily }}>
            App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren.
            <br />
            <a
              href={footerHref}
              style={{
                color: BRAND.primary,
                fontWeight: footerBold ? 600 : 400,
                fontFamily,
              }}
            >
              byggliggaren.com
            </a>
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

export default LegacyBrandLayout;
