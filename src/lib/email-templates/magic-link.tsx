import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";
import { ActionButton } from "./_parts";

interface MagicLinkEmailProps {
  siteName: string;
  confirmationUrl: string;
}

export const MagicLinkEmail = ({
  siteName,
  confirmationUrl,
}: MagicLinkEmailProps) => (
  <BrandLayout preview={`Din inloggningslänk för ${siteName}`}>
    <Heading style={styles.h1}>
      Logga in på {siteName}
    </Heading>
    <Text style={styles.text}>
      Klicka på knappen för att logga in. Du behöver inget lösenord.
    </Text>
    <ActionButton href={confirmationUrl}>Logga in</ActionButton>
    <Text style={styles.validity}>Länken gäller i 60 minuter och kan bara användas en gång.</Text>
    <Text style={styles.smallNote}>
      Begärde du inte länken kan du bortse från mejlet.
    </Text>
  </BrandLayout>
);

export default MagicLinkEmail;
