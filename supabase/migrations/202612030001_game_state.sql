create table public.game_state (
  farm_id text primary key check (farm_id ~ '^[0-9]{1,20}$'),
  farm_name text not null check (length(farm_name) between 1 and 100),
  year integer not null check (year between 1 and 9999),
  season text not null check (season in ('spring', 'summer', 'fall', 'winter')),
  day integer not null check (day between 1 and 28),
  game_time integer not null check (game_time between 600 and 2600 and game_time % 100 in (0, 10, 20, 30, 40, 50)),
  today_weather text,
  tomorrow_weather text,
  daily_luck double precision check (daily_luck between -0.1 and 0.1),
  online boolean not null,
  captured_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.game_state enable row level security;
revoke insert, update, delete, truncate on public.game_state from anon, authenticated;
grant select on public.game_state to anon, authenticated;
create policy "Public can read game state" on public.game_state for select to anon, authenticated using (true);

-- Atomic timestamp comparison prevents delayed requests from overwriting newer state.
create function public.upsert_game_state(payload jsonb) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare applied integer;
begin
  insert into public.game_state as current_state
    (farm_id, farm_name, year, season, day, game_time, today_weather, tomorrow_weather, daily_luck, online, captured_at)
  values
    (payload->>'farm_id', payload->>'farm_name', (payload->>'year')::integer, payload->>'season',
     (payload->>'day')::integer, (payload->>'game_time')::integer, payload->>'today_weather',
     payload->>'tomorrow_weather', (payload->>'daily_luck')::double precision,
     (payload->>'online')::boolean, (payload->>'captured_at')::timestamptz)
  on conflict (farm_id) do update set
    farm_name = excluded.farm_name, year = excluded.year, season = excluded.season,
    day = excluded.day, game_time = excluded.game_time, today_weather = excluded.today_weather,
    tomorrow_weather = excluded.tomorrow_weather, daily_luck = excluded.daily_luck,
    online = excluded.online, captured_at = excluded.captured_at, updated_at = now()
  where current_state.captured_at < excluded.captured_at;
  get diagnostics applied = row_count;
  return applied > 0;
end;
$$;
revoke all on function public.upsert_game_state(jsonb) from public, anon, authenticated;
grant execute on function public.upsert_game_state(jsonb) to service_role;
alter publication supabase_realtime add table public.game_state;
