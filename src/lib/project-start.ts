/** Browser-safe rules for the simplified first-project start (Byggliggaren and Restaurangboken). */

export const AUTO_OPEN_SESSION_KEY = "byggliggaren-new-project-offered";

const SIMPLE_START_BRANDS = ["byggliggaren", "personalloggen"];

/** The short form (name first, the rest folded away) is used on Byggliggaren and Restaurangboken; Pizzaregistret keeps its full form. */
export function usesSimpleProjectStart(brand: string): boolean {
  return SIMPLE_START_BRANDS.includes(brand);
}

/** The terms box starts ticked (visible, can be unticked) where the short form is used, so the start never stops on an error message. */
export function termsStartAccepted(brand: string): boolean {
  return usesSimpleProjectStart(brand);
}

/** Open the new-project form by itself once per browser session for a signed-in user without any project. */
export function shouldAutoOpenNewProject(input: {
  brand: string;
  loaded: boolean;
  projectCount: number;
  alreadyOffered: boolean;
  /** Restaurangboken: upplagd som personal någonstans. Personal ska inte mötas av ett formulär för ny verksamhet. */
  staff?: boolean;
}): boolean {
  return usesSimpleProjectStart(input.brand) && input.loaded && input.projectCount === 0 && !input.alreadyOffered && !input.staff;
}

/**
 * Restaurangboken: den som är upplagd som personal men inte hanterar någon verksamhet
 * landar på Mina pass efter inloggning; ägare och administratörer landar på sina verksamheter.
 */
export function startsOnMyShifts(input: { brand: string; projectCount: number; staffCount: number }): boolean {
  return input.brand === "personalloggen" && input.projectCount === 0 && input.staffCount > 0;
}

/** Presentation only: never changes project permissions or the checkout flow. */
export function shouldShowColleaguePrompt(input: {
  brand: string;
  onOverview: boolean;
  active: boolean;
  isOwner: boolean;
  projectId: string;
  confirmedProjectId: string | null;
}): boolean {
  return input.brand === "byggliggaren" && input.onOverview && input.active && input.isOwner && input.confirmedProjectId === input.projectId;
}

/** The new-project form is a page of its own only in the App Store app; the browser and the home-screen web app keep the dialog. */
export function opensNewProjectAsPage(input: { native: boolean; requested: boolean }): boolean {
  return input.native && input.requested;
}
