// Safety roles live as tags in the existing free-text role field, so no stored data changes shape.
export const SAFETY_ROLES = ["BAS-U", "BAS-P", "Skyddsombud"] as const;
export type SafetyRole = (typeof SAFETY_ROLES)[number];

const SEP = /\s*[·,]\s*/;

export function splitRole(role: string | null | undefined) {
  const parts = (role ?? "").split(SEP).map((p) => p.trim()).filter(Boolean);
  const tags = SAFETY_ROLES.filter((t) => parts.some((p) => p.toLowerCase() === t.toLowerCase()));
  const base = parts.filter((p) => !SAFETY_ROLES.some((t) => t.toLowerCase() === p.toLowerCase())).join(", ");
  return { base, tags: tags as SafetyRole[] };
}

export function joinRole(base: string, tags: string[]) {
  const valid = SAFETY_ROLES.filter((t) => tags.includes(t));
  return [...valid, base.trim()].filter(Boolean).join(" · ");
}

export function safetyRank(role: string | null | undefined) {
  const { tags } = splitRole(role);
  return tags.length ? SAFETY_ROLES.indexOf(tags[0]!) : SAFETY_ROLES.length;
}
