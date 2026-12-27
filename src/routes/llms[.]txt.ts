import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import bygg from "@/content/llms-byggliggaren.txt?raw";
import loggen from "@/content/llms-restaurangboken.txt?raw";
import ek from "@/content/llms-entreprenadkoll.txt?raw";
import { brandImageText, publicInfoBrand } from "@/lib/public-brand-images";

// Varje sajt får sin egen llms.txt. Pizzaregistret får ingen (404) för att inte visa Byggliggaren.
export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
        const brand = publicInfoBrand(host);
        if (!brand) return new Response("Not found", { status: 404 });
        const body = (brand === "entreprenadkoll" ? ek : brand === "personalloggen" ? loggen : bygg) + brandImageText(brand);
        return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600", Vary: "Host" } });
      },
    },
  },
});
