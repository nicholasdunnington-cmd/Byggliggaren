import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/recommend")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let recipientEmail = "";
        let senderName = "";
        try {
          const body = (await request.json()) as { recipientEmail?: string; senderName?: string };
          recipientEmail = String(body.recipientEmail ?? "").trim().toLowerCase();
          senderName = String(body.senderName ?? "").trim();
        } catch {
          return Response.json({ error: "Ogiltig förfrågan" }, { status: 400 });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipientEmail)) {
          return Response.json({ error: "Ogiltig e-postadress" }, { status: 400 });
        }
        if (senderName.length < 2 || senderName.length > 80) {
          return Response.json({ error: "Ange ditt namn" }, { status: 400 });
        }

        const { createAndSendPublicRecommendation } = await import("@/lib/public-recommend.server");
        const res = await createAndSendPublicRecommendation({ recipientEmail, senderName });
        if (!res.ok) {
          return Response.json({ error: res.error ?? "Kunde inte skicka" }, { status: 400 });
        }
        return Response.json({ ok: true });
      },
    },
  },
});
