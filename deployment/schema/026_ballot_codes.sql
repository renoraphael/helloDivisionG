-- Standalone ballot access. The link, voter ID and cast/close rules stay in place.
begin;

alter table hdg_community_private.ballots add column code text
 check (code collate "C" ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}$');
-- Reserve codes while their ballots are retained so even an expired ballot can reopen
-- with its original code without taking a code assigned to a different meeting.
alter table hdg_community_private.ballots add constraint hdg_ballots_code_unique unique(code);

create function hdg_community_private.new_ballot_code() returns text
language plpgsql volatile set search_path to '' as $$
declare
 alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
 candidate text;
 random_bytes bytea;
 octet int;
begin
 loop
  candidate := '';
  while length(candidate)<5 loop
   -- The first six bytes of a random v4 UUID are random. Reject the
   -- incomplete final range to avoid bias when indexing the alphabet.
   random_bytes := uuid_send(gen_random_uuid());
   for i in 0..5 loop
    octet := get_byte(random_bytes,i);
    if octet >= 256 - (256 % length(alphabet)) then continue; end if;
    candidate := candidate||substr(alphabet,1+octet%length(alphabet),1);
    exit when length(candidate)=5;
   end loop;
  end loop;
  if not exists(select 1 from hdg_community_private.ballots where code=candidate) then return candidate; end if;
 end loop;
end $$;
revoke all on function hdg_community_private.new_ballot_code() from public,anon,authenticated,service_role;

do $$
declare ballot_id uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended('hdg ballot code publisher',0));
 for ballot_id in select id from hdg_community_private.ballots where not closed and expires_at>now() loop
  update hdg_community_private.ballots set code=hdg_community_private.new_ballot_code() where id=ballot_id;
 end loop;
end $$;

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
 manager := public.hdg_access_mode() = 'leader' or (club is not null and hdg_sync_private.can_edit_meeting(club)) or 'ballotCounter' = any(roles);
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

-- One short window, with a fresh salt on rollover. Only salted network
-- buckets and counters are retained here, never ballot codes, names or raw IPs.
create table hdg_community_private.ballot_code_budget (
 singleton boolean primary key default true check(singleton),
 window_start timestamptz not null default '-infinity',
 attempts int not null default 0,
 salt uuid not null default gen_random_uuid()
);
insert into hdg_community_private.ballot_code_budget default values;
create table hdg_community_private.ballot_code_requesters (
 requester bytea primary key,
 attempts int not null check(attempts between 1 and 30)
);
alter table hdg_community_private.ballot_code_budget enable row level security;
alter table hdg_community_private.ballot_code_requesters enable row level security;
revoke all on hdg_community_private.ballot_code_budget,hdg_community_private.ballot_code_requesters
 from public,anon,authenticated,service_role;

create function public.hdg_open_ballot_by_code(p_code text) returns jsonb
language plpgsql volatile security definer set search_path to '' as $$
declare
 code_text text;
 address text;
 requester_ip inet;
 requester_key bytea;
 budget hdg_community_private.ballot_code_budget;
 minute_start timestamptz;
 ballot jsonb;
begin
 if p_code is null or char_length(p_code)>32 then return null; end if;
 code_text:=upper(btrim(p_code) collate "C");
 if code_text collate "C" !~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}$' then return null; end if;

 -- Supabase's public Data API supplies this edge header. Missing or malformed
 -- addresses share one bucket. IPv6 uses a /64 so rotating interface IDs cannot reset it.
 address:=nullif(current_setting('request.headers',true),'')::jsonb->>'cf-connecting-ip';
 if length(address)<=45 and position('/' in address)=0 and pg_input_is_valid(address,'inet') then
  requester_ip:=address::inet;
  if requester_ip <<= '::ffff:0:0/96'::inet then
   address:=host('0.0.0.0'::inet + (requester_ip-'::ffff:0:0'::inet));
  elsif family(requester_ip)=6 then
   address:=network(set_masklen(requester_ip,64))::text;
  else
   address:=host(requester_ip);
  end if;
 else
  address:='unknown';
 end if;

 select * into strict budget from hdg_community_private.ballot_code_budget where singleton for update;
 minute_start:=date_trunc('minute',clock_timestamp());
 if budget.window_start<>minute_start then
  delete from hdg_community_private.ballot_code_requesters where requester is not null;
  update hdg_community_private.ballot_code_budget
   set window_start=minute_start,attempts=0,salt=gen_random_uuid() where singleton returning * into budget;
 end if;
 if budget.attempts>=600 then return null; end if;
 requester_key:=sha256(convert_to(budget.salt::text||':'||address,'UTF8'));
 insert into hdg_community_private.ballot_code_requesters(requester,attempts) values(requester_key,1)
 on conflict(requester) do update set attempts=ballot_code_requesters.attempts+1
  where ballot_code_requesters.attempts<30;
 if not found then return null; end if;
 update hdg_community_private.ballot_code_budget set attempts=attempts+1 where singleton;

 select jsonb_build_object('token',b.id,'title',b.title,'choices',b.choices) into ballot
 from hdg_community_private.ballots b
 where b.code=code_text and not b.closed and b.expires_at>clock_timestamp();
 return ballot;
end $$;
revoke all on function public.hdg_open_ballot_by_code(text) from public,anon,authenticated,service_role;
grant execute on function public.hdg_open_ballot_by_code(text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
