import * as React from "react";
import { Heading, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";

interface ReauthenticationEmailProps {
  token: string;
}

export const ReauthenticationEmail = ({
  token,
}: ReauthenticationEmailProps) => (
  <BrandLayout preview="Din verifieringskod för Byggliggaren">
    <Heading style={styles.h1}>Bekräfta din identitet</Heading>
    <Text style={styles.text}>
      Använd koden nedan för att bekräfta din identitet:
    </Text>
    <Text style={styles.code}>{token}</Text>
    <Text style={styles.smallNote}>
      Koden gäller en kort stund. Begärde du inte detta kan du ignorera mejlet.
    </Text>
  </BrandLayout>
);

export default ReauthenticationEmail;
