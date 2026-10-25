import { Link } from "@tanstack/react-router";
import { pizzaArticle } from "@/lib/pizza-articles";

export function PizzaReadMore() {
  const groups = [
    { label: "Guider", items: ["/personalliggare-pizzeria", "/guider/personalliggare-pizzeria", "/guider/kontrollavgift-personalliggare", "/guider/vem-ska-registreras", "/guider/personalliggare-och-lon", "/guider/oanmald-kontroll"] },
    { label: "Jämförelser", items: ["/jamforelse/personalliggare-pizzeria"] },
  ];
  return (
    <section aria-labelledby="las-mer" className="space-y-3">
      <h2 id="las-mer" className="text-xl md:text-2xl font-semibold">Läs mer</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        {groups.map((g) => (
          <div key={g.label}>
            <h3 className="font-semibold">{g.label}</h3>
            <ul className="mt-2 space-y-1.5">
              {g.items.map((p) => { const a = pizzaArticle(p); if (!a) return null; return <li key={p}><Link to={p} className="text-primary underline">{a.h1}</Link></li>; })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
