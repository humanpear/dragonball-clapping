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
  rematch jsonb not null default '{"status":"idle","acceptedBy":[]}'::jsonb,
  created_at_ms bigint not null,
  updated_at_ms bigint not null
);

alter table public.rooms
  add column if not exists rematch jsonb not null default '{"status":"idle","acceptedBy":[]}'::jsonb;

create table if not exists public.room_presence (
  room_id text references public.rooms(id) on delete cascade,
  match_id text not null,
  player_id uuid not null,
  last_seen_at_ms bigint not null,
  primary key (room_id, match_id, player_id)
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
create index if not exists room_presence_match_idx on public.room_presence(match_id);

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

create or replace function public.request_rematch(
  room_id_input text,
  match_id_input text,
  player_id_input uuid
)
returns jsonb
language plpgsql
security definer
as $$
declare
  room_row public.rooms;
  match_row public.matches;
  rematch_payload jsonb;
  accepted_players uuid[];
  now_ms bigint := (extract(epoch from now()) * 1000)::bigint;
  next_match_id text;
  next_turn_id text;
  requested_by text;
begin
  select * into room_row from public.rooms where id = room_id_input for update;
  if not found then
    raise exception 'room_not_found';
  end if;

  select * into match_row from public.matches where id = match_id_input;
  if not found then
    raise exception 'match_not_found';
  end if;

  if not (player_id_input = any(match_row.player_ids)) then
    raise exception 'forbidden';
  end if;

  if match_row.status <> 'match_result' then
    raise exception 'rematch_not_allowed';
  end if;

  if room_row.current_match_id is not null and room_row.current_match_id <> match_id_input then
    return jsonb_build_object(
      'ok', true,
      'status', 'already_started',
      'nextMatchId', room_row.current_match_id
    );
  end if;

  rematch_payload := coalesce(room_row.rematch, '{}'::jsonb);
  requested_by := coalesce(rematch_payload->>'requestedBy', player_id_input::text);
  accepted_players := coalesce(
    (
      select array_agg(distinct value::uuid)
      from jsonb_array_elements_text(coalesce(rematch_payload->'acceptedBy', '[]'::jsonb))
    ),
    '{}'::uuid[]
  );

  if not (player_id_input = any(accepted_players)) then
    accepted_players := array_append(accepted_players, player_id_input);
  end if;

  if coalesce(array_length(accepted_players, 1), 0) < array_length(match_row.player_ids, 1) then
    update public.rooms
      set status = 'finished',
          rematch = jsonb_build_object(
            'status', 'pending',
            'requestedBy', requested_by,
            'acceptedBy', to_jsonb(accepted_players),
            'decidedAtMs', now_ms
          ),
          updated_at_ms = now_ms
      where id = room_id_input;

    return jsonb_build_object(
      'ok', true,
      'status', 'rematch_waiting',
      'acceptedBy', to_jsonb(accepted_players)
    );
  end if;

  next_match_id := 'match-' || now_ms::text || '-' || substr(md5(random()::text), 1, 6);
  next_turn_id := next_match_id || '-turn-0';

  insert into public.matches (
    id,
    room_id,
    status,
    player_ids,
    current_turn_id,
    current_turn_index,
    player_states,
    created_at_ms,
    updated_at_ms
  )
  values (
    next_match_id,
    room_id_input,
    'turn_input_open',
    match_row.player_ids,
    next_turn_id,
    0,
    (
      select jsonb_object_agg(
        p::text,
        jsonb_build_object('playerId', p::text, 'energy', 0, 'roundWins', 0)
      )
      from unnest(match_row.player_ids) as p
    ),
    now_ms,
    now_ms
  );

  insert into public.turns (
    id,
    room_id,
    match_id,
    index,
    status,
    beat_length_ms,
    starts_at_ms,
    lock_at_ms,
    resolve_at_ms,
    created_at_ms,
    updated_at_ms
  )
  values (
    next_turn_id,
    room_id_input,
    next_match_id,
    0,
    'input_open',
    2000,
    now_ms,
    now_ms + 6000,
    now_ms + 8000,
    now_ms,
    now_ms
  );

  update public.rooms
    set status = 'in_match',
        current_match_id = next_match_id,
        rematch = jsonb_build_object(
          'status', 'accepted',
          'requestedBy', requested_by,
          'acceptedBy', to_jsonb(accepted_players),
          'decidedAtMs', now_ms
        ),
        updated_at_ms = now_ms
    where id = room_id_input;

  delete from public.room_presence
    where room_id = room_id_input;

  return jsonb_build_object(
    'ok', true,
    'status', 'rematch_started',
    'nextMatchId', next_match_id
  );
end;
$$;

alter function public.request_rematch(text, text, uuid) owner to postgres;

-- RLS
alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.matches enable row level security;
alter table public.turns enable row level security;
alter table public.submissions enable row level security;
alter table public.room_presence enable row level security;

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

create policy "room_presence_select_members" on public.room_presence
  for select using (
    exists (
      select 1 from public.matches
      where public.matches.id = public.room_presence.match_id
      and auth.uid() = any(public.matches.player_ids)
    )
  );
create policy "room_presence_upsert_self" on public.room_presence
  for insert with check (auth.uid() = player_id);
create policy "room_presence_update_self" on public.room_presence
  for update using (auth.uid() = player_id);

-- Realtime
alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.matches;
alter publication supabase_realtime add table public.turns;
alter publication supabase_realtime add table public.submissions;
alter publication supabase_realtime add table public.room_presence;
