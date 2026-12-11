/**
 * Butikslänkar för apparna. `null` betyder att appen ännu inte är godkänd i
 * butiken: märket visas då utan länk. Fyll i adressen när appen är ute.
 */
export type StoreLinks = { appStore: string | null; googlePlay: string | null };

export const BYGGLIGGAREN_STORE_LINKS: StoreLinks = {
  appStore: null,
  googlePlay: null,
};

export const RESTAURANGBOKEN_STORE_LINKS: StoreLinks = {
  appStore: null,
  googlePlay: null,
};
