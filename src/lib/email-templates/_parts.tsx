import * as React from "react";
import { Button, Link, Section, Text } from "@react-email/components";

import { styles } from "./_brand";

/** The single button of a mail, with the same link in plain text for mail apps that hide buttons. */
export const ActionButton = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <>
    <Section style={styles.buttonRow}>
      <Button href={href} style={{ ...styles.button, margin: 0 }}>{children}</Button>
    </Section>
    <Text style={styles.fallback}>
      Fungerar inte knappen? Kopiera länken till webbläsaren:
      <br />
      <Link href={href} style={styles.fallbackLink}>{href}</Link>
    </Text>
  </>
);

type SpecRow = [label: string, value: React.ReactNode];

/**
 * Receipt-style specification: label left, value right, the total emphasised last. Empty values are left out.
 * One table per row and a non-breaking space after the label, so the plain-text version reads "Projekt Kv. Eken" line by line.
 */
export const SpecTable = ({ rows, total }: { rows: SpecRow[]; total?: SpecRow | null }) => {
  const shown = rows.filter(([, value]) => value !== undefined && value !== null && value !== "" && value !== false);
  const line = (label: string, value: React.ReactNode, labelStyle: React.CSSProperties, valueStyle: React.CSSProperties) => (
    <table key={label} role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ width: "100%", borderCollapse: "collapse" }}>
      <tbody>
        <tr>
          <td style={labelStyle}>{label}{"\u00a0"}</td>
          <td style={valueStyle}>{value}</td>
        </tr>
      </tbody>
    </table>
  );
  return (
    <Section style={styles.specTable}>
      {shown.map(([label, value]) => line(label, value, styles.specLabel, styles.specValue))}
      {total && total[1] ? line(total[0], total[1], styles.specTotalLabel, styles.specTotalValue) : null}
    </Section>
  );
};

/** Numbered steps as plain numbers, no badges; one table per step so the plain-text version keeps one step per line. */
export const Steps = ({ items }: { items: React.ReactNode[] }) => (
  <Section style={{ margin: "0 0 14px" }}>
    {items.map((item, i) => (
      <table key={i} role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ width: "100%", borderCollapse: "collapse" }}>
        <tbody>
          <tr>
            <td style={styles.stepNumber}>{i + 1}.{"\u00a0"}</td>
            <td style={styles.stepText}>{item}</td>
          </tr>
        </tbody>
      </table>
    ))}
  </Section>
);
