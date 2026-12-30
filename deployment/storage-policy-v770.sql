-- v770: the leader file and its gzip copy (Community section tabs as the standard pill switch, on top of v769). Leaders only.
-- The extras file is unchanged since v756 (extras-729e36e11faa91b2), so its policy from storage-policy-v756.sql still covers it.
begin;
create policy hdg_approved_v770_community_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v770-community.html'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v770_community_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v770-community.html.gz'
        and (select public.hdg_access_mode()) = 'leader');
commit;
