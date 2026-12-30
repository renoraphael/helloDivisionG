-- 036: database plan stage 5 (database side). Saved meetings the app never moved to hdg_meetings.
-- hdg_meetings (015) already holds the meetings the app saved since v6xx, equal to the shared record
-- except the importer's "warnings", which are not kept. Older saved agendas and their timer logs,
-- ballots and topics are only in the shared record. This copies those, insert only: a meeting
-- already in hdg_meetings is never changed. Server side only; the shared record is only read (rule 31).
-- Table Topics boards, manual candidates and ballot open/published flags have no column yet; they
-- wait for the ballot screen rebuild. Undo: 036_meetings_copy_rollback.sql.
begin;

-- Which meetings the copy made, so the rollback removes only those that nobody has changed since.
create table hdg_sync_private.stage5_copied (
 meeting_id text primary key references public.hdg_meetings(meeting_id) on delete cascade,
 copied_at timestamptz not null default clock_timestamp());
alter table hdg_sync_private.stage5_copied enable row level security;
revoke all on hdg_sync_private.stage5_copied from public, anon, authenticated, service_role;

create function hdg_sync_private.stage5_expected(p_division text, p_db jsonb)
returns table(meeting_id text, club_number text, meeting_date date, agenda jsonb, timer_log jsonb, ballots jsonb,
              topics jsonb, problem text)
language sql stable security definer set search_path to '' as $$
 with ag as (select m->>'id' id, m - 'warnings' a
             from jsonb_array_elements(case when jsonb_typeof(p_db->'meetingAgendaRecords')='array' then p_db->'meetingAgendaRecords' else '[]' end) m
             where jsonb_typeof(m)='object'),
  tl as (select key id, value t from jsonb_each(case when jsonb_typeof(p_db->'meetingTools')='object' then p_db->'meetingTools' else '{}' end)
         where jsonb_typeof(value)='object'),
  ids as (select id from ag union select id from tl),
  j as (select i.id, ag.a, tl.t, hdg_sync_private.plain_club_number(split_part(i.id,'-',2)) club,
           coalesce(hdg_sync_private.safe_date(ag.a->>'meetingDate'),
                    hdg_sync_private.safe_date(substring(i.id from '\d{4}-\d{2}-\d{2}$'))) d
        from ids i left join ag on ag.id=i.id left join tl on tl.id=i.id),
  k as (select j.*, hdg_sync_private.club_area(club, coalesce(hdg_sync_private.year_of(d), hdg_sync_private.year_of(hdg_sync_private.today()))) area,
           case when jsonb_typeof(t->'timerLog')='array' then t->'timerLog' else '[]' end tlog,
           case when jsonb_typeof(t->'ballots')='array' then t->'ballots' else '[]' end bal,
           case when jsonb_typeof(t->'topics')='array' then t->'topics' else '[]' end top from j)
 select id, club, d, coalesce(a,'{}'), tlog, bal, top,
  case when id is null or id !~ '^agenda-[A-Za-z0-9-]{1,100}$' then 'meeting code'
       when club is null or club !~ '^[1-9][0-9]*$' then 'club number'
       when area is null or left(area,1)<>p_division then 'club not aligned in this division'
       when octet_length(coalesce(a,'{}')::text)+octet_length(tlog::text)+octet_length(bal::text)+octet_length(top::text) >= 400000 then 'too large'
  end
 from k
$$;

create function hdg_sync_private.copy_stage5(p_division text, p_db jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare n int;
begin
 if auth.uid() is not null then raise exception 'Server-side only' using errcode='42501'; end if;
 insert into public.hdg_meetings(meeting_id, club_number, meeting_date, agenda, timer_log, ballots, topics)
  select e.meeting_id, e.club_number, e.meeting_date, e.agenda, e.timer_log, e.ballots, e.topics
  from hdg_sync_private.stage5_expected(p_division, p_db) e where e.problem is null
  on conflict (meeting_id) do nothing;
 get diagnostics n = row_count;
 insert into hdg_sync_private.stage5_copied(meeting_id)
  select h.meeting_id from public.hdg_meetings h
  join hdg_sync_private.stage5_expected(p_division, p_db) e on e.meeting_id=h.meeting_id and e.problem is null
  where h.created_by is null and h.updated_by is null
    and (h.agenda, h.timer_log, h.ballots, h.topics) is not distinct from (e.agenda, e.timer_log, e.ballots, e.topics)
    and h.created_at >= now()
  on conflict do nothing;
 return jsonb_build_object('meetings', n, 'skipped',
  (select coalesce(jsonb_agg(jsonb_build_object('meeting', coalesce(e.meeting_id,'?'), 'why', e.problem)), '[]')
   from hdg_sync_private.stage5_expected(p_division, p_db) e where e.problem is not null));
end $$;

-- Each shared-record meeting against its hdg_meetings row: missing, equal, or changed since (the
-- table is then the newer copy: the app saves there first).
create function hdg_sync_private.compare_stage5(p_division text, p_db jsonb)
returns jsonb language sql stable security definer set search_path to '' as $$
 with e as (select * from hdg_sync_private.stage5_expected(p_division, p_db) where problem is null),
  j as (select e.meeting_id, h.meeting_id found,
           (h.agenda, h.timer_log, h.ballots, h.topics) is not distinct from (e.agenda, e.timer_log, e.ballots, e.topics) same
        from e left join public.hdg_meetings h on h.meeting_id=e.meeting_id)
 select jsonb_build_object(
  'meetings_expected', (select count(*) from e),
  'equal', (select count(*) from j where same),
  'missing', (select coalesce(jsonb_agg(meeting_id), '[]') from j where found is null),
  'changed_in_table', (select coalesce(jsonb_agg(meeting_id), '[]') from j where found is not null and not same),
  'skipped', (select coalesce(jsonb_agg(jsonb_build_object('meeting', coalesce(meeting_id,'?'), 'why', problem)), '[]')
              from hdg_sync_private.stage5_expected(p_division, p_db) where problem is not null))
$$;
revoke all on function hdg_sync_private.stage5_expected(text,jsonb), hdg_sync_private.copy_stage5(text,jsonb),
 hdg_sync_private.compare_stage5(text,jsonb) from public, anon, authenticated, service_role;

notify pgrst, 'reload schema';
commit;
