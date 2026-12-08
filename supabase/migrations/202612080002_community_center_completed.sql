-- Old senders omit this value; existing rows and missing fields remain unknown.
alter table public.game_state add column community_center_completed boolean;

create or replace function public.upsert_game_state(payload jsonb) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare applied integer;
begin
  insert into public.game_state as current_state
    (farm_id, farm_name, year, season, day, game_time, today_weather, tomorrow_weather, daily_luck, joja_accessible, community_center_completed, online, captured_at)
  values
    (payload->>'farm_id', payload->>'farm_name', (payload->>'year')::integer, payload->>'season',
     (payload->>'day')::integer, (payload->>'game_time')::integer, payload->>'today_weather',
     payload->>'tomorrow_weather', (payload->>'daily_luck')::double precision, (payload->>'joja_accessible')::boolean,
     (payload->>'community_center_completed')::boolean, (payload->>'online')::boolean, (payload->>'captured_at')::timestamptz)
  on conflict (farm_id) do update set
    farm_name = excluded.farm_name, year = excluded.year, season = excluded.season,
    day = excluded.day, game_time = excluded.game_time, today_weather = excluded.today_weather,
    tomorrow_weather = excluded.tomorrow_weather, daily_luck = excluded.daily_luck,
    joja_accessible = excluded.joja_accessible, community_center_completed = excluded.community_center_completed,
    online = excluded.online, captured_at = excluded.captured_at, updated_at = now()
  where current_state.captured_at < excluded.captured_at;
  get diagnostics applied = row_count;
  return applied > 0;
end;
$$;
revoke all on function public.upsert_game_state(jsonb) from public, anon, authenticated;
grant execute on function public.upsert_game_state(jsonb) to service_role;
