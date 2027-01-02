-- Check of 040 on the synthetic test project only. Made-up data. Everything runs in one block that
-- always ends by raising an exception, so nothing it does is kept. Success reads
-- "STAGE7 CHECK PASSED: {...}"; any other message is a failure.
do $$
declare
 db1 jsonb := '{"sources":[{"id":"s1","name":"Alpha"},{"id":"s2","name":"Beta"}],
  "educationSeriesCatalogueV584":[{"t":"x"},{"t":"y"}], "meetingTools":{"timer":{"green":1},"theme":"dark"},
  "meta":{}, "makassarTakeoverV728":true, "schemaVersion":3, "createdAt":"2026-01-01",
  "leadershipDismissed":[{"name":"x"}], "reports":[{"id":"r1"}], "tasks":[]}';
 db2 jsonb := '{"sources":[{"id":"s3","name":"Gamma"},{"id":"s1","name":"Alpha 2"}],
  "educationSeriesCatalogueV584":[{"t":"x"},{"t":"y"}], "meetingTools":{"timer":{"green":2}},
  "meta":[1,2], "makassarTakeoverV728":true, "schemaVersion":3, "prospects":[{"id":"p1","club":"New"}],
  "leadershipDismissed":[{"name":"x"}], "reports":[{"id":"r1"}], "tasks":[]}';
 r jsonb; c jsonb; out jsonb := '{}'; leader uuid; member uuid; n int; v jsonb; t0 timestamptz;
 solo uuid; past uuid;
begin
 -- 1. First copy, then compare
 r := hdg_sync_private.copy_stage7_sections('G', db1);
 c := hdg_sync_private.compare_stage7_sections('G', db1);
 if (c->>'sections')::int <> 8 or (c->>'equal')::int <> 8 or c->'different' <> '[]' or c->'left_out' <> '["reports","tasks"]' then
  raise exception 'FAIL first copy: % %', r, c; end if;
 out := out || jsonb_build_object('first_copy', r);
 if (select shape from public.hdg_division_sections where division_code='G' and section='educationSeriesCatalogueV584') <> 'value'
    or (select shape from public.hdg_division_sections where division_code='G' and section='sources') <> 'list'
    or (select count(*) from public.hdg_division_section_items where division_code='G' and section='meta') <> 0 then
  raise exception 'FAIL shapes'; end if;
 -- 2. Same record again changes nothing
 r := hdg_sync_private.copy_stage7_sections('G', db1);
 if (r->>'items_added_or_changed')::int <> 0 or (r->>'items_removed')::int <> 0 then raise exception 'FAIL repeat: %', r; end if;
 -- 3. A changed record: removed, added, changed and reordered items; a new and a removed section; a shape change
 r := hdg_sync_private.copy_stage7_sections('G', db2);
 c := hdg_sync_private.compare_stage7_sections('G', db2);
 if (c->>'equal')::int <> (c->>'sections')::int or c->'only_in_tables' <> '[]' then raise exception 'FAIL changed copy: % %', r, c; end if;
 if hdg_sync_private.section_value('G','sources') <> db2->'sources' then raise exception 'FAIL list order'; end if;
 out := out || jsonb_build_object('second_copy', r);

 -- 4. Who reads: an approved leader yes, a member and a signed-out visitor no
 select user_id into strict leader from public.hdg_officer_access where division_code='G' and active and app_role='administrator';
 select user_id into member from hdg_community_private.beta_members
  where user_id not in (select user_id from public.hdg_officer_access where active) limit 1;
 perform set_config('request.jwt.claims', json_build_object('sub', leader, 'role', 'authenticated')::text, true);
 set local role authenticated;
 select count(*) into n from public.hdg_division_section_items;
 reset role;
 if n = 0 then raise exception 'FAIL leader reads nothing'; end if;
 out := out || jsonb_build_object('leader_reads_items', n);
 perform set_config('request.jwt.claims', json_build_object('sub', member, 'role', 'authenticated')::text, true);
 set local role authenticated;
 select count(*) + (select count(*) from public.hdg_division_sections) into n from public.hdg_division_section_items;
 reset role;
 if n <> 0 then raise exception 'FAIL member reads %', n; end if;
 perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
 set local role anon;
 begin
  select count(*) into n from public.hdg_division_section_items;
  raise exception 'FAIL anon could query';
 exception when insufficient_privilege then null;
 end;
 reset role;
 out := out || jsonb_build_object('member_reads', 0, 'signed_out_reads', 'refused');

 -- 5. Saves as the leader: add, change, late edit set aside, remove; the history keeps each change
 t0 := clock_timestamp();
 perform set_config('request.jwt.claims', json_build_object('sub', leader, 'role', 'authenticated')::text, true);
 set local role authenticated;
 v := public.hdg_save_division_section('G', 'sources', '{"s9":{"id":"s9","name":"Nine"}}', '{}', clock_timestamp());
 if v->'value'->2->>'id' <> 's9' or v->'late' <> '[]' then raise exception 'FAIL add: %', v; end if;
 v := public.hdg_save_division_section('G', 'sources', '{"s1":{"id":"s1","name":"Late"}}', '{}', timestamptz '2000-01-01');
 if v->'late' <> '["s1"]' or v->'value'->1->>'name' <> 'Alpha 2' then raise exception 'FAIL late: %', v; end if;
 v := public.hdg_save_division_section('G', 'sources', '{}', array['s9'], clock_timestamp());
 if jsonb_array_length(v->'value') <> 2 then raise exception 'FAIL remove: %', v; end if;
 v := public.hdg_save_division_section('G', 'newThing', '{"":{"a":1}}', '{}', null, 'value');
 if v->'value' <> '{"a":1}' then raise exception 'FAIL new section: %', v; end if;
 begin
  perform public.hdg_save_division_section('G', 'sources', '{"s5":{"id":"other"}}', '{}', clock_timestamp());
  raise exception 'FAIL bad list item accepted';
 exception when invalid_parameter_value then null;
 end;
 begin
  perform public.hdg_save_division_section('G', 'reports', '{"x":{"id":"x"}}', '{}', clock_timestamp(), 'list');
  raise exception 'FAIL excluded section accepted';
 exception when invalid_parameter_value then null;
 end;
 r := public.hdg_changes_since(t0 - interval '1 second');
 reset role;
 if jsonb_array_length(r->'rows'->'hdg_division_section_items') < 1
    or not exists(select 1 from jsonb_array_elements(r->'removed') x where x->>'table'='hdg_division_section_items') then
  raise exception 'FAIL changes since: %', r; end if;
 if (select count(*) from hdg_sync_private.edit_history where table_name='hdg_division_section_items' and actor = leader) <> 3 then
  raise exception 'FAIL history: % rows, actors %', (select count(*) from hdg_sync_private.edit_history where table_name='hdg_division_section_items'),
   (select jsonb_agg(distinct coalesce(actor::text,'none')) from hdg_sync_private.edit_history where table_name='hdg_division_section_items'); end if;
 out := out || jsonb_build_object('leader_saves', 'ok', 'late_set_aside', 1, 'changes_since', 'ok');
 -- A member cannot save
 perform set_config('request.jwt.claims', json_build_object('sub', member, 'role', 'authenticated')::text, true);
 set local role authenticated;
 begin
  perform public.hdg_save_division_section('G', 'sources', '{"s7":{"id":"s7"}}', '{}', clock_timestamp());
  raise exception 'FAIL member saved';
 exception when insufficient_privilege then null;
 end;
 reset role;
 perform set_config('request.jwt.claims', '', true);
 out := out || jsonb_build_object('member_save', 'refused');

 -- 6. Team roles: a one-name member ("Solo -") and a past-division entry; an unknown kind is listed
 insert into public.hdg_people(name) values ('Solo Testname -') returning id into solo;
 insert into public.hdg_people(name) values ('Pat Pastperson') returning id into past;
 r := hdg_sync_private.copy_leader_roles('G', 2026, '{"areas":[],"leadershipTeams":[
   {"scopeType":"area","scope":"G1","role":"Area Secretary","name":"Solo Testname"},
   {"scopeType":"past-division","scope":"N","role":"Immediate Past Division N Director","name":"pat  pastperson"},
   {"scopeType":"club","scope":"1","role":"Something","name":"Nobody"}]}');
 if (r->>'added')::int <> 2 or jsonb_array_length(r->'not_copied') <> 1 then raise exception 'FAIL team roles: %', r; end if;
 if not exists(select 1 from public.hdg_roles where person_id=solo and role='area_team' and scope_type='area' and scope_code='G1' and title='Area Secretary')
    or not exists(select 1 from public.hdg_roles where person_id=past and role='division_team' and scope_type='division' and scope_code='G') then
  raise exception 'FAIL team role rows'; end if;
 r := hdg_sync_private.copy_leader_roles('G', 2026, '{"leadershipTeams":[{"scopeType":"area","scope":"G1","role":"Area Secretary","name":"Solo Testname"}]}');
 if (r->>'already_there')::int <> 1 then raise exception 'FAIL team roles repeat: %', r; end if;
 out := out || jsonb_build_object('team_roles', 'ok');

 raise exception 'STAGE7 CHECK PASSED: %', out;
end $$;
