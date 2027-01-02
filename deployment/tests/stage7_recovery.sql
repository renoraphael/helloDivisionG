-- Synthetic test only. Require a fixture, run after setup_test_project.py.
begin;
update public.hdg_sync_state set payload=jsonb_set(payload,'{database}',(payload->'database')||
'{"tlis":[{"name":"Synthetic workshop","round":"tli2","areas":"G1, G2","date":"2026-12-01","id":"synthetic1","officerAttendance":{"9000001|T0000003|tli2":true}}],"contests":[{"title":"Synthetic contest","level":"Division","date":"2026-12-02","id":"synthetic2"}]}'::jsonb) where division_code='G';
do $x$ declare rev bigint; r jsonb; begin
 select revision into strict rev from public.hdg_sync_state where division_code='G';
 r:=hdg_sync_private.stage7_refresh(rev);
 if (hdg_sync_private.stage7_refresh(rev)->>'changed')::int<>0 then raise exception 'Not idempotent'; end if;
 perform set_config('hdg.refresh',r::text,true);
end $x$;

do $$
declare actor uuid; member_id uuid; task_id uuid; req uuid:=gen_random_uuid(); ops jsonb; out1 jsonb;
 baseline jsonb; live jsonb; original jsonb; archive_revision bigint;
begin
 select id into strict actor from auth.users where email='hdg-admin@example.com';
 select id into strict member_id from auth.users where email='hdg-member@example.com';
 select payload,revision into strict original,archive_revision from public.hdg_sync_state where division_code='G';
 perform hdg_sync_private.copy_stage7_sections('G','{"sharedSettings":{"sample":0},"contestResults":{"club":{}}}');
 insert into public.hdg_agenda_templates(source_id,division_code,name,preview)
 values ('synthetic-preview','G','Demo','data:image/png;base64,AA==');
 update hdg_sync_private.stage7_gate set mode='records';
 perform set_config('request.jwt.claim.sub',actor::text,true);
 set local role authenticated;
 baseline:=public.hdg_stage7_state();
 if not (baseline#>'{payload,database,agendaTemplateLibrary}') @> '[{"id":"synthetic-preview","preview":"data:image/png;base64,AA=="}]'::jsonb
 then raise exception 'Template preview missing'; end if;
 if jsonb_array_length(baseline#>'{payload,database,clubs}')<>2 then raise exception 'Club count'; end if;
 task_id:=(public.hdg_save_personal_task(null,'G',2026,'G1','Demo','',null,false,null)#>>'{record,id}')::uuid;
 ops:=jsonb_build_array(
  '{"type":"section","section":"sharedSettings","key":"sample","before":0,"value":1}'::jsonb,
  '{"type":"attendance","key":"synthetic1","field":"9000001|t0000003|tli2","before":true,"value":false}'::jsonb,
  '{"type":"club","key":"9000001","field":"stage7Check","before":null,"value":1}'::jsonb,
  '{"type":"report","key":"test-report","before":null,"value":{"id":"test-report","type":"clubVisit","area":"G1","clubNumber":"9000001","date":"2026-12-02"}}'::jsonb,
  jsonb_build_object('type','task','key',task_id,'field','completed','before',false,'value',true));
 out1:=public.hdg_stage7_apply(req,ops);
 if out1 is distinct from '{"applied":5,"setAside":0}'::jsonb or public.hdg_stage7_apply(req,ops) is distinct from out1
 then raise exception 'Apply or retry'; end if;
 begin
  perform public.hdg_stage7_apply(req,ops-0); raise exception 'Bad retry accepted';
 exception when invalid_parameter_value then null; end;
 begin
  perform public.hdg_stage7_apply(gen_random_uuid(),'[{"type":"section","section":"sharedSettings","key":"sample","before":1,"value":2},{"type":"club","key":"9000003","field":"flag","before":null,"value":1}]');
  raise exception 'Cross-division write';
 exception when insufficient_privilege then null; end;
 out1:=public.hdg_stage7_apply(gen_random_uuid(),'[{"type":"section","section":"sharedSettings","key":"sample","before":0,"value":3}]');
 if out1->>'setAside'<>'1' then raise exception 'Late change lost'; end if;
 out1:=public.hdg_stage7_apply(gen_random_uuid(),jsonb_build_array(
  jsonb_build_object('type','task','key',task_id,'field','title','before','Earlier','value','Local')));
 if out1->>'setAside'<>'1' or not (public.hdg_export_my_data()->'pendingTaskEdits') @> '[{"value":"Local"}]'::jsonb
  or not exists(select from public.hdg_personal_tasks where id=task_id and title='Demo') then raise exception 'Private recovery'; end if;
 live:=public.hdg_stage7_state();
 if live#>>'{payload,settings,sample}' is distinct from '1'
  or live#>>'{payload,database,tlis,0,officerAttendance,9000001|t0000003|tli2}' is distinct from 'false'
  or live#>>'{payload,database,clubs,0,stage7Check}' is distinct from '1'
  or not (live#>'{payload,database,reports}') @> '[{"id":"test-report"}]'::jsonb
  or live->'revision'=baseline->'revision'
 then raise exception 'Read after save'; end if;
 perform set_config('request.jwt.claim.sub',member_id::text,true);
 if jsonb_array_length(public.hdg_export_my_data()->'membershipFields')<>1 or
    public.hdg_export_my_data()#>>'{membershipFields,0,club}' is distinct from '9000001'
 then raise exception 'Membership export'; end if;
 begin
  perform public.hdg_stage7_state(); raise exception 'Member read leader state';
 exception when insufficient_privilege then null; end;
 if public.hdg_export_my_data()->'pendingTaskEdits' is distinct from '[]'::jsonb then raise exception 'Private recovery leak'; end if;
 if exists(select from public.hdg_personal_tasks where id=task_id) then raise exception 'Task leak'; end if;
 reset role;
 update hdg_sync_private.stage7_gate set mode='recovery';
 if not exists(select from public.hdg_sync_state where division_code='G' and revision=archive_revision and payload=original)
 then raise exception 'Archive changed'; end if;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 set local role authenticated;
 if public.hdg_stage7_state()->'payload' is distinct from live->'payload'
    or not exists(select from public.hdg_personal_tasks where id=task_id and completed)
 then raise exception 'Recovery lost edits'; end if;
 begin
  perform public.hdg_stage7_apply(gen_random_uuid(),ops); raise exception 'Recovery allowed changes';
 exception when insufficient_privilege then null; end;
 if public.hdg_stage7_resume(req,ops) is distinct from '{"applied":5,"setAside":0}'::jsonb then raise exception 'Recovery retry failed'; end if;
 perform public.hdg_stage7_resume(gen_random_uuid(),'[{"type":"section","section":"sharedSettings","key":"sample","before":1,"value":4}]');
 if public.hdg_stage7_state()#>>'{payload,settings,sample}' is distinct from '4' then raise exception 'Recovery save'; end if;
 reset role;
 update hdg_sync_private.stage7_gate set mode='records';
 set local role authenticated;
 if public.hdg_stage7_state()#>>'{payload,settings,sample}' is distinct from '4' then raise exception 'Return lost recovery edit'; end if;
 perform public.hdg_stage7_apply(gen_random_uuid(),'[
 {"type":"newEvent","kind":"tli_session","key":"added","before":null,"value":{"round":"tli2","name":"Demo","id":"added","date":"2026-12-03","areas":"G1, G2"}},
 {"type":"attendance","key":"added","field":"9000001|t0000003|tli2","before":null,"value":true},
 {"type":"newEvent","kind":"contest","key":"added2","before":null,"value":{"title":"Demo","id":"added2","date":"2026-12-04","level":"Division"}}]');
 live:=public.hdg_stage7_state();
 if not (live#>'{payload,database,tlis}') @> '[{"id":"added","officerAttendance":{"9000001|t0000003|tli2":true}}]'::jsonb
  or not (live#>'{payload,database,contests}') @> '[{"id":"added2"}]'::jsonb then raise exception 'Event creation'; end if;
 reset role;
 if not exists(select from public.hdg_sync_state where division_code='G' and revision=archive_revision and payload=original)
 then raise exception 'Recovery wrote archive'; end if;
end $$;
rollback;
