-- Run as the database scheduler owner. Only the aggregate reader is exposed.
begin;
create schema hdg_dcp_private;
revoke all on schema hdg_dcp_private from public, anon, authenticated, service_role;
create extension if not exists http with schema hdg_dcp_private;
do $$ begin
 if not exists(select from pg_extension e join pg_namespace n on n.oid=e.extnamespace
               where e.extname='http' and n.nspname='hdg_dcp_private') then
   raise exception 'Review existing HTTP extension placement';
 end if;
end $$;
create table hdg_dcp_private.latest(id boolean primary key check(id), report jsonb not null);

create function hdg_dcp_private.parse_report(page text) returns jsonb
language plpgsql set search_path=pg_catalog,pg_temp as $$
declare
 areas text[]; club text[]; cell text[]; cells text[]; vals integer[]; club_id text;
 clubs jsonb:='{}'; targets integer[]:=array[4,2,2,2,1,1,4,4,4,4,1,1];
 selected text[]; report_date date; period text; year_label text; district text;
 earned integer; area_count integer;
begin
 for selected in select regexp_matches(page,'<select[^>]*?id="[^"]*ddl(Districts|AsOf|Month|ProgramYear)"[^>]*>(.*?)</select>','gs') loop
   selected[2]:=substring(selected[2] from '<option[^>]*selected="selected"[^>]*>([^<]+)');
   case selected[1]
    when 'Districts' then district:=selected[2];
    when 'ProgramYear' then year_label:=selected[2];
    when 'Month' then period:=to_char(to_date(selected[2],'Mon'),'FMMonth');
    when 'AsOf' then report_date:=to_date(substring(selected[2] from '^As of ([0-9]{1,2}-[A-Za-z]{3}-[0-9]{4})$'),'DD-Mon-YYYY');
   end case;
 end loop;
 if year_label is distinct from '2026-2027' or district is distinct from 'District 87'
    or report_date is null or period is null then raise exception 'Unrecognized DCP reporting period'; end if;
 for areas in select regexp_matches(page,'<tbody id=''divisionG_area([0-9]+?)_clubs''[^>]*>(.*?)</tbody>','gs') loop
  area_count:=0;
  for club in select regexp_matches(areas[2],'<tr [^>]*?ClubReport.aspx\?id=([0-9]{1,8})[^>]*>(.*?)</tr>','gs') loop
   club_id:=lpad(club[1],8,'0');
   cells:='{}';
   for cell in select regexp_matches(club[2],'<t[dh][^>]*?>(.*?)</t[dh]>','gs') loop
    cells:=array_append(cells,btrim(regexp_replace(cell[1],'<[^>]*>','','g')));
   end loop;
   if cardinality(cells)<>18 or left(cells[1],8)<>club_id or clubs ? club_id then raise exception 'Unexpected DCP club row'; end if;
   vals:=cells[3:18]::integer[];
   earned:=0;
   for i in 1..8 loop if vals[4+i]>=targets[i] then earned:=earned+1; end if; end loop;
   earned:=earned+(vals[13]>=4 and vals[14]>=4)::integer+(vals[15]>=1 and vals[16]>=1)::integer;
   if least(vals[1],vals[2])<0 or 0>any(vals[5:16]) or vals[2]-vals[1]<>vals[3] or earned<>vals[4] then
    raise exception 'DCP counts do not reconcile';
   end if;
   clubs:=clubs||jsonb_build_object(club_id,jsonb_build_object('members',vals[2],'growth',vals[3],'goals',earned,'progress',vals[5:16]));
   area_count:=area_count+1;
  end loop;
  if area_count=0 then raise exception 'Empty DCP area'; end if;
 end loop;
 if clubs='{}'::jsonb then raise exception 'Missing Division G report'; end if;
 return jsonb_build_object('year',year_label,'date',report_date,'month',period,'clubs',clubs);
end $$;

create function hdg_dcp_private.refresh() returns void language plpgsql
set search_path=pg_catalog,pg_temp as $$
declare response hdg_dcp_private.http_response; candidate jsonb; previous jsonb;
begin
 lock table hdg_dcp_private.latest in exclusive mode;
 perform set_config('http.curlopt_timeout_ms','20000',true);
 response:=hdg_dcp_private.http_get('https://dashboards.toastmasters.org/Club.aspx?id=87');
 if response.status<>200 then raise exception 'DCP source HTTP %',response.status; end if;
 candidate:=hdg_dcp_private.parse_report(response.content);
 select report into previous from hdg_dcp_private.latest where id;
 if candidate->>'date'<previous->>'date' or exists(select from jsonb_object_keys(previous->'clubs') k where not (candidate->'clubs' ? k))
 then raise exception 'Older or incomplete DCP report'; end if;
 insert into hdg_dcp_private.latest values(true,candidate)
 on conflict(id) do update set report=excluded.report where latest.report<>excluded.report;
end $$;

create function public.hdg_dcp_report() returns jsonb language sql stable security definer
set search_path=pg_catalog,pg_temp as $$ select report from hdg_dcp_private.latest where id and public.hdg_access_mode() in ('leader','member') $$;
revoke all on function public.hdg_dcp_report() from public, anon, authenticated, service_role;
grant execute on function public.hdg_dcp_report() to authenticated;
revoke all on all functions in schema hdg_dcp_private from public, anon, authenticated, service_role;
revoke all on all tables in schema hdg_dcp_private from public, anon, authenticated, service_role;
commit;
