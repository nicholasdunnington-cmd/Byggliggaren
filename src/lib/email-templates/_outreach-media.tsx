import { Link, Text } from "@react-email/components";
import { OUTREACH_MEDIA, type OutreachBrand } from "../outreach-media";
import { styles } from "./_brand";

export function OutreachMedia({ brand }: { brand: OutreachBrand }) {
  const m = OUTREACH_MEDIA[brand];
  return (
    <>
      <Text style={styles.text}>
        {m.name} finns även som app att ladda ner i{" "}
        <Link href={m.appStore} style={styles.link}>App Store</Link>.
        {" "}Ni kan också använda tjänsten direkt i webbläsaren.
      </Text>
      <Text style={styles.text}>
        Se hur {m.name} fungerar i{" "}
        <Link href={m.youtube} style={styles.link}>vår korta film på YouTube</Link>.
      </Text>
    </>
  );
}