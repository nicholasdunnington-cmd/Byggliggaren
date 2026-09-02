// Server-only: skicka arbetade timmar till Bokio som fakturautkast per företag
// eller som journalverifikat (löne-/bokföringsunderlag). Speglar fortnox-export.server.ts.
import { bokioFetch } from "./bokio.server";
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
  await supabaseAdmin.from("bokio_exports").insert({
    project_id: projectId,
    user_id: userId,
    mode,
    period_start: period.from,
    period_end: period.to,
    rows_count: rowsCount,
    result: result as never,
  });
}

/** Skapa fakturautkast per företag (fakturaunderlag) i Bokio. */
export async function runInvoiceExport(
  supabase: Db,
  userId: string,
  data: Period & { mapping: Record<string, string>; hourlyRate: number },
) {
  const hours = await loadProjectHours(supabase, data.projectId, data.from, data.to);

  const created: { company: string; id: string | null }[] = [];
  const skipped: string[] = [];
  const errors: string[] = [];

  for (const company of hours.companies) {
    const key = company.company_org_nr?.trim() || company.company_name.trim().toLowerCase();
    const customerId = data.mapping[key];
    if (!customerId) {
      skipped.push(company.company_name);
      continue;
    }

    const lineItems = company.employees.map((e) => ({
      description: `${e.name} – arbetade timmar ${data.from} till ${data.to} (${hours.projectName})`,
      quantity: e.total,
      unitPrice: round2(data.hourlyRate),
      unit: "tim",
      vat: 0,
      account: null,
    }));

    try {
      const res = await bokioFetch<{ id?: string; invoiceId?: string }>(userId, "/invoices", {
        method: "POST",
        body: {
          customer: { id: customerId },
          currency: "SEK",
          currencyRate: 1,
          invoiceDate: data.to,
          dueDate: data.to,
          rows: lineItems,
          lineItems,
          labels: [`Byggliggaren · ${hours.projectName}`],
        },
      });
      created.push({ company: company.company_name, id: res.id ? String(res.id) : res.invoiceId ? String(res.invoiceId) : null });
    } catch (err) {
      errors.push(`${company.company_name}: ${err instanceof Error ? err.message : "okänt fel"}`);
    }
  }

  const result = { created, skipped, errors: errors.slice(0, 20) };
  await logExport(data.projectId, userId, "invoice", data, created.length, result);
  return result;
}

/** Skicka arbetade timmar per företag som ett journalverifikat (löne-/bokföringsunderlag). */
export async function runJournalExport(
  supabase: Db,
  userId: string,
  data: Period & { mapping: Record<string, string> },
) {
  const hours = await loadProjectHours(supabase, data.projectId, data.from, data.to);

  const created: { company: string; id: string | null }[] = [];
  const skipped: string[] = [];
  const errors: string[] = [];

  for (const company of hours.companies) {
    const key = company.company_org_nr?.trim() || company.company_name.trim().toLowerCase();
    const customerId = data.mapping[key];
    if (!customerId) {
      skipped.push(company.company_name);
      continue;
    }

    const description = `Arbetade timmar ${data.from}–${data.to} – ${company.company_name} (${hours.projectName})`;
    const rows = company.employees.map((e) => ({
      description: `${e.name}: ${e.total.toFixed(2).replace(".", ",")} tim`,
      quantity: e.total,
      unit: "tim",
    }));

    try {
      const res = await bokioFetch<{ id?: string }>(userId, "/journal-entries", {
        method: "POST",
        body: {
          description,
          invoiceDate: data.to,
          rows,
          customerId,
          labels: [`Byggliggaren · ${hours.projectName}`],
        },
      });
      created.push({ company: company.company_name, id: res.id ? String(res.id) : null });
    } catch (err) {
      errors.push(`${company.company_name}: ${err instanceof Error ? err.message : "okänt fel"}`);
    }
  }

  const result = { created, skipped, errors: errors.slice(0, 20) };
  await logExport(data.projectId, userId, "journal", data, created.length, result);
  return result;
}
