-- Sign-in speed stage 3 / database plan stage 6: the leader app's pieces (deployment/app-patches/piece_build.py).
-- One permanent policy for every piece: names are content hashes under chunks/, shared across releases. Leaders only,
-- like the app file. The per-release list (vNNN-community.manifest.json) gets its own policy in storage-policy-vNNN.sql,
-- so the list is what decides which release a leader opens, and it is checked on every sign-in.
-- Way back: drop the policy; the website then falls back to the whole file.
begin;
create policy hdg_approved_app_chunks_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name ~ '^chunks/c-[0-9a-f]{16}\.txt\.gz$'
        and (select public.hdg_access_mode()) = 'leader');
commit;
-- drop policy hdg_approved_app_chunks_download on storage.objects;
