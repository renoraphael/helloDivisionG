"""Emit one rollback-only SQL script for a pre-040 database. No credentials or DB client.
Run with psql -X -q -v ON_ERROR_STOP=1. Keep only the final aggregate counts.
This tests the member transition, not write routing or authorization for the cutover.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def body(path, start='begin;', end='commit;'):
    sql = (ROOT / path).read_text().strip()
    if sql.count(start) != 1 or not sql.endswith(end):
        raise ValueError('Unexpected script boundaries')
    sql = sql.replace(start, '')[:-len(end)]
    if re.search(r'(?im)^\s*(begin|commit|rollback|end transaction)\s*;', sql):
        raise ValueError('Unexpected transaction boundary')
    return sql


if __name__ == '__main__':
    sections = body('tests/stage7_rehearsal.sql', 'begin isolation level repeatable read;', 'rollback;')
    print("""
begin isolation level repeatable read;
set local lock_timeout='3s';
create temporary table before_modes (account uuid,access_mode text,projection jsonb) on commit drop;
do $before$
declare account_id uuid; mode text;
begin
 for account_id in select id from auth.users where email_confirmed_at is not null loop
  perform set_config('request.jwt.claim.sub',account_id::text,true);
  mode:=public.hdg_access_mode();
  insert into before_modes values(account_id,mode,case when mode in ('member','leader') then public.hdg_member_community() end);
 end loop;
 perform set_config('request.jwt.claim.sub','',true);
end $before$;

""", body('schema/040_division_sections_team_roles.sql'), sections,
          body('schema/041_member_records.sql'), body('schema/042_stage7_refresh.sql'), """
do $recopy$
declare db jsonb;
begin
 select payload->'database' into strict db from public.hdg_sync_state where division_code='G';
 perform set_config('hdg.unmatched',jsonb_array_length(hdg_sync_private.copy_leader_roles('G',2026,db)->'not_copied')::text,true);
 perform hdg_sync_private.copy_nicknames(db);
end $recopy$;
do $x$ declare rev bigint; r jsonb; begin
 select revision into strict rev from public.hdg_sync_state where division_code='G';
 r:=hdg_sync_private.stage7_refresh(rev);
 if (hdg_sync_private.stage7_refresh(rev)->>'changed')::int<>0 then raise exception 'Not idempotent'; end if;
 perform set_config('hdg.refresh',r::text,true);
end $x$;
select current_setting('hdg.refresh') as event_refresh;
do $after$
declare old_row record; mode text; result jsonb; differences jsonb:='{}'; k text;
begin
 for old_row in select * from before_modes loop
  perform set_config('request.jwt.claim.sub',old_row.account::text,true);
  mode:=public.hdg_access_mode();
  if mode is distinct from old_row.access_mode then
    differences:=differences||jsonb_build_object('access',coalesce((differences->>'access')::int,0)+1);
  elsif mode in ('member','leader') then
   result:=public.hdg_member_community();
   for k in select jsonb_object_keys(result||old_row.projection) loop
    if k<>'updated' and result->k is distinct from old_row.projection->k then
     differences:=differences||jsonb_build_object(k,coalesce((differences->>k)::int,0)+1);
    end if;
   end loop;
  end if;
 end loop;
 perform set_config('request.jwt.claim.sub','',true);
 perform set_config('hdg.differences',differences::text,true);
end $after$;
select count(*) as confirmed,count(projection) as compared,current_setting('hdg.differences') as changed_by_field from before_modes;
-- Original 022 shadow copy uses a deterministic ID for each event.
-- Counts by type: source, copied, missing, extra, date, title, stale details, attendance payloads.
with src as (select k, x, extensions.uuid_generate_v5('150488e6-47fb-4438-bb83-2b213ab609bd',k||':'||(x->>'id')) id from public.hdg_sync_state cross join (values ('tlis','tli_session'),('contests','contest')) v(section,k) cross join lateral jsonb_array_elements(payload->'database'->section) x where division_code='G'), dest as (select * from public.hdg_leader_records where division_code='G' and kind in ('tli_session','contest'))
select coalesce(k,kind) as event_type, count(x) as source_rows, count(dest.id) as copied,
 count(*) filter(where dest.id is null) as missing, count(*) filter(where x is null) as extra,
 count(*) filter(where occurred_on::text<>x->>'date') as changed_date,
 count(*) filter(where title<>coalesce(x->>'title',x->>'name')) as changed_title,
 count(*) filter(where not x @> details) as stale_details,
 count(*) filter(where x?'officerAttendance') as attendance_payloads
from src full join dest using(id) group by 1;
""", body('schema/043_stage7_scope.sql'), body('schema/044_stage7_clients.sql'), """
update hdg_sync_private.stage7_gate set mode='records';
do $ac$
declare b record; n int:=0; modes int:=0; transitions jsonb:='{}'; route text; body jsonb; amt jsonb; prev jsonb; delta int:=0; adm uuid; admins int:=0;
begin
 for b in select * from before_modes loop
  perform set_config('request.jwt.claim.sub',b.account::text,true);
  if b.access_mode is distinct from public.hdg_access_mode() then modes:=modes+1;
    route:=coalesce(b.access_mode,'none')||' to '||coalesce(public.hdg_access_mode(),'none');
    transitions:=transitions||jsonb_build_object(route,coalesce((transitions->>route)::int,0)+1); end if;
  if public.hdg_access_mode() in ('member','leader') then
    if (public.hdg_member_community()-'updated') is distinct from (b.projection-'updated') then delta:=delta+1; end if;
    n:=n+1;
  end if;
  if public.hdg_access_mode()='leader' and hdg_sync_private.is_maintainer() then adm:=b.account;admins:=admins+1; end if;
 end loop;
 if admins<>1 then raise exception 'Check maintainer assignment'; end if;
 perform set_config('request.jwt.claim.sub',adm::text,true);
 set local role authenticated;
 body:=public.hdg_stage7_state()#>'{payload,database}';
 set local role postgres;
 select payload->'database' into strict prev from public.hdg_sync_state where division_code='G';
 select jsonb_object_agg(k,jsonb_build_array(jsonb_array_length(prev->k),jsonb_array_length(body->k))) into amt
 from unnest(array['tlis','contests','clubs','areas','memberships','reports','agendaTemplateLibrary','exco','meetingAgendaRecords','leadershipTeams','district87Clubs']) k;
 perform set_config('hdg.outcome',jsonb_build_object('unmatched_roles',current_setting('hdg.unmatched')::int,'transitions',transitions,
 -- Explicit comparison boundaries. Report excluded differences separately.
 'comparisons',(select jsonb_object_agg(name,jsonb_build_object('matched',matched,'raw_changed',raw_changed,'changed',changed,'missing',missing)) from (
 select name,count(dst) matched, count(*) filter(where dst is not null and src is distinct from dst) raw_changed,
 count(*) filter(where dst is not null and (src-fields) is distinct from (dst-fields)) changed,
 count(*) filter(where dst is null) missing
 from (values ('tlis','id',array['lead','notes','officerAttendance']),('contests','id',array['chair','owner','notes','chiefJudge','chairLink','chiefJudgeLink','coverage','area']),('reports','id','{}'),('agendaTemplateLibrary','id','{}'),('meetingAgendaRecords','id',array['warnings']),('clubs','number','{}')) as c(name,idfield,fields)
 cross join lateral jsonb_array_elements(prev->name) src
 left join lateral jsonb_array_elements(body->name) dst on src->>idfield=dst->>idfield
 group by name) z),
 'attendance_differences',(select count(*) from jsonb_array_elements(prev->'tlis') src
 join jsonb_array_elements(body->'tlis') dst on src->>'id'=dst->>'id'
 where coalesce(src->'officerAttendance','{}') is distinct from dst->'officerAttendance'),
 'rows',amt,'mode_changes',modes,'remaining_views',n,'different',delta)::text,true);
end $ac$;
select current_setting('hdg.outcome');
rollback;
""", sep='\n')
