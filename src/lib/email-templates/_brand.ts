// Shared Byggliggaren email brand tokens. Keep in sync with src/styles.css.
// Email body background must always be #ffffff per Lovable email guidelines.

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

export const styles = {
  main: {
    backgroundColor: BRAND.surface,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, Helvetica, Arial, sans-serif",
    margin: 0,
    padding: "32px 0",
  } as const,
  container: {
    backgroundColor: BRAND.background,
    border: `1px solid ${BRAND.border}`,
    borderRadius: "14px",
    margin: "0 auto",
    maxWidth: "560px",
    overflow: "hidden",
  } as const,
  header: {
    padding: "28px 32px 20px",
    borderBottom: `1px solid ${BRAND.border}`,
    backgroundColor: BRAND.background,
  } as const,
  logo: {
    height: "36px",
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
    borderTop: `1px solid ${BRAND.border}`,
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
