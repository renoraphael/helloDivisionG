-- 034: database plan stage 3. Visit reports and agenda templates get their own records.
-- Apply as the migration administrator, test project first. Undo: 034_visit_reports_agenda_templates_rollback.sql.
-- The shared record (hdg_sync_state) is only read, never changed (DISTRICT_PLAN rule 31). Until the
-- switch (stage 7) the shared record stays a second way to read these reports and templates, so this
-- migration prepares the tables; it does not by itself make them confidential.
--
-- Visit reports: one row each in hdg_leader_records (022), kind 'visit_report'. Only the maintainer,
-- the district trio (District Director, PQD, CGD), the Division Director and that Area's Area Director
-- can read or write them (owner, 31 Dec 2026). Division council members and the other district roles,
-- who read other leader records, do not see visit reports.
-- Agenda templates: one row each in hdg_agenda_templates. Division templates: approved leaders of that
-- division. Club templates (rule 22, the owner names them): that club's officers, its approved Division
-- Director and the maintainer. Writes only through hdg_save_agenda_template.
begin;

-- 1. Visit reports in the leader records table -------------------------------------------------
alter table public.hdg_leader_records drop constraint hdg_leader_records_kind_check;
alter table public.hdg_leader_records add constraint hdg_leader_records_kind_check
 check (kind in ('tli_session','contest','club_performance','area_visit','visit_report'));
alter table public.hdg_leader_records drop constraint hdg_leader_records_check2;
alter table public.hdg_leader_records add constraint hdg_leader_records_check2
 check (kind not in ('club_performance','area_visit','visit_report') or (area_code is not null and club_number is not null));
-- The shared record's report id. Set only by the copy; saves never change it.
alter table public.hdg_leader_records add column source_id text;
create unique index hdg_leader_records_source on public.hdg_leader_records(division_code,kind,source_id)
 where source_id is not null;
-- Every change keeps a before and after copy (rule 12). History of this table is maintainer-only.
create trigger hdg_leader_records_history after insert or update or delete on public.hdg_leader_records
 for each row execute function hdg_sync_private.log_edit();

create function hdg_sync_private.visit_report_scope(p_division text, p_area text)
returns boolean language sql stable security definer set search_path to ''
as $$
 select auth.uid() is not null and p_area is not null and left(p_area,1)=p_division and (
  hdg_sync_private.is_maintainer()
  or exists(select 1 from hdg_sync_private.my_roles() r where
   r.role in ('district_director','pqd','cgd')
   or (r.role='division_director' and r.scope_code=p_division)
   or (r.role='area_director' and r.scope_code=p_area)))
$$;
revoke all on function hdg_sync_private.visit_report_scope(text,text) from public,anon;
grant execute on function hdg_sync_private.visit_report_scope(text,text) to authenticated;

drop policy hdg_leader_records_read on public.hdg_leader_records;
create policy hdg_leader_records_read on public.hdg_leader_records for select to authenticated
 using (case when kind='visit_report' then hdg_sync_private.visit_report_scope(division_code,area_code)
   when cardinality(area_codes)=0 then hdg_sync_private.leader_scope(division_code,area_code,false)
   else exists(select 1 from unnest(area_codes) a(code)
     where hdg_sync_private.leader_scope(division_code,a.code,false)) end);

-- The 022 save function, with the visit report scope checked before anything is read or returned.
create or replace function public.hdg_save_leader_record(p_kind text,p_id uuid,p_year int,p_division text,p_area text,p_club text,
 p_title text,p_date date,p_details jsonb,p_expected_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path to ''
as $$
declare old_row public.hdg_leader_records; saved public.hdg_leader_records;
begin
 if not hdg_sync_private.leader_scope(p_division,p_area,true)
    or (p_kind='visit_report' and not hdg_sync_private.visit_report_scope(p_division,p_area)) then
  raise exception 'Outside your leader edit scope' using errcode='42501';
 end if;
 if p_club is not null and (p_area is null or hdg_sync_private.club_area(p_club,p_year) is distinct from p_area) then
  raise exception 'Club does not belong to the approved area in this program year' using errcode='22023';
 end if;
 if p_id is null then
  insert into public.hdg_leader_records(kind,year_start,division_code,area_code,club_number,title,occurred_on,details,updated_by)
   values(p_kind,p_year,p_division,p_area,p_club,p_title,p_date,p_details,auth.uid()) returning * into saved;
 else
  select * into old_row from public.hdg_leader_records where id=p_id for update;
  if not found or not hdg_sync_private.leader_scope(old_row.division_code,old_row.area_code,true)
     or (old_row.kind='visit_report' and not hdg_sync_private.visit_report_scope(old_row.division_code,old_row.area_code)) then
   raise exception 'Outside your leader edit scope' using errcode='42501';
  end if;
  if (old_row.kind,old_row.year_start,old_row.division_code,old_row.area_code,old_row.club_number)
   is distinct from (p_kind,p_year,p_division,p_area,p_club) then
   raise exception 'An existing record keeps its original scope' using errcode='22023';
  end if;
  if old_row.updated_at is distinct from p_expected_at then
   return jsonb_build_object('applied',false,'record',to_jsonb(old_row));
  end if;
  update public.hdg_leader_records set title=p_title,occurred_on=p_date,details=p_details,
   updated_by=auth.uid(),updated_at=clock_timestamp() where id=p_id returning * into saved;
 end if;
 return jsonb_build_object('applied',true,'record',to_jsonb(saved));
end $$;
revoke execute on function public.hdg_save_leader_record(text,uuid,int,text,text,text,text,date,jsonb,timestamptz) from public,anon;
grant execute on function public.hdg_save_leader_record(text,uuid,int,text,text,text,text,date,jsonb,timestamptz) to authenticated;

-- Second line of defence for any other writer. Server-side copies (no signed-in user) pass.
create function hdg_sync_private.guard_visit_report() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
 if auth.uid() is not null and (
   (tg_op<>'DELETE' and new.kind='visit_report' and not hdg_sync_private.visit_report_scope(new.division_code,new.area_code))
   or (tg_op<>'INSERT' and old.kind='visit_report' and not hdg_sync_private.visit_report_scope(old.division_code,old.area_code))) then
  raise exception 'Outside your visit report scope' using errcode='42501';
 end if;
 return coalesce(new,old);
end $$;
revoke all on function hdg_sync_private.guard_visit_report() from public,anon,authenticated;
create trigger guard_visit_report before insert or update or delete on public.hdg_leader_records
 for each row execute function hdg_sync_private.guard_visit_report();

-- 2. Agenda templates --------------------------------------------------------------------------
do $$
begin
 if exists (select 1 from pg_roles where rolname = 'hdg_templates_writer') then
   raise exception 'hdg_templates_writer already exists; check it before applying 034';
 end if;
 create role hdg_templates_writer nologin noinherit nobypassrls;
 if not exists (select 1 from pg_roles where rolname = current_user and rolsuper) then
   if current_setting('server_version_num')::int >= 160000 then
     execute format('grant hdg_templates_writer to %I with inherit true, set true', current_user);
   else
     execute format('grant hdg_templates_writer to %I with admin option', current_user);
   end if;
 end if;
 if exists (select 1 from pg_roles where rolname = 'hdg_templates_writer'
            and (rolcanlogin or rolinherit or rolbypassrls or rolsuper or rolcreaterole or rolcreatedb or rolreplication))
    or exists (select 1 from pg_auth_members m join pg_roles r on m.roleid = r.oid or m.member = r.oid
               where r.rolname = 'hdg_templates_writer'
                 and (m.roleid <> r.oid or m.member <> (select oid from pg_roles where rolname = current_user))) then
   raise exception 'Unexpected agenda template writer privileges';
 end if;
end $$;

create schema hdg_templates_private;
revoke all on schema hdg_templates_private from public, anon, authenticated, service_role;
grant usage on schema public, hdg_templates_private to hdg_templates_writer;

create table public.hdg_agenda_templates (
 id uuid primary key default gen_random_uuid(),
 source_id text,
 division_code text not null references public.hdg_divisions(code),
 scope text not null default 'division' check (scope in ('division','club')),
 club_number text references public.hdg_clubs(club_number),
 name text not null check (length(btrim(name)) between 1 and 200),
 details jsonb not null default '{}' check (jsonb_typeof(details)='object' and octet_length(details::text) <= 65536),
 preview text check (preview is null or (preview ~ '^data:image/(jpeg|png|webp);base64,' and octet_length(preview) <= 400000)),
 version bigint not null default 1 check (version > 0),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 updated_by uuid references auth.users(id) on delete set null,
 deleted_at timestamptz,
 check ((scope='club') = (club_number is not null)),
 unique (division_code, source_id)
);
create index hdg_agenda_templates_division on public.hdg_agenda_templates(division_code, scope, club_number) where deleted_at is null;

-- Every saved version (rule 12), used to undo and to merge late edits field by field (rule 33).
create table hdg_templates_private.history (
 template_id uuid not null references public.hdg_agenda_templates(id) on delete cascade,
 version bigint not null,
 name text not null,
 details jsonb not null,
 preview text,
 deleted_at timestamptz,
 edited_by uuid references auth.users(id) on delete set null,
 at timestamptz not null default clock_timestamp(),
 primary key (template_id, version)
);
-- Late values that could not be saved, kept for the maintainer.
create table hdg_templates_private.late_edits (
 id uuid primary key default gen_random_uuid(),
 template_id uuid not null references public.hdg_agenda_templates(id) on delete cascade,
 edited_by uuid references auth.users(id) on delete set null,
 expected_version bigint not null,
 found_version bigint not null,
 attempted jsonb not null check (octet_length(attempted::text) <= 500000),
 created_at timestamptz not null default clock_timestamp()
);

alter table public.hdg_agenda_templates enable row level security;
alter table public.hdg_agenda_templates force row level security;
alter table hdg_templates_private.history enable row level security;
alter table hdg_templates_private.history force row level security;
alter table hdg_templates_private.late_edits enable row level security;
alter table hdg_templates_private.late_edits force row level security;
revoke all on public.hdg_agenda_templates, hdg_templates_private.history, hdg_templates_private.late_edits
 from public, anon, authenticated, service_role;
grant select on public.hdg_agenda_templates to authenticated;
grant select, insert, update on public.hdg_agenda_templates to hdg_templates_writer;
grant select, insert on hdg_templates_private.history to hdg_templates_writer;
grant insert on hdg_templates_private.late_edits to hdg_templates_writer;

-- Permission checks run as the administrator; the writer may call only these.
create function hdg_templates_private.actor()
returns uuid language sql stable security definer set search_path = '' as $$ select auth.uid() $$;

create function hdg_templates_private.approved_in(p_division text)
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.hdg_officer_access a where a.user_id=auth.uid() and a.division_code=p_division and a.active)
$$;

-- True only when the club's current approved area is in this division (no alignment is false).
create function hdg_templates_private.club_in_division(p_club text, p_division text)
returns boolean language sql stable security definer set search_path = '' as $$
 select coalesce(left(hdg_sync_private.club_area(p_club, hdg_sync_private.year_of(hdg_sync_private.today())),1) = p_division, false)
$$;

create function hdg_templates_private.is_director(p_division text)
returns boolean language sql stable security definer set search_path = '' as $$
 select hdg_templates_private.approved_in(p_division)
   and exists(select 1 from hdg_sync_private.my_roles() r where r.role='division_director' and r.scope_code=p_division)
$$;

-- The maintainer (the owner) reads and writes every template.
create function hdg_templates_private.can_read(p_division text, p_scope text, p_club text)
returns boolean language sql stable security definer set search_path = '' as $$
 select auth.uid() is not null and (
  hdg_sync_private.is_maintainer()
  or (p_scope='division' and hdg_templates_private.approved_in(p_division))
  or (p_scope='club' and hdg_templates_private.club_in_division(p_club, p_division)
      and (hdg_sync_private.is_officer_of(p_club) or hdg_templates_private.is_director(p_division))))
$$;

create function hdg_templates_private.can_write(p_division text, p_scope text, p_club text)
returns boolean language sql stable security definer set search_path = '' as $$
 select auth.uid() is not null and (
  hdg_sync_private.is_maintainer()
  or (p_scope='division' and hdg_templates_private.is_director(p_division))
  or (p_scope='club' and hdg_templates_private.club_in_division(p_club, p_division)
      and (hdg_sync_private.is_officer_of(p_club) or hdg_templates_private.is_director(p_division))))
$$;

revoke all on function hdg_templates_private.actor(), hdg_templates_private.approved_in(text),
 hdg_templates_private.club_in_division(text,text), hdg_templates_private.is_director(text),
 hdg_templates_private.can_read(text,text,text), hdg_templates_private.can_write(text,text,text)
 from public, anon, authenticated, service_role;
grant usage on schema hdg_templates_private to authenticated;
grant execute on function hdg_templates_private.can_read(text,text,text), hdg_templates_private.approved_in(text),
 hdg_templates_private.club_in_division(text,text), hdg_templates_private.is_director(text) to authenticated;
grant execute on function hdg_templates_private.actor(), hdg_templates_private.can_write(text,text,text),
 hdg_templates_private.club_in_division(text,text) to hdg_templates_writer;

create policy hdg_agenda_templates_read on public.hdg_agenda_templates for select to authenticated
 using (deleted_at is null and hdg_templates_private.can_read(division_code, scope, club_number));
create policy hdg_agenda_templates_writer_read on public.hdg_agenda_templates for select to hdg_templates_writer using (true);
create policy hdg_agenda_templates_writer_insert on public.hdg_agenda_templates for insert to hdg_templates_writer with check (true);
create policy hdg_agenda_templates_writer_update on public.hdg_agenda_templates for update to hdg_templates_writer using (true) with check (true);
create policy hdg_templates_history_writer_read on hdg_templates_private.history for select to hdg_templates_writer using (true);
create policy hdg_templates_history_writer on hdg_templates_private.history for insert to hdg_templates_writer with check (true);
create policy hdg_templates_late_writer on hdg_templates_private.late_edits for insert to hdg_templates_writer with check (true);

-- Save, change or remove one template. p_expected_version is null for a new one.
-- A late edit (based on an older version) never errors: each field nobody else changed since that
-- version is saved, each field somebody did change keeps the newer value, and the late value is set
-- aside. The answer always carries the current template, so the app quietly shows it.
create function public.hdg_save_agenda_template(p_id uuid, p_division text, p_scope text, p_club text,
 p_name text, p_details jsonb, p_preview text, p_expected_version bigint default null, p_delete boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare cur public.hdg_agenda_templates; base hdg_templates_private.history; saved public.hdg_agenda_templates;
 me uuid := hdg_templates_private.actor(); new_name text; new_details jsonb; new_preview text; new_deleted timestamptz;
 late jsonb := '{}'; merged jsonb; late_keys jsonb; k text;
begin
 if p_expected_version is null then
  if p_delete then raise exception 'Nothing to remove' using errcode='22023'; end if;
  if not hdg_templates_private.can_write(p_division, p_scope, p_club) then
   raise exception 'Outside your template edit scope' using errcode='42501';
  end if;
  if p_scope='club' and not hdg_templates_private.club_in_division(p_club, p_division) then
   raise exception 'The club is not in this division' using errcode='22023';
  end if;
  insert into public.hdg_agenda_templates(id,division_code,scope,club_number,name,details,preview,updated_by)
   values(coalesce(p_id,gen_random_uuid()),p_division,p_scope,case when p_scope='club' then p_club end,
          p_name,coalesce(p_details,'{}'),nullif(p_preview,''),me)
   returning * into saved;
  insert into hdg_templates_private.history(template_id,version,name,details,preview,edited_by)
   values(saved.id,saved.version,saved.name,saved.details,saved.preview,me);
  return jsonb_build_object('applied',true,'template',to_jsonb(saved));
 end if;
 -- Check the stored owner first, before anything about the row is returned.
 select * into cur from public.hdg_agenda_templates where id=p_id for update;
 if not found or not hdg_templates_private.can_write(cur.division_code, cur.scope, cur.club_number) then
  raise exception 'Outside your template edit scope' using errcode='42501';
 end if;
 if (cur.division_code,cur.scope,cur.club_number) is distinct from (p_division,p_scope,case when p_scope='club' then p_club end) then
  raise exception 'An existing template keeps its owner' using errcode='22023';
 end if;
 new_name := case when p_delete then cur.name else p_name end;
 new_details := case when p_delete then cur.details else coalesce(p_details,'{}') end;
 new_preview := case when p_delete then cur.preview else nullif(p_preview,'') end;
 new_deleted := case when p_delete then clock_timestamp() else cur.deleted_at end;
 if cur.version <> p_expected_version then
  select * into base from hdg_templates_private.history where template_id=cur.id and version=p_expected_version;
  if not found or base.deleted_at is distinct from cur.deleted_at then
   -- No known starting point, or it was removed since: keep the newer copy whole.
   late := jsonb_build_object('name',p_name,'details',p_details,'preview',p_preview,'delete',p_delete);
   new_name := cur.name; new_details := cur.details; new_preview := cur.preview; new_deleted := cur.deleted_at;
  else
   -- A field the other edit changed keeps its newer value; the late value is set aside only when
   -- the late editor changed that field too. Details merge key by key.
   if base.name is distinct from cur.name then
    if new_name is distinct from base.name and new_name is distinct from cur.name then late := late || jsonb_build_object('name',p_name); end if;
    new_name := cur.name; end if;
   if base.details is distinct from cur.details then
    merged := '{}'; late_keys := '{}';
    for k in select jsonb_object_keys(base.details) union select jsonb_object_keys(cur.details)
             union select jsonb_object_keys(new_details) loop
     if (cur.details->k) is distinct from (base.details->k) then
      if (new_details->k) is distinct from (base.details->k) and (new_details->k) is distinct from (cur.details->k) then
       late_keys := late_keys || jsonb_build_object(k, coalesce(new_details->k, 'null'::jsonb)); end if;
      if cur.details ? k then merged := merged || jsonb_build_object(k, cur.details->k); end if;
     elsif new_details ? k then merged := merged || jsonb_build_object(k, new_details->k);
     end if;
    end loop;
    new_details := merged;
    if late_keys <> '{}' then late := late || jsonb_build_object('details',late_keys); end if;
   end if;
   if base.preview is distinct from cur.preview then
    if new_preview is distinct from base.preview and new_preview is distinct from cur.preview then late := late || jsonb_build_object('preview',p_preview); end if;
    new_preview := cur.preview; end if;
   if p_delete and (base.name, base.details, base.preview) is distinct from (cur.name, cur.details, cur.preview) then
    late := late || jsonb_build_object('delete',true); new_deleted := cur.deleted_at; end if;
  end if;
  if late <> '{}' then
   insert into hdg_templates_private.late_edits(template_id,edited_by,expected_version,found_version,attempted)
    values(cur.id,me,p_expected_version,cur.version,late);
  end if;
 elsif cur.deleted_at is not null then
  raise exception 'Nothing to change' using errcode='22023';
 end if;
 if (new_name,new_details,new_preview,new_deleted) is not distinct from (cur.name,cur.details,cur.preview,cur.deleted_at) then
  return jsonb_build_object('applied',true,'template',to_jsonb(cur),'newer',late <> '{}');
 end if;
 update public.hdg_agenda_templates set name=new_name, details=new_details, preview=new_preview, deleted_at=new_deleted,
  version=version+1, updated_at=clock_timestamp(), updated_by=me
  where id=cur.id returning * into saved;
 insert into hdg_templates_private.history(template_id,version,name,details,preview,deleted_at,edited_by)
  values(saved.id,saved.version,saved.name,saved.details,saved.preview,saved.deleted_at,me);
 return jsonb_build_object('applied',true,'template',to_jsonb(saved),'newer',late <> '{}');
end $$;
grant create on schema public to hdg_templates_writer;
alter function public.hdg_save_agenda_template(uuid,text,text,text,text,jsonb,text,bigint,boolean) owner to hdg_templates_writer;
revoke create on schema public from hdg_templates_writer;
revoke all on function public.hdg_save_agenda_template(uuid,text,text,text,text,jsonb,text,bigint,boolean) from public, anon, service_role;
grant execute on function public.hdg_save_agenda_template(uuid,text,text,text,text,jsonb,text,bigint,boolean) to authenticated;

-- 3. Copy and compare (server side only; the shared record is read, never changed) ---------------
-- p_db is the shared record's "database" object. p_club_owned maps template ids the owner names as
-- club-owned (rule 22) to their club number; every other template is a division template.
-- Re-running copies only what is new. Anything that cannot be copied is listed, never guessed.
create function hdg_sync_private.stage3_expected(p_division text, p_db jsonb, p_club_owned jsonb default '{}')
returns table(item text, source_id text, year_start int, area_code text, club_number text, title text,
              occurred_on date, details jsonb, scope text, name text, preview text, problem text)
language sql stable security definer set search_path to '' as $$
 with rs as (select r from jsonb_array_elements(case when jsonb_typeof(p_db->'reports')='array' then p_db->'reports' else '[]' end) r),
  rp as (select r, case when jsonb_typeof(r)='object' and btrim(coalesce(r->>'clubNumber','')) ~ '^0*[1-9][0-9]*$'
                   then ltrim(btrim(r->>'clubNumber'),'0') end club,
     case when jsonb_typeof(r)='object' then coalesce(hdg_sync_private.safe_date(r->>'date'), hdg_sync_private.safe_date(r->>'reportStartDate')) end d from rs),
  ry as (select r, club, d, hdg_sync_private.year_of(d) y from rp),
  ra as (select r, club, d, y, hdg_sync_private.club_area(club, y) a from ry),
  ts as (select t from jsonb_array_elements(case when jsonb_typeof(p_db->'agendaTemplateLibrary')='array' then p_db->'agendaTemplateLibrary' else '[]' end) t)
 select 'report', r->>'id', y, a, club,
   left(coalesce(nullif(btrim(r->>'subject'),''), 'Club visit · '||coalesce(r->>'clubName',club)),200), d, r, null, null, null,
   case when jsonb_typeof(r)<>'object' or coalesce(r->>'id','')='' then 'no id'
        when club is null then 'club number' when d is null then 'date'
        when not exists(select 1 from public.hdg_program_years py where py.year_start=y) then 'program year'
        when a is null or left(a,1)<>p_division then 'club not aligned in this division'
        when octet_length(r::text) >= 100000 then 'too large' end
 from ra
 union all
 select 'template', t->>'id', null, null, nullif(p_club_owned->>(t->>'id'),''), null, null, t - 'preview',
   case when p_club_owned ? (t->>'id') then 'club' else 'division' end, left(btrim(t->>'name'),200), nullif(t->>'preview',''),
   case when jsonb_typeof(t)<>'object' or coalesce(t->>'id','')='' then 'no id'
        when coalesce(btrim(t->>'name'),'')='' then 'name'
        when octet_length((t - 'preview')::text) > 65536 then 'too large'
        when nullif(t->>'preview','') is not null and (t->>'preview' !~ '^data:image/(jpeg|png|webp);base64,' or octet_length(t->>'preview') > 400000) then 'preview'
        when p_club_owned ? (t->>'id') and not exists(select 1 from public.hdg_clubs c where c.club_number=p_club_owned->>(t->>'id')) then 'club owner'
   end
 from ts
$$;

create function hdg_sync_private.copy_stage3(p_division text, p_db jsonb, p_club_owned jsonb default '{}')
returns jsonb language plpgsql security definer set search_path to '' as $$
declare n_reports int; n_templates int;
begin
 if auth.uid() is not null then raise exception 'Server-side only' using errcode='42501'; end if;
 insert into public.hdg_leader_records(kind,year_start,division_code,area_code,club_number,title,occurred_on,details,source_id)
  select 'visit_report',e.year_start,p_division,e.area_code,e.club_number,e.title,e.occurred_on,e.details,e.source_id
  from hdg_sync_private.stage3_expected(p_division,p_db,p_club_owned) e where e.item='report' and e.problem is null
  on conflict (division_code,kind,source_id) where source_id is not null do nothing;
 get diagnostics n_reports = row_count;
 insert into public.hdg_agenda_templates(source_id,division_code,scope,club_number,name,details,preview)
  select e.source_id,p_division,e.scope,e.club_number,e.name,e.details,e.preview
  from hdg_sync_private.stage3_expected(p_division,p_db,p_club_owned) e where e.item='template' and e.problem is null
  on conflict (division_code,source_id) do nothing;
 get diagnostics n_templates = row_count;
 insert into hdg_templates_private.history(template_id,version,name,details,preview)
  select t.id,t.version,t.name,t.details,t.preview from public.hdg_agenda_templates t
  where t.division_code=p_division and not exists(select 1 from hdg_templates_private.history h where h.template_id=t.id);
 return jsonb_build_object('reports',n_reports,'templates',n_templates,
  'skipped',(select coalesce(jsonb_agg(jsonb_build_object(e.item,coalesce(e.source_id,'?'),'why',e.problem)),'[]')
             from hdg_sync_private.stage3_expected(p_division,p_db,p_club_owned) e where e.problem is not null));
end $$;

-- Proves the tables equal the shared record (rule 31), both ways, columns and content.
create function hdg_sync_private.compare_stage3(p_division text, p_db jsonb, p_club_owned jsonb default '{}')
returns jsonb language sql stable security definer set search_path to '' as $$
 with e as (select * from hdg_sync_private.stage3_expected(p_division,p_db,p_club_owned)),
  er as (select source_id,year_start,area_code,club_number,title,occurred_on,details from e where item='report' and problem is null),
  tr as (select source_id,year_start,area_code,club_number,title,occurred_on,details from public.hdg_leader_records
         where kind='visit_report' and division_code=p_division),
  et as (select source_id,scope,club_number,name,details,preview from e where item='template' and problem is null),
  tt as (select source_id,scope,club_number,name,details,preview from public.hdg_agenda_templates
         where division_code=p_division and deleted_at is null)
 select jsonb_build_object(
  'reports_expected',(select count(*) from er), 'reports_table',(select count(*) from tr),
  'reports_missing',(select coalesce(jsonb_agg(source_id),'[]') from (select * from er except all select * from tr) x),
  'reports_extra',(select coalesce(jsonb_agg(coalesce(source_id,'app')),'[]') from (select * from tr except all select * from er) x),
  'templates_expected',(select count(*) from et), 'templates_table',(select count(*) from tt),
  'templates_missing',(select coalesce(jsonb_agg(source_id),'[]') from (select * from et except all select * from tt) x),
  'templates_extra',(select coalesce(jsonb_agg(coalesce(source_id,'app')),'[]') from (select * from tt except all select * from et) x),
  'duplicates',(select count(*) - count(distinct (item,source_id)) from e where problem is null),
  'skipped',(select coalesce(jsonb_agg(jsonb_build_object(item,coalesce(source_id,'?'),'why',problem)),'[]') from e where problem is not null))
$$;
revoke all on function hdg_sync_private.stage3_expected(text,jsonb,jsonb), hdg_sync_private.copy_stage3(text,jsonb,jsonb),
 hdg_sync_private.compare_stage3(text,jsonb,jsonb) from public, anon, authenticated, service_role;

notify pgrst, 'reload schema';
commit;
