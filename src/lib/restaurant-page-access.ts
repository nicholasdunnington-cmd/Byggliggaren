import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { notFound } from "@tanstack/react-router";
import { getSiteBrand } from "./site-brand";
import { restaurantContentAvailable } from "./restaurant-content-access";

export const requireRestaurantPage = createIsomorphicFn()
  .server(() => {
    const host = (getRequestHeader("x-forwarded-host") || getRequestHeader("host") || "").split(":")[0];
    if (!restaurantContentAvailable(getSiteBrand(), host)) throw notFound();
  })
  .client(() => {
    if (!restaurantContentAvailable(getSiteBrand(), window.location.hostname)) throw notFound();
  });