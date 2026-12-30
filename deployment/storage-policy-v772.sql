-- v772: the leader file and its gzip copy (Meetings agenda button lands on the agenda or Generate; Community tabs hidden on Tools → Meetings again; on top of v771). Leaders only.
-- The extras file is unchanged since v756 (extras-729e36e11faa91b2), so its policy from storage-policy-v756.sql still covers it.
begin;
create policy hdg_approved_v772_community_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v772-community.html'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v772_community_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v772-community.html.gz'
        and (select public.hdg_access_mode()) = 'leader');
commit;
