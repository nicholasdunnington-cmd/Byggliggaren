import { Children, cloneElement, isValidElement, type ReactNode } from "react";

/**
 * Speglar Byggliggarens avtalstext till Pizzaregistret genom ordbyte vid rendering,
 * så att en framtida ändring i Byggliggarens avtal automatiskt gäller båda sajterna.
 */
const REPLACEMENTS: [RegExp, string][] = [
  [/info@byggliggaren\.com/g, "info@pizzaregistret.se"],
  [/byggliggaren\.com/g, "pizzaregistret.se"],
  [/Byggliggaren/g, "Pizzaregistret"],
  [/inom byggverksamhet/g, "inom restaurangverksamhet"],
  [/byggverksamhet/g, "restaurangverksamhet"],
  [/byggarbetsplatsen/g, "verksamheten"],
  [/byggarbetsplatser/g, "verksamheter"],
  [/byggarbetsplats/g, "verksamhet"],
  [/byggprojekt/g, "verksamheter"],
  [/projektansvarig/g, "verksamhetsansvarig"],
  [/projektets/g, "verksamhetens"],
  [/projektet/g, "verksamheten"],
  [/Projekt/g, "Verksamhet"],
  [/\bprojekt\b/g, "verksamhet"],
];

function swap(s: string, replacements: [RegExp, string][]) {
  return replacements.reduce((acc, [re, to]) => acc.replace(re, to), s);
}

/** restaurangboken.se: speglar Byggliggarens avtalstext med eget varumärke och pris. */
const LOGGEN_REPLACEMENTS: [RegExp, string][] = [
  [/info@byggliggaren\.com/g, "info@restaurangboken.se"],
  [/byggliggaren\.com/g, "restaurangboken.se"],
  [/Byggliggaren/g, "restaurangboken.se"],
  [/inom byggverksamhet/g, "inom restaurang- och caféverksamhet"],
  [/byggverksamhet/g, "restaurang- och caféverksamhet"],
  [/byggarbetsplatsen/g, "verksamheten"],
  [/byggarbetsplatser/g, "verksamheter"],
  [/byggarbetsplats/g, "verksamhet"],
  [/byggprojekt/g, "verksamheter"],
  [/projektansvarig/g, "verksamhetsansvarig"],
  [/projektets/g, "verksamhetens"],
  [/projektet/g, "verksamheten"],
  [/Projekt/g, "Verksamhet"],
  [/\bprojekt\b/g, "verksamhet"],
  [/299 kr per månad och aktivt (?:projekt|verksamhet), exklusive moms\./g, "849 kr per månad och abonnemang, exklusive moms. Upp till tre verksamhetsställen ingår i samma abonnemang."],
  [/299 kr/g, "849 kr"],
  [/373,75 kr/g, "1 061,25 kr"],
];

function walk(node: ReactNode, replacements: [RegExp, string][]): ReactNode {
  if (typeof node === "string") return swap(node, replacements);
  if (Array.isArray(node)) return node.map((n) => walk(n, replacements));
  if (isValidElement<{ children?: ReactNode; href?: string }>(node)) {
    const props: Record<string, unknown> = {};
    if (node.props.children !== undefined) props.children = Children.map(node.props.children, (c) => walk(c, replacements));
    if (typeof node.props.href === "string") props.href = swap(node.props.href, replacements);
    return cloneElement(node, props);
  }
  return node;
}

export function BrandedLegal({ pizza, loggen, children }: { pizza?: boolean; loggen?: boolean; children: ReactNode }) {
  if (loggen) return <>{walk(children, LOGGEN_REPLACEMENTS)}</>;
  return <>{pizza ? walk(children, REPLACEMENTS) : children}</>;
}
