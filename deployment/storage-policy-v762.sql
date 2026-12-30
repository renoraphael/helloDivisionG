-- v762: the leader file and its gzip copy (Contests, TLI training and IG calendar rebuilt). Leaders only. The extras file is unchanged since v756
-- (extras-729e36e11faa91b2), so its policy from storage-policy-v756.sql still covers it.
begin;
create policy hdg_approved_v762_community_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v762-community.html'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v762_community_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v762-community.html.gz'
        and (select public.hdg_access_mode()) = 'leader');
commit;
