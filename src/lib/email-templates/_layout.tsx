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

import { BRAND, styles } from "./_brand";

interface BrandLayoutProps {
  preview: string;
  children: React.ReactNode;
}

export const BrandLayout = ({ preview, children }: BrandLayoutProps) => (
  <Html lang="sv" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={styles.main}>
      <Container style={styles.container}>
        <Section style={styles.header}>
          <Img
            src={BRAND.logoUrl}
            alt="Byggliggaren"
            style={styles.logo}
          />
        </Section>
        <Section style={styles.body}>{children}</Section>
        <Section style={styles.footer}>
          <Text style={styles.footerText}>
            Byggliggaren — digital personalliggare för byggarbetsplatsen.
            <br />
            <a href={BRAND.siteUrl} style={{ color: BRAND.subtle }}>
              byggliggaren.com
            </a>
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

export default BrandLayout;
