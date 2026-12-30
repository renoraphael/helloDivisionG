-- Undo 034. The shared record still holds every copied visit report and template. Anything made,
-- changed, removed or set aside after the copy has no copy there, so it is kept first in
-- hdg_sync_private.rollback_034_kept (server side only) before the new tables are removed.
-- The edit history (hdg_sync_private.edit_history) also keeps every visit report change.
begin;
create table if not exists hdg_sync_private.rollback_034_kept (
 id bigint generated always as identity primary key,
 item text not null,
 row_data jsonb not null,
 kept_at timestamptz not null default clock_timestamp()
);
alter table hdg_sync_private.rollback_034_kept enable row level security;
revoke all on hdg_sync_private.rollback_034_kept from public, anon, authenticated, service_role;

insert into hdg_sync_private.rollback_034_kept(item,row_data)
 select 'visit_report', to_jsonb(r) from public.hdg_leader_records r
 where kind='visit_report' and (source_id is null or updated_by is not null);
insert into hdg_sync_private.rollback_034_kept(item,row_data)
 select 'template', to_jsonb(t) from public.hdg_agenda_templates t
 where source_id is null or version > 1 or deleted_at is not null;
insert into hdg_sync_private.rollback_034_kept(item,row_data)
 select 'template_version', to_jsonb(h) from hdg_templates_private.history h where h.version > 1;
insert into hdg_sync_private.rollback_034_kept(item,row_data)
 select 'late_template_edit', to_jsonb(l) from hdg_templates_private.late_edits l;

drop function if exists hdg_sync_private.copy_stage3(text,jsonb,jsonb);
drop function if exists hdg_sync_private.compare_stage3(text,jsonb,jsonb);
drop function if exists hdg_sync_private.stage3_expected(text,jsonb,jsonb);
drop function if exists public.hdg_save_agenda_template(uuid,text,text,text,text,jsonb,text,bigint,boolean);
drop table if exists hdg_templates_private.late_edits;
drop table if exists hdg_templates_private.history;
drop table if exists public.hdg_agenda_templates;
drop function if exists hdg_templates_private.can_read(text,text,text);
drop function if exists hdg_templates_private.can_write(text,text,text);
drop function if exists hdg_templates_private.is_director(text);
drop function if exists hdg_templates_private.club_in_division(text,text);
drop function if exists hdg_templates_private.approved_in(text);
drop function if exists hdg_templates_private.actor();
drop schema if exists hdg_templates_private;
do $$
begin
 if exists (select 1 from pg_roles where rolname = 'hdg_templates_writer') then
   revoke usage on schema public from hdg_templates_writer;
   drop role hdg_templates_writer;
 end if;
end $$;

-- The 022 save function as it was.
create or replace function public.hdg_save_leader_record(p_kind text,p_id uuid,p_year int,p_division text,p_area text,p_club text,
 p_title text,p_date date,p_details jsonb,p_expected_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path to ''
as $$
declare old_row public.hdg_leader_records; saved public.hdg_leader_records;
begin
 if not hdg_sync_private.leader_scope(p_division,p_area,true) then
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
  if not found or not hdg_sync_private.leader_scope(old_row.division_code,old_row.area_code,true) then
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

drop trigger if exists guard_visit_report on public.hdg_leader_records;
drop function if exists hdg_sync_private.guard_visit_report();
delete from public.hdg_leader_records where kind='visit_report';
drop trigger if exists hdg_leader_records_history on public.hdg_leader_records;
drop index if exists public.hdg_leader_records_source;
alter table public.hdg_leader_records drop column if exists source_id;
drop policy hdg_leader_records_read on public.hdg_leader_records;
create policy hdg_leader_records_read on public.hdg_leader_records for select to authenticated
 using (case when cardinality(area_codes)=0 then
   hdg_sync_private.leader_scope(division_code,area_code,false)
   else exists(select 1 from unnest(area_codes) a(code)
     where hdg_sync_private.leader_scope(division_code,a.code,false)) end);
drop function if exists hdg_sync_private.visit_report_scope(text,text);
alter table public.hdg_leader_records drop constraint hdg_leader_records_check2;
alter table public.hdg_leader_records add constraint hdg_leader_records_check2
 check (kind not in ('club_performance','area_visit') or (area_code is not null and club_number is not null));
alter table public.hdg_leader_records drop constraint hdg_leader_records_kind_check;
alter table public.hdg_leader_records add constraint hdg_leader_records_kind_check
 check (kind in ('tli_session','contest','club_performance','area_visit'));
notify pgrst, 'reload schema';
commit;
