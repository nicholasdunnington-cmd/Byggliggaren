import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { EkShell } from "@/components/entreprenadkoll/EkShell";
import { EkRecommend } from "@/components/entreprenadkoll/EkRecommend";
import { ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";

export const Route = createFileRoute("/jobb/tipsa")({
  ssr: false,
  head: () => ekHead("Tipsa en vän", "Bjud in en vän att prova Entreprenadkoll och betygsätt appen i din appbutik."),
  beforeLoad: async () => {
    requireEntreprenadkollPage();
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/logga-in" });
  },
  component: () => <EkShell back hideAccountNotice><EkRecommend /></EkShell>,
});