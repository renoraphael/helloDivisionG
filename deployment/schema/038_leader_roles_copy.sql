-- 038: copy the leader roles the shared record lists into hdg_roles (owner, 31 Dec 2026: "yes").
-- Area Directors (areas[].director) become area_director roles for their area; the division team
-- (leadershipTeams[] with scopeType 'division') become division_council roles with their title.
-- A name is matched to exactly one person in hdg_people (trimmed, any case). An entry that matches
-- no one, or more than one, is listed in the answer and never guessed. Only area and title are
-- listed, never the name. Running it again adds nothing new (rule 12: history keeps every change).
-- Access mode is not affected: it comes from officer approvals (hdg_officer_access), not roles.
-- Server side only. Apply as the migration administrator, test project first.
-- Use: select hdg_sync_private.copy_leader_roles('G', 2026, (select payload->'database' from public.hdg_sync_state where division_code='G'));
-- Undo: 038_leader_roles_copy_rollback.sql.
begin;

create function hdg_sync_private.copy_leader_roles(p_division text, p_year int, p_db jsonb)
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
revoke all on function hdg_sync_private.copy_leader_roles(text,int,jsonb) from public, anon, authenticated, service_role;

notify pgrst, 'reload schema';
commit;
