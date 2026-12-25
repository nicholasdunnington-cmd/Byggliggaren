import { companyOrgNr } from "./ek-jobs";

/** Only a confirmed registered company gets an automatically derived Swedish VAT number. */
export function ekRegisteredVat(orgNr: string, vatStatus: string | null): string {
  const company = companyOrgNr(orgNr);
  return company && vatStatus === "Registrerad" ? `SE${company.replace(/\D/g, "")}01` : "";
}

export function ekNormalizeVat(value: string): string {
  return value.replace(/\s/g, "").toUpperCase();
}

export function ekValidVat(value: string): boolean {
  return value === "" || /^SE\d{10}01$/.test(value);
}