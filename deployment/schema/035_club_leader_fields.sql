-- 035: database plan stage 4 (database side). Club fields from the shared record get their own records.
-- 13 of them members may read too (see club_field_readable); the rest only leaders of the club's division.
-- The shared record keeps, per club, about 33 fields that only leaders use (visit status, renewal
-- status, suspension risk, DCP counts, notes, aliases ...). hdg_clubs is readable by every district
-- user, so these go to a separate table that only leaders of the club's division read.
-- One row per club, program year and field: two leaders editing different fields, or different
-- clubs, never touch each other's work, and a late edit is set aside per field (rule 33).
-- Every change keeps a before and after copy (rule 12). The shared record is only read (rule 31).
-- Apply as the migration administrator, test project first. Undo: 035_club_leader_fields_rollback.sql.
begin;

create table public.hdg_club_leader_fields (
 id uuid not null default gen_random_uuid() unique,
 club_number text not null references public.hdg_clubs(club_number),
 year_start int not null references public.hdg_program_years(year_start),
 field text not null check (field ~ '^[A-Za-z][A-Za-z0-9_]{0,63}$'),
 value jsonb not null check (value <> 'null'::jsonb and octet_length(value::text) <= 32768),
 updated_at timestamptz not null default clock_timestamp(),
 updated_by uuid references auth.users(id) on delete set null,
 primary key (club_number, year_start, field)
);
alter table public.hdg_club_leader_fields enable row level security;
alter table public.hdg_club_leader_fields force row level security;
revoke all on public.hdg_club_leader_fields from public, anon, authenticated, service_role;
grant select on public.hdg_club_leader_fields to authenticated;

-- The division and area come from the club's approved alignment in that program year.
create function hdg_sync_private.club_leader_scope(p_club text, p_year int, p_write boolean)
returns boolean language sql stable security definer set search_path to '' as $$
 select coalesce((select hdg_sync_private.leader_scope(left(a,1), a, p_write)
                  from (select hdg_sync_private.club_area(p_club, p_year) a) x where a is not null), false)
$$;
revoke all on function hdg_sync_private.club_leader_scope(text,int,boolean) from public, anon;
grant execute on function hdg_sync_private.club_leader_scope(text,int,boolean) to authenticated;

-- Fields members may also read (owner's pick, 31 Dec 2026). Every other field stays with the leaders
-- of the club's division. Number, name, city and area live in hdg_clubs, which every district user reads.
create function hdg_sync_private.club_field_readable(p_club text, p_year int, p_field text)
returns boolean language sql stable security definer set search_path to '' as $$
 select hdg_sync_private.club_leader_scope(p_club, p_year, false)
  or (p_field = any(array['mode','island','clubType','publicProfile','alias','aliases','members','baseMembers',
                          'newMembers','dcpGoals','educationAwards','meetings','status'])
      and hdg_sync_private.is_district_user())
$$;
revoke all on function hdg_sync_private.club_field_readable(text,int,text) from public, anon;
grant execute on function hdg_sync_private.club_field_readable(text,int,text) to authenticated;

create policy hdg_club_leader_fields_read on public.hdg_club_leader_fields for select to authenticated
 using (hdg_sync_private.club_field_readable(club_number, year_start, field));
create trigger hdg_club_leader_fields_history after insert or update or delete on public.hdg_club_leader_fields
 for each row execute function hdg_sync_private.log_edit();

-- Save some fields of one club. p_fields: {field: value}; a JSON null removes the field.
-- p_loaded_at: when the app last loaded this club's fields. A field someone else changed after that
-- keeps the newer value; the late value is set aside in superseded_edits and the answer says so.
-- The answer always carries every current field, so the app quietly shows the newer values.
create function public.hdg_save_club_leader_fields(p_club text, p_year int, p_fields jsonb, p_loaded_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare me uuid := auth.uid(); k text; v jsonb; cur public.hdg_club_leader_fields; late text[] := '{}';
begin
 if not hdg_sync_private.club_leader_scope(p_club, p_year, true) then
  raise exception 'Outside your leader edit scope' using errcode='42501';
 end if;
 if jsonb_typeof(p_fields) is distinct from 'object' or (select count(*) from jsonb_object_keys(p_fields)) > 60 then
  raise exception 'Invalid club fields' using errcode='22023';
 end if;
 for k, v in select key, value from jsonb_each(p_fields) loop
  if k !~ '^[A-Za-z][A-Za-z0-9_]{0,63}$' or octet_length(v::text) > 32768 then
   raise exception 'Invalid club field' using errcode='22023';
  end if;
  select * into cur from public.hdg_club_leader_fields where club_number=p_club and year_start=p_year and field=k for update;
  if found and cur.value is not distinct from v then continue; end if;
  if found and (p_loaded_at is null or cur.updated_at > p_loaded_at) then
   insert into hdg_sync_private.superseded_edits(actor, table_name, row_key, based_on, patch)
    values (me, 'hdg_club_leader_fields', p_club||':'||p_year||':'||k, p_loaded_at, jsonb_build_object(k, v));
   late := late || k; continue;
  end if;
  if v = 'null'::jsonb then
   delete from public.hdg_club_leader_fields where club_number=p_club and year_start=p_year and field=k;
  elsif found then
   update public.hdg_club_leader_fields set value=v, updated_at=clock_timestamp(), updated_by=me
    where club_number=p_club and year_start=p_year and field=k;
  else
   insert into public.hdg_club_leader_fields(club_number, year_start, field, value, updated_by)
    values (p_club, p_year, k, v, me)
    on conflict (club_number, year_start, field) do nothing;
   if not found then
    insert into hdg_sync_private.superseded_edits(actor, table_name, row_key, based_on, patch)
     values (me, 'hdg_club_leader_fields', p_club||':'||p_year||':'||k, p_loaded_at, jsonb_build_object(k, v));
    late := late || k;
   end if;
  end if;
 end loop;
 return jsonb_build_object('applied', true, 'late', to_jsonb(late),
  'fields', (select coalesce(jsonb_object_agg(field, value), '{}') from public.hdg_club_leader_fields
             where club_number=p_club and year_start=p_year),
  'updated_at', (select max(updated_at) from public.hdg_club_leader_fields where club_number=p_club and year_start=p_year));
end $$;
revoke all on function public.hdg_save_club_leader_fields(text,int,jsonb,timestamptz) from public, anon, service_role;
grant execute on function public.hdg_save_club_leader_fields(text,int,jsonb,timestamptz) to authenticated;

-- Copy and compare (server side only). p_db is the shared record's "database" object.
-- Fields kept elsewhere are left out: the number, the area (hdg_club_alignment), name and city (hdg_clubs).
create function hdg_sync_private.stage4_expected(p_division text, p_year int, p_db jsonb)
returns table(club_number text, field text, value jsonb, problem text)
language sql stable security definer set search_path to '' as $$
 with cs as (select c from jsonb_array_elements(case when jsonb_typeof(p_db->'clubs')='array' then p_db->'clubs' else '[]' end) c),
  cn as (select c, case when jsonb_typeof(c)='object' and btrim(coalesce(c->>'number','')) ~ '^0*[1-9][0-9]*$'
                   then ltrim(btrim(c->>'number'),'0') end num from cs),
  ca as (select c, num, hdg_sync_private.club_area(num, p_year) a from cn)
 select num, null, null, case when num is null then 'club number' else 'club not aligned in this division' end
  from ca where num is null or a is null or left(a,1)<>p_division
 union all
 select num, f.key, f.value,
  case when f.key !~ '^[A-Za-z][A-Za-z0-9_]{0,63}$' then 'field name'
       when octet_length(f.value::text) > 32768 then 'too large' end
  from ca, jsonb_each(ca.c) f(key, value)
  where num is not null and left(a,1)=p_division and f.value <> 'null'::jsonb
    and f.key not in ('id','number','area','name','city')
$$;

create function hdg_sync_private.copy_stage4(p_division text, p_year int, p_db jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare n int;
begin
 if auth.uid() is not null then raise exception 'Server-side only' using errcode='42501'; end if;
 insert into public.hdg_club_leader_fields(club_number, year_start, field, value)
  select e.club_number, p_year, e.field, e.value from hdg_sync_private.stage4_expected(p_division, p_year, p_db) e
  where e.field is not null and e.problem is null
  on conflict (club_number, year_start, field) do nothing;
 get diagnostics n = row_count;
 return jsonb_build_object('fields', n, 'skipped',
  (select coalesce(jsonb_agg(jsonb_build_object('club', coalesce(e.club_number,'?'), 'field', e.field, 'why', e.problem)), '[]')
   from hdg_sync_private.stage4_expected(p_division, p_year, p_db) e where e.problem is not null));
end $$;

create function hdg_sync_private.compare_stage4(p_division text, p_year int, p_db jsonb)
returns jsonb language sql stable security definer set search_path to '' as $$
 with e as (select * from hdg_sync_private.stage4_expected(p_division, p_year, p_db)),
  ex as (select club_number, field, value from e where field is not null and problem is null),
  tb as (select f.club_number, f.field, f.value from public.hdg_club_leader_fields f
         where f.year_start=p_year and left(hdg_sync_private.club_area(f.club_number, p_year),1)=p_division),
  cs as (select ltrim(btrim(c->>'number'),'0') num, c->>'name' nm, c->>'city' city
         from jsonb_array_elements(case when jsonb_typeof(p_db->'clubs')='array' then p_db->'clubs' else '[]' end) c)
 select jsonb_build_object(
  'fields_expected', (select count(*) from ex), 'fields_table', (select count(*) from tb),
  'missing', (select coalesce(jsonb_agg(club_number||'.'||field), '[]') from (select * from ex except all select * from tb) x),
  'extra', (select coalesce(jsonb_agg(club_number||'.'||field), '[]') from (select * from tb except all select * from ex) x),
  'names_differ', (select count(*) from cs join public.hdg_clubs h on h.club_number=cs.num where h.name is distinct from cs.nm),
  'cities_differ', (select count(*) from cs join public.hdg_clubs h on h.club_number=cs.num where h.city is distinct from cs.city),
  'skipped', (select coalesce(jsonb_agg(jsonb_build_object('club', coalesce(club_number,'?'), 'field', field, 'why', problem)), '[]')
              from e where problem is not null))
$$;
revoke all on function hdg_sync_private.stage4_expected(text,int,jsonb), hdg_sync_private.copy_stage4(text,int,jsonb),
 hdg_sync_private.compare_stage4(text,int,jsonb) from public, anon, authenticated, service_role;

notify pgrst, 'reload schema';
commit;
