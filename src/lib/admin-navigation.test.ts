import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => options,
  redirect: (options: unknown) => options,
}));

import { Route } from "../routes/admin.index";

describe("superadmin entry", () => {
  it("opens the visitor page by default without leaving the entry in history", () => {
    const options = Route as unknown as { beforeLoad: () => void };
    let destination: unknown;
    try {
      options.beforeLoad();
    } catch (redirect) {
      destination = redirect;
    }
    expect(destination).toEqual({ to: "/admin/analytics", replace: true });
  });
});