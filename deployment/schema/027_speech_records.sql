-- 027: speech records per member, across clubs (owner request, 6 December 2026).
-- Every prepared speech and education session, tied to the speaker's member ID, with the club where it was given.
-- Each club keeps its own roster, and each additional meeting series of a club (for example Bali Toastmasters in Canggu)
-- keeps its own roster too, independent of the mother club (owner decision, 7 December 2026). Series keys are the app's
-- meeting series keys (agenda.meetingSeriesV500); '' is the club's main meetings.
-- Saved meetings (hdg_meetings) write their speeches here automatically on every save, so nobody types a list twice.
-- Club roster sheets can be imported once for history. Members can add speeches the app did not see.
-- Who sees what (project/DISTRICT_PLAN.md rule 2): a member sees their own speeches and the ones they evaluated;
-- officers and leaders of a club see the speeches given at that club and their own members' speeches elsewhere;
-- the maintainer sees all. Writes go through the functions below only.
-- Test project first; production only with the owner's approval.

begin;

create table public.hdg_speeches (
 id uuid primary key default gen_random_uuid(),
 kind text not null default 'speech' check (kind in ('speech', 'education')),
 club_number text references public.hdg_clubs on delete set null,     -- where it was given (null: outside the district)
 club_label text check (length(club_label) <= 160),                    -- club written by hand when outside the district
 series text not null default '' check (series ~ '^[a-z0-9-]{0,60}$'),    -- the club's meeting series ('' = main meetings)
 speech_date date not null,
 slot smallint check (slot between 0 and 30),                          -- speaker number in that meeting (0 = education)
 meeting_id text references public.hdg_meetings on delete set null,
 person_id uuid references public.hdg_people on delete set null,
 speaker_name text not null check (length(btrim(speaker_name)) between 1 and 160),
 title text check (length(title) <= 300),
 pathway text check (length(pathway) <= 120),
 project_code text check (length(project_code) <= 24),
 project_name text check (length(project_name) <= 200),
 duration text check (length(duration) <= 60),
 evaluator_person_id uuid references public.hdg_people on delete set null,
 evaluator_name text check (length(evaluator_name) <= 160),
 cancelled boolean not null default false,
 person_locked boolean not null default false,                         -- linked by an officer; meeting saves keep it
 source text not null check (source in ('agenda', 'import', 'member', 'officer')),
 source_note text check (length(source_note) <= 200),
 created_at timestamptz not null default now(),
 created_by uuid,
 updated_at timestamptz not null default clock_timestamp(),
 updated_by uuid,
 check (club_number is not null or club_label is not null));
create unique index hdg_speeches_meeting_slot on public.hdg_speeches (club_number, series, speech_date, kind, slot)
 where club_number is not null and slot is not null;
create index hdg_speeches_person on public.hdg_speeches (person_id, speech_date desc);
create index hdg_speeches_evaluator on public.hdg_speeches (evaluator_person_id);
create index hdg_speeches_club on public.hdg_speeches (club_number, series, speech_date desc);
alter table public.hdg_speeches enable row level security;
revoke all on public.hdg_speeches from public, anon, authenticated;
create trigger hdg_speeches_history after insert or update or delete on public.hdg_speeches
 for each row execute function hdg_sync_private.log_edit();

-- Privacy erasure deletes the person: their speeches stay in the club's history as "Former member".
create function hdg_sync_private.speeches_forget_person() returns trigger language plpgsql security definer set search_path to ''
as $$
begin
 update public.hdg_speeches set speaker_name = 'Former member', person_locked = false where person_id = old.id;
 update public.hdg_speeches set evaluator_name = 'Former member' where evaluator_person_id = old.id;
 return old;
end $$;
create trigger hdg_people_forget_speeches before delete on public.hdg_people
 for each row execute function hdg_sync_private.speeches_forget_person();

-- ---------------------------------------------------------------- helpers
create function hdg_sync_private.speech_placeholder(p text) returns boolean language sql immutable set search_path to ''
as $$ select coalesce(btrim(p), '') = '' or btrim(p) ~* '^\(?\s*(open|tba|tbd|tbc|vacant|kosong|available|n/?a|-+|–+|…+|\.+)\s*\)?$'
   or btrim(p) ~* '^d?tm\s*[.…]+$' $$;

-- "Gita Contoh, TM (MBTC)" -> "gita contoh": the part used to match a person by name.
create function hdg_sync_private.speech_plain_name(p text) returns text language sql immutable set search_path to ''
as $$ select lower(btrim(regexp_replace(regexp_replace(regexp_replace(coalesce(p, ''), '\([^)]*\)', '', 'g'),
   ',?\s*\m(dtm|tm)\M\.?', '', 'gi'), '\s+', ' ', 'g'))) $$;

-- The person for a speaker: by member ID, else one active member of the club with that name, nickname or alias.
create function hdg_sync_private.speech_person(p_member_id text, p_name text, p_club text) returns uuid
language plpgsql stable security definer set search_path to ''
as $$
declare mid text := nullif(ltrim(btrim(coalesce(p_member_id, '')), '0'), ''); pn text := hdg_sync_private.speech_plain_name(p_name);
 found_ids uuid[];
begin
 if mid is not null then
   select array_agg(id) into found_ids from public.hdg_people where ltrim(ti_member_id, '0') = mid;
   if cardinality(found_ids) = 1 then return found_ids[1]; end if;
 end if;
 if pn = '' or p_club is null then return null; end if;
 select array_agg(distinct p.id) into found_ids from public.hdg_people p
 join public.hdg_memberships m on m.person_id = p.id and m.club_number = p_club and m.status = 'active'
 where hdg_sync_private.speech_plain_name(p.name) = pn or lower(coalesce(p.nickname, '')) = pn
    or exists (select 1 from unnest(p.aliases) a where lower(btrim(a)) = pn);
 return case when cardinality(found_ids) = 1 then found_ids[1] end;
end $$;

-- An agenda's meeting series key, kept to the stored format ('' = main meetings).
create function hdg_sync_private.speech_series(p text) returns text language sql immutable set search_path to ''
as $$ select left(trim(both '-' from regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]+', '-', 'g')), 60) $$;

-- Officers and leaders of a club (and the legacy Division G leader access).
create function hdg_sync_private.speech_club_scope(p_club text) returns boolean language sql stable security definer set search_path to ''
as $$ select p_club is not null and (hdg_sync_private.has_club_scope(p_club) or hdg_sync_private.leads_club(p_club)) $$;

create function hdg_sync_private.speech_json(s public.hdg_speeches) returns jsonb language sql stable security definer set search_path to ''
as $$
 select jsonb_build_object('id', s.id, 'kind', s.kind, 'date', s.speech_date, 'slot', s.slot,
   'club', s.club_number, 'series', s.series, 'clubName', coalesce(c.name, s.club_label), 'meetingId', s.meeting_id,
   'person', s.person_id, 'memberId', p.ti_member_id, 'speaker', s.speaker_name,
   'title', s.title, 'pathway', s.pathway, 'projectCode', s.project_code, 'projectName', s.project_name,
   'duration', s.duration, 'evaluator', s.evaluator_name, 'evaluatorPerson', s.evaluator_person_id,
   'status', case when s.cancelled then 'cancelled' when s.speech_date > hdg_sync_private.today() then 'planned' else 'delivered' end,
   'source', s.source, 'sourceNote', s.source_note, 'personLocked', s.person_locked)
 from (select 1) x left join public.hdg_clubs c on c.club_number = s.club_number
 left join public.hdg_people p on p.id = s.person_id
$$;

-- ---------------------------------------------------------------- meetings write their speeches
create function hdg_sync_private.sync_meeting_speeches(p_meeting text) returns int
language plpgsql security definer set search_path to ''
as $$
declare m public.hdg_meetings; s jsonb; i int; n int := 0; d date; kept int[] := '{}'; ed jsonb; ser text;
 v_person uuid; v_eval uuid;
begin
 select * into m from public.hdg_meetings where meeting_id = p_meeting;
 if not found then return 0; end if;
 d := coalesce(m.meeting_date, case when coalesce(m.agenda->>'meetingDate', '') ~ '^\d{4}-\d{2}-\d{2}$' then (m.agenda->>'meetingDate')::date end);
 ser := hdg_sync_private.speech_series(m.agenda->>'meetingSeriesV500');
 -- A meeting moved to another date or another series takes its speeches with it.
 delete from public.hdg_speeches where meeting_id = p_meeting and source = 'agenda' and (speech_date is distinct from d or series <> ser);
 if d is null or not exists (select 1 from public.hdg_clubs where club_number = m.club_number) then return 0; end if;
 for s, i in select e.value, e.ordinality::int from jsonb_array_elements(
     case when jsonb_typeof(m.agenda->'speakers') = 'array' then m.agenda->'speakers' else '[]'::jsonb end) with ordinality e loop
   if jsonb_typeof(s) <> 'object' or hdg_sync_private.speech_placeholder(s->>'name') then continue; end if;
   v_person := hdg_sync_private.speech_person(s->>'memberId', s->>'name', m.club_number);
   v_eval := case when hdg_sync_private.speech_placeholder(s->>'evaluator') then null
                  else hdg_sync_private.speech_person(s->>'evaluatorMemberId', s->>'evaluator', m.club_number) end;
   insert into public.hdg_speeches as t (kind, club_number, series, speech_date, slot, meeting_id, person_id, speaker_name, title, pathway,
     project_code, project_name, duration, evaluator_person_id, evaluator_name, source, created_by, updated_by)
   values ('speech', m.club_number, ser, d, i, p_meeting, v_person, left(btrim(s->>'name'), 160), nullif(left(btrim(coalesce(s->>'title', '')), 300), ''),
     nullif(left(btrim(coalesce(s->>'pathway', '')), 120), ''), nullif(left(btrim(coalesce(s->>'projectNum', '')), 24), ''),
     nullif(left(btrim(coalesce(s->>'projectName', '')), 200), ''), nullif(left(btrim(coalesce(s->>'time', '')), 60), ''),
     v_eval, case when hdg_sync_private.speech_placeholder(s->>'evaluator') then null else left(btrim(s->>'evaluator'), 160) end,
     'agenda', auth.uid(), auth.uid())
   on conflict (club_number, series, speech_date, kind, slot) where club_number is not null and slot is not null do update set
     meeting_id = excluded.meeting_id, speaker_name = excluded.speaker_name, title = excluded.title, pathway = excluded.pathway,
     project_code = excluded.project_code, project_name = excluded.project_name, duration = excluded.duration,
     evaluator_person_id = excluded.evaluator_person_id, evaluator_name = excluded.evaluator_name,
     person_id = case when t.person_locked and t.speaker_name = excluded.speaker_name then t.person_id else excluded.person_id end,
     person_locked = t.person_locked and t.speaker_name = excluded.speaker_name,
     source = 'agenda', updated_at = clock_timestamp(), updated_by = auth.uid()
   where (t.meeting_id, t.speaker_name, t.title, t.pathway, t.project_code, t.project_name, t.duration, t.evaluator_person_id,
          t.evaluator_name, t.source)
     is distinct from (excluded.meeting_id, excluded.speaker_name, excluded.title, excluded.pathway, excluded.project_code,
          excluded.project_name, excluded.duration, excluded.evaluator_person_id, excluded.evaluator_name, 'agenda')
     or (not t.person_locked and t.person_id is distinct from excluded.person_id);
   kept := kept || i; n := n + 1;
 end loop;
 -- Speakers taken off the agenda leave the record (only rows the agenda wrote).
 delete from public.hdg_speeches where club_number = m.club_number and series = ser and speech_date = d and kind = 'speech'
   and source = 'agenda' and slot <> all (kept);
 -- The education session (slot 0).
 ed := case when jsonb_typeof(m.agenda->'education') = 'object' then m.agenda->'education' end;
 if ed is not null and not hdg_sync_private.speech_placeholder(ed->>'speaker') then
   v_person := hdg_sync_private.speech_person(ed->>'memberId', ed->>'speaker', m.club_number);
   insert into public.hdg_speeches as t (kind, club_number, series, speech_date, slot, meeting_id, person_id, speaker_name, title, duration,
     source, created_by, updated_by)
   values ('education', m.club_number, ser, d, 0, p_meeting, v_person, left(btrim(ed->>'speaker'), 160),
     nullif(left(btrim(coalesce(ed->>'title', '')), 300), ''), nullif(left(btrim(coalesce(ed->>'time', '')), 60), ''),
     'agenda', auth.uid(), auth.uid())
   on conflict (club_number, series, speech_date, kind, slot) where club_number is not null and slot is not null do update set
     meeting_id = excluded.meeting_id, speaker_name = excluded.speaker_name, title = excluded.title, duration = excluded.duration,
     person_id = case when t.person_locked and t.speaker_name = excluded.speaker_name then t.person_id else excluded.person_id end,
     person_locked = t.person_locked and t.speaker_name = excluded.speaker_name,
     source = 'agenda', updated_at = clock_timestamp(), updated_by = auth.uid()
   where (t.meeting_id, t.speaker_name, t.title, t.duration, t.source) is distinct from
         (excluded.meeting_id, excluded.speaker_name, excluded.title, excluded.duration, 'agenda')
      or (not t.person_locked and t.person_id is distinct from excluded.person_id);
   n := n + 1;
 else
   delete from public.hdg_speeches where club_number = m.club_number and series = ser and speech_date = d and kind = 'education' and source = 'agenda';
 end if;
 return n;
end $$;

-- Runs on every meeting save. A problem here never blocks saving the meeting.
create function hdg_sync_private.meetings_write_speeches() returns trigger language plpgsql security definer set search_path to ''
as $$
begin
 begin
   perform hdg_sync_private.sync_meeting_speeches(new.meeting_id);
 exception when others then
   raise warning 'speech records not updated for %: %', new.meeting_id, sqlerrm;
 end;
 return new;
end $$;
create trigger hdg_meetings_write_speeches after insert or update of agenda, meeting_date on public.hdg_meetings
 for each row execute function hdg_sync_private.meetings_write_speeches();

-- ---------------------------------------------------------------- reading
-- My own speeches, and the speeches I evaluated.
create function public.hdg_my_speeches() returns jsonb language sql stable security definer set search_path to ''
as $$
 select jsonb_build_object(
  'speeches', coalesce((select jsonb_agg(hdg_sync_private.speech_json(s) order by s.speech_date desc, s.slot)
     from public.hdg_speeches s where s.person_id in (select hdg_sync_private.my_people())), '[]'::jsonb),
  'evaluated', coalesce((select jsonb_agg(hdg_sync_private.speech_json(s) order by s.speech_date desc, s.slot)
     from public.hdg_speeches s where s.evaluator_person_id in (select hdg_sync_private.my_people())), '[]'::jsonb))
 where auth.uid() is not null
$$;

-- A club's speech log: speeches given at the club (one roster, or all of them), the rosters that exist, and the club's own
-- members' speeches at other clubs. p_series: '' = the main roster, a key = that meeting series, null = every roster.
create function public.hdg_club_speeches(p_club text, p_from date default null, p_to date default null, p_series text default null) returns jsonb
language plpgsql stable security definer set search_path to ''
as $$
declare club text := hdg_sync_private.plain_club_number(p_club);
begin
 if not hdg_sync_private.speech_club_scope(club) then
   raise exception 'Only officers and leaders of this club see its speech log' using errcode = '42501';
 end if;
 return jsonb_build_object(
  'atClub', coalesce((select jsonb_agg(hdg_sync_private.speech_json(s) order by s.speech_date desc, s.slot)
     from public.hdg_speeches s where s.club_number = club
       and (p_series is null or s.series = hdg_sync_private.speech_series(p_series))
       and (p_from is null or s.speech_date >= p_from) and (p_to is null or s.speech_date <= p_to)), '[]'::jsonb),
  'series', coalesce((select jsonb_agg(distinct s.series) from public.hdg_speeches s where s.club_number = club), '[]'::jsonb),
  'membersElsewhere', coalesce((select jsonb_agg(hdg_sync_private.speech_json(s) order by s.speech_date desc, s.slot)
     from public.hdg_speeches s where s.club_number is distinct from club
       and s.person_id in (select m.person_id from public.hdg_memberships m where m.club_number = club and m.status = 'active')
       and (p_from is null or s.speech_date >= p_from) and (p_to is null or s.speech_date <= p_to)), '[]'::jsonb));
end $$;

-- One person's speeches (all clubs), for the agenda's suggestions: by member ID or person.
-- Allowed for the person themselves and for officers and leaders of a club the person belongs to or speaks at.
create function public.hdg_speech_history(p_member_id text default null, p_person uuid default null, p_club text default null)
returns jsonb language plpgsql stable security definer set search_path to ''
as $$
declare pid uuid := p_person; club text := hdg_sync_private.plain_club_number(p_club);
begin
 if pid is null then pid := hdg_sync_private.speech_person(p_member_id, null, null); end if;
 if pid is null then return '[]'::jsonb; end if;
 if not (pid in (select hdg_sync_private.my_people()) or hdg_sync_private.is_maintainer()
     or exists (select 1 from public.hdg_memberships m where m.person_id = pid and hdg_sync_private.speech_club_scope(m.club_number))
     or (club is not null and hdg_sync_private.speech_club_scope(club) and exists (select 1 from public.hdg_speeches s
         where s.person_id = pid and s.club_number = club))) then
   raise exception 'This member''s speech history is outside your scope' using errcode = '42501';
 end if;
 return coalesce((select jsonb_agg(hdg_sync_private.speech_json(s) order by s.speech_date desc, s.slot)
   from public.hdg_speeches s where s.person_id = pid), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------- writing
-- Officers of the club where it was given correct a record: cancel it, link the right member, or fix
-- imported and hand-added details. Agenda-written details are corrected in the agenda (the next save rewrites them).
create function public.hdg_update_speech(p_id uuid, p_patch jsonb) returns jsonb
language plpgsql security definer set search_path to ''
as $$
declare s public.hdg_speeches; officer boolean; own boolean; allowed text[];
begin
 select * into s from public.hdg_speeches where id = p_id for update;
 if not found then raise exception 'Unknown speech' using errcode = '22023'; end if;
 officer := hdg_sync_private.speech_club_scope(s.club_number);
 own := s.source = 'member' and s.person_id in (select hdg_sync_private.my_people());
 if not (officer or own) then raise exception 'You cannot change this speech record' using errcode = '42501'; end if;
 allowed := case when s.source = 'agenda' then array['cancelled', 'person']
   else array['cancelled', 'person', 'title', 'pathway', 'projectCode', 'projectName', 'duration', 'evaluator', 'date', 'clubLabel'] end;
 if own and not officer then allowed := array_remove(allowed, 'person'); end if;
 if jsonb_typeof(p_patch) is distinct from 'object' or (p_patch - allowed) <> '{}'::jsonb then
   raise exception 'These details cannot be changed here' using errcode = '22023';
 end if;
 if p_patch ? 'person' and p_patch->>'person' is not null and not exists (select 1 from public.hdg_people where id = (p_patch->>'person')::uuid) then
   raise exception 'Unknown member' using errcode = '22023';
 end if;
 update public.hdg_speeches set
   cancelled = case when p_patch ? 'cancelled' then coalesce((p_patch->>'cancelled')::boolean, false) else cancelled end,
   person_id = case when p_patch ? 'person' then (p_patch->>'person')::uuid else person_id end,
   person_locked = case when p_patch ? 'person' then p_patch->>'person' is not null else person_locked end,
   title = case when p_patch ? 'title' then nullif(left(btrim(p_patch->>'title'), 300), '') else title end,
   pathway = case when p_patch ? 'pathway' then nullif(left(btrim(p_patch->>'pathway'), 120), '') else pathway end,
   project_code = case when p_patch ? 'projectCode' then nullif(left(btrim(p_patch->>'projectCode'), 24), '') else project_code end,
   project_name = case when p_patch ? 'projectName' then nullif(left(btrim(p_patch->>'projectName'), 200), '') else project_name end,
   duration = case when p_patch ? 'duration' then nullif(left(btrim(p_patch->>'duration'), 60), '') else duration end,
   evaluator_name = case when p_patch ? 'evaluator' then nullif(left(btrim(p_patch->>'evaluator'), 160), '') else evaluator_name end,
   speech_date = case when p_patch ? 'date' then (p_patch->>'date')::date else speech_date end,
   club_label = case when p_patch ? 'clubLabel' then nullif(left(btrim(p_patch->>'clubLabel'), 160), '') else club_label end,
   updated_at = clock_timestamp(), updated_by = auth.uid()
 where id = p_id returning * into s;
 return hdg_sync_private.speech_json(s);
end $$;

-- A member adds a speech the app did not see (another district, an online club, before the app).
create function public.hdg_add_my_speech(p_speech jsonb) returns jsonb
language plpgsql security definer set search_path to ''
as $$
declare me uuid; club text; s public.hdg_speeches;
begin
 select id into me from public.hdg_people p where p.id in (select hdg_sync_private.my_people()) order by (p.user_id = auth.uid()) desc nulls last limit 1;
 if me is null then raise exception 'Sign in with the email on your member record first' using errcode = '42501'; end if;
 if jsonb_typeof(p_speech) is distinct from 'object' or (p_speech - array['date', 'club', 'clubLabel', 'kind', 'title', 'pathway',
     'projectCode', 'projectName', 'duration', 'evaluator']) <> '{}'::jsonb then
   raise exception 'Unknown speech details' using errcode = '22023';
 end if;
 club := hdg_sync_private.plain_club_number(p_speech->>'club');
 if club is not null and not exists (select 1 from public.hdg_clubs where club_number = club) then club := null; end if;
 if club is null and nullif(btrim(coalesce(p_speech->>'clubLabel', '')), '') is null then
   raise exception 'Say which club the speech was given at' using errcode = '22023';
 end if;
 insert into public.hdg_speeches(kind, club_number, club_label, speech_date, person_id, speaker_name, title, pathway, project_code,
   project_name, duration, evaluator_name, source, created_by, updated_by)
 select case when p_speech->>'kind' = 'education' then 'education' else 'speech' end, club,
   nullif(left(btrim(coalesce(p_speech->>'clubLabel', '')), 160), ''), (p_speech->>'date')::date, me, p.name,
   nullif(left(btrim(coalesce(p_speech->>'title', '')), 300), ''), nullif(left(btrim(coalesce(p_speech->>'pathway', '')), 120), ''),
   nullif(left(btrim(coalesce(p_speech->>'projectCode', '')), 24), ''), nullif(left(btrim(coalesce(p_speech->>'projectName', '')), 200), ''),
   nullif(left(btrim(coalesce(p_speech->>'duration', '')), 60), ''), nullif(left(btrim(coalesce(p_speech->>'evaluator', '')), 160), ''),
   'member', auth.uid(), auth.uid()
 from public.hdg_people p where p.id = me
 returning * into s;
 return hdg_sync_private.speech_json(s);
end $$;

create function public.hdg_delete_my_speech(p_id uuid) returns void
language plpgsql security definer set search_path to ''
as $$
begin
 delete from public.hdg_speeches where id = p_id and source = 'member' and person_id in (select hdg_sync_private.my_people());
 if not found then raise exception 'Only speeches you added yourself can be removed here' using errcode = '42501'; end if;
end $$;

-- Import a club's roster sheet (one row per speech). Officers and leaders of the club. Never replaces what a saved
-- meeting wrote; re-importing the same sheet updates its own rows.
create function public.hdg_import_club_speeches(p_club text, p_rows jsonb, p_note text default null, p_series text default '') returns jsonb
language plpgsql security definer set search_path to ''
as $$
declare club text := hdg_sync_private.plain_club_number(p_club); ser text := hdg_sync_private.speech_series(p_series); r jsonb; d date; sl int; k text; t public.hdg_speeches;
 n_new int := 0; n_upd int := 0; n_kept int := 0; n_skip int := 0; v_person uuid; existed boolean;
 allowed text[] := array['date', 'slot', 'kind', 'speaker', 'memberId', 'title', 'pathway', 'projectCode', 'projectName', 'duration', 'evaluator', 'evaluatorMemberId'];
begin
 if club is null or not exists (select 1 from public.hdg_clubs c where c.club_number = club) then
   raise exception 'Unknown club' using errcode = '22023';
 end if;
 if not (hdg_sync_private.is_officer_of(club) or hdg_sync_private.leads_club(club)) then
   raise exception 'Only officers and leaders of this club import its speech history' using errcode = '42501';
 end if;
 if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 2000 then
   raise exception 'Rows must be a list of 1 to 2000 speeches' using errcode = '22023';
 end if;
 for r in select e.value from jsonb_array_elements(p_rows) e loop
   if jsonb_typeof(r) <> 'object' or (r - allowed) <> '{}'::jsonb then
     raise exception 'Rows may only hold date, speaker, member ID, title, pathway, project, duration and evaluator' using errcode = '22023';
   end if;
   d := case when coalesce(r->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' then (r->>'date')::date end;
   sl := case when coalesce(r->>'slot', '') ~ '^\d{1,2}$' then (r->>'slot')::int end;
   k := case when r->>'kind' = 'education' then 'education' else 'speech' end;
   if k = 'education' then sl := 0; end if;
   if d is null or sl is null or hdg_sync_private.speech_placeholder(r->>'speaker') then n_skip := n_skip + 1; continue; end if;
   select * into t from public.hdg_speeches where club_number = club and series = ser and speech_date = d and kind = k and slot = sl for update;
   existed := found;
   if existed and t.source <> 'import' then n_kept := n_kept + 1; continue; end if;
   v_person := hdg_sync_private.speech_person(r->>'memberId', r->>'speaker', club);
   insert into public.hdg_speeches as x (kind, club_number, series, speech_date, slot, person_id, speaker_name, title, pathway, project_code,
     project_name, duration, evaluator_person_id, evaluator_name, source, source_note, created_by, updated_by)
   values (k, club, ser, d, sl, v_person, left(btrim(r->>'speaker'), 160), nullif(left(btrim(coalesce(r->>'title', '')), 300), ''),
     nullif(left(btrim(coalesce(r->>'pathway', '')), 120), ''), nullif(left(btrim(coalesce(r->>'projectCode', '')), 24), ''),
     nullif(left(btrim(coalesce(r->>'projectName', '')), 200), ''), nullif(left(btrim(coalesce(r->>'duration', '')), 60), ''),
     case when hdg_sync_private.speech_placeholder(r->>'evaluator') then null
          else hdg_sync_private.speech_person(r->>'evaluatorMemberId', r->>'evaluator', club) end,
     case when hdg_sync_private.speech_placeholder(r->>'evaluator') then null else left(btrim(r->>'evaluator'), 160) end,
     'import', left(p_note, 200), auth.uid(), auth.uid())
   on conflict (club_number, series, speech_date, kind, slot) where club_number is not null and slot is not null do update set
     speaker_name = excluded.speaker_name, title = excluded.title, pathway = excluded.pathway, project_code = excluded.project_code,
     project_name = excluded.project_name, duration = excluded.duration, evaluator_person_id = excluded.evaluator_person_id,
     evaluator_name = excluded.evaluator_name, source_note = excluded.source_note,
     person_id = case when x.person_locked then x.person_id else excluded.person_id end,
     updated_at = clock_timestamp(), updated_by = auth.uid();
   if existed then n_upd := n_upd + 1; else n_new := n_new + 1; end if;
 end loop;
 return jsonb_build_object('added', n_new, 'updated', n_upd, 'keptFromMeetings', n_kept, 'skipped', n_skip);
end $$;

revoke execute on function hdg_sync_private.speeches_forget_person(), hdg_sync_private.speech_placeholder(text),
  hdg_sync_private.speech_plain_name(text), hdg_sync_private.speech_series(text), hdg_sync_private.speech_person(text, text, text), hdg_sync_private.speech_club_scope(text),
  hdg_sync_private.speech_json(public.hdg_speeches),
  hdg_sync_private.sync_meeting_speeches(text), hdg_sync_private.meetings_write_speeches() from public, anon, authenticated;
revoke execute on function public.hdg_my_speeches(), public.hdg_club_speeches(text, date, date, text), public.hdg_speech_history(text, uuid, text),
  public.hdg_update_speech(uuid, jsonb), public.hdg_add_my_speech(jsonb), public.hdg_delete_my_speech(uuid),
  public.hdg_import_club_speeches(text, jsonb, text, text) from public, anon;
grant execute on function public.hdg_my_speeches(), public.hdg_club_speeches(text, date, date, text), public.hdg_speech_history(text, uuid, text),
  public.hdg_update_speech(uuid, jsonb), public.hdg_add_my_speech(jsonb), public.hdg_delete_my_speech(uuid),
  public.hdg_import_club_speeches(text, jsonb, text, text) to authenticated;

-- Speeches from meetings already saved.
select hdg_sync_private.sync_meeting_speeches(meeting_id) from public.hdg_meetings;

commit;
