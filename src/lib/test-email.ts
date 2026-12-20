/**
 * Browser-safe: addresses on domains reserved for documentation and testing (RFC 2606/6761).
 * They can never receive mail, and automated scanners use them to submit the sign-in form,
 * so they must not create accounts, sign-in mails or admin notices.
 * Keep in step with the database function `is_reserved_test_email`.
 */
export function isReservedTestEmail(email: string | null | undefined): boolean {
  const domain = (email ?? "").trim().toLowerCase().split("@")[1] ?? "";
  if (!domain) return false;
  return /(^|\.)example\.(com|org|net)$/.test(domain) || /(^|\.)(test|example|invalid|localhost)$/.test(domain);
}
