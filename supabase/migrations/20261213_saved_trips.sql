-- Private saved itineraries. Auth users are managed by Supabase Auth; passwords are never stored in this table.
create table if not exists public.saved_trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  original_query text not null check (char_length(original_query) <= 500),
  city text not null check (city in ('bengaluru', 'delhi')),
  itinerary jsonb not null check (jsonb_typeof(itinerary) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists saved_trips_owner_created_idx
  on public.saved_trips (user_id, created_at desc);

alter table public.saved_trips enable row level security;
alter table public.saved_trips force row level security;

revoke all on public.saved_trips from anon, authenticated;
grant select, insert, delete on public.saved_trips to authenticated;

drop policy if exists "read own saved trips" on public.saved_trips;
create policy "read own saved trips"
  on public.saved_trips for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "insert own saved trips" on public.saved_trips;
create policy "insert own saved trips"
  on public.saved_trips for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "delete own saved trips" on public.saved_trips;
create policy "delete own saved trips"
  on public.saved_trips for delete
  to authenticated
  using ((select auth.uid()) = user_id);
