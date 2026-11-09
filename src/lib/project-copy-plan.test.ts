import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { defaultCopyOptions, memberInvites, selectedCompanies, settingsSummary, type CopyCompany, type CopySettings } from "./project-copy-plan";

const fresh: CopySettings = { capture_location: false, enforce_location: false, location_radius_meters: 500, phonebook_enabled: false, autoCheckout: [] };
const companies: CopyCompany[] = [
  { id: "a", name: "Bygg AB", org_nr: "556000-0001", contact_person: null, phone: null, type: "huvud", employees: [] },
  { id: "b", name: "El AB", org_nr: null, contact_person: null, phone: null, type: "under", employees: [] },
];

describe("föra över från tidigare projekt", () => {
  it("bara företag som kunden valt följer med", () =>
    assert.deepEqual(selectedCompanies(companies, ["b"]).map((c) => c.id), ["b"]));
  it("ett nytt projekts standardinställningar räknas inte som något att föra över", () =>
    assert.deepEqual(settingsSummary(fresh), []));
  it("platskrav, automatisk utcheckning och telefonbok följer med när de är påslagna", () =>
    assert.deepEqual(
      settingsSummary({ ...fresh, enforce_location: true, capture_location: true, phonebook_enabled: true, autoCheckout: [{ weekday: 1, enabled: true, time_local: "17:00" }] }),
      ["Platskrav (inom 500 m)", "Automatisk utcheckning", "Telefonbok"],
    ));
  it("ägaren bjuds aldrig in till sitt eget projekt och samma adress bjuds bara in en gång", () =>
    assert.deepEqual(
      memberInvites([{ invited_email: "Agare@x.se", role: "admin" }, { invited_email: "chef@x.se", role: "admin" }, { invited_email: "CHEF@x.se", role: "viewer" }], "agare@x.se"),
      [{ invited_email: "chef@x.se", role: "admin" }],
    ));
  it("allt som finns är förvalt", () =>
    assert.deepEqual(defaultCopyOptions(companies, { ...fresh, phonebook_enabled: true }, [{ invited_email: "c@x.se", role: "admin" }]), { companyIds: ["a", "b"], settings: true, members: true }));
});
