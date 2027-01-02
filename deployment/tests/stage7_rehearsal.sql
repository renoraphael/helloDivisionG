-- Administrator only. Run in one transaction after 040, before switching clients.
-- Explicit rollback keeps this a rehearsal even when all comparisons pass.
begin isolation level repeatable read;
set local lock_timeout = '3s';
set local statement_timeout = '45s';
do $rehearsal$
declare
 source public.hdg_sync_state%rowtype;
 sections jsonb;
 report jsonb;
 copied jsonb;
begin
 select * into strict source from public.hdg_sync_state where division_code='G';
 if jsonb_typeof(source.payload->'database') is distinct from 'object'
    or jsonb_typeof(source.payload->'settings') is distinct from 'object'
    or (source.payload->'database') ? 'sharedSettings'
    or source.payload - array['database','settings','updated'] <> '{}'::jsonb then
   raise exception 'Unexpected source shape';
 end if;
 sections := (source.payload->'database') || jsonb_build_object('sharedSettings',source.payload->'settings');
 if exists(select from jsonb_object_keys(sections) k where k !~ '^[A-Za-z][A-Za-z0-9_]{0,63}$') then
   raise exception 'Unmapped section name';
 end if;
 copied := hdg_sync_private.copy_stage7_sections('G',sections);
 report := hdg_sync_private.compare_stage7_sections('G',sections);
 if report->'equal' is distinct from report->'sections' or report->'only_in_tables' <> '[]'
    or hdg_sync_private.section_value('G','sharedSettings') is distinct from source.payload->'settings' then
   raise exception 'Section or settings mismatch';
 end if;
 if (hdg_sync_private.copy_stage7_sections('G',sections)->>'items_added_or_changed')::int <> 0 then
   raise exception 'Repeat copy changed rows';
 end if;
 perform set_config('hdg.rehearsal',jsonb_build_object('revision',source.revision,
   'equal_sections',report->'equal','items',copied->'items',
   'settings',(select count(*) from jsonb_object_keys(source.payload->'settings')))::text,true);
end $rehearsal$;
select current_setting('hdg.rehearsal');
rollback;
