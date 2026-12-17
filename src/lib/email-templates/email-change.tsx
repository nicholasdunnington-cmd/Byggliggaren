import * as React from "react";
import { Heading, Link, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";
import { ActionButton } from "./_parts";

interface EmailChangeEmailProps {
  siteName: string;
  oldEmail: string;
  email: string;
  newEmail: string;
  confirmationUrl: string;
}

export const EmailChangeEmail = ({
  siteName,
  oldEmail,
  newEmail,
  confirmationUrl,
}: EmailChangeEmailProps) => (
  <BrandLayout preview={`Bekräfta din nya e-postadress för ${siteName}`}>
    <Heading style={styles.h1}>Bekräfta din nya e-postadress</Heading>
    <Text style={styles.text}>
      Du har begärt att ändra e-postadressen för ditt konto på{" "}
      <strong>{siteName}</strong> från{" "}
      <Link href={`mailto:${oldEmail}`} style={styles.link}>
        {oldEmail}
      </Link>{" "}
      till{" "}
      <Link href={`mailto:${newEmail}`} style={styles.link}>
        {newEmail}
      </Link>
      .
    </Text>
    <ActionButton href={confirmationUrl}>Bekräfta ändring</ActionButton>
    <Text style={styles.smallNote}>
      Begärde du inte det här? Säkra ditt konto direkt genom att byta lösenord.
    </Text>
  </BrandLayout>
);

export default EmailChangeEmail;
