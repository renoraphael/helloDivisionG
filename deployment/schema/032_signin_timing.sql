-- 032: sign-in timing notes (speed plan stage 1, owner-approved 30 Dec 2026).
-- After each sign-in the website sends how long each step took, so slow steps can be found from real visits in Bali and Java.
-- No account ID, email, name or address is stored: only the release, the kind of visit, step times in milliseconds,
-- downloaded sizes and the browser's own connection estimate. At most 2000 notes a day; notes older than 90 days are deleted.

create table hdg_sync_private.signin_timings (
 id bigint generated always as identity primary key,
 at timestamptz not null default now(),
 release text,
 visit text,
 steps jsonb not null,
 connection text);
alter table hdg_sync_private.signin_timings enable row level security;
revoke all on hdg_sync_private.signin_timings from public, anon, authenticated;

create function public.hdg_report_timing(p_release text, p_visit text, p_steps jsonb, p_connection text)
returns void language plpgsql security definer set search_path to ''
as $$
declare clean jsonb := '{}'::jsonb; k text; v jsonb;
begin
 if auth.uid() is null or jsonb_typeof(p_steps) <> 'object' then return; end if;
 -- Keep at most 20 numeric steps with short plain names; anything else is dropped.
 for k, v in select key, value from jsonb_each(p_steps) limit 20 loop
  if k ~ '^[a-z_]{1,24}$' and jsonb_typeof(v) = 'number' then clean := clean || jsonb_build_object(k, least(greatest((v)::numeric, 0), 600000)); end if;
 end loop;
 if (select count(*) from hdg_sync_private.signin_timings where at > now() - interval '1 day') >= 2000 then return; end if;
 delete from hdg_sync_private.signin_timings where at < now() - interval '90 days';
 insert into hdg_sync_private.signin_timings(release, visit, steps, connection)
 values (left(regexp_replace(coalesce(p_release, ''), '[^A-Za-z0-9._-]', '', 'g'), 40),
         left(regexp_replace(coalesce(p_visit, ''), '[^a-z_]', '', 'g'), 24), clean,
         left(regexp_replace(coalesce(p_connection, ''), '[^A-Za-z0-9._ -]', '', 'g'), 40));
end $$;

-- Maintainer view: medians per release and kind of visit.
create function public.hdg_signin_timing_summary(p_days int default 14)
returns table(release text, visit text, visits bigint, step text, median_ms numeric, p90_ms numeric)
language plpgsql stable security definer set search_path to ''
as $$
#variable_conflict use_column
begin
 if not hdg_sync_private.is_maintainer() then raise exception 'Maintainer only' using errcode = '42501'; end if;
 return query
  select t.release, t.visit, count(*), s.key,
         (percentile_cont(.5) within group (order by (s.value)::numeric))::numeric,
         (percentile_cont(.9) within group (order by (s.value)::numeric))::numeric
  from hdg_sync_private.signin_timings t, jsonb_each(t.steps) s
  where t.at > now() - make_interval(days => least(greatest(p_days, 1), 90))
  group by t.release, t.visit, s.key
  order by 1 desc, 2, 4;
end $$;

revoke execute on function public.hdg_report_timing(text, text, jsonb, text), public.hdg_signin_timing_summary(int)
  from public, anon, authenticated;
grant execute on function public.hdg_report_timing(text, text, jsonb, text), public.hdg_signin_timing_summary(int) to authenticated;
