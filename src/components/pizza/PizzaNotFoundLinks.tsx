import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { PIZZA_GUIDES } from "@/lib/pizza-articles";
import { getSiteBrand } from "@/lib/site-brand";

export function PizzaNotFoundLinks() {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(getSiteBrand() === "pizza"); }, []);
  if (!show) return null;
  return (
    <nav aria-label="Guider" className="mt-6 text-sm space-y-1">
      <p className="font-semibold text-foreground">Guider om personalliggare för pizzeria</p>
      {PIZZA_GUIDES.map((g) => <Link key={g.path} to={g.path} className="block text-primary underline">{g.h1}</Link>)}
    </nav>
  );
}

