import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { sendRevisitReminder } from "@/lib/revisit-reminder.server";

const schema = z.object({
  email: z.string().email(),
  force: z.boolean().optional(),
});

export const Route = createFileRoute("/api/public/hooks/send-revisit-reminder")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "send-revisit-reminder");
        if (denied) return denied;
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "invalid_json" }, { status: 400 });
        }
        const parsed = schema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ error: "invalid_input" }, { status: 400 });
        }
        const result = await sendRevisitReminder({
          email: parsed.data.email,
          force: parsed.data.force ?? false,
        });
        return Response.json(result);
      },
    },
  },
});
