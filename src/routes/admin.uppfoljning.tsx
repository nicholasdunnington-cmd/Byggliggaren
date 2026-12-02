import { createFileRoute, redirect } from "@tanstack/react-router";

/** Den gamla adressen lever kvar som genväg till den samlade utskickssidan. */
export const Route = createFileRoute("/admin/uppfoljning")({
  ssr: false,
  head: () => ({ meta: [{ title: "Utskick & uppföljning – Admin" }, { name: "robots", content: "noindex" }] }),
  beforeLoad: () => {
    throw redirect({ to: "/admin/utskick", search: { tab: "uppfoljning" }, replace: true });
  },
});
