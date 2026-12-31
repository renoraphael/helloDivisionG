-- 039: copy members' nicknames from the shared record into hdg_people (owner, 31 Dec 2026:
-- "the shared record wins"). A member is matched by Toastmasters member number. A member whose
-- memberships give two different nicknames is listed, not copied. A nickname that is only in
-- hdg_people is kept. Every change is in the edit history (rule 12); running it again changes nothing.
-- Server side only. Apply as the migration administrator, test project first.
-- Use: select hdg_sync_private.copy_nicknames((select payload->'database' from public.hdg_sync_state where division_code='G'));
-- Undo: 039_nicknames_copy_rollback.sql (puts back the nicknames as they were before the copy).
begin;

create table hdg_sync_private.nicknames_before_039 (
 person_id uuid primary key, nickname text, copied text, kept_at timestamptz not null default clock_timestamp());
alter table hdg_sync_private.nicknames_before_039 enable row level security;
revoke all on hdg_sync_private.nicknames_before_039 from public, anon, authenticated, service_role;

create function hdg_sync_private.copy_nicknames(p_db jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare changed int; same int; mixed int; missing int;
begin
 drop table if exists pg_temp.nk_src;
 create temp table nk_src on commit drop as
  select ltrim(e->>'memberId', '0') id, min(btrim(e->>'nickname')) nk, count(distinct btrim(e->>'nickname')) n
  from jsonb_array_elements(coalesce(p_db->'memberships', '[]')) e
  where coalesce(btrim(e->>'nickname'), '') <> '' and coalesce(ltrim(e->>'memberId', '0'), '') <> ''
  group by 1;
 select count(*) into mixed from pg_temp.nk_src where n > 1;
 select count(*) into missing from pg_temp.nk_src s where n = 1
  and not exists (select 1 from public.hdg_people p where ltrim(p.ti_member_id, '0') = s.id);
 select count(*) into same from pg_temp.nk_src s join public.hdg_people p on ltrim(p.ti_member_id, '0') = s.id
  where s.n = 1 and p.nickname is not distinct from s.nk;
 insert into hdg_sync_private.nicknames_before_039(person_id, nickname, copied)
  select p.id, p.nickname, s.nk from pg_temp.nk_src s join public.hdg_people p on ltrim(p.ti_member_id, '0') = s.id
  where s.n = 1 and p.nickname is distinct from s.nk
  on conflict (person_id) do nothing;
 update public.hdg_people p set nickname = s.nk, updated_at = clock_timestamp()
  from pg_temp.nk_src s where ltrim(p.ti_member_id, '0') = s.id and s.n = 1 and p.nickname is distinct from s.nk;
 get diagnostics changed = row_count;
 return jsonb_build_object('changed', changed, 'already_same', same,
  'two_nicknames_not_copied', mixed, 'no_matching_person', missing);
end $$;
revoke all on function hdg_sync_private.copy_nicknames(jsonb) from public, anon, authenticated, service_role;

notify pgrst, 'reload schema';
commit;
