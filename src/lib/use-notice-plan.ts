import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyNoticePlan } from "@/lib/notices.functions";
import { getSiteBrand } from "@/lib/site-brand";
import type { ManagedNoticeId, NoticeSite } from "@/lib/notice-settings";
import { readAppMode } from "@/lib/app-mode";

/** Vilka popuper den inloggade får se på den här sajten (Admin → Notiser + egna svar). */
export function useNoticePlan(userId: string | null, site?: NoticeSite) {
  const fn = useServerFn(getMyNoticePlan);
  return useQuery({
    queryKey: ["notice-plan", userId, site ?? null],
    // Butiksappen och webben kan ha olika popuper (Webb / App / Båda i superadmin).
    queryFn: () => fn({ data: { site: site ?? getSiteBrand(), platform: readAppMode().native ? "app" : "web" } }),
    enabled: !!userId,
    staleTime: 10 * 60_000,
    retry: false,
  });
}

export function useNoticeAllowed(userId: string | null, id: ManagedNoticeId, site?: NoticeSite): boolean {
  const { data } = useNoticePlan(userId, site);
  return !!data?.notices[id]?.show;
}
