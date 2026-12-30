-- 033: a fifth private kind, `tasknote`, for "Remind me later" and notes on dashboard tasks.
-- Fields: task_id (the dashboard task's id, text), snooze_until (YYYY-MM-DD), note (16384 bytes at most).
-- Private like the other kinds of 030: only the signed-in owner of the item reads or writes it.
-- Undo: 033_task_notes_rollback.sql. Apply as the migration administrator, test project first.
begin;
alter table public.hdg_personal_workspace_items drop constraint hdg_personal_workspace_items_kind_check;
alter table public.hdg_personal_workspace_items add constraint hdg_personal_workspace_items_kind_check
 check (kind in ('project','meeting','action','update','tasknote'));

create or replace function hdg_personal_workspace_private.check_fields(item_kind text, fields jsonb)
returns void language plpgsql set search_path = '' as $$
declare
 field record;
 allowed text[];
begin
 allowed := case item_kind
 when 'project' then array['name','status','priority','due','goal','progressMode','progress','created']
 when 'meeting' then array['project_id','next_id','title','date','start','end','tz','location','attendees','agenda','notes','decisions','status','repeat','created']
 when 'action' then array['project_id','meeting_id','text','owner','due','done','doneAt','created']
 when 'update' then array['project_id','date','text']
 when 'tasknote' then array['task_id','snooze_until','note','created']
 end;
 if allowed is null or jsonb_typeof(fields) is distinct from 'object' then
   raise exception 'Invalid workspace fields' using errcode = '22023';
 end if;
 for field in select key, value from jsonb_each(fields) loop
   if not (field.key = any(allowed)) then
     raise exception 'Unknown workspace field' using errcode = '22023';
   end if;
   if field.value = 'null'::jsonb then continue; end if;
   if field.key = 'progress' then
     if jsonb_typeof(field.value) <> 'number' or (field.value::text)::numeric not between 0 and 100 then
       raise exception 'Invalid project progress' using errcode = '22023';
     end if;
   elsif field.key = 'done' then
     if jsonb_typeof(field.value) <> 'boolean' then
       raise exception 'Invalid action status' using errcode = '22023';
     end if;
   elsif field.key = 'snooze_until' and (jsonb_typeof(field.value) <> 'string'
      or (field.value #>> '{}') !~ '^\d{4}-\d{2}-\d{2}$') then
     raise exception 'Invalid snooze date' using errcode = '22023';
   elsif jsonb_typeof(field.value) <> 'string'
      or (field.key = 'task_id' and char_length(field.value #>> '{}') > 256)
      or (field.key in ('name','title') and char_length(field.value #>> '{}') > 256)
      or octet_length(field.value #>> '{}') >
         (case when field.key in ('goal','attendees','agenda','notes','decisions','text','note') then 16384 else 1024 end) then
     raise exception 'Invalid workspace text' using errcode = '22023';
   end if;
 end loop;
end $$;
notify pgrst, 'reload schema';
commit;
