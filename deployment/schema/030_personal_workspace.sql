-- 030: private Projects for approved hosted leaders. Apply as the migration administrator.
-- The NOLOGIN writer owns the save function only. It has no table ownership or RLS bypass.
do $$
begin
 if not exists (select 1 from pg_roles where rolname = 'hdg_personal_workspace_writer') then
   create role hdg_personal_workspace_writer nologin noinherit nobypassrls;
 end if;
 if not exists (select 1 from pg_roles where rolname = current_user and rolsuper) then
   -- Only the migration administrator inherits writer rights so it can reapply and undo this DDL.
   if current_setting('server_version_num')::int >= 160000 then
     execute format('grant hdg_personal_workspace_writer to %I with inherit true, set true', current_user);
   else
     execute format('grant hdg_personal_workspace_writer to %I with admin option', current_user);
   end if;
 end if;
 if exists (select 1 from pg_roles where rolname = 'hdg_personal_workspace_writer'
            and (rolcanlogin or rolinherit or rolbypassrls or rolsuper or rolcreaterole or rolcreatedb or rolreplication))
    or exists (select 1 from pg_auth_members m join pg_roles r on m.roleid = r.oid or m.member = r.oid
               where r.rolname = 'hdg_personal_workspace_writer'
                 and (m.roleid <> r.oid or m.member <> (select oid from pg_roles where rolname = current_user))) then
   raise exception 'Unexpected personal workspace writer privileges';
 end if;
end $$;

create schema if not exists hdg_personal_workspace_private;
revoke all on schema hdg_personal_workspace_private from public, anon, authenticated, service_role;
grant usage on schema public, hdg_personal_workspace_private to hdg_personal_workspace_writer;
grant execute on function public.hdg_access_mode() to hdg_personal_workspace_writer;

-- The writer does not need USAGE on the Supabase-managed auth schema.
create or replace function hdg_personal_workspace_private.actor()
returns uuid language sql stable security definer set search_path = '' as $$
 select auth.uid()
$$;
revoke all on function hdg_personal_workspace_private.actor() from public, anon, authenticated, service_role;
grant execute on function hdg_personal_workspace_private.actor() to hdg_personal_workspace_writer;

create table if not exists public.hdg_personal_workspace_items (
 user_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null,
 kind text not null check (kind in ('project','meeting','action','update')),
 project_id uuid,
 meeting_id uuid,
 next_id uuid,
 data jsonb not null,
 version bigint not null default 1 check (version > 0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 deleted_at timestamptz,
 primary key (user_id, id),
 foreign key (user_id, project_id) references public.hdg_personal_workspace_items(user_id, id) deferrable initially deferred,
 foreign key (user_id, meeting_id) references public.hdg_personal_workspace_items(user_id, id) deferrable initially deferred,
 foreign key (user_id, next_id) references public.hdg_personal_workspace_items(user_id, id) deferrable initially deferred,
 check (project_id is null or kind in ('meeting','action','update')),
 check (meeting_id is null or kind = 'action'),
 check (next_id is null or (kind = 'meeting' and next_id <> id)),
 check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 65536)
);
create index if not exists hdg_pw_kind on public.hdg_personal_workspace_items(user_id,kind,updated_at);
create index if not exists hdg_pw_project on public.hdg_personal_workspace_items(user_id,project_id) where project_id is not null;
create index if not exists hdg_pw_meeting on public.hdg_personal_workspace_items(user_id,meeting_id) where meeting_id is not null;
create index if not exists hdg_pw_next on public.hdg_personal_workspace_items(user_id,next_id) where next_id is not null;

create table if not exists hdg_personal_workspace_private.receipts (
 user_id uuid not null references auth.users(id) on delete cascade,
 request_id uuid not null,
 digest bytea not null,
 result jsonb not null,
 attempted jsonb,
 is_import boolean not null,
 created_at timestamptz not null default now(),
 primary key (user_id, request_id)
);
create unique index if not exists hdg_pw_single_import
 on hdg_personal_workspace_private.receipts(user_id) where is_import;

alter table public.hdg_personal_workspace_items enable row level security;
alter table public.hdg_personal_workspace_items force row level security;
alter table hdg_personal_workspace_private.receipts enable row level security;
alter table hdg_personal_workspace_private.receipts force row level security;

revoke all on public.hdg_personal_workspace_items, hdg_personal_workspace_private.receipts
 from public, anon, authenticated, service_role, hdg_personal_workspace_writer;
grant select on public.hdg_personal_workspace_items to authenticated;
grant select, delete on public.hdg_personal_workspace_items to hdg_personal_workspace_writer;
grant insert (user_id,id,kind,project_id,meeting_id,next_id,data) on public.hdg_personal_workspace_items to hdg_personal_workspace_writer;
grant update (project_id,meeting_id,next_id,data,version,updated_at,deleted_at)
 on public.hdg_personal_workspace_items to hdg_personal_workspace_writer;
grant select, insert on hdg_personal_workspace_private.receipts to hdg_personal_workspace_writer;
grant update (attempted) on hdg_personal_workspace_private.receipts to hdg_personal_workspace_writer;

drop policy if exists hdg_pw_read on public.hdg_personal_workspace_items;
create policy hdg_pw_read on public.hdg_personal_workspace_items for select to authenticated
 using (user_id = (select auth.uid()) and (select public.hdg_access_mode()) = 'leader' and deleted_at is null);
drop policy if exists hdg_pw_write on public.hdg_personal_workspace_items;
create policy hdg_pw_write on public.hdg_personal_workspace_items for all to hdg_personal_workspace_writer
 using (user_id = (select hdg_personal_workspace_private.actor()) and (select public.hdg_access_mode()) = 'leader')
 with check (user_id = (select hdg_personal_workspace_private.actor()) and (select public.hdg_access_mode()) = 'leader');
drop policy if exists hdg_pw_receipts on hdg_personal_workspace_private.receipts;
create policy hdg_pw_receipts on hdg_personal_workspace_private.receipts for all to hdg_personal_workspace_writer
 using (user_id = (select hdg_personal_workspace_private.actor()) and (select public.hdg_access_mode()) = 'leader')
 with check (user_id = (select hdg_personal_workspace_private.actor()) and (select public.hdg_access_mode()) = 'leader');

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
revoke all on function hdg_personal_workspace_private.check_fields(text,jsonb) from public, anon, authenticated, service_role;
grant execute on function hdg_personal_workspace_private.check_fields(text,jsonb) to hdg_personal_workspace_writer;

-- A single call loads all live rows without depending on the PostgREST row cap.
create or replace function public.hdg_load_personal_workspace()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := hdg_personal_workspace_private.actor();
begin
 if actor is null or public.hdg_access_mode() is distinct from 'leader' then
   raise exception 'Leader approval required' using errcode = '42501';
 end if;
 return jsonb_build_object(
   'items', (select coalesce(jsonb_agg(to_jsonb(i) - 'user_id' - 'deleted_at' order by i.id), '[]')
             from public.hdg_personal_workspace_items i where i.user_id = actor and i.deleted_at is null),
   'imported', exists (select 1 from hdg_personal_workspace_private.receipts where user_id = actor and is_import),
   'recovery', (select coalesce(jsonb_agg(jsonb_build_object('request_id',request_id,'changes',attempted,'at',created_at)
                                        order by created_at desc), '[]')
                from (select request_id,attempted,created_at from hdg_personal_workspace_private.receipts
                      where user_id = actor and attempted is not null and created_at >= now() - interval '30 days'
                      order by created_at desc limit 20) r));
end $$;

-- Each change carries {id, kind, version, patch, base, delete?}. Version 0 creates a UUID.
-- Nonempty batches are atomic, including recurring meetings and one-time backup import.
create or replace function public.hdg_save_personal_workspace(p_request_id uuid, p_changes jsonb, p_import boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 actor uuid := hdg_personal_workspace_private.actor();
 entry jsonb;
 item_id uuid;
 item_kind text;
 expected bigint;
 patch jsonb;
 base jsonb;
 deleting boolean;
 prior public.hdg_personal_workspace_items;
 fields jsonb;
 payload jsonb;
 digest bytea;
 receipt hdg_personal_workspace_private.receipts;
 outcome jsonb;
 seen uuid[] := '{}';
 stamp timestamptz;
begin
 if actor is null or public.hdg_access_mode() is distinct from 'leader' then
   raise exception 'Leader approval required' using errcode = '42501';
 end if;
 if p_request_id is null or p_import is null or jsonb_typeof(p_changes) is distinct from 'array' then
   raise exception 'Invalid workspace save' using errcode = '22023';
 end if;
 if jsonb_array_length(p_changes) not between 1 and (case when p_import then 2000 else 100 end)
    or octet_length(p_changes::text) > (case when p_import then 9437184 else 262144 end) then
   raise exception 'Workspace save is too large' using errcode = '22023';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('hdg-personal-workspace:' || actor::text, 0));
 stamp := clock_timestamp();
 digest := sha256(convert_to(jsonb_build_array(p_import, p_changes)::text, 'UTF8'));
 select * into receipt from hdg_personal_workspace_private.receipts
  where user_id = actor and request_id = p_request_id;
 if found then
   if receipt.digest <> digest then
     raise exception 'Workspace request reused with different content' using errcode = '22023';
   end if;
   return receipt.result;
 end if;
 if p_import and exists (select 1 from hdg_personal_workspace_private.receipts where user_id = actor and is_import) then
   raise exception 'Workspace backup already imported' using errcode = '22023';
 end if;
 -- Retain compact receipts for the life of the account so a very late retry
 -- cannot recreate an item after its tombstone has expired.
 update hdg_personal_workspace_private.receipts set attempted = null
  where user_id = actor and attempted is not null and created_at < stamp - interval '30 days';
 delete from public.hdg_personal_workspace_items
  where user_id = actor and deleted_at < stamp - interval '30 days';

 begin
   for entry in select value from jsonb_array_elements(p_changes) loop
     if jsonb_typeof(entry) <> 'object' or entry - array['id','kind','version','patch','base','delete'] <> '{}'::jsonb
        or jsonb_typeof(entry->'version') is distinct from 'number'
        or (entry ? 'delete' and jsonb_typeof(entry->'delete') is distinct from 'boolean') then
       raise exception 'Invalid workspace change' using errcode = '22023';
     end if;
     item_id := (entry->>'id')::uuid;
     item_kind := entry->>'kind';
     expected := (entry->>'version')::bigint;
     patch := entry->'patch';
     base := entry->'base';
     deleting := coalesce((entry->>'delete')::boolean, false);
     perform hdg_personal_workspace_private.check_fields(item_kind, patch);
     perform hdg_personal_workspace_private.check_fields(item_kind, base);
     if item_id is null or item_id = any(seen) or expected < 0
        or (p_import and expected <> 0)
        or (deleting and (expected = 0 or patch <> '{}'::jsonb or base <> '{}'::jsonb))
        or (not deleting and patch = '{}'::jsonb)
        or (expected = 0 and base <> '{}'::jsonb)
        or (expected > 0 and not deleting and
            (base - array(select jsonb_object_keys(patch)) <> '{}'::jsonb
             or patch - array(select jsonb_object_keys(base)) <> '{}'::jsonb)) then
       raise exception 'Invalid workspace change' using errcode = '22023';
     end if;
     seen := array_append(seen,item_id);
     select * into prior from public.hdg_personal_workspace_items where user_id = actor and id = item_id;
     if expected = 0 then
       if found then raise sqlstate 'P0301'; end if;
     elsif not found or prior.deleted_at is not null or prior.kind <> item_kind or expected > prior.version then
       raise sqlstate 'P0301';
     end if;
     fields := coalesce(prior.data, '{}') || jsonb_build_object(
       'project_id',prior.project_id,'meeting_id',prior.meeting_id,'next_id',prior.next_id);
     if expected <> 0 and (
       (deleting and expected <> prior.version) or exists (select 1 from jsonb_each(base) f
         where f.value <> coalesce(fields->f.key, 'null'::jsonb))
     ) then
       raise sqlstate 'P0301';
     end if;
     if deleting then
       -- Clear deleted content. Project deletion keeps meetings/actions and deletes progress updates.
       -- Meeting deletion deletes its actions and unlinks preceding recurring meetings.
       update public.hdg_personal_workspace_items
       set project_id = null, meeting_id = null, next_id = null, data = '{}',
           deleted_at = stamp, updated_at = stamp, version = version + 1
       where user_id = actor and deleted_at is null
         and (id = item_id or (kind = 'update' and project_id = item_id) or meeting_id = item_id);
       update public.hdg_personal_workspace_items
       set project_id = case when project_id = item_id then null else project_id end,
           next_id = case when next_id = item_id then null else next_id end,
           updated_at = stamp, version = version + 1
       where user_id = actor and deleted_at is null and (project_id = item_id or next_id = item_id);
     else
       fields := fields || patch;
       payload := jsonb_strip_nulls(fields - array['project_id','meeting_id','next_id']);
       if expected = 0 then
         insert into public.hdg_personal_workspace_items(user_id,id,kind,data,project_id,meeting_id,next_id)
         values (actor,item_id,item_kind,payload,(fields->>'project_id')::uuid,(fields->>'meeting_id')::uuid,(fields->>'next_id')::uuid);
       else
         update public.hdg_personal_workspace_items
         set data = payload, project_id = (fields->>'project_id')::uuid, meeting_id = (fields->>'meeting_id')::uuid,
             next_id = (fields->>'next_id')::uuid, updated_at = stamp, version = version + 1
         where user_id = actor and id = item_id;
       end if;
     end if;
   end loop;
   if exists (
     select 1 from public.hdg_personal_workspace_items i
     left join public.hdg_personal_workspace_items p on p.user_id = i.user_id and p.id = i.project_id
       and p.kind = 'project' and p.deleted_at is null
     left join public.hdg_personal_workspace_items m on m.user_id = i.user_id and m.id = i.meeting_id
       and m.kind = 'meeting' and m.deleted_at is null
     left join public.hdg_personal_workspace_items n on n.user_id = i.user_id and n.id = i.next_id
       and n.kind = 'meeting' and n.deleted_at is null
     where i.user_id = actor and i.deleted_at is null and
       ((i.project_id is not null and p.id is null) or (i.meeting_id is not null and m.id is null)
        or (i.next_id is not null and n.id is null) or (i.kind = 'update' and i.project_id is null))
   ) then
     raise exception 'Workspace link must refer to a live item of the expected kind' using errcode = '22023';
   end if;
   if exists (select 1 from public.hdg_personal_workspace_items where user_id = actor and deleted_at is null
              having count(*) > 2000 or sum(octet_length(data::text)) > 8388608) then
     raise exception 'Workspace limit exceeded' using errcode = '22023';
   end if;
   outcome := '{"status":"saved"}';
 exception when sqlstate 'P0301' then
   -- Roll the whole batch back before saving the conflict receipt.
   outcome := '{"status":"conflict"}';
 end;

 insert into hdg_personal_workspace_private.receipts(user_id,request_id,digest,result,attempted,is_import,created_at)
 values (actor,p_request_id,digest,outcome,
   case when not p_import and outcome->>'status' = 'conflict' then p_changes end,
   p_import and outcome->>'status' = 'saved', stamp);
 -- Bound the private recovery copies independently of the compact retry receipts.
 update hdg_personal_workspace_private.receipts set attempted = null
 where user_id = actor and request_id in (
   select request_id from hdg_personal_workspace_private.receipts where user_id = actor and attempted is not null
   order by created_at desc, request_id offset 20
 );
 return outcome;
end $$;

grant create on schema public to hdg_personal_workspace_writer;
alter function public.hdg_load_personal_workspace() owner to hdg_personal_workspace_writer;
alter function public.hdg_save_personal_workspace(uuid,jsonb,boolean) owner to hdg_personal_workspace_writer;
revoke create on schema public from hdg_personal_workspace_writer;
revoke all on function public.hdg_load_personal_workspace(), public.hdg_save_personal_workspace(uuid,jsonb,boolean)
 from public, anon, authenticated, service_role;
grant execute on function public.hdg_load_personal_workspace(), public.hdg_save_personal_workspace(uuid,jsonb,boolean)
 to authenticated;
-- Supabase already provisions pg_cron for 020. Keep the same migration-admin
-- scheduler boundary. Fresh fixtures without pg_cron still prune on owner writes.
do $$
begin
 if exists (select 1 from pg_extension where extname = 'pg_cron') then
   if has_schema_privilege('anon','cron','USAGE') or has_schema_privilege('authenticated','cron','USAGE') then
     raise exception 'HDG cron namespace must be private';
   end if;
   if not exists (select 1 from pg_roles where rolname = current_user and (rolsuper or rolbypassrls)) then
     raise exception 'Run the workspace retention setup as the database scheduler administrator';
   end if;
   perform cron.schedule('hdg-personal-workspace-retention','40 18 * * *',$job$
     delete from public.hdg_personal_workspace_items where deleted_at < now() - interval '30 days';
     update hdg_personal_workspace_private.receipts set attempted = null
       where attempted is not null and created_at < now() - interval '30 days';
   $job$);
 end if;
end $$;
notify pgrst, 'reload schema';
