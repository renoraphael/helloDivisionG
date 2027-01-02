-- Run after synthetic setup. Rehearse inside one transaction, never set the real gate.
begin;
do $tests$
declare officer uuid; active_person uuid; director uuid; area uuid; council uuid;
begin
 select id into strict officer from auth.users where email='hdg-officer@example.com';
 select id into strict director from auth.users where email='hdg-dd-g@example.com';
 select id into strict area from auth.users where email='hdg-ad-g1@example.com';
 select id into strict council from auth.users where email='hdg-council-k@example.com';
 select id into strict active_person from public.hdg_people where email='hdg-officer@example.com';
 if not hdg_sync_private.privacy_account_active('{}',officer) then raise exception 'Missing legacy fixture'; end if;
 update hdg_sync_private.stage7_gate set mode='records';
 if hdg_sync_private.privacy_account_active('{}',officer)
    or not hdg_sync_private.privacy_account_active(array[active_person],officer)
    or not hdg_sync_private.privacy_legacy_pending(array[active_person],officer)
 then raise exception 'Active roster or historical review broken'; end if;
 perform set_config('request.jwt.claim.sub',officer::text,true);
 if public.hdg_access_mode() <> 'member' or hdg_sync_private.section_access('G') or hdg_sync_private.leads_club('9000002')
   or hdg_sync_private.can_edit_meeting('9000002') or not hdg_sync_private.can_edit_meeting('9000001')
 then raise exception 'Officer scope'; end if;
 set local role authenticated;
 if exists(select from public.hdg_sync_state) then raise exception 'Archive exposed'; end if;
 begin
  perform public.hdg_save_web_state(1,'{}',gen_random_uuid());
  raise exception 'Archive writable';
 exception when insufficient_privilege then null; end;
 begin
  update hdg_sync_private.stage7_gate set mode='legacy';
  raise exception 'Public mode change';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',area::text,true);
 if hdg_sync_private.section_access('G') or hdg_sync_private.leader_scope('G','G2',true)
    or not hdg_sync_private.leader_scope('G','G1',true)
 then raise exception 'Area scope'; end if;
 begin
  perform public.hdg_stage7_apply(gen_random_uuid(),'[{"type":"newEvent","kind":"tli_session","key":"outside","before":null,"value":{"round":"tli2","name":"Demo","id":"outside","date":"2026-12-03","areas":"G2"}}]');
  raise exception 'Cross-area creation';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',director::text,true);
 if not hdg_sync_private.section_access('G') or hdg_sync_private.section_access('K') then raise exception 'Director scope'; end if;
 perform public.hdg_save_division_section('G','testFlag','{"":true}','{}',null,'value');
 perform set_config('request.jwt.claim.sub',council::text,true);
 if not hdg_sync_private.section_access('K') or hdg_sync_private.section_access('G') then raise exception 'Council scope'; end if;
 begin
  perform public.hdg_save_division_section('K','testFlag','{"":true}','{}',null,'value');
  raise exception 'Council edit';
 exception when insufficient_privilege then null; end;
end $tests$;
rollback;
