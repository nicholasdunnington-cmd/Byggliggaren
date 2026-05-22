import * as React from "react";
import { Button, Heading, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";

interface RecoveryEmailProps {
  siteName: string;
  confirmationUrl: string;
}

export const RecoveryEmail = ({
  siteName,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <BrandLayout preview={`Återställ ditt lösenord för ${siteName}`}>
    <Heading style={styles.h1}>Återställ ditt lösenord</Heading>
    <Text style={styles.text}>
      Vi fick en begäran om att återställa lösenordet till ditt konto på{" "}
      <strong>{siteName}</strong>. Klicka på knappen nedan för att välja ett nytt
      lösenord.
    </Text>
    <Button style={styles.button} href={confirmationUrl}>
      Återställ lösenord
    </Button>
    <Text style={styles.smallNote}>
      Begärde du inte detta? Du kan ignorera mejlet — ditt lösenord ändras inte.
    </Text>
  </BrandLayout>
);

export default RecoveryEmail;
