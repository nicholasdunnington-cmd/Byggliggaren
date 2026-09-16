import * as React from "react";
import { Heading, Section, Text } from "@react-email/components";

import { BRAND, styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";

interface MonthRow {
  label?: string;
  gross?: string;
  net?: string;
  share?: string;
}

interface BokioRevenueShareProps {
  periodLabel?: string;
  year?: number;
  runDate?: string;
  clientCount?: number;
  months?: MonthRow[];
  totalGross?: string;
  totalNet?: string;
  totalShare?: string;
  isReminder?: boolean;
}

const th: React.CSSProperties = {
  textAlign: "left",
  fontSize: "12px",
  textTransform: "uppercase",
  letterSpacing: "0.04em",
  color: BRAND.muted,
  padding: "6px 8px",
  borderBottom: `1px solid ${BRAND.border}`,
};

const td: React.CSSProperties = {
  fontSize: "14px",
  color: BRAND.foreground,
  padding: "8px",
  borderBottom: `1px solid ${BRAND.border}`,
};

const BokioRevenueShare = ({
  periodLabel = "January - March",
  year = new Date().getUTCFullYear(),
  runDate = "",
  clientCount = 0,
  months = [],
  totalGross = "0,00 kr",
  totalNet = "0,00 kr",
  totalShare = "0,00 kr",
  isReminder = false,
}: BokioRevenueShareProps) => (
  <BrandLayout preview={`Bokio revenue share ${periodLabel} ${year}`}>
    <Heading style={styles.h1}>
      {isReminder ? "Reminder: " : ""}Bokio revenue share – {periodLabel} {year}
    </Heading>
    {isReminder && (
      <Text style={styles.text}>
        The quarter has ended{runDate ? ` (run date ${runDate})` : ""}. Below is the current
        overview for the period.
      </Text>
    )}
    <Text style={styles.text}>
      <strong>Number of connected clients to Bokio:</strong> {clientCount}
    </Text>

    <Section style={{ margin: "0 0 20px" }}>
      <table width="100%" cellPadding={0} cellSpacing={0} style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={th}>Month</th>
            <th style={th}>Subscription revenue</th>
            <th style={th}>Net excl. VAT</th>
            <th style={th}>Revenue share 20 %</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m, i) => (
            <tr key={i}>
              <td style={td}>{m.label}</td>
              <td style={td}>{m.gross}</td>
              <td style={td}>{m.net}</td>
              <td style={td}>{m.share}</td>
            </tr>
          ))}
          <tr>
            <td style={{ ...td, fontWeight: 700 }}>Total</td>
            <td style={{ ...td, fontWeight: 700 }}>{totalGross}</td>
            <td style={{ ...td, fontWeight: 700 }}>{totalNet}</td>
            <td style={{ ...td, fontWeight: 700, color: BRAND.accent }}>{totalShare}</td>
          </tr>
        </tbody>
      </table>
    </Section>

    <Text style={styles.text}>
      As per the agreement between Bokio and Valverick, we kindly ask you to invoice for the
      period {periodLabel} {year}, amounting to <strong>{totalShare}</strong>.
    </Text>

    <Text style={styles.smallNote}>
      Revenue share is calculated as 20 % of net subscription revenue excluding VAT, for
      customers connected to Bokio, counted from their connection date.
    </Text>
  </BrandLayout>
);

export const template = {
  component: BokioRevenueShare,
  subject: (data: Record<string, any>) =>
    `${data?.isReminder ? "Reminder – " : ""}Bokio revenue share ${data?.periodLabel ?? ""} ${data?.year ?? ""}`.trim(),
  displayName: "Bokio revenue share (kvartal)",
  previewData: {
    periodLabel: "January - March",
    year: 2026,
    clientCount: 4,
    months: [
      { label: "January 2026", gross: "1 196,00 kr", net: "956,80 kr", share: "191,36 kr" },
      { label: "February 2026", gross: "897,00 kr", net: "717,60 kr", share: "143,52 kr" },
      { label: "March 2026", gross: "1 495,00 kr", net: "1 196,00 kr", share: "239,20 kr" },
    ],
    totalGross: "3 588,00 kr",
    totalNet: "2 870,40 kr",
    totalShare: "574,08 kr",
  },
} satisfies TemplateEntry;

export default BokioRevenueShare;
