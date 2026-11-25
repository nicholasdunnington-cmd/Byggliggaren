/** Browser-safe rules for the simplified first-project start (Byggliggaren only). */

export const AUTO_OPEN_SESSION_KEY = "byggliggaren-new-project-offered";

/** The short form (project name first, the rest folded away) is only used on Byggliggaren. */
export function usesSimpleProjectStart(brand: string): boolean {
  return brand === "byggliggaren";
}

/** Open "Nytt projekt" by itself once per browser session for a signed-in user without any project. */
export function shouldAutoOpenNewProject(input: {
  brand: string;
  loaded: boolean;
  projectCount: number;
  alreadyOffered: boolean;
}): boolean {
  return usesSimpleProjectStart(input.brand) && input.loaded && input.projectCount === 0 && !input.alreadyOffered;
}
