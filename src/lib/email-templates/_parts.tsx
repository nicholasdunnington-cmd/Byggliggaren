import * as React from "react";
import { Button, Link, Section, Text } from "@react-email/components";

import { styles } from "./_brand";

/** The style keys the parts read; another brand passes its own set so the markup stays shared. */
export type PartsTheme = Record<
  | "buttonRow" | "button" | "fallback" | "fallbackLink"
  | "specTable" | "specLabel" | "specValue" | "specTotalLabel" | "specTotalValue"
  | "stepNumber" | "stepText",
  React.CSSProperties
>;

/** The single button of a mail, with the same link in plain text for mail apps that hide buttons. */
export const ActionButton = ({ href, children, theme = styles }: { href: string; children: React.ReactNode; theme?: PartsTheme }) => (
  <>
    <Section style={theme.buttonRow}>
      <Button href={href} style={{ ...theme.button, margin: 0 }}>{children}</Button>
    </Section>
    <Text style={theme.fallback}>
      Fungerar inte knappen? Kopiera länken till webbläsaren:
      <br />
      <Link href={href} style={theme.fallbackLink}>{href}</Link>
    </Text>
  </>
);

type SpecRow = [label: string, value: React.ReactNode];

/**
 * Receipt-style specification: label left, value right, the total emphasised last. Empty values are left out.
 * One table per row and a non-breaking space after the label, so the plain-text version reads "Projekt Kv. Eken" line by line.
 */
export const SpecTable = ({ rows, total, theme = styles }: { rows: SpecRow[]; total?: SpecRow | null; theme?: PartsTheme }) => {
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
    <Section style={theme.specTable}>
      {shown.map(([label, value]) => line(label, value, theme.specLabel, theme.specValue))}
      {total && total[1] ? line(total[0], total[1], theme.specTotalLabel, theme.specTotalValue) : null}
    </Section>
  );
};

/** Numbered steps as plain numbers, no badges; one table per step so the plain-text version keeps one step per line. */
export const Steps = ({ items, theme = styles }: { items: React.ReactNode[]; theme?: PartsTheme }) => (
  <Section style={{ margin: "0 0 14px" }}>
    {items.map((item, i) => (
      <table key={i} role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ width: "100%", borderCollapse: "collapse" }}>
        <tbody>
          <tr>
            <td style={theme.stepNumber}>{i + 1}.{"\u00a0"}</td>
            <td style={theme.stepText}>{item}</td>
          </tr>
        </tbody>
      </table>
    ))}
  </Section>
);
