// Shared Byggliggaren email brand tokens. Keep in sync with src/styles.css.
// Email body background must always be #ffffff per Lovable email guidelines.

export const BRAND = {
  logoUrl:
    "https://laxqosanfzhutpyqnswl.supabase.co/storage/v1/object/public/email-assets/logo.jpeg",
  siteUrl: "https://byggliggaren.com",
  primary: "#1e3a8a",
  primaryHover: "#1d4ed8",
  foreground: "#1f2937",
  muted: "#5b6470",
  subtle: "#8b94a3",
  border: "#e3e6ec",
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
    borderRadius: "12px",
    margin: "0 auto",
    maxWidth: "560px",
    overflow: "hidden",
  } as const,
  header: {
    padding: "28px 32px 12px",
    borderBottom: `1px solid ${BRAND.border}`,
    backgroundColor: BRAND.background,
  } as const,
  logo: {
    height: "32px",
    width: "auto",
    display: "block",
  } as const,
  body: {
    padding: "32px",
  } as const,
  h1: {
    fontSize: "22px",
    fontWeight: 700,
    color: BRAND.foreground,
    letterSpacing: "-0.01em",
    margin: "0 0 16px",
    lineHeight: 1.3,
  } as const,
  text: {
    fontSize: "15px",
    color: BRAND.muted,
    lineHeight: 1.6,
    margin: "0 0 20px",
  } as const,
  link: {
    color: BRAND.primary,
    textDecoration: "underline",
  } as const,
  button: {
    backgroundColor: BRAND.primary,
    color: "#ffffff",
    fontSize: "15px",
    fontWeight: 600,
    borderRadius: "8px",
    padding: "12px 22px",
    textDecoration: "none",
    display: "inline-block",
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
    borderRadius: "8px",
    padding: "14px 20px",
    display: "inline-block",
    margin: "0 0 24px",
  } as const,
  footer: {
    padding: "20px 32px 28px",
    borderTop: `1px solid ${BRAND.border}`,
    backgroundColor: BRAND.background,
  } as const,
  footerText: {
    fontSize: "12px",
    color: BRAND.subtle,
    lineHeight: 1.5,
    margin: 0,
  } as const,
  smallNote: {
    fontSize: "13px",
    color: BRAND.subtle,
    lineHeight: 1.5,
    margin: "24px 0 0",
  } as const,
};
