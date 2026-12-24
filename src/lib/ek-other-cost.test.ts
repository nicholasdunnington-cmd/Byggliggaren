import { describe, expect, it } from "vitest";
import { invoiceBasis, rotEstimate } from "./ek-jobs";
import { basisLabour } from "./ek-basis-pdf";
import { exportRow } from "./ek-export";
import { priceValues } from "../components/entreprenadkoll/EkJobForm";

const priced = { description: "Byte av kök", price_model: "fast" as const, price: "35 000", material: "10 000", other: "2 500", otherLabel: "Bortforsling", markup: "12", rate: "700" };
const job = { ...priceValues(priced)!, status: "godkant", rot_eligible: true };
describe("övriga kostnader i offerten", () => {
  it("lägger övrigt till totalen och sparar benämningen separat", () => {
    expect(priceValues(priced)).toMatchObject({ fixed_price: 47500, material_price: 10000, other_price: 2500, other_label: "Bortforsling" });
  });
  it("räknar ROT bara på de 35 000 kronorna för arbete", () => {
    expect(rotEstimate(job)).toMatchObject({ labour: 35000, deduction: 10500, toPay: 37000 });
    expect(rotEstimate({ ...job, rot_eligible: false })).toBeNull();
  });
  it("håller övriga kostnader utanför arbetet i fakturaunderlaget", () => {
    const basis = invoiceBasis(job, [], null, null);
    expect(basis.total).toBe(47500);
    expect(basis.fixedOther).toBe(2500);
    expect(basisLabour(basis)).toBe(35000);
  });
  it("exporterar övrigt separat och delarna summerar till totalen", () => {
    const row = exportRow({ ...job, id: "test", customer_name: "Exempel", address: "", total_hours: null, material_total: null }, []);
    expect(row).toMatchObject({ labourExVat: 28000, materialExVat: 8000, otherExVat: 2000, total: 47500, totalExVat: 38000 });
  });
  it("tar bara med godkända övriga kostnader, även på tillägg", () => {
    const basis = invoiceBasis(job, [{ ...job, fixed_price: 1000, material_price: 0, other_price: 500 }, { ...job, status: "skickat" }], null, null);
    expect(basis.fixedOther).toBe(3000);
    expect(basisLabour(basis)).toBe(35500);
  });
  it("tar bort posten när den rensas och lämnar löpande räkning orörd", () => {
    expect(priceValues({ ...priced, other: "" })).toMatchObject({ fixed_price: 45000, other_price: null, other_label: null });
    expect(priceValues({ ...priced, price_model: "lopande" })).toMatchObject({ fixed_price: null, other_price: null, other_label: null, hourly_rate: 700 });
  });
  it("stoppar felaktiga belopp i övrig kostnad", () => {
    expect(priceValues({ ...priced, other: "-1" })).toBeNull();
    expect(priceValues({ ...priced, other: "abc" })).toBeNull();
  });
});
