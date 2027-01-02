-- Synthetic test only. Require a fixture, run after setup_test_project.py.
begin;
update public.hdg_sync_state set payload=jsonb_set(payload,'{database}',(payload->'database')||
'{"tlis":[{"name":"Synthetic workshop","areas":"G1, G2","date":"2026-12-01","id":"synthetic1","officerAttendance":{"9000001|T0000003|tli2":true}}],"contests":[{"title":"Synthetic contest","level":"Division","date":"2026-12-02","id":"synthetic2"}]}'::jsonb) where division_code='G';
do $x$ declare rev bigint; r jsonb; begin
 select revision into strict rev from public.hdg_sync_state where division_code='G';
 r:=hdg_sync_private.stage7_refresh(rev);
 if (hdg_sync_private.stage7_refresh(rev)->>'changed')::int<>0 then raise exception 'Not idempotent'; end if;
 perform set_config('hdg.refresh',r::text,true);
end $x$;

select current_setting('hdg.refresh');
do $$
begin
 if not current_setting('hdg.refresh')::jsonb @> '{"sessions":1,"contests":1,"attendance":1,"changed":3}' then
  raise exception 'Unexpected synthetic counts';
 end if;
 update public.hdg_tli_attendance set present=false where session_id=extensions.uuid_generate_v5(
 '150488e6-47fb-4438-bb83-2b213ab609bd','tli_session:synthetic1');
 begin
  perform hdg_sync_private.stage7_refresh((select revision from public.hdg_sync_state where division_code='G'));
  raise exception 'Conflict ignored';
 exception when raise_exception then
  if sqlerrm <> 'Review conflicting attendance' then raise; end if;
 end;
end $$;
rollback;
