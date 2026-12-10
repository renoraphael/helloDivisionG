begin;
create policy hdg_approved_v717_community_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v717-community.html'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v717_community_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v717-community.html.gz'
        and (select public.hdg_access_mode()) = 'leader');
create policy hdg_approved_v717_member_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v717-member.html'
        and (select public.hdg_access_mode()) = 'member');
create policy hdg_approved_v717_member_gz_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v717-member.html.gz'
        and (select public.hdg_access_mode()) = 'member');
commit;
