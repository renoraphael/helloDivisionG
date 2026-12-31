-- v778: the leader file, its gzip copy and its piece list (v777 Presentations by Codex, v778 final sweep and in-app dialogs by Sonnet, on top of v776). Leaders only.
-- The extras file is unchanged since v756 (extras-729e36e11faa91b2). Pieces are covered by hdg_approved_app_chunks_download (storage-policy-chunks.sql).
begin;
create policy hdg_approved_v778_community_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v778-community.html'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v778_community_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v778-community.html.gz'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v778_community_manifest_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v778-community.manifest.json'
        and (select public.hdg_access_mode()) = 'leader');
commit;
