-- Stage 6 rollout on v776 (owner approved 31 Dec 2026, "Yes, put it live"): the list of v776's pieces. Leaders only.
-- The pieces themselves are covered by storage-policy-chunks.sql. From v777 on, the list's policy goes in storage-policy-vNNN.sql.
begin;
create policy hdg_approved_v776_community_manifest_download on storage.objects for select to authenticated
 using (bucket_id = 'hdg-private-app' and name = 'v776-community.manifest.json'
        and (select public.hdg_access_mode()) = 'leader');
commit;
