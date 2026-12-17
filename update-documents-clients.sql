-- Blessed Insurance Broker: documents, client details and backup date.
-- Run this once in Supabase: SQL Editor > New query > paste everything > Run.
-- Safe to run more than once. It never deletes data.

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
