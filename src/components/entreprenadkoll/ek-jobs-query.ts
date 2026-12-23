import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

async function fetchEkJobs() {
  const [jobsResult, pending] = await Promise.all([
    supabase.from("ek_jobs").select("id, firm_name, customer_name, address, description, price_model, fixed_price, hourly_rate, status, created_at, updated_at, sent_at, approved_at, invoiced_at, paid_at, payment_days").order("created_at", { ascending: false }).order("id").limit(300),
    supabase.from("ek_changes").select("job_id").eq("status", "skickat").limit(500),
  ]);
  if (jobsResult.error) throw jobsResult.error;
  if (pending.error) throw pending.error;
  const waiting = new Set(pending.data.map(row => row.job_id));
  return jobsResult.data.map(job => ({ ...job, changeWaiting: waiting.has(job.id) }));
}
export type EkListJob = Awaited<ReturnType<typeof fetchEkJobs>>[number];

/** Shared list and navigation data, with the same owner-scoped reads as the job overview. */
export const ekJobsQuery = queryOptions({ queryKey: ["ek-jobs"], queryFn: fetchEkJobs });
