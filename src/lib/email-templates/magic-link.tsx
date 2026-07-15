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
    <span style={styles.accentBar} />
    <Heading style={styles.h1}>
      <span style={styles.highlight}>Logga in</span> på {siteName}
    </Heading>
    <Text style={styles.text}>
      Tryck på knappen nedan så är du inne. Enkelt, snabbt och säkert —
      precis som personalliggaren ska vara.
    </Text>
    <Button style={styles.button} href={confirmationUrl}>
      Logga in
    </Button>
    <Text style={styles.validity}>Länken gäller i 60 minuter och kan bara användas en gång.</Text>
    <Text style={styles.smallNote}>
      Begärde du inte den här länken? Ignorera mejlet så händer ingenting.
    </Text>
  </BrandLayout>
);

export default MagicLinkEmail;
