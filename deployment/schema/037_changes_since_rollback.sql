-- Undo 037. Nothing is stored by these functions, so dropping them loses nothing.
begin;
drop function if exists public.hdg_changes_since(timestamptz);
drop function if exists hdg_sync_private.removed_since(timestamptz);
drop function if exists hdg_sync_private.meetings_changed_since(timestamptz);
notify pgrst, 'reload schema';
commit;
