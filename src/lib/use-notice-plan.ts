import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyNoticePlan } from "@/lib/notices.functions";
import { getSiteBrand } from "@/lib/site-brand";
import type { ManagedNoticeId } from "@/lib/notice-settings";

/** Vilka popuper den inloggade får se på den här sajten (Admin → Notiser + egna svar). */
export function useNoticePlan(userId: string | null) {
  const fn = useServerFn(getMyNoticePlan);
  return useQuery({
    queryKey: ["notice-plan", userId],
    queryFn: () => fn({ data: { site: getSiteBrand() } }),
    enabled: !!userId,
    staleTime: 10 * 60_000,
    retry: false,
  });
}

export function useNoticeAllowed(userId: string | null, id: ManagedNoticeId): boolean {
  const { data } = useNoticePlan(userId);
  return !!data?.notices[id]?.show;
}
