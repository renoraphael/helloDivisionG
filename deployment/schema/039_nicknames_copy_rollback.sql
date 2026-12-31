-- Undo 039. Puts back each nickname the copy changed, unless someone changed it again since.
begin;
update public.hdg_people p set nickname = b.nickname, updated_at = clock_timestamp()
 from hdg_sync_private.nicknames_before_039 b
 where p.id = b.person_id and p.nickname is not distinct from b.copied;
drop function if exists hdg_sync_private.copy_nicknames(jsonb);
drop table if exists hdg_sync_private.nicknames_before_039;
notify pgrst, 'reload schema';
commit;
