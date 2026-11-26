import { useEffect, useState } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { buttonVariants } from '@/components/ui/button';

export type ConfirmOptions = { title: string; description?: string; confirmLabel?: string; cancelLabel?: string; destructive?: boolean };
let opener: ((options: ConfirmOptions) => Promise<boolean>) | null = null;

/** In-app replacement for window.confirm, which shows the browser's "Från <adress>:" heading. */
export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  return opener ? opener(options) : Promise.resolve(false);
}

export function ConfirmHost() {
  const [pending, setPending] = useState<{ options: ConfirmOptions; resolve: (value: boolean) => void } | null>(null);
  useEffect(() => {
    opener = options => new Promise<boolean>(resolve => setPending(previous => { previous?.resolve(false); return { options, resolve }; }));
    return () => { opener = null; };
  }, []);
  function close(value: boolean) { pending?.resolve(value); setPending(null); }
  const o = pending?.options;
  return (
    <AlertDialog open={Boolean(pending)} onOpenChange={open => { if (!open) close(false); }}>
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>{o?.title}</AlertDialogTitle>
          {o?.description ? <AlertDialogDescription>{o.description}</AlertDialogDescription> : <AlertDialogDescription className="sr-only">Bekräfta eller avbryt.</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => close(false)}>{o?.cancelLabel ?? 'Avbryt'}</AlertDialogCancel>
          <AlertDialogAction className={o?.destructive ? buttonVariants({ variant: 'destructive' }) : undefined} onClick={() => close(true)}>{o?.confirmLabel ?? 'OK'}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
