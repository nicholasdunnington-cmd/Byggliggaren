/** UI confirmation only; project access and deletion remain enforced by existing RLS. */
export function projectDeleteConfirmed(input: {
  construction: boolean;
  step: 1 | 2;
  exportAcknowledged: boolean;
  text: string;
}): boolean {
  if (input.construction && (input.step !== 2 || !input.exportAcknowledged)) return false;
  return input.text.trim().toUpperCase() === (input.construction ? "RADERA PERMANENT" : "TA BORT");
}