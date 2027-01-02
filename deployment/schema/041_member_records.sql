-- Stage 7. Apply only after the per-record copy matches. Undo with 041_member_records_rollback.sql.
-- Reuse the member response contract from 001 and the approval precedence from 010.
begin;
create or replace function public.hdg_access_mode()
 returns text language sql stable security definer set search_path to ''
as $function$
 select coalesce((
   select case
     when exists (select 1 from public.hdg_officer_access a
       where a.user_id = u.id and a.division_code = 'G' and a.active) then 'leader'
     when exists (select 1 from hdg_community_private.beta_members b where b.user_id = u.id) then 'member'
     when exists (
       select 1 from public.hdg_memberships m
       where m.person_id in (select hdg_sync_private.my_people()) and m.status='active'
         and left(hdg_sync_private.club_area(m.club_number,
           hdg_sync_private.year_of(hdg_sync_private.today())),1)='G'
     ) then 'member'
     when exists (select 1 from hdg_sync_private.my_roles()) then 'setup'
     else 'none'
   end
   from auth.users u
   where u.id = auth.uid() and u.email_confirmed_at is not null and btrim(u.email) <> ''
 ), 'none');
$function$;

CREATE OR REPLACE FUNCTION public.hdg_member_community()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare snapshot jsonb;
declare division_director text;
declare synced_at timestamptz;
declare member_name text;
declare today_local date := hdg_sync_private.today();
declare yr integer := hdg_sync_private.year_of(today_local);
begin
 if public.hdg_access_mode() not in ('member', 'leader') then
   raise exception 'Verified Toastmasters membership required' using errcode = '42501';
 end if;
 -- Assemble only the inputs used by the existing member-facing projection.
 -- Never copy a person's private profile email into a public officer field.
 with clubs as (
   select c.club_number, a.area_code, c.name, c.city, c.updated_at
   from public.hdg_club_alignment a join public.hdg_clubs c using (club_number)
   where a.status='approved' and a.year_start=yr and left(a.area_code,1)='G'
 ), roster as (
   select p.id, p.name, p.nickname, p.aliases, p.ti_member_id, m.club_number,
          greatest(m.updated_at,p.updated_at) as changed
   from clubs c join public.hdg_memberships m using (club_number)
   join public.hdg_people p on p.id=m.person_id where m.status='active'
 ), seats as (
   select r.scope_code, r.role, p.name, r.entered_at
   from public.hdg_roles r join public.hdg_people p on p.id=r.person_id
   where r.year_start=yr and r.starts_on<=today_local and (r.ends_on is null or r.ends_on>=today_local)
     and not r.former_member
 ), events as (
   select kind,title,occurred_on,details,updated_at from public.hdg_leader_records
   where division_code='G' and kind in ('contest','tli_session')
     and details->>'removed' is distinct from 'true'
 ), meetings as (
   select agenda,m.updated_at from public.hdg_meetings m join clubs using (club_number)
   where meeting_date>=today_local
 )
 select jsonb_build_object(
    'clubs', (select jsonb_agg(jsonb_build_object('number',case when c.club_number ~ '^[0-9]{1,7}$' then lpad(c.club_number,8,'0') else c.club_number end,'name',c.name,
        'area',c.area_code,'city',c.city) || coalesce((
        select jsonb_object_agg(f.field,f.value) from public.hdg_club_leader_fields f
        where f.club_number=c.club_number and f.year_start=yr and f.field in
          ('mode','island','publicProfile','dcpGoals','officialAward','officialRecognition','dashboardAward','clubAward')
        ),'{}') order by c.club_number) from clubs c),
    'memberships', (select jsonb_agg(jsonb_build_object('memberId',ti_member_id,'clubNumber',club_number,
        'active',true,'name',name,'nickname',nickname,'nicknames',aliases)) from roster),
    'exco', (select jsonb_agg(jsonb_build_object('name',s.name,'clubNumber',s.scope_code,'role',label)
                   order by s.entered_at desc)
       from seats s join clubs c on s.scope_code=c.club_number
       cross join unnest(array['Club President','Club VP Education','Club VP Membership',
         'Club VP PR','Club Secretary','Club Treasurer','Club Sergeant at Arms']) label
       where hdg_sync_private.legacy_role(label)=s.role),
    'areas', (select jsonb_agg(jsonb_build_object('director',name,'code',scope_code))
        from seats where role='area_director' and left(scope_code,1)='G'),
    'meetingAgendaRecords', (select jsonb_agg(agenda) from meetings),
    'tlis', (select jsonb_agg(details || jsonb_build_object('name',title,'date',occurred_on))
        from events where kind='tli_session'),
    'contests', (select jsonb_agg(details || jsonb_build_object('title',title,'date',occurred_on))
        from events where kind='contest'),
    'specialMeetings', hdg_sync_private.section_value('G','specialMeetings'),
    'memberIdentityAliases', hdg_sync_private.section_value('G','memberIdentityAliases')
 ), (select name from seats where role='division_director' and scope_code='G' order by entered_at desc limit 1),
 (select name from roster where id in (select hdg_sync_private.my_people()) order by changed desc,id limit 1),
 greatest((select max(changed) from roster),(select max(updated_at) from clubs),
   (select max(updated_at) from events),(select max(updated_at) from meetings),
   (select max(entered_at) from seats where scope_code='G' or scope_code in (select club_number from clubs)),
   (select max(updated_at) from public.hdg_division_section_items where division_code='G'
      and section in ('specialMeetings','memberIdentityAliases')),
   (select max(updated_at) from public.hdg_club_leader_fields where year_start=yr and club_number in (select club_number from clubs)))
 into snapshot,division_director,member_name,synced_at;

 -- Empty aggregate inputs must behave like missing keys, never JSON null scalars.
 select coalesce(jsonb_object_agg(k,v),'{}') into snapshot
 from jsonb_each(snapshot) entries(k,v) where v <> 'null'::jsonb;

 return jsonb_build_object(
   'memberName', member_name,
   'updated', synced_at,
   'clubAgendaDefaults', coalesce((
     select jsonb_object_agg(a.club_number, jsonb_build_object(
       'zoomId', a.settings->>'zoomId',
       'zoomPass', a.settings->>'zoomPass',
       'people', coalesce((
         select jsonb_object_agg(name, jsonb_build_object('ig', profile->>'ig',
           'email', coalesce(exco.email, profile->>'email')))
         from jsonb_each(case when jsonb_typeof(a.settings->'people') = 'object'
                              then a.settings->'people' else '{}'::jsonb end) people(name, profile)
         left join lateral (
           select btrim(o->>'contact') as email
           from jsonb_array_elements(snapshot->'exco') with ordinality as records(o, roster_position)
           where profile->>'excoRole' = o->>'role'
             and ltrim(btrim(o->>'clubNumber'), '0') = a.club_number
             and regexp_replace(lower(o->>'name'), '[^a-z0-9]', '', 'g') =
                 regexp_replace(lower(people.name), '[^a-z0-9]', '', 'g')
             and coalesce(o->>'past','false') <> 'true'
             and coalesce(substring(o->>'term' from '.*([0-9]{4}-[0-9]{2}-[0-9]{2})'),
               '9999-12-31') >= (now() at time zone 'Asia/Makassar')::date::text
             and btrim(o->>'contact') ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
           order by roster_position
           limit 1
         ) exco on true
         where jsonb_typeof(profile) = 'object'
       ), '{}'::jsonb)
     ))
     from hdg_community_private.club_agenda_defaults a
     where exists (
       select 1 from jsonb_array_elements(snapshot->'clubs') c
       where ltrim(btrim(c->>'number'), '0') = a.club_number
     )
   ), '{}'::jsonb),
   'clubs', coalesce((
     select jsonb_agg(jsonb_build_object(
       'name', c->>'name', 'area', c->>'area', 'city', c->>'city', 'mode', c->>'mode',
       'number', c->>'number', 'schedule', c #>> '{publicProfile,meetingSchedule}',
       'island', c->>'island',
       'meetingMode', c #>> '{publicProfile,meetingMode}',
       'locationTitle', c #>> '{publicProfile,locationTitle}',
       'locationAddress', c #>> '{publicProfile,locationAddress}',
       'publicLocation', c #>> '{publicProfile,publicLocation}',
       'dcpGoals', case when c->>'dcpGoals' ~ '^([0-9]|10)$' then (c->>'dcpGoals')::integer end,
       'shortName', coalesce(c #>> '{publicProfile,calendarBrand,shortName}', c #>> '{publicProfile,calendarShortName}'),
       'fill', c #>> '{publicProfile,calendarBrand,fill}', 'text', c #>> '{publicProfile,calendarBrand,text}',
       'accent', c #>> '{publicProfile,calendarBrand,accent}',
       'timezone', c #>> '{publicProfile,timezone}', 'inactive', c #>> '{publicProfile,inactive}',
       'award', case when award in ('Distinguished', 'Select Distinguished', 'President''s Distinguished', 'Smedley Distinguished') then award end
     ) order by c->>'name')
     from jsonb_array_elements(snapshot->'clubs') c
     cross join lateral (select coalesce(nullif(c->>'officialAward',''), nullif(c->>'officialRecognition',''),
       nullif(c->>'dashboardAward',''), c->>'clubAward') as award) a
     where nullif(c->>'name','') is not null
   ), '[]'::jsonb),
   'meetings', coalesce((
     select jsonb_agg(summary order by summary->>'date', summary->>'club')
     from (
       select jsonb_build_object('club', m->>'clubName', 'date', m->>'meetingDate',
         'time', m->>'startTime', 'timezone', m->>'timezone') as summary
       from jsonb_array_elements(snapshot->'meetingAgendaRecords') m
       where m->>'meetingDate' ~ '^\d{4}-\d{2}-\d{2}$'
         and m->>'meetingDate' >= (now() at time zone 'Asia/Makassar')::date::text
       order by m->>'meetingDate', m->>'clubName' limit 100
     ) upcoming
   ), '[]'::jsonb),
   'events', coalesce((
     select jsonb_agg(jsonb_build_object('kind', kind, 'title', title, 'date', day,
       'time', start_time, 'timezone', timezone, 'clubNumber', club_number) order by day, title)
     from (
       select 'TLI' as kind, x->>'name' as title, x->>'date' as day, x->>'start' as start_time, x->>'timezone' as timezone, null::text as club_number
       from jsonb_array_elements(snapshot->'tlis') x
       union all
       select 'Contest', x->>'title', x->>'date', x->>'start', x->>'timezone', null::text
       from jsonb_array_elements(snapshot->'contests') x
       union all
       select 'Club meeting', x->>'title', x->>'date', coalesce(x->>'start',x->>'startTime'), x->>'timezone', x->>'clubNumber'
       from jsonb_array_elements(snapshot->'specialMeetings') x
     ) schedule
     where day ~ '^\d{4}-\d{2}-\d{2}$' and nullif(title,'') is not null
   ), '[]'::jsonb),
   'agendaMembers', coalesce((
     select jsonb_agg(jsonb_build_object('name', name, 'clubNumber', club_number, 'nicknames', nicknames)
       order by name, club_number)
     from (
       select distinct btrim(m->>'name') as name, ltrim(btrim(m->>'clubNumber'), '0') as club_number,
         coalesce((
           select jsonb_agg(alias order by first_seen)
           from (
             select btrim(value) as alias, min(position) as first_seen
             from jsonb_array_elements_text(
               case when jsonb_typeof(m->'nicknames') = 'array' then m->'nicknames' else '[]'::jsonb end ||
               jsonb_build_array(m->>'nickname') ||
               case when jsonb_typeof(saved.profile->'nicknames') = 'array' then saved.profile->'nicknames' else '[]'::jsonb end
             ) with ordinality as aliases(value, position)
             where nullif(btrim(value), '') is not null and length(value) <= 80
             group by btrim(value)
           ) agenda_aliases
         ), '[]'::jsonb) as nicknames
       from jsonb_array_elements(snapshot->'memberships') m
       cross join lateral (
         select snapshot->'memberIdentityAliases' -> case
           when nullif(regexp_replace(lower(m->>'memberId'),'[^a-z0-9]','','g'),'') is not null
             then 'id:'||regexp_replace(lower(m->>'memberId'),'[^a-z0-9]','','g')
           else 'name:'||regexp_replace(lower(m->>'name'),'[^a-z0-9]','','g')
         end as profile
       ) saved
       where m->>'active' = 'true' and coalesce(m->>'pastMember','false') <> 'true'
         and nullif(btrim(m->>'name'), '') is not null
         and ltrim(btrim(m->>'clubNumber'), '0') ~ '^[0-9]+$'
         and exists (
           select 1 from jsonb_array_elements(snapshot->'clubs') c
           where ltrim(btrim(c->>'number'), '0') = ltrim(btrim(m->>'clubNumber'), '0')
         )
     ) agenda_people
   ), '[]'::jsonb),
   'clubOfficers', coalesce((
     select jsonb_agg(jsonb_build_object('clubNumber', club_number, 'role', role, 'name', name)
       order by club_number, role)
     from (
       select distinct on (club_number, role) club_number, role, name
       from (
         select ltrim(btrim(o->>'clubNumber'), '0') as club_number, o->>'role' as role,
           btrim(o->>'name') as name, roster_position
         from jsonb_array_elements(snapshot->'exco') with ordinality as records(o, roster_position)
         where o->>'role' in ('Club President', 'Club VP Education', 'Club VP Membership',
           'Club VP PR', 'Club Secretary', 'Club Treasurer', 'Club Sergeant at Arms')
           and o->'past' is distinct from 'true'::jsonb
           and coalesce(substring(o->>'term' from '.*([0-9]{4}-[0-9]{2}-[0-9]{2})'),
             '9999-12-31') >= (now() at time zone 'Asia/Makassar')::date::text
       ) current_officers
       where name <> '' and club_number ~ '^[0-9]+$'
         and exists (
           select 1 from jsonb_array_elements(snapshot->'clubs') c
           where ltrim(btrim(c->>'number'), '0') = club_number
         )
       order by club_number, role, roster_position
     ) roster
   ), '[]'::jsonb),
   'leaders', coalesce((
     select jsonb_agg(jsonb_build_object('name', name, 'role', title, 'scope', area) order by area, title)
     from (
       select division_director as name, 'Division Director' as title, 'Division G' as area
       union all
       select a->>'director', 'Area Director', a->>'code'
       from jsonb_array_elements(snapshot->'areas') a
     ) leadership
     where nullif(name,'') is not null
   ), '[]'::jsonb)
 );
end;
$function$;
revoke execute on function public.hdg_member_community() from public, anon;
grant execute on function public.hdg_member_community() to authenticated;

commit;
