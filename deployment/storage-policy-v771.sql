-- v771: the leader file and its gzip copy (database plan stage 2: built-in logos no longer saved in the shared record, on top of v770). Leaders only.
-- The extras file is unchanged since v756 (extras-729e36e11faa91b2), so its policy from storage-policy-v756.sql still covers it.
begin;
create policy hdg_approved_v771_community_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v771-community.html'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v771_community_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v771-community.html.gz'
        and (select public.hdg_access_mode()) = 'leader');
commit;
