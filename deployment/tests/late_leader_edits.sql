-- Synthetic-only regression. No fixture records or timestamps persist.
begin;
do $$
declare
 fixture_admin uuid;
 fixture_member uuid;
 membership uuid;
 attendance uuid;
 session uuid;
 task uuid;
 initial_stamp timestamptz;
 current_stamp timestamptz;
 result jsonb;
begin
 select id into strict fixture_admin from auth.users where email='hdg-admin@example.com';
 select id into strict fixture_member from auth.users where email='hdg-member@example.com';
 perform set_config('request.jwt.claim.sub',fixture_admin::text,true);
 select m.id into membership from public.hdg_memberships m
  join public.hdg_people p on p.id=m.person_id where p.email='hdg-member@example.com' and m.club_number='9000001';
 if membership is null then raise exception 'Missing synthetic membership'; end if;
 insert into public.hdg_leader_records (kind,year_start,division_code,area_code,title,occurred_on)
 values ('tli_session',2026,'G','G1','Fictional training','2026-11-28') returning id into session;
 result:=public.hdg_save_tli_attendance(session,membership,true);
 attendance:=(result #>> '{record,id}')::uuid;
 initial_stamp:=(result #>> '{record,updated_at}')::timestamptz;
 result:=public.hdg_save_tli_attendance(session,membership,false,initial_stamp);
 if result #>> '{record,present}' is distinct from 'false' then raise exception 'Attendance did not update'; end if;
 result:=public.hdg_save_tli_attendance(session,membership,true,initial_stamp);
 if result->>'set_aside' is distinct from 'true' or result #>> '{record,present}' is distinct from 'false' then
  raise exception 'A stale attendance intent was lost';
 end if;
 perform public.hdg_save_tli_attendance(session,membership,true,initial_stamp);
 if (select count(*) from hdg_sync_private.late_attendance_edits where attendance_id=attendance and actor=fixture_admin)<>1 then
  raise exception 'A retry duplicated saved attendance intent';
 end if;
 result:=public.hdg_save_personal_task(null,'G',2026,null,'Fixture task','Initial note',null,false,null);
 task:=(result #>> '{record,id}')::uuid;
 initial_stamp:=(result #>> '{record,updated_at}')::timestamptz;
 result:=public.hdg_save_personal_task(task,'G',2026,null,'Fixture task','Newer note',null,false,initial_stamp);
 current_stamp:=(result #>> '{record,updated_at}')::timestamptz;
 result:=public.hdg_save_personal_task(task,'G',2026,null,'Fixture task','Late note',null,true,initial_stamp);
 if result #>> '{record,notes}' is distinct from 'Newer note' or result #>> '{record,completed}' is distinct from 'true'
    or result->'set_aside' is distinct from '["notes"]'::jsonb then raise exception 'Non-overlapping task edit was lost'; end if;
 perform public.hdg_save_personal_task(task,'G',2026,null,'Fixture task','Late note',null,true,initial_stamp);
 if (select count(*) from hdg_sync_private.late_task_edits where task_id=task)<>1 then
  raise exception 'A retry duplicated saved task intent';
 end if;
 if not exists(select 1 from jsonb_array_elements(public.hdg_export_my_data()->'lateTaskEdits') x where x->>'task_id'=task::text) then
  raise exception 'The task owner cannot export the retained edit';
 end if;
 perform set_config('request.jwt.claim.sub',fixture_member::text,true);
 result:=public.hdg_save_personal_task(task,'G',2026,null,'Fixture task','Other note',null,true,current_stamp);
 if result->>'applied' is distinct from 'false' or result ? 'record'
    or public.hdg_export_my_data()->'lateTaskEdits' is distinct from '[]'::jsonb then
  raise exception 'A task edit leaked to a different user';
 end if;
 delete from public.hdg_personal_tasks where id=task;
 if exists(select 1 from hdg_sync_private.late_task_edits where task_id=task) then
  raise exception 'Removing a task retained its late edit';
 end if;
end $$;
rollback;
select 'Synthetic late attendance, task merge, retries, export and deletion passed.';
