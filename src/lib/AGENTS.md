# Worker completion and quality checks

- Worker completion requires the latest encrypted device check-in session and never returns stored identity numbers; pure additions apply directly (history follows via employee id), while removals or replacements of stored data require project-owner or accepted-admin approval to prevent QR-based identity overwrites.
- Quality checks and completion are construction-only, with paginated source reads to preserve other brands and larger projects.
- Completion reminder timestamps record actual worker-dialog displays after device-session validation; project-admin reads remain project-scoped and never infer past reminders from check-ins.

# Brand and privacy risk scan

- Scanning fetches published sites server-side in small browser-driven batches; matching rules (including competitor names) stay in `brand-risk.server.ts` so names never ship to clients. The manual is scanned via `manual-text.server.ts`, regenerated with `scripts/build_manual_text.py` whenever the PDF changes.

# Copying from an earlier project

- New construction projects copy chosen companies, people, settings and invites from the owner's own earlier Byggliggaren project as new project-scoped rows under owner RLS; location checks are re-geocoded for the new address, and byggherre is never prefilled because it usually differs.
