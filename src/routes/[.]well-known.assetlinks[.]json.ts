import { createFileRoute } from '@tanstack/react-router';
import type {} from '@tanstack/react-start';
import { appForHost } from '@/lib/app-identity';
import { androidAssetLinks } from '@/lib/android-app-links';

export const Route = createFileRoute('/.well-known/assetlinks.json')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '').split(',')[0] ?? '';
        // Bara Byggliggaren har en Android-app; Restaurangbokens adresser gör inget anspråk.
        if (appForHost(host)?.key !== 'byggliggaren') return new Response('Not found', { status: 404 });
        return new Response(JSON.stringify(androidAssetLinks()), {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600', Vary: 'Host' },
        });
      },
    },
  },
});