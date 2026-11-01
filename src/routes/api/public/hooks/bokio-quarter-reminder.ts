import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";
import { createFileRoute } from "@tanstack/react-router";

const ADMIN_EMAIL = "nicholas.dunnington@gmail.com";

/**
 * Runs on the 1st of each month; only acts on day 1 after a quarter ended
 * (1 Jan, 1 Apr, 1 Jul, 1 Oct) and emails the Bokio revenue-share overview
 * to the admin as a reminder to invoice Bokio.
 */
export const Route = createFileRoute("/api/public/hooks/bokio-quarter-reminder")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "bokio-quarter-reminder");
        if (denied) return denied;
        const now = new Date();
        const url = new URL(request.url);
        const force = url.searchParams.get("force") === "1";
        const isQuarterStart = now.getUTCDate() === 1 && now.getUTCMonth() % 3 === 0;
        if (!isQuarterStart && !force) {
          return Response.json({ skipped: true, reason: "not day 1 after quarter end" });
        }

        const { buildBokioBillingReport, previousQuarter } = await import(
          "@/lib/bokio-billing.server"
        );
        const { queueTemplateEmail } = await import("@/lib/queue-email.server");

        const { year, quarter } = previousQuarter(now);
        const report = await buildBokioBillingReport(year, quarter);

        const kr = (ore: number) =>
          `${(ore / 100).toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr`;

        await queueTemplateEmail({
          templateName: "bokio-revenue-share",
          to: ADMIN_EMAIL,
          idempotencyKey: `bokio-share-reminder-${year}-Q${quarter}`,
          templateData: {
            isReminder: true,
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

        return Response.json({ ok: true, year, quarter, clients: report.clientCount });
      },
    },
  },
});
