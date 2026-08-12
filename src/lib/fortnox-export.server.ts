// Server-only: push worked hours to Fortnox as time registrations or invoice drafts.
import { fortnoxFetch } from "./fortnox.server";
import { loadProjectHours } from "./fortnox-hours.server";
import { round2 } from "./hours";

type Db = { from: (table: string) => any };

type Period = { projectId: string; from: string; to: string };

async function logExport(
  projectId: string,
  userId: string,
  mode: string,
  period: { from: string; to: string },
  rowsCount: number,
  result: unknown,
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("fortnox_exports").insert({
    project_id: projectId,
    user_id: userId,
    mode,
    period_start: period.from,
    period_end: period.to,
    rows_count: rowsCount,
    result: result as never,
  });
}

/** Fortnox has moved the time endpoint around; try the known paths. */
async function postTimeRegistration(userId: string, body: Record<string, unknown>) {
  const paths = ["/api/time/registrations-v2", "/api/time/registrations"];
  let lastError: unknown;
  for (const path of paths) {
    try {
      return await fortnoxFetch<unknown>(userId, path, { method: "POST", body });
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Kunde inte skicka tidregistrering till Fortnox.");
}

export async function runTimeExport(
  supabase: Db,
  userId: string,
  data: Period & { mapping: Record<string, string> },
) {
  const hours = await loadProjectHours(supabase, data.projectId, data.from, data.to);

  let sent = 0;
  const skipped: string[] = [];
  const errors: string[] = [];

  for (const emp of hours.employees) {
    const fortnoxEmployeeId = data.mapping[emp.employee_id];
    if (!fortnoxEmployeeId) {
      skipped.push(emp.name);
      continue;
    }
    for (const day of emp.days) {
      try {
        await postTimeRegistration(userId, {
          EmployeeId: fortnoxEmployeeId,
          Date: day.date,
          Hours: day.hours,
          Note: `${hours.projectName} – Byggliggaren`,
        });
        sent++;
      } catch (err) {
        errors.push(`${emp.name} ${day.date}: ${err instanceof Error ? err.message : "okänt fel"}`);
      }
    }
  }

  const result = { sent, skipped, errors: errors.slice(0, 20) };
  await logExport(data.projectId, userId, "time", data, sent, result);
  return result;
}

export async function runInvoiceExport(
  supabase: Db,
  userId: string,
  data: Period & { mapping: Record<string, string>; hourlyRate: number; articleNumber?: string },
) {
  const hours = await loadProjectHours(supabase, data.projectId, data.from, data.to);

  const created: { company: string; documentNumber: string | null }[] = [];
  const skipped: string[] = [];
  const errors: string[] = [];

  for (const company of hours.companies) {
    const key = company.company_org_nr?.trim() || company.company_name.trim().toLowerCase();
    const customerNumber = data.mapping[key];
    if (!customerNumber) {
      skipped.push(company.company_name);
      continue;
    }
    const rows = company.employees.map((e) => ({
      ...(data.articleNumber ? { ArticleNumber: data.articleNumber } : {}),
      Description: `${e.name} – arbetade timmar ${data.from} till ${data.to} (${hours.projectName})`,
      DeliveredQuantity: e.total,
      Price: round2(data.hourlyRate),
      Unit: "tim",
    }));
    try {
      const res = await fortnoxFetch<{ Invoice?: { DocumentNumber?: number | string } }>(userId, "/3/invoices", {
        method: "POST",
        body: { Invoice: { CustomerNumber: customerNumber, InvoiceRows: rows } },
      });
      created.push({
        company: company.company_name,
        documentNumber: res.Invoice?.DocumentNumber ? String(res.Invoice.DocumentNumber) : null,
      });
    } catch (err) {
      errors.push(`${company.company_name}: ${err instanceof Error ? err.message : "okänt fel"}`);
    }
  }

  const result = { created, skipped, errors: errors.slice(0, 20) };
  await logExport(data.projectId, userId, "invoice", data, created.length, result);
  return result;
}
