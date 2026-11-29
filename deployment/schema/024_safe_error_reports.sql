-- Rule 32: diagnostics retain only fixed categories and counts.
begin;
lock table hdg_sync_private.error_reports in access exclusive mode;

-- Keep aggregate history while removing old free text and fingerprints derived from it.
with removed as (delete from hdg_sync_private.error_reports returning first_at,last_at,times,resolved_at)
insert into hdg_sync_private.error_reports(fingerprint,first_at,last_at,times,message,resolved_at)
select case when resolved then 'archived-resolved' else 'archived-open' end,
 min(first_at),max(last_at),least(sum(times::bigint),2147483647)::int,
 'Archived report',max(resolved_at)
from (select *,resolved_at is not null as resolved from removed) r group by resolved;

alter table hdg_sync_private.error_reports add constraint error_reports_fixed_diagnostics check (
 release is null and page is null and stack is null and browser is null and resolved_in is null and not signed_in
 and case fingerprint when 'runtime_error' then message='Runtime error'
  when 'unhandled_rejection' then message='Unhandled request'
  when 'legacy_error' then message='Legacy client error'
  when 'archived-open' then message='Archived report'
  when 'archived-resolved' then message='Archived report' else false end
);

create or replace function public.hdg_report_error(p_release text,p_page text,p_message text,p_stack text,p_browser text)
returns void language plpgsql security definer set search_path to '' as $$
declare category text;
begin
 category:=case p_message
  when 'runtime_error' then 'runtime_error'
  when 'unhandled_rejection' then 'unhandled_rejection'
  else 'legacy_error' end;
 insert into hdg_sync_private.error_reports(fingerprint,message)
 values(category,case category when 'runtime_error' then 'Runtime error'
  when 'unhandled_rejection' then 'Unhandled request' else 'Legacy client error' end)
 on conflict(fingerprint) do update set
  times=least(hdg_sync_private.error_reports.times::bigint+1,2147483647)::int,
  last_at=now(),resolved_at=null,resolved_in=null;
end $$;

create or replace function public.hdg_resolve_error(p_fingerprint text,p_release text default null)
returns void language plpgsql security definer set search_path to '' as $$
begin
 if not hdg_sync_private.is_maintainer() then raise exception 'Maintainer only' using errcode='42501'; end if;
 update hdg_sync_private.error_reports set resolved_at=now(),resolved_in=null where fingerprint=p_fingerprint;
end $$;
commit;
