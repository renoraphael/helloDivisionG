-- Undo 033. Task notes are kept first in hdg_sync_private.rollback_033_kept (server side only).
begin;
create table if not exists hdg_sync_private.rollback_033_kept (
 id bigint generated always as identity primary key, row_data jsonb not null, kept_at timestamptz not null default clock_timestamp());
alter table hdg_sync_private.rollback_033_kept enable row level security;
revoke all on hdg_sync_private.rollback_033_kept from public, anon, authenticated, service_role;
insert into hdg_sync_private.rollback_033_kept(row_data)
 select to_jsonb(i) from public.hdg_personal_workspace_items i where kind = 'tasknote';
delete from public.hdg_personal_workspace_items where kind = 'tasknote';
alter table public.hdg_personal_workspace_items drop constraint hdg_personal_workspace_items_kind_check;
alter table public.hdg_personal_workspace_items add constraint hdg_personal_workspace_items_kind_check
 check (kind in ('project','meeting','action','update'));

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
   elsif jsonb_typeof(field.value) <> 'string'
      or (field.key in ('name','title') and char_length(field.value #>> '{}') > 256)
      or octet_length(field.value #>> '{}') >
         (case when field.key in ('goal','attendees','agenda','notes','decisions','text') then 16384 else 1024 end) then
     raise exception 'Invalid workspace text' using errcode = '22023';
   end if;
 end loop;
end $$;
notify pgrst, 'reload schema';
commit;
