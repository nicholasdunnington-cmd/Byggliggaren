/** Contact details a signed-in person has chosen to give us; shared by Mitt konto, Entreprenadkoll's Företagsuppgifter and the paused check-in page. */
export type AccountContact = { full_name: string; contact_email: string; contact_phone: string };
type Stored = { [K in keyof AccountContact]?: string | null };
export type FirmContact = { firm_contact?: string | null; firm_email?: string | null; firm_phone?: string | null };

const clean = (value: string | null | undefined) => (value ?? "").trim();

/** Apple's "Hide My Email" relay: it forwards mail but tells nobody who the person is. */
export const isHiddenAppleEmail = (email: string | null | undefined) => /@privaterelay\.appleid\.com$/i.test(clean(email));

/** The first address a person can actually read; relay addresses are never shown. */
export function visibleEmail(...candidates: (string | null | undefined)[]): string {
  return candidates.map(clean).find(email => email && !isHiddenAppleEmail(email)) ?? "";
}

/** The line staff see when a workplace is paused: the owner's name and a readable address, or nothing at all. */
export function ownerContactLine(owner: { fullName?: string | null; contactEmail?: string | null; receiptEmail?: string | null; loginEmail?: string | null }): string | null {
  const name = clean(owner.fullName);
  const email = visibleEmail(owner.contactEmail, owner.receiptEmail, owner.loginEmail);
  if (name && email) return `${name} (${email})`;
  return name || email || null;
}

/** Ask for a real address only when the sign-in address is hidden and none has been given anywhere. */
export function needsContactEmail(loginEmail: string | null | undefined, ...saved: (string | null | undefined)[]): boolean {
  return isHiddenAppleEmail(loginEmail) && !visibleEmail(...saved);
}

/** Each empty field is filled from the other place the person has already answered, so nothing is typed twice. */
export function mergeContact(own: Stored | null | undefined, firm: FirmContact | null | undefined): AccountContact {
  return {
    full_name: clean(own?.full_name) || clean(firm?.firm_contact),
    contact_email: clean(own?.contact_email) || clean(firm?.firm_email),
    contact_phone: clean(own?.contact_phone) || clean(firm?.firm_phone),
  };
}

/** Only the fields that are still empty on the account; an answer already saved is never overwritten from elsewhere. */
export function missingContactPatch(own: Stored | null | undefined, offered: AccountContact): Partial<AccountContact> {
  const patch: Partial<AccountContact> = {};
  if (!clean(own?.full_name) && clean(offered.full_name)) patch.full_name = clean(offered.full_name);
  if (!clean(own?.contact_email) && clean(offered.contact_email)) patch.contact_email = clean(offered.contact_email);
  if (!clean(own?.contact_phone) && clean(offered.contact_phone)) patch.contact_phone = clean(offered.contact_phone);
  return patch;
}
