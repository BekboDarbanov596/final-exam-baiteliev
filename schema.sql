begin;

create table if not exists public.outages (
  id uuid primary key default gen_random_uuid(),
  district text not null check (district in (
    'Aleksandrovka', 'Belovodskoye', 'Lebedinovka', 'Novopokrovka', 'Petrovka', 'Sokuluk'
  )),
  type text not null check (type in ('Electricity', 'Water', 'Heating')),
  hours numeric not null check (hours >= 0 and hours < 'Infinity'::numeric),
  is_priority_site boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists outages_created_at_id_idx
  on public.outages (created_at desc, id desc);

alter table public.outages enable row level security;
revoke all on table public.outages from public, anon, authenticated;
grant select on table public.outages to anon;
grant insert (id, district, type, hours, is_priority_site) on table public.outages to anon;

drop policy if exists "Anyone can read reports" on public.outages;
create policy "Anyone can read reports"
  on public.outages for select to anon using (true);

drop policy if exists "Anyone can submit reports" on public.outages;
create policy "Anyone can submit reports"
  on public.outages for insert to anon with check (true);

commit;
