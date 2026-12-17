# Server-side email enqueue

- Server code queues app emails through `queueTemplateEmail` (`queue-email.server.ts`), which adds the unsubscribe token the sender requires; hand-built queue payloads without it are rejected and dead-lettered.

# Receipt attachments

- Byggliggaren receipt emails (activation and monthly) go through the linked Resend connection from its verified receipt subdomain with the PDF attached, because accounting inboxes cannot follow links; other brands and any Resend failure fall back to the existing link-based queue so receipts are never lost or sent from another brand's domain.

# Shared mail layout and other brands

- Byggliggaren mails share `BrandLayout`/`styles` with `ActionButton`, `SpecTable` and `Steps` (`email-templates/_parts.tsx`); Pizzaregistret's and Restaurangboken's own templates stay on `LegacyBrandLayout`/`legacyStyles`, and shared mails sent to those brands are recoloured by exact-string rules in `pizza-brand.server.ts`/`loggen-brand.server.ts`, so a change to the shared markup or style values must update those rules and `byggliggaren-layout.test.tsx` or the other brands inherit Byggliggaren's look.
