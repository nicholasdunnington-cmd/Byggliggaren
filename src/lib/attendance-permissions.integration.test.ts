import { it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { createClient } from "@supabase/supabase-js";

// Opt-in against the isolated TEST fixture; no real employee timestamps are changed.
const enabled = process.env.ATTENDANCE_INTEGRATION_TEST === "1";
it("only project administrators can correct and stale edits cannot overwrite history", { skip: !enabled }, async () => {
  const minted = JSON.parse(readFileSync(`${homedir()}/.cache/lovable-auth/session.json`,"utf8"));
  const config = readFileSync(".env","utf8");
  const get = (key: string) => config.match(new RegExp(`^${key}=[\"']?([^\"'\\n]+)`,"m"))?.[1];
  const url = get("VITE_SUPABASE_URL"); const key = get("VITE_SUPABASE_PUBLISHABLE_KEY");
  assert.ok(url && key);
  const db = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${minted.session.access_token}`}}});
  const project = "a3952941-bba4-41d6-b75c-034383a16e0f";
  const owner = await db.rpc("is_project_attendance_admin",{_user:minted.session.user.id,_project:project});
  assert.equal(owner.error,null); assert.equal(owner.data,true);
  const stranger = await db.rpc("is_project_attendance_admin",{_user:"00000000-0000-0000-0000-000000000001",_project:project});
  assert.equal(stranger.data,false);
  const notProjectAdmin = await db.rpc("is_project_attendance_admin",{_user:minted.session.user.id,_project:"00000000-0000-0000-0000-000000000001"});
  assert.equal(notProjectAdmin.data,false);
  const stale = await db.rpc("edit_check_in_checked",{_check_in_id:"e976c78a-841a-4eea-8e65-19e01a1f1478",_expected_ts:"2026-10-21T06:00:00Z",_expected_type:"out",_expected_audit_id:null,_new_ts:"2026-10-20T13:00:00Z",_new_type:"out",_reason:"Stale test must be rejected"});
  assert.ok(stale.error); assert.match(stale.error.message,/ändrats/);
  const missingReason = await db.rpc("add_check_in",{_project_id:project,_employee_id:"d1878ce5-1a36-4459-8c20-3d6af0216897",_ts:"2026-10-20T06:00:00Z",_type:"in",_reason:""});
  assert.ok(missingReason.error); assert.match(missingReason.error.message,/anledning/);
  const before = await db.from("check_in_audits").select("id,reason").eq("check_in_id","e976c78a-841a-4eea-8e65-19e01a1f1478").order("id");
  assert.ok(before.data?.length);
  await db.from("check_in_audits").update({reason:"Unauthorized test must not persist"}).eq("check_in_id","e976c78a-841a-4eea-8e65-19e01a1f1478");
  const after = await db.from("check_in_audits").select("id,reason").eq("check_in_id","e976c78a-841a-4eea-8e65-19e01a1f1478").order("id");
  assert.deepEqual(after.data,before.data);
});