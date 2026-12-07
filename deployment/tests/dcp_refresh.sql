-- Test-project only, after 028. All fixture edits and the schedule roll back.
begin;
do $$ declare saved jsonb; rejected boolean; begin
 select report into strict saved from hdg_dcp_private.latest where id;
 update hdg_dcp_private.latest set report=jsonb_set(report,'{date}','"2099-01-01"');
 begin perform hdg_dcp_private.refresh(); exception when raise_exception then
   rejected:=sqlerrm='Older or incomplete DCP report'; end;
 if rejected is distinct from true or (select report->>'date' from hdg_dcp_private.latest)<>'2099-01-01' then
  raise exception 'Stale source replaced a newer report'; end if;
 update hdg_dcp_private.latest set report=jsonb_set(saved,'{clubs,99999999}','{}');
 rejected:=false;
 begin perform hdg_dcp_private.refresh(); exception when raise_exception then
   rejected:=sqlerrm='Older or incomplete DCP report'; end;
 if rejected is distinct from true or not (select report->'clubs' ? '99999999' from hdg_dcp_private.latest) then
  raise exception 'Incomplete coverage replaced saved report'; end if;
end $$;
select cron.schedule('hdg-dcp-daily','0 10 * * *','select hdg_dcp_private.refresh()');
do $$ begin
 if (select count(*) from cron.job where jobname='hdg-dcp-daily' and active and schedule='0 10 * * *')<>1
 then raise exception 'Unexpected daily schedule'; end if;
end $$;
rollback;
