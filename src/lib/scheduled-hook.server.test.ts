import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorizeScheduledHook } from "./scheduled-hook.server";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { rpc },
}));

const ticket = "00000000-0000-4000-8000-000000000001";
const paths = ["expire-projects", "send-renewal-reminders"];

describe.each(paths)("Scheduled authorization: %s", (path) => {
  beforeEach(() => rpc.mockReset());

  it("rejects an anonymous request before accessing the database", async () => {
    const response = await authorizeScheduledHook(new Request("https://example.test"), path);
    expect(response?.status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("does not accept a public key instead of a scheduler ticket", async () => {
    const request = new Request("https://example.test", {
      headers: { Authorization: "Bearer public-key", "x-scheduler-ticket": "public-key" },
    });
    expect((await authorizeScheduledHook(request, path))?.status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("passes the exact destination to the atomic ticket check", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    const request = new Request("https://example.test", { headers: { "x-scheduler-ticket": ticket } });
    expect(await authorizeScheduledHook(request, path)).toBeNull();
    expect(rpc).toHaveBeenCalledExactlyOnceWith("consume_scheduled_hook_ticket", {
      _ticket: ticket,
      _path: path,
    });
  });

  it.each(["wrong destination", "expired", "already consumed"])("rejects a %s ticket", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    const request = new Request("https://example.test", { headers: { "x-scheduler-ticket": ticket } });
    expect((await authorizeScheduledHook(request, path))?.status).toBe(401);
  });

  it("fails closed when the ticket check reports an error", async () => {
    rpc.mockResolvedValue({ data: true, error: { message: "Database unavailable" } });
    const request = new Request("https://example.test", { headers: { "x-scheduler-ticket": ticket } });
    expect((await authorizeScheduledHook(request, path))?.status).toBe(401);
  });
});