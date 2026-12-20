import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { queueTemplateEmail } from "@/lib/queue-email.server";
import { EK_ORIGIN } from "@/lib/email/entreprenadkoll-mail";
import { EK_APPROVAL_TEMPLATE, approvalIsFresh, approvalPrice, type EkApprovalNotice } from "./ek-approval-notice";

const PRICE = "price_model, fixed_price, hourly_rate";

/**
 * Mails the job's owner once when the customer has approved. The caller is the customer's page, so everything is read
 * from the stored item behind the unguessable link: nothing in the request decides recipient or content.
 */
export async function sendEkApprovalNotice(token: string, now: Date): Promise<boolean> {
  const { data: job } = await supabaseAdmin.from("ek_jobs").select(`id, owner_id, customer_name, address, status, approved_at, ${PRICE}`).eq("token", token).maybeSingle();
  let found: { itemId: string; kind: "avtal" | "tillagg"; jobId: string; ownerId: string; customerName: string; address: string; approvedAt: string | null; approved: boolean; price: string } | null = null;
  if (job) {
    found = { itemId: job.id, kind: "avtal", jobId: job.id, ownerId: job.owner_id, customerName: job.customer_name, address: job.address, approvedAt: job.approved_at, approved: job.status === "godkant" || job.status === "klart", price: approvalPrice(job) };
  } else {
    const { data: change } = await supabaseAdmin.from("ek_changes").select(`id, job_id, status, approved_at, ${PRICE}`).eq("token", token).maybeSingle();
    if (!change) return false;
    const { data: parent } = await supabaseAdmin.from("ek_jobs").select("id, owner_id, customer_name, address, hourly_rate").eq("id", change.job_id).maybeSingle();
    if (!parent) return false;
    found = { itemId: change.id, kind: "tillagg", jobId: parent.id, ownerId: parent.owner_id, customerName: parent.customer_name, address: parent.address, approvedAt: change.approved_at, approved: change.status === "godkant", price: approvalPrice({ ...change, hourly_rate: change.hourly_rate ?? parent.hourly_rate }) };
  }
  if (!found.approved || !approvalIsFresh(found.approvedAt, now)) return false;

  const { data: profile } = await supabaseAdmin.from("profiles").select("email").eq("id", found.ownerId).maybeSingle();
  const recipient = profile?.email?.trim().toLowerCase();
  if (!recipient) return false;

  // The primary key makes the claim atomic: a second call for the same approval inserts nothing and sends nothing.
  const { error } = await supabaseAdmin.from("ek_approval_notices").insert({ item_id: found.itemId });
  if (error) return false;

  const templateData: EkApprovalNotice = { kind: found.kind, customerName: found.customerName, address: found.address, price: found.price, jobUrl: `${EK_ORIGIN}/jobb/${found.jobId}` };
  await queueTemplateEmail({ templateName: EK_APPROVAL_TEMPLATE, to: recipient, idempotencyKey: `${EK_APPROVAL_TEMPLATE}-${found.itemId}`, templateData });
  return true;
}
