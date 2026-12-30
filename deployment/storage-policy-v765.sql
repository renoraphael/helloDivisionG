-- v765: the leader file and its gzip copy (club results, Overview More, Area Directors home; includes v763 and v764). Leaders only. The extras file is unchanged since v756
-- (extras-729e36e11faa91b2), so its policy from storage-policy-v756.sql still covers it.
begin;
create policy hdg_approved_v765_community_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v765-community.html'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v765_community_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v765-community.html.gz'
        and (select public.hdg_access_mode()) = 'leader');
commit;
