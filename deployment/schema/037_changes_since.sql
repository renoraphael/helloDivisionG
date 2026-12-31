-- 037: database plan stage 6 (database side). Download only what changed since the last visit.
-- hdg_changes_since(p_since) returns the rows of the per-record tables that the signed-in user may
-- read (their own read rules apply: the function runs as the caller) changed after p_since, and the
-- keys of rows removed since. Meetings come as codes only (load them with hdg_meetings_list).
-- People and memberships are not here: they keep their logged reads.
-- The app keeps as_of and sends it back next time, one minute earlier, and merges by key, so a save
-- that was still being written is not missed. If a table answers "more", the app loads it whole.
-- Undo: 037_changes_since_rollback.sql. Nothing is stored or changed by these functions.
begin;

-- Keys of rows removed since p_since that the caller could read before they were removed.
create function hdg_sync_private.removed_since(p_since timestamptz)
returns table(table_name text, row_key text) language sql stable security definer set search_path to '' as $$
 select h.table_name, h.row_key from hdg_sync_private.edit_history h
 where auth.uid() is not null and h.op='DELETE' and h.at > p_since
   and case h.table_name
    when 'hdg_leader_records' then
      case when h.before->>'kind'='visit_report'
           then hdg_sync_private.visit_report_scope(h.before->>'division_code', h.before->>'area_code')
           else hdg_sync_private.leader_scope(h.before->>'division_code', h.before->>'area_code', false) end
    when 'hdg_club_leader_fields' then
      hdg_sync_private.club_field_readable(h.before->>'club_number', (h.before->>'year_start')::int, h.before->>'field')
    when 'hdg_meetings' then hdg_sync_private.can_read_meeting(h.before->>'club_number')
    else false end
 union all
 select 'hdg_agenda_templates', t.id::text from public.hdg_agenda_templates t
 where auth.uid() is not null and t.deleted_at > p_since
   and hdg_templates_private.can_read(t.division_code, t.scope, t.club_number)
$$;
revoke all on function hdg_sync_private.removed_since(timestamptz) from public, anon;
grant execute on function hdg_sync_private.removed_since(timestamptz) to authenticated;

-- Meetings have no direct read: their rows are read with hdg_meetings_list, which applies the
-- meeting rights (015/016). Here only the codes of changed meetings the caller may read.
create function hdg_sync_private.meetings_changed_since(p_since timestamptz)
returns table(meeting_id text, club_number text, updated_at timestamptz)
language sql stable security definer set search_path to '' as $$
 select m.meeting_id, m.club_number, m.updated_at from public.hdg_meetings m
 where auth.uid() is not null and m.updated_at > p_since and hdg_sync_private.can_read_meeting(m.club_number)
 order by m.updated_at
$$;
revoke all on function hdg_sync_private.meetings_changed_since(timestamptz) from public, anon;
grant execute on function hdg_sync_private.meetings_changed_since(timestamptz) to authenticated;

create function public.hdg_changes_since(p_since timestamptz)
returns jsonb language plpgsql stable security invoker set search_path to '' as $$
declare as_of timestamptz := now(); lim constant int := 2000; res jsonb := '{}'; part jsonb; n int;
begin
 if auth.uid() is null then raise exception 'Sign in first' using errcode='42501'; end if;
 if p_since is null or p_since < as_of - interval '400 days' then
  return jsonb_build_object('as_of', as_of, 'full', true);
 end if;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from public.hdg_clubs where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_clubs', part) || case when n > lim then jsonb_build_object('more_hdg_clubs', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from public.hdg_club_alignment where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_club_alignment', part) || case when n > lim then jsonb_build_object('more_hdg_club_alignment', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from public.hdg_club_leader_fields where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_club_leader_fields', part) || case when n > lim then jsonb_build_object('more_hdg_club_leader_fields', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from public.hdg_leader_records where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_leader_records', part) || case when n > lim then jsonb_build_object('more_hdg_leader_records', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x) - 'preview'), '[]'), count(*) into part, n from
  (select * from public.hdg_agenda_templates where updated_at > p_since order by updated_at limit lim + 1) x;
 res := res || jsonb_build_object('hdg_agenda_templates', part) || case when n > lim then jsonb_build_object('more_hdg_agenda_templates', true) else '{}' end;
 select coalesce(jsonb_agg(to_jsonb(x)), '[]'), count(*) into part, n from
  (select * from hdg_sync_private.meetings_changed_since(p_since) limit lim + 1) x;
 res := res || jsonb_build_object('hdg_meetings', part) || case when n > lim then jsonb_build_object('more_hdg_meetings', true) else '{}' end;
 return jsonb_build_object('as_of', as_of, 'full', false, 'rows', res,
  'removed', (select coalesce(jsonb_agg(jsonb_build_object('table', r.table_name, 'key', r.row_key)), '[]')
              from hdg_sync_private.removed_since(p_since) r));
end $$;
revoke all on function public.hdg_changes_since(timestamptz) from public, anon, service_role;
grant execute on function public.hdg_changes_since(timestamptz) to authenticated;

notify pgrst, 'reload schema';
commit;
