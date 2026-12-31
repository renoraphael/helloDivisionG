-- Undo 040. The shared record was never changed, so nothing there needs undoing.
-- Removes the section tables (their edit history stays, rule 12), every area_team and division_team
-- role (the history keeps a before copy), and puts back the 037 and 038 functions and the role rules.
begin;
drop function if exists public.hdg_save_division_section(text,text,jsonb,text[],timestamptz,text);
drop function if exists hdg_sync_private.compare_stage7_sections(text,jsonb);
drop function if exists hdg_sync_private.copy_stage7_sections(text,jsonb);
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
 return jsonb_build_object('as_of', as_of, 'full', false, 'rows', res,
  'removed', (select coalesce(jsonb_agg(jsonb_build_object('table', r.table_name, 'key', r.row_key)), '[]')
              from hdg_sync_private.removed_since(p_since) r));
end $$;
drop function if exists hdg_sync_private.section_value(text,text);
drop function if exists hdg_sync_private.stage7_expected(jsonb);
drop table if exists public.hdg_division_section_items;
drop table if exists public.hdg_division_sections;
drop function if exists hdg_sync_private.stage7_excluded();
drop function if exists hdg_sync_private.section_access(text);

delete from public.hdg_roles where role in ('area_team','division_team');
alter table public.hdg_roles drop constraint hdg_roles_role_check;
alter table public.hdg_roles add constraint hdg_roles_role_check check (role = any (array['club_president','club_vpe',
 'club_vpm','club_vppr','club_secretary','club_treasurer','club_saa','area_director','division_director',
 'division_council','district_director','pqd','cgd','am','prm','fm','lm','alignment_chair','district_team','maintainer']));
alter table public.hdg_roles drop constraint hdg_roles_check;
alter table public.hdg_roles add constraint hdg_roles_check check (scope_type = case
 when role like 'club\_%' then 'club'
 when role = 'area_director' then 'area'
 when role in ('division_director','division_council') then 'division'
 when role = 'maintainer' then 'system'
 else 'district' end);
create or replace function hdg_sync_private.can_manage_role(p_role text, p_scope_type text, p_scope_code text, p_year integer)
returns boolean language sql stable security definer set search_path to '' as $function$
 select case
  when p_role = 'maintainer' then hdg_sync_private.is_maintainer()
  when hdg_sync_private.is_maintainer() or hdg_sync_private.is_district_admin() then true
  when p_role = 'division_council' then exists (select 1 from hdg_sync_private.my_roles() r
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
 scope := case when p_role like 'club\_%' then 'club' when p_role = 'area_director' then 'area'
   when p_role in ('division_director', 'division_council') then 'division' when p_role = 'maintainer' then 'system' else 'district' end;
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


create or replace function hdg_sync_private.copy_leader_roles(p_division text, p_year int, p_db jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
 e jsonb; who uuid; n int; added int := 0; kept int := 0; unmatched jsonb := '[]';
 starts date := make_date(p_year, 7, 1); ends date := make_date(p_year + 1, 6, 30);
 marker timestamptz := timestamptz '2026-12-31 00:00:00+00';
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
  if e->>'kind' = 'area_director' and left(e->>'code', 1) = p_division then
   role_name := 'area_director'; code := e->>'code'; ttl := null;
  elsif e->>'kind' = 'division' and e->>'code' = p_division then
   role_name := 'division_council'; code := p_division; ttl := left(btrim(e->>'title'), 80);
  else
   unmatched := unmatched || jsonb_build_object('scope', e->>'code', 'title', coalesce(e->>'title', 'Area Director'), 'why', 'no matching role');
   continue;
  end if;
  select count(*), min(p.id::text)::uuid into n, who from public.hdg_people p
   where lower(btrim(p.name)) = lower(btrim(e->>'name'));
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
   values (who, role_name, case when role_name = 'area_director' then 'area' else 'division' end, code, p_year,
           starts, ends, ttl, 'legacy', marker);
  added := added + 1;
 end loop;
 return jsonb_build_object('added', added, 'already_there', kept, 'not_copied', unmatched);
end $$;
drop function if exists hdg_sync_private.role_name_key(text);
notify pgrst, 'reload schema';
commit;
