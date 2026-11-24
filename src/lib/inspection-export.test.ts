import { it } from "node:test";
import assert from "node:assert/strict";
import { inspectionRecords, buildInspectionCsv } from "./export";
const project = { id:"p", name:"Projekt 10603", address:"Automobilgatan 1", city:"Nacka", skv_id:"PL123", byggherre:"Byggherre AB", huvudentreprenor:"Entreprenör AB", org_nr:"556000-0001" };
const rows = [{id:"c",employee_id:"e",ts:"2026-10-28T08:00:13Z",type:"out",employees:{name:"Testperson",personal_number:"19900101-1234",companies:{name:"Underentreprenör AB",org_nr:"556000-0002"}}}];
const audits = [{id:"a",check_in_id:"c",created_at:"2026-10-28T08:30:15Z",action:"edit",old_ts:"2026-10-28T07:00:12Z",old_type:"in",new_ts:rows[0].ts,new_type:"out",reason:"Fel stämpling",editor_name:"Projektadmin",editor_identity:"admin@example.test"}];
it("retains project, employer and personal identifiers in control exports",()=>{
  const record=inspectionRecords(rows,{project}).events[0];
  assert.deepEqual(record.slice(0,14),["Projekt 10603","Automobilgatan 1","Nacka","PL123","Byggherre AB","Entreprenör AB","556000-0001","Hela historiken","c","Testperson","19900101-1234","Underentreprenör AB","556000-0002",""]);
});
it("retains original seconds, corrected values, actor, reason and linked audit",()=>{
  const result=inspectionRecords(rows,{project,audits});
  assert.deepEqual(result.events[0].slice(15,19),["2026-10-28 09:00:13","UT","2026-10-28 08:00:12","IN"]);
  assert.deepEqual(result.changes[0].slice(19,26),["a","2026-10-28 09:30:15","Projektadmin","admin@example.test","2026-10-28 08:00:12 IN","2026-10-28 09:00:13 UT","Fel stämpling"]);
});
it("keeps unfilled customer identification empty and still exports",()=>{
  const result=inspectionRecords([{...rows[0],employees:{name:"Testperson",personal_number:"",companies:{name:"Företag",org_nr:""}}}],{project});
  assert.equal(result.events[0][10],""); assert.equal(result.events[0][12],"");
  assert.equal(result.events.length,1);
});
it("includes all events beyond fifty and only audits belonging to the exported rows",()=>{
  const many=Array.from({length:101},(_,i)=>({...rows[0],id:String(i)}));
  const result=inspectionRecords(many,{project,audits});
  assert.equal(result.events.length,101); assert.equal(result.changes.length,0);
  assert.equal(buildInspectionCsv(many,{project}).split("\r\n").length,102);
});
it("keeps every correction and late addition in their registered order",()=>{
  const result=inspectionRecords(rows,{project,audits:[{...audits[0],id:"b",created_at:"2026-10-28T08:31:00Z",reason:"Andra rättelsen"}, {...audits[0],id:"create",created_at:"2026-10-28T06:00:00Z",action:"create",old_ts:null,old_type:null,reason:"Komplettering"},audits[0]]});
  assert.deepEqual(result.changes.map(r=>[r[14],r[19],r[25]]),[["Tillägg","create","Komplettering"],["Rättelse","a","Fel stämpling"],["Rättelse","b","Andra rättelsen"]]);
});
it("keeps developer and contractor numbers separate in events and corrections", () => {
  const result = inspectionRecords(rows, { project: { ...project, byggherre_org_nr: '556000-0099' }, audits });
  assert.equal(result.events[0]?.[6], '556000-0001');
  assert.equal(result.events[0]?.[26], '556000-0099');
  assert.equal(result.changes[0]?.[26], '556000-0099');
});