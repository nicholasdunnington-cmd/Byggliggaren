// Server-only: skicka arbetade timmar till Spiris som fakturautkast per företag.
import { spirisFetch } from "./spiris.server";
import { loadProjectHours } from "./fortnox-hours.server";
import { round2 } from "./hours";

type Db = { from: (table: string) => any };

export async function runInvoiceExport(
  supabase: Db,
  userId: string,
  data: { projectId: string; from: string; to: string; mapping: Record<string, string>; hourlyRate: number; articleId?: string },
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
    const rows = company.employees.map((e, i) =>
      data.articleId
        ? {
            LineNumber: i,
            ArticleId: data.articleId,
            Text: `${e.name} – arbetade timmar ${data.from} till ${data.to} (${hours.projectName})`,
            Quantity: e.total,
            UnitPrice: round2(data.hourlyRate),
          }
        : {
            LineNumber: i,
            IsTextRow: true,
            Text: `${e.name}: ${e.total.toFixed(2).replace(".", ",")} tim ${data.from}–${data.to} (${hours.projectName})`,
          },
    );
    try {
      const res = await spirisFetch<{ Id?: string }>(userId, "/customerinvoicedrafts", {
        method: "POST",
        body: {
          CustomerId: customerId,
          InvoiceDate: data.to,
          RotReducedInvoicingType: 0,
          YourReference: `Byggliggaren · ${hours.projectName}`,
          Rows: rows,
        },
      });
      created.push({ company: company.company_name, id: res.Id ? String(res.Id) : null });
    } catch (err) {
      errors.push(`${company.company_name}: ${err instanceof Error ? err.message : "okänt fel"}`);
    }
  }

  const result = { created, skipped, errors: errors.slice(0, 20) };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("spiris_exports").insert({
    project_id: data.projectId,
    user_id: userId,
    mode: "invoice",
    period_start: data.from,
    period_end: data.to,
    rows_count: created.length,
    result: result as never,
  });
  return result;
}
