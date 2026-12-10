-- Destructive schema rollback. Use for a dry run or with owner-approved data preservation.
-- A client rollback can instead keep the private data and 031 in place.
do $$
begin
 if exists (select 1 from pg_extension where extname = 'pg_cron') then
   perform cron.unschedule(jobid) from cron.job
    where jobname = 'hdg-personal-workspace-retention' and username = current_user;
 end if;
end $$;
drop function if exists public.hdg_save_personal_workspace(uuid,jsonb,boolean);
drop function if exists public.hdg_load_personal_workspace();
drop table if exists public.hdg_personal_workspace_items;
drop table if exists hdg_personal_workspace_private.receipts;
drop function if exists hdg_personal_workspace_private.check_fields(text,jsonb);
drop function if exists hdg_personal_workspace_private.actor();
drop schema if exists hdg_personal_workspace_private;
do $$
begin
 if exists (select 1 from pg_roles where rolname = 'hdg_personal_workspace_writer') then
   revoke usage on schema public from hdg_personal_workspace_writer;
   revoke execute on function public.hdg_access_mode() from hdg_personal_workspace_writer;
   drop role hdg_personal_workspace_writer;
 end if;
end $$;
notify pgrst, 'reload schema';
