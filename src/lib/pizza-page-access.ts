import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { notFound } from "@tanstack/react-router";
import { getSiteBrand } from "./site-brand";
import { pizzaPathAvailable } from "./pizza-articles";

/** Pizzaregistrets SEO-sidor finns bara på pizzadomänerna (plus förhandsvisning). */
export const requirePizzaPage = createIsomorphicFn()
  .server(() => {
    const host = (getRequestHeader("x-forwarded-host") || getRequestHeader("host") || "").split(":")[0];
    if (!pizzaPathAvailable(getSiteBrand(), host)) throw notFound();
  })
  .client(() => {
    if (!pizzaPathAvailable(getSiteBrand(), window.location.hostname)) throw notFound();
  });
