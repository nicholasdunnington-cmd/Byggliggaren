import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NOTIFICATION_LIMIT, forSite, notificationWhen, safeNotificationUrl, unreadCount, type UserNotification } from "@/lib/user-notifications";

type Props = { userId: string | null; brand: string; themeClass?: string; triggerClassName?: string };

/** Klockan i sidhuvudet: samlar det som rör användaren på ett ställe. Tyst – ingen ljudsignal, inga mejl. */
export function NotificationBell({ userId, brand, themeClass = "", triggerClassName = "" }: Props) {
  const qc = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const queryKey = ["user-notifications", userId, brand];

  const { data: items = [] } = useQuery({
    queryKey,
    enabled: !!userId,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<UserNotification[]> => {
      const { data, error } = await supabase.from("user_notifications")
        .select("id,kind,title,body,url,created_at,read_at,site_brand")
        .order("created_at", { ascending: false }).limit(NOTIFICATION_LIMIT * 2);
      if (error) throw error;
      return forSite((data ?? []) as UserNotification[], brand).slice(0, NOTIFICATION_LIMIT);
    },
  });
  const unread = unreadCount(items);

  async function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    const ids = items.filter((n) => !n.read_at).map((n) => n.id);
    if (!ids.length) return;
    // Markeras som lästa när listan öppnas; de nya behåller sin prick tills listan stängs.
    setFresh(new Set(ids));
    const now = new Date().toISOString();
    qc.setQueryData<UserNotification[]>(queryKey, (prev) => (prev ?? []).map((n) => (ids.includes(n.id) ? { ...n, read_at: now } : n)));
    const { error } = await supabase.from("user_notifications").update({ read_at: now }).in("id", ids);
    if (error) void qc.invalidateQueries({ queryKey });
  }

  if (!userId) return null;
  return (
    <Popover open={open} onOpenChange={(o) => void onOpenChange(o)}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={unread ? `Notiser, ${unread} olästa` : "Notiser"}
          className={`relative h-10 w-10 shrink-0 ${triggerClassName}`}>
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} collisionPadding={12} className={`${themeClass} w-80 max-w-[calc(100vw-24px)] rounded-md p-0`}>
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">Notiser</div>
        {items.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">
            {brand === "byggliggaren"
              ? "Inget nytt. Här samlas projektinbjudningar, föreslagna ändringar av personuppgifter och personer som står kvar som incheckade."
              : "Inget nytt. Här samlas inbjudningar, ändringar i schemat, godkända timmar och personer som står kvar som incheckade."}
          </p>
        ) : (
          <ul className="max-h-[60vh] divide-y divide-border overflow-y-auto">
            {items.map((n) => (
              <li key={n.id}>
                <button type="button" className="grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-2 px-4 py-3 text-left hover:bg-muted/60"
                  onClick={() => { setOpen(false); router.history.push(safeNotificationUrl(n.url)); }}>
                  <span aria-hidden="true" className={`mt-1.5 h-2 w-2 rounded-full ${fresh.has(n.id) || !n.read_at ? "bg-primary" : "bg-transparent"}`} />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">{n.title}</span>
                    {n.body && <span className="block text-xs text-muted-foreground">{n.body}</span>}
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{notificationWhen(n.created_at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
