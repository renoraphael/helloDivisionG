-- Undo 036. Removes only the meetings the copy made that nobody has saved since (they are still in
-- the shared record). A copied meeting a leader saved afterwards stays in hdg_meetings.
begin;
delete from public.hdg_meetings h using hdg_sync_private.stage5_copied c
 where h.meeting_id=c.meeting_id and h.updated_by is null;
drop table if exists hdg_sync_private.stage5_copied;
drop function if exists hdg_sync_private.compare_stage5(text,jsonb);
drop function if exists hdg_sync_private.copy_stage5(text,jsonb);
drop function if exists hdg_sync_private.stage5_expected(text,jsonb);
notify pgrst, 'reload schema';
commit;
