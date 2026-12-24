/**
 * How far an Entreprenadkoll account has come. The value is in using the tool, not in having an account:
 * an account counts as an active customer once a job is saved, and as paying after a real, non-test subscription payment period.
 */
export type EkUsageRow = { jobs: number; sent_jobs: number; approved_jobs: number; subscription_status: string; stripe_env: string | null };
export type EkUsageFilter = "all" | "active" | "paying";
export const EK_USAGE_FILTERS: { id: EkUsageFilter; label: string }[] = [{ id: "all", label: "Alla" }, { id: "active", label: "Aktiva" }, { id: "paying", label: "Betalande" }];

export function ekUsage(row: EkUsageRow) {
  return {
    active: row.jobs > 0,
    sent: row.sent_jobs > 0,
    approved: row.approved_jobs > 0,
    // A subscription still inside its free month, or made with test payments, has not paid anything yet.
    paying: ["active", "past_due"].includes(row.subscription_status) && row.stripe_env !== "sandbox",
  };
}

export function ekUsageSummary(rows: { usage: ReturnType<typeof ekUsage> }[]) {
  const count = (key: keyof ReturnType<typeof ekUsage>) => rows.filter(row => row.usage[key]).length;
  return { accounts: rows.length, active: count("active"), sent: count("sent"), approved: count("approved"), paying: count("paying") };
}
