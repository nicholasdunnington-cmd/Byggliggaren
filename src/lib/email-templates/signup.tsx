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
    <Heading style={styles.h1}>Bekräfta din e-postadress</Heading>
    <Text style={styles.text}>
      Tack för att du skapar ett konto på <strong>{siteName}</strong>. Klicka på
      knappen nedan för att bekräfta att{" "}
      <Link href={`mailto:${recipient}`} style={styles.link}>
        {recipient}
      </Link>{" "}
      tillhör dig.
    </Text>
    <Button style={styles.button} href={confirmationUrl}>
      Bekräfta e-post
    </Button>
    <Text style={styles.smallNote}>
      Skapade du inte ett konto? Då kan du strunta i det här mejlet.
    </Text>
  </BrandLayout>
);

export default SignupEmail;
