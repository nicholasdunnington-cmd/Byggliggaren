import * as React from "react";
import { Button, Heading, Link, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";

interface SignupEmailProps {
  siteName: string;
  siteUrl: string;
  recipient: string;
  confirmationUrl: string;
}

export const SignupEmail = ({
  siteName,
  recipient,
  confirmationUrl,
}: SignupEmailProps) => (
  <BrandLayout preview={`Bekräfta din e-postadress för ${siteName}`}>
    <span style={styles.accentBar} />
    <Heading style={styles.h1}>
      <span style={styles.highlight}>Bekräfta</span> din e-post
    </Heading>
    <Text style={styles.text}>
      Välkommen till <strong>{siteName}</strong> — den enkla och smidiga personalliggaren
      för bygget. Bekräfta att{" "}
      <Link href={`mailto:${recipient}`} style={styles.link}>
        {recipient}
      </Link>{" "}
      tillhör dig så är du igång.
    </Text>
    <Button style={styles.button} href={confirmationUrl}>
      Bekräfta e-post
    </Button>
    <Text style={styles.validity}>Länken gäller i 24 timmar.</Text>
    <Text style={styles.smallNote}>
      Skapade du inte ett konto? Då kan du strunta i det här mejlet.
    </Text>
  </BrandLayout>
);

export default SignupEmail;
