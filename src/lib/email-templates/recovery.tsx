import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";
import { ActionButton } from "./_parts";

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
    <ActionButton href={confirmationUrl}>Återställ lösenord</ActionButton>
    <Text style={styles.smallNote}>
      Begärde du inte detta kan du bortse från mejlet. Ditt lösenord ändras inte.
    </Text>
  </BrandLayout>
);

export default RecoveryEmail;
