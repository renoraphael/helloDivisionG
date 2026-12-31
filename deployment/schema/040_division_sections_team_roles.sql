-- 040: database plan stage 7, database side (owner, 31 Dec 2026: "move everything"; "add both roles").
-- Apply as the migration administrator, test project first. Undo: 040_division_sections_team_roles_rollback.sql.
-- The shared record (hdg_sync_state) is only read, never changed (rule 31). Nothing here changes what
-- the app reads or writes today; the switch is a separate, later release.
--
-- 1. Every section of the shared record that has no table yet (sources, import history, name aliases,
--    education catalogue, meeting tool settings, app settings and flags, prospects, special meetings,
--    contest results ...) moves into one generic pair of tables, one row per item:
--    hdg_division_sections (one row per section: its shape) and hdg_division_section_items.
--    Shapes: object (one item per key), list (one item per element with a unique "id", in order),
--    value (anything else, one item with key ''). Rebuilding gives back exactly the shared record's section.
--    Read and write: the maintainer and the division's approved leaders (hdg_officer_access), the same
--    people who read and save the shared record today. Members never.
-- 2. Two roles that give no access: area_team (scope an area, e.g. Area Secretary) and division_team
--    (scope a division, e.g. an Immediate Past Division Director listed on the team). Both show in the
--    leadership directory with their title. The Division Director gives them, like council roles.
-- 3. copy_leader_roles copies those two kinds too, and matches a name with a lone "-" as surname
--    (members with one name are stored as "Name -").
-- 4. hdg_changes_since includes the two new tables.
-- Sections that already have their own tables are left out (see stage7_excluded).
begin;

-- 1. Sections -----------------------------------------------------------------------------------
create function hdg_sync_private.section_access(p_division text)
returns boolean language sql stable security definer set search_path to '' as $$
 select auth.uid() is not null and (hdg_sync_private.is_maintainer()
  or exists(select 1 from public.hdg_officer_access a where a.user_id=auth.uid() and a.division_code=p_division and a.active))
$$;
revoke all on function hdg_sync_private.section_access(text) from public, anon;
grant execute on function hdg_sync_private.section_access(text) to authenticated;

-- Sections of the shared record that already have their own tables, or must stay empty (031).
create function hdg_sync_private.stage7_excluded()
returns text[] language sql immutable set search_path to '' as $$
 select array['reports','agendaTemplateLibrary','memberships','district87Profiles','district87Clubs','exco',
              'meetingAgendaRecords','clubs','tlis','contests','areas','leadershipTeams','tasks','workspaceV614']
$$;
revoke all on function hdg_sync_private.stage7_excluded() from public, anon;
grant execute on function hdg_sync_private.stage7_excluded() to authenticated;

create table public.hdg_division_sections (
 id uuid not null default gen_random_uuid() unique,
 division_code text not null references public.hdg_divisions(code),
 section text not null check (section ~ '^[A-Za-z][A-Za-z0-9_]{0,63}$'),
 shape text not null check (shape in ('object','list','value')),
 updated_at timestamptz not null default clock_timestamp(),
 updated_by uuid references auth.users(id) on delete set null,
 primary key (division_code, section)
);
create table public.hdg_division_section_items (
 id uuid not null default gen_random_uuid() unique,
 division_code text not null,
 section text not null,
 item_key text not null check (length(item_key) <= 200),
 pos int,
 value jsonb not null check (octet_length(value::text) <= 262144),
 updated_at timestamptz not null default clock_timestamp(),
 updated_by uuid references auth.users(id) on delete set null,
 primary key (division_code, section, item_key),
 foreign key (division_code, section) references public.hdg_division_sections(division_code, section) on delete cascade
);
create index hdg_division_section_items_updated on public.hdg_division_section_items(updated_at);
create index hdg_division_sections_updated on public.hdg_division_sections(updated_at);

alter table public.hdg_division_sections enable row level security;
alter table public.hdg_division_sections force row level security;
alter table public.hdg_division_section_items enable row level security;
alter table public.hdg_division_section_items force row level security;
revoke all on public.hdg_division_sections, public.hdg_division_section_items from public, anon, authenticated, service_role;
grant select on public.hdg_division_sections, public.hdg_division_section_items to authenticated;
create policy hdg_division_sections_read on public.hdg_division_sections for select to authenticated
 using (hdg_sync_private.section_access(division_code));
create policy hdg_division_section_items_read on public.hdg_division_section_items for select to authenticated
 using (hdg_sync_private.section_access(division_code));
-- Every change keeps a before and after copy (rule 12).
create trigger hdg_division_sections_history after insert or update or delete on public.hdg_division_sections
 for each row execute function hdg_sync_private.log_edit();
create trigger hdg_division_section_items_history after insert or update or delete on public.hdg_division_section_items
 for each row execute function hdg_sync_private.log_edit();

-- What the tables should hold for a shared record.
create function hdg_sync_private.stage7_expected(p_db jsonb)
returns table(section text, shape text, item_key text, pos int, value jsonb)
language sql immutable set search_path to '' as $$
 with s as (
  select k, v, case
    when jsonb_typeof(v)='object' then 'object'
    when jsonb_typeof(v)='array'
     and not exists(select 1 from jsonb_array_elements(v) e
                    where jsonb_typeof(e)<>'object' or coalesce(e->>'id','')='' or length(e->>'id')>200)
     and (select count(distinct e->>'id') from jsonb_array_elements(v) e) = jsonb_array_length(v) then 'list'
    else 'value' end shape
  from jsonb_each(coalesce(p_db,'{}')) d(k, v)
  where k <> all(hdg_sync_private.stage7_excluded()) and k ~ '^[A-Za-z][A-Za-z0-9_]{0,63}$')
 select s.k, s.shape, null::text, null::int, null::jsonb from s
 union all
 select s.k, s.shape, o.key, null, o.value from s, jsonb_each(s.v) o where s.shape='object'
 union all
 select s.k, s.shape, e.value->>'id', e.n::int, e.value from s, jsonb_array_elements(s.v) with ordinality e(value, n) where s.shape='list'
 union all
 select s.k, s.shape, '', null, s.v from s where s.shape='value'
$$;
revoke all on function hdg_sync_private.stage7_expected(jsonb) from public, anon, authenticated, service_role;

-- One section rebuilt from the tables, as the shared record holds it.
create function hdg_sync_private.section_value(p_division text, p_section text)
returns jsonb language sql stable security definer set search_path to '' as $$
 select case s.shape
   when 'object' then coalesce((select jsonb_object_agg(i.item_key, i.value) from public.hdg_division_section_items i
                                 where i.division_code=s.division_code and i.section=s.section), '{}')
   when 'list' then coalesce((select jsonb_agg(i.value order by i.pos, i.item_key) from public.hdg_division_section_items i
                               where i.division_code=s.division_code and i.section=s.section), '[]')
   else (select i.value from public.hdg_division_section_items i
         where i.division_code=s.division_code and i.section=s.section and i.item_key='') end
 from public.hdg_division_sections s where s.division_code=p_division and s.section=p_section
$$;
revoke all on function hdg_sync_private.section_value(text,text) from public, anon, authenticated, service_role;

-- Make the tables equal to the shared record. Server side only. Before the switch nobody writes to
-- these tables, so the shared record is the newer copy: items it no longer has are removed.
create function hdg_sync_private.copy_stage7_sections(p_division text, p_db jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare a int; b int; c int; d int;
begin
 if auth.uid() is not null then raise exception 'Server-side only' using errcode='42501'; end if;
 drop table if exists _e;
 create temp table _e on commit drop as select * from hdg_sync_private.stage7_expected(p_db);
 delete from public.hdg_division_sections s where s.division_code=p_division
  and not exists(select 1 from _e where _e.section=s.section and _e.item_key is null);
 get diagnostics a = row_count;
 insert into public.hdg_division_sections(division_code, section, shape)
  select p_division, section, shape from _e where item_key is null
  on conflict (division_code, section) do update set shape=excluded.shape, updated_at=clock_timestamp(), updated_by=null
  where hdg_division_sections.shape is distinct from excluded.shape;
 delete from public.hdg_division_section_items i where i.division_code=p_division
  and not exists(select 1 from _e where _e.section=i.section and _e.item_key=i.item_key);
 get diagnostics b = row_count;
 select count(*) into c from _e where item_key is not null;
 insert into public.hdg_division_section_items(division_code, section, item_key, pos, value)
  select p_division, section, item_key, pos, value from _e where item_key is not null
  on conflict (division_code, section, item_key) do update
   set pos=excluded.pos, value=excluded.value, updated_at=clock_timestamp(), updated_by=null
   where (hdg_division_section_items.pos, hdg_division_section_items.value) is distinct from (excluded.pos, excluded.value);
 get diagnostics d = row_count;
 return jsonb_build_object('sections', (select count(*) from _e where item_key is null), 'items', c,
  'items_added_or_changed', d, 'items_removed', b, 'sections_removed', a);
end $$;
revoke all on function hdg_sync_private.copy_stage7_sections(text,jsonb) from public, anon, authenticated, service_role;

-- Each section rebuilt from the tables against the shared record.
create function hdg_sync_private.compare_stage7_sections(p_division text, p_db jsonb)
returns jsonb language sql stable security definer set search_path to '' as $$
 with want as (select k, v from jsonb_each(coalesce(p_db,'{}')) d(k, v)
               where k <> all(hdg_sync_private.stage7_excluded()) and k ~ '^[A-Za-z][A-Za-z0-9_]{0,63}$'),
  got as (select s.section k, hdg_sync_private.section_value(s.division_code, s.section) v
          from public.hdg_division_sections s where s.division_code=p_division),
  j as (select coalesce(w.k, g.k) k, w.v wv, g.v gv from want w full join got g on g.k=w.k)
 select jsonb_build_object(
  'sections', (select count(*) from want),
  'equal', (select count(*) from j where wv is not null and gv is not distinct from wv),
  'different', (select coalesce(jsonb_agg(k order by k), '[]') from j where wv is not null and gv is distinct from wv),
  'only_in_tables', (select coalesce(jsonb_agg(k order by k), '[]') from j where wv is null),
  'left_out', (select coalesce(jsonb_agg(k order by k), '[]') from jsonb_object_keys(coalesce(p_db,'{}')) k
               where k = any(hdg_sync_private.stage7_excluded())))
$$;
revoke all on function hdg_sync_private.compare_stage7_sections(text,jsonb) from public, anon, authenticated, service_role;

-- Save items of one section. p_items {item_key: value}; p_remove: item keys to remove.
-- A new section needs p_shape. p_loaded_at: when the app last loaded the section. An item someone
-- else changed after that keeps the newer value; the late value is set aside (rule 33) and the
-- answer names it. The answer always carries the whole current section.
create function public.hdg_save_division_section(p_division text, p_section text, p_items jsonb,
 p_remove text[] default '{}', p_loaded_at timestamptz default null, p_shape text default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare me uuid := auth.uid(); sh text; k text; v jsonb; cur public.hdg_division_section_items; late text[] := '{}';
 next_pos int;
begin
 if not hdg_sync_private.section_access(p_division) then
  raise exception 'Outside your leader edit scope' using errcode='42501';
 end if;
 if p_section !~ '^[A-Za-z][A-Za-z0-9_]{0,63}$' or p_section = any(hdg_sync_private.stage7_excluded())
    or jsonb_typeof(coalesce(p_items,'{}')) <> 'object'
    or (select count(*) from jsonb_object_keys(coalesce(p_items,'{}'))) + coalesce(cardinality(p_remove),0) > 500 then
  raise exception 'Invalid section save' using errcode='22023';
 end if;
 select shape into sh from public.hdg_division_sections where division_code=p_division and section=p_section for update;
 if not found then
  if p_shape is null or p_shape not in ('object','list','value') then
   raise exception 'A new section needs its shape' using errcode='22023';
  end if;
  insert into public.hdg_division_sections(division_code, section, shape, updated_by) values (p_division, p_section, p_shape, me);
  sh := p_shape;
 elsif p_shape is not null and p_shape <> sh then
  raise exception 'Section shape cannot change' using errcode='22023';
 end if;
 select coalesce(max(pos),0) into next_pos from public.hdg_division_section_items where division_code=p_division and section=p_section;
 for k, v in select key, value from jsonb_each(coalesce(p_items,'{}')) loop
  if length(k) > 200 or octet_length(v::text) > 262144 or (sh='value' and k<>'')
     or (sh='list' and (jsonb_typeof(v)<>'object' or v->>'id' is distinct from k)) then
   raise exception 'Invalid section item' using errcode='22023';
  end if;
  select * into cur from public.hdg_division_section_items where division_code=p_division and section=p_section and item_key=k for update;
  if found and cur.value = v then continue; end if;
  if found and (p_loaded_at is null or cur.updated_at > p_loaded_at) then
   insert into hdg_sync_private.superseded_edits(actor, table_name, row_key, based_on, patch)
    values (me, 'hdg_division_section_items', p_division||':'||p_section||':'||k, p_loaded_at, jsonb_build_object(k, v));
   late := late || k; continue;
  end if;
  if found then
   update public.hdg_division_section_items set value=v, updated_at=clock_timestamp(), updated_by=me where id=cur.id;
  else
   next_pos := next_pos + 1;
   insert into public.hdg_division_section_items(division_code, section, item_key, pos, value, updated_by)
    values (p_division, p_section, k, case when sh='list' then next_pos end, v, me);
  end if;
 end loop;
 foreach k in array coalesce(p_remove,'{}') loop
  select * into cur from public.hdg_division_section_items where division_code=p_division and section=p_section and item_key=k for update;
  if not found then continue; end if;
  if p_loaded_at is null or cur.updated_at > p_loaded_at then
   insert into hdg_sync_private.superseded_edits(actor, table_name, row_key, based_on, patch)
    values (me, 'hdg_division_section_items', p_division||':'||p_section||':'||k, p_loaded_at, jsonb_build_object(k, null));
   late := late || k; continue;
  end if;
  delete from public.hdg_division_section_items where id=cur.id;
 end loop;
 return jsonb_build_object('section', p_section, 'shape', sh, 'late', to_jsonb(late), 'as_of', clock_timestamp(),
  'value', hdg_sync_private.section_value(p_division, p_section));
end $$;
revoke all on function public.hdg_save_division_section(text,text,jsonb,text[],timestamptz,text) from public, anon, service_role;
grant execute on function public.hdg_save_division_section(text,text,jsonb,text[],timestamptz,text) to authenticated;

-- 2. Team roles with no access ------------------------------------------------------------------
alter table public.hdg_roles drop constraint hdg_roles_role_check;
alter table public.hdg_roles add constraint hdg_roles_role_check check (role = any (array['club_president','club_vpe',
 'club_vpm','club_vppr','club_secretary','club_treasurer','club_saa','area_director','area_team','division_director',
 'division_council','division_team','district_director','pqd','cgd','am','prm','fm','lm','alignment_chair','district_team','maintainer']));
alter table public.hdg_roles drop constraint hdg_roles_check;
alter table public.hdg_roles add constraint hdg_roles_check check (scope_type = case
 when role like 'club\_%' then 'club'
 when role in ('area_director','area_team') then 'area'
 when role in ('division_director','division_council','division_team') then 'division'
 when role = 'maintainer' then 'system'
 else 'district' end);

create or replace function hdg_sync_private.can_manage_role(p_role text, p_scope_type text, p_scope_code text, p_year integer)
returns boolean language sql stable security definer set search_path to '' as $function$
 select case
  when p_role = 'maintainer' then hdg_sync_private.is_maintainer()
  when hdg_sync_private.is_maintainer() or hdg_sync_private.is_district_admin() then true
  when p_role in ('division_council','division_team') then exists (select 1 from hdg_sync_private.my_roles() r
      where r.role = 'division_director' and r.scope_code = p_scope_code)
  when p_scope_type = 'area' then exists (select 1 from hdg_sync_private.my_roles() r
      where r.role = 'division_director' and r.scope_code = left(p_scope_code, 1))
  when p_scope_type = 'club' then exists (
      select 1 from hdg_sync_private.my_roles() r
      cross join lateral (select coalesce(hdg_sync_private.club_area(p_scope_code, p_year),
                                          hdg_sync_private.club_area(p_scope_code, p_year - 1)) area) a
      where (r.role = 'division_director' and r.scope_code = left(a.area, 1))
         or (r.role = 'area_director' and r.scope_code = a.area))
  else false end
$function$;

create or replace function public.hdg_assign_role(p_person uuid, p_role text, p_scope_code text, p_year integer)
returns uuid language plpgsql security definer set search_path to '' as $function$
declare scope text; y public.hdg_program_years%rowtype; today date := hdg_sync_private.today(); new_id uuid;
begin
 scope := case when p_role like 'club\_%' then 'club' when p_role in ('area_director', 'area_team') then 'area'
   when p_role in ('division_director', 'division_council', 'division_team') then 'division'
   when p_role = 'maintainer' then 'system' else 'district' end;
 if not hdg_sync_private.can_manage_role(p_role, scope, p_scope_code, p_year) then
   raise exception 'You cannot give this role' using errcode = '42501';
 end if;
 if p_role = 'maintainer' then
   insert into public.hdg_roles(person_id, role, scope_type, scope_code, year_start, starts_on, ends_on, entered_by)
   values (p_person, p_role, 'system', 'system', null, today, null, auth.uid()) returning id into new_id;
   return new_id;
 end if;
 select * into y from public.hdg_program_years where year_start = p_year;
 if not found then raise exception 'Unknown program year' using errcode = '22023'; end if;
 if today > y.ends_on then raise exception 'That program year has ended' using errcode = '22023'; end if;
 if today < y.transition_opens then
   raise exception 'Officers for % can be entered from %', p_year, y.transition_opens using errcode = '22023';
 end if;
 insert into public.hdg_roles(person_id, role, scope_type, scope_code, year_start, starts_on, ends_on, entered_by)
 values (p_person, p_role, scope, p_scope_code, p_year, greatest(y.starts_on, today), y.ends_on, auth.uid())
 returning id into new_id;
 return new_id;
end $function$;

-- 3. The roles copy, with the two team kinds and one-name members ------------------------------
create function hdg_sync_private.role_name_key(p_name text)
returns text language sql immutable set search_path to '' as $$
 select lower(regexp_replace(btrim(regexp_replace(coalesce(p_name,''), '\s+-\s*$', '')), '\s+', ' ', 'g'))
$$;
revoke all on function hdg_sync_private.role_name_key(text) from public, anon, authenticated, service_role;

create or replace function hdg_sync_private.copy_leader_roles(p_division text, p_year int, p_db jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
 e jsonb; who uuid; n int; added int := 0; kept int := 0; unmatched jsonb := '[]';
 starts date := make_date(p_year, 7, 1); ends date := make_date(p_year + 1, 6, 30);
 marker timestamptz := timestamptz '2027-01-01 00:00:00+00';
 role_name text; code text; ttl text;
begin
 if p_division !~ '^[A-Z]$' or not exists (select 1 from public.hdg_program_years where year_start = p_year) then
  raise exception 'Unknown division or program year' using errcode = '22023';
 end if;
 for e in
  select jsonb_build_object('kind', 'area_director', 'name', a->>'director', 'code', a->>'code', 'title', null)
   from jsonb_array_elements(coalesce(p_db->'areas', '[]')) a
   where coalesce(btrim(a->>'director'), '') <> ''
  union all
  select jsonb_build_object('kind', coalesce(t->>'scopeType', ''), 'name', t->>'name', 'code', t->>'scope', 'title', t->>'role')
   from jsonb_array_elements(coalesce(p_db->'leadershipTeams', '[]')) t
 loop
  ttl := nullif(left(btrim(coalesce(e->>'title', '')), 80), '');
  if e->>'kind' = 'area_director' and left(e->>'code', 1) = p_division then
   role_name := 'area_director'; code := e->>'code'; ttl := null;
  elsif e->>'kind' = 'division' and e->>'code' = p_division then
   role_name := 'division_council'; code := p_division;
  elsif e->>'kind' = 'area' and left(e->>'code', 1) = p_division and ttl is not null then
   role_name := 'area_team'; code := e->>'code';
  elsif e->>'kind' = 'past-division' and ttl is not null then
   role_name := 'division_team'; code := p_division;
  else
   unmatched := unmatched || jsonb_build_object('scope', e->>'code', 'title', coalesce(ttl, 'Area Director'), 'why', 'no matching role');
   continue;
  end if;
  select count(*), min(p.id::text)::uuid into n, who from public.hdg_people p
   where hdg_sync_private.role_name_key(p.name) = hdg_sync_private.role_name_key(e->>'name');
  if n <> 1 then
   unmatched := unmatched || jsonb_build_object('scope', code, 'title', coalesce(ttl, 'Area Director'),
    'why', case when n = 0 then 'no matching person' else 'more than one person with this name' end);
   continue;
  end if;
  if exists (select 1 from public.hdg_roles r where r.person_id = who and r.role = role_name and r.scope_code = code
             and r.year_start = p_year) then
   kept := kept + 1; continue;
  end if;
  insert into public.hdg_roles(person_id, role, scope_type, scope_code, year_start, starts_on, ends_on, title, source, source_at)
   values (who, role_name, case when role_name in ('area_director','area_team') then 'area' else 'division' end, code, p_year,
           starts, ends, ttl, 'legacy', marker);
  added := added + 1;
 end loop;
 return jsonb_build_object('added', added, 'already_there', kept, 'not_copied', unmatched);
end $$;
revoke all on function hdg_sync_private.copy_leader_roles(text,int,jsonb) from public, anon, authenticated, service_role;

-- 4. Changes since, with the section tables --------------------------------------------------------
create or replace function hdg_sync_private.removed_since(p_since timestamptz)
returns table(table_name text, row_key text) language sql stable security definer set search_path to '' as $$
 select h.table_name, h.row_key from hdg_sync_private.edit_history h
 where auth.uid() is not null and h.op='DELETE' and h.at > p_since
   and case h.table_name
    when 'hdg_leader_records' then
      case when h.before->>'kind'='visit_report'
           then hdg_sync_private.visit_report_scope(h.before->>'division_code', h.before->>'area_code')
           else hdg_sync_private.leader_scope(h.before->>'division_code', h.before->>'area_code', false) end
    when 'hdg_club_leader_fields' then
      hdg_sync_private.club_field_readable(h.before->>'club_number', (h.before->>'year_start')::int, h.before->>'field')
    when 'hdg_meetings' then hdg_sync_private.can_read_meeting(h.before->>'club_number')
    when 'hdg_division_sections' then hdg_sync_private.section_access(h.before->>'division_code')
    when 'hdg_division_section_items' then hdg_sync_private.section_access(h.before->>'division_code')
    else false end
 union all
 select 'hdg_agenda_templates', t.id::text from public.hdg_agenda_templates t
 where auth.uid() is not null and t.deleted_at > p_since
   and hdg_templates_private.can_read(t.division_code, t.scope, t.club_number)
$$;

create or replace function public.hdg_changes_since(p_since timestamptz)
returns jsonb language plpgsql stable security invoker set search_path to '' as $$
declare as_of timestamptz := now(); lim constant int := 2000; res jsonb := '{}'; part jsonb; n int;
begin
 if auth.uid() is null then raise exception 'Sign in first' using errcode='42501'; end if;
 if p_since is null or p_since < as_of - interval '400 days' then
  return jsonb_build_object('as_of', as_of, 'full', true);
 end if;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from public.hdg_clubs where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_clubs', part) || case when n > lim then jsonb_build_object('more_hdg_clubs', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from public.hdg_club_alignment where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_club_alignment', part) || case when n > lim then jsonb_build_object('more_hdg_club_alignment', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from public.hdg_club_leader_fields where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_club_leader_fields', part) || case when n > lim then jsonb_build_object('more_hdg_club_leader_fields', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from public.hdg_leader_records where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_leader_records', part) || case when n > lim then jsonb_build_object('more_hdg_leader_records', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x) - 'preview'), '[]'), count(*) into part, n from
  (select * from public.hdg_agenda_templates where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_agenda_templates', part) || case when n > lim then jsonb_build_object('more_hdg_agenda_templates', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from hdg_sync_private.meetings_changed_since(p_since) limit lim + 1) x;
 res := res || jsonb_build_object('hdg_meetings', part) || case when n > lim then jsonb_build_object('more_hdg_meetings', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from public.hdg_division_sections where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_division_sections', part) || case when n > lim then jsonb_build_object('more_hdg_division_sections', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from public.hdg_division_section_items where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_division_section_items', part) || case when n > lim then jsonb_build_object('more_hdg_division_section_items', true) else '{}' end;
 return jsonb_build_object('as_of', as_of, 'full', false, 'rows', res,
  'removed', (select coalesce(jsonb_agg(jsonb_build_object('table', r.table_name, 'key', r.row_key)), '[]')
              from hdg_sync_private.removed_since(p_since) r));
end $$;

notify pgrst, 'reload schema';
commit;
