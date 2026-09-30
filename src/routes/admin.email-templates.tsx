import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, useTransition } from "react";
import {
  adminListEmailTemplates,
  adminRenderEmailTemplate,
} from "@/lib/email-templates.functions";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Eye, Mail, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/admin/email-templates")({
  head: () => ({
    meta: [{ title: "Mailmallar – Admin – Byggliggaren" }, { name: "robots", content: "noindex" }],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ["admin", "email-templates"],
      queryFn: () => adminListEmailTemplates(),
    });
  },
  errorComponent: EmailTemplatesError as never,
  notFoundComponent: EmailTemplatesNotFound,
  component: EmailTemplatesPage,
});

function EmailTemplatesPage() {
  const { data: listData } = useSuspenseQuery({
    queryKey: ["admin", "email-templates"],
    queryFn: () => adminListEmailTemplates(),
  });
  const renderTemplate = useServerFn(adminRenderEmailTemplate);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function openPreview(name: string) {
    setPreviewName(name);
    setPreviewHtml(null);
    startTransition(async () => {
      const res = await renderTemplate({ data: { name } });
      setPreviewHtml(res.html);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mailmallar</h1>
          <p className="text-muted-foreground">
            Förhandsgranska alla registrerade e-postmallar i ett och samma ställe.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link to="/admin">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Tillbaka
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {listData.templates.map((template) => (
          <Card key={template.name} className="flex flex-col">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base font-semibold">{template.displayName}</CardTitle>
                <Badge variant="secondary" className="shrink-0">
                  <Mail className="h-3 w-3 mr-1" />
                  {template.name}
                </Badge>
              </div>
              <CardDescription className="line-clamp-2">{template.subject}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto pt-0">
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                disabled={!template.hasPreviewData || isPending}
                onClick={() => openPreview(template.name)}
              >
                <Eye className="h-4 w-4 mr-2" />
                Förhandsgranska
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {previewName && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border bg-surface">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Förhandsgranskning</CardTitle>
                <CardDescription>{previewName}</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setPreviewName(null)}>
                Stäng
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isPending || !previewHtml ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : (
              <div
                className="w-full bg-white"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function EmailTemplatesError({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-destructive">
        <AlertCircle className="h-5 w-5" />
        <h1 className="text-lg font-semibold">Kunde inte ladda mailmallar</h1>
      </div>
      <p className="text-muted-foreground">{error.message}</p>
      <div className="flex gap-2">
        <Button onClick={() => { router.invalidate(); reset(); }}>Försök igen</Button>
        <Button variant="outline" asChild>
          <Link to="/admin">Tillbaka</Link>
        </Button>
      </div>
    </div>
  );
}

function EmailTemplatesNotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Sidan hittades inte</h1>
      <p className="text-muted-foreground">Mailmall-vyn finns inte på den här adressen.</p>
      <Button asChild>
        <Link to="/admin">Till admin</Link>
      </Button>
    </div>
  );
}
