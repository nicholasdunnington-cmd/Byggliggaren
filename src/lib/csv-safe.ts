/**
 * Browser-safe: gemensam cell för CSV-exporter.
 * Text som börjar med =, +, -, @, tabb eller radbrytning tolkas som formel av Excel; den får ett
 * inledande ' så att den läses som text. Rena tal (även negativa) lämnas orörda.
 */
const FORMULA_START = /^[=+\-@\t\r\n]/;
const PLAIN_NUMBER = /^-?\d+(?:[.,]\d+)?$/;

export function csvText(value: unknown): string {
  const text = String(value ?? "");
  return FORMULA_START.test(text) && !PLAIN_NUMBER.test(text) ? `'${text}` : text;
}

export function csvCell(value: unknown): string {
  return `"${csvText(value).replace(/"/g, '""')}"`;
}
