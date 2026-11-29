import { tempOk, type SelfcheckPoint } from "./selfcheck";

/** Entry shortcuts only: never prefill, sign or change the customer's limits. */
export function quickTemperatures(point: Pick<SelfcheckPoint, "kind" | "min_temp" | "max_temp">): number[] {
  if (point.kind !== "temp") return [];
  const { min_temp: min, max_temp: max } = point;
  let values: number[] = [];
  if (max != null && max < 0) values = [max, max - 2, max - 4];
  else if (max != null) {
    const start = Math.min(3, max - 3);
    values = [start, start + 1, start + 2];
  } else if (min != null) values = [min, min + 5, min + 10];
  return values.filter((n) => n >= -60 && n <= 300 && tempOk(n, min, max));
}