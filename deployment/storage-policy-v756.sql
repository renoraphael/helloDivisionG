-- v756: the leader file and its extras file (libraries and pictures split off by speed_build.py). Leaders only.
begin;
create policy hdg_approved_v756_community_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v756-community.html'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v756_community_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v756-community.html.gz'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_extras_729e36e11faa91b2_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name in ('extras-729e36e11faa91b2.json', 'extras-729e36e11faa91b2.json.gz')
        and (select public.hdg_access_mode()) = 'leader');
commit;
