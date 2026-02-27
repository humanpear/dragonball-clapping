-- Supabase schema for Dragonball SS MVP

create table if not exists public.profiles (
  id uuid primary key,
  nickname text not null,
  avatar_url text,
  last_seen_at timestamptz,
  stats_wins integer not null default 0,
  stats_losses integer not null default 0
);

create table if not exists public.rooms (
  id text primary key,
  code text unique not null,
  status text not null,
  host_id uuid not null,
  player_ids uuid[] not null,
  current_match_id text,
  created_at_ms bigint not null,
  updated_at_ms bigint not null
);

create table if not exists public.matches (
  id text primary key,
  room_id text references public.rooms(id) on delete cascade,
  status text not null,
  player_ids uuid[] not null,
  current_turn_id text,
  current_turn_index integer not null default 0,
  player_states jsonb not null default '{}'::jsonb,
  created_at_ms bigint not null,
  updated_at_ms bigint not null
);

create table if not exists public.turns (
  id text primary key,
  room_id text references public.rooms(id) on delete cascade,
  match_id text references public.matches(id) on delete cascade,
  index integer not null,
  status text not null,
  beat_length_ms integer not null,
  starts_at_ms bigint not null,
  lock_at_ms bigint not null,
  resolve_at_ms bigint not null,
  resolution jsonb,
  created_at_ms bigint not null,
  updated_at_ms bigint not null
);

create table if not exists public.submissions (
  room_id text references public.rooms(id) on delete cascade,
  match_id text references public.matches(id) on delete cascade,
  turn_id text references public.turns(id) on delete cascade,
  player_id uuid not null,
  action text not null,
  submitted_at_ms bigint not null,
  client_time_ms bigint,
  primary key (room_id, match_id, turn_id, player_id)
);

create index if not exists rooms_status_idx on public.rooms(status);
create index if not exists matches_room_idx on public.matches(room_id);
create index if not exists turns_match_idx on public.turns(match_id);
create index if not exists submissions_turn_idx on public.submissions(turn_id);

-- RPC: join room with concurrency-safe update
create or replace function public.join_room(room_code text, player_id uuid)
returns public.rooms
language plpgsql
security definer
as $$
declare
  room_row public.rooms;
  next_players uuid[];
begin
  select * into room_row from public.rooms where code = room_code for update;
  if not found then
    raise exception 'room_not_found';
  end if;

  if room_row.player_ids @> array[player_id] then
    return room_row;
  end if;

  if array_length(room_row.player_ids, 1) >= 2 then
    raise exception 'room_full';
  end if;

  next_players := array_append(room_row.player_ids, player_id);

  update public.rooms
    set player_ids = next_players,
        status = case when array_length(next_players, 1) >= 2 then 'ready' else room_row.status end,
        updated_at_ms = (extract(epoch from now()) * 1000)::bigint
    where code = room_code
    returning * into room_row;

  return room_row;
end;
$$;

alter function public.join_room(text, uuid) owner to postgres;

-- RLS
alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.matches enable row level security;
alter table public.turns enable row level security;
alter table public.submissions enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

create policy "rooms_select_members_or_waiting" on public.rooms
  for select using (
    status = 'waiting'
    or auth.uid() = any(player_ids)
  );
create policy "rooms_insert_host" on public.rooms
  for insert with check (
    auth.uid() = host_id
    and array_length(player_ids, 1) = 1
    and auth.uid() = any(player_ids)
  );
create policy "rooms_update_members" on public.rooms
  for update using (auth.uid() = any(player_ids));

create policy "matches_select_members" on public.matches
  for select using (auth.uid() = any(player_ids));
create policy "matches_insert_members" on public.matches
  for insert with check (auth.uid() = any(player_ids));
create policy "matches_update_members" on public.matches
  for update using (auth.uid() = any(player_ids));

create policy "turns_select_members" on public.turns
  for select using (
    exists (
      select 1 from public.matches
      where public.matches.id = public.turns.match_id
      and auth.uid() = any(public.matches.player_ids)
    )
  );
create policy "turns_insert_members" on public.turns
  for insert with check (
    exists (
      select 1 from public.matches
      where public.matches.id = public.turns.match_id
      and auth.uid() = any(public.matches.player_ids)
    )
  );
create policy "turns_update_members" on public.turns
  for update using (
    exists (
      select 1 from public.matches
      where public.matches.id = public.turns.match_id
      and auth.uid() = any(public.matches.player_ids)
    )
  );

create policy "submissions_select_members" on public.submissions
  for select using (
    exists (
      select 1 from public.matches
      where public.matches.id = public.submissions.match_id
      and auth.uid() = any(public.matches.player_ids)
    )
  );
create policy "submissions_insert_self" on public.submissions
  for insert with check (auth.uid() = player_id);
create policy "submissions_update_self" on public.submissions
  for update using (auth.uid() = player_id);

-- Realtime
alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.matches;
alter publication supabase_realtime add table public.turns;
alter publication supabase_realtime add table public.submissions;
