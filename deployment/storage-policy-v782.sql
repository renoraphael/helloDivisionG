-- v782: the leader file, its gzip copy and its piece list (v782 WhatsApp parser rebuild by Codex, on top of v781). Leaders only.
-- The extras file is unchanged since v756 (extras-729e36e11faa91b2). Pieces are covered by hdg_approved_app_chunks_download (storage-policy-chunks.sql).
begin;
create policy hdg_approved_v782_community_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v782-community.html'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v782_community_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v782-community.html.gz'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v782_community_manifest_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v782-community.manifest.json'
        and (select public.hdg_access_mode()) = 'leader');
commit;
