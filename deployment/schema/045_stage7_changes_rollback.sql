-- Keep receipts for pending retries. No data or history is removed.
begin;
drop function public.hdg_stage7_apply(uuid,jsonb);
commit;
