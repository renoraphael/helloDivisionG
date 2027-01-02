-- Test project. Reconstruct the dashboard in memory from scoped rows, never from the frozen archive.
begin;
create or replace function hdg_sync_private.stage7_mode() returns text language sql stable security definer set search_path='' as $$
 select mode from hdg_sync_private.stage7_gate where singleton
$$;
revoke all on function hdg_sync_private.stage7_mode() from public,anon,service_role;
grant execute on function hdg_sync_private.stage7_mode() to authenticated;

-- The maintainer path logs reads. Everyone else stays subject to the club role check.
create or replace function hdg_sync_private.stage7_roster()
returns table(mid uuid,club text,person uuid,member_id text,profile jsonb)
language plpgsql security definer set search_path='' as $$
declare y int:=hdg_sync_private.year_of(hdg_sync_private.today());
begin
 if not hdg_sync_private.records_only() or public.hdg_access_mode()<>'leader' then raise insufficient_privilege; end if;
 if hdg_sync_private.is_maintainer() then
  insert into hdg_sync_private.access_log(actor,action,detail) values(auth.uid(),'read people','{"division":"G"}');
 end if;
 return query
 select m.id,m.club_number,p.id,p.ti_member_id,
  coalesce(f.details,'{}')||jsonb_build_object('id',m.id,'area',a.area_code,'clubName',c.name,'name',p.name,'memberId',p.ti_member_id,'clubNumber',m.club_number,
   'nickname',p.nickname,'nicknames',p.aliases,'city',p.city,'email',p.email,'active',m.status='active',
   'pastMember',m.status='past','paidUntil',m.paid_until,'joinDate',m.joined_on)
 from public.hdg_memberships m join public.hdg_people p on p.id=m.person_id
 left join hdg_sync_private.stage7_membership_fields f on f.membership_id=m.id
 join public.hdg_clubs c on c.club_number=m.club_number
 join public.hdg_club_alignment a on a.club_number=m.club_number and a.year_start=y and a.status='approved'
 where left(a.area_code,1)='G' and hdg_sync_private.leader_scope('G',a.area_code,false);
end $$;
revoke all on function hdg_sync_private.stage7_roster() from public,anon,service_role;
grant execute on function hdg_sync_private.stage7_roster() to authenticated;

create or replace function public.hdg_stage7_state() returns jsonb
language plpgsql security invoker set search_path='' as $$
declare y int:=hdg_sync_private.year_of(hdg_sync_private.today()); db jsonb; settings jsonb; mode text;
begin
 mode:=hdg_sync_private.stage7_mode();
 if mode is null or mode='legacy' or public.hdg_access_mode()<>'leader'
   or not hdg_sync_private.leader_scope('G',null,false) then raise insufficient_privilege; end if;
 with sections as (
  select s.section,case s.shape
   when 'object' then coalesce(jsonb_object_agg(i.item_key,i.value) filter(where i.item_key is not null),'{}')
   when 'list' then coalesce(jsonb_agg(i.value order by i.pos,i.item_key) filter(where i.item_key is not null),'[]')
   else (jsonb_agg(i.value)->0) end val
  from public.hdg_division_sections s left join public.hdg_division_section_items i using(division_code,section)
  where s.division_code='G' group by s.section,s.shape
 ) select coalesce(jsonb_object_agg(section,val),'{}') into db from sections;
 settings:=coalesce(db->'sharedSettings','{}');
 db:=db-'sharedSettings';
 with roster as materialized (select * from hdg_sync_private.stage7_roster()),
 clubs as (select c.club_number,c.name,c.city,c.details,a.area_code from public.hdg_clubs c
  join public.hdg_club_alignment a using(club_number)
  where a.year_start=y and a.status='approved' and left(a.area_code,1)='G'
   and hdg_sync_private.leader_scope('G',a.area_code,false)),
 events as (select * from public.hdg_leader_records where division_code='G'
   and details->>'removed' is distinct from 'true'),
 seats as (select r.role,r.scope_code,r.title,p.name from public.hdg_roles r
   join public.hdg_people p on p.id=r.person_id where r.year_start=y and r.starts_on<=hdg_sync_private.today()
   and (r.ends_on is null or r.ends_on>=hdg_sync_private.today()) and not r.former_member
   and r.scope_code in (select area_code from clubs union select 'G')),
 agendas as (select v from jsonb_array_elements(public.hdg_meetings_list(null,'2020-01-01',null)) v
   where v->>'clubNumber' in (select club_number from clubs))
 select db||jsonb_build_object(
  'schemaVersion',4,'tasks','[]'::jsonb,
  'clubs',coalesce((select jsonb_agg(jsonb_build_object('id',coalesce(hdg_sync_private.stage7_club_key(c.club_number),c.club_number),'number',lpad(c.club_number,greatest(8,length(c.club_number)),'0'),
    'area',c.area_code,'name',c.name,'city',c.city)||coalesce((select jsonb_object_agg(field,value)
    from public.hdg_club_leader_fields f where f.club_number=c.club_number and year_start=y
    and field not in ('id','number','name','area','city')),'{}') order by c.club_number) from clubs c),'[]'),
  'district87Profiles',coalesce((select jsonb_object_agg(lpad(club_number,greatest(8,length(club_number)),'0'),details->'directory')
    from public.hdg_clubs where details?'directory'),'{}'),
  'district87Clubs',coalesce((select jsonb_agg(jsonb_build_object('number',c.club_number,'name',c.name,'area',a.area_code,'division',left(a.area_code,1),'city',c.city)
    order by c.club_number) from public.hdg_clubs c join public.hdg_club_alignment a using(club_number)
    where a.status='approved' and a.year_start=y),'[]'),
  'memberships',coalesce((select jsonb_agg(profile order by mid) from roster),'[]'),
  'areas',coalesce((select jsonb_agg(jsonb_build_object('code',a,'director',(select min(name) from seats where role='area_director' and scope_code=a)) order by a)
    from (select distinct area_code a from clubs) c),'[]'),
  'leadershipTeams',coalesce((select jsonb_agg(jsonb_build_object('scope',scope_code,'name',name,'role',title,
    'scopeType',case role when 'area_team' then 'area' when 'division_team' then 'past-division' else 'division' end) order by scope_code,title,name)
    from seats where role in ('division_council','division_team','area_team')),'[]'),
  'exco',coalesce((select jsonb_agg(jsonb_build_object('memberId',p.member_id,'name',p.profile->>'name','clubNumber',p.club,
    'role',case r.role when 'club_president' then 'Club President' when 'club_vpe' then 'Club VP Education'
     when 'club_vpm' then 'Club VP Membership' when 'club_vppr' then 'Club VP PR' when 'club_secretary' then 'Club Secretary'
     when 'club_treasurer' then 'Club Treasurer' when 'club_saa' then 'Club Sergeant at Arms' end,
    'term',r.starts_on::text||' – '||r.ends_on::text,'past',r.ends_on<hdg_sync_private.today())
    ||coalesce((select jsonb_object_agg('tli'||round_no,present) from public.hdg_tli_round_attendance t
     where t.membership_id=p.mid and t.year_start=y),'{}') order by r.id)
    from public.hdg_roles r join roster p on r.person_id=p.person and r.scope_code=p.club
    where r.scope_type='club' and r.year_start=y and not r.former_member),'[]'),
  'tlis',coalesce((select jsonb_agg(e.details||jsonb_build_object('id',coalesce(e.source_id,e.id::text),'name',e.title,
    'date',e.occurred_on,'areas',coalesce(e.area_code,array_to_string(e.area_codes,', ')),
    'officerAttendance',coalesce((select jsonb_object_agg(p.club||'|'||lower(p.member_id)||'|'||(e.details->>'round'),t.present)
      from public.hdg_tli_attendance t join roster p on p.mid=t.membership_id
      where t.session_id=e.id and p.member_id is not null and e.details->>'round' in ('tli1','tli2')),'{}')) order by e.id)
    from events e where kind='tli_session'),'[]'),
  'contests',coalesce((select jsonb_agg(e.details||jsonb_build_object('id',coalesce(e.source_id,e.id::text),
     'date',e.occurred_on,'title',e.title,'area',coalesce(e.area_code,array_to_string(e.area_codes,', '))) order by e.id)
    from events e where kind='contest'),'[]'),
  'reports',coalesce((select jsonb_agg(details order by id) from events where kind='visit_report'),'[]'),
  'agendaTemplateLibrary',coalesce((select jsonb_agg(details||jsonb_build_object('name',name,'id',coalesce(source_id,id::text)) order by id)
    from public.hdg_agenda_templates where deleted_at is null and division_code='G'),'[]'),
  'meetingAgendaRecords',coalesce((select jsonb_agg(v->'agenda' order by v->>'meetingId') from agendas where v->'agenda'<>'{}'),'[]'),
  'meetingTools',coalesce((select jsonb_object_agg(v->>'meetingId',coalesce(db->'meetingTools'->(v->>'meetingId'),'{}')
    ||jsonb_build_object('timerLog',v->'timerLog','ballots',v->'ballots','topics',v->'topics')) from agendas),'{}')
 ) into db;
 return jsonb_build_object('mode',mode,'shapes',(select coalesce(jsonb_object_agg(section,shape),'{}') from public.hdg_division_sections where division_code='G'),'revision',1+('x'||left(md5(db::text||settings::text),12))::bit(48)::bigint,
   'payload',jsonb_build_object('settings',settings,'database',db),'updated_at',statement_timestamp());
end $$;
revoke all on function public.hdg_stage7_state() from public,anon,service_role;
grant execute on function public.hdg_stage7_state() to authenticated;
commit;
