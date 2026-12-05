// Regler för att radera sitt eget konto. Webbläsarsäker: delas av sidan, serverfunktionen och testerna.

export const ACCOUNT_DELETE_WORD = "RADERA";
export const PASSWORD_MIN_LENGTH = 10;

export type AccountDeletionBlock = "owns_projects" | "admin" | null;

/**
 * Ett konto som äger projekt får aldrig raderas: stämplingar och uppgifter som
 * ska kunna visas för Skatteverket hör till projektet och måste finnas kvar.
 */
export function accountDeletionBlock(input: { ownedProjects: number; isAdmin: boolean }): AccountDeletionBlock {
  if (input.ownedProjects > 0) return "owns_projects";
  if (input.isAdmin) return "admin";
  return null;
}

export function accountDeleteConfirmed(typed: string): boolean {
  return typed.trim().toUpperCase() === ACCOUNT_DELETE_WORD;
}

export function accountDeletionBlockMessage(block: Exclude<AccountDeletionBlock, null>): string {
  return block === "owns_projects"
    ? "Kontot äger projekt med personalliggare som måste sparas. Kontot kan därför inte raderas ännu."
    : "Ett administratörskonto för tjänsten kan inte raderas här.";
}
