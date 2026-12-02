import * as React from "react";
import { Button, Heading, Section, Text } from "@react-email/components";

import { styles } from "./_brand";
import { BrandLayout } from "./_layout";
import type { TemplateEntry } from "./registry";
import { ADMIN_NOTIFICATION_EMAIL } from "../admin-notification-rules";
import { ERROR_LOG_URL, errorAlertSubject } from "../error-alert-policy";

interface ErrorAlertProps {
  title?: string;
  why?: string;
  how?: string;
  message?: string;
  detail?: string;
  path?: string;
  userEmail?: string;
  occurredAt?: string;
  fixPrompt?: string;
  logUrl?: string;
}

const font = "Arial, sans-serif";
const label: React.CSSProperties = {
  fontFamily: font,
  fontSize: "13px",
  fontWeight: 700,
  color: "#475569",
  textTransform: "uppercase",
  letterSpacing: "0.04em",
  margin: "20px 0 6px",
};
const row: React.CSSProperties = { fontFamily: font, fontSize: "15px", color: "#0f172a", lineHeight: 1.6, margin: "0 0 6px" };
const box: React.CSSProperties = {
  fontFamily: "Menlo, Consolas, monospace",
  fontSize: "13px",
  color: "#0f172a",
  lineHeight: 1.5,
  backgroundColor: "#f7f8fa",
  border: "1px solid #e2e8f0",
  borderRadius: "6px",
  padding: "10px 12px",
  margin: "0 0 6px",
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
};

const ErrorAlert = ({ title, why, how, message, detail, path, userEmail, occurredAt, fixPrompt, logUrl }: ErrorAlertProps) => (
  <BrandLayout preview={errorAlertSubject(title)} hideHeader fontFamily={font} footerBold={false}>
    <Heading style={{ ...styles.h1, fontFamily: font, fontWeight: 400 }}>{title || "Kritiskt fel"}</Heading>

    <Text style={label}>Vad som hände</Text>
    {message && <Text style={box}>{message}</Text>}
    {path && <Text style={row}>Sida: {path}</Text>}
    <Text style={row}>Drabbad användare: {userEmail || "ej inloggad besökare"}</Text>
    {occurredAt && <Text style={row}>Tidpunkt: {occurredAt}</Text>}
    {detail && <Text style={row}>Detalj: {detail}</Text>}

    <Text style={label}>Varför det ska hanteras</Text>
    <Text style={row}>{why || "Felet påverkar en viktig del av tjänsten."}</Text>

    <Text style={label}>Hur det ska hanteras</Text>
    <Text style={row}>{how || "Öppna felloggen och be Lovable åtgärda felet."}</Text>
    {fixPrompt && (
      <>
        <Text style={row}>Kopiera texten nedan och klistra in den i Lovable-chatten:</Text>
        <Text style={box}>{fixPrompt}</Text>
      </>
    )}

    <Section style={{ margin: "20px 0 24px" }}>
      <Button href={logUrl || ERROR_LOG_URL} style={styles.button}>Öppna felloggen</Button>
    </Section>

    <Text style={styles.smallNote}>
      Automatiskt larm. Samma feltyp mejlas högst en gång per dygn – övriga fel finns i felloggen.
    </Text>
  </BrandLayout>
);

export const template = {
  component: ErrorAlert,
  subject: (data: Record<string, any>) => errorAlertSubject(data?.title),
  displayName: "Fellarm (Nicholas)",
  to: ADMIN_NOTIFICATION_EMAIL,
  previewData: {
    title: "Incheckningen kraschade",
    why: "En person som skulle checka in eller ut fick en felsida. Då saknas den stämplingen i personalliggaren.",
    how: "Bör åtgärdas direkt. Testa projektets QR-kod själv och be Lovable åtgärda felet med texten längst ner.",
    message: "Cannot read properties of undefined (reading 'name')",
    path: "/checkin/abc123",
    occurredAt: "2026-12-02 13:05",
    fixPrompt: "Åtgärda detta fel från felloggen: \"Cannot read properties of undefined (reading 'name')\"\nSida: /checkin/abc123",
    logUrl: ERROR_LOG_URL,
  },
} satisfies TemplateEntry;

export default ErrorAlert;
