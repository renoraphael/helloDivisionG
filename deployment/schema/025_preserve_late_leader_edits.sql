-- Rule 33: keep held values private, with the lifetime of the underlying record.
begin;
create table hdg_sync_private.late_attendance_edits (
 attendance_id uuid references public.hdg_tli_attendance on delete cascade,
 actor uuid references auth.users on delete cascade,
 based_on timestamptz,
 present boolean not null,
 received_at timestamptz not null default clock_timestamp(),
 unique nulls not distinct(attendance_id,actor,based_on,present)
);
create table hdg_sync_private.task_edit_versions (
 task_id uuid primary key references public.hdg_personal_tasks on delete cascade,
 baseline timestamptz not null,
 changed_at jsonb not null
);
create table hdg_sync_private.late_task_edits (
 task_id uuid references public.hdg_personal_tasks on delete cascade,
 digest bytea not null,
 based_on timestamptz,
 patch jsonb not null,
 received_at timestamptz not null default clock_timestamp(),
 primary key(task_id,digest)
);
alter table hdg_sync_private.late_attendance_edits enable row level security;
alter table hdg_sync_private.task_edit_versions enable row level security;
alter table hdg_sync_private.late_task_edits enable row level security;
revoke all on hdg_sync_private.late_attendance_edits,hdg_sync_private.task_edit_versions,
 hdg_sync_private.late_task_edits from public,anon,authenticated,service_role;

create or replace function public.hdg_save_tli_attendance(p_session uuid,p_membership uuid,p_present boolean,p_expected_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare s public.hdg_leader_records; saved public.hdg_tli_attendance; member_area text;
begin
 select * into s from public.hdg_leader_records where id=p_session and kind='tli_session';
 select hdg_sync_private.club_area(club_number,s.year_start) into member_area from public.hdg_memberships where id=p_membership;
 if s.id is null or member_area is null or left(member_area,1)<>s.division_code
    or (s.area_code is not null and member_area<>s.area_code)
    or (cardinality(s.area_codes)>0 and not member_area=any(s.area_codes))
    or not hdg_sync_private.leader_scope(s.division_code,member_area,true) then
  raise exception 'Outside your attendance edit scope' using errcode='42501';
 end if;
 if p_expected_at is null then
  insert into public.hdg_tli_attendance(session_id,membership_id,present) values(p_session,p_membership,p_present)
   on conflict(session_id,membership_id) do nothing returning * into saved;
  if found then return jsonb_build_object('applied',true,'record',to_jsonb(saved),'set_aside',false); end if;
 end if;
 select * into saved from public.hdg_tli_attendance
  where session_id=p_session and membership_id=p_membership for update;
 if not found then return jsonb_build_object('applied',false); end if;
 if saved.present is not distinct from p_present then
  return jsonb_build_object('applied',true,'record',to_jsonb(saved),'set_aside',false);
 end if;
 if saved.updated_at is distinct from p_expected_at then
  insert into hdg_sync_private.late_attendance_edits(attendance_id,actor,based_on,present)
   values(saved.id,auth.uid(),p_expected_at,p_present) on conflict do nothing;
  return jsonb_build_object('applied',false,'record',to_jsonb(saved),'set_aside',true);
 end if;
 update public.hdg_tli_attendance set present=p_present,updated_at=clock_timestamp()
  where id=saved.id returning * into saved;
 return jsonb_build_object('applied',true,'record',to_jsonb(saved),'set_aside',false);
end $$;

create or replace function public.hdg_save_personal_task(p_id uuid,p_division text,p_year int,p_area text,p_title text,
 p_notes text,p_due date,p_completed boolean,p_expected_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
 saved public.hdg_personal_tasks;
 versions hdg_sync_private.task_edit_versions;
 desired jsonb;
 changes jsonb := '{}';
 held jsonb := '{}';
 field text;
 val jsonb;
 stamp timestamptz;
begin
 if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
 if p_title is null or length(btrim(p_title)) not between 1 and 200 or p_notes is null
    or length(p_notes)>4000 or p_completed is null then
  raise exception 'Invalid task fields' using errcode='22023';
 end if;
 if p_id is null then
  insert into public.hdg_personal_tasks(division_code,year_start,area_code,title,notes,due_on,completed)
   values(p_division,p_year,p_area,p_title,p_notes,p_due,p_completed) returning * into saved;
  return jsonb_build_object('applied',true,'record',to_jsonb(saved),'set_aside','[]'::jsonb);
 end if;
 select * into saved from public.hdg_personal_tasks where id=p_id and owner_id=auth.uid() for update;
 if not found then return jsonb_build_object('applied',false); end if;
 select * into versions from hdg_sync_private.task_edit_versions where task_id=p_id;
 if not found then versions.baseline:=saved.updated_at; versions.changed_at:='{}'; end if;
 desired:=jsonb_build_object('division_code',p_division,'year_start',p_year,'area_code',p_area,
  'title',p_title,'notes',p_notes,'due_on',p_due,'completed',p_completed);
 stamp:=clock_timestamp();
 for field,val in select entry.key,entry.value from jsonb_each(desired) entry loop
  if to_jsonb(saved)->field is not distinct from val then continue; end if;
  if p_expected_at is null or p_expected_at>saved.updated_at
     or coalesce((versions.changed_at->>field)::timestamptz,versions.baseline)>p_expected_at then
   held:=jsonb_set(held,array[field],val);
  else
   changes:=jsonb_set(changes,array[field],val);
   versions.changed_at:=jsonb_set(versions.changed_at,array[field],to_jsonb(stamp));
  end if;
 end loop;
 if held<>'{}' then
  insert into hdg_sync_private.late_task_edits(task_id,digest,based_on,patch)
  values(p_id,sha256(convert_to(jsonb_build_array(p_expected_at,held)::text,'UTF8')),p_expected_at,held)
  on conflict do nothing;
 end if;
 if changes<>'{}' then
  saved:=jsonb_populate_record(saved,changes);
  update public.hdg_personal_tasks set division_code=saved.division_code,year_start=saved.year_start,
   area_code=saved.area_code,title=saved.title,notes=saved.notes,due_on=saved.due_on,
   completed=saved.completed,updated_at=stamp where id=p_id returning * into saved;
  insert into hdg_sync_private.task_edit_versions values(p_id,versions.baseline,versions.changed_at)
   on conflict(task_id) do update set changed_at=excluded.changed_at;
 end if;
 return jsonb_build_object('applied',changes<>'{}' or held='{}','record',to_jsonb(saved),
   'set_aside',(select coalesce(jsonb_agg(k order by k),'[]') from jsonb_object_keys(held) k));
end $$;

create or replace function public.hdg_export_my_data() returns jsonb
language sql stable security definer set search_path to '' as $$
 select hdg_sync_private.hdg_export_my_data() || jsonb_build_object(
  'personalTasks', coalesce((select jsonb_agg(to_jsonb(t)-'owner_id') from public.hdg_personal_tasks t
    where t.owner_id=auth.uid()),'[]'),
  'tliAttendance', coalesce((select jsonb_agg(to_jsonb(a)-'session_kind') from public.hdg_tli_attendance a
    join public.hdg_memberships m on m.id=a.membership_id where m.person_id in (select hdg_sync_private.my_people())), '[]'),
  'tliRoundAttendance', coalesce((select jsonb_agg(to_jsonb(a)) from public.hdg_tli_round_attendance a
    join public.hdg_memberships m on m.id=a.membership_id where m.person_id in (select hdg_sync_private.my_people())), '[]'),
  'lateTaskEdits', coalesce((select jsonb_agg(to_jsonb(q)-'digest') from hdg_sync_private.late_task_edits q
    join public.hdg_personal_tasks t on t.id=q.task_id where t.owner_id=auth.uid()),'[]'),
  'lateAttendanceEdits', coalesce((select jsonb_agg(to_jsonb(q)-'actor') from hdg_sync_private.late_attendance_edits q
    join public.hdg_tli_attendance a on a.id=q.attendance_id join public.hdg_memberships m on m.id=a.membership_id
    where q.actor=auth.uid() or m.person_id in (select hdg_sync_private.my_people())), '[]'))
$$;
commit;
