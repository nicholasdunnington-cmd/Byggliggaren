/** Browser-safe schedule helpers shared by the manager's Schema page and the employee's Mina pass. */
export const DEPARTMENTS = ["Matsal", "Kök", "Bar", "Disk"] as const;

/** Quick shift templates; all end the same day because a shift cannot cross midnight. */
export const SHIFT_PRESETS = [
  { label: "Lunch", start: "10:30", end: "15:30" },
  { label: "Kväll", start: "16:00", end: "23:00" },
  { label: "Heldag", start: "10:00", end: "22:00" },
] as const;

export type DepartmentKey = "matsal" | "kok" | "bar" | "disk" | "ovrigt";

/** Colour key for a department; unknown or older department names share one neutral colour. */
export function departmentKey(department: string | null | undefined): DepartmentKey {
  switch ((department ?? "").trim().toLowerCase()) {
    case "matsal": return "matsal";
    case "kök": return "kok";
    case "bar": return "bar";
    case "disk": return "disk";
    default: return "ovrigt";
  }
}

const minutes = (time: string): number => {
  const [h, m] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

export function shiftHours(shift: { start_time: string; end_time: string }): number {
  return Math.max(0, (minutes(shift.end_time) - minutes(shift.start_time)) / 60);
}

/**
 * A manager may put a shift out as open only when staff can already see it, it has not passed,
 * and it is not already offered or waiting for approval.
 */
export function canOpenForCover(shift: { published: boolean; shift_date: string }, today: string, hasActiveSwap: boolean): boolean {
  return shift.published && shift.shift_date >= today && !hasActiveSwap;
}

/** Which day tab the phone view opens on: today when the week contains it, otherwise Monday. */
export function initialDayIndex(days: string[], today: string): number {
  const i = days.indexOf(today);
  return i >= 0 ? i : 0;
}
