import * as React from "react";
import { DialogContent } from "@/components/ui/dialog";
import { getSiteBrand } from "@/lib/site-brand";
import { cn } from "@/lib/utils";

/**
 * Formulärrutor: samma innehåll överallt. På webben och i sparad webbapp en vanlig ruta;
 * i App Store-appen gör stilmallen (.app-form-view) den till en egen vy över hela skärmen
 * med stängknapp uppe till höger och knapparna fast i nederkanten. Rutan märks med sajten
 * så att appvyn får sajtens egna färger (Restaurangboken), eftersom rutor ritas utanför sidans tema.
 */
export const FormDialogContent = React.forwardRef<
  React.ElementRef<typeof DialogContent>,
  React.ComponentPropsWithoutRef<typeof DialogContent>
>(({ className, ...props }, ref) => <DialogContent ref={ref} data-site={getSiteBrand()} className={cn("app-form-view", className)} {...props} />);
FormDialogContent.displayName = "FormDialogContent";
