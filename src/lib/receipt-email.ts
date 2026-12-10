/** Adressen betalningsleverantörens kundprofil ska ha: kundens valda kvittoadress, annars inloggningsadressen. */
export function stripeBillingEmail(receiptEmail: string | null | undefined, loginEmail: string | null | undefined): string | null {
  const chosen = receiptEmail?.trim();
  if (chosen) return chosen;
  return loginEmail?.trim() || null;
}
