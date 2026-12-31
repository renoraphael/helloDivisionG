-- Undo 038. Removes only the roles its copy added (source 'legacy', marked 31 Dec 2026), and the copy
-- function. The edit history keeps a before copy of every removed role (rule 12).
begin;
delete from public.hdg_roles
 where source = 'legacy' and source_at = timestamptz '2026-12-31 00:00:00+00'
   and role in ('area_director', 'division_council');
drop function if exists hdg_sync_private.copy_leader_roles(text,int,jsonb);
notify pgrst, 'reload schema';
commit;
