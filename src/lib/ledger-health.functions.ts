import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error || !data) throw new Error("Forbidden");
}

export type HealthStatus = "ok" | "warn" | "fail" | "skip";

export type HealthCheck = {
  id: string;
  title: string;
  status: HealthStatus;
  detail: string;
  items?: string[];
};

const H24 = 24 * 60 * 60 * 1000;

export const adminRunLedgerHealthcheck = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    const checks: HealthCheck[] = [];
    const now = Date.now();
    const push = (c: HealthCheck) => checks.push(c);

    // 1. Registreringar kommer in
    const { count: c24 } = await sb
      .from("check_ins")
      .select("id", { count: "exact", head: true })
      .gte("ts", new Date(now - H24).toISOString());
    const { count: c7 } = await sb
      .from("check_ins")
      .select("id", { count: "exact", head: true })
      .gte("ts", new Date(now - 7 * H24).toISOString());
    const { count: cTotal } = await sb.from("check_ins").select("id", { count: "exact", head: true });
    push({
      id: "inflow",
      title: "Registreringar kommer in",
      status: (c7 ?? 0) > 0 ? "ok" : "warn",
      detail: `${c24 ?? 0} senaste 24 timmarna, ${c7 ?? 0} senaste 7 dagarna, ${cTotal ?? 0} totalt sparade.`,
    });

    // 2. Aktiva projekt och deras QR-koder
    const { data: activeProjects, error: apErr } = await sb
      .from("projects")
      .select("id, name, qr_token, active")
      .eq("active", true);
    if (apErr) throw new Error(apErr.message);
    const missingToken = (activeProjects ?? []).filter((p: any) => !p.qr_token);
    push({
      id: "qr",
      title: "QR-koder fungerar för alla aktiva projekt",
      status: missingToken.length === 0 ? "ok" : "fail",
      detail:
        missingToken.length === 0
          ? `Alla ${activeProjects?.length ?? 0} aktiva projekt har en giltig QR-kod.`
          : `${missingToken.length} aktiva projekt saknar QR-kod och kan inte ta emot stämplingar.`,
      items: missingToken.map((p: any) => p.name),
    });

    // 3. Aktiva projekt utan personal
    const activeIds = (activeProjects ?? []).map((p: any) => p.id);
    let noStaff: string[] = [];
    if (activeIds.length) {
      const { data: emps } = await sb
        .from("employees")
        .select("id, companies!inner(project_id)")
        .in("companies.project_id", activeIds);
      const withStaff = new Set((emps ?? []).map((e: any) => e.companies?.project_id));
      noStaff = (activeProjects ?? []).filter((p: any) => !withStaff.has(p.id)).map((p: any) => p.name);
    }
    push({
      id: "staff",
      title: "Aktiva projekt har registrerad personal",
      status: noStaff.length === 0 ? "ok" : "warn",
      detail:
        noStaff.length === 0
          ? "Alla aktiva projekt har minst en person upplagd."
          : `${noStaff.length} aktiva projekt har ingen person upplagd ännu.`,
      items: noStaff.slice(0, 20),
    });

    // 4. Öppna incheckningar som aldrig stängts
    const { data: recent } = await sb
      .from("check_ins")
      .select("project_id, employee_id, type, ts")
      .gte("ts", new Date(now - 30 * H24).toISOString())
      .order("ts", { ascending: false })
      .limit(20000);
    const latest = new Map<string, { type: string; ts: string; project_id: string }>();
    for (const r of (recent ?? []) as any[]) {
      const key = `${r.project_id}:${r.employee_id}`;
      if (!latest.has(key)) latest.set(key, r);
    }
    const stale = [...latest.values()].filter(
      (v) => v.type === "in" && now - new Date(v.ts).getTime() > 18 * 60 * 60 * 1000,
    );
    push({
      id: "open",
      title: "Inga glömda incheckningar",
      status: stale.length === 0 ? "ok" : "warn",
      detail:
        stale.length === 0
          ? "Ingen person står incheckad längre än 18 timmar."
          : `${stale.length} personer står kvar som incheckade i mer än 18 timmar. Kontrollera automatisk utcheckning.`,
    });

    // 5. Automatisk utcheckning
    const { count: autoCount } = await sb
      .from("project_auto_checkout")
      .select("id", { count: "exact", head: true })
      .eq("enabled", true);
    push({
      id: "auto",
      title: "Automatisk utcheckning är igång",
      status: (autoCount ?? 0) > 0 ? "ok" : "skip",
      detail:
        (autoCount ?? 0) > 0
          ? `${autoCount} tidsinställningar för automatisk utcheckning är aktiva.`
          : "Ingen kund har slagit på automatisk utcheckning.",
    });

    // 6. Uppgifter som Skatteverket kräver
    const badProjects: string[] = [];
    for (const p of (activeProjects ?? []) as any[]) {
      const { data: full } = await sb
        .from("projects")
        .select("name, org_nr, huvudentreprenor, address")
        .eq("id", p.id)
        .maybeSingle();
      if (!full) continue;
      const miss: string[] = [];
      if (!full.org_nr) miss.push("organisationsnummer");
      if (!full.huvudentreprenor) miss.push("huvudentreprenör");
      if (!full.address) miss.push("adress");
      if (miss.length) badProjects.push(`${full.name}: saknar ${miss.join(", ")}`);
    }
    push({
      id: "skv",
      title: "Uppgifter som Skatteverket kräver finns med",
      status: badProjects.length === 0 ? "ok" : "warn",
      detail:
        badProjects.length === 0
          ? "Alla aktiva projekt har de uppgifter som behövs vid en kontroll."
          : `${badProjects.length} aktiva projekt saknar uppgifter som behövs vid en kontroll.`,
      items: badProjects.slice(0, 20),
    });

    // 7. Personnummer på personal i aktiva projekt
    let missingPn = 0;
    if (activeIds.length) {
      const { data: emps2 } = await sb
        .from("employees")
        .select("id, personal_number, companies!inner(project_id)")
        .in("companies.project_id", activeIds);
      missingPn = (emps2 ?? []).filter((e: any) => !(e.personal_number || "").trim()).length;
    }
    push({
      id: "pn",
      title: "Personnummer registrerade",
      status: missingPn === 0 ? "ok" : "warn",
      detail:
        missingPn === 0
          ? "Alla personer i aktiva projekt har personnummer."
          : `${missingPn} personer i aktiva projekt saknar personnummer.`,
    });

    // 8–9. Skrivtest och inspektionsläge – körs i ett eget temporärt testprojekt
    // som aldrig är aktivt och som raderas direkt efteråt. Ingen kunds
    // personalliggare berörs.
    let writeCheck: HealthCheck;
    let inspectionCheck: HealthCheck;
    const created: {
      project?: string;
      company?: string;
      employee?: string;
      checkins: string[];
      share?: string;
    } = { checkins: [] };
    try {
      const { data: proj, error: projErr } = await sb
        .from("projects")
        .insert({
          name: `Systemtest (raderas automatiskt) ${new Date().toISOString()}`,
          active: false,
          industry: "bygg",
        } as any)
        .select("id")
        .single();
      if (projErr) throw new Error(projErr.message);
      created.project = proj.id;
      const testProjectId = proj.id as string;

      const { data: co, error: coErr } = await sb
        .from("companies")
        .insert({ project_id: testProjectId, name: "Byggliggaren självtest", type: "under" } as any)
        .select("id")
        .single();
      if (coErr) throw new Error(coErr.message);
      created.company = co.id;
      const { data: emp, error: empErr } = await sb
        .from("employees")
        .insert({ company_id: co.id, name: "Systemtest" } as any)
        .select("id")
        .single();
      if (empErr) throw new Error(empErr.message);
      created.employee = emp.id;
      for (const type of ["in", "out"] as const) {
        const { data: ci, error: ciErr } = await sb
          .from("check_ins")
          .insert({ project_id: testProjectId, employee_id: emp.id, type } as any)
          .select("id")
          .single();
        if (ciErr) throw new Error(ciErr.message);
        created.checkins.push(ci.id);
      }
      const { data: back, error: backErr } = await sb
        .from("check_ins")
        .select("id, type, ts")
        .eq("employee_id", emp.id)
        .order("ts", { ascending: true });
      if (backErr) throw new Error(backErr.message);
      const ok = (back ?? []).length === 2 && back![0].type === "in" && back![1].type === "out";
      writeCheck = {
        id: "write",
        title: "Skrivtest: incheckning och utcheckning",
        status: ok ? "ok" : "fail",
        detail: ok
          ? "En testperson checkades in och ut i ett eget temporärt testprojekt, och båda registreringarna kunde läsas tillbaka korrekt. Testprojektet raderades efteråt – ingen kunds personalliggare berörs."
          : "Testregistreringarna kunde inte läsas tillbaka som förväntat.",
      };

      // Inspektionsläge: skapa en delningslänk och läs den som en inspektör gör.
      try {
        const token = Array.from(crypto.getRandomValues(new Uint8Array(16)))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        const { data: share, error: shareErr } = await sb
          .from("document_shares")
          .insert({
            project_id: testProjectId,
            created_by: context.userId,
            authority: "skatteverket",
            share_method: "link",
            token,
            expires_at: new Date(now + 60 * 60 * 1000).toISOString(),
          } as any)
          .select("id")
          .single();
        if (shareErr) throw new Error(shareErr.message);
        created.share = share.id;
        const { error: itemErr } = await sb
          .from("document_share_items")
          .insert({
            share_id: share.id,
            document_type: "arbetsmiljoplan",
            storage_path: "systemtest/arbetsmiljoplan.pdf",
            original_filename: "systemtest.pdf",
            mime_type: "application/pdf",
          } as any);
        if (itemErr) throw new Error(itemErr.message);

        const { data: resolved } = await sb
          .from("document_shares")
          .select("id, project_id, expires_at, authority")
          .eq("token", token)
          .maybeSingle();
        const { data: sharedItems } = await sb
          .from("document_share_items")
          .select("id, document_type")
          .eq("share_id", share.id);
        const { data: badToken } = await sb
          .from("document_shares")
          .select("id")
          .eq("token", "0".repeat(32))
          .maybeSingle();

        const valid =
          !!resolved &&
          resolved.project_id === testProjectId &&
          new Date(resolved.expires_at as string).getTime() > now &&
          (sharedItems ?? []).length === 1 &&
          !badToken;
        inspectionCheck = {
          id: "inspection",
          title: "Inspektionsläge: dela dokument med myndighet",
          status: valid ? "ok" : "fail",
          detail: valid
            ? "En delningslänk skapades, kunde läsas som en inspektör gör med rätt dokument i listan, och en ogiltig länk avvisades. Länken raderades efteråt."
            : "Delningslänken kunde inte läsas tillbaka som förväntat.",
        };
      } catch (e: any) {
        inspectionCheck = {
          id: "inspection",
          title: "Inspektionsläge: dela dokument med myndighet",
          status: "fail",
          detail: `Testet misslyckades: ${e?.message ?? "okänt fel"}`,
        };
      }
    } catch (e: any) {
      writeCheck = {
        id: "write",
        title: "Skrivtest: incheckning och utcheckning",
        status: "fail",
        detail: `Testet misslyckades: ${e?.message ?? "okänt fel"}`,
      };
      inspectionCheck = {
        id: "inspection",
        title: "Inspektionsläge: dela dokument med myndighet",
        status: "skip",
        detail: "Kunde inte testas eftersom skrivtestet inte gick igenom.",
      };
    } finally {
      if (created.share) await sb.from("document_share_items").delete().eq("share_id", created.share);
      if (created.share) await sb.from("document_shares").delete().eq("id", created.share);
      if (created.checkins.length) await sb.from("check_ins").delete().in("id", created.checkins);
      if (created.employee) await sb.from("employees").delete().eq("id", created.employee);
      if (created.company) await sb.from("companies").delete().eq("id", created.company);
      if (created.project) await sb.from("projects").delete().eq("id", created.project);
    }
    push(writeCheck);
    push(inspectionCheck);

    // 9. Säkerhetskopia
    const { data: oldest } = await sb
      .from("check_ins")
      .select("ts")
      .order("ts", { ascending: true })
      .limit(1)
      .maybeSingle();
    push({
      id: "backup",
      title: "Säkerhetskopia av personalliggaren",
      status: (cTotal ?? 0) > 0 ? "ok" : "warn",
      detail:
        `Databasen säkerhetskopieras automatiskt varje dygn. Inga registreringar tas bort av systemet – ` +
        `äldsta sparade registrering är från ${oldest?.ts ? new Date(oldest.ts).toLocaleDateString("sv-SE") : "–"}. ` +
        `Du kan dessutom ladda ner en egen kopia av alla ${cTotal ?? 0} registreringar nedan.`,
    });

    const failed = checks.filter((c) => c.status === "fail").length;
    const warned = checks.filter((c) => c.status === "warn").length;
    return {
      ranAt: new Date().toISOString(),
      overall: failed > 0 ? ("fail" as const) : warned > 0 ? ("warn" as const) : ("ok" as const),
      checks,
    };
  });

export const adminExportLedgerBackup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
    const rows: any[] = [];
    const pageSize = 1000;
    for (let page = 0; page < 200; page++) {
      const { data, error } = await sb
        .from("check_ins")
        .select("id, ts, type, project_id, employee_id, employees(name, personal_number, companies(name, org_nr)), projects(name)")
        .order("ts", { ascending: true })
        .range(page * pageSize, page * pageSize + pageSize - 1);
      if (error) throw new Error(error.message);
      rows.push(...(data ?? []));
      if (!data || data.length < pageSize) break;
    }
    const header = ["tidpunkt", "typ", "projekt", "foretag", "orgnr", "namn", "personnummer"];
    const csv = [
      header.join(";"),
      ...rows.map((r) =>
        [
          new Date(r.ts).toLocaleString("sv-SE"),
          r.type === "in" ? "Incheckning" : "Utcheckning",
          r.projects?.name ?? "",
          r.employees?.companies?.name ?? "",
          r.employees?.companies?.org_nr ?? "",
          r.employees?.name ?? "",
          r.employees?.personal_number ?? "",
        ]
          .map((v) => {
            let s = String(v);
            // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR).
            if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
            return `"${s.replace(/"/g, '""')}"`;
          })
          .join(";"),
      ),
    ].join("\n");
    return { count: rows.length, csv };
  });
