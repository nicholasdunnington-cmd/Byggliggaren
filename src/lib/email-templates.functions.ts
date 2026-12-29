import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { render } from "@react-email/components";
import * as React from "react";
import { TEMPLATES } from "@/lib/email-templates/registry";
import { SignupEmail } from "@/lib/email-templates/signup";
import { InviteEmail } from "@/lib/email-templates/invite";
import { MagicLinkEmail } from "@/lib/email-templates/magic-link";
import { RecoveryEmail } from "@/lib/email-templates/recovery";
import { EmailChangeEmail } from "@/lib/email-templates/email-change";
import { ReauthenticationEmail } from "@/lib/email-templates/reauthentication";
import { RESTAURANT_AUTH_SUBJECTS, RESTAURANT_AUTH_TEMPLATES } from "@/lib/email-templates/restaurant-auth";
import { EK_AUTH_SUBJECTS, EK_AUTH_TEMPLATES } from "@/lib/email-templates/entreprenadkoll-auth";

type Site = "byggliggaren" | "restaurangboken" | "entreprenadkoll";
const SITES: Site[] = ["byggliggaren", "restaurangboken", "entreprenadkoll"];
const siteOf = (v: unknown): Site => (SITES as string[]).includes(String(v)) ? (v as Site) : "byggliggaren";

// Samma ämnesrader och mallar som inloggningsmejlen använder för Byggliggaren.
const BYGG_AUTH_SUBJECTS: Record<string, string> = {
  signup: "Bekräfta din e-postadress",
  invite: "Du har blivit inbjuden till Byggliggaren",
  magiclink: "Din inloggningslänk till Byggliggaren",
  recovery: "Återställ ditt lösenord",
  email_change: "Bekräfta din nya e-postadress",
  reauthentication: "Din verifieringskod",
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BYGG_AUTH_TEMPLATES: Record<string, React.ComponentType<any>> = {
  signup: SignupEmail, invite: InviteEmail, magiclink: MagicLinkEmail, recovery: RecoveryEmail,
  email_change: EmailChangeEmail, reauthentication: ReauthenticationEmail,
};
const AUTH_SUBJECTS: Record<Site, Record<string, string>> = {
  byggliggaren: BYGG_AUTH_SUBJECTS, restaurangboken: RESTAURANT_AUTH_SUBJECTS, entreprenadkoll: EK_AUTH_SUBJECTS,
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const AUTH_TEMPLATES: Record<Site, Record<string, React.ComponentType<any>>> = {
  byggliggaren: BYGG_AUTH_TEMPLATES, restaurangboken: RESTAURANT_AUTH_TEMPLATES, entreprenadkoll: EK_AUTH_TEMPLATES,
};
const SITE_NAME: Record<Site, string> = { byggliggaren: "Byggliggaren", restaurangboken: "Restaurangboken", entreprenadkoll: "Entreprenadkoll" };
const SITE_LOGIN: Record<Site, string> = {
  byggliggaren: "https://byggliggaren.com/login", restaurangboken: "https://restaurangboken.se/login", entreprenadkoll: "https://entreprenadkoll.se/logga-in",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error || !data) throw new Error("Forbidden");
}

export const adminListEmailTemplates = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const entries = Object.entries(TEMPLATES).map(([name, entry]) => {
      const subject =
        typeof entry.subject === "function"
          ? entry.subject(entry.previewData ?? {})
          : entry.subject;
      return {
        name,
        displayName: entry.displayName ?? name,
        subject,
        from: entry.from ?? null,
        hasPreviewData: !!entry.previewData,
      };
    });

    return { templates: entries, authSubjects: AUTH_SUBJECTS };
  });

export const adminRenderEmailTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { name: string; kind?: string; site?: string }) => {
    const kind = data?.kind === "auth" ? ("auth" as const) : ("template" as const);
    const name = String(data?.name ?? "");
    if (kind === "template" ? !TEMPLATES[name] : !BYGG_AUTH_TEMPLATES[name]) throw new Error("Unknown template");
    return { kind, name, site: siteOf(data?.site) };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    if (data.kind === "auth") {
      const Template = AUTH_TEMPLATES[data.site][data.name] ?? BYGG_AUTH_TEMPLATES[data.name];
      if (!Template) throw new Error("Unknown template");
      const html = await render(React.createElement(Template, {
        siteName: SITE_NAME[data.site], siteUrl: new URL(SITE_LOGIN[data.site]).origin, recipient: "anna@exempel.se",
        confirmationUrl: SITE_LOGIN[data.site], token: "123456", email: "anna@exempel.se",
        oldEmail: "anna@exempel.se", newEmail: "anna.ny@exempel.se",
      }));
      return { html };
    }

    const entry = TEMPLATES[data.name];
    if (!entry?.previewData) {
      return { html: "<p>Mallen saknar exempeldata för förhandsgranskning.</p>" };
    }
    const html = await render(React.createElement(entry.component, entry.previewData));
    // Gemensamma mejl färgas om för Restaurangbokens kunder vid sändning; visa samma resultat här.
    if (data.site === "restaurangboken" && !/^(restaurant-|loggen-)/.test(data.name)) {
      const { loggenBrandEmail } = await import("@/lib/email/loggen-brand.server");
      return { html: loggenBrandEmail({ html }).html ?? html };
    }
    return { html };
  });
