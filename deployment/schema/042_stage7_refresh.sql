-- Administrator-only, pre-switch. Never replace a table edit from an older snapshot.
begin;
-- Supplemental fields belong to a single membership and disappear with it. No copy of contact lists.
create table if not exists hdg_sync_private.stage7_membership_fields (
 membership_id uuid primary key references public.hdg_memberships on delete cascade,
 details jsonb not null check(jsonb_typeof(details)='object'));
alter table hdg_sync_private.stage7_membership_fields enable row level security;
revoke all on hdg_sync_private.stage7_membership_fields from public,anon,authenticated,service_role;
create table if not exists hdg_sync_private.stage7_club_keys(
 club_number text primary key references public.hdg_clubs on delete cascade, source_id text not null unique);
alter table hdg_sync_private.stage7_club_keys enable row level security;
revoke all on hdg_sync_private.stage7_club_keys from public,anon,authenticated,service_role;
create or replace function hdg_sync_private.stage7_club_key(p_club text) returns text
language sql stable security definer set search_path='' as $$
 select source_id from hdg_sync_private.stage7_club_keys where club_number=p_club
  and hdg_sync_private.club_leader_scope(p_club,hdg_sync_private.year_of(hdg_sync_private.today()),false)
$$;
revoke all on function hdg_sync_private.stage7_club_key(text) from public,anon,service_role;
grant execute on function hdg_sync_private.stage7_club_key(text) to authenticated;

create or replace function hdg_sync_private.stage7_refresh(p_revision bigint)
returns jsonb language plpgsql set search_path='' as $$
declare
 db jsonb; x jsonb; k text; eid uuid; day date; yr int; areas text[]; vals jsonb;
 a record; mid uuid; member_area text; matches int; prior public.hdg_leader_records;
 rounds int:=0; unmatched int:=0; extras int:=0; sessions int:=0; contests int:=0; marks int:=0; changes int:=0; n int;
begin
 select payload->'database' into strict db from public.hdg_sync_state
 where division_code='G' and revision=p_revision for share;
 if jsonb_typeof(db->'tlis') is distinct from 'array' or jsonb_typeof(db->'contests') is distinct from 'array' then
  raise exception 'Missing event collections';
 end if;
 insert into hdg_sync_private.stage7_club_keys as ck(club_number,source_id)
 select hdg_sync_private.club_no(t->>'number'),t->>'id' from jsonb_array_elements(db->'clubs') t
 where nullif(t->>'id','') is not null and left(hdg_sync_private.club_area(hdg_sync_private.club_no(t->>'number'),2026),1)='G'
 on conflict(club_number) do nothing;
 if exists(select from jsonb_array_elements(db->'clubs') t left join hdg_sync_private.stage7_club_keys ck
    on ck.club_number=hdg_sync_private.club_no(t->>'number') where ck.source_id is distinct from nullif(t->>'id',''))
 then raise exception 'Review club links'; end if;

 for x in select value from jsonb_array_elements(db->'memberships') loop
  select m.id into strict mid from public.hdg_people p join public.hdg_memberships m on m.person_id=p.id
   where ltrim(p.ti_member_id,'0')=ltrim(x->>'memberId','0') and m.club_number=hdg_sync_private.club_no(x->>'clubNumber')
    and left(hdg_sync_private.club_area(m.club_number,2026),1)='G';
  select coalesce(jsonb_object_agg(f,v),'{}') into vals from jsonb_each(x) q(f,v)
    where f in ('key','designation','clubJoinDate','originalJoinDate','membershipBegin','lastSeen',
        'renewalCycle','lapsedAfterSep2026','leftOn','pathway','renewThrough','status');
  insert into hdg_sync_private.stage7_membership_fields(membership_id,details) values(mid,vals)
   on conflict(membership_id) do nothing;
  if not exists(select from hdg_sync_private.stage7_membership_fields where membership_id=mid and details=vals)
   then raise exception 'Review conflicting supplemental membership'; end if;
  extras:=extras+1;
 end loop;

 -- A round flag is distinct from a session. Only recognized seats with one member ID + club match.
 for x in select value from jsonb_array_elements(db->'exco') loop
  select count(*),min(m.id::text)::uuid into matches,mid from public.hdg_people p join public.hdg_memberships m on m.person_id=p.id
   where ltrim(p.ti_member_id,'0')=ltrim(x->>'memberId','0') and m.club_number=hdg_sync_private.club_no(x->>'clubNumber')
    and left(hdg_sync_private.club_area(m.club_number,2026),1)='G'
    and exists(select from public.hdg_roles rr where rr.person_id=p.id and rr.scope_code=m.club_number
       and rr.year_start=2026 and rr.role=hdg_sync_private.legacy_role(x->>'role'));
  if matches<>1 then unmatched:=unmatched+1; continue; end if;
  for rn in 1..2 loop
   if jsonb_typeof(x->('tli'||rn))='boolean' then
    insert into public.hdg_tli_round_attendance(membership_id,year_start,round_no,present)
     values(mid,2026,rn,(x->('tli'||rn))::boolean) on conflict do nothing;
    get diagnostics n=row_count; rounds:=rounds+n;
    if not exists(select from public.hdg_tli_round_attendance where membership_id=mid and year_start=2026
      and round_no=rn and present=(x->('tli'||rn))::boolean) then raise exception 'Review disputed round'; end if;
   end if;
  end loop;
 end loop;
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
 return jsonb_build_object('sessions',sessions,'contests',contests,'attendance',marks,'changed',changes,'rounds_added',rounds,'unmatched_seats',unmatched,'memberships',extras);
end $$;
revoke all on function hdg_sync_private.stage7_refresh(bigint) from public,anon,authenticated,service_role;
create or replace function public.hdg_export_my_data() returns jsonb
language sql stable security definer set search_path to ''
as $$
 select hdg_sync_private.hdg_export_my_data() || jsonb_build_object(
  'membershipFields',coalesce((select jsonb_agg(jsonb_build_object('club',m.club_number,'fields',f.details))
    from hdg_sync_private.stage7_membership_fields f join public.hdg_memberships m on m.id=f.membership_id
    where m.person_id in (select hdg_sync_private.my_people())),'[]'),
  'personalTasks', coalesce((select jsonb_agg(to_jsonb(t)-'owner_id') from public.hdg_personal_tasks t
    where t.owner_id=auth.uid()),'[]'),
  'tliAttendance', coalesce((select jsonb_agg(to_jsonb(a)-'session_kind') from public.hdg_tli_attendance a
    join public.hdg_memberships m on m.id=a.membership_id where m.person_id in (select hdg_sync_private.my_people())), '[]'),
  'tliRoundAttendance', coalesce((select jsonb_agg(to_jsonb(a)) from public.hdg_tli_round_attendance a
    join public.hdg_memberships m on m.id=a.membership_id where m.person_id in (select hdg_sync_private.my_people())), '[]'))
$$;
commit;
