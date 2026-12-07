-- Independent latest snapshot per farm; no game_state changes or history.
create table public.bundle_state (
  farm_id text primary key check (farm_id ~ '^[0-9]{1,20}$'),
  schema_version integer not null check (schema_version = 1),
  rooms jsonb not null check (jsonb_typeof(rooms) = 'array'),
  bundles jsonb not null check (jsonb_typeof(bundles) = 'array'),
  captured_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.bundle_state enable row level security;
revoke all on public.bundle_state from public, anon, authenticated;
grant select on public.bundle_state to anon, authenticated;
create policy "Public can read bundle state" on public.bundle_state for select to anon, authenticated using (true);

create function public.upsert_bundle_state(payload jsonb) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare applied integer; current_row public.bundle_state%rowtype;
begin
  insert into public.bundle_state as current_state (farm_id, schema_version, rooms, bundles, captured_at)
  values (payload->>'farm_id', (payload->>'schema_version')::integer, payload->'rooms', payload->'bundles', (payload->>'captured_at')::timestamptz)
  on conflict (farm_id) do update set
    schema_version = excluded.schema_version, rooms = excluded.rooms, bundles = excluded.bundles,
    captured_at = excluded.captured_at, updated_at = now()
  where current_state.captured_at < excluded.captured_at;
  get diagnostics applied = row_count;
  if applied > 0 then return 'applied'; end if;
  select * into current_row from public.bundle_state where farm_id = payload->>'farm_id';
  if current_row.captured_at = (payload->>'captured_at')::timestamptz
     and current_row.schema_version = (payload->>'schema_version')::integer
     and current_row.rooms = payload->'rooms' and current_row.bundles = payload->'bundles' then
    return 'identical';
  end if;
  return 'stale';
end;
$$;
revoke all on function public.upsert_bundle_state(jsonb) from public, anon, authenticated;
grant execute on function public.upsert_bundle_state(jsonb) to service_role;

alter publication supabase_realtime add table public.bundle_state;
