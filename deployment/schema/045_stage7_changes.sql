-- Atomic batches with actor-scoped retry receipts. Only an administrator changes mode.
begin;
create table if not exists hdg_sync_private.stage7_receipts(
 actor uuid references auth.users on delete cascade, request_id uuid, fingerprint bytea not null,
 result jsonb not null, at timestamptz not null default now(), primary key(actor,request_id));
alter table hdg_sync_private.stage7_receipts enable row level security;
revoke all on hdg_sync_private.stage7_receipts from public,anon,authenticated,service_role;

-- Late private edits follow task deletion and stay out of shared recovery tools.
create table if not exists hdg_sync_private.stage7_task_edits(
 task_id uuid not null references public.hdg_personal_tasks on delete cascade,
 at timestamptz not null default clock_timestamp(), field text not null, value jsonb not null);
alter table hdg_sync_private.stage7_task_edits enable row level security;
revoke all on hdg_sync_private.stage7_task_edits from public,anon,authenticated,service_role;

create or replace function public.hdg_export_my_data() returns jsonb
language sql stable security definer set search_path to ''
as $$
 select hdg_sync_private.hdg_export_my_data() || jsonb_build_object(
  'membershipFields',coalesce((select jsonb_agg(jsonb_build_object('club',m.club_number,'fields',f.details))
    from hdg_sync_private.stage7_membership_fields f join public.hdg_memberships m on m.id=f.membership_id
    where m.person_id in (select hdg_sync_private.my_people())),'[]'),
  'pendingTaskEdits',coalesce((select jsonb_agg(to_jsonb(e)) from hdg_sync_private.stage7_task_edits e
   join public.hdg_personal_tasks t on t.id=e.task_id where t.owner_id=auth.uid()),'[]'),
  'personalTasks', coalesce((select jsonb_agg(to_jsonb(t)-'owner_id') from public.hdg_personal_tasks t
    where t.owner_id=auth.uid()),'[]'),
  'tliAttendance', coalesce((select jsonb_agg(to_jsonb(a)-'session_kind') from public.hdg_tli_attendance a
    join public.hdg_memberships m on m.id=a.membership_id where m.person_id in (select hdg_sync_private.my_people())), '[]'),
  'tliRoundAttendance', coalesce((select jsonb_agg(to_jsonb(a)) from public.hdg_tli_round_attendance a
    join public.hdg_memberships m on m.id=a.membership_id where m.person_id in (select hdg_sync_private.my_people())), '[]'))
$$;

create or replace function hdg_sync_private.stage7_batch(p_request_id uuid,p_changes jsonb,p_route text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); op jsonb; k text; typ text; field text; v jsonb; old jsonb; actual jsonb;
 mt public.hdg_meetings; r public.hdg_leader_records; attendance public.hdg_tli_attendance; task public.hdg_personal_tasks;
 y int:=hdg_sync_private.year_of(hdg_sync_private.today()); area text; club text; mid uuid;
 answer jsonb; receipt hdg_sync_private.stage7_receipts; late int:=0; done int:=0;
 digest bytea:=sha256(convert_to(p_changes::text,'UTF8')); d date; sh text; section text; scopes text[]; scope_list text; event_kind text;
begin
 if me is null or public.hdg_access_mode()<>'leader' or not hdg_sync_private.leader_scope('G',null,false)
 then raise insufficient_privilege; end if;
 perform 1 from hdg_sync_private.stage7_gate where mode=p_route and p_route in ('records','recovery') for share;
 if not found then raise insufficient_privilege; end if;
 if p_request_id is null or jsonb_typeof(p_changes) is distinct from 'array' or jsonb_array_length(p_changes) not between 1 and 500
   or octet_length(p_changes::text)>2000000 then raise exception 'Invalid change set' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('stage7:G',0));
 select * into receipt from hdg_sync_private.stage7_receipts where actor=me and request_id=p_request_id;
 if found then
  if receipt.fingerprint<>digest then raise exception 'Request ID reused' using errcode='22023'; end if;
  return receipt.result;
 end if;
 for op in select value from jsonb_array_elements(p_changes) loop
  typ:=op->>'type'; k:=op->>'key'; field:=op->>'field'; v:=op->'value'; old:=op->'before';
  if nullif(k,'') is null or v is null or old is null then raise exception 'Missing version or value' using errcode='22023'; end if;
  actual:=null;
  case typ
   when 'section' then
    section:=op->>'section';
    if not hdg_sync_private.leader_scope('G',null,true) then raise insufficient_privilege; end if;
    select shape into strict sh from public.hdg_division_sections s where s.division_code='G' and s.section=op->>'section' for update;
    if sh='value' then k:=''; end if;
    select value into actual from public.hdg_division_section_items i
      where i.division_code='G' and i.section=op->>'section' and item_key=k for update;
   when 'club' then
    area:=hdg_sync_private.club_area(k,y);
    if area is null or left(area,1)<>'G' or not hdg_sync_private.leader_scope('G',area,true)
      or field is null or field in ('id','number','name','city','area') then raise insufficient_privilege; end if;
    select f.value into actual from public.hdg_club_leader_fields f
     where f.club_number=k and f.year_start=y and f.field=op->>'field' for update;
   when 'meeting' then
    club:=hdg_sync_private.plain_club_number(split_part(k,'-',2));
    if left(hdg_sync_private.club_area(club,y),1) is distinct from 'G' or not hdg_sync_private.can_edit_meeting(club)
     or field is null or field not in ('agenda','timer_log','topics','ballots') then raise insufficient_privilege; end if;
    select * into mt from public.hdg_meetings where meeting_id=k for update;
    actual:=to_jsonb(mt)->field;
   when 'newEvent' then
    event_kind:=op->>'kind';
    if event_kind is null or event_kind not in ('tli_session','contest') or old<>'null' or v->>'id' is distinct from k
      or length(k)>128 or v ?| array['officerAttendance','clubNumber','removed','area_codes','source_id']
      or (event_kind='tli_session' and coalesce(v->>'round','') not in ('tli1','tli2'))
      then raise invalid_parameter_value; end if;
    d:=(v->>'date')::date;
    scope_list:=case when event_kind='tli_session' then v->>'areas'
      when v->>'level'='Division' then '' else v->>'area' end;
    if d is null or hdg_sync_private.year_of(d)<>y or scope_list is null
     or (scope_list !~ '^G[0-9]{1,2}(, *G[0-9]{1,2})*$' and
        not (event_kind='contest' and coalesce(v->>'level','')='Division'))
     then raise invalid_parameter_value; end if;
    scopes:=case when scope_list='' then '{}'::text[] else regexp_split_to_array(scope_list,', *') end;
    area:=case when cardinality(scopes)=1 then scopes[1] end;
    if not hdg_sync_private.leader_scope('G',area,true) then raise insufficient_privilege; end if;
    if exists(select from public.hdg_leader_records where division_code='G' and kind=event_kind and coalesce(source_id,id::text)=k)
      then raise unique_violation; end if;
    actual:=null;
   when 'event' then
    select * into strict r from public.hdg_leader_records where division_code='G' and kind=op->>'kind'
      and kind in ('contest','tli_session') and coalesce(source_id,id::text)=k for update;
    if not hdg_sync_private.leader_scope('G',r.area_code,true) or field is null or field in
       ('id','area','areas','officerAttendance','round','clubNumber','removed') then raise insufficient_privilege; end if;
    actual:=case field when 'title' then to_jsonb(r.title) when 'date' then to_jsonb(r.occurred_on) else r.details->field end;
   when 'attendance' then
    select * into strict r from public.hdg_leader_records
     where division_code='G' and kind='tli_session' and coalesce(source_id,id::text)=k for update;
    club:=split_part(field,'|',1);
    area:=hdg_sync_private.club_area(club,r.year_start);
    if area is null or left(area,1)<>'G' or not hdg_sync_private.leader_scope('G',area,true)
     or (r.area_code is not null and r.area_code<>area) or (cardinality(r.area_codes)>0 and not area=any(r.area_codes))
     or r.details->>'round' is distinct from split_part(field,'|',3)
     or field !~ '^[0-9]+[|][a-zA-Z0-9]+[|]tli[12]$' or jsonb_typeof(v)<>'boolean' then raise insufficient_privilege; end if;
    select m.id into strict mid from public.hdg_memberships m join public.hdg_people p on p.id=m.person_id
     where m.club_number=club and lower(ltrim(p.ti_member_id,'0'))=lower(ltrim(split_part(field,'|',2),'0'));
    select * into attendance from public.hdg_tli_attendance where session_id=r.id and membership_id=mid for update;
    actual:=to_jsonb(attendance.present);
   when 'task' then
    select * into strict task from public.hdg_personal_tasks where id=k::uuid and owner_id=me for update;
    if field is null or field not in ('title','notes','completed','due_on') then raise insufficient_privilege; end if;
    actual:=to_jsonb(task)->field;
   when 'report' then
    club:=ltrim(v->>'clubNumber','0'); d:=coalesce(v->>'date',v->>'reportStartDate')::date;
    area:=hdg_sync_private.club_area(club,hdg_sync_private.year_of(d));
    if area is null or not hdg_sync_private.visit_report_scope('G',area) or v->>'id' is distinct from k
      or v->>'type' is distinct from 'clubVisit' or v->>'area' is distinct from area then raise insufficient_privilege; end if;
    select * into r from public.hdg_leader_records where division_code='G' and kind='visit_report'
      and details->>'id'=k for update;
    if found and (r.club_number is distinct from club or r.area_code is distinct from area) then raise insufficient_privilege; end if;
    actual:=r.details;
   else raise exception 'Unknown record kind' using errcode='22023';
  end case;
  if coalesce(actual,'null')=v then continue; end if;
  if coalesce(actual,'null')<>old then
   if typ='task' then
    insert into hdg_sync_private.stage7_task_edits(task_id,field,value) values(task.id,field,v);
   else
    insert into hdg_sync_private.superseded_edits(actor,table_name,row_key,patch)
     values(me,'stage7_'||typ,k,op-'before');
   end if;
   late:=late+1;
   continue;
  end if;
  case typ
   when 'section' then
    answer:=public.hdg_save_division_section('G',section,
      case when v='null' then '{}'::jsonb else jsonb_build_object(k,v) end,
      case when v='null' then array[k] else '{}'::text[] end,clock_timestamp(),sh);
   when 'club' then
    answer:=public.hdg_save_club_leader_fields(k,y,jsonb_build_object(field,v),clock_timestamp());
   when 'meeting' then
    answer:=public.hdg_save_meeting(k,case when field='agenda' then (v->>'meetingDate')::date else mt.meeting_date end,
      jsonb_build_object(field,v),mt.updated_at);
   when 'newEvent' then
    insert into public.hdg_leader_records(kind,year_start,division_code,area_code,area_codes,title,
      occurred_on,details,source_id,updated_by)
    values(event_kind,y,'G',area,case when cardinality(scopes)>1 then scopes else '{}' end,
      case when event_kind='tli_session' then v->>'name' else v->>'title' end,d,
      v-array['id','date','areas','area',case when event_kind='tli_session' then 'name' else 'title' end],k,me);
    answer:='{}';
   when 'event' then
    if field='date' and hdg_sync_private.year_of((v#>>'{}')::date) is distinct from r.year_start
     then raise exception 'Program year change requires review'; end if;
    answer:=public.hdg_save_leader_record(r.kind,r.id,r.year_start,'G',r.area_code,r.club_number,
      case when field='title' then v#>>'{}' else r.title end,
      case when field='date' then (v#>>'{}')::date else r.occurred_on end,
      case when field in ('title','date') then r.details when v='null' then r.details-field
       else jsonb_set(r.details,array[field],v) end,r.updated_at);
   when 'attendance' then
    answer:=public.hdg_save_tli_attendance(r.id,mid,v::boolean,attendance.updated_at);
   when 'report' then
    answer:=public.hdg_save_leader_record('visit_report',r.id,hdg_sync_private.year_of(d),'G',area,club,
     left(coalesce(nullif(v->>'subject',''),'Club visit'),200),d,v,r.updated_at);
   when 'task' then
    task:=jsonb_populate_record(task,jsonb_build_object(field,v));
    answer:=public.hdg_save_personal_task(task.id,task.division_code,task.year_start,task.area_code,
      task.title,task.notes,task.due_on,task.completed,task.updated_at);
  end case;
  if answer->>'applied'='false' or jsonb_array_length(coalesce(answer->'late','[]'))>0
   then raise serialization_failure; end if;
  done:=done+1;
 end loop;
 answer:=jsonb_build_object('applied',done,'setAside',late);
 insert into hdg_sync_private.stage7_receipts(actor,request_id,fingerprint,result) values(me,p_request_id,digest,answer);
 return answer;
end $$;
revoke all on function hdg_sync_private.stage7_batch(uuid,jsonb,text) from public,anon,authenticated,service_role;
create or replace function public.hdg_stage7_apply(p_request_id uuid,p_changes jsonb) returns jsonb
language sql security definer set search_path='' as $$
 select hdg_sync_private.stage7_batch(p_request_id,p_changes,'records')
$$;
-- An earlier client with the compatibility adapter writes through this route only in recovery.
-- The original archive stays immutable. Both routes share receipts for replay after rollback.
create or replace function public.hdg_stage7_resume(p_request_id uuid,p_changes jsonb) returns jsonb
language sql security definer set search_path='' as $$
 select hdg_sync_private.stage7_batch(p_request_id,p_changes,'recovery')
$$;
revoke all on function public.hdg_stage7_resume(uuid,jsonb) from public,anon,service_role;
grant execute on function public.hdg_stage7_resume(uuid,jsonb) to authenticated;
revoke all on function public.hdg_stage7_apply(uuid,jsonb) from public,anon,service_role;
grant execute on function public.hdg_stage7_apply(uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
