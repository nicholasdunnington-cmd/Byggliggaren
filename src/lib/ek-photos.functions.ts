import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Called from the customer's page without sign-in; the link's own code is the only input. */
export const getEkChangePhotos = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ token: z.string().length(32) }).parse(input))
  .handler(async ({ data }) => {
    const { ekPublicChangePhotos } = await import("./ek-photos.server");
    return { urls: await ekPublicChangePhotos(data.token) };
  });
