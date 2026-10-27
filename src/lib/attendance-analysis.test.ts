import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { analyzeAttendance, validatedAttendancePairs, type AttendanceEvent } from "./attendance-analysis";
import { stockholmIso } from "./attendance-time";
const e = (id: string, type: string, ts: string): AttendanceEvent => ({ id, employee_id: "e1", type, ts });
describe("attendance review rules", () => {
  it("flags over 16 hours and keeps a 16 hour shift unflagged", () => {
    assert.equal(analyzeAttendance([e("1","in","2026-10-26T06:00:00Z"),e("2","out","2026-10-26T22:00:00Z")]).length,0);
    assert.equal(analyzeAttendance([e("1","in","2026-10-26T06:00:00Z"),e("2","out","2026-10-26T22:01:00Z")])[0].blocking,true);
  });
  it("does not flag a normal active shift or night shift", () => {
    assert.equal(analyzeAttendance([e("1","in","2026-10-26T21:00:00Z")], new Set(), Date.parse("2026-10-27T05:00:00Z")).length,0);
    assert.equal(analyzeAttendance([e("1","in","2026-10-26T21:00:00Z"),e("2","out","2026-10-27T05:00:00Z")]).length,0);
  });
  it("requires missing checkins and checkouts to be resolved", () => {
    assert.equal(analyzeAttendance([e("1","out","2026-10-26T16:00:00Z")])[0].kind,"missing_in");
    assert.equal(analyzeAttendance([e("1","in","2026-10-26T06:00:00Z")],new Set(),Date.parse("2026-10-27T06:00:00Z"))[0].kind,"missing_out");
  });
  it("keeps duplicate taps effectless but reviewable", () => {
    const issues = analyzeAttendance([e("1","in","2026-10-26T06:00:00Z"),e("2","in","2026-10-26T07:00:00Z"),e("3","out","2026-10-26T16:00:00Z"),e("4","out","2026-10-26T16:01:00Z")]);
    assert.deepEqual(issues.map(i => [i.kind,i.blocking]),[["duplicate_in",false],["duplicate_out",false]]);
  });
  it("a changed timestamp invalidates earlier review", () => {
    const events = [e("1","in","2026-10-26T06:00:00Z"),e("2","out","2026-10-27T06:00:00Z")];
    const key = analyzeAttendance(events)[0].key;
    assert.equal(analyzeAttendance(events,new Set([key]))[0].reviewed,true);
    assert.equal(analyzeAttendance([events[0],{...events[1],ts:"2026-10-27T07:00:00Z"}],new Set([key]))[0].reviewed,false);
  });
  it("never re-pairs events after excluding an unresolved shift", () => {
    const events = [e("1","in","2026-10-23T06:00:00Z"),e("2","in","2026-10-26T06:00:00Z"),e("3","out","2026-10-26T16:00:00Z"),e("4","out","2026-10-26T17:00:00Z"),e("5","in","2026-10-27T06:00:00Z"),e("6","out","2026-10-27T14:00:00Z")];
    const issues = analyzeAttendance(events);
    assert.deepEqual(issues.map(i => i.kind),["missing_out","duplicate_out"]);
    assert.deepEqual(validatedAttendancePairs(events,issues).map(e => e.id),["2","3","5","6"]);
    const long = [e("1","in","2026-10-26T06:00:00Z"),e("2","out","2026-10-27T06:00:00Z")];
    assert.deepEqual(validatedAttendancePairs(long,analyzeAttendance(long)),[]);
  });
  it("converts Swedish winter/summer time without device timezone", () => {
    assert.equal(stockholmIso("2026-10-26T07:00"),"2026-10-26T06:00:00.000Z");
    assert.equal(stockholmIso("2026-10-05T07:00"),"2026-10-05T05:00:00.000Z");
    assert.throws(() => stockholmIso("2026-10-25T02:30"));
    assert.equal(stockholmIso("2026-10-25T02:30","winter"),"2026-10-25T01:30:00.000Z");
    assert.throws(() => stockholmIso("2026-03-29T02:30"));
  });

  it("forgotten checkout is flagged and next day's shift stays separate", () => {
    const events = [e("1","in","2026-10-26T06:00:00Z"),e("2","in","2026-10-27T06:00:00Z"),e("3","out","2026-10-27T15:00:00Z")];
    const issues = analyzeAttendance(events);
    assert.deepEqual(issues.map(i => [i.kind,i.events[0].id,i.blocking]),[["missing_out","1",true]]);
    assert.deepEqual(validatedAttendancePairs(events,issues).map(x => x.id),["2","3"]);
  });
});
