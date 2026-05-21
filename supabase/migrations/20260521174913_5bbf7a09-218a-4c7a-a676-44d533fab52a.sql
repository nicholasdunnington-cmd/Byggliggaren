
create table public.skv_shares (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  owner_id uuid not null,
  password_hash text not null,
  file_path text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.skv_shares enable row level security;

create policy "owner read skv_shares"
on public.skv_shares for select
using (auth.uid() = owner_id);

create policy "owner delete skv_shares"
on public.skv_shares for delete
using (auth.uid() = owner_id);

create policy "owner insert skv_shares"
on public.skv_shares for insert
with check (auth.uid() = owner_id);

insert into storage.buckets (id, name, public)
values ('skv-exports', 'skv-exports', false)
on conflict (id) do nothing;
