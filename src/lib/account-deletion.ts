// Regler för att radera sitt eget konto. Webbläsarsäker: delas av sidan, serverfunktionen och testerna.

export const ACCOUNT_DELETE_WORD = "RADERA";
export const PASSWORD_MIN_LENGTH = 10;

export type AccountDeletionBlock = "owns_projects" | "admin" | null;
export type AccountDeletionScope = "all" | "entreprenadkoll";

/**
 * Ett konto som äger projekt får aldrig raderas: stämplingar och uppgifter som
 * ska kunna visas för Skatteverket hör till projektet och måste finnas kvar.
 */
export function accountDeletionBlock(input: { ownedProjects: number; isAdmin: boolean }): AccountDeletionBlock {
  if (input.ownedProjects > 0) return "owns_projects";
  if (input.isAdmin) return "admin";
  return null;
}

/**
 * På Entreprenadkoll gäller inte spärren för projekt med personalliggare:
 * användaren kan alltid ta bort sitt Entreprenadkoll-konto. Själva inloggningen
 * tas bara bort när kontot inte äger projekt i de andra tjänsterna och inte är admin.
 */
export function accountDeletionPlan(input: {
  ownedProjects: number;
  isAdmin: boolean;
  scope: AccountDeletionScope;
}): { block: AccountDeletionBlock; deleteAuthUser: boolean } {
  if (input.scope === "entreprenadkoll") {
    return { block: null, deleteAuthUser: input.ownedProjects === 0 && !input.isAdmin };
  }
  const block = accountDeletionBlock(input);
  return { block, deleteAuthUser: block === null };
}

export function accountDeleteConfirmed(typed: string): boolean {
  return typed.trim().toUpperCase() === ACCOUNT_DELETE_WORD;
}

export function accountDeletionBlockMessage(block: Exclude<AccountDeletionBlock, null>): string {
  return block === "owns_projects"
    ? "Kontot äger projekt med personalliggare som måste sparas. Kontot kan därför inte raderas ännu."
    : "Ett administratörskonto för tjänsten kan inte raderas här.";
}

/** Aktivt Entreprenadkoll-abonnemang ska avslutas innan kontot tas bort så att inga fler dragningar sker. */
export function ekSubscriptionToCancel(account: {
  stripe_subscription_id: string | null;
  stripe_env: string | null;
  subscription_status: string;
} | null | undefined): { id: string; environment: "sandbox" | "live" } | null {
  if (!account?.stripe_subscription_id) return null;
  if (!["active", "trialing", "past_due"].includes(account.subscription_status)) return null;
  return { id: account.stripe_subscription_id, environment: account.stripe_env === "sandbox" ? "sandbox" : "live" };
}
