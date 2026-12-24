import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Called from the customer's page right after approval, without sign-in. The link's own code is the only input; the
 * server reads the approved item, sends at most one mail per approval and returns nothing about the job.
 */
export const notifyEkApproval = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ token: z.string().length(32) }).parse(input))
  .handler(async ({ data }) => {
    const { sendEkApprovalNotice } = await import("./ek-approval-notice.server");
    const { sendEkCustomerQuote } = await import("./ek-customer-quote.server");
    const now = new Date();
    await Promise.all([sendEkApprovalNotice(data.token, now), sendEkCustomerQuote(data.token, now)]);
    return { ok: true as const };
  });
