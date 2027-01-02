-- Keep receipts for pending retries. No data or history is removed.
begin;
drop function public.hdg_stage7_apply(uuid,jsonb);
drop function public.hdg_stage7_resume(uuid,jsonb);
drop function hdg_sync_private.stage7_batch(uuid,jsonb,text);
commit;
