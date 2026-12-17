-- Blessed Insurance Broker: new tables for Travel and Installments.
-- Safe to run more than once. Run it in Supabase: SQL Editor > New query > paste everything > Run.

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
