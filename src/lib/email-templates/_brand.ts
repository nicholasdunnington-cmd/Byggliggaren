// Shared Byggliggaren email brand tokens. Keep in sync with src/styles.css.
// Email body background must always be #ffffff per Lovable email guidelines.
// `styles` is Byggliggaren's shared look; `legacyStyles` is the earlier look that the
// Pizzaregistret and Restaurangboken mails are restyled from, so those stay unchanged.

export const BRAND = {
  siteName: "Byggliggaren",
  logoUrl:
    "https://laxqosanfzhutpyqnswl.supabase.co/storage/v1/object/public/email-assets/logo.jpeg",
  siteUrl: "https://byggliggaren.com",
  primary: "#1a3a6b",
  primaryHover: "#14305a",
  accent: "#f59332",
  foreground: "#0f172a",
  muted: "#475569",
  subtle: "#94a3b8",
  border: "#e2e8f0",
  surface: "#f7f8fa",
  background: "#ffffff",
};

export const legacyStyles = {
  main: {
    backgroundColor: BRAND.background,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, Helvetica, Arial, sans-serif",
    margin: 0,
    padding: "24px 0",
  } as const,
  container: {
    backgroundColor: BRAND.background,
    border: "none",
    borderRadius: "0",
    margin: "0 auto",
    maxWidth: "560px",
    overflow: "hidden",
  } as const,
  header: {
    padding: "8px 32px 16px",
    borderBottom: "none",
    backgroundColor: BRAND.background,
  } as const,
  logo: {
    height: "40px",
    width: "auto",
    display: "block",
  } as const,
  body: {
    padding: "36px 32px 32px",
  } as const,
  h1: {
    fontSize: "26px",
    fontWeight: 800,
    color: BRAND.foreground,
    letterSpacing: "-0.02em",
    margin: "0 0 20px",
    lineHeight: 1.2,
  } as const,
  // Highlight-box style used to wrap key phrase in headings (mimics site hero)
  highlight: {
    backgroundColor: BRAND.primary,
    color: "#ffffff",
    padding: "2px 10px",
    borderRadius: "6px",
    display: "inline-block",
  } as const,
  accentBar: {
    display: "inline-block",
    width: "40px",
    height: "4px",
    backgroundColor: BRAND.accent,
    borderRadius: "999px",
    margin: "0 0 20px",
  } as const,
  text: {
    fontSize: "16px",
    color: BRAND.muted,
    lineHeight: 1.6,
    margin: "0 0 24px",
  } as const,
  link: {
    color: BRAND.primary,
    textDecoration: "underline",
    fontWeight: 600,
  } as const,
  button: {
    backgroundColor: BRAND.primary,
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: 700,
    borderRadius: "999px",
    padding: "14px 28px",
    textDecoration: "none",
    display: "inline-block",
    letterSpacing: "0.01em",
  } as const,
  code: {
    fontFamily:
      "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
    fontSize: "26px",
    fontWeight: 700,
    letterSpacing: "0.18em",
    color: BRAND.foreground,
    backgroundColor: BRAND.surface,
    border: `1px solid ${BRAND.border}`,
    borderRadius: "10px",
    padding: "14px 20px",
    display: "inline-block",
    margin: "0 0 24px",
  } as const,
  footer: {
    padding: "22px 32px 28px",
    borderTop: "none",
    backgroundColor: BRAND.background,
  } as const,
  footerText: {
    fontSize: "12px",
    color: BRAND.subtle,
    lineHeight: 1.6,
    margin: 0,
  } as const,
  footerTagline: {
    fontSize: "13px",
    color: BRAND.muted,
    lineHeight: 1.5,
    margin: "0 0 6px",
    fontWeight: 600,
  } as const,
  smallNote: {
    fontSize: "13px",
    color: BRAND.subtle,
    lineHeight: 1.5,
    margin: "28px 0 0",
  } as const,
  validity: {
    fontSize: "13px",
    color: BRAND.muted,
    lineHeight: 1.5,
    margin: "16px 0 0",
    fontWeight: 500,
  } as const,
};

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const NAVY = BRAND.foreground;
const BODY_TEXT = "#334155";
const QUIET = "#64748b";

export const COMPANY_LINE = "Valverick AB · org.nr 559573-1869 · Stockholm";
export const CONTACT_EMAIL = "info@byggliggaren.com";

export const styles = {
  main: { backgroundColor: BRAND.background, fontFamily: FONT, margin: 0, padding: "24px 12px" } as const,
  container: {
    backgroundColor: BRAND.background,
    border: `1px solid ${BRAND.border}`,
    borderRadius: "12px",
    margin: "0 auto",
    width: "100%",
    maxWidth: "600px",
    textAlign: "left",
  } as const,
  // Personal letters (no logo header) stay plain: no frame around the text.
  letter: { backgroundColor: BRAND.background, margin: "0 auto", width: "100%", maxWidth: "600px", textAlign: "left" } as const,
  header: { padding: "24px", backgroundColor: BRAND.background, borderBottom: `3px solid ${BRAND.accent}`, borderRadius: "12px 12px 0 0" } as const,
  logo: { display: "block", width: "200px", height: "77px", maxWidth: "100%" } as const,
  body: { padding: "32px 24px 28px" } as const,
  letterBody: { padding: "8px 12px 24px" } as const,
  h1: { fontSize: "24px", fontWeight: 700, color: NAVY, lineHeight: "32px", margin: "0 0 16px" } as const,
  text: { fontSize: "16px", color: BODY_TEXT, lineHeight: "24px", margin: "0 0 16px" } as const,
  link: { color: NAVY, textDecoration: "underline", fontWeight: 600 } as const,
  button: {
    backgroundColor: NAVY,
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: 600,
    lineHeight: "20px",
    borderRadius: "8px",
    padding: "14px 28px",
    textDecoration: "none",
    display: "inline-block",
    // Used on its own in the personal letters; ActionButton resets it and spaces with its row instead.
    margin: "8px 0 24px",
  } as const,
  buttonRow: { padding: "8px 0 16px" } as const,
  fallback: { fontSize: "12px", color: QUIET, lineHeight: "18px", margin: "0 0 24px", wordBreak: "break-all" } as const,
  fallbackLink: { color: QUIET, textDecoration: "underline" } as const,
  code: {
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
    fontSize: "26px",
    fontWeight: 700,
    letterSpacing: "0.18em",
    color: NAVY,
    backgroundColor: BRAND.surface,
    border: `1px solid ${BRAND.border}`,
    borderRadius: "8px",
    padding: "14px 20px",
    display: "inline-block",
    margin: "8px 0 24px",
  } as const,
  specTable: { margin: "8px 0 24px", borderTop: `1px solid ${BRAND.border}` } as const,
  specLabel: { fontSize: "14px", color: QUIET, lineHeight: "20px", padding: "10px 12px 10px 0", borderBottom: `1px solid ${BRAND.border}`, verticalAlign: "top" } as const,
  specValue: { fontSize: "14px", color: NAVY, lineHeight: "20px", padding: "10px 0", borderBottom: `1px solid ${BRAND.border}`, textAlign: "right", verticalAlign: "top" } as const,
  specTotalLabel: { fontSize: "15px", fontWeight: 700, color: NAVY, lineHeight: "24px", padding: "14px 12px 14px 0", borderBottom: `2px solid ${NAVY}`, verticalAlign: "bottom" } as const,
  specTotalValue: { fontSize: "22px", fontWeight: 700, color: NAVY, lineHeight: "28px", padding: "14px 0", borderBottom: `2px solid ${NAVY}`, textAlign: "right", verticalAlign: "bottom", whiteSpace: "nowrap" } as const,
  stepNumber: { fontSize: "16px", fontWeight: 700, color: NAVY, lineHeight: "24px", padding: "0 12px 10px 0", verticalAlign: "top", width: "20px" } as const,
  stepText: { fontSize: "16px", color: BODY_TEXT, lineHeight: "24px", padding: "0 0 10px", verticalAlign: "top" } as const,
  footer: { padding: "20px 24px 24px", borderTop: `1px solid ${BRAND.border}` } as const,
  letterFooter: { padding: "20px 12px 24px", borderTop: `1px solid ${BRAND.border}` } as const,
  footerText: { fontSize: "12px", color: QUIET, lineHeight: "18px", margin: "0 0 6px" } as const,
  footerLink: { color: QUIET, textDecoration: "underline" } as const,
  footerCompany: { fontSize: "11px", color: BRAND.subtle, lineHeight: "18px", margin: "10px 0 0" } as const,
  smallNote: { fontSize: "13px", color: QUIET, lineHeight: "20px", margin: "8px 0 0" } as const,
  validity: { fontSize: "13px", color: QUIET, lineHeight: "20px", margin: "0 0 8px" } as const,
};
