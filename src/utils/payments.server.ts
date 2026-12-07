import type Stripe from "stripe";

import type { StripeEnv } from "@/lib/stripe.server";

function normalizeMessage(value: string): string {
  return value.slice(0, 4000);
}

export async function logStripeProblem(input: {
  userId?: string | null;
  userEmail?: string | null;
  projectId?: string | null;
  environment: StripeEnv;
  source: string;
  message: string;
  reason?: string | null;
  stack?: string | null;
}) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const row = {
      user_id: input.userId ?? null,
      user_email: input.userEmail ?? null,
      path: input.projectId ? `/projects/${input.projectId}` : null,
      source: input.source,
      message: normalizeMessage(input.message),
      reason: [
        `Stripe ${input.environment}`,
        input.projectId ? `project:${input.projectId}` : null,
        input.reason,
      ].filter(Boolean).join(" · ").slice(0, 1000),
      stack: input.stack ? input.stack.slice(0, 8000) : null,
      user_agent: null,
    };
    const { data: saved } = await supabaseAdmin.from("error_logs").insert(row).select("id").maybeSingle();
    const { alertIfCritical } = await import("@/lib/error-alert.server");
    await alertIfCritical({ ...row, id: saved?.id ?? null });
  } catch (logError) {
    console.error("Stripe problem could not be written to error log", logError);
  }
}

export async function resolveOrCreateCustomer(
  stripe: Stripe,
  options: { email?: string; userId?: string },
): Promise<string> {
  if (options.userId && !/^[a-zA-Z0-9_-]+$/.test(options.userId)) {
    throw new Error("Invalid userId");
  }
  if (options.userId) {
    const found = await stripe.customers.search({
      query: `metadata['userId']:'${options.userId}'`,
      limit: 1,
    });
    const existingByUserId = found.data[0];
    if (existingByUserId) return existingByUserId.id;
  }
  if (options.email) {
    const existing = await stripe.customers.list({ email: options.email, limit: 1 });
    const customer = existing.data[0];
    if (customer) {
      if (options.userId && customer.metadata?.userId !== options.userId) {
        await stripe.customers.update(customer.id, {
          metadata: { ...customer.metadata, userId: options.userId },
        });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(options.email && { email: options.email }),
    ...(options.userId && { metadata: { userId: options.userId } }),
  });
  return created.id;
}
/** Abonnemang, kundportal och uppsägning får bara hanteras av projektets ägare – inbjudna medlemmar kan läsa projektet men inte ändra betalningen. */
export async function assertProjectOwner(
  supabase: { from: (table: "projects") => any },
  userId: string,
  projectId: string,
) {
  const { data, error } = await supabase.from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  if (error || !data || !isProjectOwner(data.owner_id, userId)) {
    throw new Error("Bara projektets ägare kan hantera abonnemanget.");
  }
}

export function isProjectOwner(ownerId: unknown, userId: unknown): boolean {
  return typeof ownerId === "string" && ownerId.length > 0 && ownerId === userId;
}
