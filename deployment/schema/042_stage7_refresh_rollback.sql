-- Rehearsal data is always rolled back with its transaction. Never delete accepted edits.
begin;
drop function if exists hdg_sync_private.stage7_refresh(bigint);
commit;
