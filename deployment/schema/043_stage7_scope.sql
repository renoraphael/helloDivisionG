-- Disabled until the approved switch. Only the database administrator can change mode.
begin;
create table hdg_sync_private.stage7_gate (
 singleton boolean primary key default true check(singleton),
 mode text not null check(mode in ('legacy','records','recovery')));
insert into hdg_sync_private.stage7_gate(mode) values ('legacy');
alter table hdg_sync_private.stage7_gate enable row level security;
revoke all on hdg_sync_private.stage7_gate from public,anon,authenticated,service_role;

create function hdg_sync_private.records_only() returns boolean language sql stable security definer set search_path='' as $$
 select not exists(select from hdg_sync_private.stage7_gate where mode='legacy')
$$;
revoke all on function hdg_sync_private.records_only() from public,anon,service_role;
grant execute on function hdg_sync_private.records_only() to authenticated;
create policy stage7_frozen on public.hdg_sync_state as restrictive for select to authenticated
 using (not hdg_sync_private.records_only());
create function hdg_sync_private.guard_frozen() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if hdg_sync_private.records_only() and (tg_op='DELETE' or new.payload is distinct from old.payload or new.revision<>old.revision)
 then raise exception 'Archived snapshot' using errcode='42501'; end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
revoke all on function hdg_sync_private.guard_frozen() from public,anon,authenticated,service_role;
create trigger stage7_frozen before update or delete on public.hdg_sync_state for each row execute function hdg_sync_private.guard_frozen();

create or replace function public.hdg_access_mode()
 returns text language sql stable security definer set search_path to ''
as $function$
 select coalesce((
   select case
     when exists (select 1 from public.hdg_officer_access a
       where a.user_id = u.id and a.division_code = 'G' and a.active)
      and (not hdg_sync_private.records_only() or hdg_sync_private.leader_scope('G',null,false)) then 'leader'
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

create or replace function hdg_sync_private.section_access(p_division text)
returns boolean language sql stable security definer set search_path to '' as $$
 select hdg_sync_private.leader_scope(p_division,null,true)
  or p_division in (select hdg_sync_private.my_council_divisions(false))
$$;

create or replace function public.hdg_save_division_section(p_division text, p_section text, p_items jsonb,
 p_remove text[] default '{}', p_loaded_at timestamptz default null, p_shape text default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare me uuid := auth.uid(); sh text; k text; v jsonb; cur public.hdg_division_section_items; late text[] := '{}';
 next_pos int;
begin
 if not hdg_sync_private.leader_scope(p_division,null,true) or p_loaded_at>clock_timestamp() then
  raise exception 'Outside your leader edit scope' using errcode='42501';
 end if;
 if p_section !~ '^[A-Za-z][A-Za-z0-9_]{0,63}$' or p_section = any(hdg_sync_private.stage7_excluded())
    or jsonb_typeof(coalesce(p_items,'{}')) <> 'object'
    or (select count(*) from jsonb_object_keys(coalesce(p_items,'{}'))) + coalesce(cardinality(p_remove),0) > 500 then
  raise exception 'Invalid section save' using errcode='22023';
 end if;
 select shape into sh from public.hdg_division_sections where division_code=p_division and section=p_section for update;
 if not found then
  if p_shape is null or p_shape not in ('object','list','value') then
   raise exception 'A new section needs its shape' using errcode='22023';
  end if;
  insert into public.hdg_division_sections(division_code, section, shape, updated_by) values (p_division, p_section, p_shape, me);
  sh := p_shape;
 elsif p_shape is not null and p_shape <> sh then
  raise exception 'Section shape cannot change' using errcode='22023';
 end if;
 select coalesce(max(pos),0) into next_pos from public.hdg_division_section_items where division_code=p_division and section=p_section;
 for k, v in select key, value from jsonb_each(coalesce(p_items,'{}')) loop
  if length(k) > 200 or octet_length(v::text) > 262144 or (sh='value' and k<>'')
     or (sh='list' and (jsonb_typeof(v)<>'object' or v->>'id' is distinct from k)) then
   raise exception 'Invalid section item' using errcode='22023';
  end if;
  select * into cur from public.hdg_division_section_items where division_code=p_division and section=p_section and item_key=k for update;
  if found and cur.value = v then continue; end if;
  if found and (p_loaded_at is null or cur.updated_at > p_loaded_at) then
   insert into hdg_sync_private.superseded_edits(actor, table_name, row_key, based_on, patch)
    values (me, 'hdg_division_section_items', p_division||':'||p_section||':'||k, p_loaded_at, jsonb_build_object(k, v));
   late := late || k; continue;
  end if;
  if found then
   update public.hdg_division_section_items set value=v, updated_at=clock_timestamp(), updated_by=me where id=cur.id;
  else
   next_pos := next_pos + 1;
   insert into public.hdg_division_section_items(division_code, section, item_key, pos, value, updated_by)
    values (p_division, p_section, k, case when sh='list' then next_pos end, v, me);
  end if;
 end loop;
 foreach k in array coalesce(p_remove,'{}') loop
  select * into cur from public.hdg_division_section_items where division_code=p_division and section=p_section and item_key=k for update;
  if not found then continue; end if;
  if p_loaded_at is null or cur.updated_at > p_loaded_at then
   insert into hdg_sync_private.superseded_edits(actor, table_name, row_key, based_on, patch)
    values (me, 'hdg_division_section_items', p_division||':'||p_section||':'||k, p_loaded_at, jsonb_build_object(k, null));
   late := late || k; continue;
  end if;
  delete from public.hdg_division_section_items where id=cur.id;
 end loop;
 return jsonb_build_object('section', p_section, 'shape', sh, 'late', to_jsonb(late), 'as_of', clock_timestamp(),
  'value', hdg_sync_private.section_value(p_division, p_section));
end $$;

create or replace function hdg_sync_private.can_edit_meeting(p_club text) returns boolean language sql stable security definer set search_path to ''
as $$
 select hdg_sync_private.is_maintainer()
  or hdg_sync_private.has_club_scope(p_club)
  or (not hdg_sync_private.records_only() and public.hdg_access_mode() = 'leader'
      and left(coalesce(hdg_sync_private.club_area(p_club, hdg_sync_private.year_of(hdg_sync_private.today())), ''), 1) = 'G')
$$;

create or replace function hdg_sync_private.leads_club(p_club text) returns boolean language sql stable security definer set search_path to ''
as $$
 select hdg_sync_private.can_manage_role('club_president', 'club', p_club, hdg_sync_private.year_of(hdg_sync_private.today()))
  or (not hdg_sync_private.records_only() and public.hdg_access_mode() = 'leader'
      and left(coalesce(hdg_sync_private.club_area(p_club, hdg_sync_private.year_of(hdg_sync_private.today())), ''), 1) = 'G')
$$;

create or replace function public.hdg_manage_ballot(
 p_meeting_id text, p_action text, p_title text default null, p_choices jsonb default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 item hdg_community_private.ballots%rowtype;
 category text;
 nominees jsonb;
 club text := hdg_sync_private.plain_club_number(split_part(coalesce(p_meeting_id, ''), '-', 2));
 roles text[] := hdg_sync_private.my_meeting_roles(p_meeting_id);
 manager boolean;
begin
 if p_meeting_id is null or length(btrim(p_meeting_id)) not between 1 and 200 then
   raise exception 'Select a meeting' using errcode = '22023';
 end if;
 manager := (not hdg_sync_private.records_only() and public.hdg_access_mode() = 'leader')
  or hdg_sync_private.is_maintainer() or (club is not null and hdg_sync_private.can_edit_meeting(club)) or 'ballotCounter' = any(roles);
 if not (manager or (p_action = 'status' and 'tom' = any(roles))) then
   raise exception 'Only leaders, the ballot counter and the Toastmaster of the Meeting can see this ballot' using errcode = '42501';
 end if;
 case p_action
 when 'publish' then
   if p_title is null or length(btrim(p_title)) not between 1 and 160
     or jsonb_typeof(p_choices) is distinct from 'object'
     or octet_length(p_choices::text) > 40000
     or (p_choices - array['prepared', 'evaluation', 'topics']) <> '{}'::jsonb then
     raise exception 'Invalid ballot title or choices' using errcode = '22023';
   end if;
   foreach category in array array['prepared', 'evaluation', 'topics'] loop
     nominees := p_choices->category;
     if jsonb_typeof(nominees) is distinct from 'array' then
       raise exception 'Missing candidate category' using errcode = '22023';
     end if;
     if jsonb_array_length(nominees) > 100 or exists (
       select 1 from jsonb_array_elements(nominees) candidate
       where jsonb_typeof(candidate) <> 'object'
         or jsonb_typeof(candidate->'id') is distinct from 'string'
         or jsonb_typeof(candidate->'name') is distinct from 'string'
         or length(btrim(candidate->>'id')) not between 1 and 200
         or length(btrim(candidate->>'name')) not between 1 and 160
         or (case when jsonb_typeof(candidate)='object' then candidate - array['id', 'name'] end) <> '{}'::jsonb
     ) or jsonb_array_length(nominees) <> (
       select count(distinct candidate->>'id') from jsonb_array_elements(nominees) candidate
     ) then
       raise exception 'Invalid candidates' using errcode = '22023';
     end if;
   end loop;
   if not exists (select 1 from jsonb_each(p_choices) as c where jsonb_array_length(c.value) > 0) then
     raise exception 'Add at least one candidate' using errcode = '22023';
   end if;
   -- Serialize publishers so choosing a code and claiming its reservation are atomic.
   perform pg_advisory_xact_lock(hashtextextended('hdg ballot code publisher',0));
   select * into item from hdg_community_private.ballots where meeting_id = p_meeting_id
   order by expires_at desc limit 1 for update;
   if item.id is null then
     insert into hdg_community_private.ballots(owner_id, meeting_id, title, choices, expires_at, code)
     values (auth.uid(), p_meeting_id, btrim(p_title), p_choices, now() + interval '24 hours',
       hdg_community_private.new_ballot_code())
     returning * into item;
   else
     update hdg_community_private.ballots
       set title = btrim(p_title), choices = p_choices, expires_at = now() + interval '24 hours', closed = false,
           code = coalesce(item.code,hdg_community_private.new_ballot_code())
     where id = item.id returning * into item;
   end if;
 when 'close' then
   update hdg_community_private.ballots set closed = true
   where id = (select id from hdg_community_private.ballots where meeting_id = p_meeting_id order by expires_at desc limit 1)
   returning * into item;
 when 'status' then
   select * into item from hdg_community_private.ballots where meeting_id = p_meeting_id order by expires_at desc limit 1;
 else
   raise exception 'Unknown ballot action' using errcode = '22023';
 end case;
 if item.id is null then return null; end if;
 return jsonb_build_object(
   'token', item.id, 'code', item.code, 'open', not item.closed and item.expires_at > now(),
   'expiresAt', item.expires_at, 'choices', item.choices,
   'responses', (select count(*) from hdg_community_private.votes where ballot_id = item.id),
   'counts', coalesce((
     select jsonb_object_agg(category_key, totals) from (
       select category_key, jsonb_object_agg(choice_id, num) as totals from (
         select selection.key as category_key, selection.value as choice_id, count(*) as num
         from hdg_community_private.votes v cross join lateral jsonb_each_text(v.choices) selection
         where v.ballot_id = item.id group by selection.key, selection.value
       ) candidate_totals group by category_key
     ) category_totals
   ), '{}'::jsonb)
 );
end;
$$;

create or replace function hdg_sync_private.privacy_account_active(p_people uuid[],p_user uuid) returns boolean
language sql stable security definer set search_path to ''
as $$
 select hdg_sync_private.privacy_active(p_people) or (not hdg_sync_private.records_only() and exists (
  select 1 from public.hdg_sync_state s
  cross join lateral jsonb_array_elements(s.payload #> '{database,memberships}') m
  where m->>'active'='true' and coalesce(m->>'pastMember','false')<>'true' and (
    exists(select 1 from auth.users u where u.id=p_user and u.email_confirmed_at is not null
      and lower(btrim(u.email))=nullif(lower(btrim(m->>'email')),''))
    or exists(select 1 from public.hdg_people p where p.id=any(p_people)
      and nullif(upper(ltrim(p.ti_member_id,'0')),'')=nullif(upper(ltrim(m->>'memberId','0')),''))
  )
 ))
$$;

-- 031: validate private fields before shared writes, receipts or stale-save recovery.
CREATE OR REPLACE FUNCTION hdg_sync_private.save_web_state(p_expected_revision bigint, p_payload jsonb, p_request_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare
 current_row public.hdg_sync_state%rowtype;
 receipt hdg_sync_private.save_receipts%rowtype;
 actor_id uuid := auth.uid();
 content_hash text;
begin
 if hdg_sync_private.records_only() then raise exception 'Use record saves' using errcode='42501'; end if;
 if actor_id is null then raise exception 'Sign in required' using errcode='42501'; end if;
 select * into current_row from public.hdg_sync_state where division_code='G' for update;
 if not found then raise exception 'Shared database not initialized'; end if;
 if not exists(select 1 from public.hdg_officer_access where user_id=actor_id and division_code='G' and active) then
   raise exception 'Officer approval required' using errcode='42501';
 end if;
 if p_request_id is null or p_expected_revision is null or p_payload is null then raise exception 'Missing save parameters' using errcode='22023'; end if;
 if jsonb_typeof(p_payload) is distinct from 'object'
 or jsonb_typeof(p_payload->'database') is distinct from 'object'
 or jsonb_typeof(p_payload->'settings') is distinct from 'object'
 or p_payload ? 'ui'
 or p_payload #>> '{database,schemaVersion}' is distinct from '4' then
   raise exception 'Invalid shared payload' using errcode='22023';
 end if;
 if exists(select 1 from unnest(array['areas','clubs','memberships','exco','reports','tlis','contests','prospects','membershipImports','officerImports','tasks','taskDismissals','specialMeetings','meetingAgendaRecords','leadershipTeams']) k where jsonb_typeof(p_payload->'database'->k) is distinct from 'array') then
   raise exception 'Missing or invalid database collections' using errcode='22023';
 end if;
 if (p_payload->'database') ? 'workspaceV614'
 or jsonb_array_length(p_payload #> '{database,tasks}') <> 0 then
   raise exception 'Private workspace and manual tasks cannot be saved in the shared payload' using errcode='22023';
 end if;
 if jsonb_array_length(p_payload #> '{database,clubs}')=0 or jsonb_array_length(p_payload #> '{database,memberships}')=0 then
   raise exception 'Empty database replacement blocked' using errcode='22023';
 end if;
 content_hash := encode(sha256(convert_to(p_payload::text,'UTF8')),'hex');
 select * into receipt from hdg_sync_private.save_receipts where request_id=p_request_id;
 if found then
   if receipt.actor<>actor_id or receipt.base_revision<>p_expected_revision or receipt.payload_hash<>content_hash then
     raise exception 'Save request reused with different content' using errcode='22023';
   end if;
   return jsonb_build_object('revision',receipt.result_revision,'duplicate',true);
 end if;
 if current_row.revision<>p_expected_revision then
   insert into hdg_sync_private.superseded_saves(request_id,actor,base_revision,current_revision,payload)
   values(p_request_id,actor_id,p_expected_revision,current_row.revision,p_payload) on conflict (request_id) do nothing;
   delete from hdg_sync_private.superseded_saves where at < now() - interval '7 days';
   return jsonb_build_object('revision',p_expected_revision,'duplicate',false,'superseded',true,'latest_revision',current_row.revision);
 end if;
 if exists(select 1 from jsonb_object_keys(current_row.payload->'database') k where not ((p_payload->'database') ? k)) then
   raise exception 'Save would discard existing database fields' using errcode='22023';
 end if;
 insert into hdg_sync_private.revision_history(revision,payload,updated_at,updated_by)
 values(current_row.revision,current_row.payload,current_row.updated_at,current_row.updated_by);
 update public.hdg_sync_state set payload=p_payload,revision=revision+1,updated_at=now(),updated_by=actor_id where division_code='G' returning * into current_row;
 insert into hdg_sync_private.save_receipts(request_id,actor,base_revision,payload_hash,result_revision)
 values(p_request_id,actor_id,p_expected_revision,content_hash,current_row.revision);
 -- Retention (owner decision, 21 November 2026): late copies 7 days, previous versions: the last 10 saves.
 delete from hdg_sync_private.superseded_saves where at < now() - interval '7 days';
 delete from hdg_sync_private.revision_history where revision < (
   select min(k.revision) from (select h.revision from hdg_sync_private.revision_history h order by h.revision desc limit 10) k);
 return jsonb_build_object('revision',current_row.revision,'duplicate',false);
end $function$;

notify pgrst, 'reload schema';
commit;
