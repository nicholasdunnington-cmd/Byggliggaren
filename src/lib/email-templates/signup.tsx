import * as React from "react";
import { Heading, Link, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";
import { ActionButton } from "./_parts";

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
    <Heading style={styles.h1}>
      Bekräfta din e-postadress
    </Heading>
    <Text style={styles.text}>
      Välkommen till <strong>{siteName}</strong>. Bekräfta att{" "}
      <Link href={`mailto:${recipient}`} style={styles.link}>
        {recipient}
      </Link>{" "}
      är din e-postadress, så är kontot klart att använda.
    </Text>
    <ActionButton href={confirmationUrl}>Bekräfta e-post</ActionButton>
    <Text style={styles.validity}>Länken gäller i 24 timmar.</Text>
    <Text style={styles.smallNote}>
      Har du inte skapat något konto kan du bortse från mejlet.
    </Text>
  </BrandLayout>
);

export default SignupEmail;
