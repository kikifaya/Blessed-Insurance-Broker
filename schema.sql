-- Blessed Insurance Broker: the complete database.
-- For a NEW Supabase project, run only this file once:
-- SQL Editor > New query > paste everything > Run.
-- It is safe to run again; it never deletes data.
--
-- Tables: policies, claims, settings, travel, installments, clients, documents,
-- plus a private "documents" storage bucket for attached files.

create table if not exists public.policies (
  id            text primary key,
  name          text not null,
  mobile        text,
  type          text,
  insurer       text,
  policy_no     text,
  insured       text,          -- what is insured
  issue_date    date,
  months        integer default 12,
  sum_insured   numeric,
  premium       numeric,
  comment       text,
  expiry        date,
  status        text default '',   -- '', 'renewed' or 'not_renewing'
  aware         boolean default false,
  renewed_from  text,
  updated_at    timestamptz default now()
);
create index if not exists policies_expiry_idx on public.policies (expiry);

create table if not exists public.claims (
  id          uuid primary key default gen_random_uuid(),
  client      text not null,
  insurer     text,
  what        text,
  claim_date  date,
  amount      numeric,
  status      text default 'pending',  -- 'pending' or 'settled'
  updated_at  timestamptz default now()
);

create table if not exists public.settings (
  id    text primary key,
  name  text
);

-- Let signed-in users use the tables (newer Supabase projects need this).
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.policies, public.claims, public.settings to authenticated;

-- Only signed-in users can see or change anything.
alter table public.policies enable row level security;
alter table public.claims   enable row level security;
alter table public.settings enable row level security;

drop policy if exists "signed in users" on public.policies;
drop policy if exists "signed in users" on public.claims;
drop policy if exists "signed in users" on public.settings;
create policy "signed in users" on public.policies for all to authenticated using (true) with check (true);
create policy "signed in users" on public.claims   for all to authenticated using (true) with check (true);
create policy "signed in users" on public.settings for all to authenticated using (true) with check (true);

-- Live updates, so two people see each other's changes without refreshing.
do $$ begin
  alter publication supabase_realtime add table public.policies, public.claims;
exception when others then null;
end $$;

-- ---------- Travel and instalment agreements ----------

create table if not exists public.travel (
  id           text primary key default gen_random_uuid()::text,
  client       text,          -- passenger 1, used to list the trip
  countries    text,          -- country / countries to be visited
  travel_plan  text,
  airline      text,
  flight_no    text,
  depart       date,          -- date leaving Seychelles
  return_date  date,          -- date returning Seychelles
  policy_no    text,
  amount       numeric,       -- amount paid
  phone        text,          -- contact phone number
  insurer      text,
  passengers   jsonb default '[]'::jsonb,  -- up to 10: name, passport, dob, phone
  notes        text,          -- special notes / remarks
  form_date    date,
  officer      text,          -- authorised officer
  updated_at   timestamptz default now()
);
create index if not exists travel_depart_idx on public.travel (depart);

create table if not exists public.installments (
  id          text primary key default gen_random_uuid()::text,
  plan_id     text not null,  -- all payments of one plan share this
  client      text not null,
  mobile      text,
  policy_no   text,
  part        integer not null,   -- payment number (1, 2, 3...)
  parts       integer not null,   -- how many payments in the plan
  amount      numeric not null,
  due_date    date,
  paid        boolean default false,
  paid_date   date,
  updated_at  timestamptz default now()
);
-- Instalment agreement details (works for any insurance company).
alter table public.installments
  add column if not exists insurer       text,
  add column if not exists debtor_code   text,
  add column if not exists nin           text,     -- NIN / SBN
  add column if not exists period_from   date,     -- period of insurance
  add column if not exists period_to     date,
  add column if not exists total_premium numeric,  -- total premium due incl. taxes
  add column if not exists loading       text,     -- incl / excl loading of
  add column if not exists contact_name  text,
  add column if not exists signed_date   date,
  add column if not exists receipt_no    text,
  add column if not exists cover_from    date,     -- temporary period of cover
  add column if not exists cover_to      date;
notify pgrst, 'reload schema';

create index if not exists installments_plan_idx on public.installments (plan_id);
create index if not exists installments_due_idx on public.installments (due_date);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.travel, public.installments to authenticated;

alter table public.travel       enable row level security;
alter table public.installments enable row level security;
drop policy if exists "signed in users" on public.travel;
drop policy if exists "signed in users" on public.installments;
create policy "signed in users" on public.travel       for all to authenticated using (true) with check (true);
create policy "signed in users" on public.installments for all to authenticated using (true) with check (true);

do $$ begin
  alter publication supabase_realtime add table public.travel, public.installments;
exception when others then null;
end $$;

-- ---------- Documents, client details and backup date ----------

-- Client details (email, address, ID number...). id = the client's name in lower case.
create table if not exists public.clients (
  id          text primary key,
  name        text,
  email       text,
  address     text,
  id_number   text,     -- NIN or passport number
  dob         date,
  notes       text,
  updated_at  timestamptz default now()
);

-- Files attached to policies, travel forms, instalment agreements and clients.
create table if not exists public.documents (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null,   -- 'policy', 'trip', 'plan' or 'client'
  ref_id       text not null,   -- the id of that policy, trip, plan or client
  name         text not null,   -- original file name
  path         text not null,   -- where the file is kept in storage
  size         bigint,
  mime         text,
  uploaded_at  timestamptz default now()
);
create index if not exists documents_ref_idx on public.documents (kind, ref_id);

-- Remembers when the last Excel backup was downloaded.
alter table public.settings add column if not exists last_backup date;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.clients, public.documents to authenticated;

alter table public.clients   enable row level security;
alter table public.documents enable row level security;
drop policy if exists "signed in users" on public.clients;
drop policy if exists "signed in users" on public.documents;
create policy "signed in users" on public.clients   for all to authenticated using (true) with check (true);
create policy "signed in users" on public.documents for all to authenticated using (true) with check (true);

-- A private storage bucket for the files (20 MB per file).
insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 20971520)
on conflict (id) do nothing;

drop policy if exists "blessed documents read"   on storage.objects;
drop policy if exists "blessed documents upload" on storage.objects;
drop policy if exists "blessed documents change" on storage.objects;
drop policy if exists "blessed documents delete" on storage.objects;
create policy "blessed documents read"   on storage.objects for select to authenticated using (bucket_id = 'documents');
create policy "blessed documents upload" on storage.objects for insert to authenticated with check (bucket_id = 'documents');
create policy "blessed documents change" on storage.objects for update to authenticated using (bucket_id = 'documents') with check (bucket_id = 'documents');
create policy "blessed documents delete" on storage.objects for delete to authenticated using (bucket_id = 'documents');

do $$ begin
  alter publication supabase_realtime add table public.clients, public.documents;
exception when others then null;
end $$;

notify pgrst, 'reload schema';
