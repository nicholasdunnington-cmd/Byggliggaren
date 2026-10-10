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

function swap(s: string) {
  return REPLACEMENTS.reduce((acc, [re, to]) => acc.replace(re, to), s);
}

function walk(node: ReactNode): ReactNode {
  if (typeof node === "string") return swap(node);
  if (Array.isArray(node)) return node.map(walk);
  if (isValidElement<{ children?: ReactNode; href?: string }>(node)) {
    const props: Record<string, unknown> = {};
    if (node.props.children !== undefined) props.children = Children.map(node.props.children, walk);
    if (typeof node.props.href === "string") props.href = swap(node.props.href);
    return cloneElement(node, props);
  }
  return node;
}

export function BrandedLegal({ pizza, children }: { pizza: boolean; children: ReactNode }) {
  return <>{pizza ? walk(children) : children}</>;
}
