# Server-side email enqueue

- Server code queues app emails through `queueTemplateEmail` (`queue-email.server.ts`), which adds the unsubscribe token the sender requires; hand-built queue payloads without it are rejected and dead-lettered.

# Receipt attachments

- Byggliggaren receipt emails (activation and monthly) go through the linked Resend connection from its verified receipt subdomain with the PDF attached, because accounting inboxes cannot follow links; other brands and any Resend failure fall back to the existing link-based queue so receipts are never lost or sent from another brand's domain.

# Shared mail layout and other brands

- Byggliggaren mails share `BrandLayout`/`styles` with `ActionButton`, `SpecTable` and `Steps` (`email-templates/_parts.tsx`); Restaurangboken's own templates share `RestaurantLayout`/`rs` in `_restaurant.tsx`, which reuses the same parts through their `theme` prop, and only Pizzaregistret's own templates stay on `LegacyBrandLayout`/`legacyStyles`. Shared mails sent to those brands are recoloured by exact-string rules in `pizza-brand.server.ts`/`loggen-brand.server.ts`, so a change to the shared markup or style values must update those rules and the layout tests or the other brands inherit Byggliggaren's look; Restaurangboken's theme values must differ from Byggliggaren's so the recolouring leaves its own mails untouched (tested).

# Restaurant app reminder

- The day-after app mail for new Restaurangboken businesses runs inside the existing daily `send-project-activation-reminders` hook (rule in browser-safe `restaurant-app-reminder.ts`, tested) and deduplicates per recipient through `email_send_log`, so no extra scheduled job is needed and nobody gets it twice.

# Restaurant staff welcome

- The welcome mail to new Restaurangboken staff is sent through the shared send route with only the employee id; the route resolves recipient and content from the stored employee, requires project membership and sends at most once per employee (`email_send_log` message id), so the form can never mail an arbitrary address or repeat itself. SMS is deliberately not part of it yet.

# Entreprenadkoll mail

- Entreprenadkoll's sign-in mails use their own templates (`entreprenadkoll-auth.tsx`, layout `_entreprenadkoll.tsx`), chosen in the auth webhook when the link returns to its pages, and carry the sender name `Entreprenadkoll`; the queue skips other brands' recolouring for that sender name, so a person who is also a restaurant or pizza customer still gets the yellow mail.
- Payment notices to the admin for Entreprenadkoll come from the Stripe webhook's account branch (subscription created while the free month runs = started, first positive paid invoice = paid), since its subscriptions belong to a person and never reach the project invoice handler.

