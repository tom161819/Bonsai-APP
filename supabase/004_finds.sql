-- Bonsai deník: nálezy yamadori na mapě. Spusťte jednou v Supabase (SQL Editor), samostatně v prázdném okně.
-- Každý pěstitel vidí a mění jen své nálezy (Row Level Security). Fotky nálezů leží ve stejném soukromém úložišti jako fotky stromů.

create table if not exists public.finds (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  species text not null default '',
  status text not null default 'seen' check (status in ('seen', 'prep', 'dug', 'gone')),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  found_on text not null default '',
  trunk text not null default '',
  permission text not null default '',
  pickup text not null default '',
  notes text not null default '',
  tree_id text,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.find_photos (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  find_id text not null references public.finds (id) on delete cascade,
  path text not null,
  taken_on date not null,
  caption text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists finds_user on public.finds (user_id);
create index if not exists find_photos_user on public.find_photos (user_id);

alter table public.finds enable row level security;
alter table public.find_photos enable row level security;

create policy "own finds" on public.finds for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own find photos" on public.find_photos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.finds, public.find_photos to authenticated;

notify pgrst, 'reload schema';
