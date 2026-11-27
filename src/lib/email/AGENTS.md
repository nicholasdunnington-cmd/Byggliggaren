# Server-side email enqueue

- Server code queues app emails through `queueTemplateEmail` (`queue-email.server.ts`), which adds the unsubscribe token the sender requires; hand-built queue payloads without it are rejected and dead-lettered.

# Receipt attachments

- Byggliggaren receipt emails (activation and monthly) go through the linked Resend connection from its verified receipt subdomain with the PDF attached, because accounting inboxes cannot follow links; other brands and any Resend failure fall back to the existing link-based queue so receipts are never lost or sent from another brand's domain.
