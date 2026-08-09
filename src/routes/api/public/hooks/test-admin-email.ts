import { createFileRoute } from "@tanstack/react-router";
import { sendAdminNotification } from "@/lib/admin-notify.server";

export const Route = createFileRoute("/api/public/hooks/_test_admin_email")({
  server: {
    handlers: {
      POST: async () => {
        await sendAdminNotification({
          event: "project_created",
          userEmail: "test.kund@byggliggaren.com",
          userName: "Test Kund",
          projectName: "Testprojekt – Demo",
          projectAddress: "Testgatan 42",
          projectCity: "Stockholm",
          idempotencyKey: `test-admin-email-${Date.now()}`,
        });
        return new Response(JSON.stringify({ ok: true }), {
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});
