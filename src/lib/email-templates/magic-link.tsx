import * as React from "react";
import { Button, Heading, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";

interface MagicLinkEmailProps {
  siteName: string;
  confirmationUrl: string;
}

export const MagicLinkEmail = ({
  siteName,
  confirmationUrl,
}: MagicLinkEmailProps) => (
  <BrandLayout preview={`Din inloggningslänk för ${siteName}`}>
    <Heading style={styles.h1}>Logga in på {siteName}</Heading>
    <Text style={styles.text}>
      Klicka på knappen nedan för att logga in. Länken gäller en kort stund.
    </Text>
    <Button style={styles.button} href={confirmationUrl}>
      Logga in
    </Button>
    <Text style={styles.smallNote}>
      Begärde du inte den här länken? Ignorera mejlet.
    </Text>
  </BrandLayout>
);

export default MagicLinkEmail;
