-- Rehearsal data is always rolled back with its transaction. Never delete accepted edits.
begin;
drop function if exists hdg_sync_private.stage7_refresh(bigint);
drop function if exists hdg_sync_private.stage7_club_key(text);
-- Keep supplemental records for recovery and privacy export until the administrator verifies no rows remain.
do $$ begin
 if exists(select from hdg_sync_private.stage7_membership_fields) or exists(select from hdg_sync_private.stage7_club_keys)
 then raise exception 'Remove only before live use'; end if;
end $$;
create or replace function public.hdg_export_my_data() returns jsonb
language sql stable security definer set search_path to ''
as $$
 select hdg_sync_private.hdg_export_my_data() || jsonb_build_object(
  'personalTasks', coalesce((select jsonb_agg(to_jsonb(t)-'owner_id') from public.hdg_personal_tasks t
    where t.owner_id=auth.uid()),'[]'),
  'tliAttendance', coalesce((select jsonb_agg(to_jsonb(a)-'session_kind') from public.hdg_tli_attendance a
    join public.hdg_memberships m on m.id=a.membership_id where m.person_id in (select hdg_sync_private.my_people())), '[]'),
  'tliRoundAttendance', coalesce((select jsonb_agg(to_jsonb(a)) from public.hdg_tli_round_attendance a
    join public.hdg_memberships m on m.id=a.membership_id where m.person_id in (select hdg_sync_private.my_people())), '[]'))
$$;
drop table hdg_sync_private.stage7_membership_fields;
drop table hdg_sync_private.stage7_club_keys;
commit;
