import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { reportError } from "@/lib/error-reporter";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Recover caught render failures before an error screen has to run hooks.
    defaultOnCatch: (error, info) => {
      void reportError({
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack ?? info.componentStack : info.componentStack,
        source: "router.onCatch",
      });
    },
  });

  return router;
};
