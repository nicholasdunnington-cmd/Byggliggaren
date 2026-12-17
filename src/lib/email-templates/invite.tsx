import * as React from "react";
import { Heading, Link, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";
import { ActionButton } from "./_parts";

interface InviteEmailProps {
  siteName: string;
  siteUrl: string;
  confirmationUrl: string;
}

export const InviteEmail = ({
  siteName,
  siteUrl,
  confirmationUrl,
}: InviteEmailProps) => (
  <BrandLayout preview={`Du har bjudits in till ${siteName}`}>
    <Heading style={styles.h1}>Du har bjudits in</Heading>
    <Text style={styles.text}>
      Du har bjudits in till{" "}
      <Link href={siteUrl} style={styles.link}>
        <strong>{siteName}</strong>
      </Link>
      . Klicka nedan för att acceptera inbjudan och skapa ditt konto.
    </Text>
    <ActionButton href={confirmationUrl}>Acceptera inbjudan</ActionButton>
    <Text style={styles.smallNote}>
      Väntade du inte inbjudan kan du bortse från mejlet.
    </Text>
  </BrandLayout>
);

export default InviteEmail;
