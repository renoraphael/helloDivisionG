-- Undo 035. Fields copied from the shared record are still there. Fields saved by leaders after the
-- copy are kept first in hdg_sync_private.rollback_035_kept (server side only); the edit history
-- also keeps every change.
begin;
create table if not exists hdg_sync_private.rollback_035_kept (
 id bigint generated always as identity primary key, row_data jsonb not null, kept_at timestamptz not null default clock_timestamp());
alter table hdg_sync_private.rollback_035_kept enable row level security;
revoke all on hdg_sync_private.rollback_035_kept from public, anon, authenticated, service_role;
insert into hdg_sync_private.rollback_035_kept(row_data)
 select to_jsonb(f) from public.hdg_club_leader_fields f where updated_by is not null;
drop function if exists hdg_sync_private.compare_stage4(text,int,jsonb);
drop function if exists hdg_sync_private.copy_stage4(text,int,jsonb);
drop function if exists hdg_sync_private.stage4_expected(text,int,jsonb);
drop function if exists public.hdg_save_club_leader_fields(text,int,jsonb,timestamptz);
drop table if exists public.hdg_club_leader_fields;
drop function if exists hdg_sync_private.club_field_readable(text,int,text);
drop function if exists hdg_sync_private.club_leader_scope(text,int,boolean);
notify pgrst, 'reload schema';
commit;
