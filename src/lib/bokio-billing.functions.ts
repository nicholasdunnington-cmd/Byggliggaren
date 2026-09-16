import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validQuarter(data: { year: number; quarter: number }) {
  if (!Number.isInteger(data.year) || data.year < 2020 || data.year > 2100) {
    throw new Error("Ogiltigt år");
  }
  if (!Number.isInteger(data.quarter) || data.quarter < 1 || data.quarter > 4) {
    throw new Error("Ogiltigt kvartal");
  }
  return data;
}

export const getBokioBillingReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validQuarter)
  .handler(async ({ data, context }) => {
    const { assertAdmin, buildBokioBillingReport, previousQuarter } = await import(
      "@/lib/bokio-billing.server"
    );
    await assertAdmin(context.supabase, context.userId);
    const report = await buildBokioBillingReport(data.year, data.quarter);
    const due = previousQuarter();
    return {
      ...report,
      dueQuarter: due,
      reminderActive: due.year === data.year && due.quarter === data.quarter && report.ended,
    };
  });

export const sendBokioBillingEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { year: number; quarter: number; recipientEmail: string }) => {
    validQuarter(data);
    if (!EMAIL_RE.test((data.recipientEmail ?? "").trim())) throw new Error("Ogiltig e-postadress");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, buildBokioBillingReport } = await import("@/lib/bokio-billing.server");
    await assertAdmin(context.supabase, context.userId);
    const report = await buildBokioBillingReport(data.year, data.quarter);

    const kr = (ore: number) =>
      `${(ore / 100).toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr`;

    const { queueTemplateEmail } = await import("@/lib/queue-email.server");
    await queueTemplateEmail({
      templateName: "bokio-revenue-share",
      to: data.recipientEmail.trim(),
      idempotencyKey: `bokio-share-${report.year}-Q${report.quarter}-${data.recipientEmail.trim().toLowerCase()}`,
      templateData: {
        periodLabel: report.periodLabel,
        year: report.year,
        runDate: report.runDate,
        clientCount: report.clientCount,
        months: report.months.map((m) => ({
          label: m.label,
          gross: kr(m.grossOre),
          net: kr(m.netOre),
          share: kr(m.shareOre),
        })),
        totalGross: kr(report.totals.grossOre),
        totalNet: kr(report.totals.netOre),
        totalShare: kr(report.totals.shareOre),
      },
    });

    return { ok: true, recipient: data.recipientEmail.trim() };
  });
