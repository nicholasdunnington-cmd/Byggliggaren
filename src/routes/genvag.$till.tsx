import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { isShortcut, rememberedShortcutState, resolveShortcut } from "@/lib/app-shortcuts";

/** Mål för genvägarna på appikonen. Läser vad telefonen minns och går vidare till rätt sida. */
export const Route = createFileRoute("/genvag/$till")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Genväg" },
    { name: "description", content: "Genväg från appikonen till incheckning, QR-kod eller egenkontroll." },
    { property: "og:title", content: "Genväg" },
    { property: "og:description", content: "Genväg från appikonen till incheckning, QR-kod eller egenkontroll." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ShortcutPage,
});

function ShortcutPage() {
  const { till } = Route.useParams();
  const navigate = useNavigate();
  const [hint, setHint] = useState("");

  useEffect(() => {
    if (!isShortcut(till)) { void navigate({ to: "/projekt", replace: true }); return; }
    const target = resolveShortcut(till, rememberedShortcutState());
    if (target.kind === "checkin") void navigate({ to: "/checkin/$token", params: { token: target.token }, replace: true });
    else if (target.kind === "project" && target.page === "print") void navigate({ to: "/projects/$id/print", params: { id: target.id }, replace: true });
    else if (target.kind === "project") void navigate({ to: "/projects/$id/egenkontroll", params: { id: target.id }, replace: true });
    else setHint(target.hint);
  }, [till, navigate]);

  if (!hint) return <div className="min-h-screen bg-background" />;
  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="max-w-sm text-center">
        <h1 className="text-xl font-semibold">Genvägen behöver en första öppning</h1>
        <p className="mt-3 text-sm text-muted-foreground">{hint}</p>
        <Link to="/projekt" className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground">
          Till mina sidor
        </Link>
      </div>
    </main>
  );
}
