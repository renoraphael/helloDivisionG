-- Preserve the official CSP Y/N column in each daily club report.
begin;
create or replace function hdg_dcp_private.parse_report(page text) returns jsonb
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
   if cells[2] not in ('Y','N') or cardinality(cells)<>18 or left(cells[1],8)<>club_id or clubs ? club_id then raise exception 'Unexpected DCP club row'; end if;
   vals:=cells[3:18]::integer[];
   earned:=0;
   for i in 1..8 loop if vals[4+i]>=targets[i] then earned:=earned+1; end if; end loop;
   earned:=earned+(vals[13]>=4 and vals[14]>=4)::integer+(vals[15]>=1 and vals[16]>=1)::integer;
   if least(vals[1],vals[2])<0 or 0>any(vals[5:16]) or vals[2]-vals[1]<>vals[3] or earned<>vals[4] then
    raise exception 'DCP counts do not reconcile';
   end if;
   clubs:=clubs||jsonb_build_object(club_id,jsonb_build_object('cspSubmitted',cells[2]='Y','members',vals[2],'growth',vals[3],'goals',earned,'progress',vals[5:16]));
   area_count:=area_count+1;
  end loop;
  if area_count=0 then raise exception 'Empty DCP area'; end if;
 end loop;
 if clubs='{}'::jsonb then raise exception 'Missing Division G report'; end if;
 return jsonb_build_object('year',year_label,'date',report_date,'month',period,'clubs',clubs);
end $$;

select hdg_dcp_private.refresh();
commit;
