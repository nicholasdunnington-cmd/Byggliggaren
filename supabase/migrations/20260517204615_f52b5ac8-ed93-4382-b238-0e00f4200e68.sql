
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null default '',
  byggherre text not null default '',
  huvudentreprenor text not null default '',
  org_nr text not null default '',
  start_date date,
  end_date date,
  skv_id text not null default '',
  qr_token text not null unique default encode(gen_random_bytes(12), 'hex'),
  created_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  org_nr text not null default '',
  contact_person text not null default '',
  phone text not null default '',
  type text not null default 'under' check (type in ('huvud','under')),
  created_at timestamptz not null default now()
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  personal_number text not null default '',
  phone text not null default '',
  role text not null default '',
  created_at timestamptz not null default now()
);

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  type text not null check (type in ('in','out')),
  ts timestamptz not null default now()
);

create index on public.companies(project_id);
create index on public.employees(company_id);
create index on public.check_ins(project_id, ts desc);
create index on public.check_ins(employee_id, ts desc);

alter table public.projects enable row level security;
alter table public.companies enable row level security;
alter table public.employees enable row level security;
alter table public.check_ins enable row level security;

create policy "public read projects" on public.projects for select using (true);
create policy "public write projects" on public.projects for insert with check (true);
create policy "public update projects" on public.projects for update using (true);
create policy "public delete projects" on public.projects for delete using (true);

create policy "public read companies" on public.companies for select using (true);
create policy "public write companies" on public.companies for insert with check (true);
create policy "public update companies" on public.companies for update using (true);
create policy "public delete companies" on public.companies for delete using (true);

create policy "public read employees" on public.employees for select using (true);
create policy "public write employees" on public.employees for insert with check (true);
create policy "public update employees" on public.employees for update using (true);
create policy "public delete employees" on public.employees for delete using (true);

create policy "public read check_ins" on public.check_ins for select using (true);
create policy "public write check_ins" on public.check_ins for insert with check (true);
