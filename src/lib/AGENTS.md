# Worker completion and quality checks

- Worker completion requires the latest encrypted device check-in session and never returns stored identity numbers; pure additions apply directly (history follows via employee id), while removals or replacements of stored data require project-owner or accepted-admin approval to prevent QR-based identity overwrites.
- Quality checks and completion are construction-only, with paginated source reads to preserve other brands and larger projects.
- Completion reminder timestamps record actual worker-dialog displays after device-session validation; project-admin reads remain project-scoped and never infer past reminders from check-ins.