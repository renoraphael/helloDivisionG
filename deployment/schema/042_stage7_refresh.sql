-- Administrator-only, pre-switch. Never replace a table edit from an older snapshot.
begin;
create or replace function hdg_sync_private.stage7_refresh(p_revision bigint)
returns jsonb language plpgsql set search_path='' as $$
declare
 db jsonb; x jsonb; k text; eid uuid; day date; yr int; areas text[]; vals jsonb;
 a record; mid uuid; member_area text; matches int; prior public.hdg_leader_records;
 sessions int:=0; contests int:=0; marks int:=0; changes int:=0; n int;
begin
 select payload->'database' into strict db from public.hdg_sync_state
 where division_code='G' and revision=p_revision for share;
 if jsonb_typeof(db->'tlis') is distinct from 'array' or jsonb_typeof(db->'contests') is distinct from 'array' then
  raise exception 'Missing event collections';
 end if;
 for k,x in select 'tli_session',v from jsonb_array_elements(db->'tlis') v
    union all select 'contest',v from jsonb_array_elements(db->'contests') v loop
  if nullif(x->>'id','') is null then raise exception 'Missing event ID'; end if;
  eid:=extensions.uuid_generate_v5('150488e6-47fb-4438-bb83-2b213ab609bd',k||':'||(x->>'id'));
  day:=(x->>'date')::date; yr:=hdg_sync_private.year_of(day);
  select * into prior from public.hdg_leader_records where id=eid for update;
  if found and (prior.division_code<>'G' or prior.kind<>k or prior.updated_by is not null
    or prior.year_start<>yr or prior.club_number is not null) then raise exception 'Review edited or reassigned event'; end if;
  select array_agg(distinct m[1] order by m[1]) into areas from regexp_matches(
    case when k='tli_session' then x->>'areas' when x->>'level'='Division' then ''
     else concat_ws(' ',x->>'area',x->>'coverage') end,'\m(G[0-9]{1,2})\M','g') m;
  if areas is null and coalesce(k='contest' and x->>'level'='Division',false)=false then
   raise exception 'Unmapped event scope'; end if;
  select coalesce(jsonb_object_agg(f,v),'{}') into vals from jsonb_each(x) q(f,v)
  where f in ('attendance','start','end','timezone','mode','city','island','venue','status','type')
   or (k='contest' and f in ('categories','contestants','contestantsConfirmed','judgesConfirmed',
       'promoReady','venueConfirmed','level','targetWindow'))
   or (k='tli_session' and f in ('officers','registered','clubs','round'));
  insert into public.hdg_leader_records as dest(id,kind,year_start,division_code,area_code,area_codes,title,occurred_on,details,source_id)
   values(eid,k,yr,'G',case when cardinality(areas)=1 then areas[1] end,
    case when cardinality(areas)>1 then areas else '{}' end,coalesce(x->>'title',x->>'name'),day,vals,x->>'id')
   on conflict(id) do update set title=excluded.title,occurred_on=excluded.occurred_on,
    area_code=excluded.area_code,area_codes=excluded.area_codes,details=excluded.details,source_id=excluded.source_id,updated_at=clock_timestamp()
   where dest.updated_by is null and (dest.title,dest.occurred_on,dest.area_code,dest.area_codes,dest.details,dest.source_id)
    is distinct from (excluded.title,excluded.occurred_on,excluded.area_code,excluded.area_codes,excluded.details,excluded.source_id);
  get diagnostics n=row_count; changes:=changes+n;
  if k='contest' then contests:=contests+1; continue; end if;
  sessions:=sessions+1;
  for a in select key,value from jsonb_each(x->'officerAttendance') loop
   if a.key !~ '^[0-9]+[|][a-zA-Z0-9]+[|]tli[12]$' or jsonb_typeof(a.value)<>'boolean' then
    raise exception 'Invalid session attendance'; end if;
   select count(*),min(m.id::text)::uuid,min(hdg_sync_private.club_area(m.club_number,yr))
    into matches,mid,member_area from public.hdg_memberships m join public.hdg_people p on p.id=m.person_id
    where m.club_number=split_part(a.key,'|',1) and lower(ltrim(p.ti_member_id,'0'))=lower(ltrim(split_part(a.key,'|',2),'0'));
   if matches<>1 or member_area is null or not member_area=any(areas) then raise exception 'Review attendance mapping'; end if;
   insert into public.hdg_tli_attendance(session_id,membership_id,present)
    values(eid,mid,a.value::boolean) on conflict(session_id,membership_id) do nothing;
   get diagnostics n=row_count; changes:=changes+n;
   if not exists(select from public.hdg_tli_attendance where session_id=eid and membership_id=mid and present=a.value::boolean)
    then raise exception 'Review conflicting attendance'; end if;
   marks:=marks+1;
  end loop;
 end loop;
 if (select count(*) from public.hdg_leader_records where division_code='G' and kind in ('tli_session','contest'))<>sessions+contests
   or (select count(*) from public.hdg_tli_attendance a1 join public.hdg_leader_records r on r.id=a1.session_id where r.division_code='G')<>marks
   then raise exception 'Review duplicated or extra records'; end if;
 -- Carry only already-published club agenda contacts, never private profile addresses.
 for a in
  select c.club_number, entry.key, entry.value->>'excoRole' as label, matched.email, matched.through
  from hdg_community_private.club_agenda_defaults c
  cross join lateral jsonb_each(case when jsonb_typeof(c.settings->'people')='object' then c.settings->'people' else '{}' end) entry
  cross join lateral (
   select btrim(o->>'contact') email, least(make_date(hdg_sync_private.year_of(hdg_sync_private.today())+1,6,30)::text,
    substring(o->>'term' from '.*([0-9]{4}-[0-9]{2}-[0-9]{2})')) through
   from jsonb_array_elements(db->'exco') with ordinality as records(o,pos)
   where o->>'role'=entry.value->>'excoRole' and ltrim(btrim(o->>'clubNumber'),'0')=c.club_number
    and regexp_replace(lower(o->>'name'),'[^a-z0-9]','','g')=regexp_replace(lower(entry.key),'[^a-z0-9]','','g')
    and coalesce(o->>'past','false')<>'true'
    and coalesce(substring(o->>'term' from '.*([0-9]{4}-[0-9]{2}-[0-9]{2})'),'9999-12-31')>=hdg_sync_private.today()::text
    and btrim(o->>'contact') ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
   order by pos limit 1
  ) matched
  where nullif(btrim(entry.value->>'email'),'') is null and not entry.value ? 'agendaContact'
    and left(hdg_sync_private.club_area(c.club_number,hdg_sync_private.year_of(hdg_sync_private.today())),1)='G'
  for update of c
 loop
  update hdg_community_private.club_agenda_defaults set settings=jsonb_set(settings,array['people',a.key,'agendaContact'],
    jsonb_build_object('email',a.email,'through',a.through,'role',a.label)) where club_number=a.club_number;
  changes:=changes+1;
 end loop;
 return jsonb_build_object('sessions',sessions,'contests',contests,'attendance',marks,'changed',changes);
end $$;
revoke all on function hdg_sync_private.stage7_refresh(bigint) from public,anon,authenticated,service_role;
commit;
