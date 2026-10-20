import { queueTemplateEmail } from "./queue-email.server";
import { ADMIN_NOTIFICATION_EMAIL, type AdminEvent, type NotificationBrand } from "./admin-notification-rules";

export interface AdminNotifyInput {
  event: AdminEvent;
  siteBrand?: NotificationBrand;
  userEmail?: string | null;
  userName?: string | null;
  projectName?: string | null;
  projectAddress?: string | null;
  projectCity?: string | null;
  amountLabel?: string | null;
  idempotencyKey: string;
}

/**
 * Fire-and-forget admin notification email (to Nicholas).
 * Never throws — callers must not fail their flow because of this.
 */
export async function sendAdminNotification(input: AdminNotifyInput): Promise<void> {
  await queueTemplateEmail({
    templateName: "admin-notification",
    to: ADMIN_NOTIFICATION_EMAIL,
    idempotencyKey: input.idempotencyKey,
    templateData: {
      event: input.event,
      siteBrand: input.siteBrand ?? "byggliggaren",
      userEmail: input.userEmail ?? undefined,
      userName: input.userName ?? undefined,
      projectName: input.projectName ?? undefined,
      projectAddress: input.projectAddress ?? undefined,
      projectCity: input.projectCity ?? undefined,
      amountLabel: input.amountLabel ?? undefined,
      createdAt: new Date().toISOString(),
    },
  });
}
