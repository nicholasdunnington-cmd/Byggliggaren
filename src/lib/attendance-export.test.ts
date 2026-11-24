import { it } from "node:test";
import assert from "node:assert/strict";
import { buildSkvXml, type SkvAudit } from "./skv-xml";
const project = {id:"p",skv_id:"123",org_nr:"123",byggherre:"Test"};
const rows = [{id:"c",employee_id:"e",type:"out",ts:"2026-10-20T14:00:00Z",employees:{name:"Test",personal_number:"",companies:{name:"Test",org_nr:"123"}}}];
const audits: SkvAudit[] = [
  {id:"a1",check_in_id:"c",created_at:"2026-10-27T08:00:00Z",action:"create",old_ts:null,old_type:null,new_ts:"2026-10-21T06:00:00Z",new_type:"out",reason:"Testtillägg",editor_name:"Testadmin",editor_identity:"test"},
  {id:"a2",check_in_id:"c",created_at:"2026-10-27T08:01:00Z",action:"edit",old_ts:"2026-10-21T06:00:00Z",old_type:"out",new_ts:"2026-10-20T14:00:00Z",new_type:"out",reason:"Teständring",editor_name:"Testadmin",editor_identity:"test"},
];
it("includes original and correction when the original was moved outside the period", () => {
  const xml=buildSkvXml(project,rows,{mode:"period",from:"2026-10-21T00:00:00Z",to:"2026-10-21T23:59:59Z",audits});
  assert.ok(xml.includes('AktivitetsID="c"'));
  assert.ok(xml.includes('AktivitetsID="a2"'));
  assert.ok(xml.includes("Teständring"));
});
it("records late additions with the actual logging date and actor", () => {
  const xml=buildSkvXml(project,rows,{mode:"total",audits});
  assert.ok(xml.includes("Efterhandsregistrering: Testtillägg"));
  assert.ok(xml.includes("Testadmin"));
  assert.ok(xml.includes("2026-10-27"));
  assert.ok(xml.includes("2026-10-21"));
});
it("uses the developer number rather than the main contractor number", () => {
  const xml = buildSkvXml({ ...project, byggherre_org_nr: '556000-0001', org_nr: '556000-0002' }, [], { mode: 'total' });
  assert.ok(xml.includes('<Organisationsnummer>556000-0001</Organisationsnummer>'));
  assert.ok(!xml.includes('556000-0002'));
});
it("never invents the missing developer number on older projects", () => {
  const xml = buildSkvXml({ ...project, org_nr: '556000-0002' }, [], { mode: 'total' });
  assert.ok(xml.includes('<Organisationsnummer></Organisationsnummer>'));
  assert.ok(!xml.includes('556000-0002'));
});