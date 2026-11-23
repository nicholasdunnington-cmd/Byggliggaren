import { it } from "node:test";
import assert from "node:assert/strict";
import { summarizeForClient } from "./client-report";

const groups: any = [
  { company_name: "Tak AB", company_org_nr: "556000-0001", total: 16, employees: [
    { employee_id: "a", name: "A", personal_number: "19800101-1234", total: 8, days: [{ date: "2026-11-02", hours: 8 }] },
    { employee_id: "b", name: "B", personal_number: "19800101-5678", total: 8, days: [{ date: "2026-11-02", hours: 8 }] },
  ] },
  { company_name: "El AB", company_org_nr: null, total: 24, employees: [
    { employee_id: "c", name: "C", personal_number: "", total: 24, days: [{ date: "2026-11-02", hours: 8 }, { date: "2026-11-03", hours: 8 }, { date: "2026-11-04", hours: 8 }] },
  ] },
];

it("sammanställer per företag, flest timmar först", () => {
  const r = summarizeForClient(groups);
  assert.equal(r.rows[0]?.company, "El AB");
  assert.equal(r.hours, 40); assert.equal(r.people, 3); assert.equal(r.personDays, 5);
});
it("dagar räknar kalenderdagar per företag, inte per person", () => assert.equal(summarizeForClient(groups).rows[1]?.days, 1));
it("rapporten innehåller aldrig personnummer", () => assert.ok(!JSON.stringify(summarizeForClient(groups)).includes("1234")));

import { payrollImportCsv } from "./restaurant-ob";
it("lönefilen har en rad per löneart och hoppar över nollor", () => {
  const csv = payrollImportCsv([{ name: "Ana", personal_number: "19900101-1111", ordinary: 10, weekday: 2.5, weekend: 0, night: 0, total: 12.5, shifts: 2, meals: 2 }], "2026-11");
  const lines = csv.split("\r\n");
  assert.equal(lines.length, 4);
  assert.ok(lines.includes('2026-11;"19900101-1111";"Ana";OB vardag;2,50;tim'));
  assert.ok(!csv.includes("OB helg"));
});
