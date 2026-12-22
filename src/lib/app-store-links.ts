/**
 * Butikslänkar för apparna. `null` betyder att appen ännu inte är godkänd i
 * butiken: märket visas då utan länk. Fyll i adressen när appen är ute.
 */
export type StoreLinks = { appStore: string | null; googlePlay: string | null };

export const BYGGLIGGAREN_STORE_LINKS: StoreLinks = {
  appStore: "https://apps.apple.com/se/app/byggliggaren-personalliggare/id6843919611",
  googlePlay: "https://play.google.com/store/apps/details?id=com.byggliggaren.app",
};

export const RESTAURANGBOKEN_STORE_LINKS: StoreLinks = {
  appStore: "https://apps.apple.com/se/app/restaurangboken/id6845194628",
  googlePlay: "https://play.google.com/store/apps/details?id=se.restaurangboken.app",
};

/** Separate from referral rewards: all users may leave an honest review. */
export const ENTREPRENADKOLL_REVIEW_LINKS: StoreLinks = {
  appStore: "https://apps.apple.com/se/app/id6849663364?action=write-review",
  googlePlay: "https://play.google.com/store/apps/details?id=se.entreprenadkoll.app",
};
