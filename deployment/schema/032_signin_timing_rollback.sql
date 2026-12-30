-- Rollback for 032: removes the sign-in timing notes. The website stops sending them on its own (a 404 turns sending off).
drop function if exists public.hdg_signin_timing_summary(int);
drop function if exists public.hdg_report_timing(text, text, jsonb, text);
drop table if exists hdg_sync_private.signin_timings;
