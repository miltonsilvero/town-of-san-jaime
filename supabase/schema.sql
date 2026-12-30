-- Town of San Jaime — Future Online Persistence Schema (Supabase / PostgreSQL)
-- Safe to apply when transitioning beyond Beta 1 LAN mode.

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  room_code text not null,
  game_mode text not null check (game_mode in ('CLASSIC', 'PRESENCIAL')),
  winning_faction text not null,
  nights_played integer not null default 0,
  player_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.match_participants (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  player_name text not null,
  role_id text not null,
  faction text not null,
  survived boolean not null default false,
  won boolean not null default false
);
