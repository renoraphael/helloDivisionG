begin;
create policy hdg_approved_v713_community_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v713-community.html'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v713_community_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v713-community.html.gz'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v713_member_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v713-member.html'
        and (select public.hdg_access_mode()) = 'member');
create policy hdg_approved_v713_member_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v713-member.html.gz'
        and (select public.hdg_access_mode()) = 'member');
commit;
